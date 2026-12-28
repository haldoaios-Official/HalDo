#!/usr/bin/env node
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const MODEL_EXTENSIONS = new Set(['.safetensors', '.bin', '.pt', '.pth', '.ckpt']);
const MODEL_INDEX_FILENAMES = new Set([
  'model.safetensors.index.json',
  'pytorch_model.bin.index.json',
  'diffusion_pytorch_model.safetensors.index.json',
  'diffusion_pytorch_model.bin.index.json'
]);
const DIT_MODEL_NAMES = new Set([
  'acestep-v15-turbo',
  'acestep-v15-base',
  'acestep-v15-sft',
  'acestep-v15-turbo-shift1',
  'acestep-v15-turbo-shift3',
  'acestep-v15-turbo-continuous',
  'acestep-v15-xl-base',
  'acestep-v15-xl-sft',
  'acestep-v15-xl-turbo'
]);
const MODEL_WEIGHT_FILENAME = /^(?:model(?:-\d{5,}-of-\d{5,})?\.safetensors|pytorch_model(?:-\d{5,}-of-\d{5,})?\.bin|diffusion_pytorch_model(?:-\d{5,}-of-\d{5,})?\.(?:safetensors|bin))$/i;
const MAX_SCAN_DEPTH = 8;
const MAX_SCAN_ENTRIES = 8000;
const MAX_MODEL_INDEX_BYTES = 8 * 1024 * 1024;
const MAX_MODEL_INDEX_SHARDS = 4096;
const MAX_REPORTED_FILES = 20;
const DEFAULT_PORT_TIMEOUT_MS = 900;

export function parseArguments(argv = []) {
  const result = { json: false, aceHome: '', projectRoot: '', python: '', checkpointDirectory: '', help: false, localStartPreflight: false, backend: '' };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--json') result.json = true;
    else if (value === '--help' || value === '-h') result.help = true;
    else if (value === '--local-start-preflight') result.localStartPreflight = true;
    else if (value === '--backend' && argv[index + 1]) result.backend = String(argv[++index]).trim().toLowerCase();
    else if (value.startsWith('--backend=')) result.backend = value.slice('--backend='.length).trim().toLowerCase();
    else if (value === '--ace-home' && argv[index + 1]) result.aceHome = argv[++index];
    else if (value.startsWith('--ace-home=')) result.aceHome = value.slice('--ace-home='.length);
    else if (value === '--project-root' && argv[index + 1]) result.projectRoot = argv[++index];
    else if (value.startsWith('--project-root=')) result.projectRoot = value.slice('--project-root='.length);
    else if (value === '--python' && argv[index + 1]) result.python = argv[++index];
    else if (value.startsWith('--python=')) result.python = value.slice('--python='.length);
    else if (value === '--checkpoint-dir' && argv[index + 1]) result.checkpointDirectory = argv[++index];
    else if (value.startsWith('--checkpoint-dir=')) result.checkpointDirectory = value.slice('--checkpoint-dir='.length);
    else throw new Error('unknown_argument');
  }
  if (result.aceHome && !result.aceHome.trim()) throw new Error('empty_ace_home');
  if (result.projectRoot && !result.projectRoot.trim()) throw new Error('empty_project_root');
  if (result.python && !result.python.trim()) throw new Error('empty_python_path');
  if (result.checkpointDirectory && !result.checkpointDirectory.trim()) throw new Error('empty_checkpoint_directory');
  if (result.backend && !['cuda', 'rocm', 'cpu'].includes(result.backend)) throw new Error('invalid_backend');
  if (result.localStartPreflight && !result.backend) throw new Error('backend_required');
  return result;
}

function safePath(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const trimmed = value.trim();
  if (trimmed === '~') return path.resolve(os.homedir());
  if (trimmed[0] === '~' &&
      (trimmed[1] === '/' || trimmed[1] === String.fromCharCode(92))) {
    return path.resolve(os.homedir(), trimmed.slice(2));
  }
  return path.resolve(trimmed);
}

export function resolveCheckpointDirectories(options = {}) {
  const aceHome = safePath(options.aceHome || '');
  const projectRoot = safePath(options.projectRoot || process.env.ACESTEP_PROJECT_ROOT || process.cwd());
  const userProfile = safePath(options.userProfile || os.homedir());
  const configuredDirectory = safePath(options.checkpointDirectory || '');
  const candidates = [
    configuredDirectory,
    aceHome ? path.join(aceHome, 'checkpoints') : '',
    projectRoot ? path.join(projectRoot, 'checkpoints') : '',
    path.join(userProfile, '.cache', 'ace-step', 'checkpoints'),
    path.join(userProfile, '.cache', 'huggingface', 'hub', 'models--ACE-Music--Ace-Step1.5')
  ].filter(Boolean);
  return [...new Set(candidates.map(value => safePath(value)))];
}

export async function scanCheckpointDirectory(root, options = {}) {
  const fsApi = options.fsApi || fs;
  const maxDepth = Number.isInteger(options.maxDepth) ? options.maxDepth : MAX_SCAN_DEPTH;
  const maxEntries = Number.isInteger(options.maxEntries) ? options.maxEntries : MAX_SCAN_ENTRIES;
  const result = {
    path: root,
    exists: false,
    scanned: false,
    truncated: false,
    fileCount: 0,
    totalBytes: 0,
    largestFileBytes: 0,
    files: [],
    ditModels: [],
    error: null
  };
  if (!root) return result;

  let rootStat;
  try {
    rootStat = await fsApi.stat(root);
  } catch (error) {
    if (error?.code !== 'ENOENT' && error?.code !== 'ENOTDIR') {
      result.error = 'directory_unreadable';
    }
    return result;
  }
  if (!rootStat.isDirectory()) {
    result.error = 'path_not_directory';
    return result;
  }
  let rootRealPath;
  try {
    rootRealPath = await fsApi.realpath(root);
  } catch {
    result.error = 'directory_unreadable';
    return result;
  }
  result.exists = true;
  result.scanned = true;

  function isPathWithinRoot(rootPath, candidatePath) {
    const relative = path.relative(rootPath, candidatePath);
    return relative === '' ||
      (relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative));
  }

  let visited = 0;
  const ditModels = new Map();
  const modelIndexChecks = new Map();

  function getOrCreateDitModel(location) {
    let model = ditModels.get(location.key);
    if (!model) {
      model = {
        name: location.name, relativePath: location.relativePath,
        fileCount: 0, totalBytes: 0, largestFileBytes: 0, scanIssues: []
      };
      ditModels.set(location.key, model);
    }
    return model;
  }

  function findDitModelLocation(fullPath) {
    const relativeParts = path.relative(root, fullPath).split(path.sep);
    const parentParts = relativeParts.slice(0, -1);
    const directoryParts = [path.basename(root), ...parentParts];
    for (let index = directoryParts.length - 1; index >= 0; index -= 1) {
      const name = directoryParts[index];
      if (!DIT_MODEL_NAMES.has(name)) continue;
      const modelRelativePath = index === 0
        ? '.'
        : path.join(...parentParts.slice(0, index));
      return { name, relativePath: modelRelativePath, key: modelRelativePath };
    }
    return null;
  }

  async function visit(directory, depth) {
    if (depth > maxDepth || visited >= maxEntries) {
      result.truncated = true;
      return;
    }
    let entries;
    try {
      entries = await fsApi.readdir(directory, { withFileTypes: true });
    } catch {
      result.error = result.error || 'directory_unreadable';
      return;
    }
    for (const entry of entries) {
      visited += 1;
      if (visited > maxEntries) {
        result.truncated = true;
        return;
      }
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (depth < maxDepth) await visit(fullPath, depth + 1);
        else result.truncated = true;
        continue;
      }
      const extension = path.extname(entry.name).toLowerCase();
      const isModelIndex = MODEL_INDEX_FILENAMES.has(entry.name.toLowerCase());
      const isModelWeightName = MODEL_EXTENSIONS.has(extension) && MODEL_WEIGHT_FILENAME.test(entry.name);
      if ((!MODEL_EXTENSIONS.has(extension) && !isModelIndex) ||
          (!entry.isFile() && !entry.isSymbolicLink())) continue;
      try {
        const location = findDitModelLocation(fullPath);
        let verifiedPath = fullPath;
        if (location && (isModelIndex || isModelWeightName)) {
          try {
            verifiedPath = await fsApi.realpath(fullPath);
          } catch {
            getOrCreateDitModel(location).scanIssues.push({
              fileName: path.relative(root, fullPath), reason: 'checkpoint_path_unreadable'
            });
            continue;
          }
          if (!isPathWithinRoot(rootRealPath, verifiedPath)) {
            getOrCreateDitModel(location).scanIssues.push({
              fileName: path.relative(root, fullPath), reason: 'checkpoint_path_outside_root'
            });
            continue;
          }
        }

        const stat = await fsApi.stat(verifiedPath);
        if (!stat.isFile()) continue;
        result.fileCount += 1;
        result.totalBytes += stat.size;
        result.largestFileBytes = Math.max(result.largestFileBytes, stat.size);

        // Index JSON files describe shards but are not model weights by themselves.
        if (location && isModelWeightName && stat.size > 0) {
          const model = getOrCreateDitModel(location);
          model.fileCount += 1;
          model.totalBytes += stat.size;
          model.largestFileBytes = Math.max(model.largestFileBytes, stat.size);
        }

        // A sharded checkpoint is only complete when every shard in its index exists.
        if (isModelIndex) {
          if (location) {
            let checks = modelIndexChecks.get(location.key);
            if (!checks) {
              checks = [];
              modelIndexChecks.set(location.key, checks);
            }
            const check = {
              fileName: path.relative(root, fullPath),
              valid: false,
              reason: null,
              missingShards: []
            };
            if (stat.size > MAX_MODEL_INDEX_BYTES) {
              check.reason = 'model_index_too_large';
            } else {
              try {
                const rawIndex = await fsApi.readFile(verifiedPath);
                const indexDocument = JSON.parse(String(rawIndex));
                const weightMap = indexDocument?.weight_map;
                if (!weightMap || typeof weightMap !== 'object' || Array.isArray(weightMap)) {
                  check.reason = 'model_index_weight_map_invalid';
                } else {
                  const values = Object.values(weightMap);
                  const shardNames = [...new Set(values)];
                  if (!shardNames.length || shardNames.length > MAX_MODEL_INDEX_SHARDS ||
                      shardNames.some(name => typeof name !== 'string')) {
                    check.reason = 'model_index_shard_list_invalid';
                  } else {
                    for (const shardName of shardNames) {
                      if (shardName !== path.basename(shardName) ||
                          /[\\/]/.test(shardName) ||
                          !MODEL_WEIGHT_FILENAME.test(shardName)) {
                        check.missingShards.push(shardName);
                        continue;
                      }
                      try {
                        const shardPath = path.join(path.dirname(fullPath), shardName);
                        const verifiedShardPath = await fsApi.realpath(shardPath);
                        if (!isPathWithinRoot(rootRealPath, verifiedShardPath)) {
                          check.missingShards.push(shardName);
                          check.reason = 'model_index_shard_outside_root';
                          continue;
                        }
                        const shardStat = await fsApi.stat(verifiedShardPath);
                        if (!shardStat.isFile() || shardStat.size <= 0) {
                          check.missingShards.push(shardName);
                        }
                      } catch {
                        check.missingShards.push(shardName);
                      }
                    }
                    check.valid = check.missingShards.length === 0;
                    if (!check.valid && !check.reason) check.reason = 'model_index_shards_missing_or_invalid';
                  }
                }
              } catch {
                check.reason = 'model_index_unreadable_or_invalid_json';
              }
            }
            checks.push(check);
          }
        }

        if (result.files.length < MAX_REPORTED_FILES) {
          result.files.push({
            name: path.relative(root, fullPath),
            sizeBytes: stat.size
          });
        }
      } catch {
        result.error = result.error || 'checkpoint_file_unreadable';
      }
    }
  }

  await visit(root, 0);
  for (const [key, model] of ditModels) {
    const checks = modelIndexChecks.get(key) || [];
    model.manifestCount = checks.length;
    model.manifestComplete = checks.every(check => check.valid);
    model.manifestIssues = checks.filter(check => !check.valid).map(check => ({
      fileName: check.fileName,
      reason: check.reason,
      missingShards: check.missingShards
    }));
    // A bounded scan is not proof of completeness: an index or inaccessible shard
    // may still exist beyond the traversed entries/depth. Fail closed in that case.
    model.scanComplete = !result.truncated && !result.error;
    model.scanIssue = model.scanIssues[0]?.reason || (result.truncated
      ? 'checkpoint_scan_truncated'
      : result.error ? 'checkpoint_scan_unreadable' : null);
    model.complete = model.fileCount > 0 && model.manifestComplete &&
      model.scanComplete && model.scanIssues.length === 0;
  }
  result.files.sort((left, right) => right.sizeBytes - left.sizeBytes);
  result.ditModels = [...ditModels.values()].sort((left, right) => left.name.localeCompare(right.name));
  return result;
}

export function probeLoopbackPort(port, options = {}) {
  const timeoutMs = Number.isInteger(options.timeoutMs)
    ? Math.max(100, Math.min(5000, options.timeoutMs))
    : DEFAULT_PORT_TIMEOUT_MS;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return Promise.resolve(false);
  }
  return new Promise(resolve => {
    const socket = new net.Socket();
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, '127.0.0.1');
  });
}

function minimalChildEnvironment(source = process.env) {
  const allowed = ['PATH', 'Path', 'SYSTEMROOT', 'SystemRoot', 'WINDIR', 'TEMP', 'TMP', 'USERPROFILE', 'HOME'];
  const result = {};
  for (const key of allowed) {
    if (typeof source[key] === 'string') result[key] = source[key];
  }
  result.PYTHONDONTWRITEBYTECODE = '1';
  return result;
}

export function probePythonMetadata(pythonExecutable, aceHome, options = {}) {
  if (!pythonExecutable) {
    return { available: false, executable: null, error: 'python_path_not_configured' };
  }
  const code = [
    'import importlib.metadata as md, json, os, sys',
    'home = sys.argv[1]',
    'sys.path.insert(0, home)',
    'def version(name):',
    '    try: return md.version(name)',
    '    except Exception: return None',
    'torch_version = version("torch")',
    'print(json.dumps({',
    '  "pythonVersion": sys.version.split()[0],',
    '  "torchVersion": torch_version,',
    '  "torchCpuBuild": bool(torch_version and "+cpu" in torch_version),',
    '  "torchInstalled": torch_version is not None,',
    '  "transformersVersion": version("transformers"),',
    '  "diffusersVersion": version("diffusers"),',
    '  "aceStepPackageAvailable": os.path.isdir(os.path.join(home, "acestep")),',
    '  "aceStepApiAvailable": os.path.isfile(os.path.join(home, "acestep", "api_server.py"))',
    '}))'
  ].join('\n');
  const child = spawnSync(pythonExecutable, ['-c', code, aceHome || '.'], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: options.timeoutMs || 12000,
    maxBuffer: 128 * 1024,
    env: minimalChildEnvironment(options.environment || process.env)
  });
  if (child.error || child.status !== 0) {
    return {
      available: false,
      executable: pythonExecutable,
      error: child.error?.code === 'ETIMEDOUT' ? 'python_probe_timeout' : 'python_probe_failed'
    };
  }
  try {
    const value = JSON.parse(String(child.stdout || '').trim());
    return { available: true, executable: pythonExecutable, ...value };
  } catch {
    return { available: false, executable: pythonExecutable, error: 'python_probe_invalid_output' };
  }
}

export function buildLocalEnvironmentReport(input) {
  const scans = input.checkpoints || [];
  const files = scans.reduce((total, item) => total + item.fileCount, 0);
  const bytes = scans.reduce((total, item) => total + item.totalBytes, 0);
  const largestFile = scans.reduce(
    (largest, item) => Math.max(largest, item.largestFileBytes || 0), 0
  );
  const ditModelName = String(input.ditModelName || 'acestep-v15-turbo').trim();
  const ditModelDirectories = scans.flatMap(item =>
    (item.ditModels || []).map(model => ({ ...model, checkpointRoot: item.path }))
  );
  const selectedDitModel = ditModelDirectories.find(model =>
    model.name === ditModelName && model.complete !== false
  ) || null;
  const incompleteSelectedDitModel = selectedDitModel ? null : (
    ditModelDirectories.find(model =>
      model.name === ditModelName && model.complete === false
    ) || null
  );
  const largestSelectedDitFile = Number(selectedDitModel?.largestFileBytes || 0);
  const freeRamKnown = Number.isFinite(input.hardware?.freeRamBytes) &&
    input.hardware.freeRamBytes >= 0;
  const totalRamKnown = Number.isFinite(input.hardware?.totalRamBytes) &&
    input.hardware.totalRamBytes >= 0;
  const blockers = [];
  if (!input.aceHomeExists) blockers.push('ACE_STEP_HOME wurde nicht gefunden oder nicht angegeben.');
  if (!input.python?.available) blockers.push('Python-Metadaten konnten mit dem angegebenen Interpreter nicht gelesen werden.');
  if (!selectedDitModel) {
    const scanIssue = incompleteSelectedDitModel?.scanIssue;
    const incompleteModelMessage = scanIssue === 'checkpoint_path_outside_root'
      ? 'Mindestens eine DiT-Gewichtsdatei verweist über einen symbolischen Link außerhalb des geprüften Checkpoint-Verzeichnisses; der Modellstart bleibt gesperrt.'
      : scanIssue === 'checkpoint_path_unreadable'
        ? 'Mindestens eine DiT-Gewichtsdatei oder ein Index-Manifest konnte nicht sicher aufgelöst werden; der Modellstart bleibt gesperrt.'
        : scanIssue === 'checkpoint_scan_truncated'
          ? 'Die DiT-Checkpoint-Prüfung wurde wegen einer Scan-Grenze (Datei- oder Tiefenlimit) abgebrochen; eine vollständige Prüfung ist nicht nachgewiesen.'
          : scanIssue === 'checkpoint_scan_unreadable'
            ? 'Die DiT-Checkpoint-Prüfung konnte wegen eines nicht lesbaren Verzeichnisses oder einer nicht lesbaren Kandidatendatei nicht vollständig abgeschlossen werden.'
            : 'Das konfigurierte DiT-Hauptmodell "' + ditModelName + '" ist unvollständig: Mindestens ein Shard aus dem Modellindex fehlt oder das Index-Manifest ist ungültig.';
    blockers.push(incompleteSelectedDitModel
      ? incompleteModelMessage
      : 'Das konfigurierte DiT-Hauptmodell "' + ditModelName + '" wurde nicht mit einer unterstützten Gewichtungsdatei gefunden. Ein 5Hz-Language-Model allein reicht nicht für Audio-Generierung.');
  }
  if (!input.ports?.bridge8787) blockers.push('Die HalDo-Bridge ist auf 127.0.0.1:8787 nicht erreichbar.');
  if (!input.ports?.aceStep8001) blockers.push('Der ACE-Step-API-Server ist auf 127.0.0.1:8001 nicht erreichbar.');
  if (!freeRamKnown) {
    blockers.push('Der freie Arbeitsspeicher konnte nicht als gültiger numerischer Messwert bestätigt werden; einen lokalen Modellstart nicht freigeben.');
  } else if (largestSelectedDitFile && input.hardware.freeRamBytes < largestSelectedDitFile) {
    blockers.push('Der freie Arbeitsspeicher liegt unter der Größe der größten Gewichtungsdatei des konfigurierten DiT-Modells; keinen Modellstart versuchen.');
  }

  return {
    version: 1,
    readOnly: true,
    hardware: {
      platform: process.platform,
      architecture: process.arch,
      cpuModel: os.cpus()[0]?.model || 'not_reported',
      logicalCpuCount: os.cpus().length,
      totalRamBytes: totalRamKnown ? input.hardware.totalRamBytes : null,
      freeRamBytes: freeRamKnown ? input.hardware.freeRamBytes : null,
      totalRamGiB: totalRamKnown ? Number((input.hardware.totalRamBytes / (1024 ** 3)).toFixed(2)) : null,
      freeRamGiB: freeRamKnown ? Number((input.hardware.freeRamBytes / (1024 ** 3)).toFixed(2)) : null
    },
    aceStep: {
      home: input.aceHome || null,
      homeExists: input.aceHomeExists,
      python: input.python,
      checkpointDirectories: scans,
      checkpointFileCount: files,
      checkpointBytes: bytes,
      largestCheckpointFileBytes: largestFile,
      ditModelName,
      availableDitModels: [...new Set(ditModelDirectories.filter(model =>
        model.complete !== false
      ).map(model => model.name))].sort(),
      selectedDitModel,
      incompleteSelectedDitModel,
      largestSelectedDitModelFileBytes: largestSelectedDitFile
    },
    ports: {
      haldoBridge8787: input.ports?.bridge8787 === true,
      aceStepApi8001: input.ports?.aceStep8001 === true
    },
    blockers,
    safety: {
      modelStarted: false,
      generationRequested: false,
      modelDownloaded: false,
      externalNetworkUsed: false,
      apiKeysReadOrPrinted: false
    }
  };
}

export function getPythonCompatibilityBlockers(python, backend, platform = process.platform) {
  if (!python?.available) return [];
  const version = String(python.pythonVersion || '').trim();
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  const blockers = [];
  if (!match || match[1] !== '3' || !['11', '12'].includes(match[2])) {
    blockers.push('ACE-Step verlangt eine stabile Python-Version 3.11 oder 3.12; erkannt: ' + (version || 'unbekannt') + '.');
    return blockers;
  }
  if (String(backend || '').toLowerCase() === 'rocm' &&
      platform === 'win32' && match[2] !== '12') {
    blockers.push('ACE-Step ROCm 7.2 unter Windows verlangt Python 3.12; erkannt: ' + version + '.');
  }
  return blockers;
}

export function evaluateLocalStartPreflight(report, backend, platform = process.platform) {
  const selectedBackend = String(backend || '').trim().toLowerCase();
  const python = report?.aceStep?.python || {};
  const blockers = [];

  if (!['cuda', 'rocm', 'cpu'].includes(selectedBackend)) {
    blockers.push('Für den lokalen Modellstart muss cuda, rocm oder cpu als Backend ausgewählt sein.');
  }
  if (!report?.aceStep?.homeExists) {
    blockers.push('ACE_STEP_HOME wurde nicht gefunden; der lokale Modellstart ist gesperrt.');
  }
  if (!python.available || !python.torchInstalled) {
    blockers.push('PyTorch-Metadaten konnten in der ACE-Step-Python-Umgebung nicht bestätigt werden.');
  }
  blockers.push(...getPythonCompatibilityBlockers(python, selectedBackend, platform));
  if (selectedBackend === 'cpu' && !python.aceStepApiAvailable) {
    blockers.push('Der CPU-Starter benötigt ACE_STEP_HOME\\acestep\\api_server.py; die lokale ACE-Step-API-Datei wurde nicht gefunden.');
  }
  if (selectedBackend !== 'cpu' && python.torchCpuBuild) {
    blockers.push('Die erkannte PyTorch-Installation ist ein CPU-Build. Für den gewählten CUDA-/ROCm-Start wird ein passendes GPU-PyTorch-Build benötigt.');
  }

  const selectedDitModel = report?.aceStep?.selectedDitModel;
  const incompleteSelectedDitModel = report?.aceStep?.incompleteSelectedDitModel;
  const selectedDitFileCount = Number(selectedDitModel?.fileCount || 0);
  const largestDitFileBytes = Number(selectedDitModel?.largestFileBytes || 0);
  const reportedFreeRamBytes = report?.hardware?.freeRamBytes;
  const freeRamKnown = Number.isFinite(reportedFreeRamBytes) && reportedFreeRamBytes >= 0;
  const freeRamBytes = freeRamKnown ? reportedFreeRamBytes : 0;
  if (incompleteSelectedDitModel?.scanIssue === 'checkpoint_path_outside_root') {
    blockers.push('Mindestens eine DiT-Gewichtsdatei oder ein referenzierter Shard liegt außerhalb des geprüften Checkpoint-Verzeichnisses; ein lokaler Modellstart bleibt gesperrt.');
  } else if (incompleteSelectedDitModel?.scanIssue === 'checkpoint_path_unreadable') {
    blockers.push('Mindestens eine DiT-Gewichtsdatei oder ein Index-Manifest konnte nicht sicher aufgelöst werden; ein lokaler Modellstart bleibt gesperrt.');
  } else if (incompleteSelectedDitModel) {
    blockers.push('Der Checkpoint des konfigurierten DiT-Hauptmodells hat ein unvollständiges oder ungültiges Shard-Manifest; alle referenzierten Gewichtungsdateien müssen vorhanden sein.');
  } else if (!selectedDitModel || !selectedDitFileCount || !largestDitFileBytes) {
    blockers.push('Der Checkpoint des konfigurierten DiT-Hauptmodells "' +
      String(report?.aceStep?.ditModelName || 'acestep-v15-turbo') +
      '" fehlt oder enthält keine unterstützte Gewichtungsdatei. Ein 5Hz-Language-Model allein ist kein DiT-Modell; der lokale Start bleibt gesperrt.');
  } else if (!freeRamKnown) {
    blockers.push('Der freie RAM-Messwert fehlt oder ist ungültig. Ohne bestätigten numerischen Messwert bleibt der lokale Modellstart gesperrt.');
  } else if (freeRamBytes < largestDitFileBytes) {
    blockers.push('Der freie RAM ist kleiner als die größte Gewichtungsdatei des konfigurierten DiT-Modells. Ein lokaler Modellstart wird vorsorglich blockiert.');
  }

  const warnings = selectedBackend === 'cpu'
    ? [
        'ACE-Step unterstützt CPU-Inferenz, sie ist jedoch deutlich langsamer. Dieser CPU-Starter verwendet DiT-only; 5Hz-/Sample-Modi sowie Training und LoRA sind nicht freigegeben.',
        'Der Checkpoint-/RAM-Vergleich ist nur eine Untergrenze und garantiert weder genügend Arbeitsspeicher noch eine erfolgreiche CPU-Inferenz.'
      ]
    : [
        'Dieser Vorabcheck prüft nur offensichtliche Voraussetzungen und ist keine Zusage ausreichenden GPU-VRAMs oder erfolgreicher ACE-Step-Inferenz.',
        'Die tatsächliche CUDA-/ROCm-Geräteverfügbarkeit muss der ACE-Step-Server beim Start weiterhin selbst bestätigen.',
        'Der Checkpoint-/RAM-Vergleich ist nur eine konservative Untergrenze und keine Modellbereitschaftsprüfung.'
      ];
  return {
    ok: blockers.length === 0,
    backend: selectedBackend,
    blockers,
    warnings
  };
}

export function formatReport(report) {
  const yesNo = value => value ? 'erreichbar' : 'nicht erreichbar';
  const lines = [
    'HalDo ACE-Step · lokale Nur-Lese-Prüfung',
    '',
    'ACE_STEP_HOME: ' + (report.aceStep.homeExists ? 'gefunden' : 'nicht gefunden'),
    'Python: ' + (report.aceStep.python.available
      ? report.aceStep.python.pythonVersion + ' · ' + report.aceStep.python.executable
      : report.aceStep.python.error),
    'PyTorch: ' + (report.aceStep.python.torchVersion || 'nicht installiert/ermittelbar') +
      (report.aceStep.python.torchCpuBuild ? ' · CPU-Build' : ''),
    'ACE-Step API-Code: ' + (report.aceStep.python.aceStepApiAvailable ? 'auffindbar' : 'nicht auffindbar'),
    'Checkpoint-Dateien gesamt: ' + report.aceStep.checkpointFileCount,
    'Checkpoint-Gesamtgröße: ' + (report.aceStep.checkpointBytes / (1024 ** 3)).toFixed(2) + ' GiB',
    'Checkpoint-Suchpfade:',
    ...report.aceStep.checkpointDirectories.map(item => '  ' + item.path + ': ' + (item.exists
      ? item.fileCount + ' Datei(en) · ' + (item.totalBytes / (1024 ** 3)).toFixed(2) + ' GiB'
      : 'nicht vorhanden') + (item.error ? ' · ' + item.error : '')),
    'Konfiguriertes DiT-Modell: ' + report.aceStep.ditModelName,
    'DiT-Hauptmodell: ' + (report.aceStep.selectedDitModel
      ? 'gefunden · ' + report.aceStep.selectedDitModel.fileCount + ' Gewichtungsdatei(en)'
      : 'nicht gefunden'),
    'Erkannte DiT-Modelle: ' + (report.aceStep.availableDitModels.length
      ? report.aceStep.availableDitModels.join(', ')
      : 'keine'),
    'RAM frei: ' + (Number.isFinite(report.hardware.freeRamGiB)
      ? report.hardware.freeRamGiB.toFixed(2) + ' GiB'
      : 'unbekannt') + ' von ' + (Number.isFinite(report.hardware.totalRamGiB)
      ? report.hardware.totalRamGiB.toFixed(2) + ' GiB'
      : 'unbekannt'),
    'HalDo-Bridge 8787: ' + yesNo(report.ports.haldoBridge8787),
    'ACE-Step API 8001: ' + yesNo(report.ports.aceStepApi8001),
    '',
    'Blocker / Hinweise:'
  ];
  if (report.blockers.length) report.blockers.forEach((value, index) => lines.push((index + 1) + '. ' + value));
  else lines.push('Keine offensichtlichen lokalen Blocker erkannt. Das beweist noch keine Modellbereitschaft.');
  lines.push(
    '',
    'Sicherheit: nur lokale Datei-/Metadaten- und Loopback-Portprüfung.',
    'Kein Modellstart, kein Download, kein Songauftrag und keine API-Schlüssel-Ausgabe.'
  );
  return lines.join('\n');
}

export async function runLocalEnvironmentCheck(options = {}) {
  const aceHome = safePath(options.aceHome || process.env.ACE_STEP_HOME || '');
  const userProfile = options.userProfile || process.env.USERPROFILE || os.homedir();
  const pythonDefault = aceHome
    ? path.join(aceHome, '.venv', process.platform === 'win32' ? 'Scripts' : 'bin',
      process.platform === 'win32' ? 'python.exe' : 'python')
    : '';
  const pythonExecutable = options.python || pythonDefault;
  const projectRoot = options.projectRoot || process.env.ACESTEP_PROJECT_ROOT || aceHome || process.cwd();
  const checkpointRoots = resolveCheckpointDirectories({
    aceHome,
    projectRoot,
    userProfile,
    checkpointDirectory: options.checkpointDirectory || process.env.ACESTEP_CHECKPOINTS_DIR,
    ditModelName: options.ditModelName || process.env.ACESTEP_CONFIG_PATH || 'acestep-v15-turbo'
  });

  const [aceHomeExists, checkpoints, bridge8787, aceStep8001] = await Promise.all([
    aceHome ? fs.stat(aceHome).then(stat => stat.isDirectory()).catch(() => false) : Promise.resolve(false),
    Promise.all(checkpointRoots.map(root => scanCheckpointDirectory(root))),
    probeLoopbackPort(8787),
    probeLoopbackPort(8001)
  ]);
  const python = probePythonMetadata(pythonExecutable, aceHome, options);
  return buildLocalEnvironmentReport({
    aceHome,
    aceHomeExists,
    python,
    checkpoints,
    ports: { bridge8787, aceStep8001 },
    hardware: { totalRamBytes: os.totalmem(), freeRamBytes: os.freemem() }
  });
}

export function formatHelp() {
  return [
    'Nutzung:',
    '  node scripts/check-haldo-acestep-local-environment.mjs --ace-home <Ordner> [--project-root <Ordner>] [--python <python.exe>] [--checkpoint-dir <Ordner>] [--json]',
    '  node scripts/check-haldo-acestep-local-environment.mjs --ace-home <Ordner> --local-start-preflight --backend <cuda|rocm|cpu>',
    '',
    'Prüft lokale Python-Metadaten, Checkpoint-Pfade, RAM und ausschließlich Loopback-Ports 8787/8001.',
    'Berücksichtigt ACESTEP_CHECKPOINTS_DIR, ACESTEP_PROJECT_ROOT, ACE_STEP_HOME sowie --project-root/--checkpoint-dir.',
    'Pfadpräfix ~/ wird wie in ACE-Step auf das aktuelle Benutzerverzeichnis erweitert.',
    'Prüft das konfigurierte DiT-Hauptmodell aus ACESTEP_CONFIG_PATH (Standard: acestep-v15-turbo); ein 5Hz-LM allein reicht nicht.',
    'Der lokale Start-Vorabcheck verlangt stabile Python-Version 3.11/3.12, PyTorch, Modellgewichte und eine konservative RAM-Untergrenze.',
    'Windows ROCm 7.2 benötigt Python 3.12; CPU-only-PyTorch ist nur bei Backend cpu zulässig.',
    'CUDA/ROCm benötigen ein GPU-fähiges PyTorch-Build.',
    'Der RAM-Vergleich ist nur eine Untergrenze und garantiert keine erfolgreiche Modellinferenz.',
    'Startet weder ACE-Step noch ein Modell. Es wird kein Download, Songauftrag oder externer Netzwerkzugriff ausgeführt.',
    'API-Schlüssel werden nicht gelesen oder ausgegeben.',
    ''
  ].join('\n') + '\n';
}

export async function main(argv = process.argv.slice(2), environment = process.env) {
  let args;
  try {
    args = parseArguments(argv);
  } catch {
    process.stderr.write('Unbekannte oder ungültige Option. Hilfe: node scripts/check-haldo-acestep-local-environment.mjs --help\n');
    return 2;
  }
  if (args.help) {
    process.stdout.write(formatHelp());
    return 0;
  }
  const report = await runLocalEnvironmentCheck({
    aceHome: args.aceHome || environment.ACE_STEP_HOME,
    projectRoot: args.projectRoot || environment.ACESTEP_PROJECT_ROOT,
    python: args.python,
    checkpointDirectory: args.checkpointDirectory || environment.ACESTEP_CHECKPOINTS_DIR,
    ditModelName: environment.ACESTEP_CONFIG_PATH || 'acestep-v15-turbo'
  });
  if (args.localStartPreflight) {
    const localStartPreflight = evaluateLocalStartPreflight(report, args.backend);
    if (args.json) {
      process.stdout.write(JSON.stringify({ ...report, localStartPreflight }, null, 2) + '\n');
    } else {
      const lines = [formatReport(report), '', localStartPreflight.ok
        ? 'Lokaler Modellstart: offensichtliche Vorbedingungen erfüllt.'
        : 'LOKALER MODELLSTART BLOCKIERT:'];
      localStartPreflight.blockers.forEach((value, index) => lines.push((index + 1) + '. ' + value));
      localStartPreflight.warnings.forEach(value => lines.push('Hinweis: ' + value));
      process.stdout.write(lines.join('\n') + '\n');
    }
    return localStartPreflight.ok ? 0 : 1;
  }
  process.stdout.write(args.json ? JSON.stringify(report, null, 2) + '\n' : formatReport(report) + '\n');
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(code => { process.exitCode = code; }).catch(() => {
    process.stderr.write('Die lokale ACE-Step-Nur-Lese-Prüfung ist unerwartet fehlgeschlagen.\n');
    process.exitCode = 2;
  });
}

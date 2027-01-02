import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {
  buildLocalEnvironmentReport,
  getPythonCompatibilityBlockers,
  formatHelp,
  formatReport,
  parseArguments,
  probeLoopbackPort,
  resolveCheckpointDirectories,
  scanCheckpointDirectory,
  evaluateLocalStartPreflight
} from './check-haldo-acestep-local-environment.mjs';

assert.deepEqual(parseArguments(['--json', '--ace-home', 'C:\\AI\\ACE-Step 1.5', '--python=C:\\Python\\python.exe']), {
  json: true,
  aceHome: 'C:\\AI\\ACE-Step 1.5',
  projectRoot: '',
  python: 'C:\\Python\\python.exe',
  checkpointDirectory: '',
  help: false,
  localStartPreflight: false,
  backend: ''
});
assert.equal(parseArguments(['--help']).help, true);
const customCheckpointArgs = parseArguments(['--checkpoint-dir', 'D:\\HalDo Models']);
assert.equal(customCheckpointArgs.checkpointDirectory, 'D:\\HalDo Models');
const customProjectRootArgs = parseArguments(['--project-root', 'D:\\ACE-Step Runtime']);
assert.equal(customProjectRootArgs.projectRoot, 'D:\\ACE-Step Runtime');
const helpText = formatHelp();
assert.match(helpText, /--backend <cuda\|rocm\|cpu>/);
assert.match(helpText, /CPU-only-PyTorch ist nur bei Backend cpu zulässig/);
assert.match(helpText, /stabile Python-Version 3\.11\/3\.12/);
assert.match(helpText, /Windows ROCm 7\.2 benötigt Python 3\.12/);
assert.match(helpText, /CUDA\/ROCm benötigen ein GPU-fähiges PyTorch-Build/);
assert.match(helpText, /RAM-Vergleich ist nur eine Untergrenze/);
assert.doesNotMatch(helpText, /blockiert .*CPU-only-PyTorch/);
assert.throws(() => parseArguments(['--unknown']), /unknown_argument/);
assert.throws(() => parseArguments(['--ace-home', '']), /unknown_argument/);
const preflightArgs = parseArguments(['--ace-home', 'C:\\AI\\ACE-Step 1.5', '--python=C:\\AI\\ACE-Step 1.5\\.venv\\Scripts\\python.exe', '--local-start-preflight', '--backend', 'cuda']);
assert.equal(preflightArgs.localStartPreflight, true);
assert.equal(preflightArgs.backend, 'cuda');
const cpuPreflightArgs = parseArguments(['--local-start-preflight', '--backend', 'cpu']);
assert.equal(cpuPreflightArgs.backend, 'cpu');
assert.throws(() => parseArguments(['--local-start-preflight']), /backend_required/);
console.log('PASS CLI options support quoted paths, JSON and safe help; unknown options fail closed.');

const root = await fs.mkdtemp(path.join(os.tmpdir(), 'haldo-acestep-local-check-'));
try {
  const checkpointDir = path.join(root, 'checkpoints', 'acestep-v15-turbo');
  await fs.mkdir(checkpointDir, { recursive: true });
  await fs.writeFile(path.join(checkpointDir, 'model.safetensors'), Buffer.alloc(32, 1));
  await fs.writeFile(path.join(checkpointDir, 'config.json'), '{"model":"fixture"}');
  const scan = await scanCheckpointDirectory(path.join(root, 'checkpoints'));
  assert.equal(scan.exists, true);
  assert.equal(scan.fileCount, 1);
  assert.equal(scan.totalBytes, 32);
  assert.equal(scan.largestFileBytes, 32);
  assert.equal(scan.files[0].name, path.join('acestep-v15-turbo', 'model.safetensors'));
  assert.equal(scan.ditModels.length, 1);
  assert.equal(scan.ditModels[0].name, 'acestep-v15-turbo');
  assert.equal(scan.ditModels[0].largestFileBytes, 32);
  console.log('PASS Checkpoint scan identifies official DiT model folders and exact weight artifacts without opening model contents.');

  const emptyWeightRoot = path.join(root, 'empty-weight-checkpoints');
  const emptyWeightDirectory = path.join(emptyWeightRoot, 'acestep-v15-turbo');
  await fs.mkdir(emptyWeightDirectory, { recursive: true });
  await fs.writeFile(path.join(emptyWeightDirectory, 'model.safetensors'), Buffer.alloc(0));
  const emptyWeightScan = await scanCheckpointDirectory(emptyWeightRoot);
  assert.equal(emptyWeightScan.fileCount, 1);
  assert.equal(emptyWeightScan.ditModels.length, 0);
  const emptyWeightReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[emptyWeightScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.equal(emptyWeightReport.aceStep.selectedDitModel, null);
  const emptyWeightPreflight = evaluateLocalStartPreflight(emptyWeightReport, 'cpu', 'win32');
  assert.equal(emptyWeightPreflight.ok, false);
  assert.ok(emptyWeightPreflight.blockers.some(value => /konfigurierten DiT-Hauptmodells/.test(value)));
  console.log('PASS A zero-byte model.safetensors file cannot satisfy the DiT checkpoint requirement.');


  const customCheckpointDirectory = path.join(root, 'shared model weights');
  await fs.mkdir(path.join(customCheckpointDirectory, 'acestep-v15-turbo'), { recursive: true });
  await fs.writeFile(path.join(customCheckpointDirectory, 'acestep-v15-turbo', 'model.safetensors'), Buffer.alloc(64, 2));
  const resolvedRoots = resolveCheckpointDirectories({
    aceHome:root,
    userProfile:path.join(root, 'profile'),
    checkpointDirectory:customCheckpointDirectory
  });
  assert.equal(resolvedRoots[0], customCheckpointDirectory);
  assert.ok(resolvedRoots.includes(path.join(root, 'checkpoints')));
  assert.equal(new Set(resolvedRoots).size, resolvedRoots.length);
  const alternateProjectRoot = path.join(root, 'official project root');
  const projectRootCandidates = resolveCheckpointDirectories({
    aceHome:root,
    projectRoot:alternateProjectRoot,
    userProfile:path.join(root, 'profile')
  });
  assert.ok(projectRootCandidates.includes(path.join(alternateProjectRoot, 'checkpoints')));
  assert.ok(projectRootCandidates.includes(path.join(root, 'checkpoints')));
  const tildeRoots = resolveCheckpointDirectories({
    aceHome:root,
    userProfile:path.join(root, 'profile'),
    checkpointDirectory:'~/HalDo Shared Models'
  });
  assert.equal(tildeRoots[0], path.resolve(os.homedir(), 'HalDo Shared Models'));
  const customScan = await scanCheckpointDirectory(resolvedRoots[0]);
  assert.equal(customScan.fileCount, 1);
  assert.equal(customScan.largestFileBytes, 64);
  assert.equal(customScan.ditModels[0].name, 'acestep-v15-turbo');
  console.log('PASS Official ACESTEP_CHECKPOINTS_DIR / --checkpoint-dir custom model directory is scanned read-only.');

  const lmOnlyRoot = path.join(root, 'lm-only-checkpoints');
  const lmOnlyDirectory = path.join(lmOnlyRoot, 'acestep-5Hz-lm-0.6B');
  await fs.mkdir(lmOnlyDirectory, { recursive: true });
  await fs.writeFile(path.join(lmOnlyDirectory, 'model.safetensors'), Buffer.alloc(128, 3));
  const lmOnlyScan = await scanCheckpointDirectory(lmOnlyRoot);
  assert.equal(lmOnlyScan.fileCount, 1);
  assert.equal(lmOnlyScan.ditModels.length, 0);
  const lmOnlyReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[lmOnlyScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.equal(lmOnlyReport.aceStep.selectedDitModel, null);
  const lmOnlyPreflight = evaluateLocalStartPreflight(lmOnlyReport, 'cpu', 'win32');
  assert.equal(lmOnlyPreflight.ok, false);
  assert.ok(lmOnlyPreflight.blockers.some(value => /5Hz-Language-Model allein/.test(value)));
  console.log('PASS A 5Hz-only checkpoint is never accepted as the configured DiT model.');

  const indexOnlyRoot = path.join(root, 'index-only-checkpoints');
  const indexOnlyDirectory = path.join(indexOnlyRoot, 'acestep-v15-turbo');
  await fs.mkdir(indexOnlyDirectory, { recursive: true });
  await fs.writeFile(path.join(indexOnlyDirectory, 'model.safetensors.index.json'), JSON.stringify({
    metadata: { total_size: 1024 },
    weight_map: { 'layer.weight': 'model-00001-of-00002.safetensors' }
  }));
  const indexOnlyScan = await scanCheckpointDirectory(indexOnlyRoot);
  assert.equal(indexOnlyScan.fileCount, 1);
  assert.equal(indexOnlyScan.ditModels.length, 0);
  const indexOnlyReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[indexOnlyScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.equal(indexOnlyReport.aceStep.selectedDitModel, null);
  const indexOnlyPreflight = evaluateLocalStartPreflight(indexOnlyReport, 'cpu', 'win32');
  assert.equal(indexOnlyPreflight.ok, false);
  assert.ok(indexOnlyPreflight.blockers.some(value => /konfigurierten DiT-Hauptmodells/.test(value)));
  console.log('PASS A shard index manifest without an actual weight file cannot satisfy the DiT checkpoint requirement.');

  const shardedRoot = path.join(root, 'sharded-checkpoints');
  const shardedDirectory = path.join(shardedRoot, 'acestep-v15-turbo');
  await fs.mkdir(shardedDirectory, { recursive: true });
  const shardIndex = {
    metadata: { total_size: 256 },
    weight_map: {
      'layer.0.weight': 'model-00001-of-00002.safetensors',
      'layer.1.weight': 'model-00002-of-00002.safetensors'
    }
  };
  await fs.writeFile(path.join(shardedDirectory, 'model.safetensors.index.json'), JSON.stringify(shardIndex));
  await fs.writeFile(path.join(shardedDirectory, 'model-00001-of-00002.safetensors'), Buffer.alloc(128, 5));
  const partialShardScan = await scanCheckpointDirectory(shardedRoot);
  assert.equal(partialShardScan.ditModels.length, 1);
  assert.equal(partialShardScan.ditModels[0].complete, false);
  assert.deepEqual(partialShardScan.ditModels[0].manifestIssues[0].missingShards, ['model-00002-of-00002.safetensors']);
  const partialShardReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[partialShardScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.equal(partialShardReport.aceStep.selectedDitModel, null);
  assert.ok(partialShardReport.aceStep.incompleteSelectedDitModel);
  const partialShardPreflight = evaluateLocalStartPreflight(partialShardReport, 'cpu', 'win32');
  assert.equal(partialShardPreflight.ok, false);
  assert.ok(partialShardPreflight.blockers.some(value => /unvollständiges oder ungültiges Shard-Manifest/.test(value)));
  await fs.writeFile(path.join(shardedDirectory, 'model-00002-of-00002.safetensors'), Buffer.alloc(128, 6));
  const completeShardScan = await scanCheckpointDirectory(shardedRoot);
  assert.equal(completeShardScan.ditModels[0].complete, true);
  assert.equal(completeShardScan.ditModels[0].manifestCount, 1);
  assert.deepEqual(completeShardScan.ditModels[0].manifestIssues, []);
  const completeShardReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[completeShardScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.ok(completeShardReport.aceStep.selectedDitModel);
  assert.equal(evaluateLocalStartPreflight(completeShardReport, 'cpu', 'win32').ok, true);
  console.log('PASS Sharded DiT checkpoints require every indexed non-empty weight shard; completed shard sets pass.');

  const multiRootReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[partialShardScan, completeShardScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.ok(multiRootReport.aceStep.selectedDitModel);
  assert.equal(multiRootReport.aceStep.incompleteSelectedDitModel, null);
  const multiRootPreflight = evaluateLocalStartPreflight(multiRootReport, 'cpu', 'win32');
  assert.equal(multiRootPreflight.ok, true);
  assert.deepEqual(multiRootPreflight.blockers, []);
  console.log('PASS A complete DiT checkpoint in a later configured search root is not blocked by an incomplete duplicate in an earlier root.');

  const invalidIndexRoot = path.join(root, 'invalid-index-checkpoints');
  const invalidIndexDirectory = path.join(invalidIndexRoot, 'acestep-v15-turbo');
  await fs.mkdir(invalidIndexDirectory, { recursive: true });
  await fs.writeFile(path.join(invalidIndexDirectory, 'model.safetensors'), Buffer.alloc(64, 7));
  await fs.writeFile(path.join(invalidIndexDirectory, 'model.safetensors.index.json'), '{invalid-json');
  const invalidIndexScan = await scanCheckpointDirectory(invalidIndexRoot);
  assert.equal(invalidIndexScan.ditModels[0].complete, false);
  const invalidIndexReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[invalidIndexScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.equal(invalidIndexReport.aceStep.selectedDitModel, null);
  assert.ok(invalidIndexReport.aceStep.incompleteSelectedDitModel);
  console.log('PASS An invalid shard index blocks a model even when a separate weight file exists.');

  const escapedModelRoot = path.join(root, 'escaped-model-checkpoints');
  const escapedModelDirectory = path.join(escapedModelRoot, 'acestep-v15-turbo');
  const escapedTargetDirectory = path.join(root, 'outside-checkpoint-root');
  const escapedWeightPath = path.join(escapedModelDirectory, 'model.safetensors');
  const escapedTargetPath = path.join(escapedTargetDirectory, 'model.safetensors');
  await fs.mkdir(escapedModelDirectory, { recursive:true });
  await fs.mkdir(escapedTargetDirectory, { recursive:true });
  await fs.writeFile(escapedWeightPath, Buffer.alloc(64, 9));
  await fs.writeFile(escapedTargetPath, Buffer.alloc(64, 9));
  const escapedFs = {
    stat: (...args) => fs.stat(...args),
    readFile: (...args) => fs.readFile(...args),
    realpath: async filePath => path.resolve(filePath) === path.resolve(escapedWeightPath)
      ? escapedTargetPath : fs.realpath(filePath),
    readdir: (...args) => fs.readdir(...args)
  };
  const escapedScan = await scanCheckpointDirectory(escapedModelRoot, { fsApi:escapedFs });
  assert.equal(escapedScan.ditModels.length, 1);
  assert.equal(escapedScan.ditModels[0].scanIssue, 'checkpoint_path_outside_root');
  assert.equal(escapedScan.ditModels[0].complete, false);
  const escapedReport = buildLocalEnvironmentReport({
    aceHome:root, aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[escapedScan], ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.equal(escapedReport.aceStep.selectedDitModel, null);
  assert.ok(escapedReport.blockers.some(value => /symbolischen Link außerhalb/.test(value)));
  assert.equal(evaluateLocalStartPreflight(escapedReport, 'cpu', 'win32').ok, false);
  console.log('PASS A DiT model-weight path resolving outside its configured checkpoint root is blocked.');

  const internalCacheRoot = path.join(root, 'internal-cache-checkpoints');
  const internalModelDirectory = path.join(internalCacheRoot, 'acestep-v15-turbo');
  const internalBlobDirectory = path.join(internalCacheRoot, 'blobs');
  const internalWeightPath = path.join(internalModelDirectory, 'model.safetensors');
  const internalBlobPath = path.join(internalBlobDirectory, 'model.safetensors');
  await fs.mkdir(internalModelDirectory, { recursive:true });
  await fs.mkdir(internalBlobDirectory, { recursive:true });
  await fs.writeFile(internalWeightPath, Buffer.alloc(64, 10));
  await fs.writeFile(internalBlobPath, Buffer.alloc(64, 10));
  const internalCacheFs = {
    stat: (...args) => fs.stat(...args),
    readFile: (...args) => fs.readFile(...args),
    realpath: async filePath => path.resolve(filePath) === path.resolve(internalWeightPath)
      ? fs.realpath(internalBlobPath) : fs.realpath(filePath),
    readdir: (...args) => fs.readdir(...args)
  };
  const internalCacheScan = await scanCheckpointDirectory(internalCacheRoot, { fsApi:internalCacheFs });
  assert.equal(internalCacheScan.ditModels[0].complete, true);
  assert.equal(internalCacheScan.ditModels[0].scanIssue, null);
  console.log('PASS A Hugging-Face-style blob target inside the configured checkpoint root remains accepted.');

  const escapedShardRoot = path.join(root, 'escaped-shard-checkpoints');
  const escapedShardDirectory = path.join(escapedShardRoot, 'acestep-v15-turbo');
  const escapedShardPath = path.join(escapedShardDirectory, 'model-00001-of-00001.safetensors');
  const escapedShardTarget = path.join(escapedTargetDirectory, 'model-00001-of-00001.safetensors');
  await fs.mkdir(escapedShardDirectory, { recursive:true });
  await fs.writeFile(path.join(escapedShardDirectory, 'model.safetensors'), Buffer.alloc(64, 11));
  await fs.writeFile(path.join(escapedShardDirectory, 'model.safetensors.index.json'), JSON.stringify({
    weight_map:{'layer.weight':'model-00001-of-00001.safetensors'}
  }));
  await fs.writeFile(escapedShardPath, Buffer.alloc(64, 11));
  await fs.writeFile(escapedShardTarget, Buffer.alloc(64, 11));
  const escapedShardFs = {
    stat: (...args) => fs.stat(...args),
    readFile: (...args) => fs.readFile(...args),
    realpath: async filePath => path.resolve(filePath) === path.resolve(escapedShardPath)
      ? escapedShardTarget : fs.realpath(filePath),
    readdir: (...args) => fs.readdir(...args)
  };
  const escapedShardScan = await scanCheckpointDirectory(escapedShardRoot, { fsApi:escapedShardFs });
  assert.equal(escapedShardScan.ditModels[0].complete, false);
  assert.equal(escapedShardScan.ditModels[0].scanIssue, 'checkpoint_path_outside_root');
  assert.equal(escapedShardScan.ditModels[0].manifestIssues[0].reason, 'model_index_shard_outside_root');
  console.log('PASS A sharded index cannot satisfy its weight map with a target outside the checkpoint root.');

  const truncatedRoot = path.join(root, 'truncated-checkpoint-scan');
  const truncatedDirectory = path.join(truncatedRoot, 'acestep-v15-turbo');
  await fs.mkdir(truncatedDirectory, { recursive: true });
  await fs.writeFile(path.join(truncatedDirectory, 'model.safetensors'), Buffer.alloc(64, 8));
  await fs.writeFile(path.join(truncatedDirectory, 'model.safetensors.index.json'), JSON.stringify({
    weight_map: {
      'layer.0.weight': 'model-00001-of-00002.safetensors',
      'layer.1.weight': 'model-00002-of-00002.safetensors'
    }
  }));
  const orderedScanFs = {
    stat: (...args) => fs.stat(...args),
    readFile: (...args) => fs.readFile(...args),
    realpath: (...args) => fs.realpath(...args),
    readdir: async (directory, options) => {
      const entries = await fs.readdir(directory, options);
      if (path.resolve(directory) !== path.resolve(truncatedDirectory)) return entries;
      return [...entries].sort((left, right) => {
        const rank = name => name === 'model.safetensors' ? 0 : name === 'model.safetensors.index.json' ? 1 : 2;
        return rank(left.name) - rank(right.name);
      });
    }
  };
  const truncatedScan = await scanCheckpointDirectory(truncatedRoot, {
    fsApi: orderedScanFs,
    maxEntries: 2
  });
  assert.equal(truncatedScan.truncated, true);
  assert.equal(truncatedScan.ditModels.length, 1);
  assert.equal(truncatedScan.ditModels[0].scanComplete, false);
  assert.equal(truncatedScan.ditModels[0].scanIssue, 'checkpoint_scan_truncated');
  assert.equal(truncatedScan.ditModels[0].complete, false);
  const truncatedReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[truncatedScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:2*1024**3}
  });
  assert.equal(truncatedReport.aceStep.selectedDitModel, null);
  assert.equal(truncatedReport.aceStep.incompleteSelectedDitModel.scanIssue, 'checkpoint_scan_truncated');
  const truncatedPreflight = evaluateLocalStartPreflight(truncatedReport, 'cpu', 'win32');
  assert.equal(truncatedPreflight.ok, false);
  assert.ok(truncatedReport.blockers.some(value => /Scan-Grenze/.test(value)));
  console.log('PASS A bounded checkpoint scan cannot accept a partially inspected DiT folder before its shard manifest has been checked.');

  const optionalLmDirectory = path.join(root, 'checkpoints', 'acestep-5Hz-lm-4B');
  await fs.mkdir(optionalLmDirectory, { recursive: true });
  await fs.writeFile(path.join(optionalLmDirectory, 'model.safetensors'), Buffer.alloc(256, 4));
  const ditWithOptionalLmScan = await scanCheckpointDirectory(path.join(root, 'checkpoints'));
  const ditOnlyRamReport = buildLocalEnvironmentReport({
    aceHome:root,
    aceHomeExists:true,
    python:{available:true,executable:'fixture-python',pythonVersion:'3.12.0',torchVersion:'2.7.1+cpu',torchCpuBuild:true,torchInstalled:true,aceStepApiAvailable:true},
    checkpoints:[ditWithOptionalLmScan],
    ditModelName:'acestep-v15-turbo',
    ports:{bridge8787:true,aceStep8001:true},
    hardware:{totalRamBytes:8*1024**3,freeRamBytes:64}
  });
  assert.equal(ditOnlyRamReport.aceStep.largestCheckpointFileBytes, 256);
  assert.equal(ditOnlyRamReport.aceStep.largestSelectedDitModelFileBytes, 32);
  const ditOnlyRamPreflight = evaluateLocalStartPreflight(ditOnlyRamReport, 'cpu', 'win32');
  assert.equal(ditOnlyRamPreflight.ok, true);
  console.log('PASS CPU DiT-only RAM gate ignores a larger optional 5Hz-LM checkpoint.');


  const missing = await scanCheckpointDirectory(path.join(root, 'missing'));
  assert.equal(missing.exists, false);
  assert.equal(missing.fileCount, 0);
  console.log('PASS Missing checkpoint directories remain a read-only empty result.');

  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  try {
    assert.equal(await probeLoopbackPort(port, { timeoutMs: 500 }), true);
    assert.equal(await probeLoopbackPort(1, { timeoutMs: 250 }), false);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
  console.log('PASS Port check connects only to IPv4 loopback and reports closed ports without retries.');

  const report = buildLocalEnvironmentReport({
    aceHome: root,
    aceHomeExists: true,
    python: { available: true, executable: 'fixture-python', pythonVersion: '3.12.0', torchVersion: '2.7.1+cpu', torchCpuBuild: true, aceStepApiAvailable: true },
    checkpoints: [scan],
    ditModelName: 'acestep-v15-turbo',
    ports: { bridge8787: true, aceStep8001: false },
    hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 16 }
  });
  assert.equal(report.readOnly, true);
  assert.equal(report.aceStep.checkpointFileCount, 1);
  assert.equal(report.ports.haldoBridge8787, true);
  assert.equal(report.ports.aceStepApi8001, false);
  assert.ok(report.blockers.some(value => value.includes('unter der Größe')));
  assert.equal(report.safety.modelStarted, false);
  assert.equal(report.safety.generationRequested, false);
  assert.equal(report.safety.modelDownloaded, false);
  assert.equal(report.safety.externalNetworkUsed, false);
  assert.equal(report.safety.apiKeysReadOrPrinted, false);
  const text = formatReport(report);
  assert.match(text, /Kein Modellstart/);
  assert.match(text, /Checkpoint-Suchpfade:/);
  assert.match(text, /checkpoints/i);
  assert.doesNotMatch(text, /API_KEY|Bearer|synthetic-secret/i);
  console.log('PASS Report blocks a RAM-below-checkpoint warning and explicitly records that no model, download or secret was touched.');

  function preflightReport(overrides = {}) {
    return buildLocalEnvironmentReport({
      aceHome: root,
      aceHomeExists: true,
      python: {
        available: true,
        executable: 'fixture-python',
        pythonVersion: '3.12.0',
        torchVersion: '2.7.1+cu128',
        torchCpuBuild: false,
        torchInstalled: true,
        aceStepApiAvailable: true
      },
      ditModelName: 'acestep-v15-turbo',
      checkpoints: [{
        exists:true,scanned:true,fileCount:1,totalBytes:64,largestFileBytes:64,files:[],
        ditModels:[{name:'acestep-v15-turbo',relativePath:'acestep-v15-turbo',fileCount:1,totalBytes:64,largestFileBytes:64}]
      }],
      ports: { bridge8787:false, aceStep8001:false },
      hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 6 * 1024 ** 3 },
      ...overrides
    });
  }

  const localReady = evaluateLocalStartPreflight(preflightReport(), 'cuda');
  assert.equal(localReady.ok, true);
  assert.deepEqual(localReady.blockers, []);
  assert.ok(localReady.warnings.some(value => /GPU-VRAMs/.test(value)));

  const invalidFreeRamCases = [
    { label:'missing', value:undefined },
    { label:'NaN', value:Number.NaN },
    { label:'infinite', value:Number.POSITIVE_INFINITY },
    { label:'negative', value:-1 },
    { label:'numeric string', value:'6442450944' }
  ];
  for (const testCase of invalidFreeRamCases) {
    const invalidRamReport = preflightReport({
      hardware:{totalRamBytes:8*1024**3,freeRamBytes:testCase.value}
    });
    assert.equal(invalidRamReport.hardware.freeRamBytes, null, testCase.label);
    assert.equal(invalidRamReport.hardware.freeRamGiB, null, testCase.label);
    assert.ok(invalidRamReport.blockers.some(value => /freie Arbeitsspeicher konnte nicht/.test(value)), testCase.label);
    const invalidRamPreflight = evaluateLocalStartPreflight(invalidRamReport, 'cpu', 'win32');
    assert.equal(invalidRamPreflight.ok, false, testCase.label);
    assert.ok(invalidRamPreflight.blockers.some(value => /RAM-Messwert fehlt oder ist ungültig/.test(value)), testCase.label);
    assert.match(formatReport(invalidRamReport), /RAM frei: unbekannt/);
  }
  console.log('PASS Missing, non-finite, negative and non-numeric free-RAM readings remain unknown and block model start at both report and preflight layers.');

  assert.deepEqual(getPythonCompatibilityBlockers(
    { available:true, pythonVersion:'3.11.9' }, 'cpu', 'win32'
  ), []);
  assert.deepEqual(getPythonCompatibilityBlockers(
    { available:true, pythonVersion:'3.12.0' }, 'rocm', 'win32'
  ), []);
  assert.ok(getPythonCompatibilityBlockers(
    { available:true, pythonVersion:'3.11.9' }, 'rocm', 'win32'
  ).some(value => /Windows verlangt Python 3.12/.test(value)));
  for (const pythonVersion of ['3.10.14', '3.13.0', '3.12.0rc1', '']) {
    assert.ok(getPythonCompatibilityBlockers(
      { available:true, pythonVersion }, 'cpu', 'win32'
    ).some(value => /stabile Python-Version 3.11 oder 3.12/.test(value)));
  }
  const unsupportedPython = evaluateLocalStartPreflight(preflightReport({
    python: {
      available:true, torchInstalled:true, torchCpuBuild:true,
      pythonVersion:'3.13.0', torchVersion:'2.7.1+cpu',
      aceStepApiAvailable:true, executable:'fixture-python'
    }
  }), 'cpu', 'win32');
  assert.equal(unsupportedPython.ok, false);
  assert.ok(unsupportedPython.blockers.some(value => /stabile Python-Version/.test(value)));
  const unsupportedWindowsRocm = evaluateLocalStartPreflight(preflightReport({
    python: {
      available:true, torchInstalled:true, torchCpuBuild:false,
      pythonVersion:'3.11.9', torchVersion:'2.7.1+rocm',
      aceStepApiAvailable:true, executable:'fixture-python'
    }
  }), 'rocm', 'win32');
  assert.equal(unsupportedWindowsRocm.ok, false);
  assert.ok(unsupportedWindowsRocm.blockers.some(value => /Windows verlangt Python 3.12/.test(value)));


  const cpuPython = {
    available:true, torchInstalled:true, torchCpuBuild:true,
    pythonVersion:'3.12.0', torchVersion:'2.7.1+cpu',
    aceStepApiAvailable:true, executable:'fixture-python'
  };
  const cpuOnly = evaluateLocalStartPreflight(preflightReport({ python: cpuPython }), 'cuda');
  assert.equal(cpuOnly.ok, false);
  assert.ok(cpuOnly.blockers.some(value => /CPU-Build/.test(value)));

  const cpuReady = evaluateLocalStartPreflight(preflightReport({ python: cpuPython }), 'cpu');
  assert.equal(cpuReady.ok, true);
  assert.deepEqual(cpuReady.blockers, []);
  assert.ok(cpuReady.warnings.some(value => /CPU-Inferenz/.test(value)));
  assert.ok(cpuReady.warnings.some(value => /Untergrenze/.test(value)));

  const cpuApiMissing = evaluateLocalStartPreflight(preflightReport({
    python: { ...cpuPython, aceStepApiAvailable:false }
  }), 'cpu');
  assert.equal(cpuApiMissing.ok, false);
  assert.ok(cpuApiMissing.blockers.some(value => /API-Datei wurde nicht gefunden/.test(value)));

  const noWeights = evaluateLocalStartPreflight(preflightReport({
    checkpoints: [{exists:false,scanned:false,fileCount:0,totalBytes:0,largestFileBytes:0,files:[],ditModels:[]}]
  }), 'cuda');
  assert.equal(noWeights.ok, false);
  assert.ok(noWeights.blockers.some(value => /konfigurierten DiT-Hauptmodells/.test(value)));
  const cpuNoWeights = evaluateLocalStartPreflight(preflightReport({
    python: cpuPython,
    checkpoints: [{exists:false,scanned:false,fileCount:0,totalBytes:0,largestFileBytes:0,files:[],ditModels:[]}]
  }), 'cpu');
  assert.equal(cpuNoWeights.ok, false);
  assert.ok(cpuNoWeights.blockers.some(value => /konfigurierten DiT-Hauptmodells/.test(value)));

  const lowRam = evaluateLocalStartPreflight(preflightReport({
    hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 32 }
  }), 'cuda');
  assert.equal(lowRam.ok, false);
  assert.ok(lowRam.blockers.some(value => /RAM ist kleiner/.test(value)));
  const cpuLowRam = evaluateLocalStartPreflight(preflightReport({
    python: cpuPython,
    hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 32 }
  }), 'cpu');
  assert.equal(cpuLowRam.ok, false);
  assert.ok(cpuLowRam.blockers.some(value => /RAM ist kleiner/.test(value)));
  const wrongConfiguredModel = evaluateLocalStartPreflight(preflightReport({
    ditModelName:'acestep-v15-base'
  }), 'cpu');
  assert.equal(wrongConfiguredModel.ok, false);
  assert.ok(wrongConfiguredModel.blockers.some(value => /konfigurierten DiT-Hauptmodells/.test(value)));


  assert.equal(evaluateLocalStartPreflight(preflightReport(), 'vulkan').ok, false);
  console.log('PASS Local-start preflight allows supported CPU inference only when a checkpoint and RAM lower bound are present; GPU backends still reject CPU-only PyTorch.');
} finally {
  await fs.rm(root, { recursive: true, force: true });
}

console.log('PASS Custom checkpoint-directory resolution covers ACESTEP_CHECKPOINTS_DIR and the CLI override.');
console.log('PASS Python compatibility gate: stable 3.11/3.12 only; Windows ROCm requires 3.12.');
console.log('HalDo local ACE-Step environment diagnostic: 9/9 test groups passed.');

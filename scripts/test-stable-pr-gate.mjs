import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { minimatch } from 'minimatch';
import { parse } from 'yaml';

const baseSha = process.env.BASE_SHA;
const headSha = process.env.HEAD_SHA;
const prNumber = Number(process.env.PR_NUMBER);
const repository = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const apiVersion = '2022-11-28';
const maxPolls = 200;
const pollIntervalMs = 15_000;

for (const [label, value] of Object.entries({
  BASE_SHA: baseSha, HEAD_SHA: headSha, PR_NUMBER: process.env.PR_NUMBER,
  GITHUB_REPOSITORY: repository, GITHUB_TOKEN: token
})) {
  assert.ok(value, label + ' is required.');
}
assert.match(baseSha, /^[0-9a-f]{40}$/);
assert.match(headSha, /^[0-9a-f]{40}$/);
assert.ok(Number.isInteger(prNumber) && prNumber > 0, 'PR_NUMBER must be a positive integer.');
assert.match(repository, /^[^/]+\/[^/]+$/);

const workflowsDir = '.github/workflows';
const gateWorkflowPath = workflowsDir + '/validate-stable-pr-gate.yml';
const docOnlyPushExceptions = new Map([
  ['validate-welcome-experience.yml', new Set([
    'docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md',
    'docs/HALDO_IMAGE_BRIEF_AND_ASSET_REGISTER.md'
  ])]
]);

function git(args, options = {}) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, ...options });
}

function eventObject(workflow) {
  return workflow.on ?? workflow['on'] ?? {};
}

function objectOrEmpty(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function asArray(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function assertNoDuplicatePatterns(patterns, label, workflowPath) {
  const duplicates = patterns.filter((pattern, index) => patterns.indexOf(pattern) !== index);
  assert.deepEqual([...new Set(duplicates)], [],
    workflowPath + ' must not contain duplicate ' + label + ' entries.');
}

function testDuplicatePatternGuard() {
  for (const label of ['push.paths', 'pull_request.paths']) {
    assert.throws(
      () => assertNoDuplicatePatterns(['fixture.mjs', 'fixture.mjs'], label, 'fixture.yml'),
      /must not contain duplicate/
    );
  }
  console.log('PASS duplicate-path guard rejects repeated push.paths and pull_request.paths entries.');
}

function patternMatches(path, pattern) {
  const negative = pattern.startsWith('!');
  const raw = negative ? pattern.slice(1) : pattern;
  assert.ok(raw.length > 0, 'Path filter contains an empty pattern.');
  return minimatch(path, raw, { dot: true, matchBase: false, nocase: false });
}

function matchesOrderedPatterns(path, patterns) {
  let included = false;
  for (const pattern of patterns) {
    if (typeof pattern !== 'string') throw new Error('Path patterns must be strings.');
    if (patternMatches(path, pattern)) included = !pattern.startsWith('!');
  }
  return included;
}

function matchesPathFilter(files, eventConfig) {
  const config = objectOrEmpty(eventConfig);
  if (Array.isArray(eventConfig) || eventConfig === null || typeof eventConfig !== 'object') {
    return true;
  }
  const include = asArray(config.paths);
  const ignore = asArray(config['paths-ignore']);
  if (include.length) return files.some(file => matchesOrderedPatterns(file, include));
  if (ignore.length) {
    return files.some(file => !ignore.some(pattern => {
      assert.equal(typeof pattern, 'string', 'paths-ignore patterns must be strings.');
      return minimatch(file, pattern, { dot: true, matchBase: false, nocase: false });
    }));
  }
  return true;
}

function workflowTargetsChangedPr(workflow, files, baseBranch) {
  const prEvent = eventObject(workflow).pull_request;
  if (prEvent === undefined) return false;
  const config = objectOrEmpty(prEvent);
  if (!branchAllowsMain({ ...config, branches: config.branches ?? [baseBranch] })) return false;
  return matchesPathFilter(files, prEvent);
}

function testAddedWorkflowSelection() {
  const workflowPath = '.github/workflows/validate-new-contract.yml';
  const matchingWorkflow = {
    on: { pull_request: { branches: ['main'], paths: [workflowPath] } }
  };
  const wrongBranchWorkflow = {
    on: { pull_request: { branches: ['release'], paths: [workflowPath] } }
  };
  const wrongPathWorkflow = {
    on: { pull_request: { branches: ['main'], paths: ['docs/**'] } }
  };
  const pushOnlyWorkflow = {
    on: { push: { branches: ['main'] } }
  };
  assert.equal(workflowTargetsChangedPr(matchingWorkflow, [workflowPath], 'main'), true,
    'A newly added main-targeting workflow matching changed paths must be expected.');
  assert.equal(workflowTargetsChangedPr(wrongBranchWorkflow, [workflowPath], 'main'), false,
    'A new workflow targeting another branch must not be expected for main.');
  assert.equal(workflowTargetsChangedPr(wrongPathWorkflow, [workflowPath], 'main'), false,
    'A new workflow with non-matching path filters must not be expected.');
  assert.equal(workflowTargetsChangedPr(pushOnlyWorkflow, [workflowPath], 'main'), false,
    'A push-only workflow must not be expected in pull-request aggregation.');
  console.log('PASS newly added workflow selection: matching main PR workflows are included; other branches, paths and push-only triggers are excluded.');
}

function branchAllowsMain(eventConfig) {
  if (!eventConfig || typeof eventConfig !== 'object' || Array.isArray(eventConfig)) return true;
  const include = asArray(eventConfig.branches);
  const ignore = asArray(eventConfig['branches-ignore']);
  if (include.length && !matchesOrderedPatterns('main', include)) return false;
  if (ignore.some(pattern => minimatch('main', pattern, { dot: true, matchBase: false }))) return false;
  return true;
}

function parseWorkflow(source, path) {
  const document = parse(source, { version: '1.2', uniqueKeys: true });
  assert.ok(document && typeof document === 'object', path + ' must contain a YAML mapping.');
  return document;
}

function readWorkflowsFromCheckout() {
  return readdirSync(workflowsDir)
    .filter(name => /\.ya?ml$/i.test(name))
    .sort()
    .map(name => {
      const path = workflowsDir + '/' + name;
      return { name, path, document: parseWorkflow(readFileSync(path, 'utf8'), path) };
    });
}

function auditPathFilterCoverage(workflows) {
  testDuplicatePatternGuard();
  testAddedWorkflowSelection();
  let paired = 0;
  let exceptions = 0;
  for (const { name, path, document } of workflows) {
    const triggers = eventObject(document);
    const pushEvent = triggers.push;
    const prEvent = triggers.pull_request;
    const pushConfig = objectOrEmpty(pushEvent);
    const prConfig = objectOrEmpty(prEvent);
    const pushPaths = asArray(pushConfig.paths);
    const prPaths = asArray(prConfig.paths);

    if (pushPaths.length) assertNoDuplicatePatterns(pushPaths, 'push.paths', path);
    if (prPaths.length) assertNoDuplicatePatterns(prPaths, 'pull_request.paths', path);

    if (!pushPaths.length || !prPaths.length) continue;
    paired++;
    const allowed = docOnlyPushExceptions.get(name) ?? new Set();
    const missingFromPr = [...new Set(pushPaths)].filter(pattern => !prPaths.includes(pattern) && !allowed.has(pattern));
    assert.deepEqual(missingFromPr, [],
      path + ' has push.paths entries missing from pull_request.paths: ' + missingFromPr.join(', '));
    const missingFromPush = [...new Set(prPaths)].filter(pattern => !pushPaths.includes(pattern));
    assert.deepEqual(missingFromPush, [],
      path + ' has pull_request.paths entries missing from push.paths: ' + missingFromPush.join(', '));
    exceptions += [...new Set(pushPaths)].filter(pattern => !prPaths.includes(pattern) && allowed.has(pattern)).length;
  }

  const gate = workflows.find(item => item.path === gateWorkflowPath);
  assert.ok(gate, 'The stable PR gate workflow must be present in the checkout.');
  const gatePr = objectOrEmpty(eventObject(gate.document).pull_request);
  assert.ok(branchAllowsMain(gatePr), 'The stable PR gate must include the main target branch.');
  assert.equal(gatePr.paths, undefined, 'The stable PR gate must not use a paths filter.');
  assert.equal(gatePr['paths-ignore'], undefined, 'The stable PR gate must not use a paths-ignore filter.');
  console.log('PASS workflow YAML: ' + workflows.length + ' workflow files parsed.');
  console.log('PASS path-filter coverage: ' + paired + ' push/PR workflow pairs checked; ' + exceptions + ' documented documentation-only exception(s).');
  console.log('PASS stable PR gate trigger: pull_request on main with no path filter.');
}

function changedFilesBetween(base, head) {
  const output = git(['diff', '--name-only', '-z', '--diff-filter=ACMRTD', base + '...' + head]);
  return output.split('\0').filter(Boolean);
}

function checkChangedSourceFiles(files) {
  let checkedJs = 0;
  let checkedJson = 0;
  for (const file of files) {
    if (!existsSync(file)) continue;
    if (/\.(?:js|mjs|cjs)$/i.test(file)) {
      const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
      assert.equal(result.status, 0,
        'JavaScript syntax check failed for ' + file + '\n' + (result.stderr || result.stdout || ''));
      checkedJs++;
    } else if (/\.json$/i.test(file)) {
      try {
        JSON.parse(readFileSync(file, 'utf8'));
      } catch (error) {
        throw new Error('Invalid JSON in changed file ' + file + ': ' + error.message);
      }
      checkedJson++;
    }
  }
  console.log('PASS changed-source syntax: ' + checkedJs + ' JavaScript file(s) and ' + checkedJson + ' JSON file(s) checked.');
}

function baselineWorkflowExpectations(base, files, baseBranch) {
  const basePaths = git(['ls-tree', '-r', '--name-only', base, '--', workflowsDir])
    .split('\n').filter(Boolean);
  const headPaths = git(['ls-tree', '-r', '--name-only', headSha, '--', workflowsDir])
    .split('\n').filter(Boolean);
  const basePathSet = new Set(basePaths);
  const baselineExpected = [];
  const addedExpected = [];

  // Existing workflows are selected from the trusted base commit. A PR cannot
  // remove or weaken an established check by editing its workflow trigger.
  for (const workflowPath of basePaths.filter(path => /\.ya?ml$/i.test(path))) {
    // The gate must not wait for its own workflow run; that would deadlock this job.
    if (workflowPath === gateWorkflowPath) continue;
    const source = git(['show', base + ':' + workflowPath]);
    const document = parseWorkflow(source, workflowPath + ' at base');
    if (workflowTargetsChangedPr(document, files, baseBranch)) {
      baselineExpected.push(workflowPath);
    }
  }

  // Newly added workflows have no base-commit definition to select from.
  // Include only new YAML workflows whose PR trigger targets main and whose
  // own path filters match this change set. The gate remains explicitly excluded.
  for (const workflowPath of headPaths.filter(path => /\.ya?ml$/i.test(path))) {
    if (basePathSet.has(workflowPath) || workflowPath === gateWorkflowPath) continue;
    const source = git(['show', headSha + ':' + workflowPath]);
    const document = parseWorkflow(source, workflowPath + ' at PR head');
    if (workflowTargetsChangedPr(document, files, baseBranch)) {
      addedExpected.push(workflowPath);
    }
  }

  console.log('PASS base workflow selection: ' + baselineExpected.length +
    ' existing path-filtered workflow(s) match the PR change set.');
  console.log('PASS new workflow selection: ' + addedExpected.length +
    ' newly added PR workflow(s) match the PR change set.');
  if (addedExpected.length) {
    for (const path of addedExpected.sort()) console.log('  NEW ' + path);
  }

  return [...new Set([...baselineExpected, ...addedExpected])].sort();
}

async function fetchRuns() {
  const url = new URL('https://api.github.com/repos/' + repository + '/actions/runs');
  url.searchParams.set('event', 'pull_request');
  url.searchParams.set('head_sha', headSha);
  url.searchParams.set('per_page', '100');
  const response = await fetch(url, {
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': apiVersion
    }
  });
  const body = await response.text();
  assert.ok(response.ok, 'GitHub Actions runs API returned HTTP ' + response.status + ': ' + body.slice(0, 1200));
  const parsed = JSON.parse(body);
  return asArray(parsed.workflow_runs).filter(run => {
    if (run.head_sha !== headSha) return false;
    const associated = asArray(run.pull_requests).some(item => Number(item.number) === prNumber);
    return associated || run.head_branch === process.env.HEAD_BRANCH;
  });
}

function latestRunForPath(runs, path) {
  return runs
    .filter(run => run.path === path)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || Number(b.run_number) - Number(a.run_number))[0];
}

async function fetchRunDetails(run) {
  assert.ok(Number.isSafeInteger(Number(run.id)) && Number(run.id) > 0,
    'Workflow run ID must be a positive integer before confirming its state.');
  const url = new URL('https://api.github.com/repos/' + repository + '/actions/runs/' + run.id);
  const response = await fetch(url, {
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': apiVersion
    }
  });
  const body = await response.text();
  assert.ok(response.ok, 'GitHub Actions single-run API returned HTTP ' +
    response.status + ': ' + body.slice(0, 1200));
  const parsed = JSON.parse(body);
  assert.equal(Number(parsed.id), Number(run.id),
    'GitHub Actions single-run response must match the candidate run ID.');
  return parsed;
}

async function waitForExpectedWorkflows(expected) {
  if (expected.length === 0) {
    console.log('PASS scoped workflow aggregation: no path-filtered workflow was expected for this change set.');
    return;
  }
  console.log('Expected scoped workflows for PR #' + prNumber + ':\n' + expected.map(path => '  - ' + path).join('\n'));

  for (let attempt = 1; attempt <= maxPolls; attempt++) {
    const runs = await fetchRuns();
    const missing = [];
    const running = [];
    const failed = [];

    for (const path of expected) {
      const run = latestRunForPath(runs, path);
      if (!run) {
        missing.push(path);
      } else if (run.status !== 'completed') {
        running.push({ path, status: run.status, url: run.html_url });
      } else if (run.conclusion !== 'success') {
        // The Actions list endpoint can briefly expose a stale completed
        // conclusion while the canonical single-run endpoint still reports
        // queued/in-progress. Confirm every failure against the exact run ID
        // before rejecting the PR; never accept an unconfirmed success.
        const confirmedRun = await fetchRunDetails(run);
        if (confirmedRun.status !== 'completed') {
          running.push({
            path,
            status: confirmedRun.status,
            url: confirmedRun.html_url || run.html_url
          });
        } else if (confirmedRun.conclusion !== 'success') {
          failed.push({
            path,
            conclusion: confirmedRun.conclusion,
            url: confirmedRun.html_url || run.html_url
          });
        }
      }
    }

    if (failed.length) {
      throw new Error('One or more required scoped workflow runs did not succeed:\n' +
        failed.map(item => item.path + ' → ' + item.conclusion + ' (' + item.url + ')').join('\n'));
    }
    if (!missing.length && !running.length) {
      console.log('PASS scoped workflow aggregation: all ' + expected.length + ' expected workflow run(s) completed successfully.');
      for (const path of expected) {
        const run = latestRunForPath(runs, path);
        console.log('  SUCCESS ' + path + ' — run #' + run.run_number + ' ' + run.html_url);
      }
      return;
    }
    console.log('Waiting for scoped workflows (attempt ' + attempt + '/' + maxPolls + '): ' +
      missing.length + ' not yet queued, ' + running.length + ' running.');
    if (attempt < maxPolls) await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
  }

  const finalRuns = await fetchRuns();
  const outstanding = expected.filter(path => {
    const run = latestRunForPath(finalRuns, path);
    return !run || run.status !== 'completed';
  });
  throw new Error('Timed out waiting for expected scoped workflow runs: ' + outstanding.join(', '));
}

assert.ok(git(['cat-file', '-e', baseSha + '^{commit}']) !== undefined);
assert.ok(git(['cat-file', '-e', headSha + '^{commit}']) !== undefined);

const changedFiles = changedFilesBetween(baseSha, headSha);
assert.ok(changedFiles.length > 0, 'The pull request diff must contain at least one changed file.');
console.log('PR #' + prNumber + ' change set: ' + changedFiles.length + ' file(s).');

const workflows = readWorkflowsFromCheckout();
auditPathFilterCoverage(workflows);
checkChangedSourceFiles(changedFiles);

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const baseBranch = event.pull_request?.base?.ref ?? 'main';
assert.equal(baseBranch, 'main', 'This required gate is scoped to pull requests targeting main.');
const expected = baselineWorkflowExpectations(baseSha, changedFiles, baseBranch);
console.log('PASS total scoped workflow selection: ' + expected.length + ' baseline/new workflow run(s) must succeed.');
await waitForExpectedWorkflows(expected);
console.log('PASS HalDo Stable PR Gate: baseline contracts, changed-file syntax, workflow trigger coverage and scoped CI aggregation all passed.');

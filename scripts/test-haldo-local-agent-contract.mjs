import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

const workflow = await readFile('.github/workflows/haldo-local-agent.yml', 'utf8');
const validation = await readFile('.github/workflows/validate-haldo-local-agent.yml', 'utf8');
const setup = await readFile('docs/HALDO_LOCAL_AGENT_SETUP.md', 'utf8');
const actionlintConfig = await readFile('.github/actionlint.yaml', 'utf8');

assert.match(workflow, /^on:\n  issue_comment:\n    types: \[created\]/m);
assert.match(workflow, /github\.event\.issue\.pull_request/);
assert.match(workflow, /github\.event\.comment\.user\.login == 'haldoaios-Official'/);
assert.match(workflow, /contains\(fromJSON\(/);
assert.ok(workflow.includes('runs-on: [self-hosted, Windows, X64, haldo-local, haldo-ephemeral]'), 'Runner must require both local and ephemeral labels.');
assert.match(workflow, /contents: read/);
assert.match(workflow, /^permissions:\n  contents: read$/m);
assert.match(workflow, /pull-requests: read/);
const selfHostedJob = workflow.match(/  run-allowlisted-suite:[\s\S]*?(?=\n  publish-result:)/)?.[0] || '';
const hostedReporterJob = workflow.match(/  publish-result:[\s\S]*$/)?.[0] || '';
assert.ok(selfHostedJob, 'The isolated Windows job must exist.');
assert.ok(hostedReporterJob, 'The result reporter must be a separate hosted job.');
assert.match(selfHostedJob, /permissions:\n      contents: read/);
assert.doesNotMatch(selfHostedJob, /issues:\s*write|pull-requests:\s*(read|write)|GITHUB_TOKEN|GH_TOKEN|Invoke-RestMethod/i);
assert.match(hostedReporterJob, /runs-on: ubuntu-latest/);
assert.match(hostedReporterJob, /needs: \[validate-request, run-allowlisted-suite\]/);
assert.match(hostedReporterJob, /if: always\(\) && needs\.validate-request\.result == 'success'/);
assert.match(hostedReporterJob, /permissions:\n      issues: write/);
assert.match(hostedReporterJob, /GH_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}/);
assert.match(hostedReporterJob, /curl --fail[\s\S]*?-X POST/);
assert.match(hostedReporterJob, /\/issues\/\$\{HALDO_PR_NUMBER\}\/comments/);
function extractBashRunBlock(jobYaml, label) {
  const lines = jobYaml.split('\n');
  const runIndex = lines.findIndex(line => line.trim() === 'run: |');
  assert.ok(runIndex >= 0, label + ' must declare one Bash script.');
  const runIndent = (lines[runIndex].match(/^ */) || [''])[0].length;
  const blockIndent = runIndent + 2;
  const scriptLines = [];
  for (const line of lines.slice(runIndex + 1)) {
    if (line.trim() === '') {
      scriptLines.push('');
      continue;
    }
    const currentIndent = (line.match(/^ */) || [''])[0].length;
    if (currentIndent < blockIndent) break;
    scriptLines.push(line.slice(blockIndent));
  }
  while (scriptLines.length && scriptLines.at(-1) === '') scriptLines.pop();
  assert.ok(scriptLines.length > 0, label + ' Bash script must not be empty.');
  return scriptLines.join('\n');
}

const validationJob = workflow.match(/  validate-request:[\s\S]*?(?=\n  run-allowlisted-suite:)/)?.[0] || '';
assert.ok(validationJob, 'The hosted PR-validation job must exist.');
const preflightScript = extractBashRunBlock(validationJob, 'Hosted PR validation');
const reporterScript = extractBashRunBlock(hostedReporterJob, 'Hosted result reporter');
const exactCommandGate = preflightScript.match(/case "\$\{HALDO_AGENT_COMMAND\}" in[\s\S]*?\besac/);
assert.ok(exactCommandGate, 'Hosted preflight must validate the comment command with case-sensitive Bash matching.');
for (const command of ['/haldo-local-agent status','/haldo-local-agent triage','/haldo-local-agent inventory','/haldo-local-agent workbench','/haldo-local-agent full-safe']) {
  execFileSync('bash', ['-c', exactCommandGate[0]], { env: { ...process.env, HALDO_AGENT_COMMAND: command } });
}
for (const command of ['/HALDO-LOCAL-AGENT inventory','/haldo-local-agent INVENTORY','/haldo-local-agent inventory ','x/haldo-local-agent inventory']) {
  assert.throws(() => execFileSync('bash', ['-c', exactCommandGate[0]], { env: { ...process.env, HALDO_AGENT_COMMAND: command } }),
    undefined, 'Case-sensitive exact command gate must reject: ' + JSON.stringify(command));
}
console.log('PASS: The exact Bash gate accepts all five allow-listed commands and rejects case variants, prefixes and trailing whitespace.');
execFileSync('bash', ['-n'], { input: preflightScript, encoding: 'utf8' });
execFileSync('bash', ['-n'], { input: reporterScript, encoding: 'utf8' });

const jqFilterMatch = workflow.match(/jq -e --arg repository "\$\{GITHUB_REPOSITORY\}" '([\s\S]*?)'\s*<<< "\$\{pull_json\}"/);
assert.ok(jqFilterMatch, 'The hosted PR-validation job must contain its reviewed jq trust filter.');
const jqFilter = jqFilterMatch[1];
const trustedRepository = 'haldoaios-Official/HalDo';
const validPull = {
  state: 'open',
  draft: false,
  base: { ref: 'main', repo: { full_name: trustedRepository } },
  user: { login: 'haldoaios-Official' },
  head: {
    user: { login: 'haldoaios-Official' },
    repo: { full_name: trustedRepository },
    sha: 'a'.repeat(40)
  }
};
const cloneValidPull = () => JSON.parse(JSON.stringify(validPull));
const rejectedPulls = [];
const draftPull = cloneValidPull();
draftPull.draft = true;
rejectedPulls.push(['draft PR', draftPull]);
const closedPull = cloneValidPull();
closedPull.state = 'closed';
rejectedPulls.push(['closed PR', closedPull]);
const wrongBase = cloneValidPull();
wrongBase.base.ref = 'feature/other';
rejectedPulls.push(['non-main base', wrongBase]);
const wrongBaseRepository = cloneValidPull();
wrongBaseRepository.base.repo.full_name = 'someone-else/HalDo';
rejectedPulls.push(['different target repository', wrongBaseRepository]);
const wrongAuthor = cloneValidPull();
wrongAuthor.user.login = 'untrusted-contributor';
rejectedPulls.push(['different PR author', wrongAuthor]);
const wrongHeadOwner = cloneValidPull();
wrongHeadOwner.head.user.login = 'untrusted-contributor';
rejectedPulls.push(['different head owner', wrongHeadOwner]);
const forkHead = cloneValidPull();
forkHead.head.repo.full_name = 'untrusted-contributor/HalDo';
rejectedPulls.push(['fork head repository', forkHead]);
const shortSha = cloneValidPull();
shortSha.head.sha = 'a'.repeat(39);
rejectedPulls.push(['short commit SHA', shortSha]);
const uppercaseSha = cloneValidPull();
uppercaseSha.head.sha = 'A'.repeat(40);
rejectedPulls.push(['non-canonical commit SHA', uppercaseSha]);
const missingHeadRepository = cloneValidPull();
missingHeadRepository.head.repo = null;
rejectedPulls.push(['missing head repository', missingHeadRepository]);

const runJqGate = pull => execFileSync(
  'jq',
  ['-e', '--arg', 'repository', trustedRepository, jqFilter],
  { input: JSON.stringify(pull), encoding: 'utf8' }
).trim();
assert.equal(runJqGate(validPull), 'true', 'The exact jq filter must accept the trusted owner PR.');
for (const [label, pull] of rejectedPulls) {
  assert.throws(() => runJqGate(pull), undefined, 'The exact jq filter must reject: ' + label);
}
console.log('PASS: Both hosted Bash blocks pass bash -n syntax validation.');
console.log('PASS: The exact PR trust filter accepts the valid owner PR and rejects ' + rejectedPulls.length + ' untrusted/invalid cases.');

assert.doesNotMatch(workflow, /actions: write/);
assert.doesNotMatch(workflow, /pull_request_target/);
assert.match(workflow, /validate-request:\n[\s\S]*?runs-on: ubuntu-latest/);
assert.match(workflow, /head\.repo\.full_name/);
assert.match(workflow, /head\.user\.login/);
assert.match(workflow, /base\.ref/);
assert.match(workflow, /user\.login/);
assert.match(workflow, /needs: validate-request/);
assert.match(workflow, /if: needs\.validate-request\.result == 'success'/);
assert.match(workflow, /ref: \$\{\{ needs\.validate-request\.outputs\.head_sha \}\}/);
assert.doesNotMatch(workflow, /Resolve and validate the trusted PR head/);
assert.ok(workflow.indexOf('validate-request:') < workflow.indexOf('run-allowlisted-suite:'), 'The hosted validation job must be declared before the self-hosted job.');
assert.match(workflow, /persist-credentials: false/);
assert.match(workflow, /switch \(\$env:HALDO_AGENT_COMMAND\)/);
assert.ok(workflow.includes('uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1'), 'Checkout action must be pinned to the reviewed commit SHA.');
assert.ok(workflow.includes('uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce'), 'Setup Node action must be pinned to the reviewed commit SHA.');
assert.ok(workflow.includes('uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9'), 'Upload Artifact action must be pinned to the reviewed commit SHA.');
assert.ok(validation.includes('uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1'), 'Validation checkout action must be pinned to the reviewed commit SHA.');
assert.ok(validation.includes('uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce'), 'Validation Setup Node action must be pinned to the reviewed commit SHA.');
assert.ok(validation.includes('uses: actions/setup-go@924ae3a1cded613372ab5595356fb5720e22ba16'), 'Validation Setup Go action must be pinned to the reviewed commit SHA.');
assert.ok(validation.includes('actionlint/cmd/actionlint@v1.7.12'), 'The validator must run actionlint against both workflows.');
assert.match(actionlintConfig, /- haldo-local/);
assert.match(actionlintConfig, /- haldo-ephemeral/);
assert.equal((validation.match(/^\s+- '\.github\/actionlint\.yaml'$/gm) || []).length, 2, 'Actionlint config must trigger validation for pull requests and pushes.');

const commands = [
  '/haldo-local-agent status',
  '/haldo-local-agent triage',
  '/haldo-local-agent inventory',
  '/haldo-local-agent workbench',
  '/haldo-local-agent full-safe'
];

const triggerAllowlistMatch = workflow.match(
  /contains\(fromJSON\('([^']+)'\), github\.event\.comment\.body\)/
);
assert.ok(triggerAllowlistMatch, 'The workflow must declare one explicit PR-comment allow-list.');
assert.deepEqual(
  JSON.parse(triggerAllowlistMatch[1]),
  commands,
  'The PR-comment allow-list must contain exactly the five documented commands.'
);

const browserDependencyAllowlist = workflow.match(
  /if: contains\(fromJSON\('([^']+)'\), env\.HALDO_AGENT_COMMAND\)/
);
assert.ok(browserDependencyAllowlist, 'Browser dependencies must have an explicit command allow-list.');
assert.deepEqual(
  JSON.parse(browserDependencyAllowlist[1]),
  ['/haldo-local-agent workbench', '/haldo-local-agent full-safe'],
  'Browser dependencies may be installed only for workbench and full-safe.'
);
assert.match(workflow, /playwright@1\.66\.1 draco3dgltf@1\.5\.9/);

const switchCommands = [...workflow.matchAll(/^\s*'(\/haldo-local-agent [^']+)'\s*\{/gm)]
  .map((match) => match[1]);
assert.deepEqual(
  switchCommands,
  commands,
  'The PowerShell switch must implement exactly the five documented commands, in the same order.'
);

for (const command of commands) {
  assert.ok(workflow.includes(command), 'Workflow command missing: ' + command);
  assert.ok(setup.includes(command), 'Setup documentation command missing: ' + command);
}
assert.match(workflow, /Invoke-NodeTest 'scripts\/test-app-triage\.mjs'/);
assert.match(workflow, /Invoke-NodeTest 'scripts\/test-app-inventory-audit\.mjs'/);
assert.match(workflow, /Invoke-NodeTest 'scripts\/test-developer-workbench-browser\.mjs'/);
assert.match(validation, /node scripts\/test-haldo-local-agent-contract\.mjs/);
assert.match(validation, /windows-powershell-syntax:/);
assert.match(validation, /runs-on: windows-2025/);
assert.match(validation, /windows-powershell-syntax:[\s\S]*?shell: powershell/);
assert.equal((validation.match(/^\s+- 'scripts\/test-haldo-local-agent-powershell\.ps1'$/gm) || []).length, 2, 'Windows PowerShell parser must run for pull requests and pushes.');
assert.match(validation, /actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/);
assert.match(setup, /Keine Host-Laufwerke/);
assert.match(setup, /Registrierungstoken ausschließlich in der Sandbox/);
assert.match(setup, /Keine beliebigen Befehle/);
assert.match(setup, /Kein automatischer Merge/);
assert.match(setup, /Windows Sandbox/);
const sandboxConfig = setup.match(/```xml\n([\s\S]*?)\n```/)?.[1] || '';
assert.ok(sandboxConfig.includes('<VGpu>Disable</VGpu>'), 'Sandbox configuration must disable vGPU.');
assert.ok(sandboxConfig.includes('<Networking>Enable</Networking>'), 'Sandbox networking must be explicit for GitHub Actions.');
assert.ok(sandboxConfig.includes('<AudioInput>Disable</AudioInput>'), 'Sandbox audio input must be disabled.');
assert.ok(sandboxConfig.includes('<VideoInput>Disable</VideoInput>'), 'Sandbox video input must be disabled.');
assert.ok(sandboxConfig.includes('<PrinterRedirection>Disable</PrinterRedirection>'), 'Printer redirection must be disabled.');
assert.ok(sandboxConfig.includes('<ClipboardRedirection>Disable</ClipboardRedirection>'), 'Host clipboard redirection must be disabled.');
assert.ok(sandboxConfig.includes('<ProtectedClient>Enable</ProtectedClient>'), 'Protected Client mode must be enabled.');
assert.doesNotMatch(sandboxConfig, /<MappedFolders>/, 'Sandbox must not map host folders.');
assert.match(setup, /7,8 GB/);
assert.match(setup, /mindestens 16 GB Host-RAM/);
assert.match(setup, /wegwerfbare Windows-VM/);
assert.match(setup, /--ephemeral/);
assert.match(setup, /sauberen Snapshot zurücksetzen/);
assert.match(setup, /Workflow-Label ist nur ein Auswahlfilter/);
assert.match(setup, /fast nie in öffentlichen Repositories/);
assert.match(setup, /Sperre auf PR- und Kommentar-Autor/);
assert.match(setup, /experimenteller Sonderweg/);
assert.match(setup, /GitHub-gehostete Windows-CI/);

assert.doesNotMatch(workflow, /Invoke-Expression|\biex\b|git\s+(push|commit|merge|reset|clean)|Remove-Item|Start-Process/i);

console.log('PASS: Local-agent trigger is owner-only, PR-only and allowlisted.');
console.log('PASS: A GitHub-hosted gate rejects untrusted PRs before any self-hosted runner is allocated.');
console.log('PASS: Checkout is pinned to the hosted-gate-approved SHA and credentials are not persisted.');
console.log('PASS: The self-hosted Windows job has contents:read only; issues:write exists exclusively in the hosted result reporter.');
console.log('PASS: Both hosted Bash blocks pass bash -n syntax validation.');
console.log('PASS: The exact PR trust filter rejects draft, closed, forked, foreign-owner, wrong-base and malformed-SHA cases.');
console.log('PASS: Only five fixed test/status commands are executable; no arbitrary shell or Git write command exists.');
console.log('PASS: Setup documentation explains isolation, token handling, runner lifecycle and rollback.');

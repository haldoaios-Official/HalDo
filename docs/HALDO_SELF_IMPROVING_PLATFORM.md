# HalDo Self-Improving App Platform — Technical Design

Status: proposal for staged implementation; this document does not claim that autonomous repair is already implemented.

## Goal

Give every registered HalDo app a common, measurable lifecycle for health checks, diagnostics, AI-assisted improvement proposals, regression testing, safe release, and rollback. The platform must improve apps without silently rewriting production code or damaging user data.

## Non-negotiable safety boundary

The AI may observe, diagnose, explain, draft, and propose changes automatically. It must not directly modify the live application bundle, execute arbitrary generated code in the OS origin, delete user data, change permissions, publish a release, or merge to `main` without an explicit authorized release step.

Autonomous means: detect -> reproduce -> propose -> test in isolation -> report. Production rollout remains controlled and reversible.

## Platform architecture

### 1. App capability contract

Every app registered in the existing HalDo registry should expose a small optional contract, without breaking legacy apps:

- `id`, `version`, `ownerModule`, `capabilities`
- `healthCheck()`: bounded, read-only checks; returns structured status and check IDs
- `getDiagnostics()`: sanitized diagnostic facts, never secrets or personal content
- `getStateSchemaVersion()`: enables safe migration planning
- `selfTest()`: deterministic, non-destructive checks
- `getImprovementContext()`: app purpose, known limitations, test commands and dependencies

Legacy apps are wrapped by an adapter. Missing optional methods are reported as “not yet instrumented”, never treated as healthy.

### 2. Central App Health Monitor

A system service periodically and on-demand checks:

- registry entry and launcher handler;
- required module and asset availability;
- runtime exceptions and rejected promises;
- API/network dependency status where permitted;
- storage quota and schema compatibility;
- app-specific self-tests and accessibility basics.

Health states: `healthy`, `degraded`, `failed`, `not-instrumented`, `check-unavailable`. Each result includes timestamp, app ID, check ID, severity, evidence, and a user-readable explanation.

Monitoring must be rate-limited, cancellable, and lightweight. Do not collect microphone, camera, health, financial, or message contents as diagnostics.

### 3. AI Repair & Improvement Orchestrator

For each finding, the orchestrator creates a bounded task:

1. Gather the relevant app contract, sanitized logs, source revision, and existing tests.
2. Classify the issue: runtime, UI, data, integration, security, performance, accessibility, or wording.
3. Reproduce it with a deterministic test where possible.
4. Generate a proposed patch and explain the root cause, affected files, risk, and expected behavior.
5. Add or update regression tests that fail before the patch and pass after it.
6. Run syntax, unit, browser, integration, security, and app-specific tests in an isolated branch/sandbox.
7. Produce a review report and patch/PR. Never apply unreviewed generated code to the live app.

A proposal is rejected if it weakens a test, removes an existing capability without approval, bypasses authorization, exposes secrets, or changes unrelated files.

### 4. Formulation and content assistance

The same service can help each app formulate and improve:

- app descriptions, onboarding and contextual help;
- field labels, validation messages and accessible instructions;
- error explanations and recovery steps;
- summaries, reports, templates and user-requested drafts.

Generated content must retain the app's language and tone settings, identify uncertain facts, preserve user-provided meaning, and require confirmation before sending, publishing, or overwriting user-authored material.

### 5. User-facing System Center

Add a per-app “Health & Improvements” view showing:

- current health and last check time;
- detected issue and reproducible evidence;
- suggested correction and affected files;
- test results with pass/fail/blocked distinctions;
- proposed patch/PR and review/approval state;
- rollback target and release history.

No fake “AI fixed it” success message: distinguish detected, reproduced, proposed, tested, approved, deployed, and rolled back.

### 6. Release and rollback

- All changes are versioned and tied to a commit.
- Automated checks run on an isolated branch.
- Production deployment requires explicit release authorization and passing required checks.
- Keep the previous known-good version and provide rollback.
- Data migrations require backups, forward validation, and a tested recovery plan.
- Never let a repair agent change its own permissions, policies, audit trail, or approval requirements.

## Rollout sequence

### Phase A — inventory and instrumentation
Enumerate the real registry; map every app ID to its module, launcher path, dependencies, tests, persistence, and risk level. Add the optional contract and legacy adapter. No AI writes yet.

### Phase B — diagnostics
Implement health checks and sanitized event capture. Add System Center health reporting. Verify no personal data or secrets are collected.

### Phase C — AI recommendations
Generate root-cause reports, repair plans, copy suggestions, and patch proposals. Keep all proposals read-only until approved.

### Phase D — isolated repair pipeline
Create a dedicated branch/sandbox per task; require reproducible failing tests, regression coverage, full test suite, and reviewable diffs.

### Phase E — controlled releases
Introduce explicit approvals, deployment status, version pinning, rollback, and audit history.

### Phase F — app-by-app expansion
Enable capabilities gradually, starting with low-risk apps. High-impact areas (medical, financial, identity, security, device control, external communications) require stricter human review and must never autonomously make consequential decisions.

## Acceptance criteria

- Every registered app is inventoried; none is silently skipped.
- Every app reports either a real health result or an explicit instrumentation gap.
- A known injected defect is detected and correctly attributed to its app.
- A generated patch includes a regression test and does not weaken existing tests.
- A failed repair leaves production unchanged.
- An approved deployment can be rolled back to the exact previous version.
- User content, secrets, permissions, and external actions are protected.
- UI accurately distinguishes proposal, test, approval, deployment, and rollback states.

## Immediate implementation order

1. Resolve and stabilize the current PR #25 browser test failure before expanding scope.
2. Read the current registry and System Center source from the active branch; do not infer the app inventory from a static list.
3. Build a read-only app inventory/health report and test it against the actual registry.
4. Add the app contract to one low-risk app as a pilot, then expand incrementally.

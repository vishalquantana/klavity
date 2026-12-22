# AutoSims fix dependency matrix

Planning only; nothing implemented. IDs are from `docs/autosims-audit/*.md`. Phase numbers refer to `docs/autosims-remediation-roadmap.md`.

## 1. Shared root-cause clusters (fix the cause once)

| Cluster | Root cause | Findings | Phase |
|---|---|---|---|
| C1 Mutation policy drift | Three verb lists + page-level `detectAuthState==="app"` switch decide "is this a business mutation" in author, runner and precheck | RB-02, EXP-AI-02, RB-05, RB-06, RB-03, F1 gaps, F3 label reuse | 3 |
| C2 No auth precondition | Trails don't record an authenticated start state; authoring may begin signed in; replay has no auth preflight; `isAuthGate` never parsed | RB-04, EXP-AI-08, EXP-AI-01, authoring-starts-signed-in, S-06 | 4 |
| C3 In-memory orchestration | Queue, cancel signal, live-watch state and worker lifetime live in one process, not in the DB | B-01, B-02, B-03, B-04, B-06, RB-08 (live map), F-06, F-07 | 5 |
| C4 Share/tenant authorization inconsistency | Each `/shared/*` route re-implements token/passcode checks; revoke unscoped | S-03, F-04, RB-08, B-07, F-05, S-09, B-08 | 1 |
| C5 Unvalidated user-controlled resources | `base_url`, attachment `key`, credential placeholders accepted without origin/ownership checks | S-01, F-10, S-02, B-10, EXP-AI-20, S-05 | 1 (S-01), 2 |
| C6 Secret handling | Resolved/paused secrets reach storage or are mangled | RB-01, S-04, B-06 (plaintext), RB-17, S-07 | 1, 5a |
| C7 Silent loss in the AI pipeline | Truncation, dropped ops, unawaited asserts, partial drafts, wrong error labels | EXP-AI-04, 06, 07, 09, 10, 11, 15, RB-09 | 7 |
| C8 Frontend drift / dead code | Dead pages with live tests; SSE/listener mismatch; polling stops | F-01, F-02, F-03, F-06..F-09, F-11 | 6 |
| C9 Test infrastructure | CI skips e2e; 5 s timeout (bunfig key ignored); in-process Bun/Windows harness; stale assertions; developer `.env` credentials leaking into tests | CI gap, RB-18, textfirst, author.e2e delta (**cause: `OPENROUTER_API_KEY` in `.env`**), T-1..T-13 (Windows-only PowerShell helpers T-9, missing workspace install in the CI job T-10, in-process Linux walks stalling T-11, platform difference T-12, stale Dev test T-13) | 0 (**done locally; GitHub run pending**) |
| C11 Double click-handler invocation (new in Phase 0) | `clickWithTransitionFallback` re-invokes `onclick` when the button is still visible after the click (`lib/trails-click.ts:230-244`) | **N-1** | 3 |
| C13 Worker lifetime differs by platform | on Windows the walk worker dies with the server; on Linux it is orphaned and finishes the walk (**B-02 confirmed on Linux**) | B-02, T-12, F-07 (cancel of an orphan) | 5a |
| C12 Worker-path feature gaps | The Node walk worker drops non-serialisable options and its S3 client is a stub | RB-14, **N-3**, T-1 (test side) | 5a |
| C10 Timeouts and teardown | Deadlines shorter than scaled walk; no teardown timeouts; leaks | RB-11, RB-12, RB-13, RB-15, RB-16 | 5a |

## 2. Must-ship-together groups

| Group | Members | Why they cannot be split |
|---|---|---|
| G-A | Shared classifier + author auto-advance + commit counters + runner no-retry + F3 gate + precheck (C1) **+ N-1 click double-invocation (C11)** | Changing one consumer leaves the others on the old list; author trails and replay would disagree. N-1 belongs here because a wider guard is pointless if a single permitted click still runs the handler twice; fix it together and flip the three `[KNOWN N-1]` baseline tests in the same change. |
| G-B | S-03 route helper + `autosims-walk.html`/`autosims-walk-report.html` passcode sending + revoke scoping | Enforcing passcode on live/write routes breaks protected share pages until the page sends it. |
| G-C | Authoring start-signed-out + login capture + replay circuit breaker | Fixing replay only (breaker) leaves new trails incomplete; fixing authoring only leaves legacy trails failing slowly. |
| G-D | `queued`/`cancelled` run states + reaper handling + scheduler accounting + UI (F-06/F-07) | New statuses unknown to the reaper, trends, alerts or UI produce stuck or miscounted walks. |
| G-E | S-02 URL guard + local/staging allow-list + S-05 origin binding | Origin binding and navigation guard share the "allowed origins" concept; shipping enforcement without the allow-list breaks local and customer-staging runs. |
| G-F | Dead-page removal (F-01) + test port | Deleting `trails.html` without porting tests drops coverage; porting without deleting keeps false assurance. Do last. |

## 3. Ordering constraints

| Fix | Must come after | Reason |
|---|---|---|
| Any phase 1-7 change | Phase 0 **including its open items: (1) the first run of the `replay-e2e` job on GitHub** (blocked on approval to push a clean branch) **and (2) soak runs 3-5** (2 of 5 completed; stopped by low machine memory) | the `[KNOWN]`/`[DESIRED]` baseline tests and the CI job are the regression net. The dashboard real-browser tests (done) and the Linux-container run (17/17 files, not GitHub) are in place; until a GitHub run is green the job must not be a required check |
| Phase 3 (mutation policy) | Phase 0 baseline | N-1 needs the `[KNOWN N-1]` tests to flip from 2 clicks to 1; they prove the fix |
| Making `replay-e2e` a **required** check | ~10 consecutive green GitHub runs, measured runtime < 25 min | a never-run job on a 2-vCPU runner is an unknown; a required check that flakes blocks every PR |
| Phase 3 + N-1 | `[DESIRED N-1]` tests (`test.failing`) | the fix is complete only when those go red-then-removed-`.failing` and the three characterisation tests are rewritten to 1 |
| Flipping any `[KNOWN]` test | the fix it names (see test plan flip map) | a flip made earlier hides the finding; a flip made later leaves a test asserting a bug |
| Phase 4 (auth precondition) | Phase 3 (G-A) | the circuit breaker and login-submit detection reuse the new classifier |
| B-01 step 2 (queued status) | B-01 step 1, Phase 5a | reaper/timeouts/worker lifetime must be correct before adding a state |
| F-06/F-07 UI | Phase 5b | needs `queued`/`cancelled` and cancel response contract |
| F-03 live view | S-03 (passcode on live route) | pages must send passcode on the live route |
| Enforce S-02 | log-only rollout + decision | avoid blocking legitimate private/staging hosts |
| F-01 | F-02, F-03, F-06 | live pages must be the single implementation before tests move |
| Phase 8 constraints (UNIQUE etc.) | duplicate-data cleanup check | constraints fail on existing duplicates |

## 4. File overlap map (merge-conflict and regression hotspots)

| File | Findings that touch it | Guidance |
|---|---|---|
| `lib/trails-runner.ts` | RB-01, RB-02, RB-03, RB-05, RB-06, RB-10, RB-04, B-05, B-04, RB-12 | Sequence by phase 3 → 4 → 5; one owner at a time; run full e2e after each. |
| `lib/trails-author-guards.ts` | EXP-AI-02, RB-02, RB-05, RB-06 | Phase 3 only. |
| `lib/trails-author.ts` | EXP-AI-02, EXP-AI-09, EXP-AI-10, EXP-AI-11, authoring signed-in | Phase 3 then 4 then 7. |
| `lib/trails-author-model.ts` | EXP-AI-01, EXP-AI-12, EXP-AI-11 | Phase 4 (parse flag) then 7. |
| `server.ts` | S-01, S-02, S-03, B-01, B-04, B-07, F-02, F-09, F-10, F-11 | Touch in small commits per route group; do not reformat. |
| `lib/trails-browser.ts`, `lib/trails-trigger.ts` | B-01, B-03, B-02 | Phase 5 only. |
| `lib/walk-worker.ts`, `lib/walk-node-bridge.ts` | B-02, RB-14, RB-15 | Phase 5a. |
| `lib/trails-share.ts` | B-07, RB-16, B-08 | Phase 1 then 5a. |
| `lib/trails-creds.ts` | S-04, S-05 | Phase 1 then 2. |
| `public/dashboard.html`, `public/autosims-walk*.html` | F-02, F-03, F-06..F-09 | Phase 6; huge file, edit narrowly. |
| `lib/test-proc.ts`, `test-fixtures/dashboard-driver.mjs`, `scripts/run-replay-e2e.sh`, `ci/replay-e2e-known-red.txt`, `.github/workflows/ci.yml` | Phase 0 infrastructure | the CI path; any change re-runs the canary (unlisted failure → exit 1; known-red → tolerated; stale entry → NOTE) |
| `public/dashboard.html` (`runTrail`, `render`, cancel) | F-06, F-07, F-02, F-08, F-09 | Phase 6; the 5 dashboard real-browser tests pin the current behaviour and flip with it |
| `lib/trails-click.ts` | N-1 | Phase 3; touches every click, so the full e2e set (all 15 Replay files) is the gate |
| `lib/test-walk.ts`, `lib/test-hermetic-env.ts`, `lib/test-default-timeout.ts`, `bunfig.toml` | Phase 0 test infrastructure | shared by all e2e files; change only with the full e2e set re-run |
| `lib/trails-codegen.ts`, `lib/trails-browser-page.ts` (snapshot) | EXP-AI-04, 06, 07 | Phase 7. |

## 5. Cross-module effects to check when fixing

| Fix | Could affect | Check |
|---|---|---|
| Wider mutation guard (G-A) | Login/OTP flows, scheduled walks, "heal" outcomes, verdict counts (more `blocked_uncertain`) | login-submit tests; precision/red-alert dashboards; legacy trails with unlabeled submits |
| Passcode on live/write routes | Existing shared pages and customers' Jira filing from shared view | protected and unprotected share e2e |
| Same-trail 409 | Scheduler `tryLaunchScheduled` accounting, UI Run button, CI trigger route | scheduler tests; UI handles 409 |
| `queued` status | Reaper, boot sweep, trends, `/progress`, fencing (R8/R8B), analytics `maybeEmitFirstAutosim` | lifecycle/fencing suites (69 + R8 tests), new restart test |
| `cancelled` status | Red alerts, precision stats, notify, share page verdict | counts exclude cancelled |
| Clean-context authoring | Projects relying on a persistent Steel profile; OTP/MFA flows | authoring e2e with login fixture; Steel profile behaviour check |
| SSRF guard | Local fixtures, `px4mvp.local`, customer staging, redirects after login | allow-list tests; local-env switch |
| Attachment key validation | Wizard upload flow, runner `getObjectBytes` | upload e2e (`trails-author.upload-chatbot.e2e`) |
| Snapshot marker | Author prompts, kref e2e expectations | snapshot tests, author e2e |
| Await in generated Playwright | Exported scripts now fail where they silently passed | codegen golden tests |
| Credit reservation before authoring | Authoring start latency, quota 402 UX | credits tests, enforcement on/off |
| Replace `replaceAll` replacer | None expected | creds tests with `$` cases |

## 6. Dependency on unverified findings
Do not schedule work on these until the stated evidence exists; each phase begins with a reproduction.

| Finding | Evidence needed |
|---|---|
| B-02 orphan worker | **Phase 0 result:** after stopping the server mid-run the row stayed `running` for >=120 s and the worker was NOT seen finishing it (so the orphan claim is unconfirmed on Windows). Still needed: inspect the worker process list after the stop (own PIDs only) |
| B-06 paused walk never reaped | temp-DB test: paused run + dead worker + sweep |
| S-06 profile persistence | run two walks on local Steel, check cookies carry over (use a fixture site) |
| B-09 resume loses attachments/viewport | author-resume test with attachment fixture |
| Scheduler double fire | two server instances against one temp DB |
| EXP-AI-04 size | capture one real snapshot length from a fixture page |
| RB-03 heal clicks another record | fixture with two "Complete" buttons, remove the target |
| D-1 vision low-confidence test red on pristine Dev (Linux) | decide: AMBER expected with a non-login fixture step, or RED is correct after the sign-in wait; Phase 0 recorded the current RED as `[KNOWN D-1]` |
| B-02 orphan worker | **Linux: confirmed** (the worker finished the walk after the server stopped, dashboard test). **Windows: not seen** (worker died with the server). Cause of the difference (job object / process group) not investigated |
| RB-19 Steel error embeds key | provoke connect error against a throw-away mock, never the real Steel |

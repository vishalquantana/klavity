# AutoSims regression test plan

Planning only; no test was written or run for this document. Rules for every test below: use the local fixture (`test-fixtures/serve-pending-actions.mjs`), temp DBs and `127.0.0.1` ports; never PX4, project 789 or customer data; never the shared `local.db`; no real credentials (generated test values only). A fix is **not complete** until its failing-first test, its real-browser/server-level test and the regression set in §3 pass.

Run style on this machine: one file per `bun test ./lib/<file>.test.ts --timeout 60000` (default 5 s is too short under load).

## 1. Test layers

| Layer | Tooling | Used for |
|---|---|---|
| Unit | bun test, injected deps | classifiers, parsers, helpers |
| Server integration | spawned `server.ts` on a random port + temp DB + test session | route auth, share links, contracts |
| Real-browser e2e | fixture + Node walk worker + local Chromium (existing `*.e2e.test.ts` pattern) | mutation safety, replay, SSE pages |
| Failure-recovery | kill/crash hooks on fixture and worker, temp DB sweeps | orchestration phase |
| Multi-tenant | two projects, three users (admin, member, viewer) in the temp DB | isolation |

## 2. Per-fix tests

Legend: **N** negative scenario, **R** regression scenario, **MP** multi-project/user, **FR** failure recovery.

### Phase 0 — Replay Mode regression and stability baseline + test infrastructure (EXECUTED locally; GitHub run NOT done; product logic untouched)

**How to run** (from `prototype/`; one file per `bun test`, because these files gate on their own file name): `bash scripts/run-replay-e2e.sh` (this is what the CI job `replay-e2e` runs; it chooses the walk mode per file, see its header). New files: `lib/trails-replay-baseline.e2e.test.ts` (21 tests, real Chromium, test-only fixture `test-fixtures/serve-replay-baseline.mjs`), `server.trails-replay.route.test.ts` (4 tests, real server + real walk + temp DB), `server.trails-dashboard-ui.e2e.test.ts` (5 tests, **real Chromium driving `public/dashboard.html`** through `test-fixtures/dashboard-driver.mjs`, a Node child because Playwright cannot launch under Bun on Windows).

**Naming convention.** `[BASELINE]` = correct behaviour that must keep passing. `[KNOWN <id>]` = the *current* behaviour of an audited finding, recorded as a characterisation test; it fails on purpose when the finding is fixed and is then rewritten (flip map below). `[DESIRED <id>]` = the correct behaviour, run with `test.failing`, so it passes only while the assertion fails. A `[KNOWN]` test passing never means the behaviour is good.

**Requirement coverage (the 14 Replay requirements)**
| # | Requirement | Automated by | Status today |
|---|---|---|---|
| 1 | flow: saved journey → execution → completion | baseline "1/9"; route "1/12"; dashboard "12 run from the dashboard"; existing `trails-journey`, `trails-runner` | **passes** |
| 2 | browser init + session management | baseline "[KNOWN RB-04] 2/7" (a cookie from walk A is not visible to walk B); `steel-provider` 36, `walk-node-bridge` 12 | passes; Steel session lifecycle (RB-12/13) **not covered** (needs a mock Steel, Phase 5a) |
| 3 | navigation + page loading | baseline "3 slow page", "3 never answers", "[KNOWN N-2]" | passes; N-2 recorded |
| 4 | element identification + interaction | existing `trails-runner.e2e` (cache, heal, ambiguous, removed), `select-widget`, `target-check`, `click` | **passes** |
| 5 | dynamic + stale elements | baseline "5a late element", "5c control", `[REGRESSION N-1]` ×3 + `5b` guarded control | elements found and clicked, no stale crash; **N-1 fixed: handler runs exactly once** |
| 6 | wait conditions + timeouts | baseline "6a [KNOWN RB-10]", "6b late click fails fast"; existing css-transition tests | passes; RB-10 recorded |
| 7 | login-dependent / non-login journeys | baseline "7a", "7b", "[KNOWN RB-04]"; existing `auth-wait` 5 | passes; RB-04 recorded |
| 8 | screenshot + execution log collection | baseline "8/9"; `[KNOWN N-3]`; `walk-evidence` 29 | passes with local-disk storage; **N-3: silent loss under the Node worker with S3 configured** |
| 9 | result + feedback persistence | baseline "1/9", "8/9"; route "1/12" | passes (draft trails record no findings by design) |
| 10 | browser disconnect + recovery | existing `recovery` 8, `unknown-click` 6, `worker-death` 2 (now cross-platform), `r5-*`, `reaper`, `r8*` | **passes** |
| 11 | failed execution + retry | baseline "11"; existing `auth-wait`, `step-retry` 7, `multi-mutation` 11, `idempotency` 3 | passes |
| 12 | status synchronisation frontend ↔ backend | route "1/12", "14 second client"; **dashboard (real browser)**: "12 run from the dashboard" (running state, Cancel button, `step n/m` progress, list and Run button update by themselves, UI == backend at every sample), "12 cancel" | **passes** |
| 13 | concurrent replay | baseline "[KNOWN B-01] 13" (trigger level), route "[KNOWN B-01] 13" (HTTP) | **KNOWN**: serialised; the 2nd request is held 6-13 s with no 409 and no runId |
| 14 | refresh / restart consistency | route "14 second client"; route "[KNOWN B-02]"; **dashboard**: "[KNOWN F-06] 14 refresh during a run", "[KNOWN B-02] 14 restart with the page open", "[KNOWN F-07 + B-04] cancel after restart" | refresh and restart never produce a terminal→running regression; **F-06, F-07, B-02 confirmed in a real browser** |

**What the dashboard real-browser tests established (runtime, both platforms)**
- *[BASELINE]* While a walk runs the page shows `running…`, a `Cancel` button, `step 0/2` → `step 2/2`; on completion the walk list shows the green pill, the Run button is re-enabled and Cancel disappears without a reload. UI and backend agree at every sample (400 ms).
- *[KNOWN F-06]* After a **refresh during a run** the page shows the walk as `running` with a Live button but an idle-looking **Run** button; 15 s after the backend finished it **still shows `running`** (no polling after a refresh); a manual reload converges.
- *[KNOWN B-04]* **Cancel**: the button shows `cancelling…`; the walk reaches a terminal state ~10 s later (next step boundary) stored as **red with error `cancelled`** (there is no `cancelled` status); UI and backend converge.
- *[KNOWN B-02]* **Server restart with the page open**: the page survives the outage and keeps `step n/2 + Cancel`; after the restart UI and backend never disagree harmfully. On **Windows** the row stays `running` (reaper-bound); on **Linux** the orphaned worker finishes the walk (green) by itself.
- *[KNOWN F-07]* **Cancel after a restart** (no in-memory handle): nothing is cancelled, the row stays `running`, the button stays on `cancelling…` for ≥12 s.

**N-1 test structure (UPDATED after the fix: the `[KNOWN]` and `[DESIRED]` forms below were replaced by `[REGRESSION N-1]` tests asserting exactly 1 execution, plus `5b` where a capture guard swallows the real click and the fallback must still reach the handler once; before the fix the three cases received 2).** Original structure, kept for history. Per case (late JS `onclick`, re-rendered button, legacy inline `onclick="…"`): `[KNOWN N-1 characterisation]` asserts verdict GREEN **and exactly 2 handler executions** (passes today); a separate `[DESIRED N-1]` (`test.failing`) asserts verdict GREEN, at least 1 execution (same preconditions) and **exactly 1** (fails today on purpose). `[BASELINE] 5c control` (a button that hides itself) asserts exactly 1 before and after any fix. No test asserts a number that another test contradicts. *Reproduction:* `bun test ./lib/trails-replay-baseline.e2e.test.ts -t "N-1"`. *Impact:* a replay presses a still-visible button with an `onclick` handler and the business action runs twice while the walk is GREEN; not seen by any pre-existing unit test or by F1-F3.

**Results — Windows (Bun 1.3.14, Node worker, local Chromium, local-disk storage); final tree**
| File | pass | fail | skip |
|---|---|---|---|
| `trails-runner.e2e` | 15 | 0 | 1 |
| `trails-journey.e2e` | 2 | 0 | 2 |
| `trails-runner-replay.e2e` | 5 | 0 | 1 |
| `trails-network-mocks.e2e` | 1 | 0 | 2 |
| `trails-runner-vision.e2e` | 0 | 0 | 10 |
| `trails-trigger.e2e` | 2 | 0 | 1 |
| `trails-runner-recovery.e2e` | 8 | 0 | 0 |
| `trails-runner-multi-mutation.e2e` | 11 | 0 | 0 |
| `trails-runner-idempotency.e2e` | 3 | 0 | 0 |
| `trails-runner-unknown-click.e2e` | 6 | 0 | 0 |
| `trails-runner-auth-wait.e2e` | 5 | 0 | 0 |
| `trails-worker-death.e2e` | 2 | 0 | 0 |
| `trails-r8b-owner-worker.e2e` | 1 | 0 | 0 |
| `trails-runner-mutation-safety.e2e` | 4 | 0 | 0 |
| **`trails-replay-baseline.e2e` (new)** | 21 | 0 | 0 |
| **`server.trails-replay.route.test` (new)** | 4 | 0 | 0 |
| **`server.trails-dashboard-ui.e2e` (new)** | 5 | 0 | 0 |
| **Total (17 files)** | **95** | **0** | **17** |
The 17 skips are tests that inject functions the Node worker cannot receive; they are skipped on Bun+Windows only, with the reason in the name.

**Results — Linux (throw-away `node:20-bookworm` Docker container, Bun 1.3.14, Playwright Chromium; Linux-LOCAL, NOT GitHub)**
All 17 files pass, **0 skipped** (the 17 tests skipped on Windows run here): **112 tests, 0 fail**, `script exit 0`. This is **one** fully green full run (the third full run; runs 1 and 2 were red for the reasons below), plus green per-file reruns. Per-file runtime (s): runner 60, journey 26, replay 17, vision 63, network-mocks 4, trigger 35, recovery 55, multi-mutation 48, idempotency 14, unknown-click 40, auth-wait 41, worker-death 16, r8b 9, mutation-safety 15, baseline 129, route 61, dashboard-ui 147 → **≈ 13 minutes of test time** (plus ≈ 8 minutes of installs: pnpm 3.6 min, bun, Chromium). The first Linux run was **not** green: 8 of 17 files failed. They were infrastructure (T-9 PowerShell helpers, T-10 missing workspace install, T-11 in-process walks stalling, T-12 platform difference, T-13 a stale Dev test) and are fixed or recorded; none was a hidden product failure; none was put in the known-red list (it is empty).

**Five-run soak (Windows, full 17-file set, back to back)**
**INCOMPLETE: 2 of the 5 requested runs finished (+9 files of run 3). The soak was stopped by the system because memory became critically low (about 2 GB free of 16 GB); it was not restarted, per the harness instruction. The five-run requirement is therefore NOT met.** Observed so far: 0 failures, 0 timeouts and **no intermittent failure** in 2 full runs (190 passes, 34 skips per pair of runs; 95/0/17 per run) and in the 9 files of run 3; every file gave identical counts in every run it ran. Run-to-run time varies by <= 15% (the dashboard file 118-142 s is the widest).

| File | pass / fail / skip (all runs identical) | timeouts | run 1 (s) | run 2 (s) | run 3 (s, partial) |
|---|---|---|---|---|---|
| `lib/trails-runner.e2e.test.ts` | 15 / 0 / 1 | 0 | 74 | 79 | 73 |
| `lib/trails-journey.e2e.test.ts` | 2 / 0 / 2 | 0 | 13 | 14 | 12 |
| `lib/trails-runner-replay.e2e.test.ts` | 5 / 0 / 1 | 0 | 16 | 18 | 16 |
| `lib/trails-runner-vision.e2e.test.ts` | 0 / 0 / 10 | 0 | 2 | 1 | 1 |
| `lib/trails-network-mocks.e2e.test.ts` | 1 / 0 / 2 | 0 | 6 | 4 | 3 |
| `lib/trails-trigger.e2e.test.ts` | 2 / 0 / 1 | 0 | 16 | 18 | 19 |
| `lib/trails-runner-recovery.e2e.test.ts` | 8 / 0 / 0 | 0 | 49 | 56 | 52 |
| `lib/trails-runner-multi-mutation.e2e.test.ts` | 11 / 0 / 0 | 0 | 37 | 44 | 40 |
| `lib/trails-runner-idempotency.e2e.test.ts` | 3 / 0 / 0 | 0 | 11 | 14 | 13 |
| `lib/trails-runner-unknown-click.e2e.test.ts` | 6 / 0 / 0 | 0 | 37 | 45 | not run |
| `lib/trails-runner-auth-wait.e2e.test.ts` | 5 / 0 / 0 | 0 | 38 | 41 | not run |
| `lib/trails-worker-death.e2e.test.ts` | 2 / 0 / 0 | 0 | 16 | 19 | not run |
| `lib/trails-r8b-owner-worker.e2e.test.ts` | 1 / 0 / 0 | 0 | 9 | 10 | not run |
| `lib/trails-runner-mutation-safety.e2e.test.ts` | 4 / 0 / 0 | 0 | 14 | 18 | not run |
| `lib/trails-replay-baseline.e2e.test.ts` | 21 / 0 / 0 | 0 | 121 | 126 | not run |
| `server.trails-replay.route.test.ts` | 4 / 0 / 0 | 0 | 69 | 68 | not run |
| `server.trails-dashboard-ui.e2e.test.ts` | 5 / 0 / 0 | 0 | 142 | 118 | not run |

| Run | files run | pass | fail | skip | timeouts | wall time |
|---|---|---|---|---|---|---|
| 1 | 17/17 | 95 | 0 | 17 | 0 | 677 s |
| 2 | 17/17 | 95 | 0 | 17 | 0 | 700 s |
| 3 | **9/17 (stopped)** | 47 | 0 | 17 | 0 | not completed |
| 4, 5 | **not run** | - | - | - | - | - |

To finish: re-run `scratchpad/p0/soak.sh` (3 more runs ≈ 35 min) on a machine with more free memory; I will only do that if you ask.

**Before / after of the pre-existing suites:** `trails-runner.e2e` all-fail (30 s each) → 15/0/1; `trails-runner-replay.e2e` 2/4 → 5/0/1; `trails-trigger.e2e` 1 red → 2/0/1; `trails-author.textfirst` 5/1 → 6/0; `trails-author-loop-recovery` 73/8 → 81/0 (default timeout); `trails-author.e2e` 14/3 → 16/1 (= Dev; the 1 is the existing bad-selector stall). The seven other in-process files' "before" is inferred, not measured, once the first showed the pattern.

**Flip map: which `[KNOWN]`/`[DESIRED]` test changes when a finding is fixed**
| Test | Fixed by | New assertion |
|---|---|---|
| `[KNOWN N-1 characterisation]` ×3 + `[DESIRED N-1]` ×3 | DONE (stability pass 1) | rewritten to `[REGRESSION N-1]` (1 execution); the `.failing` twins removed because they asserted the same thing |
| `[KNOWN N-2]` | decision | RED at `timeoutMs`, or documented as ignored |
| `[KNOWN N-3]` | DONE (stability pass 1) | replaced by `[REGRESSION N-3] 8a/8b/8c` (key present via server upload; default uploader; failing storage reported, walk not hung); worker-only, skipped on Linux in-process |
| `[KNOWN D-1]` (vision low confidence) | decision | AMBER with a non-login fixture step, or keep RED and rename |
| `[KNOWN RB-04]` | Phase 4 | one fast `needs_auth` outcome |
| `[KNOWN RB-10]` | Phase 7 | assertion passes once the text becomes true |
| `[KNOWN B-01]` (baseline + route) | Phase 5b | immediate 409/202 with a runId and a `queued` state |
| `[KNOWN B-02]` (route + dashboard) | Phase 5a/5b | worker exits with the server; row terminal within a bound after restart |
| `[KNOWN F-06]` | Phase 6 | refreshed page keeps polling and shows the terminal pill by itself |
| `[KNOWN F-07 + B-04]` | Phase 5b/6 | cancel of an orphaned walk ends it and the button reflects the result; stored as `cancelled` |
Each flip is made in the fixing change, never earlier.

**Failure classification rule.** *Infrastructure* = the test cannot run the production path, depends on the developer machine (`.env`, platform), is not portable, or asserts a stale string: fixed in test/CI code. *Product* = the production path itself misbehaves: recorded with an audit or `N-`/`D-` ID, **not** fixed. Unit-test success was never taken as evidence of stability (N-1 and N-3 were invisible to every pre-existing test).

**CI job and its verification status**
- `replay-e2e` (ubuntu-latest): pnpm + Node 20 + Bun, `pnpm install --frozen-lockfile` (root), `bun install` (prototype), `npx playwright install --with-deps chromium`, then `bash scripts/run-replay-e2e.sh`.
- **GitHub verification: NOT DONE** (needs a pushed branch; not authorised). **Do not treat CI as verified.** Verified locally instead: the same script and steps in a clean Linux container (17/17 files, exit 0), and the script's own failure logic with a canary: an unlisted failing file → `FAILED:` and **exit 1**; the same file listed in the known-red list → `KNOWN-RED (tolerated)`, **exit 0**; a passing file wrongly listed → `NOTE: … remove it`. The known-red list is empty, so no product failure is hidden.
- **Required-check suitability (assessment, not a decision):** *for:* green in the Linux container on the third full run (only one fully green full Linux run so far, not a soak) and in the Windows soak (above), ≈ 13 min of tests, covers every Replay path. *against / unknown:* never run on a GitHub runner (2 vCPU, shared; Chromium + Playwright install timing, `--with-deps` apt, 45-minute job timeout untested); 17 tests are skipped on Windows only; an in-process Linux walk stall was seen once before the worker mode was adopted (T-11). **Recommendation:** merge as a non-required job, require it after ~10 consecutive green GitHub runs with measured duration < 25 min.

**Still open:** (1) GitHub run (blocked on your approval to commit/push a clean branch); (2) required-check decision; (3) D-1 product/test decision; (4) the P1/P2 findings themselves (Phases 1-7).

**Original Phase 0 checklist (traceability):** CI e2e tier → done (job + script, canary-tested; GitHub pending); `trails-runner-replay.e2e` harness → done (5/0/1); `trails-author.e2e` bisect → done (cause: developer `.env` `OPENROUTER_API_KEY`).

### Phase 1
| Fix | Unit | Integration | Real-browser E2E | Negative / Regression / MP |
|---|---|---|---|---|
| S-01 attachment key | key validator: accepts project-prefixed key; rejects `..`, absolute, other prefix, other project | POST `/api/trails/author` with forged key → 400; own uploaded key → 201 | upload scenario (`trails-author.upload-chatbot.e2e`) still green | **N** `../.env`, `/etc/passwd`-style, another project's key (**MP**); **R** wizard upload; `s3.ts` local containment test |
| S-04 `$` passwords | `resolveCredRefs` with `Pa$$word$&x`, `` $` ``, `$'` returns exact value | — | login fixture with such a password logs in | **R** existing creds suites (11) |
| S-03 passcode on all share routes | helper: correct/wrong/missing passcode | table-driven: for each `/shared/*` route × {no passcode token, passcode token + correct, wrong, missing} → expect 200/403 | shared page with passcode renders live frames and findings actions after entering it | **N** rate limit on wrong tries; **R** unprotected links unchanged; **MP** token of project A cannot act on project B |
| Revoke scoping | `revokeShareToken(project, run, id)` | DELETE as member of project B for A's token → 404 and token still valid | — | **MP**; **R** owner revoke works |
| RB-01 evidence scrub | scrub removes exact resolved values from error text | walk with a cred fill that times out: stored `run_steps.evidence` contains no secret | e2e fixture login with unreachable field | **N** value substring of a longer normal word is not over-redacted; **R** ordinary error text intact |

### Phase 2 (SSRF + origin binding)
| Tests | Detail |
|---|---|
| Unit | guard accepts public https, `localhost`/private only when allow-list or `KLAV_ENV=local`; rejects metadata (`169.254.169.254`), link-local, `file:`, credentials-in-URL, DNS-to-private (stub resolver), redirect-to-private |
| Integration | author/walk start with blocked URL → 400 with clear reason; log-only mode records `would_block` and allows |
| Real-browser E2E | fixture on `127.0.0.1` runs when allowed; a page that redirects to a blocked host is stopped mid-navigation |
| Origin binding | `{{cred:acct:password}}` resolves on the account's origin, refused on another origin (**N**); **R** existing creds/OTP suites |
| **MP** | project-level allow-list does not leak across projects |

### Phase 3 (mutation policy)
| Tests | Detail |
|---|---|
| Unit | one table of labels × expected class used by author **and** runner (parity test fails if they diverge): Complete, Save, Confirm, Delete, Pay, Publish, Create, Submit, unlabeled submit, "Log in", "Send me a code", "Verify", "Continue" |
| Real-browser E2E | (a) fixture form with an email field + Save: F3 gate and no-retry still apply; (b) user form with `Username`: same; (c) search box with "login" placeholder: not blocked; (d) change-password form handled; (e) heal with a second "Complete" button present never clicks the other record (RB-03); (f) Confirm chain gets an R3 precheck |
| Negative | duplicate Pay/Create click during authoring is stopped by the commit counter; unlabeled submit not auto-clicked |
| Regression | `trails-author-mutation-safety`, `trails-runner-mutation-safety.e2e` (F2 invariant, control, F3 ×2), `trails-mutation-classification`, `trails-replay-precheck`, unknown-click/multi-mutation/idempotency/recovery/worker-death e2e (all currently 0 failures) |

### Phase 4 (auth precondition)
| Tests | Detail |
|---|---|
| Unit | `parseAuthorAction` keeps `isAuthGate: true/false/absent` |
| Integration | authoring loop with scripted model emitting `isAuthGate` ends in `needs_auth` (alert, resume path), covering the dead branch |
| Real-browser E2E | login fixture: (1) trail with login steps replays green; (2) trail without login steps against a signed-out browser fails **once**, within a bounded time, diagnosis `needs_auth`, no more than N step attempts, no vision calls; (3) authoring from a pre-signed-in context captures login steps (or is flagged) |
| Failure recovery | resume after `needs_auth` completes once credentials are supplied |
| **R** | authoring suites (guards 16, resume 15, retry 4, model 14, loop-recovery 81 at 60 s), `autosim-auth-*` tests, runner-auth-wait.e2e 5 |

### Phase 5a (orchestration, no contract change)
| Fix | Tests |
|---|---|
| B-02 worker exit | **FR**: start Node worker walk, close its stdin / kill parent → worker exits within X s and row ends terminal; SIGTERM handler aborts walks and finalizes rows |
| B-03 scheduler CAS | two schedulers on one temp DB, one fire per occurrence (**MP**) |
| B-05 guarded writes | inject DB failure on `recordFinding`/`addRunStep` once → walk continues; persistent failure → clear terminal state, not silent loss |
| B-06 paused walk | temp-DB: paused run with dead worker is reaped; stored secret not left in plaintext after resume/finish |
| RB-11 timeouts | walk with > 26 steps and slow fixture is not killed at 360 s; deadline vs Steel/watchdog invariant unit test |
| RB-12/13/15/16 | teardown with hung screencast/ffmpeg/upload completes within bound; late acquire releases session; PDF timeout kills renderer |
| **R** | reaper 31, r8-lifecycle-fencing 16, r8b-ownership 29, resume-claim 35, resume-race, r5-worker-recovery 12, walk-node-bridge 12, worker-death.e2e 2 |

### Phase 5b (contract change)
| Fix | Tests |
|---|---|
| B-01 step 1 same-trail 409 | integration: second POST for same trail while first runs → 409; different trail → admitted/queued; scheduler treats 409 as skip |
| B-01 step 2 queued | POST returns 202 with runId immediately even when the slot is busy; row `queued`; starts in FIFO order; **FR** server restart with queued rows → recovered or ended with explicit reason, never stuck; queue full → 409; per-project fairness (**MP**: project A's backlog doesn't block B beyond global concurrency) |
| B-04 cancel | cancel queued run, running run, orphaned run (no signal), paused-for-secret run → each ends `cancelled`; excluded from red counts/alerts |
| UI F-06/F-07 | real browser: refresh during a running walk keeps polling and shows terminal state; cancel of orphan shows result, button not stuck |
| **R** | trails-trigger 11, dashboard poll tests, scheduler tests, first-autosim milestone test |

### Phase 6
| Fix | Tests |
|---|---|
| F-03 SSE | real browser: fixture walk, open walk page and share page, assert `liveFrame.src` is set from a `frame` event (named-event listener); status/end handled |
| F-02 link | click "View all" lands on the walks list with `?project=` preserved |
| F-09 Jira filing | double click and two sessions create one ticket (mock connector counts calls) |
| F-01 dead pages | after removal, every ported test asserts on `dashboard.html`/live pages; no test references removed files; coverage count not lower than before |
| **R** | dashboard-* and autosim-* source-string tests; add at least one behaviour test per fixed defect (source-string tests alone are not accepted) |

### Phase 7
| Fix | Tests |
|---|---|
| EXP-AI-04 | page with > 24 k chars of elements: snapshot ends with an explicit marker the model prompt contains; unit test on both caps |
| EXP-AI-06/07 | golden tests for generated Playwright; run the generated script against the fixture: passes on matching page, **fails** on a changed page (asserts awaited); dropped ops produce TODO comments |
| EXP-AI-03 | verifier with key unset returns not-achieved/unknown, not achieved |
| EXP-AI-10 | injected failure mid-crystallize leaves no partial draft |
| EXP-AI-11 | 429 with `Retry-After` honoured; 402/400 labelled correctly; deadline enforced inside loop with a slow stub |
| EXP-AI-15/RB-09 | project with > 500 findings: report for run X lists exactly X's findings |
| **R** | credits 5+, sim-review, findings-gate, sims-oracle, author model/guards/resume suites |

### Phase 8
Migration tests on a copy of a DB with duplicates; index existence; retention deletes only expired artifacts; no behaviour change in the full e2e set.

## 3. Standing regression set (run after every phase)
All currently passing baselines recorded in the audit, one file at a time, `--timeout 60000`:
- Mutation safety: author-mutation-safety 2, mutation-classification 5, fixture-idempotency 11, runner-mutation-safety.e2e 4.
- Replay core: replay-precheck 10, runner-step-retry 7, runner-verdict-text 22, click 5, r5-click-drop 4, auth-wait 10, runner-auth-wait.e2e 5, unknown-click.e2e 6, multi-mutation.e2e 11, idempotency.e2e 3, recovery.e2e 8, worker-death.e2e 2.
- Lifecycle: reaper 31, r8-lifecycle-fencing 16, r8b-ownership 29, resume-claim 35, resume-race 1, r5-worker-recovery 12, walk-node-bridge 12, trigger 11, r8b-owner-worker.e2e 1.
- Authoring: author-guards 16, author-resume 15, author-retry 4, author-model 14, loop-recovery 81 (at 60 s).
- Infra/security: steel-provider 36, url-guard 36, creds 11, objective-otp 15, trails-share 10, attachments 5, sim-preview 16, pdf-render-node 3.
- **Known baseline reds (must not get worse, tracked in Phase 0):** `trails-runner-replay.e2e` 2/4, `trails-author.textfirst` 5/1, `trails-author.e2e` 14/3 (Dev 16/1).

## 4. Cross-cutting scenario suites (added once, run in CI e2e tier)
1. **Business-mutation matrix** (fixture): {first attempt, response dropped, page re-render, red earlier step, heal candidate, blocked_uncertain} × {Complete, Save, Pay, Create, unlabeled submit}; invariant: business executions ≤ 1 per logical action and none after a red step. Duplicate requests allowed, duplicate executions not (as in F2 invariant).
2. **Authentication matrix**: {signed-in start, signed-out start} × {trail with/without login steps} × {MFA/OTP stub}.
3. **Tenant matrix**: users {admin, member, viewer} × projects {A, B} × routes (`/api/trails/*`, `/api/autosim-projects/*`, `/api/sims/runs*`, `/shared/*`): table-driven expectation file, any new route must be added to it.
4. **Lifecycle chaos**: kill the server / worker / fixture at each step of author and walk; assert terminal state within the reaper bound, no duplicate execution, UI state eventually correct.
5. **Concurrency**: two projects and a same-trail double trigger at once; assert fairness, 409/202 contract and single execution.
6. **Failure-scenario checklist** (the 20 scenarios from the audit brief): each mapped to one automated test or an explicit "manual with steps" entry; none left UNVERIFIED after Phase 5.

## 5. Acceptance rules for "fix complete"
1. The failing-first test existed and now passes; the same test fails if the fix is reverted.
2. Layer coverage: at least unit + (server integration or real-browser e2e) for behaviour changes; real-browser e2e mandatory for anything touching clicking, replay, SSE or login.
3. Negative and multi-project cases from §2 pass.
4. Standing regression set unchanged (no new reds; known reds not worse).
5. A restart/crash test for anything touching run state.
6. No test passes by weakening an assertion; source-string tests are supplementary only.
7. Evidence recorded in the phase report: commands, counts, raw logs.

## 6. Test data and safety
Fixture-only mutations; temp SQLite files; ports 18771/18772 and per-test random ports; generated credentials stored only in the fixture/seed; never touch `:4317`, PID 28836, the shared `local.db`, Docker/Steel (use mocks for Steel failure cases; a real-Steel nightly smoke is a separate, user-approved job).


## Stability pass 2 test changes (uncommitted)
| Test | Change |
|---|---|
| `server.trails-dashboard-ui.e2e` `[KNOWN F-06]` | rewritten to `[REGRESSION F-06]`: the refreshed page must reach the final status by itself (was: assert it stays stale) |
| `server.trails-dashboard-ui.e2e` `[KNOWN F-07 + B-04]` | rewritten to `[REGRESSION F-07 + B-04]`: Cancel after a restart ends the row as cancelled and releases the button (was: assert nothing happens) |
| `lib/trails-worker-orphan.e2e.test.ts` | NEW `[REGRESSION B-02]`: closing the worker's pipe aborts the walk (red cancelled) and the worker exits |
| `server.trails-replay.route` `[KNOWN B-02]` | unchanged and still green (hard-kill recovery window is not changed) |

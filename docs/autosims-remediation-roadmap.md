# AutoSims remediation roadmap

Planning only. No source code, config, service or database was changed for this document. Companions: `docs/autosims-fix-dependency-matrix.md` (clusters, ordering, file overlaps) and `docs/autosims-regression-test-plan.md` (tests per fix). Evidence: `docs/autosims-architecture-audit.md` and `docs/autosims-audit/*.md`.

## 1. Second-level validation of the audit

I re-read the current source for the P1 findings (and the items that decide ordering). "Re-read" means I opened the cited code in this review; "agent-run" means a runtime probe by an audit agent that I did not repeat.

| ID | Re-check result | Notes / corrections |
|---|---|---|
| B-01 | **CONFIRMED** (code re-read + earlier agent probe) | `withWalkSlot` (`lib/trails-browser.ts:270-284`) queues up to `KLAV_WALK_QUEUE` (10) per project; `runWalkNow` (`lib/trails-trigger.ts:94-190`) only resolves `started` inside the slot, so the POST hangs. The comments in `trails-trigger.ts` ("throws WalkBusyError synchronously") and `server.ts` ~11862 ("2nd trigger → 409") are stale. 409 only happens once the per-project queue is full. |
| B-02 | **CONFIRMED in code. Phase 0 runtime result: the orphan worker was NOT seen finishing the walk; the row stayed `running` for 120 s after a restart (reaper-bound). Orphan itself still UNVERIFIED** | `lib/walk-worker.ts` only handles stdin lines; no `rl.on("close")`; `server.ts` has no `SIGTERM`/`SIGINT` handler. Whether an orphan really keeps running after the server dies needs the runtime test in the test plan. Applies where the Node worker is used (Bun on Windows). |
| S-01 / F-10 | **CONFIRMED** | `server.ts` ~11947-11957 stores any non-empty `key`; `lib/s3.ts` does `join(LOCAL_PUB_DIR, key)` in the local path (lines 64-278). Not exploited. |
| S-02 / B-10 / EXP-AI-20 | **CONFIRMED** | `server.ts` ~11963 checks only `^https?://`. `guardNavigations` is used only in `lib/sim-preview.ts`. Impact depends on where Steel runs (UNVERIFIED). **Product constraint found:** local dev and customer staging legitimately use `localhost`/private hosts (fixtures, `px4mvp.local`), so a blanket block would break existing flows (see Phase 2). |
| S-03 / F-04 / RB-08 | **CONFIRMED** | `/shared/walk-live/:token`, `POST /shared/walk/:t/findings`, `.../findings/:id/(file\|dismiss)` call `resolveShareToken` but never `checkSharePasscode`; `/data`, `/replay`, PDF do. |
| B-07 / F-05 / S-09 | CONFIRMED by two agents; not re-read by me | One root cause: revoke by token id only. |
| S-04 | **CONFIRMED** | `lib/trails-creds.ts:126,152` `replaceAll(whole, resolved)` with a string replacement. Agent reproduced `$$`/`$&` corruption. |
| EXP-AI-01 | **CONFIRMED** | `isAuthGate` is in the type and prompt but never parsed (`trails-author-model.ts` 95/109/135/168 only; branch at `trails-author.ts:1107`). |
| EXP-AI-02 | **CONFIRMED** | `COMMIT_VERB_RE` (9 verbs) vs `REPLAY_NO_RETRY_RE` (adds submit/send/pay/purchase/place order/transfer/publish/create/add/cancel/update) in `trails-author-guards.ts:127-129`; author uses the narrow one. |
| RB-02 | **CONFIRMED in code** (`detectAuthState(...) === "app"` gates at `trails-runner.ts:1143, 1159, 1680`); the Chromium probe is agent-run | The probe showed forms with email/username/password fields classify as non-"app". |
| RB-04 | **CONFIRMED** | No `storageState`/auth preflight in `trails-runner.ts`. The 17/18 failure was runtime-verified earlier in this session. |
| RB-01 | **CONFIRMED in code path; message format agent-run** | Step `evidence.error = String(lastActionError.message)` (`trails-runner.ts` ~1799); `_resolvedCreds` scrub is only passed to `saveReplay`. |
| EXP-AI-14 | **PARTLY CORRECTED** | `credits.ts:82` documents Phase-1 default as SOFT: `reserveCredits` never blocks by design unless enforcement is on. Remaining valid points: booking happens after the work, errors are swallowed, authoring never reserves. Downgrade to **P2**, mostly a product decision. |
| EXP-AI-04 | **CONFIRMED (silent), size UNVERIFIED** | In-page cap `MAX_SNAP_CHARS = 24_000` (`trails-browser-page.ts:94`) only sets `truncated` and stops; the outer `cap(...)` marker (line 720) applies only to longer strings. No marker reaches the model. The "~12 KB seen at runtime" from earlier work is not reproduced by this code; needs a captured snapshot length. |
| EXP-AI-06/07 | **CONFIRMED** | `trails-codegen.ts:111-117` emits `expect(...).resolves...` with no `await`. Dropped op list not re-read. |
| F-02, F-03 | **CONFIRMED** | `server.ts` ~9353 redirects `/autosims/walks` to `/dashboard?view=autosims` (query dropped); both pages use `es.onmessage`, server sends `event: frame` (`trails-live-watch.ts:39`). |
| RB-03, F-01, B-03..B-06, RB-05..RB-17, EXP-AI-03..13, S-05..S-12 | Agent-reported, **not re-read in this pass**; re-read is the first task of each phase | Each phase below starts with "re-confirm with a failing test" before changing code. |

Corrections to the audit: B-01 is a **documentation/behaviour mismatch with a design tension** (queueing was deliberate in KLA-266), not a plain bug; EXP-AI-14 downgraded to P2; the 12 KB figure is unconfirmed.

### Classification
- **Confirmed bugs** (reproduced or code-certain): B-01, S-01, S-03/F-04, S-04, EXP-AI-01, EXP-AI-02, F-02, F-03, RB-04, EXP-AI-06/07, RB-01 (path).
- **Confirmed, behaviour depends on environment/decision:** S-02 (Steel placement, private-host policy), EXP-AI-14 (credit policy), RB-02 (agent probe).
- **Architectural risks:** B-02..B-06, RB-08 live map, RB-11..RB-16, scheduler, in-memory queue.
- **Unverified:** B-02 runtime, B-06 paused walk never reaped, S-06 profile persistence, B-09, RB-19, scheduler double fire, EXP-AI-04 size.

## 2. Principles
1. Smallest safe change per confirmed issue; no rewrites.
2. **Failing test first** on the existing fixture (`test-fixtures/serve-pending-actions.mjs`); never PX4 or project 789.
3. Every phase is releasable alone and must not change the stored trail/walk schema unless stated.
4. Shared-file overlaps force batching (see dependency matrix): `trails-author-guards.ts`, `trails-runner.ts`, `server.ts` share routes, `trails-browser.ts`/`trails-trigger.ts`.
5. No fix is "done" on unit tests alone: each has a real-browser or server-level test and a regression pass (test plan §3).

## 3. Phases

Effort tags: S = < 1 day, M = 1-3 days, L = > 3 days. Change type: **BF** bug fix, **SR** service refactor, **API** contract change, **DB** schema change, **ORCH** orchestration, **ARCH** redesign.

### Phase 0 — Test infrastructure + Replay Mode regression/stability baseline (NO product-logic change)

**Status: IMPLEMENTED and verified locally (Windows + a Linux container). Two requested items are NOT complete: (1) the GitHub run (needs a pushed branch, not authorised) and (2) the five-run soak (2 of 5 runs finished; the system stopped it for low memory and it was not restarted). Awaiting your approval before Phase 1.** Product code was not modified (evidence in "Safety verification" below). Every change is a test, a test fixture, a test preload, a CI file or a script. Replay is **not** declared stable: the baseline *establishes* current behaviour and lists what fails.

**Replay requirements covered (test names and levels in `docs/autosims-regression-test-plan.md` §2 Phase 0):** 1 complete flow, 2 browser init/session, 3 navigation, 4 element identification, 5 dynamic + stale elements, 6 waits/timeouts, 7 login and non-login journeys, 8 screenshots/log, 9 result + finding persistence, 10 browser disconnect/recovery, 11 failed execution/retry, 12 frontend/backend status sync, 13 concurrent replay, 14 refresh/restart consistency. 12 and 14 are now covered **in a real browser against the dashboard** (5 tests).

**A. Test-infrastructure failures found and fixed (NOT product bugs)**
| ID | Failure | Root cause (evidence) | Fix (test/CI side only) |
|---|---|---|---|
| T-1 | 8 Replay e2e files failed every test at ~30 s on Bun+Windows | they call the in-process `walkTrail`; Playwright cannot launch under Bun on Windows | `lib/test-walk.ts` `pickWalkTrail()` = the production path; tests that inject functions are skipped on bun+win32 only, with the reason in the test name |
| T-2 | e2e files never ran in CI | CI excludes `*.e2e.test.ts`; files also gate on their own file name | CI job `replay-e2e` + `scripts/run-replay-e2e.sh` (one file per `bun test`) + `ci/replay-e2e-known-red.txt` (empty) |
| T-3 | `trails-author-loop-recovery` 4-11 timeouts at the 5 s default | default timeout; `bunfig.toml [test] timeout` is ignored by this Bun | preload `lib/test-default-timeout.ts` (30 s default); 81/0 with no CLI flag |
| T-4 | `trails-author.e2e` 14/3 here vs 16/1 on Dev | **bisected: not code.** Dev code + this machine's `.env` reproduces it; blanking only `OPENROUTER_API_KEY` restores 16/1 | preload `lib/test-hermetic-env.ts` blanks real service credentials (`KLAV_TEST_ALLOW_REAL_ENV=1` opts out) |
| T-5 | `trails-author.textfirst` 5/1 | stale `"PROJECT INSTRUCTIONS:"` assertion (prompt says `—`) | wording-tolerant assertion; 6/0 |
| T-6 | step screenshots silently missing under the Node worker | `.env` configures S3; the worker's S3 client is a throwing stub | tests use local-disk storage; product side recorded as N-3 |
| T-7 | `trails-trigger.e2e` vision test red on Windows | counts vision calls with a `fetch` mock in the test process; the walk runs in the worker | in-process-only (skipped on bun+win32 with reason) |
| T-8 | `trails-runner-replay.e2e` 2/4 (audit RB-18) | same as T-1 | 5 pass / 1 skip / 0 fail |
| **T-9** | **recovery / unknown-click / worker-death failed on Linux: "Executable not found: powershell"** | their process-kill helpers were PowerShell + taskkill | new cross-platform `lib/test-proc.ts` (match by parent pid / unique command-line marker, kill exact PIDs only) |
| **T-10** | **the new CI job could not start the server on Linux** ("Cannot find module '@klavity/core/webm-duration'") | the job ran only `bun install` in `prototype/`; the server imports workspace packages | the job now also runs `pnpm install --frozen-lockfile` at the repo root, exactly as `backend-test` does |
| **T-11** | **a 21-walk file stalled for 180 s on Linux when its walks ran in-process under Bun, then the fixture died** (found by the Linux run; not reproducible in subsets or with the worker) | in-process Playwright walks in one long-lived Bun process are unreliable; the Node worker path passed 21/21 twice | the script runs worker-lifecycle/long files through the worker (`AUTOSIM_NODE_WALK=1`) and only function-injecting files in-process |
| T-12 | `server.trails-dashboard-ui` orphan-cancel test failed on Linux | platform difference: on Linux the orphaned worker survives the server stop and finishes the walk (this is **B-02 reproduced on Linux**); on Windows it dies with the server | the test removes exactly the worker its own server spawned, so it isolates F-07 on both platforms |
| T-13 | `trails-runner-vision.e2e` low-confidence test red on Linux | **stale expectation, identical on pristine Dev `a4a5dcf8`**: the test's only step is a "Sign in" click; with the sign-in wait added later the walk ends RED ("Sign-in did not complete") not AMBER | recorded as `[KNOWN D-1]` (verdict red + the reason; the other assertions kept); product/test decision open |

**B. Product findings (existing; NOT fixed in Phase 0)**
| ID | Finding | Evidence | Planned |
|---|---|---|---|
| **N-1 (P1, FIXED on branch `Balaji_autosim-stabilization-011226`, uncommitted)** | **A click step runs a button's JS `onclick` handler twice if the button is still visible after the click** | RUNTIME-VERIFIED, 3 shapes, both platforms; source `lib/trails-click.ts:230-244` | Phase 3 |
| N-2 (P3) | `navigate` ignores its step `timeoutMs` (6 s page + `timeoutMs 1500` still loads, GREEN); the bound is `min(opTimeout, walk deadline)` (`trails-runner.ts:1413,1450`) | RUNTIME-VERIFIED + source | decision (Phase 7) |
| N-3 (P2, FIXED on the same branch, uncommitted) | the Node walk worker cannot upload step screenshots when S3 is configured | RUNTIME-VERIFIED deterministically with dummy S3 values (`[KNOWN N-3]`) | Phase 5a |
| D-1 (P3) | Dev test `Tier-2 low confidence → AMBER` is stale after the sign-in wait | RUNTIME-VERIFIED on Dev and tree (Linux) | decision |
| B-02 (updated) | **Orphan worker CONFIRMED on Linux** (finishes the walk after the server stops); on Windows the worker dies with the server and the row stays `running` ≥120 s | RUNTIME-VERIFIED both platforms | Phase 5a |
| B-01, B-04, F-06, F-07, RB-04, RB-10 | confirmed at API and **dashboard** level (see test plan) | RUNTIME-VERIFIED | Phases 4-7 |

**N-1 reproduction and business impact (kept P1; not fixed here).** *Reproduce:* `bun test ./lib/trails-replay-baseline.e2e.test.ts -t "N-1"`; or serve a page with `<button onclick="fetch('/click')">` that stays on screen, walk a trail whose step clicks it, and count requests at `/click`: **2 for one click step**, walk GREEN. A button that hides itself after the click yields 1 (control test). *Business impact:* a replay of any trail that presses a still-visible button with a JS or inline `onclick` (Save, Complete, Pay, Send) executes the business action twice, while the walk reports success; legacy server-rendered apps with inline handlers are the most exposed; the F1-F3 guards do not see it (it is not a retry). Form-submit buttons without an `onclick` handler are not affected. *Test structure (final source):* per case a `[KNOWN N-1 characterisation]` test asserts exactly 2 executions (passes today, to be rewritten to 1), a **separate** `[DESIRED N-1]` test (`test.failing`) asserts exactly 1 (fails today on purpose, goes red the day the bug is fixed), and a `[BASELINE]` control asserts a self-hiding button gives 1. Characterisation and desired tests never assert the same number, and each desired test repeats its twin's preconditions so a broken harness cannot make it pass.

**C. Safety verification (evidence)**
- *No product business logic changed:* every file modified after Phase 0 started is a test, fixture, preload, script or CI file: `lib/test-*.ts`, `lib/*.e2e.test.ts`, `lib/trails-author.textfirst.test.ts`, `server.trails-*.test.ts`, `test-fixtures/serve-replay-baseline.mjs`, `test-fixtures/dashboard-driver.mjs`, `bunfig.toml`, `ci/*`, `scripts/run-replay-e2e.sh`, `.github/workflows/ci.yml` (listing by modification time against the first Phase 0 file; no `server.ts`, `lib/trails-*.ts` product file, `db.ts`, `public/*` in it).
- *Configuration:* `bunfig.toml` gained two preloads; `ci.yml` gained one job and removed nothing (44 lines inserted, 0 removed); nothing else.
- *Databases:* all new tests set `TURSO_DATABASE_URL` to a temp file before importing the DB and pass the same temp file to spawned servers; none reference `local.db`.
- *Credentials / customer systems:* test values only (`pw`, `test-key`, dummy S3 strings, a throw-away session id). Real keys from `.env` are blanked by the preload; `.env` was copied into the Dev worktree once for the bisect and deleted immediately (verified absent); it was never copied into the Linux container staging area (excluded, verified). Only `127.0.0.1`, Docker Hub / npm / Playwright CDN (for the Linux image) were contacted. No PX4, no project 789, no Steel, no `:4317`, PID 28836 untouched.
- *Processes:* see the final report (checked at the end).

**D. Still open (honest)**
0. **Five-run soak: INCOMPLETE.** 2 full runs (95 pass / 0 fail / 17 skip each, 0 timeouts, 677 s and 700 s) and 9 of 17 files of run 3 (all green) were recorded before the system stopped the job for critically low memory; runs 4-5 were not run; no intermittent failure was seen in what ran. The requested five consecutive runs are **not** met; I will not restart it unless you ask (details in the test plan).
1. **GitHub run: NOT done.** Running the workflow needs a pushed branch; nothing is committed or pushed, and the working tree also contains unrelated uncommitted work and `local.db`. The same script passed 17/17 files in a clean Linux container (Linux-local, **not** GitHub). The CI job is **not verified**.
2. **Required-check decision:** recommendation is to start as non-required (informational) and promote after ~10 consecutive green GitHub runs and a measured runtime on the real runner (assessment in the test plan).
3. In-process-only tests: they ran green on Linux (journey 4, replay 6, vision 10, network-mocks 3, trigger 3); on Windows they remain skipped by design.

**Revised ETA.** Done: ≈ 3 working days of effort (infrastructure, 30 new tests (21 baseline + 4 API + 5 dashboard real-browser), Linux bring-up, bisect, 2 of 5 soak runs). Remaining for Phase 0: 3 more soak runs ≈ 0.5 h of machine time (needs free memory); first GitHub run and fixes it shows ≈ 0.5-1 day after you approve a branch/push; required-check promotion after ~2 weeks of green runs (calendar, no effort). **Phase 0 effort total ≈ 3.5-4 days (was "S-M, 1-3 days").** Phase 3 grows by ≈ 1 day (N-1), Phase 5a by ≈ 0.5 day (N-3, B-02 orphan on Linux), Phase 6 shrinks by ≈ 0.5 day (dashboard test harness now exists).
- **Depends on:** none. **Regression risk of Phase 0:** low; the cross-cutting changes are the hermetic-env and default-timeout preloads (local runs now behave like CI).
- **Acceptance:** CI runs the Replay set and fails on any non-listed file (proven by a canary: an unlisted failure exits 1, a known-red failure is tolerated, a stale known-red entry is reported); every failing scenario is classified infrastructure (fixed) or product (listed with an ID); baseline numbers recorded and a soak run (2 of 5 requested runs completed so far); Replay documented as NOT stable until the `[KNOWN ...]` tests are flipped by Phases 1-7.

### Phase 1 — Isolated, low-blast-radius security fixes
| Finding | Files | Smallest change | Risk |
|---|---|---|---|
| S-01/F-10 | `server.ts` (author route), `lib/s3.ts`, `lib/trails-attachments.ts` | Accept only keys produced by `/api/trails/author/attachments` for this project (prefix `trails-attachments/<projectId>/…` or a signed ref); reject `..`, absolute, other prefixes. Add a containment check (`resolve(path).startsWith(root)`) inside `s3.ts` local mode as defence in depth. | Wizard uploads must keep working: check the real key format first. |
| S-04 | `lib/trails-creds.ts:126,152` | `replaceAll(whole, () => resolved)`. | None. |
| S-03/F-04/RB-08 | `server.ts` shared routes | Extract one `requireSharePasscode(resolved, req)` helper; call it in walk-live, finding add, finding file/dismiss, replay, PDF. Prefer header over `?pc=`; keep `?pc=` working for existing links. | Public share page JS must send the passcode on the new routes, or passcode-protected pages break. Ship with the page change. |
| B-07/F-05/S-09 | `lib/trails-share.ts` `revokeShareToken`, route 12382 | Add `projectId` (and runId) to the `WHERE`; route passes both. | Callers/tests of the signature. |
| RB-01 | `lib/trails-runner.ts` (step evidence), a small scrub helper | Run the existing resolved-credential scrub over `evidence.error` (and failure text) before `addRunStep`. | Must not over-redact normal errors; scrub exact resolved values only. |
- **Dependencies:** none between rows except S-03 with the shared-page JS. **Type:** BF, S each, M total.
- **Acceptance:** each negative test in the test plan fails before and passes after; no share/PDF/replay link of an existing unprotected walk changes behaviour; passcode links enforce on every route.

### Phase 2 — Navigation guard (needs a product decision)
- **Findings:** S-02/B-10/EXP-AI-20, S-05 (credential origin binding), S-06 (profile reuse, verify first).
- **Files:** new `lib/url-guard` reuse (existing `url-guard` tests show a guard exists), `server.ts` author/walk routes, `lib/trails-author.ts`, `lib/trails-runner.ts` (per-navigation guard via `guardNavigations`), `lib/trails-creds.ts`.
- **Root cause:** only `https?://` is checked; credential placeholders resolve on any origin.
- **Solution:** reuse the preview SSRF guard for `base_url` and per-hop navigations; **default-deny private/link-local/metadata ranges, but allow-list via env/project setting and default-allow when `KLAV_ENV=local`** so fixtures, `px4mvp.local` and customer staging keep working. Bind `{{cred:…}}` to the account's registered origin(s) (reject resolution on another origin).
- **Decisions needed:** which private hosts must stay allowed in non-local environments; where Steel runs.
- **Dependencies:** Phase 0. **Risk:** HIGH for existing customers on private/staging URLs: roll out log-only first (record would-block), then enforce. **Type:** SR + small DB/setting if an allow-list is stored, M-L.
- **Acceptance:** metadata/loopback targets blocked in non-local mode; allowed hosts and local fixtures unaffected; creds never resolved on a foreign origin.

### Phase 3 — Mutation-safety policy consolidation (must ship together)
- **Findings:** RB-02, EXP-AI-02, RB-05, RB-06, RB-03, F1 gaps, F3 label reuse, **N-1 (new in Phase 0: a click step re-invokes a still-visible button's `onclick`, so the business handler runs twice; fix in `lib/trails-click.ts` and flip the three `[KNOWN N-1]` baseline tests)**.
- **Files:** `lib/trails-author-guards.ts` (single source), `lib/trails-author.ts` (auto-advance + commit counters), `lib/trails-runner.ts` (no-retry, F3 gate, heal), `lib/trails-replay-precheck.ts`, `lib/trails-mutation-classification.test.ts`.
- **Root cause:** three different verb lists and a page-level `detectAuthState==="app"` switch decide whether a click is a business mutation.
- **Solution (smallest):** (a) one exported classifier used by author auto-advance, commit counters, runner no-retry, F3 gate and precheck; (b) make the guard apply when the page is **not confidently a login page** (treat "email/username field on an app page" as app) — decide by the click's own label/verb and by "is this a login submit" (existing auth-submit labels) instead of the whole page's state; (c) unlabeled submit = unknown = guarded; (d) heal/vision candidate must not change the matched verb or record (reject heal that matches a different record for a mutation verb); (e) R3 precheck stops excluding Confirm.
- **Dependencies:** Phase 0 tests. Do **not** split: changing only one of author/runner reintroduces drift. **Risk:** MEDIUM: wider guarding blocks more clicks, may turn some green walks red/blocked (intended); login flows must keep working (explicit login-submit tests). **Type:** SR, M-L.
- **Acceptance:** classification pins updated; forms with email/username fields no longer bypass F1/F3; login/OTP flows still auto-advance; the F2/F3 fixture e2e still pass.

### Phase 4 — Authentication precondition (must ship together)
- **Findings:** EXP-AI-01, EXP-AI-08, RB-04, authoring-starts-signed-in, S-06 (if confirmed).
- **Files:** `lib/trails-author-model.ts` (parse `isAuthGate`), `lib/trails-author.ts` (start from a clean context or force login capture), `lib/trails-runner.ts` (fail-fast on repeated login-page failures), optionally `lib/trails-crystallize.ts`.
- **Root cause:** trails have no recorded authenticated start state; authoring may start signed in; replay has no auth preflight; the auth-gate flag is never parsed.
- **Solution:** (1) copy `isAuthGate` in `parseAuthorAction` (one line + tests). (2) Authoring starts from a fresh browser context/cleared cookies so login steps are always captured (or warn when a trail's first page is already authenticated). (3) Replay circuit breaker: if N consecutive steps fail while `detectAuthState` says login, stop, record one diagnosis (existing `needs_auth`), do not run vision/waits for the rest. No schema change.
- **Dependencies:** Phase 3 (shared auth-state logic). **Risk:** MEDIUM: clean-context authoring changes behaviour for projects relying on a persistent profile (check Steel profile reality first). **Type:** BF + small SR, M.
- **Acceptance:** a trail authored from a signed-in browser either contains login steps or is flagged; replay of a trail lacking login fails once, fast, with an actionable reason; a trail with login steps replays green.

### Phase 5 — Run orchestration (split in two)
**5a, no API contract change:** N-3 (Node worker screenshot upload when S3 is configured), B-02 (worker `stdin` close → abort + exit; `SIGTERM/SIGINT` handler that aborts walks), B-03 (atomic scheduler stamp), B-05 (guard `recordFinding`/`addRunStep` with transient-retry), B-06 (reap paused walks; stop storing secret in plaintext or encrypt/clear), RB-11 (Steel/watchdog timeout ≥ scaled deadline), RB-12/13/15/16 (teardown timeouts, late-acquire release, tree-kill, PDF renderer kill).
Files: `lib/walk-worker.ts`, `lib/walk-node-bridge.ts`, `server.ts` (signal handlers), `lib/trails-scheduler.ts`, `lib/trails-runner.ts`, `lib/trails-reaper.ts`, `lib/trails-browser.ts`, `lib/steel-provider.ts`, `lib/trails-share.ts`.
**5b, contract change (B-01, B-04, F-06, F-07, B-08):**
- **Step 1 (small, ship first):** same-trail in-flight guard in the walk route: if the same trail already has a running walk, return 409 (this stops duplicate mutations without changing queue semantics).
- **Step 2:** `POST …/walk` returns 202 immediately with a runId and a `queued` status stored in `trail_runs` (**DB**: new status value, reaper and UI must understand it; startup recovery re-enqueues or marks stale). Add a `cancelled` state excluded from red alerts. UI: show queued, re-poll after refresh, handle `{ok:false}` on cancel.
- **Dependencies:** 5a before 5b; 5b ships backend and UI together. **Risk:** HIGH (state machine, reaper, scheduler accounting, fencing). **Type:** ORCH + API + DB, L.
- **Decision needed:** keep cross-project queueing (KLA-266 fairness) — yes, but make it visible.
- **Acceptance:** second Run returns immediately (409 same trail / 202 queued otherwise); restart recovers or clearly ends queued rows; cancel always lands in a terminal `cancelled` state; the 20-scenario failure checklist (test plan) passes.

### Phase 6 — Frontend correctness and dead code
- **Findings:** F-03 (use `addEventListener("frame"/"status"/"end"/"hello")` on both pages), F-02 (link to `/dashboard?view=autosims&project=…`), F-06/F-07/F-08/F-09, F-11, F-01 (delete or stop-serving dead pages and port their tests).
- **Files:** `public/autosims-walk.html`, `public/autosims-walk-report.html`, `public/dashboard.html`, `server.ts` redirects; ~15 tests tied to `trails.html`.
- **Dependencies:** F-06/F-07 need Phase 5b; F-03 needs Phase 1 (passcode on live). F-01 last. **Risk:** LOW for F-03/F-02; MEDIUM for F-01 (test churn). **Type:** BF, S-M.
- **Acceptance:** real-browser test shows frames on both pages; "View all" lands on the walks list for the project; filing a finding twice yields one ticket.

### Phase 7 — Authoring/AI pipeline correctness
- **Findings:** RB-10 (assertion polling; flips `[KNOWN RB-10]`), N-2 (decide whether `navigate` honours `timeoutMs`; flips `[KNOWN N-2]`), EXP-AI-04 (emit an explicit truncation marker and report cut), EXP-AI-06/07 (await asserts, emit TODO for dropped ops, `otp` placeholder), EXP-AI-03 (verifier must not pass when the key is missing), EXP-AI-10 (atomic crystallize), EXP-AI-11 (error labels, `Retry-After`, deadline check inside loop), EXP-AI-09 (resume restores guard state), EXP-AI-15/RB-09 (`listFindings` by `runId`), EXP-AI-14 (reserve before authoring; policy decision), EXP-AI-12 (optional: honour /opsadmin weights).
- **Files:** `lib/trails-browser-page.ts`, `lib/trails-snapshot.ts`, `lib/trails-codegen.ts`, `lib/trails-author.ts`, `lib/trails-author-model.ts`, `lib/trails-judge.ts`, `lib/trails-share.ts`/`trails-report.ts`, `lib/credits.ts`.
- **Dependencies:** none hard; EXP-AI-04 touches the snapshot used by author tests (re-run the kref e2e). **Risk:** LOW-MEDIUM. **Type:** BF mostly, one SR (crystallize), M-L.
- **Acceptance:** truncation visible in the prompt; generated Playwright is runnable and its asserts fail when the page differs; no partial draft trail after a failed crystallize.

### Phase 8 — Structure and hygiene (optional, after the above)
Schema constraints and indexes (UNIQUE sim name per project, `trail_runs(project_id, started_at)`, status enum), retention for artifacts/S3/author_sessions, splitting `server.ts` route groups, removing dead code/duplicate `esc()` and poll loops. **Type:** DB + ARCH, only when scheduled. No behaviour change intended.

## 4. Smallest-change summary
| Needs only a small bug fix | Needs service refactor | Needs API contract change | Needs DB change | Orchestration | Redesign |
|---|---|---|---|---|---|
| S-01, S-03, S-04, B-07, RB-01, EXP-AI-01, EXP-AI-06/07, F-02, F-03, EXP-AI-04, EXP-AI-15 | RB-02/EXP-AI-02/RB-05/06/03 (one classifier), S-02 + S-05, RB-04 + EXP-AI-08, EXP-AI-10 | B-01 step 2, B-04, F-07, S-03 passcode header | B-01 step 2 (queued/cancelled status), Phase 8 constraints | B-02, B-03, B-06, RB-11..16, B-01 | none required; durable run queue is the only structural change |

## 5. Open decisions for the product owner
1. SSRF policy: which private/staging hosts must remain reachable in non-local environments; log-only period length.
2. B-01: confirm "same trail → 409, otherwise visible queue (202)" as the target behaviour.
3. Share links: deprecate `?pc=` in query strings (keep a transition window)?
4. Credits: should authoring reserve credits and should enforcement default on?
5. Dead pages: delete `trails.html`/`autosims-walks.html` outright or keep as redirects only?
6. Authoring start state: always signed out (recommended), or allow an explicit "start authenticated" with a recorded precondition?

## 6. Recommended order
Phase 0 → Phase 1 (+ parts of Phase 6 for F-03 after S-03) → Phase 3 → Phase 4 → Phase 5a → Phase 2 (after the decision, log-only first) → Phase 5b → Phase 6 rest → Phase 7 → Phase 8. Rationale: tests first; cheap isolated security wins; then the mutation-safety cluster because everything that replays depends on it; the auth precondition builds on it; orchestration last among behaviour changes because it has the widest regression surface.


## Stability pass 1 (branch `Balaji_autosim-stabilization-011226`; changes are in the working tree, NOT committed)

### N-1: a click step ran the page's `onclick` twice (FIXED)
- **Root cause:** `lib/trails-click.ts` `clickWithTransitionFallback`: after the real click, if the button was still visible the runner called `h.onclick(...)` again ("swallowed click" fallback, KLA-58). It never checked whether the real click had already run the handler.
- **Fix:** a capture-time probe. A window capture listener (armed just before the click) wraps every `onclick` function on the event path with a recorder; after the settle the fallback is used only if the recorder says the handler did NOT run. If the page was replaced (probe gone) the fallback is skipped. A page whose capture guard swallows the real click still gets exactly one invocation (KLA-58 preserved).
- **Files:** `lib/trails-click.ts`, `test-fixtures/serve-replay-baseline.mjs` (new `/guarded` page), `lib/trails-replay-baseline.e2e.test.ts`.
- **Tests:** the three `[KNOWN N-1]` characterisation tests (2 executions) were rewritten to `[REGRESSION N-1]` (1 execution) and the three `[DESIRED N-1]` `test.failing` twins were removed (they asserted the same thing); new `[REGRESSION N-1] 5b` guarded control.
- **Before / after:** before the fix the three cases received 2 handler calls (expected 1), 3 fail; after: 4/4 pass. `trails-click` 5/5, `trails-r5-click-drop` 4/4, replay baseline 21/21, `unknown-click` 6/6, `mutation-safety` 4/4.
- **Remaining risk:** the probe counts any `onclick` on the event path (an ancestor handler running also counts as "ran"); a handler that guards itself on `isTrusted` is not helped by the fallback, as before. Linux/Docker re-run not done yet.

### N-3: step/failure screenshots were silently lost through the Node worker when S3 is configured (FIXED)
- **Root cause:** the worker bundle aliases `bun` to a stub whose `S3Client` throws; `lib/s3.ts` uses S3 whenever the four S3 env vars are set, so every upload threw inside a best-effort `try/catch` and no `screenshotKey` was recorded, with no log.
- **Fix:** the worker no longer uploads. With `stepShots` it installs a `shotUploader` that sends the bytes to the server over the worker protocol (`__KLAV_WALK_UPLOAD__` line on stdout, `__KLAV_UPLOAD_RESULT__` answer on stdin, 30 s bound); `walkTrailViaNode` answers with the caller's `shotUploader` or the real `uploadScreenshotMeta`. Storage credentials/client stay in the server. Upload failures are now `console.warn`ed (runner and bridge) instead of silent; a failed upload never fails or hangs the walk.
- **Files:** `lib/walk-worker-protocol.ts`, `lib/walk-worker.ts`, `lib/walk-node-bridge.ts`, `lib/trails-runner.ts` (warn only), `lib/trails-replay-baseline.e2e.test.ts`.
- **Tests:** `[KNOWN N-3]` replaced by `[REGRESSION N-3] 8a` (key present, real JPEG bytes reach the server), `8b` (default uploader), `8c` (failing storage: walk RED with reason, warning emitted, no hang).
- **Before / after:** before: 8a `screenshotKey` undefined, 8c unexpectedly got a key (the worker wrote to local disk); 8b passed (control). After: 3/3 pass. `walk-node-bridge` 12/12, replay baseline 21/21, `trails-runner.e2e` 15/15 (1 skip), `recovery` 8/8.
- **Remaining risk:** the screenshot goes through the stdout pipe as base64 (~100-300 KB per shot, serialised with the log stream); recordings, HAR and trace still cannot be produced in the worker (RB-14, separate). Linux in-process mode never used the stub, so the new tests are worker-only (skipped there).


## Stability pass 2 (same branch; UNCOMMITTED, awaiting approval)

### B-02: the walk worker outlived the server (FIXED for the worker/pipe path; hard-kill recovery window unchanged)
- **Root cause:** `lib/walk-worker.ts` only reacted to stdin lines; nothing handled stdin closing, and the server had no `SIGTERM`/`SIGINT` handler. When the server stopped, the worker kept running the whole walk unattended (reproduced: the walk finished GREEN ~10.7 s after the pipe closed). On Windows the OS killed it with the server, which hid the problem.
- **Fix:** the worker aborts the walk when its stdin closes (it ends red "cancelled" at the next step boundary, releasing its browser) and force-exits after a grace period (`KLAV_WALK_ORPHAN_GRACE_MS`, default 20 s). The server aborts all in-flight walks on `SIGTERM`/`SIGINT` (`abortAllWalks`, new in `lib/trails-browser.ts`) and exits after at most 4 s.
- **Files:** `lib/walk-worker.ts`, `lib/trails-browser.ts`, `server.ts`.
- **Test:** `lib/trails-worker-orphan.e2e.test.ts` (new, real worker + Chromium). Before: row GREEN after 10.7 s, test fails (`Expected "red", Received "green"`). After: worker exits in 3.3 s, row red `cancelled`, later steps never ran.
- **Remaining risk:** a HARD kill of the server (Windows `Stop-Process -Force`, OOM) still leaves the row `running` until the stale reaper (up to ~120 s) or a user Cancel (see F-07). The boot sweep deliberately leaves rows with a fresh heartbeat alone (blue/green safety). The `SIGTERM` handler is not exercised by an automated test yet (needs the Linux run).

### F-07 (and the cancel half of B-04): Cancel after a server restart did nothing (FIXED)
- **Root cause:** `POST /api/trails/walks/:id/cancel` only signalled an in-memory handle. After a restart there is none, so it answered `{ ok:false, queued:true }`, nothing ever acted on the request, the row stayed `running`, and the dashboard button stayed on "cancelling…" forever.
- **Fix:** when no handle exists the route ends the row itself (`finalizeInterruptedWalk`, new kind `cancelled`, red, `summary.error` starts with "cancelled", guarded by `status='running'` so it is idempotent). Response is `{ ok, queued:false, ended }`.
- **Files:** `server.ts`, `lib/db.ts` (type only).
- **Test:** `server.trails-dashboard-ui.e2e.test.ts` `[REGRESSION F-07 + B-04] 12` (real browser). Before: backend `running`, button "cancelling…" (fails). After: backend red "cancelled", button released, list agrees.
- **Remaining risk:** if the walk is genuinely running in ANOTHER server slot (blue/green overlap) Cancel now ends its row while it keeps going; closing that needs the owner fence (R8, off by default). One intermittent failure of this test was seen in 1 of 5 full-file runs and could not be reproduced in 7 further runs (cause not established).

### F-06: the dashboard never updated after a refresh (FIXED)
- **Root cause:** only the tab that pressed Run polled (`runTrail`). A refreshed page rendered "running" once and never read the dashboard again.
- **Fix:** `public/dashboard.html`: after every render, if the list has a running walk, re-read and re-render every 3 s until none is running; skipped while this page is driving a run itself (`_pageRuns`), failed reads retry.
- **Test:** `[REGRESSION F-06] 14` (real browser). Before: pill stays "running" 15 s after the backend went green. After: converges to green by itself and the Live button disappears.
- **Remaining risk:** the Run button still looks idle (enabled) on a refreshed page while a walk runs (cosmetic, separate); polling continues only while the tab is open.

### B-04 (remaining) and N-2: NOT changed
- B-04: cancel still stores `red` with `summary.error="cancelled"` (there is no `cancelled` status) and still only takes effect at the next step boundary. Adding a status is a contract change (Phase 5b); needs your decision.
- N-2: waiting for approval of the timeout semantics (see the proposal in the chat).

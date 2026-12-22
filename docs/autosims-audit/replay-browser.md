# AutoSims audit: Replay Mode, test execution, browser infrastructure

Scope: prototype/lib trails-runner, trails-replay, trails-replay-precheck, trails-click, trails-browser, trails-browser-page, steel-provider, walk-node-bridge (+ walk-worker, walk-worker-protocol, walk-worker-shims), trails-walk-evidence, trails-har, trails-a11y, trails-recording, trails-live-watch, trails-viewport, trails-auth-wait, trails-creds, trails-share, pdf-render-node.mjs, trails-report, trails-reaper, trails-trigger (caller), test-fixtures/serve-pending-actions.mjs, docs.
Method: code read + a few throw-away probes in the scratchpad (nothing in the repo modified, no server/Steel/Docker touched, no project 789, no secrets printed). Branch Balaji_autosim-demo-stability with uncommitted edits (the tree I read is the working tree).
Labels: CODE-REVIEWED / UNIT-TESTED / RUNTIME-VERIFIED (I ran it) / UNVERIFIED.

## 0. What I ran (evidence base)
| Run | Result |
|---|---|
| `bun test` one file at a time: trails-replay-precheck 10/0, trails-auth-wait 10/0, steel-provider 36/0, walk-node-bridge 12/0, trails-walk-evidence 29/0, trails-mutation-classification 5/0, trails-runner-step-retry 7/0, trails-walk-browser-retry 5/0, trails-pause-secret 7/0, trails-creds 11/0, pdf-render-node 3/0 (2.1 s), trails-runner-mutation-safety.e2e 4/0 (15.6 s wall, Node worker + local Chromium, fixture) | pass |
| `trails-runner-replay.e2e.test.ts` (in-process `walkTrail`, local Chromium) | **2 pass / 4 fail**, each failing test took 45.0-45.07 s (= the 45 000 ms default `AUTOSIM_BROWSER_ACQUIRE_TIMEOUT_MS`), walk verdict `red` instead of green/amber. Whole file 181 s. |
| Probe: `probeAuthStateInPage` in real Chromium over 6 HTML snippets (Node + Playwright, scratchpad/audit/probe-run.mjs) | see RB-02 |
| Probe: pure calls of `replayMutationVerbOf`, `isAuthSubmitLabel`, `planReplayPrechecks` | see RB-05 |
| Probe: Playwright `locator.fill()` timeout on a disabled password input with a dummy value | error text contains `fill("<the value>")` verbatim, see RB-01 |
Not run (not allowed or needs live services): any walk against Steel :3000, :4317 server, DB-backed server routes, ffmpeg recording, Steel session timeout behaviour, Node-worker walk on Steel.

## 1. Feature status table
| Feature | Status | Notes |
|---|---|---|
| Saved-journey execution (cached selector, Tier-1 heal ladder, Tier-2 vision) | WORKING | unit + fixture e2e green; cross-page heal guard, role consistency, ambiguity fail-loud present |
| Replay on bun+Windows via Node worker | WORKING (fixture/local Chromium) / UNVERIFIED on Steel | mutation-safety e2e 4/4 via worker; Steel path not exercised by me |
| In-process replay on bun+Windows | NOT WORKING | Playwright launch hangs under Bun; fails after 45 s with BrowserAcquireTimeoutError (RB-18) |
| Browser provider policy (Steel required, local opt-in, fail-closed) | WORKING | steel-provider 36/0; doc `docs/steel-remote-browser.md` matches code |
| Steel connect (puppeteer bridge to Playwright) | UNVERIFIED | not exercised (must not touch :3000) |
| Browser crash / CDP drop: classify infra, retry once on fresh browser | WORKING (unit + e2e recovery per docs) | R4 prior-attempt history; precheck prevents repeat of applied mutations |
| Steel session loss mid-walk for walks longer than ~6 min | PARTIALLY WORKING | RB-11 |
| R3 precheck (skip/stop/proceed per chain) | PARTIALLY WORKING | needs outcome assertions; excludes Confirm/Submit chains (RB-05); heal gap (RB-03) |
| Mutation no-retry rule | PARTIALLY WORKING | click only, verb list only, disabled on pages with email/password inputs (RB-02, RB-06) |
| F3 gate (block business click after earlier red) | PARTIALLY WORKING | same gaps; also keyPress/select not gated |
| blocked_uncertain semantics | WORKING (one label, three meanings: precheck stop, infra-drop in mutation, F3 gate) | label reuse is a known open item; see RB-06 |
| Auth transition wait after sign-in submit | WORKING | 10/0; probe heuristic has false classes (RB-02) |
| Replay of trails with no login steps | NOT WORKING | RB-04 |
| Credential placeholders `{{cred:...}}`, OTP gating, production refusal | WORKING | creds 11/0; but RB-01 leak |
| pauseForSecret | NOT WORKING / dead | RB-19 |
| Screenshot per step (stepShots) | WORKING (opt-in; realWalk sets true) | capped 5 s, queue off deadline path |
| Console / pageerror / failed-request / 4xx-5xx evidence | WORKING | caps keep first N only (RB-20); URLs unredacted |
| HAR record/replay | PARTIALLY WORKING | default off; no secret redaction; baseline can come from a skip-only walk (RB-17, RB-27) |
| Playwright trace | PARTIALLY WORKING | stored, never retrievable (no server route) |
| rrweb session replay | WORKING | inputs masked; resolved creds scrubbed from segments |
| Recording (webm/gif/png) | UNVERIFIED / NOT WORKING in Node worker | needs S3 + ffmpeg; `Bun.spawn` shim throws in worker (RB-14) |
| Live watch | WORKING in-process / NOT WORKING in Node worker; leaky and unauthenticated on share route | RB-08, RB-14 |
| a11y axe audit | WORKING (opt-in, bounded) | not passed through Node worker (RB-14) |
| Network mocks | WORKING in-process; DROPPED in Node worker | RB-14 |
| PDF report | WORKING (Node subprocess on bun+Windows, test 3/0) | RB-09, RB-16 |
| Share tokens / passcode | PARTIALLY WORKING | RB-08, RB-23 |
| iframes, popups/new tabs, file downloads, dialog evidence in replay | NOT IMPLEMENTED | runner only drives the first `page` via `page.locator`; no frame/popup/dialog handling (grep) |
| Reaper | WORKING for DB rows | does not touch browsers (confirmed) |

## 2. Findings

### P1

**RB-01 (P1) Resolved credential/OTP written into run_steps evidence by the Playwright error text**
- Expected: a resolved `{{cred:...}}` value never leaves the fill call (trails-creds header: "Callers must never persist, log, or send the resolved value").
- Actual: when `locator.fill(val)` fails (disabled, not editable, timeout), Playwright's error message includes the value: `- fill("Sup3rSecret-DUMMY")`. The runner stores it: trails-runner.ts:1799 `error: String(lastActionError.message)` in the run_step evidence (`runOneStep`, action-failed branch). `_resolvedCreds` is only used to scrub rrweb segments (`saveReplay`, trails-replay.ts:46); `addRunStep` has no scrub (grep: no redact/scrub in trails.ts). Evidence is shown in the UI, PDF report and share pages.
- Root cause: error text is persisted unredacted; the scrub set exists but is not applied to evidence.
- Evidence: probe output (RUNTIME-VERIFIED message format); trails-runner.ts:1692-1696, 1799; trails-replay.ts:46-60.
- Impact: password, or the test OTP, of a test account lands in the DB and in anything that renders step evidence (including public share links unless masking is on).
- Fix: run `scrubLiterals(error, opts._resolvedCreds)` (already in trails-author-guards) in `addStepRun` for every string field, and strip Playwright "Call log" from stored errors.
- Label: format RUNTIME-VERIFIED; the persisted path CODE-REVIEWED (not exercised end to end).

**RB-02 (P1) F1/F3 mutation guards (no-retry rule AND F3 gate) switch off on any page that shows an email/username/password input**
- Expected: a business-changing click (Save, Update, Create...) is never auto-retried and is blocked after an earlier red step, on any signed-in page.
- Actual: both guards require `detectAuthState(page) === "app"` (trails-runner.ts:1143 F3 gate, 1680 retry rule). `probeAuthStateInPage` (trails-auth-wait.ts:14) returns "email" for any visible input of type email or whose id/name/placeholder matches `e-?mail|user(name)?|identity|login`, and "password" for any password input. Probe in real Chromium: customer-edit form with an email field -> `email`; user-admin form with a Username field -> `email`; change-password form -> `password`; a search box with placeholder "Search by login id" -> `email`; only a page with no inputs gives `app`. A blank/mid-navigation document also gives `app`.
- Root cause: the "is this a sign-in page" test is a field-name heuristic used as the sole switch for the safety rule.
- Impact: Save on a customer/profile/user form (exactly the pages with email fields) can be retried up to `stepRetries`=2 after a transient click failure (duplicate save), and is not stopped by F3. Conversely mid-navigation blank pages count as "app".
- Fix: invert the default: exempt only clicks whose own label is an auth label (`isAuthSubmitLabel`) AND the page probe is in an auth state; otherwise treat verb clicks as mutations.
- Label: probe RUNTIME-VERIFIED; duplicate-save consequence CODE-REVIEWED (not reproduced end to end).

**RB-03 (P1) Tier-1 / Tier-2 heal can click a different business record's control**
- Expected: a business-changing click is never healed onto "something similar" (stated intent of R3: "must not be healed onto a different element").
- Actual: `resolveTarget` (trails-runner.ts:531) accepts a unique `getByRole(role,{name,exact})` / text / testid / domPath match when the cached selector has count 0. It never consults `replayMutationVerbOf`. Example: record A-1's "Complete" button (cached selector `#c-A-1`) disappears after A-1 is completed; if exactly one other "Complete" button remains, role+name resolves uniquely and the walk clicks it (AMBER). `runVisionTier2` also performs the click for a "heal" decision (trails-runner.ts:2035). The only protection is `decideReplayPrecheck`, which exists only for chains that have a content assertion (`planReplayPrechecks` filters `outcomeStepIds.length > 0`), and only for chain-first controls.
- Impact: wrong-record mutation reported as amber heal.
- Fix: for steps where `replayMutationVerbOf(fp)` is set (and not auth), disallow Tier-1 candidates other than the cached selector and all vision acts; return `blocked_uncertain`.
- Label: CODE-REVIEWED (not reproduced end to end).

**RB-04 (P1, known) Trail without login steps replays signed-out and cascades**
- Expected: replay starts in the authenticated state the trail assumes, or fails fast with an auth-specific reason.
- Actual: `walkTrail` always opens a fresh page (`browser.newPage()` / new context; no storageState, no cookie injection, grep "storageState|sessionContext|signedIn|loginStep" in runner/trigger/crystallize: no hits) and walks. There is no check "first page is a sign-in page but the trail has no auth steps". Each step then fails `ElementGone` (2.5 s attach wait each, trails-runner.ts:307, then Tier-1 ladder), records a "Can't find ..." regression finding (when the trail is active), and if a vision resolver is configured (realWalk sets it when configured) each non-assert step makes a paid model call (1 per step). The walk does not stop: no circuit breaker (RB-21). This matches the reported 17/18 failure.
- Impact: misleading regression findings and alerts, wasted vision spend and walk-slot time, wrong failureKind (regression instead of an auth/setup class).
- Fix: preflight at the first step: `detectAuthState`; if sign-in page and trail has no auth step, finish RED with `failureKind` "setup/auth_required" before step 1. Also stop after N consecutive ElementGone.
- Label: CODE-REVIEWED; the 17/18 outcome is from the task brief (UNVERIFIED by me).

### P2

**RB-05 (P2) R3 precheck never plans chains for clicks labelled Confirm / Submit / Continue / Next**
- `isMutation` in trails-replay-precheck.ts:46 excludes `isAuthSubmitLabel(label)` whose regex (trails-auth-wait.ts:38) matches `submit|confirm|continue|next|verify|send code...` by prefix. Probe: "Confirm order" has verb `confirm` (a COMMIT verb) but `authSubmitLabel:true`, so a chain `Confirm order` + record assertion yields no precheck; with 3 chains (Confirm order, Submit, Save) `planReplayPrechecks` returned only `["e"]` (the Save chain). Inconsistent with REPLAY_NO_RETRY_RE which includes confirm/submit.
- Label: RUNTIME-VERIFIED (function calls). Fix: exempt only when the page is actually in an auth state (as the runner does) rather than by label alone.

**RB-06 (P2) Mutation rules cover only click + a fixed verb list**
- `keyPress` (Enter submits forms), `select` (onchange handlers), `type` into auto-submit fields run with full retries (`maxRetries` zeroed only for `assert` or `mutationVerb`, trails-runner.ts:1682) and are not F3-gated (gate only `step.action === "click"`, line 1141). Clicks whose label lacks a listed verb (Done, OK, Yes, Apply, Mark paid, Process, Post, Assign, Activate, icon-only buttons) are treated as safe and retried; this is the "F1 gap 1/2" family in `autosims-mutation-safety-final-review.md`, confirmed still open in code. `Add` is in the broad list so "Add to cart" is blocked after any red (over-broad, consistent with "F3 gate breadth" open item). The label `blocked_uncertain` is reused by three different causes (precheck stop, infra-drop mid-mutation, F3 gate) so consumers cannot distinguish "uncertain" from "refused because earlier step failed" (recorded as diagnosis only; `evidence.reason` differs: `precondition_failed`).
- Label: CODE-REVIEWED, UNIT-TESTED (classification test pins the gaps).

**RB-07 (P2) `clickWithTransitionFallback` can report a failed click as success, and forces clicks through overlays**
- trails-click.ts:223-249: when a click errors and there is no known transition intent (or only an inline `onclick`), the error is swallowed unless `readPageState` (location + full `body.innerHTML`) is unchanged. Any unrelated DOM change (timer, polling table, spinner, toast) between the two reads makes a never-executed click look successful. For a Complete/Save click this yields a green step with no mutation.
- trails-click.ts:216-221: on "intercepts pointer events" the code calls `el.click()` in page JS, bypassing a modal/overlay or confirmation layer a user could not click through, including on business-changing controls.
- Performance: two full `innerHTML` serialisations per non-intent click (not measured).
- Label: CODE-REVIEWED. Fix: do not auto-force for mutation-verb clicks; compare only a target-relevant signal (element detached / URL change), not full body HTML.

**RB-08 (P2) `/shared/walk-live/:token` ignores passcode and PII masking; live-watch state is never freed**
- server.ts:9447-9456 resolves the token and returns the SSE stream without `checkSharePasscode` (the sibling routes data :9402, replay :9524, report :9547 do check) and without `isMaskingEnabled`. Frames are raw CDP screencast (unmasked inputs, OTP, customer data). `trails-live-watch.ts` keeps `states` Map entries forever (`stateFor` creates, nothing deletes) and each holds `last` (a JPEG data URL), so after the run ended the last frame is still served to anyone with the token, and memory grows by roughly one frame per run for the process lifetime (frame size not measured).
- Label: CODE-REVIEWED. Fix: apply passcode + masking checks; delete the state ~60 s after `endLiveWatchRun`.

**RB-09 (P2) Walk report/PDF can omit findings of the run**
- trails-report.ts:64 `listFindings(projectId)` (default limit 500, ordered by recurrence x kind weight then updated_at, trails.ts:663-685) and then filters by `runId` in JS. In a project with >500 higher-ranked findings, this run's findings are cut. Fix: `listFindings(projectId, { runId, limit })`. Label: CODE-REVIEWED.

**RB-10 (P2) Assertions are single-shot after "visible"**
- `maxRetries` is 0 for assertions (line 1682). `textEquals`/`textContains` wait only for visibility then read text once; `elementCount` waits for the first element then counts once (line 1747-1749, with `.catch` swallowing the wait); `urlMatches` polls a fixed 5 s. Async content that is visible before it is complete (spinner -> value, list filling) gives false RED. Fix: poll the predicate until `actionTimeout` (Playwright `expect.poll`-style), keep the no-heal rule. Label: CODE-REVIEWED.

**RB-11 (P2) Browser/session lifetime is not aligned with the scaled walk deadline**
- Walk deadline = `min(AUTOSIM_WALK_MAX_MS or 600 s, 60 s + 12 s x steps)` (trails-runner.ts:737-745), i.e. above 360 s from 26 steps. Steel session timeout = `AUTOSIM_MAX_MS(default 300 s)+60 s` (trails-browser-page.ts:1315, the author drive deadline) and the local-browser watchdog default is 360 s (`localBrowserWatchdogMs`, line 1374; it SIGKILLs the browser). A healthy long walk is killed as "connection lost", then retried once from step 1 (RB retry path), doubling the time and replaying precheck decisions. Inactivity timeout not set. Label: CODE-REVIEWED (threshold computed from code; actual env values on this machine not read).

**RB-12 (P2) Teardown can pin the walk slot and hold the browser**
- In `walkTrail` `finally` (trails-runner.ts:1298-1317): `await stopLiveScreencast()` has no timeout (CDP send on a half-open Steel socket may hang); `captureAndPersistRecording` (ffmpeg webm VP9 encode of up to 600 frames, no process timeout, `defaultFfmpeg` waits on `proc.exited`) runs BEFORE `bh.close()` so the Steel/Chromium session stays open (billed) and the walk slot stays held during encode; `shotUploads.drain()` waits for S3 uploads with no cap. Only the Node-worker hard stop (deadline+180 s) bounds this. Fix: close the browser first, wrap each step in `safeClose`-style timeouts. Label: CODE-REVIEWED (hang not reproduced; encode duration not measured).

**RB-13 (P2) Abandoned acquires leak browsers/Steel sessions; Steel create has no timeout**
- `withAcquireTimeout` (trails-browser-page.ts:1243) just stops waiting; if the launch/connect later resolves, nobody closes it. `createSteelSession` does `fetch` without `AbortSignal`, so a hung API can create a session after the caller gave up. Session lives until its timeout. Label: CODE-REVIEWED.

**RB-14 (P2) The Node worker silently drops options and features**
- `serializeWalkOptions` (walk-node-bridge.ts:30-37) forwards only `fixtureUrl, replay, launchArgs, headless, deadlineMs, scaleDeadlineWithSteps, runId, stepShots, suppressFindings, environmentName, _deferInfraAlert, _priorAttempt, _ownerId` (+ `vision` as boolean). Dropped: `liveWatch` (in-process SSE state cannot cross a process), `networkMocks`, `a11y`, `har`, `trace`, `record`, `stepRetries`, `credResolver`, `injectedSecrets`, `secretResolver`, `confidenceGate`, `visionWeights`, `harNotFound`, `shotUploader`. The worker shim makes `Bun.spawn` throw (walk-worker-shims.ts:53), so ffmpeg recording cannot work there (error swallowed in `assembleRecording`). On bun+Windows (the local default) live watch, network mocks, a11y and HAR/trace are therefore silently off for triggered walks. `liveWatch` is also not declared on `WalkOptions` (used as `opts.liveWatch`), so type checking would not protect callers (tsc not run; no tsconfig in prototype). Label: CODE-REVIEWED.

**RB-15 (P2) Worker/browsers are not tree-killed; no shutdown cleanup**
- walk-node-bridge.ts:95 `child.kill("SIGKILL")` on the Node worker only (Chromium grandchild and Steel session not released). server.ts has no SIGTERM/SIGINT/beforeExit handler (grep: none). Confirms G1/G4 of `audit-autosims-hybrid-browser.md`. Steel `release` swallows errors (`.catch(() => {})`, line 1331; G6 confirmed). Label: CODE-REVIEWED.

**RB-16 (P2) PDF timeout does not stop the renderer**
- trails-share.ts:271-317: `Promise.race([render, deadline(30 s)])`; on timeout the slot is released but the Chromium (in-process) or the Node subprocess (`Bun.spawn(["node", ...])`) keeps running and its temp dir is removed only when it finishes; a second render can start concurrently. The `deadline` timer is never cleared. The subprocess uses the literal `node` while the walk bridge honours `NODE_BIN`. G9 of the earlier audit confirmed. Label: CODE-REVIEWED (Node renderer itself UNIT-TESTED: pdf-render-node 3/0, 2.1 s).

**RB-17 (P2) Evidence/artifact secrecy**
- HAR is recorded with `content:"embed", mode:"full"` (trails-browser-page.ts:1803): request bodies (login POST with password/OTP), cookies and Authorization headers are stored gzipped in `walk_artifacts` unredacted and later replayed from there. Playwright trace (screenshots + DOM snapshots) likewise. Both opt-in (default off). Console/failed-request URLs are stored with query strings (cap 300 chars) with no redaction (trails-walk-evidence.ts:86-101). The trace is write-only: `getTraceForRun` and `hasHarForTrail` have no non-test callers and server.ts has no route, so stored traces cannot be opened. Screenshots, recordings and live frames show email/OTP (only password inputs are dotted); recordings are default-on when S3 is configured. Label: CODE-REVIEWED.

**RB-18 (P2) Test infra: `trails-runner-replay.e2e` is 2 pass / 4 fail, caused by running in-process under Bun/Windows**
- Measured: 4 failures at 45.0 s each = the acquire timeout; verdict `red` in every failing test; only the non-browser tests pass. Other replay e2e files select `shouldUseNodeWalkWorker() ? walkTrailViaNode : walkInProcess` (mutation-safety e2e passes 4/4 in 15.6 s that way), this file calls `walkTrail` directly. The documented "2/4" is "2 pass/4 fail" and equals the Dev baseline; it is an environment/harness issue (inferred from the 45 s signature; failure message itself not printed), not evidence about replay logic. `trails-author.textfirst` 5/1 not re-run (outside my files). Fix: use the same bridge selection as the other e2e files, or skip the file on bun+win. Label: RUNTIME-VERIFIED (counts and timings), cause INFERRED.

**RB-19 (P2, UNVERIFIED) Steel/CDP errors may embed the API key**
- `connectUrl` is `websocketUrl?apiKey=<key>`. Errors are built as `...(${e.message})` (trails-browser-page.ts:1701, 1716, 1782) and persisted in `summary.error`/`reasons` and alert text. If puppeteer/Playwright echo the ws URL in their message, the key lands in the DB and Slack. No redaction exists in the path. I did not provoke a connect error (would touch Steel). Label: UNVERIFIED. Fix: scrub `apiKey=[^&\s]+` from all error text before wrapping.

### P3

**RB-20** Evidence buffers keep the FIRST N events (50 console, 30 failed requests/responses, 20 page errors) globally; once full, later steps (often the failing one) get no console/network evidence. Per-step shots are only taken with `stepShots`; `maybeCaptureShot` has a 5 s cap that is not clamped to the walk deadline, so a slow page can add 5 s per step beyond it. Dialog (alert/confirm) text is not captured in replay (authoring has KLA-786 capture; the runner has no dialog handler). CODE-REVIEWED.

**RB-21** No circuit breaker: after an `ElementGone` or other red, every remaining step still pays attach wait (2.5 s), Tier-1 ladder and possibly a vision call; the walk only stops on deadline/cancel/auth/precheck/infra. CODE-REVIEWED.

**RB-22** Heal persistence: a Tier-1 `role+name`/`text` heal whose `persistableSelector` returns null (no id, testid or aria-label) is not written to the cache (`resolved.selector` null), so the step is amber-healed on every walk forever. CODE-REVIEWED.

**RB-23** `revokeShareToken(tokenId)` and its route `DELETE /api/trails/walks/:runId/share/:tokenId` (server.ts:12387) revoke by id only: runId/project in the path are not part of the query (extend is scoped, revoke is not). Ids are unguessable (`wst_`+uuid), so low exploitability. Passcode hashed with unsalted sha256 (`checkSharePasscode`). CODE-REVIEWED.

**RB-24** Version skew: `ensureWorkerBundle` builds the Node worker lazily at the first walk of a server process (walk-node-bridge.ts:39-44), so a long-running old server executes NEW runner code in the worker while its own modules are old (relevant to the ":4317 still runs pre-fix code" note: replays may already run the F1-F3 runner changes). Worker stdout accumulates unbounded (`out += d`). CODE-REVIEWED.

**RB-25** Unrecorded steps: a navigate/goto failure throws out of `runOneStep` into the walk catch (no run_step for the failing step); steps after a deadline/cancel/auth stop are not recorded as not-run. A walk can finish GREEN while every mutation step was `skipped_already_done` (the first-green HAR baseline would then be recorded from a walk that did not perform the mutations); the verdict does not distinguish this. CODE-REVIEWED.

**RB-26** `pauseForSecret` (trails-runner.ts:1501) resolves the secret then never types it into the page; step is a green no-op; authoring never produces it (grep: only types, runner, tests); the DB path stores the secret in `trail_runs.paused_secret_key` until read. Dead feature. CODE-REVIEWED.

**RB-27** Dead code / duplicates:
- `applyNetworkMocks` (trails-runner.ts:713) unused; duplicated inline at 1028-1046 (and `matchesMock` is imported twice).
- `hasHarForTrail`, `getTraceForRun` (trails-har.ts), `liveWatchSnapshot` (tests only), `planReplayPrecheck` legacy (tests only).
- `isConnectionLoss` (trails-click.ts:183) duplicates `isInfraTransportError` (comment admits the cycle; lists drift).
- `failureKindForThrownError` always returns "crash"; `PuppeteerHandle`/`PlaywrightHandle`/`launchLocalPuppeteer` serve authoring only.
- `docs/steel-remote-browser.md` says walks fall back only when Local opts in (correct); `audit-autosims-hybrid-browser.md` G8 ("falls back to local by default") and G11 ("walk writes not fenced") are OUTDATED (steel-provider.ts and R8 owner-fenced `finishWalk(..., ownerId)` supersede them); G1, G4, G6, G7, G9 are CONFIRMED by code.

## 3. Verification of the supplied documents
- `autosims-mutation-safety-final-review.md`: F1 gaps, F3 breadth, label reuse, F2 fixture-only all CONFIRMED in code; I add RB-02 (the F3/retry rules do not apply on pages with email/username/password inputs), RB-03, RB-05, RB-06 which the review does not list. Its "trails-runner-replay.e2e 2/4" is the same state I measured (2 pass/4 fail) and is a harness issue (RB-18).
- `autosims-f2-idempotency-report.md`: statement "runner cannot see a transparent resend" is consistent with code (no request-level counting); no change needed. Fixture only.
- `autosims-local-stability-acceptance-report.md`: D2 "user cancel recorded as failureKind crash" CONFIRMED (`failureKindForThrownError` is always "crash" and is used for `cancelledBySignal`, runner :1225).
- `steel-remote-browser.md`: matches code; omits session-timeout coupling (RB-11) and lack of key redaction (RB-19).
- `audit-autosims-hybrid-browser.md`: see RB-27 for what is outdated.

## 4. Performance observations (only measured)
- In-process replay under Bun/Windows: 45.0 s to failure per walk (acquire timeout), 181 s for the 6-test file.
- Node-worker walks on local Chromium + fixture: 4 e2e walks in 15.6 s total.
- Node PDF renderer test: 3 tests in 2.1 s.
- Everything else (networkidle waits up to 8 s per navigate, double innerHTML read per click, ffmpeg encode time, per-step screenshot cost) is code-derived and NOT measured.

## 5. Suggested order of fixes
1. RB-01 (scrub evidence), RB-02 (invert the auth-page exemption), RB-03 (no heal for mutation clicks), RB-04 (auth preflight + circuit breaker).
2. RB-08 (walk-live passcode/masking), RB-09 (report findings), RB-05/06/07 (mutation rule consistency), RB-10 (assertion polling).
3. Lifecycle: RB-11, 12, 13, 15, 16, then RB-14 (either pass the options through or document what is off in Node-worker mode), RB-18 (test harness).

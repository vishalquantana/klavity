# AutoSims mutation safety — F1, F2, F3 fix report

**Final verdict: PARTIALLY FIXED** — F1 and F3 are fixed and verified; F2 has a verified root cause that lies below the runner and is **not fixable there** (documented, recorded as an expected-failure test).

Nothing was committed, pushed, merged or deployed. No schema, feature flag, Steel/Docker configuration, or OTP code was changed. No PX4 record (project 789 included) was used; all mutation testing used the local stateful fixture (`test-fixtures/serve-pending-actions.mjs`) or in-memory stubs and temporary databases. Every request that reaches the fixture's COMPLETE endpoint is counted (`completeRequests = applied + noop + failed`), not only the successful ones.

Work tree: `C:\Node\klavity`, branch `Balaji_autosim-demo-stability` @ `1250628f` plus the uncommitted edits already present (including the user's `trails-author.ts` work).

## Summary
| | Defect | Root cause | Result |
|---|---|---|---|
| F1 | Duplicate COMPLETE during authoring | Stagnation guard auto-clicked `button[type=submit]` (= COMPLETE) | **FIXED** |
| F2 | Dropped response, COMPLETE sent twice, walk GREEN | Chromium re-sends the POST itself; invisible to the runner | **NOT FIXABLE in the runner** (documented limitation) |
| F3 | Failed assertions did not stop a later COMPLETE | Runner continues after a red step, with no gate on business clicks | **FIXED** |

## F1 — duplicate mutation during authoring
**Root cause.** In the authoring loop the no-op stagnation guard (`NO_OP_AUTO_ADVANCE_AFTER = 2`) counts consecutive iterations in which the page does not change. After the model's own COMPLETE click the page changed, but the model's next two actions were read-only asserts (no DOM change), so the guard read "stuck" and auto-advanced: it counted `SUBMIT_CANDIDATES` (`button[type="submit"]` matched the fixture's COMPLETE button), fingerprinted it and clicked it, then pushed that click into the saved trail (`traj`). That path never consulted the duplicate-commit counter (`commitCounts`) that guards the model's own clicks, and the click was not in the author log, which is why the author log showed 5 entries while the saved trail had 6 steps. A second path with the same flaw, `tryAutoAdvanceSubmit` (repeated-`type` login recovery), used the same candidate list.

How it was established (not assumed): the stored author log had no sixth entry; a traced run of the stub showed `count('button[type="submit"]') → fingerprint → click` immediately after the second assert; the fixture counted two requests.

**Files changed.** `prototype/lib/trails-author.ts`: new `isBusinessCommitControl()` helper (uses the existing `commitVerbOf`; an unidentifiable control is treated as possibly business-changing) and a guard in both auto-advance paths. Navigation/auth controls ("Continue", "Log in", "Send me a code") still auto-advance.

**Regression test.** `prototype/lib/trails-author-mutation-safety.test.ts` (new): stateful stub of the fixture page; scripted model: tick, COMPLETE, assert, assert, done.
- Before: `completeClicks = 2` (test failed: expected 1, received 2).
- After: `completeClicks = 1, applied = 1, noop = 0`, exactly one COMPLETE step in the saved trail (`listTrailSteps`).
- Control test: a non-commit submit ("Continue") is still auto-advanced.

| Mutation requests (authoring) | Before | After |
|---|---|---|
| COMPLETE requests for one intended action | 2 (1 applied + 1 no-op) | **1** |
| COMPLETE steps in the saved trail | 2 | **1** |

**Other tests.** `trails-author-loop-recovery.test.ts` 81/81 (auto-advance cases B, D, E, F, G included), `trails-author-guards` 16/0, `trails-author-resume` 15/0.

**Remaining limitations.** (a) The authoring regression test uses a stub page that mirrors the fixture, because authoring needs an LLM; the real-fixture count is covered in the replay e2e below. (b) Trails authored before this fix keep their duplicate step (for example the acceptance trail "Fixture: complete action A-1"); they must be re-authored. A duplicate-COMPLETE trail still replays two clicks (idempotent on the fixture).

## F2 — dropped response
**What was reproduced.** Fixture `POST /drop-next` (the next form COMPLETE is applied, then the socket is destroyed). Real runner path (Node walk worker + local Chromium): the trail has ONE COMPLETE step; the fixture received **2** requests (1 applied + 1 no-op); walk GREEN, all steps executed.

**Root cause (evidence-based).** The second request is not sent by the runner:
1. With `stepRetries: 0` the fixture still counts 2 requests, so it is not the runner's step retry.
2. `clickWithTransitionFallback` issues a single click for a plain submit button (no inline handler, so no fallback re-invocation).
3. A raw CDP probe (Node + Playwright, `Network.enable`) shows an *identical* event sequence with and without the fault (`requestWillBeSent`, two `requestWillBeSentExtraInfo`, `loadingFinished`); no `loadingFailed`, no second `requestWillBeSent`.
4. Setting `Connection: close` for the context did not change the count.
Chromium re-sends a POST on its own when the connection resets before any response header arrives on a reused keep-alive socket (its documented transparent retry). It happens below CDP, so the runner sees one request that finally succeeded, which is why the walk is GREEN.

**Why it is not fixed.** No runner-side signal exists to detect it, and the options that could prevent it were rejected as unsafe or out of scope: routing mutation requests through `route.fetch` would execute them from the Klavity host rather than the (possibly Docker/remote) browser's network, breaking Steel deployments; a transport proxy or net-log parsing is an architecture change. Preventing a duplicate effect from a transparently re-sent request needs **application-side idempotency** (this report does not claim exactly-once execution).

**What was verified to remain safe (unchanged).** CDP/browser loss during a mutation click is still `blocked_uncertain` and never retried: `trails-runner-unknown-click.e2e` 6/6 (hold-next drop, gate-next not-delivered, 500), `trails-r5-click-drop` 4/4, `trails-worker-death.e2e` 2/2. A request proven not delivered is still performed exactly once on replay.

**Test.** `prototype/lib/trails-runner-mutation-safety.e2e.test.ts` contains the F2 repro, recorded with `test.failing` ("KNOWN LIMITATION"): it asserts the desired behaviour (1 request, `blocked_uncertain`, not GREEN), currently fails as expected (observed: requests = 2, applied 1, no-op 1, verdict green), and will report a failure of the *expectation* if the behaviour is ever fixed.

| Mutation requests (replay, drop-next) | Before | After |
|---|---|---|
| COMPLETE requests | 2 | 2 (unchanged) |
| Walk verdict | GREEN | GREEN (unchanged) |

## F3 — failed verification did not stop a later mutation
**Root cause.** `walkTrail` deliberately continues after a failed (non-infrastructure) step so every failure is reported; the only gates were the R3 precheck (state-based, evaluated per chain) and a visibility check for clicks after a red step. A visible COMPLETE button after failed "Completed: 1" assertions therefore executed. All assertions are mandatory (hard checkpoints, never healed away); the runner has no optional-assertion concept, so no distinction needed to be added.

**Files changed.** `prototype/lib/trails-runner.ts`: a gate before each step executes. When the walk is already red and the step is a business-changing click (`replayMutationVerbOf`, the same classifier the no-retry rule uses) on a signed-in page (`detectAuthState === "app"`, so login submits stay exempt), the step is recorded and **not executed**: `verdict red`, `diagnosis blocked_uncertain`, evidence `reason: "precondition_failed"`, `blocked: true`, `firstFailedStepIdx`, and the human reason "an earlier required step failed (step N), so this business-changing "complete" step was not executed". The existing `blocked_uncertain` outcome label is reused so the DB summary, `/progress`, and the walk UI (red, not-performed) keep working without new types. Read-only steps continue to run.

**Regression tests** (`trails-runner-mutation-safety.e2e.test.ts`, real runner + Chromium + fixture, `fail-next`):
- Before: fixture `requests = 2` (1 refused + 1 later COMPLETE no-op); step 5 `executed`.
- After: fixture `requests = 1, failed = 1, applied = 0`; steps `0:executed 1:executed 2:executed 3:failed 4:failed 5:blocked_uncertain`; summary `blocked_uncertain: 1`; run_steps row 5 has the reason above.
- Control: a healthy walk still performs COMPLETE once (`[1,1,0]`, GREEN); a failed read-only assertion does not stop a later read-only assertion (`0:executed 1:failed 2:executed`, 0 requests).

| Mutation requests (replay, failed assertions) | Before | After |
|---|---|---|
| COMPLETE requests | 2 | **1** (the one refused) |
| Later COMPLETE step | executed | **blocked_uncertain** |

**Remaining limitations.** The gate is deliberately broader than "assertion failed": any earlier failed step blocks later business-changing clicks in that walk (conservative; independent chains no longer run after an earlier failure). R3 prechecks and already-done skips are unaffected (skips do not mutate). Blocked steps use the `blocked_uncertain` label, so a recovery that carries over uncertain steps will treat a precondition-blocked step as uncertain (conservative).

## Regression results (this tree, one file per `bun test`)
Clean: author-mutation-safety 2, author-guards 16, author-resume 15, author-loop-recovery 81, author-retry 4, author-model 14, replay-precheck 10, replay-multichain 15, auth-wait 10, click 5, r5-click-drop 4, r5-worker-recovery 12, walk-node-bridge 12, trigger 11, reaper 31, r8-lifecycle-fencing 16, r8b-ownership 29, resume-claim 35, resume-race 1, runner-step-retry 7, runner-verdict-text 22 — all 0 failures. E2E: mutation-safety 3 (F2 expected-fail + 2 F3), r8b-owner-worker 1, worker-death 2, unknown-click 6, multi-mutation 11, idempotency 3, recovery 8, auth-wait 5 — all 0 failures.

Pre-existing failures, unrelated to this change: `trails-author.textfirst` 5/1 and `trails-runner-replay.e2e` 2/4 (identical to the earlier Dev baseline); `trails-author.e2e` 14/3 (bad-selector stall, browser-close-on-model-error, step artifacts). For the last one I re-ran with the F1 guard disabled: the same 3 fail, so they are not caused by F1. (Its earlier baseline of 16/1 came from the integration worktree, which carries Dev's `trails-author.ts`, not the uncommitted one in this tree.)

## Evidence, cleanup and state
- Reproduction scripts and logs: scratchpad (`f2-probe.mjs`, the CDP probe run in Node on a throw-away fixture instance at port 4401, now deleted from the repo; regression logs under `scratchpad/regress`).
- Test fixtures ran on temporary ports (18771 and 4401) and temp SQLite files; the fixture processes were stopped by the tests.
- Changed files (uncommitted): `prototype/lib/trails-author.ts`, `prototype/lib/trails-runner.ts`; new `prototype/lib/trails-author-mutation-safety.test.ts`, `prototype/lib/trails-runner-mutation-safety.e2e.test.ts`.
- One `bun run server.ts` (PID 28836, started 09:54 today, random port, no live parent) predates this work and was left running; it looks like an orphan from an earlier test run but I could not prove I started it.
- The :4317 server (PID 23164) was not restarted and still runs the code from before these edits; a restart is needed for them to take effect.

## Recommendation
Approve F1 and F3 for review. For F2, decide between application-side idempotency (recommended), a documented limitation, or a separate transport-layer change. Do not claim exactly-once execution. Awaiting approval before any commit or deployment.

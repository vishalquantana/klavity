# AutoSims mutation safety (F1–F3) — final review

**Recommendation: READY FOR DEV REVIEW (not "ready to promote"), with three conditions listed at the end.** F1 and F3 are fixed. F2 is fixed **only in the local fixture**; it is a reference design, not protection for real PX4 or any third-party site.

Reviewed: working tree `C:\Node\klavity` (branch `Balaji_autosim-demo-stability` @ `1250628f` + uncommitted edits) and the two earlier reports. Nothing was committed, pushed, merged, deployed or PR'd. No project 789 / customer data, no schema, flag, Steel/Docker or OTP change. The `:4317` server and PID 28836 were not touched. For the baseline I created (and afterwards removed) a `node_modules` junction in the integration worktree `C:\Node\klavity-integ` (Dev @ `a4a5dcf8`); I also copied this tree's `trails-author.ts` over the worktree's copy for one run and restored it (`git status` clean for that file).

## Changes made during this review
1. `lib/trails-runner-mutation-safety.e2e.test.ts`: the old `test.failing` "F2 KNOWN LIMITATION" test (asserted "1 request") is **removed**. It asserted something the runner can never guarantee. Replaced by the correct invariant test: *duplicate requests are acceptable (≤2), duplicate business executions are not (exactly 1)*, plus a no-protection control (2 requests → 2 executions).
2. New `lib/trails-mutation-classification.test.ts` (5 tests): pins which controls the F1 auto-advance and the F3 gate treat as business-changing, including two documented gaps.
No product code was changed in this review.

## F1 — authoring must not invent business mutations: **FIXED (with two documented gaps)**
- Both auto-advance paths are guarded: `tryAutoAdvanceSubmit` (`trails-author.ts:722`) and the inline no-op stagnation loop (`:986`), via `isBusinessCommitControl` → `commitVerbOf`. Verified by code read and by the guard-disabled run below.
- Complete, Save, Confirm, Delete (also Remove, Approve, Reject, Finalize, Archive) are skipped (classification test). Continue/Next/Log in/Sign in/Send me a code/Verify still auto-advance.
- Unreadable control: if the fingerprint cannot be read the control is treated as business-changing and skipped. 
- **Gap 1:** a control with no label *and* no verb in its id/selector (e.g. bare `button[type=submit]`) is classified as non-business and may be auto-clicked. Only a failed fingerprint is conservative, not an empty label.
- **Gap 2:** Pay, Publish, Create, Place order, Transfer are in the replay no-retry list but not in the author auto-advance list (deliberately narrow so Send/Submit login recovery works). They can still be auto-clicked during authoring.
- End-to-end authoring proof exists for COMPLETE only (stub page); other verbs are covered by the classifier test, not by an authoring run.
- Legacy trails authored before the fix keep their duplicate step and need re-authoring.

## F2 — duplicate POST delivery: **FIXED IN THE LOCAL FIXTURE ONLY**
- Real Chromium resend confirmed: with `drop-next`, the fixture receives **2 requests** for one click. Idempotency OFF: 2 executions, A-1 completions 2. Idempotency ON: 2 requests, **1 execution**, completions 1, A-2/A-3 untouched (state read from `/state.json`, not from the walk verdict).
- Verified (11 HTTP tests): sequential duplicate, 5 concurrent duplicates (1 execution, 4 joined), lost response + resend, retry after fail-next (key released, retry executes, then deduped), crash after apply (409 uncertain, never success, never re-executed), different operations on one record (execute), different records, key reused with another payload (422), restart replay.
- **Same key on retry:** the browser's transparent resend repeats the body, so the key is identical (tests 4 and the Chromium e2e). A *new* page render gets a *new* key (test 9), so any re-click by the runner after a re-render is a new logical operation and is **not** deduplicated. Protection for that case remains the R3 precheck and no-retry rules, not the key.
- **Atomicity — partly verified, one real weakness.** In process, "apply, then mark key applied with its result" has no I/O between them, so a concurrent duplicate sees either `started` (waits) or `applied`. The key is written `started` *before* the mutation, so a crash in the gap yields `uncertain` (safe direction). Weaknesses: (a) the key store file and the fixture's records are **separate stores**; after a restart the fixture's records reset while the key file survives, so test 10 replays "completed: 1" for a record that is again Pending. A real application must keep key, result and mutation in **one transaction**. (b) The key file is written with plain `writeFileSync` (no temp+rename), so a crash mid-write can corrupt it (load failures are swallowed → keys lost). Both are fixture limitations, flagged, not fixed.
- **Scope:** this proves the mechanism, not a product fix. Real PX4 and arbitrary third-party sites have no such keys; the runner still cannot see or prevent a transparent resend. Exactly-once is not claimed.

## F3 — stop later business mutations after a failure: **FIXED (conservative, broad)**
- After any red step, a later business-changing click (`replayMutationVerbOf`, broad list incl. Submit/Send/Update/Create) on a signed-in page is recorded `blocked_uncertain` (reason `precondition_failed`, with first failed step) and not executed. Fixture count 2 → 1.
- Read-only steps continue (control test: failed assertion then another assertion runs). Checkbox/radio selections and read-only buttons are never blocked (classification test).
- Authentication: the gate runs only when `detectAuthState === "app"`, so login/verify submits are exempt as documented.
- Recovery flows: R3 prechecks, already-done skips and resume paths pass their suites. **Risk:** the gate is wider than "assertion failed" — any earlier red step (also an unrelated chain) blocks later business clicks in that walk, and the blocked step reuses the `blocked_uncertain` label, so a recovery that carries over uncertain steps will treat it as uncertain. Conservative by design, but a product decision for Dev review.

## Commands and results (`cd prototype`, one `bun test ./lib/<file>.test.ts` per file)
Combined F1–F3: `trails-author-mutation-safety` 2/0, `fixture-idempotency` 11/0, `trails-mutation-classification` 5/0, `trails-runner-mutation-safety.e2e` 4/0 (F2 invariant, F2 control, F3 ×2).
R1–R8B and fixture e2e, all 0 failures: author-guards 16, author-resume 15, author-retry 4, author-model 14, replay-precheck 10, click 5, r5-click-drop 4, r5-worker-recovery 12, walk-node-bridge 12, trigger 11, reaper 31, r8-lifecycle-fencing 16, r8b-ownership 29, resume-claim 35, resume-race 1, runner-step-retry 7, runner-verdict-text 22, unknown-click.e2e 6, multi-mutation.e2e 11, idempotency.e2e 3, recovery.e2e 8, worker-death.e2e 2, r8b-owner-worker.e2e 1, runner-auth-wait.e2e 5. (`trails-replay-multichain` / `trails-auth-wait` exist under those names and were not re-run in this pass; they were 15/0 and 10/0 in the earlier report.)
Raw log: scratchpad `final/combined.txt`.

## Baseline comparison (pristine Dev worktree @ `a4a5dcf8`)
| Suite | This tree | Dev baseline | Verdict |
|---|---|---|---|
| `trails-author-loop-recovery` (default 5 s timeout) | 73–77 pass, 4–8 fail | 60 pass, 8 fail | **load-induced timeouts, not a regression**: the same suite fails the same way on Dev. With `--timeout 60000`: this tree 81/0, Dev 68/0 |
| `trails-author.textfirst` | 5/1 | 5/1 | identical, existing |
| `trails-runner-replay.e2e` | 2/4 | 2/4 | identical, existing |
| `trails-author.e2e` (60 s timeout) | 14/**3** | 16/1 | 1 shared failure (bad-selector stall) is existing. **2 extra failures are unexplained** (see below) |

Note: the machine was under memory pressure (≈2.6 GB free) during this run, which is what produced the loop-recovery timeouts.

**Unresolved:** `trails-author.e2e` "closes an acquired browser on model error and before verification" (`stalled` instead of `crystallized`) and "persists step artifacts" fail in this tree and pass on Dev. I checked: with the F1 guard disabled they still fail, and running this tree's `trails-author.ts` inside the Dev worktree gives 16/1 (only the shared failure). So they are **not caused by F1/F3 nor by the contents of `trails-author.ts`**; they come from other uncommitted changes in this tree or its different base (`1250628f` vs Dev's merge). I did not find which. This needs a bisect before promotion.

## Remaining risks and limitations
1. F2 protection exists only in the fixture; real PX4 needs server-side keys, result and mutation stored in one transaction, a unique constraint on the key, a TTL, and a policy for `uncertain` keys.
2. Runner still cannot see a transparent resend; request counts at the application will still be 2.
3. F1 gaps (unlabelled submit; Pay/Publish/Create not covered during authoring).
4. F3 breadth and reuse of the `blocked_uncertain` label.
5. Fixture key store is non-atomic with the records and with the file write.
6. Legacy trails with a duplicate COMPLETE step need re-authoring; `:4317` still runs pre-fix code.
7. Two unexplained `trails-author.e2e` failures vs Dev (above).

## Conditions before promoting beyond Dev review
1. Bisect and explain the two extra `trails-author.e2e` failures (or show they exist on the same base without these changes).
2. Decide F1 gap 1/2 (treat unlabelled submits as unknown; consider Pay/Publish/Create) and the breadth of the F3 gate.
3. Treat F2 as a PX4 application work item; do not describe it as solved for the runner or for third-party sites.

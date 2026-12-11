# AutoSims - Thursday stable demo: investigation report

Status: INVESTIGATION ONLY. No code changed, nothing committed, pushed or merged. Awaiting review and approval.
Prepared: 2026-11-23. Scope: the three open issues (A, B, C) plus the repeated-action / replay problems from the PX4 run.

## 1. Baseline

| Item | Value |
|---|---|
| Branch | `Balaji_autosim-R2-resume-claim-lifecycle` @ `f7c5620c` (local merge of `origin/Dev`) |
| `origin/Dev` | `c681dda3` (PR #229, R2). R1 = PR #228 (`659bdbfd`). Both are in Dev. |
| Relation | HEAD is ahead 1 / behind 1 vs `origin/Dev`; the two trees are identical (a merge commit only). |
| Working tree | Tracked changes: only `prototype/local.db`, `-shm`, `-wal` (pre-existing runtime DB files). 81 untracked files (logs, plan docs). Nothing staged. |
| Recommendation | Cut the demo branch from `origin/Dev` (`Balaji_<ticket>`), not from this local merge commit. |

R1/R2 are intact: the engine claim SQL and `resumeEligibilityError` accept `stalled` and `needs_auth`; fencing, restore-on-failure, checkpoint transfer and auto-resume cap (3) are in place.

## 2. Findings A, B, C

### A. KLA-179 - `parseAuthorAction` drops `isAuthGate`
- Cause: `prototype/lib/trails-author-model.ts:206-229` builds the action without reading `obj.isAuthGate` (field declared at :95, requested by the prompt at :109 and :135).
- Effect: the gate at `prototype/lib/trails-author.ts:1037` (`a.isAuthGate && projectAuthStatus !== "verified"`) never fires for a real model reply. `needs_auth` has exactly one producer (:1039), so it is effectively unreachable today.
- Hazard of a naive fix: the gate ignores whether the SESSION has credentials (`credFields`, :440-448). A model that flags the login page while a test account is attached would pause instead of logging in. Today's working credentialed login relies on the field being dropped.
- Second hazard: R1 leaves a session `stalled`/`needs_auth` only with a USABLE checkpoint. A gate on the first page has an empty trajectory, so it would end `failed` ("start a new run").
- Fix (when done): accept literal boolean `true` only; suppress the gate when credentials or a configured auth method exist; decide the empty-trajectory case (R1 rule change).
- Demo classification: DEFERRABLE. Fixing it changes credentialed-login behaviour that the demo depends on.

### B. Failed-child dialog Resume targets the failed child
- Cause: `prototype/public/dashboard.html:39992` and `:40157` show Resume whenever `s.checkpoint` exists, for any non-crystallized end state; handlers at `:39997` / `:40164` POST `/resume` for the polled child and silently re-enable the button on a non-OK response. `trails.html:2891` is stricter (`stalled && checkpoint`) but excludes `needs_auth`.
- Effect: a `failed` child (non-resumable by R1/R2 design) shows a Resume button that returns 409 with no message. R2 restores the PRIOR to `stalled`, so the correct target is `resumedFrom`.
- Fix: GET `/api/trails/author/:id` (`server.ts:12082`) returns the shared resumability verdict + target id (from `lib/author-checkpoint.ts`); the client uses only that, shows the server error text, and uses the shared `startResume`. No schema change.
- Demo classification: CRITICAL (visible dead button in the main create dialog).

### C. REST resume rejects `needs_auth`
- Cause: `prototype/server.ts:12027` (`prior.status !== "stalled"`), while the engine accepts both statuses (`trails-author.ts:1840`, claim SQL :1874).
- Fix: remove the route's own status/checkpoint pre-checks and rely on `resumeEligibilityError` + `claimResumeAndCreateChild`; keep `ResumeConflictError` -> 409 and `WalkBusyError` -> 409. Project-scoped lookup stays (blocks cross-project resumes).
- Demo classification: CRITICAL-SMALL. Cheap and low risk; do it together with B. It only matters once A is fixed, so it also prepares A.

### A <-> C relationship
A is why `needs_auth` is rare; C is latent because of it. Fixing A alone would list `needs_auth` rows that REST then 409s. Order: C and B first, A last (if at all before Thursday). Auth recovery must validate: project ownership (already scoped), session state (`stalled`/`needs_auth`, not claimed, <= 7 days) and checkpoint usability (shared rule) - all provided by the engine claim once C delegates to it.

## 3. Repeated-action and replay findings (PX4 run)

Observed in the run: first-checkbox click recorded 5x on `#1043479`; `#complete_button` clicked twice (with `#confirm_complete` between); a second verification pass executed against real data; replay RED; no business-outcome check.

1. Repeated checkbox clicks
   - Existing guards: select-all rejection (`trails-author.ts:1261`), same-position "already done" (:1311-1323), toggle skip (:1327-1339), and the same-action loop guard `LOOP_STALL_N = 3` (:152, :1398-1464).
   - Why 5 clicks got through (from code reading; reproduction needed to confirm):
     - The toggle guard skips a repeat once, then deliberately lets the next click through (:1329-1339, added for a stuck-Complete case). That click un-selects, the next re-selects.
     - Every click is marked a "commit" (:1375-1381), so when the loop guard trips, `armProactiveVerify()` (:1426, :578-583) defers the stall to a read-back, buying extra iterations.
   - Fix options: (a) after one skip, do not un-select; steer to "click Complete" unless Complete is observably disabled; (b) do not mark a checkbox/radio click as a commit.
2. Complete clicked twice
   - After Complete -> Save, the model re-read the objective and clicked Complete again. The "already done" guard covers only checkbox position shape, not a committing button.
   - Fix: extend the once-per-run guard to commit buttons (same shape, page reloaded, no new selection since).
3. Replay executes the workflow a second time
   - By design: after `done`, `authorTrail` crystallizes a draft and runs a Verification Walk (`trails-author.ts:1547-1590`, `suppressFindings: true`). "Draft" suppresses findings, not data changes. Re-verify in the review dialog replays live again. There is no skip option.
   - Making replay safe for mutating flows in general (data reset/sandbox) is ARCHITECTURAL and out of scope; stop-and-report item.
   - Demo mitigation: use a disposable record or a non-mutating flow; do not click Re-verify on a mutating draft.
4. Replay RED at login
   - Verification replay failed at the security-code step (step 5, "textbox expected"); a later Re-verify failed there again. Root cause UNCONFIRMED (possibly the code screen is conditional, or the literal code/step is not reproducible).
   - Note: recorded steps keep literal typed values (the review dialog showed the email literally). A security code typed into the objective is likely stored literally too; I have not inspected the stored step. Keep the code out of the objective.
   - Demo config: run Klavity with `KLAV_TEST_OTP=1` and `KLAV_TEST_OTP_CODE=<PX4 code>` so the model uses `{{cred:<account>:otp}}` (code never in the objective or LLM payload). Local-only; it also enables fixed-code login on that Klavity instance.
5. Browser not closing
   - Not a defect: the engine closes the browser itself (`await closeHandle()`, `trails-author.ts:1543`) before crystallize. "Close the browser" is not an operation the model can perform; it is ignored. Deferrable (optional objective-text hygiene).
6. Final outcome not independently verified
   - `objectiveVerified` is an LLM verdict on the page it saw. Nothing checks PX4 data. Mitigation for the demo: end the objective with an explicit assertion step (Completed Actions list contains the action) and verify in PX4 by a human after the run.

## 4. Recommended order and classification

| # | Item | Class | Size | Risk |
|---|---|---|---|---|
| 1 | C: REST resume delegates to engine (accept `needs_auth`) | Critical-small | S | Low |
| 2 | B: server resumability verdict + target; client uses it; show errors | Critical | M | Low-Med (3 UI copies) |
| 3 | Repeated-action guards (checkbox un-select, commit-button once) | Critical (data safety) | M | Med (guard heuristics) |
| 4 | Demo config + assertion step + disposable data runbook | Critical (no code) | S | Low |
| 5 | A: `isAuthGate` parse + credential suppression | Deferrable | S-M | Med (changes credentialed login) |
| 6 | Mutation-safe replay / skip-verification option | Deferrable (architectural) | L | High |
| 7 | Replay RED at security code root cause | Deferrable (investigate) | ? | - |
| 8 | Resume drops viewport/attachments/testCaseId (`server.ts:12030`) | Deferrable | S | Low |

## 5. Regression tests required
- C: `needs_auth` resumes; `failed`/`running`/claimed/too-old/no-checkpoint -> 409; two concurrent resumes = one winner (extend `trails-resume-claim.test.ts`, route test).
- B: failed child shows no Resume or targets the restored prior; `needs_auth` child offers the right action; 409 shows its message (`trails-draft-review-ui.test.ts` style).
- Guards: a checked checkbox repeated never ends un-selected; a repeated Complete after Save is rejected; checkbox click does not arm proactive verify; existing PX4 toggle tests still pass.
- Full suite vs the current baseline (R1/R2 numbers) with no new failures.
- A (when scheduled): parse true/false/absent/string; gate pauses without credentials and not with a test account; first-page gate checkpoint decision.

## 6. Demo acceptance criteria
1. Branch cut from `origin/Dev`; full suite no worse than baseline; R1/R2 tests unchanged and green.
2. A failed or stalled create run never shows a Resume button that returns 409; any resume error is shown.
3. `needs_auth`/`stalled` manual REST resume works; concurrent resume yields one child.
4. In a recorded PX4-style run: first checkbox clicked once (ends checked), Complete once, Save once; no extra completed action.
5. The demo objective ends with an explicit assertion; the result is confirmed in PX4 by a person, not just the AutoSim verdict.
6. Demo runs use a disposable record; no Re-verify on a mutating draft; test-OTP config documented and set; no security code in the objective.
7. Server logs and the AutoSim status page show no stale `running` sessions after the demo (orphan check).

## 7. Risks and deferred work
- Guard changes (item 3) are heuristic; verify against the PX4 flow on a test project before Thursday.
- A is deferred: until it ships, an unauthenticated run ends stalled/failed, not `needs_auth`.
- Replay-on-real-data remains a property of AutoSims; the demo must work around it (item 6).
- Beyond agreed scope (stop-and-report): mutation-safe replay and any R1 checkpoint-rule change.

## 8. Decisions needed from the reviewer
1. Confirm A is deferred past Thursday (recommended).
2. Confirm item 3 approach: do not un-select on repeat; checkbox click not a commit.
3. Confirm the demo uses disposable data and `KLAV_TEST_OTP` config instead of a code in the objective.

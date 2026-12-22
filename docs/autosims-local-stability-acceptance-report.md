# AutoSims R1–R8B — Local stability acceptance report

**Verdict: LOCAL ACCEPTANCE FAILED** (three mutation-safety defects reproduced in real runs; the test suites themselves are green). Date 2026-11-27. No commit, push, merge, deploy, active-schema migration for this run, or feature-flag change was made. Credentials, MFA codes, cookies and ownership tokens are not recorded here.

> This replaces my earlier "PASSED WITH LIMITATIONS" verdict: the real-UI scenarios run afterwards (§C, S2/S3/F1–F3) showed duplicate mutation requests that the safety work is meant to prevent.

## A. Environment
| Item | Value |
|---|---|
| Build under test | Original working tree `C:\Node\klavity`, branch `Balaji_autosim-demo-stability` @ `1250628f` **plus uncommitted edits** (yours + my MFA change, see §E-F4). Test-suite results come from the integration worktree `Balaji_autosim-dev-integration` @ `a4a5dcf8` (same committed R-code + Dev merge, without the uncommitted edits) |
| Klavity | http://localhost:4317 (PID 23164, started by me with `KLAV_ENV=local`, Steel env, `TURSO_DATABASE_URL=file:local.db`) |
| PX4 | http://px4mvp.local/ (XAMPP Apache + MySQL `px4db`), local only; no QA2/production access |
| Database | local libSQL file `prototype/local.db` (`otp_code_enc` and `owner_id` columns present) |
| Browser provider | Steel (`steel-api-1`, Docker, :3000) for Test A and R1/R2; local Chromium (`AUTOSIM_ALLOW_LOCAL_CHROMIUM=1`) for the fixture scenarios S0–S4b earlier in the session |
| Chrome / runtimes | Chrome 157.0.8103.79 (Claude-in-Chrome extension); Bun 1.3.14; Node v22.12.0 |
| `WALK_OWNER_FENCE` | unset / disabled everywhere; enabled only inside temp-DB tests |
| Test account | `default_user` (credentials read from Klavity's encrypted store; never printed) |
| Environment change made | To make Steel reach PX4 I added `extra_hosts: ["px4mvp.local:host-gateway"]` to `C:\Node\steel\docker-compose.yml` (backup in the scratchpad) and recreated `steel-api-1` only — with your approval |
| Designated disposable PX4 project | None existed by name. Using, as you chose, existing project 789 ("Project Name 1"); its 23 `test27112026` actions (created 27 Nov) served as the disposable set |

## B. Executive result
Scenario groups: 14 (Test A, B–I, plus real-UI S0–S4b and OTP).
- **Passed:** 9 — B (R1), C (R2), E (R4), G (R7), H (R8A), I (R8B), OTP feature, S1, S4/S4b
- **Failed:** 3 — F1, F2, F3 (mutation safety on real runs; see §E) — these fail the R5/R3 intent "applied or unknown mutations are not repeated"
- **Blocked / incomplete:** 1 — Test A: the AutoSim did not finish its last step (Completed Actions) because PX4 returned an application error; the business mutation itself was verified once
- **Not tested in real UI:** R5 "worker killed before mutation" (`/gate-next` + `/sync`), "browser disconnected during click", R1 "session without a checkpoint → failed" and stale cleanup, R2 concurrency / retry limit — **covered by test suites only**

## C. R1–R8B feature matrix
Methods: **UI** real browser + Klavity UI; **E2E** local e2e (real server/worker, temp DB); **DB** lifecycle test on temp SQLite; **UNIT**. Suite counts are from the integration worktree.

| ID | Feature | Steps / method | Expected | Actual | Evidence | Result |
|---|---|---|---|---|---|---|
| A | Normal PX4 workflow on Steel | UI: create AutoSim, run; DB before/after | One disposable record completed; verified in Pending/Completed | Login, MFA, company OK on Steel; "Click Projects" timed out (18 s); stalled; **Resume** → child completed row 1356434 once (22 pending, 1 completed); child then stalled at the final "Completed actions" step with a PX4 application error; replay never ran | `author_sessions` rows, `px4db` counts | **BLOCKED/INCOMPLETE** (mutation exactly once verified in DB; UI check of Completed Actions not done) |
| B1 | R1 stalled when checkpoint usable | UI (Steel) | Stalled + checkpoint | Session `stalled`, `has_checkpoint=1`, watchdog "no progress for 93s", UI shows "Resume from checkpoint" | session row | **PASS (UI)** |
| B2–B5 | R1 failed without checkpoint, live-heartbeat protection, stale cleanup, persistence | DB/UNIT (`trails-author-resume`, `author-guards` 31/0; `author-loop-recovery` @30 s 68/0) | as designed | pass | test logs | **PASS (DB/UNIT)** |
| C1–C3 | R2 resume claim, parent→resuming + child recorded | UI | child created, parent `resuming`, child `resumed_from` set | Parent `resuming` / `resumed_by`=child; child `running`, `resumed_from`=parent; child checkpoint appeared | session rows | **PASS (UI)** |
| C4–C9 | R2 concurrency, retryable-failure restore, cancel, attempt limit, checkpoint transfer | DB (`resume-claim`, `resume-race` 36/0) | one winner etc. | pass | test logs | **PASS (DB)** |
| D | R3 replay safety: prechecks, skip, `blocked_uncertain`, chains | E2E (`replay-precheck`/`multichain`/`auth-wait` 35/0; multi-mutation 11/0, idempotency 3/0, auth-wait 5/0); UI S1 | uncertain → blocked | pass; real: replay after authoring was `blocked_uncertain` and sent no request | walk rows, fixture counters | **PASS** (UI display of per-step outcomes only partly checked) |
| E | R4 interruption recovery | E2E (recovery 8/0, worker-death 2/0); UI S4b | no blind repeat | S4b re-run refused as `outcome_uncertain`, requests stayed 1 | fixture counters | **PASS** |
| F-a | R5 worker killed after mutation | UI S4 (exact worker PID killed) | walk finalised, no retry | RED in 13 s, "worker terminated from outside (exit 255)"; requests 1/applied 1/no-op 0 | fixture + walk row | **PASS (UI)** |
| F-b | R5 mutation rejected | UI S3 (`fail-next`) | detected, not applied | RED `checkpoint_failed`; applied 0 — but a later COMPLETE step still ran (F3) | fixture + `run_steps` | **PASS with defect F3** |
| F-c | R5 applied, response lost | UI S2 (`drop-next`) | unknown, not retried | walk GREEN; fixture 3 requests (1 applied, 2 no-ops): COMPLETE re-sent (F2) | fixture counters | **FAIL (F2)** |
| F-d | R5 not delivered / killed before mutation / browser disconnect / unknown click | E2E (`unknown-click` 6/0, `worker-death`, `multi-mutation`; `r5-click-drop`, `worker-recovery`, `walk-node-bridge`, `trigger` 39/0) | as designed | pass | test logs | **PASS (E2E only)**; real-UI `/gate-next` run **NOT TESTED** |
| G | R7 first heartbeat, boot-sweep, legacy NULL, stale reaped, worker-death | DB (`trails-reaper` 31/0); UI: heartbeat lag ≤ 0.1 s on every real walk | as designed | pass | rows | **PASS** |
| H | R8A fencing, `lateResult`, pause/resume heartbeat, one winner, retry reset | DB (`r8-lifecycle-fencing` 16/0) | as designed | pass | test log | **PASS (DB)** |
| I | R8B ownership (token, worker propagation, wrong-owner rejects, NULL owner, missing column, flag on/off) | DB (`r8b-ownership` 29/0), E2E (`r8b-owner-worker` 1/0), UI (`owner_id` present on all real walks, value never read) | as designed | pass | test logs, rows | **PASS** |
| OTP | MFA from the account (stored code) / objective adoption | tests 15+15+12, UI on PX4 | replay passes MFA | replay 16/16 steps, MFA step green | walk row | **PASS** (but see F4) |

## D. Business mutation verification
- **Test A (Steel):** record `1356434` (`test27112026`, project 789). Before: 23 pending, 0 completed. After: 22 pending, **1 completed** (completed 2026-11-27). No second completion, no replay executed. Independent verification by `px4db` (browser Completed Actions page not reachable by me: PX4 login needs credentials I do not enter).
- **Earlier runs in this session (not part of this run, not disposable):** actions `1230334`, `1356431`, `1356432`, `1356433` were completed by earlier AutoSim runs. They have not been undone.
- **Fixture scenarios:** counts are in the fixture's `/state.json`; summarised in §C.

## E. Defects (none fixed)
1. **F1 (Medium, blocks Dev review)** Authoring recorded the mutating click twice (steps 2 and 5 are both COMPLETE) and executed the second one during authoring; each replay repeats it. Repro: author "Tick A-1, click COMPLETE" on the fixture; `/state.json` shows 2 COMPLETE requests (1 applied + 1 no-op). Needs application-side idempotency or author/runner de-duplication.
2. **F2 (Medium, blocks)** After a dropped COMPLETE response the replay stayed GREEN and re-sent COMPLETE (3 requests, 1 applied). Repro: `POST /drop-next`, then Re-run. Contradicts "unknown outcomes are not blindly retried" for this fault path.
3. **F3 (Medium, blocks)** After failed checkpoint asserts (steps 3–4 RED) the runner still ran the later COMPLETE click (step 5). Repro: `POST /fail-next`, then Re-run.
4. **F4 (Medium; my change)** Authoring offers `{{cred:acct:otp}}` only when `KLAV_TEST_OTP` is set, not when the account has a stored code, so a stored code does not remove the need for the literal code in the objective.
5. **D-A (Low–Medium)** On Steel, "Click Projects" timed out after 18 s and later "Completed actions" returned a PX4 application error; likely the heavy PX4 dashboard (unverified).
6. **D1 (Medium, earlier)** Klavity auto-starts a verification replay after authoring that can re-run mutating steps (against different records). I cancelled it in the PX4 runs.
7. **D2 (Low)** A user cancel is recorded as `failureKind: crash`.
8. **D3 (Info)** Stale "Resuming…" button state in the wizard after a cancel.

Full-suite sweep (integration worktree): 133 AutoSims-related test files, 117 clean (1,258 passing tests), 16 non-zero — **identical to pure `origin/Dev`** in 15 of 16 files (the 16th is better on my branch). Pre-existing, not caused by this work.

## F. Remaining limitations
| Kind | Item |
|---|---|
| Code defect | F1, F2, F3, F4 |
| Test failure | The 16 pre-existing Dev test files; `server.trails-author.route` "two concurrent requests… exactly ONE child" fails with and without my edits |
| Environment limitation | Steel needed a host mapping to reach `px4mvp.local`; PX4 dashboard timeouts; no PX4 login for me in Chrome; no designated disposable project |
| Unverified | Real-UI `/gate-next` (killed before mutation), browser-disconnect click, R1 no-checkpoint failed state and stale cleanup, R2 concurrency/limits in the UI, per-step outcomes in the UI progress view, remote Turso, Dev |
| Known design limitation | Exactly-once business execution is not claimed; mutations need application-side idempotency |

## G. Final verdict
**LOCAL ACCEPTANCE FAILED.** Not ready for Dev deployment review until F1–F3 are triaged (with F4 fixed or accepted). The R-series test suites and lifecycle behaviours (stall/resume, worker-death finalisation, ownership, heartbeats) work as designed; the duplicate-mutation behaviours found in the real runs are the blockers.

## Cleanup / state
Servers started by me: Klavity :4317 PID 23164 (left running for you); fixture and earlier :4318 servers stopped; worker-kill targeted the exact worker PID only. Steel container recreated with the host mapping (still in place). Original tree changes: MFA feature files (`lib/db.ts`, `lib/test-accounts.ts`, `lib/trails-creds.ts`, `server.ts`, new `lib/objective-otp*.ts`, new tests) — uncommitted, backups in the scratchpad `otp-backup`. `local.db` was changed (additive `otp_code_enc`, test data) with backups taken first.

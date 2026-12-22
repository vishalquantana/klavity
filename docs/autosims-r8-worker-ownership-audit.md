# AutoSims R8 — Worker ownership and terminal-state fencing (design-first audit)

**Design only.** No source, schema, migration or test was changed; nothing was run against Dev/Production. Everything below was read from the code as it stands in the
working tree (branch `Balaji_autosim-demo-stability`, HEAD `c681dda3`, R1–R7 uncommitted), not taken from earlier audits.

## 0. Starting state (verified, not assumed)
Branch `Balaji_autosim-demo-stability`, HEAD `c681dda3`, 0 staged, 27 modified tracked files, 129 untracked entries (= 156, identical to the R7 end state), 4 stashes
(`autosim-demo-stability WIP…`, `local test db KD-395`, `Snap8`, `wip: stash before switching…`). Nothing unexpected.

## 1. Existing implementation — findings (file / function)

Every `trail_runs` writer today:

| Writer | Location | Guard today |
|---|---|---|
| create | `trails.ts` `startWalk` (INSERT, R7: `last_beat_at = started_at`) | none needed |
| create terminal (skipped/missed) | `trails.ts` ~L282 | born terminal; no owner needed |
| heartbeat | `db.ts` `touchWalkHeartbeat`: `WHERE id=? AND status='running'` | status only |
| finish | `trails.ts` `finishWalk`: `WHERE project_id=? AND id=?` | **none** |
| retry reset | `trails.ts` `resetWalkForRetry`: any status → `running`, wipes `run_steps` | **none** |
| pause / resume | `trails.ts` `pauseWalk`, `resumeWalk` (SELECT then UPDATE) | status checked in a separate statement |
| interrupt | `db.ts` `finalizeInterruptedWalk`: `WHERE id=? AND status='running' AND <beat predicate>` | status + liveness |
| sweeps | `db.ts` `sweepOrphanedWalks` (boot), `sweepStaleWalks` (60 s reaper in `trails-reaper.ts`) | via `finalizeInterruptedWalk` |
| paused secret | `trails-runner.ts` ~L1358 `UPDATE … paused_secret_key=NULL` | none |

Walk-row lifecycle: the **parent** (`trails-trigger.ts runWalkNow`) creates the row with `startWalk` and passes `runId` to the walk; the walk runs in the Node worker
(`walk-node-bridge.ts`, `runId` is in the `serializeWalkOptions` allow-list) or in-process (Linux); `walkTrail` adopts it (`trails-runner.ts` L807) or mints its own when called without one
(authoring verification, tests). Terminal writes: worker-side `finishWalk` at three sites (`trails-runner.ts` ~L828 browser-launch failure, ~L1200 normal end, ~L1237 catch), and parent-side in
`runWalkNow` (normal end, and the R5 worker-death path).

### Defects found while tracing (current code, before any ownership work)
- **D1 — terminal state is overwritable.** `finishWalk` has no `status` predicate. A reaper-ended row (`red`, `interruptedBy: heartbeat_stale`) is silently replaced by a late worker's
  verdict. Outcome is "truth wins" by accident, but it also means `worker_killed`/`server_restart` rows can be overwritten, and a row can flip red → green after alerts have fired.
- **D2 — my R5 fallback in `runWalkNow` can overwrite a reaper's terminal row.** `if (!ended) await finishWalk(...)` (trigger L166–167): `finalizeInterruptedWalk` returns `false`
  when the row was *already* ended by someone else; the fallback then overwrites that row with a generic "crash". Narrow (the reaper must win between the preceding
  `getWalk` check and the call) but real, and a consequence of D1.
- **D3 — the R5 heartbeat fence broke heartbeats during a pause.** `touchWalkHeartbeat` now requires `status='running'`; while a walk is `paused` (KLA-104 secret wait, up to `PAUSE_MAX_WAIT_MS`)
  the 20 s beat timer is a no-op, so `last_beat_at` ages. `resumeWalk` flips the row to `running` **without refreshing the beat**. A walk paused longer than the stale window and resumed is
  exposed to the 60 s reaper until the next 20 s timer beat (a window of up to ~20 s per resume; roughly a one-in-three chance of being reaped on each long-pause resume). Before R5 the
  unfenced beat kept the row fresh. This is a regression I introduced in R5 and it is independent of ownership.
  (Also: a *paused* row is never reaped at all — a dead worker leaves it `paused` forever, pre-existing.)
- **D4 — `resetWalkForRetry` is an unconditional revive.** It sets any row back to `running` and deletes `run_steps`. It is only called by the same process right after the first attempt returned
  `browserLost`, but nothing stops it reviving a row the reaper ended in between.
- **D5 — `resumeWalk` is check-then-act** (SELECT status/key, then UPDATE with no predicate): two concurrent resumes can both pass the check; and it sets no heartbeat (D3).
- **D6 — no notion of who owns a row.** Any process can heartbeat, finish, reset or reap any running row; only the beat age distinguishes "alive". Two slots can run walks of one project concurrently
  (`withWalkSlot` is per process).
- **Note (out of scope, security):** the resumed secret value is temporarily stored in `paused_secret_key` as plaintext until the runner clears it.

### Schema conventions
Additive columns use `needCol(table, col)` + `ALTER TABLE … ADD COLUMN` in the boot migration (`db.ts` ~L1154, e.g. `trail_runs.last_beat_at`, `author_sessions.last_beat_at`), idempotent, nullable, no backfill.
The R2 author-session fence is the in-repo precedent for status+claim-predicated `UPDATE`s.

## 2. Design

### 2.1 Options for the owner identity
| Option | Verdict |
|---|---|
| Reuse `run_id` | Rejected. It identifies the *row*, not the *executor*; every contender knows it. |
| Process/slot id only | Rejected as sole key. Two walks in one process, and a restarted process reusing a slot name, are indistinguishable; and the fence must reject a *previous execution* of the same slot. |
| **Unique execution token per walk execution** (`crypto.randomUUID()`), optionally prefixed with the slot id for diagnostics | **Chosen.** Unguessable-enough, per-execution, carries no secrets. Store as `owner_id` (`<slot>:<uuid>`; the fence compares the whole string). |
| Owner inside `summary_json` while running (no schema change) | Feasible (`summary_json` is NULL while running; `JSON_EXTRACT` predicate) but overloaded: `resetWalkForRetry` and every sweep rewrite that column, readers parse it. Fragile; not recommended. |
| Monotonic generation / fencing counter | Strictly stronger for "claim stealing", but nothing in the product transfers a walk between workers today. Not needed; can be layered later. |

### 2.2 Is `owner_id` sufficient, and is a migration genuinely necessary?
- **Terminal-state fencing needs no schema.** A status predicate on `finishWalk` (`AND status IN ('running','paused')`) alone closes D1/D2 and the "worker overwrites reaper" requirement.
- **"A worker cannot update or finish a walk owned by another worker" and "heartbeat only from the current owner" cannot be expressed without recording the owner.** That needs a place to store it;
  the only schema-free place is the overloaded `summary_json`. So a **nullable `trail_runs.owner_id TEXT` is genuinely necessary for requirements 2–3**, and not for 1. It is sufficient together with the status predicate:
  status says *whether* the row can change, owner says *who* may change it, the beat says *whether the owner is alive*.
- Cost: one `needCol` line in the boot migration (nullable, no default, no backfill, no index needed: every fenced statement already filters by primary key `id`). Rollback = ignore the column.
  **Needs approval before any migration runs.**

### 2.3 Ownership assignment
- Token generated by the **creator of the execution**: `runWalkNow` (`startWalk(…, ownerId)`), or `walkTrail` when it mints its own row. Written **in the creating INSERT** (same statement as R7's first beat) → atomic; a crash
  between "create" and "assign" is impossible. If the INSERT fails nothing exists (a single statement; no partial ownership).
- Passed to the worker as an option (`_ownerId`, **must be added to the `serializeWalkOptions` allow-list** — the F6 lesson; a missing entry silently yields an owner-less worker). The worker passes it to every
  heartbeat and `finishWalk`.
- **Browser retry** (`walkTrailWithBrowserRetry`) keeps the same row and token (same execution, second attempt); `resetWalkForRetry` becomes owner-fenced.
- **Resumed paused walk (KLA-104)**: same row, same owner; `resumeWalk` also refreshes the beat in the same UPDATE (fixes D3) and is one atomic conditional statement (fixes D5).
- **Author-session resume / child sessions**: these are `author_sessions` (own R2 claim fence), not walk rows. Any verification walk they start is a new row with a new token. No walk row is ever transferred between executions.
- **Legacy rows** (`owner_id IS NULL`): created by old code or before migration. Every fenced statement uses an *owner-or-legacy* predicate:
  `(owner_id = ? OR owner_id IS NULL)` for the executor side, and the reapers ignore ownership (they only need status + staleness). Legacy rows therefore behave exactly as today.

### 2.4 Atomic transitions (SQL)
```sql
-- create: ownership + first heartbeat + running, one statement
INSERT INTO trail_runs (…, status, started_at, last_beat_at, owner_id)
VALUES (…, 'running', :now, :now, :owner);

-- heartbeat: owner and still alive-state (running OR paused: fixes D3)
UPDATE trail_runs SET last_beat_at = :now
 WHERE id = :id AND status IN ('running','paused') AND (owner_id = :owner OR owner_id IS NULL);

-- finish (worker): current owner, non-terminal row -> the only way a walk gets its verdict
UPDATE trail_runs SET status = :verdict, llm_calls = :n, summary_json = :s, finished_at = :now, replay_cost_usd = (…)
 WHERE project_id = :p AND id = :id AND status IN ('running','paused') AND (owner_id = :owner OR owner_id IS NULL);
--   rowsAffected = 0  =>  the row was already ended (reaper / parent / worker-death). The late result is NOT written over it.

-- interrupt (reaper / parent on worker death): unchanged predicates; ownership deliberately not required
UPDATE trail_runs SET status='red', finished_at=:now, summary_json=:why
 WHERE id = :id AND status = 'running' AND <stale-beat predicate>;      -- parent worker-death variant: no beat predicate, owner = this parent's token

-- retry reset: only the same execution may re-arm its own row, only from the attempt-1 terminal state it wrote
UPDATE trail_runs SET status='running', llm_calls=0, summary_json=NULL, finished_at=NULL, last_beat_at=:now
 WHERE project_id=:p AND id=:id AND owner_id = :owner AND status='red';

-- resume (KLA-104): one conditional statement + beat refresh
UPDATE trail_runs SET status='running', paused_secret_key=:secret, last_beat_at=:now
 WHERE project_id=:p AND id=:id AND status='paused' AND paused_secret_key=:key;      -- rowsAffected=1 => success, 0 => false
```
A late finish that loses (rowsAffected 0) must not be lost silently: record it as **non-terminal metadata** on the already-terminal row
(`UPDATE … SET summary_json = JSON_PATCH(summary_json, '{"lateResult":{"verdict":…,"at":…}}') WHERE id=:id AND status IN ('red') AND owner_id = :owner`), so operators can see "reaped as stale but the worker actually finished green"
without the terminal state changing. (Alternative: allow the *same owner* to supersede only `interruptedBy='heartbeat_stale'`. Rejected as the default: it re-opens the red→green flip after alerts; kept as a possible policy.)

### 2.5 Blue/green compatibility and rollout
Old-version processes never write or read `owner_id`; their rows have NULL; the fences use `owner_id IS NULL` as "legacy, allowed".
- **Old worker, new reaper:** reaper is ownership-agnostic → beat-based as today; live old worker (R7-era beats) is never mistaken for abandoned merely for lacking a token.
- **New worker, old reaper:** old reaper ignores the column, uses beats; new workers beat → same behaviour as today. If old reaper ends a new-owner row, the new worker's fenced finish fails cleanly.
- **Old `finishWalk` on a new row:** unfenced, can still overwrite during the overlap window — the only residual; closes when the old slot is retired.
- **Sequence:** (1) deploy N+1 *with the migration and token writes but fences feature-flagged off* (`WALK_OWNER_FENCE=0`; status-predicate on `finishWalk` and the D3/D4/D5 fixes need no flag); (2) once the old slot is gone and a soak shows owner-bearing rows heartbeating,
  enable the owner predicates; (3) rollback = flip the flag off (column ignored, no data change). The migration is additive and idempotent, so a rollback of the *code* needs no schema rollback.
- **Fail-open / fail-closed:** a missing `owner_id` column (migration not yet run) must make the new code behave as legacy rather than error: guard the owner predicate on a one-time column probe at boot.

## 3. Race matrix

| # | Scenario | Current | Proposed | DB end state | Deterministic / idempotent |
|---|---|---|---|---|---|
| 1 | Worker finishes while reaper runs | both unfenced-ish: reaper `status='running'`-guarded, `finishWalk` unguarded: last writer wins | both predicated on non-terminal status; SQLite serializes, **first writer wins** | exactly one terminal write; loser gets `rowsAffected=0` | yes |
| 2 | Reaper ended it, worker then finishes late | worker overwrites reaper (D1) | late finish rejected; `lateResult` metadata recorded | row stays `red / heartbeat_stale` + `lateResult` | yes |
| 3 | Old worker beats after ownership changed / row ended | beat is no-op only when not `running` | owner predicate: foreign or ended → no-op; beat never revives | `last_beat_at` unchanged | yes |
| 4 | Two workers claim the same walk | nothing prevents it (D6) | row is born owned; a second execution can only act with the same token, which only the creator has; a duplicate **creator** makes a *new row* (own token). Attempted takeover = fenced no-op | one owner, loser `rowsAffected=0` | yes (needs concurrent real-DB test) |
| 5 | Worker crashes right after creation | R7: born with beat; reaped after 3 min; parent sees worker death at once and ends it | unchanged; parent's worker-death end is the fast path | `red / worker_killed` or `heartbeat_stale` | yes |
| 6 | Worker crashes during a mutation | R5: row ended with `inFlightStepUnknown`; replay re-checks live state | unchanged (fence does not touch step data); owner-fenced finish can never overwrite the `inFlightStepUnknown` row afterwards | `red`, unknown-outcome note preserved | yes |
| 7 | Blue/green overlap | old reaper/boot sweep vs new rows: beat-based only; old `finishWalk` unfenced | §2.5; residual: old-version `finishWalk` may overwrite until the old slot retires | see §2.5 | yes, bounded window |
| 8 | Resume (pause→resume) / child while previous settles | `resumeWalk` check-then-act, no beat refresh (D3/D5); author resume has its own R2 claim fence | single conditional UPDATE + beat refresh; walk rows are never handed to a different owner | `running`, fresh beat | yes |
| 9 | Repeated reaper execution | R5: idempotent (status predicate) | unchanged | no rewrite on 2nd pass | yes (tested in R5/R7) |
| 10 | DB failure during ownership assignment | n/a | single-statement INSERT → either the row exists **with** owner + beat, or no row; the parent's `startWalk` rejection already aborts `runWalkNow` before any worker starts | no partial row | yes |
| 11 | Pause longer than the stale window, then resume (new, D3) | reaper window after resume | beat allowed in `paused`, resume refreshes beat | `running`, fresh beat | yes |
| 12 | Browser retry revive (new, D4) | unconditional | owner + `status='red'` predicate | row re-armed only by its owner | yes |

**Most dangerous remaining race:** #2/D1 — a verdict silently flipping after the reaper (and alerts) already declared the row dead; second is D3 (live paused-then-resumed walks reaped). Both are fixable *without* the new column.

## 4. Test plan (real SQLite lifecycle, not mocks)
Real file DB + the real functions; races driven with `Promise.all` and repeated interleavings; plus the existing worker-death e2e for the process-level proof.
1. Owner A heartbeats, owner B cannot (`last_beat_at` unchanged, `rowsAffected` 0).
2. Owner A finishes, owner B cannot; a finish with the wrong token leaves the row `running`.
3. Reaper-ended row cannot be overwritten by a late worker finish; `lateResult` recorded; terminal columns identical before/after.
4. A stale (ended) owner's heartbeat does not revive or refresh the row; `resetWalkForRetry` by a non-owner, or from non-`red`, is refused.
5. N concurrent claim/finish attempts → exactly one winner, deterministic final row (repeat the interleaving ≥ 50×).
6. Legacy NULL-owner rows: heartbeat, finish, boot sweep and stale reaper behave exactly as R7 (reuse the R7/R5 tests unchanged as the regression oracle).
7. Blue/green: old-style writer (no owner, unfenced SQL as old code issues it) against new fenced rows and vice-versa; flag off ⇒ legacy behaviour; column-missing probe ⇒ legacy behaviour.
8. Pause/resume: pause > stale window, resume, run the reaper immediately → row survives (D3); two concurrent `resumeWalk` → one `true`.
9. `runWalkNow` worker-death path: reaper wins the race → parent fallback must **not** overwrite (D2) — forced by ending the row between the check and the finalize.
10. R1/R2: authoring resume/claim regression files unchanged (`trails-resume-claim`, `-resume-race`, `-author-resume`, `-checkpoint-validity`, loop-recovery, reliability).
11. R4/R5: recovery e2e, unknown-click e2e, worker-death e2e, R5 unit file, multi-mutation/idempotency e2e.
12. R7: `trails-reaper.test.ts` R7 block + R5 worker-recovery unit file unchanged.
13. Option plumbing: `_ownerId` survives `serializeWalkOptions` into the worker (unit), and a real worker-process walk heartbeats with it (e2e).

## 5. Risks and unresolved questions
- Fencing `finishWalk` means a late-but-correct verdict is demoted to metadata. Acceptable only because false reaping needs > 3 min of beat silence (20 s timer); if wedge-then-recover is common, the supersede-`heartbeat_stale` policy (§2.4) is the alternative. **Decision needed.**
- Callers of `finishWalk` must handle "lost the race" (boolean/`rowsAffected`); today it returns `void` and ~6 call sites assume success (runner ×3, trigger ×3, plus tests).
- `finishWalk` also stamps `replay_cost_usd` — the fenced statement must keep that subselect; a lost finish must not leave cost unstamped for a row that another writer ended (cost stamp could be a separate idempotent statement).
- `resetWalkForRetry` deletes `run_steps` before re-arming; fencing the UPDATE but not the DELETE would drop history of a row someone else ended. Order: fenced re-arm first, delete only if it succeeded (needs care; today the order is DELETE then UPDATE).
- Slot-prefixed owner strings are diagnostic only; do not parse them.
- Clock skew between slots still affects the beat-age predicate (unchanged); ownership does not solve it.
- Whether the paused-row case (a dead worker leaves `paused` forever) should be reaped is a product decision (pre-existing).
- Plaintext `paused_secret_key` (security follow-up).

## 6. Recommendation
**Implement now, in two steps; do not defer.**
1. **Step A — no schema, no approval beyond this review:** status-fence `finishWalk` (`status IN ('running','paused')`, return whether it won, add `lateResult` metadata), remove the D2 fallback overwrite, allow beats while `paused` and refresh the beat in `resumeWalk`, make `resumeWalk` one conditional UPDATE, fence `resetWalkForRetry`. Fixes D1–D5 and requirement 1; includes the D3 regression I introduced in R5, which is the most urgent item.
2. **Step B — needs your approval (migration):** additive nullable `trail_runs.owner_id`, token minted in `startWalk`, `_ownerId` option (+ bridge allow-list), owner-predicated heartbeat/finish/reset, fences behind `WALK_OWNER_FENCE`, rollout per §2.5.
Alternatives considered and not chosen: owner in `summary_json` (no migration but fragile), process-id-only ownership, run-id-as-owner, generation counters (unneeded today).

Implementation sequence: A (code + tests 1-partial,3,8,9,12) → review → approve migration → B (code, flag off) → tests 1–7, 13 → deploy N+1 with flag off → retire old slot → flag on.
Tests required before calling R8 complete: sections 4.1–4.13, with the existing R1–R7 files as unchanged regression oracles.

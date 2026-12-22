# AutoSims R8 — final validation: ownership fencing and rollout readiness

Review only. No source, test or migration was modified; no migration was run outside isolated temp test DBs; nothing deployed; the feature flag was never enabled outside tests; nothing committed.

## Git state
| | Before | After |
|---|---|---|
| Branch / HEAD | `Balaji_autosim-demo-stability` / `c681dda3` | same |
| Staged | 0 | 0 |
| Stashes | 4 | 4 |
| `git status --porcelain` lines | 163 (27 modified, 136 untracked) | 164 = + this document only |
| `prototype/server39.log`, `server39.err.log` | present (714 / 3649 bytes) | untouched |

## 1. Implementation verification (actual code)
| Requirement | Verdict | Evidence |
|---|---|---|
| Every new walk gets a unique token | OK | `trails.ts startWalkOwned` mints via `db.ts mintWalkOwnerId()` (`<slot>:<crypto.randomUUID()>`) on every call. Test: 40 concurrent starts → 40 distinct tokens. |
| Token stored atomically with first heartbeat | OK | One INSERT in `startWalkOwned` writes `status='running', last_beat_at, owner_id` together (R7 + R8B). No separate assign step. |
| Parent / child / resumed separate tokens | OK | Only `startWalkOwned` creates rows (callers: `runWalkNow`, runner when `runId` absent — author verification walks). Each new row = new token. Pause/resume (`resumeWalk`) is the same row and keeps its token; it never reassigns `owner_id`. |
| Worker serialization carries the token | OK | `walk-node-bridge.ts serializeWalkOptions` allow-list has `_ownerId`; real-worker e2e proves arrival by effect (right token finishes; wrong/no token leaves the row `running`). |
| Heartbeat / finishWalk / resetWalkForRetry enforce ownership with the flag on | OK | `db.ts touchWalkHeartbeat`, `trails.ts finishWalk`, `resetWalkForRetry` append `walkOwnerPredicate` = `AND (owner_id IS NULL OR owner_id = ?)`. Runner passes `ownerId` to all 3 `finishWalk` sites, both heartbeat sites and the retry re-arm; `runWalkNow` passes it to its 3 `finishWalk` sites. |
| Late-result metadata cannot overwrite terminal results | OK | `lateResult` UPDATE only `json_set`s one key, only on non-running/paused rows, only if absent, and carries the same owner predicate (a foreign writer cannot even annotate). Terminal fields never touched (tests x50). |
| Reapers / interruption unchanged | OK | `finalizeInterruptedWalk`, `sweepStaleWalks`, boot sweep and the parent worker-death path are ownership-agnostic (status + staleness only). A reaped owned row cannot be revived by its owner (tests x50). |
| Missing column / legacy NULL owner | OK | `walkOwnerColumnPresent` (PRAGMA probe, only positives cached) makes the fence inert and makes `startWalkOwned` write a legacy row; NULL-owner rows pass the predicate for any writer and remain reapable. Unit tested with a fake client. |
| Parent and worker flag consistency | OK, with a caveat | The flag is read per call from `process.env`; `walkTrailViaNode` spawns the worker with `{...process.env}`, so both see the same value at spawn time. Caveat: flipping the env of a running parent does not change a worker already running (see risks). |

Other `trail_runs` writers reviewed: `recordSkippedScheduledRun` (born terminal, no owner needed), `pauseWalk`/`resumeWalk` (Step A fenced by status/secret key, ownership-agnostic by design), `paused_secret_key=NULL` clear in the runner, `git_json` update. No caller of `startWalk()` discards a token that a walk later needs: the only `startWalk` users are `runWalkNow`/runner (both use `startWalkOwned`).

No defects found in the Step B code. Observations (not defects): `touchWalkHeartbeat` runs one PRAGMA per call until the first positive probe, and only when the flag is on; `PRAGMA table_info` is supported by libsql/Turso but was only exercised against local SQLite.

## 2. Migration safety
- **Additive:** `ALTER TABLE trail_runs ADD COLUMN owner_id TEXT` in `applySchema` via `needCol`; nullable, no default, no backfill, no index. Verified by PRAGMA in a test.
- **Repeated `applySchema`:** run 3x in a test DB; exactly one `owner_id` column; no error.
- **Existing DB compatibility:** a DB whose `trail_runs` lacked the column (created by dropping it from a temp DB holding a live row) gained it through the real `applySchema` path; the existing row stayed `owner_id IS NULL`.
- **Old application versions:** they never reference the column; `INSERT`/`UPDATE` statements that name explicit columns are unaffected; `SELECT *` consumers gain an extra field. Old SQL cannot be stopped by the fence (see §5).
- **Rollback:** unset `WALK_OWNER_FENCE` (no data change). Code rollback needs no schema rollback; the extra column is ignored. Dropping the column is not required.
- **Not executed:** active `local.db`, Dev and Production. The running 4317 server predates Step B and has not been restarted, so it has not run the migration.

## 3. Test results
| Suite | Result |
|---|---|
| R8 ownership (`trails-r8b-ownership.test.ts`) + R8 lifecycle fencing + reaper, R4/R5, replay, resume (R1/R2), trigger, runner unit, steel, bridge — 23 files | **278 pass, 11 skip, 0 fail** |
| Worker ownership e2e | 1/1 |
| Worker-death e2e | 2/2 |
| Unknown-click e2e | 6/6 |
| Multi-mutation e2e | 11/11 |
| Idempotency e2e | 3/3 |
| Recovery e2e | 8/8 |
| `trails-author-loop-recovery.test.ts`, documented `--timeout 30000` | **81 pass, 0 fail** |
| Same file at the default 5 s timeout | 76 pass, 5 fail |

Earlier five failures, reported separately: `(A) loop-recovery`, `(E) repeated type…BookJoy`, `(S) KLA-786 oscillates`, `(R10-A) KLA-786 deadline give-up`, `(I2) several rows`. All five fail at ~5.0 s (the default per-test timeout), all five pass at 30 s, and the file does not reference `trail_runs`, `startWalk`, `finishWalk` or the heartbeat. They are timeout failures, not assertion failures from ownership code. Four of the five also print an `expect(...).toBe` error line in the default-timeout run, which appears alongside the timeout; with 30 s all assertions pass, so I found no genuine assertion failure. Also seen in that run: two "disk full" checkpoint-save log lines from deliberate error-injection tests (expected output, not failures).

Not run (by instruction / unavailable): the full suite, remaining shards, remote Steel, Dev, Production. Known pre-existing: `trails-browser-page.test.ts` safeClose hang; the Tier-2 vision e2e failing on pristine `origin/Dev`.

## 4. Blue/green compatibility
| Writer \ row | Legacy NULL owner | Owned row, fence OFF | Owned row, fence ON |
|---|---|---|---|
| Old-version worker/parent (unfenced SQL) | works as before | works (nothing enforces) | **NOT blocked** — it cannot read the flag |
| New worker, own token | works | works | works |
| New worker, wrong/no token | works | works | refused |
| Reapers (old or new) | beat-based | beat-based | beat-based |

New reaper vs old worker: ownership-agnostic, so a live old worker is protected by its beats exactly as before. Old reaper vs new worker: old reaper uses beats; if it ends an owned row, the new worker's fenced finish fails and records `lateResult`.

**Old-version actors that could still write to owned rows after the flag is on:** any process still running the previous release — (a) the old slot's server process (`finishWalk`/`resetWalkForRetry`/heartbeat/`runWalkNow` fallback), (b) any `walk-worker.mjs` spawned by it, including a worker still finishing a walk it started before cut-over, (c) an old author-session verification walk, and (d) any manual/script process importing old code (`lib/dogfood-*.ts`). Their writes are unfenced SQL. Enabling the flag is only protective once all of these are gone.

## 5. Rollout and rollback checklist
1. [ ] **Backup:** snapshot/export the Dev DB (`trail_runs` at minimum) and record the current release and the running worker process list. Confirm the restore procedure.
2. [ ] **Review the migration** (additive `owner_id`); run `applySchema` on a copy of the Dev DB first; confirm the column appears once and row counts are unchanged.
3. [ ] **Deploy N+1 with `WALK_OWNER_FENCE` unset/0** on the new slot only. Do not set the flag in the deploy manifest.
4. [ ] **Verify new walks get tokens:** start a disposable walk on a throwaway trail; `owner_id` is non-null, `last_beat_at` set, and the row finishes. Check `SELECT COUNT(*) FROM trail_runs WHERE status='running' AND owner_id IS NULL AND started_at > <cutover>` is 0 (older NULL rows are legacy).
5. [ ] **Retire the old slot:** stop routing traffic, wait for in-flight walks to end (or be reaped), stop the old server.
6. [ ] **Verify no old workers:** process list shows no `walk-worker.mjs` whose parent is an old-release process; no `running` rows with NULL owner and a fresh beat; no cron/script using old code.
7. [ ] **Verify active worker versions:** all workers spawned from the new bundle (`.walk-worker/walk-worker.mjs` rebuilt after deploy); check the parent and workers read the same `WALK_OWNER_FENCE` (set it in the service environment, not ad hoc).
8. [ ] **Soak** with the flag OFF for a representative window (schedule cycle + at least one multi-minute walk); confirm tokens and heartbeats.
9. [ ] **Enable:** set `WALK_OWNER_FENCE=1` for the new slot's service and restart so parent and fresh workers agree. (Separate approval required.)
10. [ ] **Monitor** (first hours/days): walks stuck `running` past the stale window; rate of `lateResult` in `summary_json` (expected ~0 for owned rows); reaper sweeps (`[trail-runs] stale reaper swept`); `interruptedBy` distribution; walks finishing `green` with no `last_beat_at` movement; worker stderr for repeated refused finishes.
11. [ ] **Rollback:** unset `WALK_OWNER_FENCE` and restart (no schema/data change). If a walk got stuck `running`, the reaper ends it within the stale window. Column stays; it is harmless.

Go/no-go gates for step 9: step 6 clean; step 4 clean; soak shows 0 unexplained refused finishes.

## 6. Remaining risks
- Old-version writers (above) can bypass the fence until retired — the main reason the rollout is staged.
- NULL-owner (legacy / column-missing) rows are open to any writer.
- The token is a capability stored in the DB, not authentication; DB write access defeats it.
- Flag drift: a worker spawned before a flag change keeps its old value (fail-open if off, harmless if on with a valid token); parent and workers must be restarted together.
- A fenced worker that loses its token (e.g. an in-process caller passing `runId` without `_ownerId`) cannot beat or finish an owned row and will be reaped; all in-repo callers pass it, but out-of-tree scripts would not.
- Pause/resume and the reapers are ownership-agnostic by design; a dead paused walk stays `paused` (R8 Step A residual).
- Clock skew between slots still affects the beat-age predicate.
- Untested: Turso/libsql remote behaviour of the `PRAGMA` probe and the ALTER; remote Steel; Dev/Production; application-side idempotency of mutations; no secret-redaction pass on persisted errors; no reaper metric/alert.
- Baseline issues unrelated to R8: `trails-browser-page.test.ts` safeClose hang; Tier-2 vision e2e failing on pristine Dev; author-loop tests need `--timeout 30000`.

## 7. Verdict
**Ready for Dev rollout — conditional.** The code matches the design, the migration is additive and idempotent, and every targeted suite is green (the five author-loop failures are 5 s timeouts that pass at 30 s). Roll out only in the staged order above: deploy with the flag OFF, take the DB backup first, run the migration against a Dev copy first, retire the old slot and workers (§4) and verify, and only then enable the flag with separate approval. Production readiness additionally requires the untested items in §6 (remote Turso migration/probe, remote Steel) to be validated on Dev first.

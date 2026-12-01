# AutoSims R8 Step B — ownership fencing: behaviour and rollout

Implements the approved design in `autosims-r8-worker-ownership-audit.md` §2. Nothing here has been run against Dev/Production; the migration has NOT been executed anywhere except isolated temp test DBs.

## Migration (`applySchema`, `needCol` pattern)
`ALTER TABLE trail_runs ADD COLUMN owner_id TEXT` — nullable, no default, no backfill, no index. Idempotent (skipped when the column exists). Old code ignores the column. NULL = legacy row.

## Token lifecycle
- `startWalkOwned()` (and `startWalk()` as a wrapper) mints `"<slot>:<uuid>"` (slot = `WALK_SLOT_ID` / `DEPLOY_SLOT` / `pid<N>`; diagnostic only) and writes it in the SAME INSERT as the first heartbeat and `status='running'`. If the column is missing, the row is written without it (legacy).
- `runWalkNow` keeps the token, passes it to the walk fn (`walk(projectId, trailId, runId, ownerId)`) → `_ownerId` option → `serializeWalkOptions` allow-list → worker process → runner heartbeat / `finishWalk` / `resetWalkForRetry`.
- Every new row (parent walk, resumed/child verification walk, scheduled run) gets a NEW token. A pause/resume of the same row keeps that row's token. Tokens are never logged (`walkOwnerLabel` gives a 6-hex digest).

## SQL fence (only when `WALK_OWNER_FENCE` ∈ {1,true,on} AND the column exists)
Appended to the existing Step A predicates: `AND (owner_id IS NULL OR owner_id = :token)` (an old-style caller passes NULL, so `owner_id = NULL` never matches an owned row).
- heartbeat: `WHERE id=? AND status IN ('running','paused') AND (owner_id IS NULL OR owner_id=?)`
- finishWalk: `… status IN ('running','paused') AND (owner_id IS NULL OR owner_id=?)`; the `lateResult` annotation has the same owner predicate (a foreign writer cannot even annotate).
- resetWalkForRetry: `… status='red' AND interruptedBy IS NULL AND (owner_id IS NULL OR owner_id=?)`.
- Reapers, boot sweep, parent worker-death path, pause/resume: ownership-agnostic (status + staleness only), unchanged.
Flag OFF (default): the SQL is byte-for-byte R8 Step A.

## Rollout
1. Deploy N+1 (migration + token writes + plumbing) with `WALK_OWNER_FENCE` unset.
2. Let old-version workers finish; confirm the old slot has no live walk worker processes and no `running` rows lack a recent heartbeat.
3. Verify new rows carry `owner_id` and heartbeat (`SELECT count(*) … WHERE status='running' AND owner_id IS NULL` is only legacy rows).
4. Set `WALK_OWNER_FENCE=1` on the new slot (parent AND workers read it from env). Rollback = unset it; no schema change to undo.

## Remaining mixed-version risks
- An old-version binary issues unfenced SQL and cannot read the flag: while it runs, it can still finish/reset/heartbeat owned rows (documented by a test). The fence is only protective after the old slot is retired.
- Rows created by old code (or with the column missing) are NULL-owner and stay open to any writer.
- The fence is a capability token in the DB, not authentication: anyone with DB write access can still change rows.
- Parent worker-death and reapers deliberately ignore ownership (liveness, not identity).
- Flag must be set consistently on parent and workers (workers inherit parent env; a manually launched worker with a different env would diverge).
- Clock skew between slots still affects the beat-age predicate.

# T4 · Requirement runs use three workers

A requirement run (a queue of test cases) works through up to 3 items at a time instead of one. Size
M. Depends on T1 (otherwise every second recording gets `AuthorBusyError` and just retries).

## Context

`prototype/lib/requirement-runs.ts`:

- `processRun` (lines 285-307): sets the run `running`, then loops: check status, `SELECT` the next
  `queued` item by `position`, `await runItem(...)`, repeat. One item at a time.
- `acquire` (lines 312-323) retries `WalkBusyError` / `AuthorBusyError` every 10 s for up to 90 min.
  T1–T3 errors all use `name = "WalkBusyError"`, so they retry too.
- `recordItem` / `replayItem` (lines 347-454) poll their own session or walk and cancel by id
  (`d.cancelAuthor(sid)`, `d.cancelWalk(wid)`), so they are already safe to run side by side.
- `resumeRequirementRuns` (lines 470-477) re-queues `running` items on boot.
- `kickRun` guards one `processRun` per run id per process (`_active`, line 272).

## Flow

```mermaid
flowchart TD
  P[processRun: run to running] --> W1 & W2 & W3
  subgraph worker [each of 3 workers]
    S{run status = running?} -- no --> X[exit]
    S -- yes --> C[claim next queued item<br/>UPDATE ... WHERE status='queued' RETURNING *]
    C --> G{got one?}
    G -- no --> X
    G -- yes --> R[runItem: record or replay<br/>busy → retry 10 s]
    R --> S
  end
  W1[worker 1] --> S
  W2[worker 2] --> S
  W3[worker 3] --> S
  X --> F[after all 3 exit: mark done,<br/>or cancelled if Stop was pressed]
```

## Steps

1. Add near the other constants (line 27-33):
   ```ts
   const RUN_WORKERS = Math.max(1, Math.min(3, Number(process.env.KLAV_REQ_RUN_WORKERS) || 3))
   ```
2. Add an atomic claim. The repo already uses `RETURNING` (`db.ts:10632`):
   ```ts
   async function claimNextItem(projectId: string, runId: string, now: number): Promise<RunItem | null> {
     const r = await db!.execute({
       sql: `UPDATE autosim_requirement_run_items SET status='running', started_at=?
             WHERE id = (SELECT id FROM autosim_requirement_run_items WHERE project_id=? AND run_id=? AND status='queued' ORDER BY position LIMIT 1)
               AND status='queued' RETURNING *`,
       args: [now, projectId, runId],
     })
     return r.rows.length ? rowToItem(r.rows[0]) : null
   }
   ```
3. Replace the body of `processRun` with:
   ```ts
   await db!.execute({ /* unchanged: queued → running */ })
   const run = await db!.execute({ sql: `SELECT created_by FROM autosim_requirement_runs WHERE project_id=? AND id=?`, args: [projectId, runId] })
   const actor = (run.rows[0] as any)?.created_by ?? null
   const worker = async () => {
     for (;;) {
       if ((await runStatusNow(projectId, runId)) !== "running") return
       const item = await claimNextItem(projectId, runId, d.now())
       if (!item) return
       await runItem(projectId, runId, item, actor, d)
     }
   }
   for (;;) {
     const st = await runStatusNow(projectId, runId)
     if (!st || st === "done" || st === "cancelled") return
     if (st === "cancelling") { /* unchanged cancelling batch */ return }
     await Promise.all(Array.from({ length: RUN_WORKERS }, worker))
     // Workers exited: either nothing is queued, or the run left 'running'. Mark done only if nothing is queued.
     const left = await db!.execute({ sql: `SELECT 1 FROM autosim_requirement_run_items WHERE project_id=? AND run_id=? AND status='queued' LIMIT 1`, args: [projectId, runId] })
     if (!left.rows.length) await db!.execute({ /* unchanged: mark done WHERE status IN ('running','queued') */ })
     // Loop: a cancel that landed meanwhile ends as 'cancelled' on the next pass (same as today).
   }
   ```
   Keep the existing SQL strings for "mark running", "cancelling batch" and "mark done"; only the
   item loop changes.
4. `runItem` sets `status: "running"` again (line 330). Harmless; leave it.
5. Nothing to change in `resumeRequirementRuns`: it re-queues `running` items, and the workers claim
   them.

## Tests (write first)

In `prototype/lib/requirement-runs.test.ts` (uses `RunnerDeps` stubs and `kickRun(projectId, runId, deps)`):

- Six queued items, stub `runWalk` that waits on a gate: at most 3 items are `running` at once, and
  exactly 3 while the gates are closed.
- Every item ends with exactly one `finished_at`; no item runs twice (count stub calls per item).
- `KLAV_REQ_RUN_WORKERS=1` (set before import, or read through a dep): items run strictly in
  `position` order, as today.
- Stop (`status='cancelling'`) while 3 run: the 3 running get cancelled by id, queued ones end
  `cancelled`, run ends `cancelled`.
- Busy: stub `runAuthor` throws `WalkBusyError` twice then succeeds → item still passes (retry path).
- Restart: run with 2 `running` + 2 `queued` items → `resumeRequirementRuns()` → all 4 finish once.

Run: `bun test lib/requirement-runs.test.ts server.autosim-projects.route.test.ts`.

## Acceptance

- A 6-item run on dev with 3 free slots finishes in about a third of the serial time (record it in T6).
- No item is ever processed twice, including across a restart.

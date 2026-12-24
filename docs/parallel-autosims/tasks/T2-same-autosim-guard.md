# T2 · One run per AutoSim at a time

Refuse a second run of the same AutoSim (trail) while one is queued or running. Size S. No
dependencies; can be built in parallel with T1.

## Context

- `prototype/lib/trails-trigger.ts:94` `runWalkNow(projectId, trailId, deps)` is the single entry
  for replays (dashboard Run, scheduler, CI, MCP, requirement runs). It calls
  `withWalkSlot(async () => {...}, projectId)` at line 132.
- With 3 slots and `KLAV_WALK_PER_PROJECT=3`, two clicks on Run start the same trail twice
  (audit `docs/autosims-audit/backend.md`, row 10).
- Busy errors are caught by `e instanceof WalkBusyError` in `server.ts` (8814, 10335, 12188, …) and
  by `e?.name` in `requirement-runs.ts:317`.

## Steps

1. In `prototype/lib/trails-browser.ts` add, next to the other errors:
   ```ts
   export class TrailBusyError extends WalkBusyError {
     constructor(msg = "This AutoSim is already running — wait for it to finish") { super(msg); this.name = "WalkBusyError" }
   }
   ```
   Keep `name = "WalkBusyError"` so `requirement-runs.ts:317` treats it as busy and retries.
2. Add the guard state and helpers in `trails-browser.ts`:
   ```ts
   // ponytail: per-process; during a blue/green overlap the other process has its own set.
   const _trailsInFlight = new Set<string>()
   /** Claim a trail for one run. Sync; throws TrailBusyError if it is already queued or running. */
   export function claimTrail(projectId: string, trailId: string): () => void {
     const k = `${projectId}\u0000${trailId}`
     if (_trailsInFlight.has(k)) throw new TrailBusyError()
     _trailsInFlight.add(k)
     let done = false
     return () => { if (!done) { done = true; _trailsInFlight.delete(k) } }
   }
   ```
   Clear `_trailsInFlight` in `_resetWalkPoolForTest`.
3. In `runWalkNow`, right before `const slotHeld = withWalkSlot(` (line 132), and after the
   `priorWalkCount` await (so nothing awaits between claim and slot):
   ```ts
   const releaseTrail = claimTrail(projectId, trailId)
   ```
   Release it when the slot promise settles, whatever the outcome:
   ```ts
   slotHeld.finally(releaseTrail).catch(() => {})
   ```
   placed beside the existing `slotHeld.catch(...)` at line 180. A `WalkBusyError` thrown by a full
   queue also settles `slotHeld`, so the claim is released.
4. Recordings do not need this guard: a recording creates a new trail.

## Tests (write first)

New `prototype/lib/trails-same-autosim-guard.test.ts` using `runWalkNow` with a stub `deps.walk`
(copy the DB fixture and `deps.walk` stub pattern from `prototype/lib/trails-trigger.test.ts`):

- Pool 3: run trail A, then A again while the first is running → second rejects `TrailBusyError`;
  `walkPoolStats().activeWalks === 1` (no slot taken).
- Trail A and trail B at once → both run.
- After A finishes (stub resolves), A can run again.
- After A's walk throws, A can run again (claim released on failure).
- Pool full with A queued: a second A still rejects (the claim covers queued runs too).

Run: `bun test lib/trails-same-autosim-guard.test.ts lib/trails-trigger.test.ts lib/trails-walk-queue.test.ts server.trails.test.ts server.ci-trigger.test.ts`.

## Acceptance

- Same trail never has two `trail_runs` rows `running` at once from one process.
- The 409 returned for the second request carries the `TrailBusyError` message once T5 lands
  (until then the existing generic message is fine).

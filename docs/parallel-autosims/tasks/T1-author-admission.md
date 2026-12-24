# T1 · Per-session recording admission

Make recordings take one slot of the shared walk pool, with their own abort signal, instead of one
process-wide flag. Size M. No dependencies. Unblocks T3 and T4.

## Context

`prototype/lib/trails-browser.ts`:

- Lines 68-71: `_authorActive` (boolean), `_authorAc` (one `AbortController`), `_authorSessionId`.
- Lines 81-89: `setCurrentAuthorSessionId`, `getCurrentAuthorAbortSignal`, `cancelCurrentAuthor` read
  those globals.
- Lines 151-162: `walkPoolStats()` reports `authorActive: boolean` and counts it in `busy`.
- Lines 298-309: `withAuthorSlot(fn)` throws `AuthorBusyError` if the flag is set.
- Every walk slot already has its own context through `AsyncLocalStorage`: `{ ac, runId, projectKey }`
  (line 40), read by `getCurrentWalkAbortSignal()`, `setCurrentWalkRunId()` and found by
  `cancelCurrentWalk(id)` (lines 164-194).

`prototype/lib/trails-author.ts`:

- Line 2274: `const slotHeld = withAuthorSlot(() => withWalkSlot(async () => { ... }, projectId))`,
  closing at line 2438.
- Line 2291: `setCurrentAuthorSessionId(sessionId)`.
- Line 2307: `const driveAbort = getCurrentAuthorAbortSignal() ?? undefined`.

Callers that must keep working unchanged: `server.ts:10704` and `server.ts:12356`
(`cancelCurrentAuthor(sessionId)`), `requirement-runs.ts:256` (`cancelAuthor: browser.cancelCurrentAuthor`).

## Design

A recording is a walk slot whose `runId` is its author session id. The author globals go away; the
existing exported names become thin wrappers over the slot context.

Recordings keep today's **fail-fast** behaviour: if the pool cannot admit the project right now, throw
`AuthorBusyError` instead of queueing (the comment at line 293-297 explains why: no hidden poll
session waiting for a browser). Replays still queue.

## Steps

1. In `trails-browser.ts` replace lines 68-71 with one counter:
   ```ts
   // ponytail: per-process count, like the pool; blue/green runs two pools.
   let _authorCount = 0
   ```
2. Replace `withAuthorSlot` (lines 298-309) with:
   ```ts
   export async function withAuthorSlot<T>(fn: () => Promise<T>, projectId?: string | null): Promise<T> {
     const projectKey = projectId || DEFAULT_PROJECT_KEY
     // Fail fast: a recording never waits in the queue. Checked and entered in the same tick
     // (withWalkSlot admits synchronously when _canAdmit is true), so no race.
     if (!_canAdmit(projectKey)) throw new AuthorBusyError()
     _authorCount++
     try { return await withWalkSlot(fn, projectId) }
     finally { _authorCount-- }
   }
   ```
3. Rewrite the three author helpers (lines 81-89) over the slot context:
   ```ts
   export function setCurrentAuthorSessionId(sid: string): void { setCurrentWalkRunId(sid) }
   export function getCurrentAuthorAbortSignal(): AbortSignal | null { return getCurrentWalkAbortSignal() }
   export function cancelCurrentAuthor(sessionId: string): boolean { return cancelCurrentWalk(sessionId) }
   ```
   Move them below the walk helpers they call if needed (function declarations hoist, so order is
   only for reading).
4. `walkPoolStats()`: keep `authorActive: _authorCount > 0`, add `activeAuthors: _authorCount`, and
   compute `busy = _active + queued + (_pdfRunning ? 1 : 0)` (a recording is already inside `_active`;
   the old formula counted it twice).
5. `_resetAuthorAdmissionForTest()`: set `_authorCount = 0`.
6. In `trails-author.ts:2274` drop the nested `withWalkSlot`:
   `const slotHeld = withAuthorSlot(async () => { ... }, projectId)`, and at line 2438 close with
   `}, projectId)` instead of `}, projectId))`. Lines 2291 and 2307 stay as they are; they now read the
   slot's context.
7. Update the header comment of `trails-browser.ts` (lines 1-19) to say recordings take a walk slot
   and fail fast when the pool is full.

## Tests (write first)

Add to `prototype/lib/trails-browser.test.ts` (style: `prototype/lib/trails-walk-queue.test.ts`,
`gate()` helper, `_resetWalkPoolForTest`, `_resetAuthorAdmissionForTest`):

- Pool 3: three `withAuthorSlot` calls for 3 projects all run at once; `walkPoolStats().activeAuthors === 3`.
- Pool 3 full: a 4th `withAuthorSlot` rejects with `AuthorBusyError` immediately; a 4th
  `withWalkSlot` queues instead.
- Pool 3, per-project 1: a 2nd recording for the same project rejects with `AuthorBusyError`.
- Inside 3 concurrent author slots, each calls `setCurrentAuthorSessionId("s1"|"s2"|"s3")`;
  `cancelCurrentAuthor("s2")` returns true and only the second slot's
  `getCurrentAuthorAbortSignal()` is aborted.
- A throwing author fn frees its slot and `_authorCount` returns to 0.
- Pool 1 (today's default): a 2nd recording still gets `AuthorBusyError` (no behaviour change at 1).

Then run: `bun test lib/trails-browser.test.ts lib/trails-walk-queue.test.ts lib/trails-author-resume.test.ts lib/trails-resume-race.test.ts server.trails-author.route.test.ts server.health-busy.test.ts`.
If `server.health-busy.test.ts` asserts the old `busy` total, update the expected number and say so
in the PR.

## Acceptance

- No `_authorActive`, `_authorAc` or `_authorSessionId` left in the repo (`grep`).
- All tests above pass; behaviour at `KLAV_WALK_CONCURRENCY=1` is unchanged.
- `server.ts` and `requirement-runs.ts` have no diff.

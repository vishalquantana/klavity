# T3 · One run per test account at a time

Two runs logged in as the same named test account can log each other out or edit the same records.
Lease each account for the life of a run. Size M. Depends on T1 (recordings must already take a pool
slot, so the lease and the slot release together).

## Context

A run uses named test accounts in two ways:

- **Recording:** `AuthorRequest.testAccountName` (`prototype/lib/trails-author.ts:232`), checked at
  line 507. Resumes carry it too (`testAccountName: prior.testAccount`, line 2478).
- **Replay:** the recorded steps hold `{{cred:<name>:email|password|otp|token}}` placeholders in
  `trail_steps.action_value`. The regex is `CRED_RE` in `prototype/lib/trails-creds.ts:11`. The
  reverse lookup (`getTestAccountRefs`, `prototype/lib/test-accounts.ts:168`) already searches
  `action_value LIKE '%{{cred:<name>:%'`.

Not leased, on purpose: the project-wide login (`{{autosim_auth:…}}`, loaded by
`loadAutosimAuthConfig` at `trails-author.ts:526`). Every run of a project may use it, so leasing it
would allow only one run per project. If T6 scenario 4 shows logouts with the project login, add it as
lease key `__autosim_auth__` then.

## Flow

```mermaid
flowchart TD
  A[runWalkNow / runAuthorNow] --> B[await: find account names<br/>trail steps or testAccountName]
  B --> C{all names free?<br/>sync check}
  C -- no --> E[throw AccountBusyError<br/>409 · requirement runs retry]
  C -- yes --> D[lease all names]
  D --> F[withWalkSlot / withAuthorSlot]
  F --> G[run]
  G --> H[finally: release lease]
```

The name lookup is the only `await`. It happens **before** the lease, so lease check, lease and slot
entry all run in one tick.

## Steps

1. In `prototype/lib/trails-browser.ts`, next to `TrailBusyError` (T2) or the other errors:
   ```ts
   export class AccountBusyError extends WalkBusyError {
     constructor(name: string) { super(`Test account "${name}" is in use by another AutoSim — try again when it finishes`); this.name = "WalkBusyError" }
   }
   // ponytail: per-process lease; a blue/green overlap has two sets. Move to a DB row with a heartbeat if that bites.
   const _leasedAccounts = new Set<string>()
   /** Lease every named account or none. Sync. Returns the release function. */
   export function leaseAccounts(projectId: string, names: string[]): () => void {
     const keys = [...new Set(names)].map((n) => `${projectId}\u0000${n}`)
     const busy = keys.find((k) => _leasedAccounts.has(k))
     if (busy) throw new AccountBusyError(busy.split("\u0000")[1])
     for (const k of keys) _leasedAccounts.add(k)
     let done = false
     return () => { if (!done) { done = true; for (const k of keys) _leasedAccounts.delete(k) } }
   }
   ```
   Clear `_leasedAccounts` in `_resetWalkPoolForTest`.
2. In `prototype/lib/trails-creds.ts` (it owns `CRED_RE`) add:
   ```ts
   /** Named test accounts a trail's recorded steps log in with. */
   export async function trailAccountNames(projectId: string, trailId: string): Promise<string[]> {
     const r = await db!.execute({ sql: `SELECT action_value FROM trail_steps WHERE project_id=? AND trail_id=? AND action_value LIKE '%{{cred:%'`, args: [projectId, trailId] })
     const out = new Set<string>()
     for (const row of r.rows as any[]) for (const m of String(row.action_value).matchAll(CRED_RE)) out.add(m[1])
     return [...out]
   }
   ```
   `trails-creds.ts` already imports from `./db` (line 8): add `db` to that import. Do not put this
   in `test-accounts.ts`: `trails-creds.ts` imports `test-accounts.ts`, so importing `CRED_RE` back
   would create a cycle.
3. **Replays**, `prototype/lib/trails-trigger.ts` `runWalkNow`: before the `priorWalkCount` await
   add `const accountNames = await trailAccountNames(projectId, trailId)`. Then, right after T2's
   `claimTrail` (still no `await` between them and `withWalkSlot`):
   ```ts
   let releaseAccounts: () => void
   try { releaseAccounts = leaseAccounts(projectId, accountNames) } catch (e) { releaseTrail(); throw e }
   ```
   and release beside T2's release: `slotHeld.finally(() => { releaseAccounts(); releaseTrail() }).catch(() => {})`.
4. **Recordings**, `prototype/lib/trails-author.ts` `runAuthorNow`, right before
   `const slotHeld = withAuthorSlot(` (line 2274):
   ```ts
   const releaseAccounts = leaseAccounts(projectId, req.testAccountName ? [req.testAccountName] : [])
   ```
   and after the existing `slotHeld.catch(...)` (line 2443): `slotHeld.finally(releaseAccounts).catch(() => {})`.
   If `withAuthorSlot` rejects with `AuthorBusyError`, `slotHeld` settles and the lease is released.
5. A queued replay holds its lease while it waits for a slot. That is intended: nothing else may
   log in as that account until it has run.

## Tests (write first)

Add `prototype/lib/trails-account-lease.test.ts`:

- `leaseAccounts`: lease `["a"]`, then `["a"]` again → `AccountBusyError` naming `a`; `["b"]` succeeds.
- All-or-nothing: lease `["a"]`; leasing `["b","a"]` throws and `b` is still free afterwards.
- Release is idempotent; after release `["a"]` can be leased again.
- Separate projects never collide on the same name.
- `trailAccountNames` on a trail fixture with steps `{{cred:alice:email}}`, `{{cred:alice:password}}`,
  `{{cred:bob:otp}}` → `["alice","bob"]`.
- `runWalkNow` with a stub walk: trails A and B both use `alice` → second rejects `AccountBusyError`,
  no slot taken; after A finishes, B runs.
- `runAuthorNow` with stubbed `deps.author`: two recordings with `testAccountName: "alice"` at pool 3
  → second rejects; with different accounts both start.

Run: `bun test lib/trails-account-lease.test.ts lib/trails-same-autosim-guard.test.ts lib/trails-browser.test.ts lib/requirement-runs.test.ts server.test-accounts.route.test.ts`.

## Acceptance

- No two runs in one process hold the same `(project, account name)` at once.
- Requirement runs wait (busy-retry) instead of failing when an account is busy.

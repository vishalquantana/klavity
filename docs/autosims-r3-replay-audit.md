# AutoSims R3 — Replay audit (Phase 1, written before any R3 code change)

Branch `Balaji_autosim-demo-stability`. Files audited: `lib/trails-replay-precheck.ts`, `lib/trails-runner.ts` (walk loop ~1055-1157, summary ~1178), `lib/trails-author-guards.ts`, `lib/trail-journey.ts`, `server.ts` (`/progress`), `public/trails.html` (re-verify message, step pills), `test-fixtures/serve-pending-actions.mjs`, `lib/trails-runner-idempotency.e2e.test.ts`, `lib/trails-replay-precheck.test.ts`.

## How it works today
1. **Mutation detection** — `replayMutationVerbOf(target)` (guards) matches a click's accessible name / text against `REPLAY_NO_RETRY_RE` (complete, save, confirm, delete, …). Sign-in submit labels are excluded (`isAuthSubmitLabel`). Checkbox/radio inputs never count as the mutation.
2. **Plan** — `planReplayPrecheck(steps)` finds the **last** mutating click only (`lastMut`), extends the chain backwards over directly preceding *selection* clicks, and takes every content assertion (`textEquals` / `textContains` / `elementCount`) **after it, to the end of the Trail** as the outcome. No mutation or no content assertion → `null` (no pre-check; legacy behaviour).
3. **Decision** — `decideReplayPrecheck`, evaluated once just before the chain's first step, read-only: chain's first control actionable → `proceed`; gone/hidden/disabled and **all** outcome assertions hold → `skip`; gone but outcome absent → `stop`. Ambiguous/uninspectable control → `proceed`.
4. **Runner** — `trails-runner.ts` evaluates the plan once (`precheckDecided`). `skip` marks the chain step ids; each is recorded as a run step (`diagnosis: "skipped_already_done"`, `evidence.skipped`) and a `WalkStepSummary{skipped:true}`. `stop` sets verdict red, summary `error:"outcome_uncertain"`, and breaks the loop; **no run-step row is written for the blocked step**.
5. **Reporting** — `WalkStepSummary` has only `skipped?`/`skipReason?`; failures are `verdict:"red"`. `/progress` exposes `skipped` count + `outcomeUncertain`; `trails.html` re-verify shows "(N steps skipped …)" and the uncertain text. `trail-journey.ts` is the *authoring* journey (executed/skipped/failed) and is a separate concept.
6. **Tests** — unit (fake page) in `trails-replay-precheck.test.ts`; stateful e2e in `trails-runner-idempotency.e2e.test.ts` (one chain, fixture counts COMPLETE requests).

## Limitations (what R3 must fix)
| # | Limitation | Consequence |
|---|---|---|
| L1 | One chain per Trail (only the last mutation) | Earlier mutations in the same Trail are re-run on every replay → duplicates. |
| L2 | Outcome = every content assertion to end of Trail | With several chains, chain 1 would be judged by chain 2's assertions; failure of one blocks/forces the other. |
| L3 | Outcome assertions are element text only; no record identity | Aggregate evidence ("Completed: 1 - Pending: 2", a count, a status banner) is accepted as proof of one record's completion (this is exactly what the integrated validation produced). |
| L4 | No `blocked_uncertain` step row | The blocked step is invisible in the run-step list; only the walk summary says why. |
| L5 | Step outcome is a boolean `skipped` | No `executed / skipped_already_done / failed / blocked_uncertain` classification in the summary, `/progress` or the UI. |
| L6 | Decision for chain N is made only once, up-front | State changed by an earlier chain is never re-read for a later chain. |
| L7 | Mutation whose control stays visible after completion (e.g. a persistent "Save") cannot be proven done from the page alone | Pre-check can only `proceed` (cannot tell never-done from done). Documented risk, not solvable without pre-state evidence. |

## Constraints respected
No DB schema change: `checkpoint` is stored as JSON, so an optional `record` field on a checkpoint needs no migration; run-step `evidence`/`diagnosis` and walk `summary` are already free-form JSON.

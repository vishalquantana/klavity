# T6 · System tests on dev with real Steel

Prove the whole change on dev before prod. Size M. Depends on T0 (memory bar) and T5 (everything
merged and deployed to dev with `KLAV_WALK_CONCURRENCY=3`, `KLAV_WALK_PER_PROJECT=3`).

Record results in `docs/parallel-autosims/T6-results.md`: date, commit, scenario, pass or fail,
evidence (run ids, screenshots, numbers).

## Scenarios

| # | Scenario | How | Passes when |
|---|---|---|---|
| 1 | Three recordings at once | Start 3 new AutoSims in 2 projects within 10 s | All 3 finish; live watch shows 3 separate streams; each session row has its own heartbeat |
| 2 | Two replays and one recording | Pick 3 stable AutoSims with known verdicts | Verdicts match the same runs done one at a time |
| 3 | A fourth request while three run | Start a 4th replay | It waits, then starts when a slot frees; a 4th recording gets 409 `slots_busy` |
| 4 | Two AutoSims on one test account | Two trails using the same `{{cred:name:…}}` | Second gets 409 `account_busy` (manual) or waits (requirement run); both pass; no logout failures |
| 5 | Deploy while three run | Trigger a blue/green deploy mid-run | Drain waits; no run is killed mid-step; `/api/health/busy` reached 0 before the old process stopped |
| 6 | Kill the process while three run | `kill -9` the Bun process | Boot sweep ends all 3; resumable recordings show Resume; requirement-run items re-queue and finish once |
| 7 | Three at once for 30 minutes | Requirement run of 12+ items | Peak RSS under the T0 bar; Steel sessions created = sessions released (Steel dashboard) |
| 8 | Credits and AI spend | Compare wallet and ops spend before and after scenario 7 | Each run billed once; daily AI cap still enforced |

Also: same AutoSim clicked twice → second gets 409 `autosim_running`; Stop on one of three running
items stops only that one.

## Acceptance

- All 8 scenarios pass and are written up in `T6-results.md`.
- Any failure becomes a bug ticket linked from the results; T7 waits until they are fixed.

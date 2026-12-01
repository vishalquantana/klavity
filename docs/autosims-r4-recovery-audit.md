# AutoSims R4 — Recovery audit (Phase A, written before any R4 code change)

Branch `Balaji_autosim-demo-stability`, HEAD `c681dda3`, 139 working-tree entries at start (nothing staged, 4 stashes untouched).
Traced: `lib/trails-replay-precheck.ts`, `lib/trails-runner.ts` (walk loop, `runOneStep` failure branch, `walkTrailWithBrowserRetry`), `lib/walk-node-bridge.ts`, `lib/trails.ts` (`resetWalkForRetry`), `lib/trails-author.ts` (resume, checkpoint, verification replay), `lib/author-checkpoint.ts`, `lib/trail-journey.ts`, `/progress` + `trails.html` / `autosims-walk.html`, R3 tests.

## Where state lives (the key design fact)
Replay keeps **no per-chain state of its own**. Whether a chain is done is re-derived from the live application on every attempt (R3 precheck: control gone + record-level outcome present). That makes restarts safe by construction, *provided* every recovery path goes through the walk loop (it does) — and provided the precheck is not bypassed. The authoring checkpoint (`traj, history, stepIdx, llmCalls, costUsd, lastUrl` + 3 optional fields) is an authoring-drive artefact; it carries no chain identity and none is needed for replay.

## Do the four R3 outcomes survive?
| Event | What happens today | Verdict |
|---|---|---|
| **Browser disconnect** mid-walk | `isInfraTransportError` → `browserLost`; `walkTrailWithBrowserRetry` re-runs once on a fresh browser; precheck runs again per chain → completed chains skip, pending chains proceed, uncertain chains stop. Mutation clicks are never auto-retried inside a step. | **Safe**, but see F1, F2, F3 |
| **Process termination** (Node walk worker killed) | `walkTrailViaNode` rejects ("worker exited"); no `browserLost`, so **no automatic retry**; walk row left `running` until the stale reaper. A manual/next replay re-derives state → no repeat. | **Safe**; reason is generic (F5) |
| **Session recovery** (author resume) | Resume child navigates to `lastUrl` and continues; the trajectory is **not** re-executed, so completed chains are not re-run. The verification replay of the resulting Trail goes through the precheck. | **Safe**, but F4 |
| **Checkpoint restoration** | Legacy checkpoints stay valid (only six required fields checked). No chain fields exist or are required. | Safe, back-compat proven by tests added in R4 |
| **Replay restart** | Same as first row: derived from the app, idempotent. | **Safe** |
| **Partial multi-chain** | Per-chain decision at its own first step (R3). | **Safe** |

## Findings (gaps R4 fixes)
- **F1 — a mutation interrupted by an infra drop is reported `failed`.** The click's result is *unknown* (it may have applied). Reporting `failed` invites a blind retry; the R4 rule is `blocked_uncertain`.
- **F2 — the first attempt's history is destroyed on browser retry.** `resetWalkForRetry` deletes the first attempt's `run_steps` and `summary_json`. After recovery the walk shows chain 1 as "skipped already done" with no hint that attempt 1 executed it, and the original failure reason ("lost the browser") is gone.
- **F3 — recovery-skip wording.** A step skipped on retry because attempt 1 had applied it says only "already complete"; it should say it was applied earlier in this same run.
- **F4 — resumed author sessions show prior steps as `executed`.** The child synthesises `{op:"resumed", ok:true}` log rows, which `stepOutcomeOf` reads as *executed by this session*, inflating "executed" and hiding who did the work.
- **F5 — the throw/catch summary path (`walk failed: …`) omits `stepOutcomes` / `skippedSteps`**, so a crashed walk's outcome counts are missing from `/progress` and the UI.
- **F6 — `serializeWalkOptions` is an allow-list**; any new option that must reach the Node worker has to be added or it silently vanishes.
- **F7 (not fixable client-side, documented):** if the server has received a mutation but not yet applied it when the retry's precheck runs, the control is still present and the retry would proceed. Real fix = server-side idempotency keys; out of scope.

## Constraints respected
No schema change: `summary_json`, run-step `evidence_json` / `diagnosis`, and author-session `steps_json` are free-form JSON. No new checkpoint fields (R4 adds none). If a migration became necessary the work would stop and be reported.

# T7 · Rollout

Turn it on in three steps. Size S. Depends on T6.

```mermaid
flowchart LR
  A[Dev at 3<br/>1 week] -->|clean| B[Prod at 2<br/>1 week]
  B -->|clean| C[Prod at 3]
  A -. problem .-> R[Rollback:<br/>KLAV_WALK_CONCURRENCY=1<br/>+ restart]
  B -. problem .-> R
  C -. problem .-> R
```

## Steps

1. **Dev at 3** (already set for T6): one week of normal use.
2. **Prod at 2:** set `KLAV_WALK_CONCURRENCY=2`, `KLAV_WALK_PER_PROJECT=2`, `KLAV_REQ_RUN_WORKERS=2`;
   restart through the normal deploy. One week.
3. **Prod at 3:** same three values set to 3.

"Clean" means, compared with the 2 weeks before the change:

- AutoSim pass rate not lower by more than 2 points.
- No new crash or `heartbeat_stale` endings.
- Peak RSS under the T0 bar.
- No Steel sessions left open after runs end.
- AI spend per day in line with runs per day.

Also watch the 409 rate by `code` and queue wait time.

## Rollback

Set `KLAV_WALK_CONCURRENCY=1` (and the two others to 1) and restart. No code revert: the guards and
the lease do no harm at 1. Write down what triggered the rollback in `T6-results.md`.

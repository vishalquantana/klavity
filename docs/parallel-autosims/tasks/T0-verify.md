# T0 · Verify Steel limits, local Steel and memory

Spike. No production code. Output: `docs/parallel-autosims/T0-findings.md` with the numbers below.
Blocks T6 (the memory bar for scenario 7 comes from here) and T7.

## Why

- Steel limits quoted in `docs/audit-autosims-hybrid-browser.md:312` (10 concurrent sessions and 60
  creates a minute per org on the Launch plan) are from docs, not our account. Previews and auth
  probes open sessions too, and dev and prod may share one org.
- Local runs use a self-hosted Steel server (`STEEL_API_URL=http://localhost:3000`, see
  `prototype/lib/steel-provider.ts:105`). It may serve one session at a time.
- The app box has 1 GB. Browsers are remote, but screenshots, live-watch frames and AI payloads stay
  in the Bun process, once per run.

## Steps

1. **Steel account.** In the Steel dashboard for each deployment's `STEEL_API_KEY`: record plan name,
   concurrent-session limit, create rate limit, and whether dev and prod use the same org.
2. **Local Steel.** With `KLAV_ENV=local`, start 3 sessions at once against the local server
   (three `POST {STEEL_API_URL}/v1/sessions` with `curl`, or 3 replays with
   `KLAV_WALK_CONCURRENCY=3` on a branch that has T1–T3). Record whether all 3 connect. If not, note
   the fix (for example 3 Steel containers on ports 3000–3002 behind a round-robin, or local tests at
   cap 1 only).
3. **Memory per run.** On dev, at cap 1, run one long recording and one long replay. Sample the Bun
   process RSS every 5 s (`ps -o rss= -p <pid>` in a loop, or `process.memoryUsage().rss` logged from
   the heartbeat). Record baseline idle RSS and the peak for each run type.
4. **Projection.** Peak for 3 = idle + 3 × (largest per-run delta). If that is above about 800 MB on
   the 1 GB box, write it as a blocker in the findings and propose cap 2.
5. **AI rate.** Check the OpenRouter key's rate limit and the daily ops cap
   (`prototype/lib/db.ts:6432` region). Record calls per minute at 3 concurrent runs (about 3× today).

## Acceptance

- `T0-findings.md` lists: Steel plan and limits per environment, local Steel result, idle RSS, peak
  RSS per run type, projected peak at 3, AI rate headroom, and a go / cap-2 / no-go recommendation.
- The memory bar for T6 scenario 7 is written in the findings.

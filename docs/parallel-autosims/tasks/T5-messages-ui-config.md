# T5 · 409 messages, UI copy, config and deploy drain

Tell the user which of the three reasons blocked a run, and ship the config. Size S. Depends on T2,
T3, T4.

## Context

- `server.ts` catches `e instanceof WalkBusyError` and returns a fixed message at lines 8814, 10335,
  10672, 10786, 12188, 12326, 12379 ("A walk is already running" / "An AutoSim is already running").
- UI shows fixed copy on any 409: `prototype/public/dashboard.html:40042`, `:41807`;
  `prototype/public/trails.html:1077`, `:1510`.
- `docs/ci-api.md:96` documents the 409.
- `walkPoolStats()` feeds `GET /api/health/busy` (`server.ts:3950`), used by the deploy drain.

## Steps

1. Give each busy error a stable `code` in `trails-browser.ts`:
   `WalkBusyError` → `"queue_full"`, `AuthorBusyError` → `"slots_busy"` (default message
   "All AutoSim slots are busy — try again in a minute"), `TrailBusyError` → `"autosim_running"`,
   `AccountBusyError` → `"account_busy"`. A `readonly code` field set in each constructor.
2. In every `server.ts` handler listed above, return the error's own text and code:
   `return json({ error: e.message, code: (e as any).code ?? "queue_full" }, 409)`.
   Keep each handler's other branches as they are.
3. In the four UI spots, read the body and show `body.error` (fall back to the current text if the
   body has none). Check each spot: some already consume `r.json()` above the 409 branch.
4. `docs/ci-api.md`: list the four `code` values under the 409 response.
5. Config. Set in each deployment's env (see `deploy.md` and
   `docs/autosims-dev-deployment-proposal.md:206`) **only in T7**, but document now:
   `KLAV_WALK_CONCURRENCY=3`, `KLAV_WALK_PER_PROJECT=3`, `KLAV_WALK_QUEUE=10` (unchanged),
   `KLAV_REQ_RUN_WORKERS=3`.
6. `/api/health/busy`: confirm the response now includes `activeAuthors` (T1) and that the deploy
   drain still waits for `busy === 0`.

## Tests

- `server.trails.test.ts`, `server.trails-author.route.test.ts`, `server.ci-trigger.test.ts`,
  `server.v1-authored.test.ts`: add one case each asserting the 409 body has the right `code`.
- UI: extend `prototype/dashboard-sims-run-stop.test.ts` (or the nearest existing 409 UI test) to check
  the shown text comes from the response.
- `server.health-busy.test.ts`: `activeAuthors` is present.

## Acceptance

- Each of the three blocked cases shows a different, plain message in the dashboard and in the CI API.
- No behaviour change at `KLAV_WALK_CONCURRENCY=1` other than message text.

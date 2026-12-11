# Steel remote-browser provider (AUTOSIM_CDP_URL)

**Steel is the required browser provider in every environment** (Local, Dev, Production). AutoSim browser work — the **authoring drive** (`trails-author`) and the **walk engine** (`trails-runner`) — always runs on a Steel browser reached over CDP. If Steel is not configured, or the environment is unknown, the run **fails with a clear error and starts no browser**; it never silently becomes a local Chromium. Local Chromium exists only as an explicit, Local-only opt-in (see "Two different Chromium switches"). The decision matrix, detection rules and per-deployment variables are in "Environment-aware provider selection" below.

## Env vars

| Variable | Required? | Description |
|---|---|---|
| `KLAV_ENV` | **required** | `local` | `dev` | `production`. Selects the provider rules. Unset/unknown fails closed. |
| `AUTOSIM_CDP_URL` | **required** | CDP WebSocket base URL of this environment's Steel (Local `ws://localhost:3000`; Dev/Production `wss://…`). When absent the run fails (Local may opt in to Chromium). |
| `STEEL_API_KEY` | **required** | Steel API key. Dev/Production: that deployment's own key. Local: any non-empty placeholder. |
| `STEEL_API_URL` | **required** (Local, and any non-cloud Steel) | Steel REST API base. Local `http://localhost:3000`. Dev/Production https; defaults to `https://api.steel.dev` if unset. |
| `STEEL_REGION` | optional | Steel session region: `lax` or `iad` (recommended `iad` for the Vultr box). |
| `STEEL_CONNECT_TIMEOUT_MS` | optional | CDP connect timeout in ms (default `20000`). |
| `AUTOSIM_ALLOW_LOCAL_CHROMIUM` | optional, **Local only** | Use local Chromium instead of Steel. Ignored elsewhere. |
| `AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK` | optional, **Local only** | Use local Chromium after a Steel connection failure (walks). Ignored elsewhere. |
| `AUTOSIM_CDP_NO_FALLBACK` | optional | `1` always vetoes any fallback. |

## Authoring drive (`acquireBrowser` → Puppeteer-over-CDP)

`prototype/lib/trails-browser-page.ts` → `acquireBrowser()` is used by `trails-author` and
`sim-preview`.  It connects via **Puppeteer-core** because the 2026-07-04 spike found that
Playwright's `connectOverCDP` hung over transcontinental latency to Steel.  The Puppeteer
`PuppeteerPage` adapter re-adds Playwright-style actionability (waitForSelector visible).

## Walk engine (`acquirePlaywrightBrowser` → puppeteer-bridge → Playwright)

`prototype/lib/trails-runner.ts` uses `acquirePlaywrightBrowser()` (same file) which returns a
native **Playwright `Browser`** so the runner's full Playwright API surface is preserved
(BrowserContext, Page.setDefaultTimeout, Locator, rrweb addInitScript, etc.).

**KLAVITYKLA-195 / 278 fix.** Playwright's `chromium.connectOverCDP()` **HANGS** against Steel's
connect proxy — the WebSocket opens but Playwright's CDP target-discovery never completes, so it
times out ("Timeout 30000ms exceeded"). This is a known Playwright bug (the raw CDP WS works;
Playwright's discovery layer is what stalls), and it hit prod even from the co-located box.

The Steel path now **bridges through puppeteer-core** (whose raw-CDP `puppeteer.connect()` works
against Steel, per the 2026-07-04 spike):

1. `createSteelSession()` POSTs `/v1/sessions` (with `STEEL_REGION`) and uses the response's
   region-correct **`websocketUrl`** (falling back to `${cdpBase}?apiKey=&sessionId=` only if the
   API omits it).
2. `puppeteer.connect()` attaches to that session (works where Playwright hangs) and yields the
   resolved per-browser endpoint `ws://…/devtools/browser/<id>`.
3. Playwright `connectOverCDP(resolvedWs)` attaches to that **already-resolved** endpoint — which
   skips Playwright's broken discovery step — then puppeteer disconnects, leaving Playwright the
   sole owner of the remote browser. All connects are bounded by `STEEL_CONNECT_TIMEOUT_MS`.

The authoring drive (`acquireBrowser` → puppeteer only) was already correct and now shares the same
`createSteelSession()` (websocketUrl + region) helper.

### Failure behaviour (KLAVITYKLA-278, policy changed)

The walk engine (scheduled trails, CI walks and UI Replay) goes through `walkTrail` → `acquirePlaywrightBrowser`. If the Steel connect fails (session-create 5xx, connect timeout, unreachable host) the run **fails with a clear, actionable `BrowserLaunchError`** and no other browser is started: "Remote browser (AUTOSIM_CDP_URL / Steel) is unavailable: <cause>. No local fallback is configured, so the run was NOT started." The only exception is the Local-only `AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK=1` (run reported as `local-fallback`). Authoring never falls back.

## Routing table

| Environment | `AUTOSIM_CDP_URL` | authoring | walks |
|---|---|---|---|
| any | unset | **error** (Local + `AUTOSIM_ALLOW_LOCAL_CHROMIUM=1`: local Chromium) | **error** (same exception) |
| Local | ws://localhost… + key | local Steel session + Puppeteer | local Steel session + puppeteer-bridge → Playwright |
| Dev / Production | wss://… + key | that environment's Steel + Puppeteer | that environment's Steel + puppeteer-bridge → Playwright |
| unknown | any | **error** | **error** |

## Enabling on a deployment

```bash
# In that deployment's own env file (e.g. /etc/klav/klav.env on the Vultr box) - Dev and Production have DIFFERENT values:
KLAV_ENV=production            # or dev
AUTOSIM_CDP_URL=wss://<this environment's steel connect host>
STEEL_API_URL=https://<this environment's steel api host>
STEEL_API_KEY=<this environment's steel api key>
STEEL_REGION=iad               # optional
```

Then `systemctl restart klav`. Verify with a test AutoSim run — the walk log shows `[steel-provider] env=… provider=steel-remote` and the browser kind `steel:<region>`.

### Prod-verify step (KLAVITYKLA-195 / 278)

This code path CANNOT be tested against real Steel from the dev box (needs the live key + network).
To verify on prod after this ships:

1. Set the three env vars above in `/etc/klav/klav.env`, then `systemctl restart klav`.
2. Trigger one AutoSim walk (e.g. the `criticalpath1` dogfood Trail) as `vishal@quantana.com.au`.
3. **Pass:** the walk runs and its browser kind is `steel:iad` — NOT an instant RED with
   "connectOverCDP: Timeout 30000ms exceeded". If it still times out, the puppeteer bridge fell
   through: check the walk report for the "Connected to Steel via puppeteer but Playwright could not
   attach" message (means the resolved devtools endpoint isn't reachable from the box — try leaving
   `STEEL_CONNECT_TIMEOUT_MS` default and confirm outbound wss to `*.steel.dev` isn't firewalled).
4. Confirm the alert routing (PART B): a genuine RED regression posts to `SLACK_ALERT_WEBHOOK_URL`;
   an infra/connection failure posts to `SLACK_ERROR_WEBHOOK_URL` labelled "connection /
   infrastructure failure" — and NEVER to the signup channel.

Cost estimate: ~$0 base + ~$0.10/browser-hour (100 free hrs/mo on Steel Starter).  See
`klavity_autosim_cost_bench` memory for the full bench.

## Environment-aware provider selection (`prototype/lib/steel-provider.ts`)

**Steel is required in every environment.** If it is not configured, the run fails with a clear error naming the environment; it never silently becomes a local Chromium.

### Environment detection (`KLAV_ENV` is authoritative)
| `KLAV_ENV` | Environment |
|---|---|
| `local` (`localhost`) | Local |
| `dev` (`development`, `staging`, `stage`, `qa`) | Dev |
| `production` (`prod`) | Production |
| `test`, `ci` | Test/CI exception (below) |
| unset | `NODE_ENV=production` → Production; `NODE_ENV=test` → Test; anything else (including `NODE_ENV=development`) → **unknown** |
| any other value | error (never guessed) |

Hostnames are never used. Unknown fails closed: no browser starts, whatever else is configured.

### Decision matrix
| Environment | Steel | Local Chromium |
|---|---|---|
| Local | local Steel: `STEEL_API_URL=http://localhost:3000`, `AUTOSIM_CDP_URL=ws://localhost:3000`, any non-empty `STEEL_API_KEY`; a remote host is refused | only with `AUTOSIM_ALLOW_LOCAL_CHROMIUM=1` (instead of Steel) or `AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK=1` (after a Steel failure); `AUTOSIM_CDP_NO_FALLBACK=1` always vetoes |
| Dev | its own remote Steel: `STEEL_API_URL` (https; default `https://api.steel.dev`), `AUTOSIM_CDP_URL` (wss), `STEEL_API_KEY`; loopback / `host.docker.internal` / non-TLS refused | never (flags ignored) |
| Production | same as Dev, with Production's own endpoint and key | never (flags ignored) |
| unknown | none: fails closed | never |

Misconfiguration raises `SteelPolicyError` before any request is made; it is never retried and never masked by a fallback. Each acquire logs `[steel-provider] env=… provider=… api=<host> cdp=<host> apiKey=set|unset` (no keys, no query strings).

### Test/CI exception and its isolation
The Test environment (`KLAV_ENV=test|ci` or `NODE_ENV=test`) behaves like Local and allows Chromium without opt-in so unit tests need no Steel. It is honoured **only when the process is a test run** (`Bun.main` is a `*.test.*`/`*.spec.*` file). A deployed server's main script is `server.ts`, so `NODE_ENV=test` or `KLAV_ENV=test` on a deployment **fails closed** instead of enabling Chromium. An explicit `KLAV_ENV=local|dev|production` always wins over `NODE_ENV=test`. Servers spawned by tests are not test runs; to use a browser they need explicit Local Steel (or `KLAV_ENV=local` with `AUTOSIM_ALLOW_LOCAL_CHROMIUM=1`).

### Two different Chromium switches (Local only)
| Variable | When it applies | What it does |
|---|---|---|
| `AUTOSIM_ALLOW_LOCAL_CHROMIUM=1` | Steel is **not configured** (`AUTOSIM_CDP_URL` unset) | Chooses local Chromium **instead of** Steel, deliberately and from the start. Runs report `kind=local`. |
| `AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK=1` | Steel **is** configured but the connection fails | Permits local Chromium **after** the Steel failure (walk engine only). Logged with a warning; runs report `local-fallback`. |

Both are honoured only in Local (and the test environment). In Dev, Production and unknown they are ignored. `AUTOSIM_CDP_NO_FALLBACK=1` vetoes the fallback everywhere. Authoring (`acquireBrowser`) never falls back.

### Required variables per deployment
| Variable | Local | Dev | Production |
|---|---|---|---|
| `KLAV_ENV` | `local` | `dev` | `production` |
| `AUTOSIM_CDP_URL` | `ws://localhost:3000` | Dev Steel connect URL (wss) | Production Steel connect URL (wss) |
| `STEEL_API_URL` | `http://localhost:3000` | Dev Steel API (https) | Production Steel API (https) |
| `STEEL_API_KEY` | any non-empty placeholder | Dev key | Production key |
| optional | `STEEL_REGION`, `STEEL_CONNECT_TIMEOUT_MS` | same | same |

Never commit keys; each deployment keeps its own `.env`.

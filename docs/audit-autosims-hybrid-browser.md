# AutoSims Hybrid Browser (Local + Steel) — Phase 0 Architecture Audit

Read-only audit. Branch `Balaji_autosim-demo-stability`. No source, test, schema, DB, env or git changes were made; this file is the only artifact.
Legend: **[V]** verified in code read this session · **[D]** from Steel docs (fetched 2026-11-23) · **[A]** assumption / needs a spike.
All paths are under `prototype/` unless noted.

---

## 0. Headline findings (read this first)

1. **Steel is already integrated — this is not greenfield.** `lib/trails-browser-page.ts` has `createSteelSession`, `connectRemotePuppeteer`, `acquireRemotePlaywrightBrowser`, `acquirePlaywrightBrowser` (with local fallback), `acquireWalkBrowser` (bounded retry), gated by `AUTOSIM_CDP_URL` + `STEEL_API_KEY` **[V]**. `docs/steel-remote-browser.md` documents it as "seam only, NOT YET enabled on prod". The task is to *formalise and harden* that seam into a provider abstraction, not to add Steel.
2. **There are two browser stacks, not one.** Authoring (`acquireBrowser`) = `BrowserHandle`/`BrowserPage` over Playwright (Linux) or puppeteer-core (Bun+Windows, or any remote CDP). Walk/replay (`acquireWalkBrowser`) = raw Playwright `Browser`, with Steel bridged *through puppeteer-core then `connectOverCDP(resolvedWs)`* **[V]**. A provider interface must cover both, or the walk path must first be brought behind a handle.
3. **The reaper and boot sweep never touch browsers.** `lib/trails-reaper.ts` → `sweepStaleWalks` / `sweepStaleAuthorSessions` (db.ts) only flip DB rows **[V]**. No registry of live browsers/sessions exists anywhere; browser identity is **not persisted** (§3).
4. **Orphan cleanup relies entirely on in-process timers and Steel's own timeout.** If the server dies, local Chromium is orphaned and a Steel session lives until its `timeout` (≈ `AUTOSIM_MAX_MS`+60s) **[V]/[D]**. There is no `releaseAll`/sweep-by-metadata path.
5. **R1/R2 recovery is checkpoint-based, not browser-based, and that is correct** — resume always opens a *fresh* browser and re-navigates to `checkpoint.lastUrl`. Steel session persistence must not replace it (§3, §4).

---

## 1. Current browser architecture

### 1.1 Where browsers are created / who owns them

| Consumer | Entry | Creator | Handle type | Owner / closer |
|---|---|---|---|---|
| Author drive | `authorTrail` (`lib/trails-author.ts:715`) `opts.browserFactory ?? acquireBrowser` | `acquireBrowser` (`trails-browser-page.ts:1355`) | `BrowserHandle` (`newPage(viewport)`, `close()`, `kind`) | `authorTrail` local var `handle`; `closeHandle()` (`:720`) |
| Verification walk + manual/scheduled walk | `walkTrail` (`lib/trails-runner.ts:798`) | `acquireWalkBrowser` → `acquirePlaywrightBrowser` → `openLocalPlaywrightBrowser` / `acquireRemotePlaywrightBrowser` | `PlaywrightBrowserHandle {browser, close, kind}` | `walkTrail` local `bh`; `bh.close()` in `finally` (`:1205`) |
| Walk on Bun+Windows | `walkTrailViaNode` (`lib/walk-node-bridge.ts`) | spawns Node child running `walk-worker.ts` → same `walkTrail` | child process | child; parent only SIGKILLs the node child at `hardStopMs` |
| Sim screenshot preview | `sim-preview.ts:74,152` | `acquireBrowser` | `BrowserHandle` | `finally browser.close()` ✔ |
| Auth probe (mint_link) | `autosim-auth-probe.ts:155,246` | `acquireBrowser` | `BrowserHandle` | `finally handle.close()` ✔ |
| PDF report | `trails-share.ts:~279` `renderWalkPdf` | **direct** `chromium.launch` (bypasses seam) | Playwright `Browser` | `finally browser.close()` but see gap G9 |
| OG render | `lib/og-render.ts` / `trails-browser.ts:317` comment | own Chromium, deliberately independent of `AUTOSIM_CDP_URL` | — | — |

Only `acquireBrowser` and `acquireWalkBrowser` honour `AUTOSIM_CDP_URL` **[V]**. PDF/OG always local (intentional, and correct: no customer URLs).

### 1.2 Concurrency/admission (not browser, but it gates browsers)
`lib/trails-browser.ts` (misnamed: it is the walk pool) — in-memory per-process slots (`KLAV_WALK_CONCURRENCY` default 1), per-project round-robin, `withAuthorSlot` (single author), separate PDF slot. State is process-local: `_authorAc`, `_authorSessionId`, `cancelCurrentAuthor`, `cancelCurrentWalk` **[V]**. `walkPoolStats()` feeds `/api/health/busy` for deploy drain.

### 1.3 Direct Puppeteer/Playwright dependencies
- `puppeteer-core` (lazy `import()`): `trails-browser-page.ts` (`connectRemotePuppeteer`, `launchLocalPuppeteer`, `acquireRemotePlaywrightBrowser`), `PuppeteerPage`/`PuppeteerHandle`. `package.json`: `puppeteer-core ^25.3.0`, `playwright ^1.61.0`.
- Playwright: `PlaywrightPage`, `PlaywrightHandle`, `openLocalPlaywrightBrowser`, all of `trails-runner.ts` (Page/Locator/BrowserContext, `connectOverCDP`, HAR, tracing, rrweb capture, CDP screencast via `startCdpScreencast`), `trails-share.ts`, `trails-click.ts`, `trails-a11y.ts`, `trails-har.ts`, `trails-recording.ts`.
- Test-only: `test-spawn-guard.ts`.

### 1.4 Existing abstractions
- **`BrowserPage` / `BrowserHandle` interfaces** (`:741`, `:820`) — good seam for the *author* path; `browserFactory` DI exists on `authorTrail`, `sim-preview` (`deps.acquire`), probe.
- **`AcquirePlaywrightDeps {acquireRemote, openLocal}`** and `WalkBrowserRetryOptions.acquire` — DI seam for the walk path.
- No `BrowserProvider`, no lease, no registry, no session id plumbed out of `createSteelSession` (`SteelSession.id/region/release` is closed over and discarded; only `kind: "steel:<region>"` leaks, into `summary_json.browserKind`).

### 1.5 Local filesystem / local Chrome dependencies
- `chromium.executablePath()`, `puppeteer.launch({executablePath})`, `taskkill /T /F` tree-kill (Windows), `process().kill("SIGKILL")` watchdog (`PlaywrightHandle`, `openLocalPlaywrightBrowser`).
- `CHROMIUM_PROD_ARGS` (e.g. `--single-process`) — local-only; irrelevant for remote.
- Upload steps: `BrowserPage.setInputFiles(selector, files: abs local paths)`; `makeFileResolver` materialises attachments to temp files (`trails-attachments.ts`). **Breaks on remote** (needs Steel Files API) **[V]/[D]**.
- Walk artifacts: `mkdtemp` HAR/trace dir (`klav-autosim-artifact-`), `context.recordHar`/`tracing.stop({path})` — written by the *Playwright client* locally, so they work remotely as long as the client holds the context.
- `walk-node-bridge` `.walk-worker/` bundle dir.
- Network mocks (`interceptNetwork`) and `guardNavigations` use client-side request interception — work over CDP (Fetch domain) but add round-trips.

---

## 2. Lifecycle traces

### 2.1 Author (local or Steel) — sequence

```
runAuthorNow
  withAuthorSlot → withWalkSlot(project)                       [in-memory slot]
    createAuthorSession | claimResumeAndCreateChild            [DB: row 'running' / prior 'resuming']
    setCurrentAuthorSessionId; startLiveWatchRun
    author = authorTrail(...)
      acquireBrowser → handle                                  [BROWSER OPENED]
      wdTimer = setInterval(watchdog)                          [step watchdog]
      try
        page = handle.newPage(viewport)
        (resume) page.goto(cp.lastUrl) ; resumeLostSession? → stall()
        loop: bounded(snapshot/model/action) ; saveStep ; saveCheckpoint(per step)
        exits → stall(why) → saveCheckpoint, crystallize partial, closeHandle()   [BROWSER CLOSED]
        done  → closeHandle()  [BROWSER CLOSED] → crystallize → walkTrailWithBrowserRetry (verification walk, SECOND browser)
      catch → transient/browser-gone & traj>0 → stall()  ; else closeHandle(); failed
    finishAuthorSession (fenced, one txn with prior resolution)
  finally endLiveWatchRun; fixtures cleanup
```

### 2.2 Walk/replay — sequence
```
walkTrail → startWalk (DB 'running') → acquireWalkBrowser(3 attempts, 45s each, jittered)
   ├ local: chromium.launch (+360s SIGKILL watchdog)
   └ remote: createSteelSession → puppeteer.connect → wsEndpoint → connectOverCDP(resolved) → pptr.disconnect
                 on failure: release session → (unless AUTOSIM_CDP_NO_FALLBACK=1) openLocal("local-fallback")
   try  newContext?/newPage ; screencast ; per-step heal ladder ; finishWalk
   catch → classify infra (isInfraTransportError | !browser.isConnected) → finishWalk red (+browserLost → retry once)
   finally meters, stopLiveScreencast, recording persist, finalizeArtifacts, bh.close() (Playwright close + Steel release)
```

### 2.3 Path matrix — can cleanup be skipped?

| Path | Local | Steel | Skipped? |
|---|---|---|---|
| Normal completion (author) | `closeHandle()` before crystallize | same | No **[V]** |
| Normal completion (walk) | `bh.close()` in `finally` | `browser.close()` + `release` | No **[V]** |
| Authoring failure (thrown, traj=0) | catch → `closeHandle()` | same | No |
| Authoring failure inside `stall()` | `stall` runs `saveCheckpoint` + `crystallize` (DB, unbounded except 15s save) **before** `closeHandle()` | browser stays open during crystallize | **Delayed, not skipped** (G2) |
| `stall()` throwing (e.g. crystallize catch is wide, but `closeHandle` is after) | falls to caller catch → may `closeHandle()` | | Mostly no |
| Runner failure | `catch` → `finally` → `bh.close()` | | No |
| Cancellation (author) | `abortSignal` → `bounded()` rejects at once → loop-top `stall("cancelled by user")` → `closeHandle()`; *the underlying CDP op keeps running until `close()`* | same | No, but cooperative only; **only same-process** (`cancelCurrentAuthor` is in-memory; other slot gets `queued:true`) (G3) |
| Cancellation (walk) | `cancelCurrentWalk` → signal → step boundary; Node worker: `abort\n` on stdin | | Same-process only |
| Model timeout | `bounded()` → `misses++` → eventually `stall` | | No |
| Step watchdog trip | `void closeHandle()` from interval; loop then stalls | | No (closes under pending ops → thrown error, handled as `browser/page problem` stall) |
| Browser disconnect/crash (author) | `isBrowserGoneError` → `stall()` (resumable) → `closeHandle()` (close of dead browser, `safeClose` 5s) | Steel `releaseReason=browser_crashed`; our `release` is idempotent **[D]** | No |
| Browser disconnect/crash (walk) | `isInfraTransportError` → red + `browserLost` → one retry on fresh browser | | No |
| Server restart / SIGKILL / OOM | **Chromium orphaned** (no process-tree registry; `PlaywrightHandle` watchdog dies with process) | session lives until `timeout` | **YES (G1)** |
| Graceful SIGTERM | **No `SIGTERM`/`SIGINT` handler exists in `server.ts`** (only `unhandledRejection`) → same as above | | **YES (G1)** |
| Resume | claim → new browser → `closeHandle` on child exit | | No |
| Node walk-worker on Bun+Win | parent SIGKILLs child at `hardStopMs`; **Chromium grandchild not tree-killed** | session lives until timeout | **YES (G4)** |
| `PuppeteerHandle` (Bun+Win local, or Steel) | **no watchdog** (only `PlaywrightHandle` has one) → a hung author drive on this path relies on the app watchdog + `drive deadline` only | Steel `timeout` is the backstop | Partial (G5) |

### 2.4 Existing cleanup gaps (numbered, with locations)

- **G1 – No process-exit cleanup or browser registry.** No `SIGTERM/SIGINT/beforeExit` handler (`server.ts:16876` only handles `unhandledRejection`). Deploy restarts (blue/green, `walkPoolStats` drain waits for `busy==0` but a cap exists) can orphan Chromium or Steel sessions. `test-spawn-guard.ts` solves this for *tests only*.
- **G2 – `stall()` holds the browser during DB work** (`trails-author.ts:741-766`: `saveCheckpoint` ≤15s, `crystallize` unbounded) before `closeHandle()`. Under Steel this is billed idle time; under hung DB it holds the slot. Fix: close browser first (checkpoint snapshot is in memory — `snapshotCheckpoint(currentUrl)` needs the URL, capture it before closing).
- **G3 – Cancellation is in-process.** `cancelCurrentAuthor`/`cancelCurrentWalk` act on module globals (`trails-browser.ts`); with blue/green two processes share one DB, so cancel on the wrong slot returns `{ok:false, queued:true}` (`server.ts:12016`) and nothing ever reads `queued` — no DB-backed cancel flag.
- **G4 – Node-walk-worker kill is not a tree kill** (`walk-node-bridge.ts` `killTimer: child.kill("SIGKILL")`).
- **G5 – `PuppeteerHandle.close()` has no watchdog/idempotence guard** (`PlaywrightHandle` has `closed` flag + watchdog; `PuppeteerHandle` does not). Double `close()` re-issues disconnect+release.
- **G6 – Steel `release` swallows all errors** (`.catch(() => {})`) and has no retry, no log, no persisted session id → a failed release is invisible. Mitigated only by Steel `timeout`.
- **G7 – Steel session `timeout` uses `AUTOSIM_MAX_MS+60s` for *both* author and walks** (`createSteelSession`). Walks have their own `deadlineMs` (scaled by steps) and the verification walk can exceed `AUTOSIM_MAX_MS`+60s → Steel kills a healthy walk mid-run; conversely walks over-reserve. Also: **no `inactivityTimeout`** is set **[V]/[D]**.
- **G8 – `acquirePlaywrightBrowser` falls back to *local* when Steel fails** (default). On a deployment where local is not wanted (or where the target is private to one side) this silently changes execution environment; only `console.warn` + `kind:"local-fallback"` mark it.
- **G9 – PDF render timeout doesn't kill the browser**: `Promise.race([renderPdf(), deadline])` (`trails-share.ts:301`) rejects at 30s but `finally browser.close()` only runs when `renderPdf` itself settles; a hung `page.pdf()` leaks Chromium **[V]** (not Steel-related, but same class).
- **G10 – Boot sweep/reaper race with live other-slot worker**: handled for author (`endRunningAuthorSessions` uses heartbeat) but `sweepOrphanedWalks` marks **all** `running` trail_runs red at boot regardless of heartbeat (`db.ts` ~2285) → under blue/green the new slot kills the old slot's in-flight walk rows (rows only; the old slot's browser keeps going and then writes via unfenced `finishWalk`). **[V]** for the SQL; impact [A].
- **G11 – `walk` writes are not fenced.** Author writes are (`updateOwnedAuthorSession`, `finishAuthorSession`); `finishWalk`/`touchWalkHeartbeat` have no `status='running'` predicate (`touchWalkHeartbeat` is `WHERE id=?`). A reaped-red walk can be overwritten by a late worker.
- **G12 – `sim-preview`/probe acquire per call** with no pooling; under Steel each preview is a billed session create (60/min cap on Launch).

---

## 3. Recovery (R1/R2)

### 3.1 What is persisted
`author_sessions` (`db.ts:900`+ ALTERs): `status` (running/stalled/needs_auth/resuming/crystallized/failed), `stall_reason`, `steps_json`, `checkpoint_json`, `last_beat_at`, `resumed_from`, `resumed_by`, `llm_calls`, `cost_usd`, `objective_verified`, `red_cause_json`, `updated_at`.
`AuthorCheckpoint` (`trails-author.ts:~380`; validity in `lib/author-checkpoint.ts`): `traj[]`, `history[]`, `stepIdx`, `llmCalls`, `costUsd`, `lastUrl` + optional counters. `isUsableCheckpoint` is the single rule.
**Browser information persisted: only `lastUrl`** (and `trail_runs.summary_json.browserKind`, `recordBrowserMinutes meta.browser`). **No** CDP URL, Steel session id, cookies, storage, or tab state **[V]**. This is also a security plus (§6).

### 3.2 Can a live browser be reconnected?
- **Today: no.** Resume (`authorTrail` `if (cp)` at `:777`) always acquires a *fresh* browser, `page.goto(cp.lastUrl)`, re-establishes `mint_link` session if configured, and `resumeLostSession` stalls with a clear message if the app bounced to login.
- **Steel could** reconnect a live session by `websocketUrl` (retrievable by id, same token) while within `timeout` **[D]** — but we do not store the id, the page may be mid-action, and `traj/history` correspond to a DOM state we can't prove. Recommendation: **do not reconnect to live browsers for author resume** in phase 1 (§5.8).

### 3.3 Dead browser, valid checkpoint
Author: `isBrowserGoneError(emsg) || isTransientSnapshotError` with `traj.length>0` → `stall("browser/page problem, run paused…")` → persists checkpoint → status `stalled` → `userFacingStallReason` says "browser closed unexpectedly… You can resume it." Resume claims and starts clean. **Verified correct and provider-agnostic.**
Walk: no checkpoint concept; `browserLost` → one retry on fresh browser from step 1 (`walkTrailWithBrowserRetry`, `resetWalkForRetry`) — **replays every step, including mutations** (§6.7).

### 3.4 Ownership fencing (R2)
- Single-writer rule: only `status='running'` rows accept worker writes (`buildAuthorSessionUpdate(..., fenced=true)` appends `AND status='running'`); `touchAuthorHeartbeat` same; `finishAuthorSession` batches child final write + prior `resuming→stalled/failed/consumed` in **one transaction**, each statement re-asserting `status='resuming' AND resumed_by=<child>` and child `running`.
- Claim: `claimResumeAndCreateChild` — one `db.batch`: prior `→resuming, resumed_by=child` only if `status IN (stalled,needs_auth)`, `updated_at>=ttl`, checkpoint present, `resumed_by IS NULL`, no live sibling child; then `INSERT child … WHERE EXISTS(claim)`. Failure ⇒ `ResumeConflictError`.
- Recovery: `recoverOrphanedResumeClaims` (boot + reaper tick) handles ghost claim (>5 min), failed child (transfer newer checkpoint), user-cancelled child.
- "Fence" is **row-status based, not token/generation based**. Because `running` is one-way, a stale worker that is fenced out cannot write — but it **keeps running its browser and model calls** (and spends money) until its own deadline; the fence only protects data. With Steel that is billed time.

### 3.5 Is a browser generation / lease needed?
**Yes, for the browser, not for the session data.** Data is already fenced. What is missing is: (a) a durable record "which browser belongs to which session/run/attempt on which process", so reaper/boot can *release* it; (b) a way for a fenced-out or cancelled worker to learn it lost ownership and tear down its browser promptly. Minimal design in §6.

---

## 4. Steel compatibility

Sources: steel.dev/docs/{integrations/puppeteer, sessions, sessions/lifecycle, sessions/timeouts, sessions/configuration, platform/limits, platform/pricing, control/cdp} **[D]**. The `docs.steel.dev/...` URLs 307 to `steel.dev/docs/...`.

| Topic | Steel behaviour [D] | Fit with current code |
|---|---|---|
| puppeteer-core | Officially supported: `puppeteer.connect({browserWSEndpoint: session.websocketUrl})`; do **not** `createBrowserContext()` (new context has no profile/cookies); reuse `browser.pages()[0]` | **Matches** `PuppeteerHandle.newPage` (uses `pages()[0]`). Our `connectUrl` appends `&apiKey=` — docs say the `websocketUrl` already carries a token, no key needed [A: still works; remove key from URL]. |
| Playwright | Not the documented path | Existing code bridges puppeteer→`connectOverCDP(resolvedWs)` because direct Playwright hangs (KLAVITYKLA-195/278). **Fragile**: `wsEndpoint()` may be an internal host; there is a second fallback to `connectUrl`. Any Playwright upgrade can regress. Needs a regression spike (§8). |
| Viewport | puppeteer.connect sets 800×600 default; Steel reapplies session `dimensions` (≤1920×1080; mobile ≥508×1074) | Code passes `defaultViewport:null` ✔. `TrailViewport` isMobile/width must map to `dimensions`/`deviceConfig` at create time; `setViewport`/`newContext` viewport mutation on a remote page [A] needs test. Playwright path `browser.newContext(contextOptions)` **creates a new context — docs warn new contexts start empty and unrecorded**; session recording & profile do not apply to it. |
| Create | `POST /v1/sessions`; options: `timeout` (default 300000, min 15000, caps: Launch 15 min / Scale 1 h / Ent 24 h), `inactivityTimeout`, `dimensions`, `deviceConfig`, `headless`, `useProxy`/`proxyUrl`, `solveCaptcha`, `blockAds`(default true), `sessionContext`, `persistProfile`/`profileId`, `metadata` (≤50 keys/8 KiB), `namespace`, `projectId`, `recording` (default true), `userAgent`. `concurrency` ignored. `region` **not in the config page** [A: code sends `region`; verify it is honoured or ignored]. | `createSteelSession` sends only `region`+`timeout`. Over-plan timeout ⇒ 400 `session_timeout_exceeded` (code clamps to 6h, **exceeds Launch 15 min / Scale 1 h**). |
| Response | `id`, `status` (live/released/failed), `websocketUrl`, `debugUrl`, `sessionViewerUrl`, `releaseReason` | Code reads `id`, `websocketUrl`, `region`. Unused: `debugUrl`/`sessionViewerUrl` (useful as evidence link), `releaseReason`. |
| Release | `POST release` idempotent ("already released" ok), 404 unknown; `releaseAll` | Our `release` swallows everything. Idempotence means retry-safe. |
| Disconnect | `browser.disconnect()` **does not end session**; browser keeps running; session lives to timeout unless released or browser exits | Current Playwright path: `browser.close()` on a CDP-connected browser closes the remote browser (→ session released with `browser_closed`) **plus** explicit release ✔. Puppeteer path: `disconnect()` then `release` ✔ (release is mandatory — **this is the key lifecycle risk**: a crash between connect and release leaves a billed session). |
| Retrieval/reconnect | `sessions.retrieve(id)` returns `websocketUrl`+token (list omits token); reconnect while `live`; state retained | Possible but not used (§3.2). Needed for a **reaper-side release-by-id** and for debugging, not for resume. |
| Timeouts | Hard `timeout` and optional `inactivityTimeout` set at create, **immutable**; expiry ⇒ released, `releaseReason` timeout/inactivity_timeout; CDP messages count as activity (screenshots via CDP count; `take_screenshot` command and `wait` don't) | Plan caps ≪ AutoSim needs: author drive default `AUTOSIM_MAX_MS`=300s ok; author budget/verification walk + `scaledWalkDeadlineMs` can exceed 15 min on Launch (§6.6). Because timeout is immutable, **cannot extend a long run** — must checkpoint + resume on a new session (R1/R2 already does this conceptually). |
| Limits | Launch: 10 concurrent, 15 min, 60 creates/min, 7 d retention. Scale: 100 / 1 h / 600 per min / 14 d. Ent: 1000+ / 24 h / ∞. Concurrency per **org** across projects → 429 `concurrency_limit_reached`; creates → 429 `rate_limited` + `retryAfterSeconds`; 402 `insufficient_funds`. $0.10/h (Launch), $0.08/h (Scale). | `acquireWalkBrowser` retries only on *transport*-looking errors; a 429 `BrowserLaunchError` text lacks those words ⇒ **no backoff honouring `retryAfterSeconds`**, and falls back to **local** (G8). Need typed errors. |
| Screenshots | CDP screenshots via puppeteer/Playwright work as normal (it is CDP) [A: spike; large JPEGs over WAN latency] | Author takes a screenshot per step; step-shot uploader is client-side ✔. |
| Downloads | Saved in the session `/files`; fetched via Files API [D: page not fetched in detail] | **No code today downloads files**; N/A until a Trail uses downloads. |
| Uploads | `DOM.setFileInputFiles` is **blocked outside `/files`** [D]; files go up via the Files API (≤500 MB) | **`setInputFiles(selector, localAbsPaths)` will fail remotely.** Needs provider hook `uploadFile(local)→remotePath`. Existing e2e `trails-author.upload-chatbot.e2e.test.ts` covers local only. |
| Recording/evidence | Session recording on by default, viewer after release; logs, traces, files retained 7/14 d; rrweb **NOT FOUND** | Klavity records its **own** evidence (screencast `RunRecorder`, rrweb `setupReplayCapture`, HAR, trace, step shots) client-side → provider-independent. Steel recording is a bonus (`sessionViewerUrl`) but is covered by the same retention/privacy review (§6.4). Our `startCdpScreencast` uses a CDP session on the Playwright page — works on remote; throughput [A]. |
| Local/private URLs | **NOT FOUND**; cloud browser cannot reach `px4mvp.local`/localhost/VPN hosts | Hard blocker for dev flows; §6.1. |
| Key hygiene | connect URL "holds a token… treat as secret" | `connectUrl` (with `apiKey=`) is held in memory only, but appears inside thrown error messages? `BrowserLaunchError` messages include `cdpBase` (not key) and the underlying `e.message` (puppeteer error text can contain the ws URL) [A: verify redaction]. `console.warn` prints `msg`. |

**Do not equate Steel persistence with checkpoints.** Steel `persistProfile/sessionContext` preserves cookies/storage, not the agent's `traj/history/llmCalls/cost` or app server-side state; a Steel session also dies at the plan's max duration. Keep R1/R2 checkpoints as the source of truth.

---

## 5. Proposed design

### 5.1 Provider interface (new `lib/browser/provider.ts`)

```ts
export type BrowserProviderId = "local" | "steel" | "cdp-remote"

export interface BrowserLease {          // one per acquired browser
  leaseId: string                        // uuid, our id
  provider: BrowserProviderId
  externalId: string | null              // Steel session id; local: pid
  generation: number                     // attempt generation (§5.5)
  region?: string
  viewerUrl?: string | null              // Steel sessionViewerUrl, evidence only
  startedAt: number
  expiresAt: number | null               // hard timeout
}

export interface AcquireRequest {
  purpose: "author" | "walk" | "preview" | "probe"
  ownerKind: "author_session" | "trail_run" | "ephemeral"
  ownerId: string | null
  projectId: string | null
  viewport?: TrailViewport | null
  budgetMs: number                       // provider timeout derived from the caller's REAL deadline
  headless?: boolean; launchArgs?: string[]
  needsFiles?: boolean                   // uploads
  needsPrivateNetwork?: boolean          // baseUrl not publicly resolvable
}

export interface ProviderBrowser {
  lease: BrowserLease
  /** Exactly one of these is populated; both are thin views of the same underlying browser. */
  asHandle(): BrowserHandle              // author/preview path (BrowserPage)
  asPlaywright(): import("playwright").Browser   // walk path
  health(): Promise<{ connected: boolean; rttMs?: number }>
  stageUpload?(localPath: string): Promise<string>   // remote path for setInputFiles
  close(reason: CloseReason): Promise<CloseResult>   // idempotent, bounded, never throws
}

export interface BrowserProvider {
  readonly id: BrowserProviderId
  canServe(req: AcquireRequest): { ok: true } | { ok: false; code: "private_network"|"over_plan_limit"|"disabled" }
  acquire(req: AcquireRequest, signal?: AbortSignal): Promise<ProviderBrowser>   // throws typed BrowserAcquireError
  releaseByLease(l: Pick<BrowserLease,"provider"|"externalId">): Promise<ReleaseResult>   // for reaper/boot, no live handle
}
```
Typed errors: `BrowserAcquireError{ code: "rate_limited"|"concurrency"|"insufficient_funds"|"timeout_exceeds_plan"|"connect_failed"|"startup_failed"|"private_network", retryAfterMs?, infra: boolean }`. `isInfraTransportError` stays for *mid-run* errors; acquire errors become typed instead of string-matched.

### 5.2 LocalBrowserProvider
Wraps today's code **unchanged in behaviour**: `PlaywrightHandle` (+watchdog) on Linux, `launchLocalPuppeteer` (+`killTree`) on Bun+Win, `openLocalPlaywrightBrowser` for walks. Lease `externalId = pid` (best effort). Adds: idempotent `close`, tree-kill on Linux too (`kill(-pgid)`), PID recorded for reaper.

### 5.3 SteelBrowserProvider
Extracts `createSteelSession` + `connectRemotePuppeteer` + `acquireRemotePlaywrightBrowser`. Changes vs today: sends `timeout = min(planMax, req.budgetMs + grace)` and `inactivityTimeout` (e.g. 120–180 s, **but** keep ≥ longest legitimate model call + step wait; screenshots/`wait` don't count — heartbeat via a cheap CDP command such as `Browser.getVersion` every 30 s), `metadata {leaseId, ownerKind, ownerId, projectId, host, env}` (≤8 KiB, **no secrets/URLs with tokens**), `namespace`, `dimensions/deviceConfig` from `TrailViewport`, `blockAds` explicit, `solveCaptcha:false`, `useProxy:false` unless configured. Never put the key in `connectUrl` (use returned token URL). Redacts `websocketUrl`/key from every error/log. Typed 4xx/5xx mapping. `close()` = `page/context close` → `browser.close()` (safeClose 5 s) → `release` with 3 retries + jitter → record `releaseReason` (`retrieve`) in lease row. `releaseByLease` = `release(id)` (idempotent).

### 5.4 BrowserManager (new `lib/browser/manager.ts`)
Single entry replacing `acquireBrowser`/`acquireWalkBrowser` call sites:
- Selects provider from flags + `canServe` (private-network check).
- Applies **bounded retry** (typed, honours `retryAfterMs`, absolute cap).
- Fallback policy is **explicit and per-purpose**: `onProviderFailure: "fail" | "fallback_local"`; default `fail` for author/preview, `fallback_local` only if `KLAV_BROWSER_FALLBACK=local` and `!needsPrivateNetwork`. Fallback emits a durable `browserKind` + warning in the run summary (already done as `local-fallback`).
- Owns the in-process **registry** of open leases (Map) + `closeAll(reason)` hook for `SIGTERM`/`SIGINT`/`beforeExit`, and a per-lease `AbortController` that fires on fence-loss/cancel (§5.6).
- Writes lease rows (§5.5), emits metrics (`browser_acquire_ms`, `browser_lease_active`, `browser_release_failed`).
- Backward-compatible shims `acquireBrowser(opts)`/`acquireWalkBrowser(opts)` delegate to the manager so existing DI seams/tests keep working.

### 5.5 Lease ownership & DB persistence
New table (additive, `CREATE TABLE IF NOT EXISTS` + indexes, same style as `db.ts` migrations; **not applied in this phase**):

```sql
CREATE TABLE IF NOT EXISTS browser_leases (
  id            TEXT PRIMARY KEY,                -- leaseId
  provider      TEXT NOT NULL,                   -- local|steel|cdp-remote
  external_id   TEXT,                            -- steel session id | pid
  owner_kind    TEXT NOT NULL,                   -- author_session|trail_run|ephemeral
  owner_id      TEXT,
  project_id    TEXT,
  process_id    TEXT NOT NULL,                   -- boot uuid of the Klavity process (+ slot/host)
  generation    INTEGER NOT NULL DEFAULT 1,
  status        TEXT NOT NULL,                   -- acquiring|active|releasing|released|release_failed|orphaned
  region        TEXT, viewer_url TEXT,
  acquired_at   INTEGER NOT NULL, last_beat_at INTEGER NOT NULL,
  expires_at    INTEGER, released_at INTEGER, release_reason TEXT, release_attempts INTEGER DEFAULT 0
);
CREATE INDEX browser_leases_owner_idx ON browser_leases(owner_kind, owner_id);
CREATE INDEX browser_leases_active_idx ON browser_leases(status, last_beat_at);
```
- **Generation**: `generation = (count of leases for this owner) + 1`; a worker passes its generation to every write-through; owner row keeps `current_lease_id` (new nullable column on `author_sessions` / `trail_runs`, or derive via query to avoid ALTERs on hot tables). A resume child is a *new owner* (new session id) so natural fencing already exists; the lease adds protection for walk retry (`walkTrailWithBrowserRetry` reuses `runId` — generation distinguishes attempt 1 from 2).
- **Heartbeat**: piggyback on existing `onHeartbeat`/`touchAuthorHeartbeat`/`touchWalkHeartbeat` (one more `UPDATE … WHERE id=? AND status='active'` or fold into the same statement) so no new timer.
- **No secrets stored**: no websocketUrl/token/API key; only ids. Steel can always re-`retrieve` with the key.
- **Fence rule**: lease write requires `status IN ('acquiring','active')`; reaper moves to `releasing/orphaned`.

### 5.6 Health checking
- Connect-time: `browser.isConnected()` + trivial `Browser.getVersion`/`page.evaluate("1")` with 3 s bound before returning the lease.
- Runtime: reuse existing signals (watchdog, `isInfraTransportError`, `browser.on("disconnected")`) → mark lease `orphaned`, abort the per-lease signal so the author/walk loop stalls (author) or marks `browserLost` (walk). Register `browser.on('disconnected')` (Playwright) / `'disconnected'` (puppeteer) — **not used today** **[V: grep showed only `isConnected()` polling in catch]**.
- Steel keepalive for `inactivityTimeout` (see 5.3).

### 5.7 Cleanup & reaper integration
- `trails-reaper.ts` tick gains `sweepOrphanedLeases(c, providers)`: `status IN (active,releasing,release_failed) AND (last_beat_at < now-STALE OR process_id != current-boot OR owner row no longer running)` → `provider.releaseByLease` (idempotent) → `released/release_failed++`. Boot sweep does the same for leases whose `process_id` ≠ this boot — **only for leases proven old (heartbeat stale)** to stay blue/green-safe (same reasoning as `endRunningAuthorSessions`).
- Local provider: reaper can only kill by recorded pid **if** `process_id` matches this host and pid start-time matches (avoid PID reuse; **never** kill by command pattern — see user rule). Otherwise log `orphaned_local`.
- Graceful shutdown: `SIGTERM`/`SIGINT` → `manager.closeAll("shutdown")` bounded 5 s, then flip active leases' owners to existing stalled flow (sweeps already do that on next boot).
- Steel safety net: one-time `releaseAll` is **not** safe (org key releases every project's sessions) — never use; use per-id release with `metadata.leaseId`/`namespace` filtering via `sessions.list`.

### 5.8 Authoring / runner / replay integration
- **Author** (`authorTrail`): replace `acquireBrowser` with `manager.acquire({purpose:"author", ownerId: sessionId, budgetMs: driveDeadlineMs+…})` (the `sessionId` is not currently passed into `authorTrail`; add `opts.leaseOwner`). Move `closeHandle()` to *before* checkpoint/crystallize in `stall()` (G2). Subscribe to the lease abort signal alongside `opts.abortSignal`. Uploads: wrap `fileResolver` through `stageUpload`.
- **Runner** (`walkTrail`): `bh` becomes a `ProviderBrowser.asPlaywright()`; `bh.close(reason)` in `finally` unchanged in position; `browserKind` ← `lease.provider+region`; add `leaseId` + `viewerUrl` to `summary_json`. Fix G7 by passing `budgetMs = scaled deadline + teardown`.
- **Replay**: walks with `replay:true` use the same path (rrweb capture is client-side). Mutating steps → §6.7 policy (no auto-retry of an infra drop after a mutating step unless the Trail is flagged idempotent).
- **Node walk-worker**: stays Bun+Win only; pass `KLAV_BROWSER_PROVIDER` through env; parent kill → tree-kill (G4); worker registers its lease with `process_id` of the worker so the reaper can release.
- **Resume**: unchanged data model; new browser per resume with generation+1. If the previous attempt's lease is still `active` (stale worker) the resume claim path calls `manager.revoke(oldLeaseId)` best-effort (release) — optional hardening.
- **Cancel**: add DB-backed cancel flag (`author_sessions.cancel_requested_at`, or reuse a status transition) polled at heartbeat so cross-slot cancel works (G3); until then document the limitation.

### 5.9 Feature flags / rollout
| Flag | Default | Meaning |
|---|---|---|
| `KLAV_BROWSER_PROVIDER` | `local` | `local` \| `steel` \| `auto` (auto = steel if `canServe`, else local) |
| `KLAV_BROWSER_PROVIDER_AUTHOR` / `_WALK` / `_PREVIEW` | inherit | per-purpose override |
| `KLAV_BROWSER_FALLBACK` | `none` | `local` re-enables today's fallback |
| `KLAV_BROWSER_LEASES` | `0` | write `browser_leases` (shadow mode first) |
| `KLAV_BROWSER_REAPER` | `0` | enable lease sweeper (log-only → enforce) |
| Existing `AUTOSIM_CDP_URL`/`STEEL_API_KEY`/`AUTOSIM_CDP_NO_FALLBACK` | honoured as legacy aliases | mapped to the new flags at boot, log a deprecation |
Rollout: (1) refactor behind local-only, byte-identical; (2) shadow leases on local; (3) Steel on **dev + non-sensitive project allowlist** (`KLAV_BROWSER_STEEL_PROJECTS`) author only; (4) walks; (5) default-on per plan. Rollback = flip flag, in-flight leases drain/reap.

---

## 6. Risk analysis

1. **Local/dev URLs**. Steel cannot reach `px4mvp.local`, `localhost`, VPN/staging hosts [D: not documented; physically true]. `canServe` must reject `needsPrivateNetwork` (derive from `req.baseUrl` host: private IP, `.local`, no public DNS, `localhost`) and fall to local with an explicit reason; **never** silently "succeed" with an error page crystallised as a Trail. Options (later): Steel tunnels/self-host, or customer-allowlisted public staging. **Unresolved question.**
2. **SSRF**. Author/walk navigate to project-controlled `baseUrl`; locally that can hit the *server's* internal network (existing `isSafeUrl` guard for previews; authoring is trusted-project). Steel moves the blast radius off our network — improvement — but a Klavity-side check is still needed so a project cannot point Steel at metadata/private ranges that *Steel's* egress might reach. Reuse `isSafeUrl` + `guardNavigations` for Steel purposes; DNS-rebinding between check and navigation remains (already noted for previews).
3. **Secrets**. `STEEL_API_KEY` env-only; never in DB; redact `websocketUrl`/`apiKey=` from `BrowserLaunchError` messages, `console.warn`, `summary_json.error`, and anything under `stall_reason` (user-visible; `userFacingStallReason` strips only known patterns). Today's `connectUrl` embeds the key as `&apiKey=` and puppeteer errors can echo the endpoint **[A]** → add redaction test. `metadata` must not contain credentials; **test-account passwords are typed into the remote browser** (`fill(..., sensitive)`) → they transit Steel and appear in Steel recordings/logs (`recording:true` default) → set `recording:false` for author/credentialed runs, or accept and document. Highest-sensitivity item.
4. **Data location/retention**. Steel retains recordings, logs, files 7/14 days by plan [D]; page content, screenshots, any customer PII shown in the app leave our infra. Needs DPA/regions review (`iad`/`lax` US only), per-project opt-in, and an off-switch (`recording:false`, `namespace` per account). Klavity's own S3 evidence retention is separate.
5. **Limits & cost**. Launch: 10 concurrent/org, 60 creates/min; Scale 100/600. Our pool default `KLAV_WALK_CONCURRENCY=1` keeps us far below, but previews/probes each create a session. Cost $0.08–0.10/h; leaked sessions bill until `timeout` (≤ our computed budget). `recordBrowserMinutes` already meters wall-clock; add `provider` dimension.
6. **Long runs vs plan timeout**. Hard `timeout` caps: 15 min (Launch), 1 h (Scale); immutable, cannot be extended. Author drive default 300 s OK; `AUTOSIM_MAX_MS`/budget caps + verification walk (`VERIFY_WALK_DEADLINE_MS`, `scaledWalkDeadlineMs(…)×2`) can exceed 15 min. Today's `Math.min(6h,…)` clamp **would 400** on Launch. Design: clamp to plan max from config; when a drive nears expiry, **checkpoint → close → resume on a fresh session** (reuse R1 machinery) instead of hitting a dead socket. Mid-expiry CDP drop is handled by the existing browser-gone → stall path.
7. **Release failure / duplicates**. Release errors swallowed (G6). Duplicates: (a) retry in `acquireWalkBrowser` can create a session whose `acquire` promise timed out client-side (`withAcquireTimeout` abandons the pending connect — the **abandoned acquire may still complete and leak a session**, and `createSteelSession` has no handle to release it) **[V: `withAcquireTimeout` only rejects]**; (b) server restart mid-run leaves a live session while the boot sweep marks the run red/stalled, and the user may resume → second session (fine) while first still bills; (c) blue/green: both slots can create sessions. Mitigations: lease row written *before* the network create (`status=acquiring`, idempotency key in `metadata`), abandoned-acquire cleanup via `AbortSignal`, reaper release by `metadata.leaseId`.
8. **Replay mutations & business data**. Replays re-execute recorded click/type/submit steps against real systems. Local and Steel behave the same, **but** (i) `walkTrailWithBrowserRetry` re-runs the *entire* trail after a browser loss (`resetWalkForRetry`) → duplicate creates/payments if the first attempt got partway; (ii) Steel's higher drop rate / timeouts increase the retry frequency; (iii) `proactive verify` etc. already issue live saves. Recommend: record per-step `mutating` flag (steps with submit/commit exist in author logic: `prevActionWasCommit`), and **refuse infra-retry/replay-from-start once a mutating step has executed**, surfacing "needs human decision". Also never `persistProfile`/shared `profileId` across customers.
9. **Fallback-to-local masking**. Default fallback (G8) can run a customer flow from the Klavity server's network/identity unexpectedly, and hides Steel outages from alerting except for a log line. Make it explicit/off by default.
10. **Playwright↔Steel bridge fragility** (Section 4) — upstream changes in either can recreate the "connectOverCDP hang" class; needs a canary test hitting Steel in CI-nightly with a real key.
11. **Cancel/zombie spend**. Cooperative cancel + same-process only (G3) plus fenced-out workers continuing to run (§3.4) leave billed sessions and LLM spend.
12. **Scope risk**: touching the author loop (2.2 k lines) and runner (2 k lines) — mitigate with the seam/DI approach and no logic changes inside loops except lifecycle edges.

### Unresolved questions (need owner decisions)
1. Which plan/tier (Launch 15 min vs Scale 1 h) and which Steel org/project/namespace layout?
2. Is recording acceptable for credentialed runs? Data residency/DPA approval?
3. How should dev flows against `px4mvp.local` work — keep local only, or invest in tunnels/self-hosted Steel?
4. Do we accept fallback-to-local on Steel failure in prod (today's default)?
5. Is the Windows+Bun dev path in scope for Steel (author via puppeteer works; walks go through the Node worker)? 
6. Are blue/green deploys running two processes against one Turso DB permanently (affects leases/fencing/G10)?
7. Does `region` actually get honoured by `/v1/sessions` (not on the documented config page)?
8. Should walk retry-after-browser-loss be disabled for mutating Trails (behaviour change)?

---

## 7. File-by-file implementation plan (for later approval; nothing started)

| File | Change |
|---|---|
| `lib/browser/provider.ts` (new) | Interfaces/types/errors (§5.1). |
| `lib/browser/local-provider.ts` (new) | Move/wrap `PlaywrightHandle`, `launchLocalPuppeteer`, `openLocalPlaywrightBrowser`, `launchLocalChromium`, watchdog, tree-kill. Idempotent close. |
| `lib/browser/steel-provider.ts` (new) | Move `createSteelSession`, `connectRemotePuppeteer`, bridge; typed errors; redaction; metadata; inactivity keepalive; release retry. |
| `lib/browser/manager.ts` (new) | Provider selection, retry, fallback policy, registry, shutdown hook, lease writes. |
| `lib/trails-browser-page.ts` | Keep `BrowserPage`, `PlaywrightPage`, `PuppeteerPage`, selectors; reduce `acquireBrowser`/`acquireWalkBrowser`/`acquirePlaywrightBrowser` to thin wrappers over manager (keep exports + DI types so existing tests compile). Add `disconnected` listeners. |
| `lib/trails-author.ts` | Pass owner/lease info; reorder `stall()` so `closeHandle()` precedes `crystallize` (G2); lease-abort signal; upload staging; idempotent `closeHandle`. |
| `lib/trails-runner.ts` | `bh` via manager; `budgetMs` from scaled deadline; summary `leaseId/browserKind/viewerUrl`; mutating-step guard for infra retry (separate approved change). |
| `lib/walk-node-bridge.ts`, `lib/walk-worker.ts` | Tree-kill on hard stop (G4); env pass-through; worker closes manager on `abort`. |
| `lib/db.ts` | Add `browser_leases` table + `sweepOrphanedLeases`; extend boot sweep; (optional) fence `touchWalkHeartbeat`/`finishWalk` with `status='running'` (G11); (optional) cancel-flag column. |
| `lib/trails-reaper.ts` | Add lease sweep to `tick`. |
| `server.ts` | `SIGTERM/SIGINT` → `manager.closeAll`; DB-backed cancel check; expose provider kind in author/run status; `/api/health/busy` include active leases. |
| `lib/sim-preview.ts`, `lib/autosim-auth-probe.ts` | Use manager `purpose` values; no logic change. |
| `lib/trails-share.ts` | G9: close browser on timeout (`deadline` handler calls `browser.close()`). Independent small fix. |
| `docs/steel-remote-browser.md` | Rewrite for provider flags; document plan limits and data handling. |
| `package.json` | No new deps required (`steel-sdk` optional; raw `fetch` already used). |

## 8. Test plan & acceptance criteria

**Existing tests to keep green** (all hermetic): `trails-browser-page.test.ts`, `trails-browser-page-bun-win.test.ts`, `trails-walk-browser-retry.test.ts`, `trails-browser.test.ts`, `trails-author-loop-recovery.test.ts`, `trails-author-resume.test.ts`, `trails-resume-claim.test.ts`, `trails-resume-race.test.ts` (+worker), `trails-checkpoint-validity.test.ts`, `trails-resumability.test.ts`, `trails-reaper.test.ts`, `server.trails-author.route.test.ts`, `test-spawn-guard.test.ts`, `trails-runner-deadline.test.ts`, `sim-preview-ssrf-redirect.real.test.ts`.

**New tests**
1. Unit: provider selection matrix (flags × purpose × private-URL); typed error mapping (429/402/400/5xx); retry honours `retryAfterMs`; fallback policy; redaction of key/`websocketUrl` in errors/logs.
2. Fake-provider lifecycle: acquire→close idempotent; close during acquire (abandoned acquire releases); `closeAll` on shutdown; double close; close hung (`safeClose` timeout).
3. Author: `stall()` closes browser **before** crystallize (spy ordering); browser-gone → stalled+resumable with fake provider; cancel closes lease; fenced-out worker aborts its lease.
4. Lease/DB: insert/heartbeat/fence; reaper releases stale/orphaned leases, ignores fresh leases of another process (blue/green), idempotent on repeat; `release_failed` retried with cap.
5. Walk: infra drop → single retry; **no retry after mutating step** (when implemented); `summary.browserKind/leaseId`.
6. Windows: node-worker hard-stop tree kill (uses `test-spawn-guard` pattern; kill by exact PIDs only).
7. Gated integration (real key, nightly, never default): create/connect/screenshot/upload via Files API/release; verify `releaseReason`, 15-min cap behaviour, reconnect-by-id, `inactivityTimeout`, `region`, viewport/`isMobile`, Playwright bridge still attaches.
8. Regression for G9 (PDF timeout closes browser).

**Acceptance criteria**
- `KLAV_BROWSER_PROVIDER=local` (default): all existing tests pass; no behavioural diff (same `kind` strings, same fallbacks off).
- No path in §2.3 leaves an `active` lease > `STALE` after process death once reaper enabled (verified by kill-test on dev, exact PIDs).
- Every Steel session created is released or has a lease row proving why not; zero sessions live > its `timeout` in a 24 h soak (checked via `sessions.list` + metadata).
- Cancel (same-slot) closes browser < 10 s; cross-slot cancel works via DB flag (if included).
- No secret/URL token in logs, `stall_reason`, `summary_json`, or lease rows (grep test).
- Resume after browser death reproduces today's R1/R2 outcomes for both providers.
- Private-URL Trail on Steel is rejected with an actionable message (never a green/red verdict).

## 9. Recommended implementation order
1. **Independent hygiene fixes (small, local-only, no flags):** G9 (PDF), G5 (`PuppeteerHandle` idempotent close + watchdog), G2 (`stall()` closes browser first), G4 (tree-kill walk worker), `SIGTERM` handler closing the current handles. Each has its own test.
2. Introduce `provider.ts` + `LocalBrowserProvider` + `BrowserManager` as a pure refactor behind existing exports (byte-identical behaviour).
3. Typed acquire errors + secret redaction; `disconnected` listeners; health check.
4. `browser_leases` table + shadow writes + heartbeat piggyback (flag `KLAV_BROWSER_LEASES`).
5. Reaper/boot lease sweep (log-only → enforce).
6. `SteelBrowserProvider` extraction with correct timeout/inactivity/metadata, `canServe` private-network gate, upload staging, recording policy; no default change.
7. Author-on-Steel for dev/allowlist projects; soak.
8. Walks/replay on Steel; mutating-step retry guard; plan-limit-aware timeout + checkpoint-rollover.
9. DB-backed cross-slot cancel; fence `finishWalk`/`touchWalkHeartbeat` (G10/G11).
10. Flip defaults per plan/tier; rewrite docs.

---

## Appendix — verified vs assumed

**Verified in code:** all `[V]` items above, notably: `acquireBrowser`/`acquireWalkBrowser`/`createSteelSession` logic and timeouts; absence of SIGTERM handler and of any browser/lease persistence; reaper/boot sweeps operate on DB rows only; R2 fencing statements and claim transaction; PDF race leak; `withAcquireTimeout` abandonment; `PuppeteerHandle` has no watchdog/closed flag; walk-worker non-tree kill.
**From docs, not exercised:** all `[D]` items. **Assumptions to spike before building:** `region` param honoured; `wsEndpoint()` reachability for the Playwright bridge under current Steel; `setViewport`/`newContext` viewport on remote; CDP screencast throughput; whether puppeteer errors echo the ws URL; inactivity semantics with CDP keepalive; Steel Files API upload flow with `setInputFiles`.

*Not examined in depth (time-boxed):* `lib/trails-live-watch.ts`, `trails-recording.ts` frame transport over WAN, `trails-attachments.ts` internals, and the ~150 e2e tests that spawn servers/Chromium.

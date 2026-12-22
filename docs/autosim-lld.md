# AutoSim — Low-Level Design

Scope: `prototype/` (Bun server, libSQL). Source of truth is the code; file/function names below are real. Items marked **(not verified)** were not read line-by-line.

## 1. What AutoSim is

An AI drives a real browser against a target site to **author** a test flow (a *Trail*) from a plain-English objective. The Trail is stored as steps with selectors. A **Walk** (verification run, also used for re-runs and schedules) replays the Trail deterministically and heals drifted selectors. Verdicts: green / amber (passed with heals) / red.

```
 Wizard (UI) ──POST /api/trails/author──► Author session (running)
                                              │  Puppeteer + LLM loop         lib/trails-author.ts
                                              ▼
                                   trajectory (steps + fingerprints + selectors)
                                              │  crystallize()                lib/trails-crystallize.ts
                                              ▼
                       Trail + trail_steps + locator_cache  (DB, status draft)
                                              │  verification Walk            lib/trails-runner.ts
                                              ▼
                       trail_runs + run_steps + findings  ──► judge / report / share
                                              ▲
            scheduler (cron) / manual "Run" / webhook trigger ─┘
```

## 2. Components

| Layer | Module | Responsibility |
|---|---|---|
| API | `server.ts` (`/api/trails/*`) | auth, project scoping, quota/plan gates, session + walk control |
| Author loop | `lib/trails-author.ts` (`authorTrail`, `runAuthorNow`) | observe → LLM decides → act → verify, checkpointing, stall/resume |
| Author model | `lib/trails-author-model.ts` | prompts (`AUTHOR_SYS`, `VERIFY_SYS`), action parsing, model routing (cheap "lite" model for simple steps, vision fallback) |
| Browser seam | `lib/trails-browser-page.ts` | Puppeteer adapter: snapshot (element refs), click/fill/select, `fingerprint`, `stableSelector`, `targetCheck`, `fieldValue`, `isChecked` |
| Crystallize | `lib/trails-crystallize.ts` | trajectory → `trails` + `trail_steps` + seeded `locator_cache`; transient-network retry |
| Replay engine | `lib/trails-runner.ts` (`walkTrail`, `resolveTarget`) | Playwright replay, 3-tier healing, per-step retry, evidence, heartbeat |
| Concurrency | `lib/trails-browser.ts` | walk pool (`KLAV_WALK_CONCURRENCY`, default 1), per-project round-robin queue (`KLAV_WALK_QUEUE`, default 10), author slot, PDF slot, cancel signals |
| Judge / vision | `lib/trails-judge.ts`, `lib/trails-vision.ts` | persona judges a walk; vision model resolves a target by screenshot |
| Scheduling | `lib/trails-scheduler.ts` | 5-field cron + IANA tz, `tickScheduler`, retry queue |
| Recovery | `lib/trails-reaper.ts` | every 60s sweeps `trail_runs` and `author_sessions` with a stale heartbeat (default 3 min) |
| Output | `trails-report.ts`, `trails-share.ts`, `trails-har.ts`, `trails-recording.ts`, `trails-walk-evidence.ts` | PDF, expiring share tokens, HAR, rrweb replay, screenshots (S3) |

## 3. Data model (`lib/db.ts`)

- `author_sessions(id, project_id, name, objective, base_url, test_account, status, steps_json, stall_reason, trail_id, verification_run_id, verification_verdict, llm_calls, cost_usd, objective_verified, resumed_by, judge_persona_id, created_at, updated_at)` — status: `running | crystallized | stalled | failed` (+ needs-auth resume path).
- `trails(id, project_id, name, intent, base_url, viewport_json, author_kind, status, objective_verified, …)` plus schedule/tz, judge persona, source sim, environments. Status draft → active via approve.
- `trail_steps(id, trail_id, project_id, idx, action, action_value, target_json, checkpoint_json, timeout_ms)`. `target_json` is a **Fingerprint** only (role, accessibleName, text, testId, domPath, bbox, screenshotKey, inputType, allToggle).
- `locator_cache(project_id, step_id UNIQUE, trail_id, cache_key, resolved_selector, fingerprint_json, confidence, source)` — one row per step; the selector actually used on replay. Source `crystallize`, later updated by heals.
- `trail_runs(id, trail_id, trigger, status, llm_calls, summary_json, started_at, finished_at, paused_secret_key)`; `run_steps(run_id, step_id, idx, tier, verdict, confidence, diagnosis, healed, evidence_json)`; `findings`; `walk_share_tokens(token_hash, run_id, expires_at)`; `trail_modules` / `trail_module_steps` (reusable step groups).
- Types: `Tier = cache | candidate | vision | none`; `Verdict = green | amber | red | skip`; `FailureKind = crash | regression`.

## 4. Authoring path (low level)

1. **Create** — `POST /api/trails/author` validates plan/quota, uploads (`/author/attachments`), inserts `author_sessions` (`createAuthorSession`), then `runAuthorNow` takes an **author slot** (`withAuthorSlot`) and calls `authorTrail`.
2. **Loop** (`authorTrail`, ≤ `AUTOSIM_MAX_STEPS`=40, ≤ `AUTOSIM_MAX_COST_USD`=0.15, ≤ `AUTOSIM_MAX_MS`=300 s default):
   - snapshot page → element list with refs (`snapshotPatiently`, 4 rounds ~15 s then throws).
   - `buildAuthorMessages` → model returns one action (`parseAuthorAction`): navigate, click, fill, select, upload, assert, done…
   - **Guards** before acting: `targetCheck` (does the element match the model's label; rejects select-all for "1st check box"), already-filled field skip (`fieldValue`), checkbox state (`isChecked`) so a toggle is not re-clicked, repeat/loop detection, role-word selectors (`heading:`, `link:`, `button:`).
   - Act through the seam, then `fingerprint(el)` and `stableSelector(el)` produce the step's target.
   - `saveStep` checkpoints to `steps_json` (swallows timeouts and transient network errors).
   - Heartbeat is **progress-based**; a **step watchdog** gives each stage an allowance, names where it is stuck and closes the browser; `bounded(promise, ms, what)` wraps awaits.
3. **Objective check** — `ObjectiveVerifier` (`VERIFY_SYS`) decides `objective_verified`.
4. **Crystallize** — heartbeat, then `crystallize(projectId, traj, onProgress)`: `createTrail`, then per step `addTrailStep` and (if it has a selector) `upsertLocatorCache`, each in `retryTransient` (4 tries, 500 ms × attempt backoff; matches socket closed / ECONNRESET / fetch failed / 502-504…). Trail left in `draft`.
5. **Failure handling** — outer catch: transient network error with steps already taken and no abort ⇒ **stall** ("Resume to continue from last checkpoint"); anything else ⇒ `failed`. Cancel: `POST …/cancel` aborts at the next step boundary. Resume: `POST …/resume` restarts from the checkpoint. `GET /author/stalled` lists resumable sessions.
6. **Hand-off** — session gets `trail_id`; a verification Walk starts; `verification_run_id` / `verification_verdict` are written back to the session.

### Selector generation — `stableSelectorBody` (browser-side)
Priority: `#id` → `data-testid` → `name` → `aria-label` → `placeholder` → input `type` → last-resort path. Last-resort path = **shortest unique suffix** of the ancestor chain (≥ 2 segments, `tag:nth-of-type(n)`), anchored at nearest unique-id ancestor or `body` only if no shorter suffix is unique; must match exactly 1 element or returns null. Known weakness: positional segments (`li:nth-of-type(13)>a`) drift when lists change.

## 5. Replay path (`walkTrail`)

1. `POST /api/trails/:id/walk` (or scheduler/trigger) → `withWalkSlot` (global pool + per-project queue; 409 if the project already has one running).
2. Browser via `acquireBrowser`: **Steel** over CDP when `AUTOSIM_CDP_URL`/Steel key is configured (bounded jittered retry), else/after failure **`local-fallback`** Chromium. `browserKind` (`local`, `steel:<region>`, `cdp-remote`, `local-fallback`) is recorded on the walk. `walkTrailWithBrowserRetry` retries once if the browser dies mid-walk.
3. Per step (heartbeat at the top of each step; deadline scaled by step count, `scaledWalkDeadlineMs`; `withStepRetry` 2 retries, 500 ms backoff):
   - **Resolve target** (`resolveTarget`):
     1. **cache** — `locator_cache.resolved_selector`, plus `roleConsistent` check.
     2. **candidate** (heal) — role+name → text → testid → fingerprint `domPath`; persisted back to `locator_cache` (`healed=true`).
     3. **vision** — screenshot + LLM (`trails-vision`, gate 0.9). Slowest (observed ~90 s).
     4. none ⇒ red.
   - Execute action; run checkpoint/assert; capture screenshot (upload queue), HAR/rrweb, evidence JSON (`durationMs`, `fromSelector`, `toSelector`).
   - Write `run_steps` row: tier, verdict, healed.
4. **Verdict**: any red ⇒ red (tagged `crash` vs `regression`); else any heal ⇒ amber; else green. Red classification via `classifyRedCause` / `FailureClass`.
5. **Post-walk**: findings (dedup, severity, gate → queue / connector file), optional persona judge, red-alert, report PDF, share links, retention sweep.
6. **Secrets**: login values come from stored test accounts (`trails-creds.ts`) server-side; a missing secret pauses the walk (`paused_secret_key`, `POST …/resume`).

## 6. API surface (`/api/trails/…`, project-scoped)

Author: `POST /author`, `POST /author/attachments`, `GET /author/active`, `GET /author/stalled`, `GET /author/:id`, `POST /author/:id/cancel|resume`, `GET /author/:id/live` (SSE), `GET /author/:id/steps/:n/screenshot`.
Trail: `PATCH /:id` (rename/pause/schedule/archive), `POST /:id/approve`, `GET|reorder|PATCH|DELETE /:id/steps…`, `PATCH /:id/judge-persona`, `POST /:id/walk`, `GET /:id/runs`.
Walk: `GET /walks`, `GET /walks/:id`, `/progress`, `/live`, `/replay`, `/recording`, `/report.pdf`, `POST /:id/cancel|resume|judge|findings|share`.
Misc: `GET /dashboard`, `GET /trends`, findings `file|dismiss`.

## 7. Concurrency, limits, resilience

- Pools: walks `KLAV_WALK_CONCURRENCY` (1), queue `KLAV_WALK_QUEUE` (10), per-project round-robin; separate author and PDF admission.
- Budgets: 40 steps / $0.15 / 300 s authoring; walk deadline scales with step count.
- Liveness: heartbeats on both entities; reaper (60 s tick, 3 min stale window) marks crashed runs.
- Network: DB writes in crystallize retried; transient errors stall instead of fail; replay browser-loss retry.
- Isolation: every query takes `projectId` first; share tokens stored as sha256 only.

## 8. Known gaps (from live runs on dev)

1. Positional last-resort selectors for list/sidebar links drift ⇒ amber (v17: step 14). Direction: prefer role+accessible-name/text selectors for links and buttons that have visible text.
2. Company-row selector `tr:nth-of-type(2)>td…` is positional; tie to row text.
3. Hung snapshot throws after ~60 s and fails the run; proposal: wait 2–3 min with heartbeats, then stall with Resume.
4. A re-click of the final link adds redundant steps.
5. Steel unreachable from dev ⇒ always `local-fallback`; one cache-tier step took ~90 s with no heal (cause unknown, no server log access).
6. Each authoring + replay run completes real records on the shared QA site (side-effecting by design).

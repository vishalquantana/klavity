# AutoSims R6 — Production readiness and stability closure

Branch `Balaji_autosim-demo-stability` (HEAD `c681dda3`, nothing committed; all R1–R6 work is uncommitted in the working tree). R6 changed **no source code and
no schema**: it is analysis, a baseline comparison and this document. Evidence for R3–R5 is in `autosims-r3-replay-audit.md`, `autosims-r4-recovery-audit.md`,
`autosims-r5-safety-audit.md`.

## 1. Architecture summary (R1–R5)

| Layer | What it does |
|---|---|
| Provider policy (`steel-provider.ts`) | `KLAV_ENV` decides Local / Dev / Production. Steel is required everywhere; local Chromium is a Local-only opt-in; Dev/Production refuse loopback endpoints. Fails closed with a message, never silently falls back. |
| Authoring + checkpoints (R1/R2) | Authoring runs hold a checkpoint; a stalled/failed session with a usable checkpoint is resumable; resume claims are transactional (`resuming` prior + child) with orphan recovery. |
| Replay (R3) | Stateless: every attempt re-derives each mutation chain's state from the live app (record-identity precheck). Step outcomes: `executed / skipped_already_done / failed / blocked_uncertain`. Aggregate evidence never proves completion. |
| Recovery (R4) | Browser-loss retry keeps the first attempt's history; an interrupted mutation click is `blocked_uncertain`; resumed-session carried-over steps are not "executed". |
| Mutation safety + worker recovery (R5) | A dropped browser during a click is never reported as success (F8 fix); dead workers end the row in seconds with the true cause, recorded outcomes and "in-flight step unknown"; reaper is idempotent, race-safe, fenced; boot sweep protects fresh heartbeats; independent 20 s heartbeat. |

## 2. Boot-sweep first-beat race — decision

**Facts.** `startWalk` inserts `last_beat_at = NULL`; the first beat is written at the first step (after browser acquisition, seconds). The boot sweep
(`sweepOrphanedWalks`) ends every `running` row whose beat is NULL or stale. The periodic reaper ends NULL-beat rows only after the 3-minute window.
**Race.** In a blue/green deployment, slot B's boot sweep can end slot A's brand-new walk during A's first seconds (NULL beat, genuinely alive). Real but narrow
(a walk must start in the seconds before the other slot boots) and the loss is a red run with the honest "server restart" reason, not data corruption.

**Options evaluated**
1. *Beat at creation* (`startWalk` inserts `last_beat_at = started_at`; same statement, so creation and liveness init are atomic). Closes the window completely,
   no schema change, no behaviour change for live walks. Cost: a walk orphaned *within 3 min of creation* by a **same-slot** restart is left to the periodic reaper
   (≤ 3 min + 60 s) instead of being cleared at boot. Existing tests `sweepOrphanedWalks: running walks become red…` model "previous process's walk" with a freshly started,
   never-beat row; with option 1 that row is fresh, so those tests would need the row aged (`last_beat_at` set stale) to express the same intent.
2. *Boot sweep spares NULL-beat rows younger than the window* (`started_at`-based). Same effect, no insert change, same test impact.
3. *Owner id column.* Exact, but a schema change (section 3).
4. *Do nothing, document.* Zero risk to existing semantics.

**Recommendation: option 1** (or 2), made together with the test updates it implies, because it is the only change that is exact for the other slot, needs no
migration, and does not weaken live-worker protection (it strengthens it). It is **not implemented**: it alters recovery semantics (same-slot restart orphan
cleanup waits up to ~4 min) and requires editing two existing tests, which I will not do without approval ("don't change semantics merely to satisfy tests";
here the semantic change is deliberate and should be your call). **Status: accepted with documented risk** until approved. Mitigations today: the narrow window,
and the red result carries an accurate reason and is simply re-run (replay is idempotent).

## 3. Worker ownership assessment

**Guarantees today**
- A row ends only through one `UPDATE … WHERE status='running' AND <liveness>`; finished / already-ended rows are never touched; the original reason is never overwritten.
- Heartbeat writes are fenced (`AND status='running'`), so a reaped walk's stale worker cannot revive it. A 20 s timer keeps a live walk fresh through a long single step.
- A fresh heartbeat protects a walk from the stale reaper and from another slot's boot sweep (measured with a real live worker, WD2). Authoring sessions use the same rule.
- Worker death seen by the parent ends the row in seconds with `worker_killed` / `worker_crashed`.

**Remaining races (all heartbeat-based, no owner)**
1. First-beat window (section 2).
2. A live worker silent for > 3 min (event loop wedged, laptop sleep, paused container) is ended while alive; its late `finishWalk` is **unfenced** and will overwrite the
   reaper's red with the real verdict (truth wins, but the UI briefly showed a false "stale"). Clock skew between slots larger than the window has the same effect.
3. Two processes can both believe they own a row; nothing records which one. Only matters for diagnostics today (only the parent that started the walk finalizes it normally).
4. Replay slot (`withWalkSlot`) is per process, so two slots can run two walks of one project concurrently; mutation safety then rests on the record-identity precheck, not on exclusion.

**Is an explicit owner id necessary?** Not for correctness of current behaviour; it would make cross-slot protection exact (races 1–3) and enable
"only the owner may finalize". **Cost:** `ALTER TABLE trail_runs ADD COLUMN owner_id TEXT` (nullable; the repo's existing `needCol` pattern makes it additive and idempotent), written at
`startWalk`, compared in the reaper/boot sweep, `NULL` = legacy row treated as today. Backward compatible with old processes during blue/green (they ignore the column; their rows have
NULL and keep today's semantics). **A migration — not introduced; needs approval.** Not a release blocker; recommended hardening.

## 4. Tier-2 vision test — classified: baseline / environment limitation, not a regression

`trails-trigger.e2e.test.ts` › "regression demo trail → production Tier-2 vision runs and records a grounded finding".

| Tree | Result |
|---|---|
| Pristine `origin/Dev` (`4678cbad`, exported with `git archive` to a temp dir; no git state touched) | **fails**: `visionCalls` expected 1, received 0 |
| Pristine branch HEAD `c681dda3` (same method) | **fails**, identical |
| Current working tree (R1–R5 changes) | **fails**, identical |

Same 2 other tests in the file pass in all three. **Cause (verified):** on bun + Windows `shouldUseNodeWalkWorker()` is true, so the replay runs in a separate Node process.
The test stubs `globalThis.fetch` in the *test* process, but the vision call (`trails-vision.ts`, hard-coded `https://openrouter.ai/…`) happens inside the worker, so the stub is
never hit. With `AUTOSIM_NODE_WALK=0` (in-process walk) the walk cannot run at all under bun on Windows ("walk did not finish"). On Linux (CI and the deployed boxes) the walk is in-process
and the mock applies; CI additionally excludes `*.e2e.test.ts`.
**Correct architecture for a Windows-runnable version** (not done; the test was not modified): the vision endpoint must be injectable (env/option for the base URL) and the test must run a
local fake OpenRouter server that the worker reaches, asserting its request count. That is a product-code seam, so it is a recommendation, not an R6 change.

## 5. Test inventory (R1–R5) and results

Run in this work (targeted, no full suite): R5 final pass — neighbour regression 22 files **369 pass / 20 skip / 0 fail**; R3 multi-mutation e2e 11/11; idempotency e2e 3/3;
R4 recovery e2e 8/8; R5 unknown-click e2e 6/6; R5 worker-death e2e 2/2; R5 unit 12 + 4. R6 itself: Tier-2 test run on three trees (above). Gated e2e files only run when named on the command line.

| Area | Files |
|---|---|
| Provider/environment policy | `steel-provider.test.ts`, `walk-node-bridge.test.ts`, `test-spawn-guard.test.ts` |
| Authoring + checkpoint + resume (R1/R2) | `trails-author-reliability`, `-loop-recovery`, `-resume`, `-retry`, `-guards`, `trails-checkpoint-validity`, `trails-resume-claim`, `-resume-race`, `-resume-ui`, `trails-auth-wait`, `author-preflight-route`, `objective-preflight` |
| Replay / precheck / outcomes (R3) | `trails-replay-precheck`, `-replay-multichain`, `-replay-offsets`, `-replay`, `trail-journey`, e2e `trails-runner-multi-mutation`, `trails-runner-idempotency` |
| Recovery (R4) | `trails-r4-recovery`, e2e `trails-runner-recovery` |
| Mutation safety / worker (R5) | `trails-r5-click-drop`, `trails-r5-worker-recovery`, `trails-reaper`, e2e `trails-runner-unknown-click`, `trails-worker-death` |
| Browser lifecycle | `trails-walk-browser-retry`, `trails-runner-step-retry`, `trails-click`, `trails-browser-page.test.ts` |
| Local Steel (scripts, not unit tests) | `scripts/steel-lifecycle-local.mjs`, `scripts/steel-walk-local.ts`, `scripts/post-retry-probe.mjs` |

**Known baseline failures / hangs**
- Tier-2 vision test (section 4): baseline/environment, fails on pristine Dev.
- `lib/trails-browser-page.test.ts` safeClose tests **hang** (pre-existing; also on pristine `c681dda3`); this is what timed out shard 6 earlier.
- Earlier shard results (1–5: 248 files) were never compared against pristine Dev for failures.

**Untested scenarios:** any run on Dev/Production Steel; mutation through Steel (outside the non-mutating rule); a real multi-slot (two processes, one DB) blue/green run; first-beat race;
silent-but-alive worker > 3 min; resend behaviour of remote Steel; in-flight mutation at precheck time (R4-F7); server (parent) process kill mid-walk end to end (only unit-level via the sweeps).

### Safe full-suite / shard plan (NOT executed; needs approval)
- Preconditions: ≥ 2.5 GB free memory (earlier gate; Chrome ≈ 4 GB and WSL ≈ 2.7 GB were holding the machine), close other browsers, local Steel up or tests use test-environment Chromium.
- Command shape: `bun test --shard=N/13 --no-env-file --timeout 60000 --path-ignore-patterns '**/*.e2e.test.ts'` (matches CI). Run shards **sequentially**, one `bun` at a time; between shards verify no leftover `chrome`/`bun`/`node walk-worker` processes (by exact PID only).
- Exclude `lib/trails-browser-page.test.ts` from shard 6 (hangs) and run it separately with a hard `timeout` wrapper.
- Run the 5 R3–R5 e2e files individually afterwards (they are file-name gated and use ports 18767–18774).
- Compare every failure against the pristine `origin/Dev` export (method in section 4) before calling it a regression. Record per-shard logs.
- Resume point: shards 7–13 and a 6-replacement; the earlier script/state is in the previous session's scratchpad.

## 6. Environment readiness

**Local Steel — READY (validated).** `KLAV_ENV=local`, `STEEL_API_URL=http://localhost:3000`, `AUTOSIM_CDP_URL=ws://localhost:3000`, any non-empty `STEEL_API_KEY`; Docker `steel-api-1` healthy.
Lifecycle (create → connect → navigate → inspect → disconnect → release) and the production-path read-only replay pass; no leaked session or container process (R5). Local-only caveats: Steel rotates one idle warm session; the fixture is reached via `host.docker.internal`.

**Dev Steel — BLOCKED.** Checklist (all must be confirmed by you; nothing here was touched): [ ] explicit authorization; [ ] Dev deployment's own `KLAV_ENV=dev`; [ ] its own https `STEEL_API_URL` and wss `AUTOSIM_CDP_URL` (non-loopback; the policy refuses loopback);
[ ] its own `STEEL_API_KEY` present (value never shared with me/logged); [ ] `STEEL_REGION`/`STEEL_CONNECT_TIMEOUT_MS` decided; [ ] outbound wss to the Steel host not firewalled; [ ] disposable non-PX4 target app reachable from Steel (loopback fixtures are not);
[ ] run the same non-mutating lifecycle script adapted for remote (it deliberately refuses non-loopback today) and compare session counts before/after; [ ] worker kill + reaper behaviour on the Dev box (Linux, in-process walk path, no Node worker);
[ ] remote POST-resend probe; [ ] decision on the first-beat fix before blue/green.

**Production Steel — BLOCKED.** Everything in Dev, with Production's own credentials, plus: [ ] Dev result accepted first; [ ] change window and rollback; [ ] confirmation no business-changing Trail is scheduled during validation; [ ] alerting on `interruptedBy` reasons wired; [ ] explicit sign-off.
**No Dev/Production readiness is inferred from the local results.**

## 7. Security and operational audit

| Area | Finding |
|---|---|
| Credentials / OTP | Trails store `{{cred:name:field}}` placeholders, never values; resolved values are tracked (`_resolvedCreds`) and scrubbed from the saved replay capture. The test-OTP bypass is refused outside `NODE_ENV` development/test. **Gap:** I found scrubbing for replay capture only; walk summaries/run-step evidence and error strings are not run through a secret scrubber. Playwright/puppeteer connect errors were checked and do not echo the ws URL or key (probe, fake key), but this relies on library behaviour. Recommend a central redaction pass on persisted `error`/`reasons`/evidence. |
| Steel key in URLs | The CDP connect URL carries `apiKey=` by design (`createSteelSession`); it is held in memory and not logged by the project's own messages (`describeProvider` is log-safe). Keep it out of `ps`/crash dumps on shared boxes. |
| Worker stderr | The bridge appends the worker's last 3 stderr lines to the persisted error message. These come from our own logging and library errors; they could carry a page URL with a token in rare cases. Recommend the same redaction pass. |
| Trail / checkpoint persistence | Checkpoints store trajectory, history, lastUrl, counters: no password/OTP values by design; legacy checkpoints stay usable (R4 tests); no new fields added. `lastUrl` can contain query tokens of the target app: treat as sensitive. |
| Browser errors in logs | Infra drops are classified (`isInfraTransportError`) and surfaced as infrastructure issues, not product failures. |
| Worker/session cleanup | Browser close + Steel release on every path (R5 lifecycle runs: no leak); killed workers: the child browser dies with its parent tree in tests; on Linux a hard-killed worker's remote Steel session is bounded by the session `timeout` (drive deadline + 60 s) — verify on Dev. |
| Heartbeat / reaper observability | Reaper logs counts only (`[trail-runs] stale reaper swept N`), per-row reason is in `summary_json.interruptedBy`. **Gap:** no metric/alert on sweep counts or on `worker_killed` rate. Recommend a counter + alert. |
| Recovery reasons | Accurate and distinct: `worker_killed`, `worker_crashed`, `heartbeat_stale`, `server_restart`, plus `outcome_uncertain`, `blocked_uncertain`. |
| Duplicate mutation protection | Precheck by record identity, no blind retry of mutations, `blocked_uncertain` on unknown. Cannot cover browser POST re-send, in-flight mutations or lost confirmations without application idempotency (R5 §3–4). |
| Fail-closed deployment | Unknown `KLAV_ENV`, missing Steel config, local endpoint in Dev/Production, test environment outside a test runner: all refuse to start a browser (tested). The 20 s heartbeat env `WALK_BEAT_MS` and `WALK_STALE_MS` are tunables; a mismatch (beat ≥ stale) would cause false reaping — keep beat ≪ stale. |

No secret values appear in this report or in the documents.

## 8. Known limitations
Exactly-once needs application idempotency; in-flight mutation at retry time; persistent controls (control still visible after completion cannot be proven done); chains with no assertion of their own are not planned; resumed
authoring checkpoints can lag a mutation applied just before a crash; Chromium re-sends a POST on a reused dead socket (local Chromium; not seen on local Steel; remote Steel unknown); silent-but-alive worker > 3 min is reaped.

## 9. Open release blockers
1. Dev (then Production) Steel validation — blocked on your authorization and verified configuration.
2. Decision on the first-beat fix (section 2) before enabling blue/green with live walks; acceptable to ship with the documented risk if deploys avoid starting walks during a switch.
3. Full-suite/shard validation with failures compared against pristine Dev — not yet run (needs approval and memory headroom).
Non-blocking: redaction pass and reaper metrics (section 7); owner column; Tier-2 test seam; `trails-browser-page.test.ts` hang.

## 10. Recommended release sequence
1. Approve and apply the first-beat fix (option 1) with the two test updates; rerun the R5 unit + worker-death e2e.
2. Run the shard plan on Local with memory headroom; diff failures against pristine Dev; fix only real regressions.
3. Add the redaction pass and reaper metric/alert (small, no schema).
4. Dev: authorize, verify configuration, run the non-mutating Steel lifecycle + a worker-kill drill + remote POST probe on a disposable app.
5. Dev soak with scheduled replays of read-only Trails, then one disposable mutating Trail with the application's idempotency contract (R5 §4) if available.
6. Production: change window, same non-mutating validation first, then enable; watch `interruptedBy`/`blocked_uncertain` rates.
7. After release: schedule the owner-id migration if multi-slot overlap proves frequent.

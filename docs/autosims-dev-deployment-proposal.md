# AutoSims → Dev: deployment proposal (FOR REVIEW — nothing committed, pushed, merged or deployed)

Status: **proposal only.** The proposed tree exists as an *uncommitted, staged* checkout in a scratch worktree (`…/scratchpad/dev-proposal`, detached at `origin/Dev` 9772798f + staged changes, `node_modules` junctions). No branch ref, commit, push, merge, server-env change or deployment was made. Production, Dev servers and Steel were not contacted.

## 1. What I compared
| Ref | Commit | Relation |
|---|---|---|
| `origin/Dev` (fetched) | `9772798f` (PR #251) | target; **57 commits ahead** of your branch's merge-base |
| `Balaji_autosim-demo-stability` (HEAD) | `1250628f` | 4 AutoSims commits not in Dev + a large **uncommitted** working tree |
| `Balaji_autosim-dev-integration` (`klavity-integ`) | `a4a5dcf8` | **stale**: merged an older Dev; not in Dev; superseded by this proposal |
Merge-base HEAD/Dev: `c681dda3` (2026-11-22, PR #229).

**Result of the dry runs:** the 4 committed commits merge into latest Dev with **zero conflicts** (`git merge-tree`). The 35 uncommitted tracked changes overlay with **zero conflicts** (5 files that Dev also changed — `db.ts`, `server.ts`, `public/dashboard.html`, `trails-author.ts`, `trails-author-model.ts` — were 3-way merged cleanly after line-ending normalisation). Line endings: repository blobs are LF; `dashboard.html` was re-staged as LF so its diff is the real +31/−14.

## 2. Proposed branch
- **Name:** `Balaji_autosim-dev-deploy` (follows your `Balaji_<name>` convention; does not exist locally or on origin; add `-301126` if you prefer a date suffix).
- **Base:** latest `origin/Dev` = `9772798f`.
- **Size:** **126 files, +12,509 / −263** (91 added, 35 modified). Breakdown: product code 27, tests 50, test infrastructure/CI/fixtures/scripts 19, documentation 30.
- **Proposed commits (nothing created yet).** Files shared by several topics are assigned to one commit (no hunk-level splitting):
  1. `fcb382c6` replay safety modules R3/R4 — cherry-pick as is
  2. `ff54918d` steel-provider — cherry-pick as is
  3. `a4722a0e` walk lifecycle R5–R8 (recovery, fencing, ownership; **owner_id migration**) — cherry-pick as is
  4. `1250628f` R3–R8 audits/readiness docs — cherry-pick as is
  5. **new** `fix(autosims): authoring reliability, objective preflight/OTP, clarify UI, resumability, F1 mutation guard, creds` — `trails-author*.ts`, `author-checkpoint.ts`, `author-preflight-route.ts`, `objective-otp.ts`, `objective-preflight.ts`, `trail-journey.ts`, `trails-creds.ts`, `test-accounts.ts` (+ **otp_code_enc migration** in `db.ts`), `trails-browser-page.ts`, `public/autosim-clarify.js`, `dashboard.html`/`trails.html`/`server.ts` wiring + their unit/route tests
  6. **new** `fix(autosims): F3 gate, replay fixes, PDF rendering on Bun/Windows` — `trails-runner.ts`, `trails-share.ts`, `pdf-render-node.mjs` + tests
  7. **new** `test(autosims): Replay baseline, fixture idempotency, test infrastructure, CI job` — fixtures, e2e/route/dashboard tests, `lib/test-*.ts`, `scripts/`, `ci/`, `bunfig.toml`, `.github/workflows/ci.yml`
  8. **new** `docs(autosims): audits, remediation roadmap, reports, dev deployment proposal`

## 3. Included / excluded files
### Included (126)
Legend: `+` added, `~` modified vs latest Dev.

**Product code (28)**
- + `prototype/lib/author-preflight-route.ts`
- + `prototype/lib/objective-otp.ts`
- + `prototype/lib/objective-preflight.ts`
- + `prototype/lib/pdf-render-node.mjs`
- + `prototype/lib/steel-provider.ts` (R3–R8 commits)
- + `prototype/lib/trail-journey.ts`
- + `prototype/lib/trails-auth-wait.ts` (R3–R8 commits)
- + `prototype/lib/trails-author-guards.ts` (R3–R8 commits)
- + `prototype/lib/trails-replay-precheck.ts` (R3–R8 commits)
- + `prototype/public/autosim-clarify.js`
- ~ `prototype/lib/author-checkpoint.ts`
- ~ `prototype/lib/db.ts` (R3–R8 commits)
- ~ `prototype/lib/test-accounts.ts`
- ~ `prototype/lib/trails-author-model.ts`
- ~ `prototype/lib/trails-author.ts`
- ~ `prototype/lib/trails-browser-page.ts`
- ~ `prototype/lib/trails-click.ts` (R3–R8 commits)
- ~ `prototype/lib/trails-creds.ts`
- ~ `prototype/lib/trails-runner.ts` (R3–R8 commits)
- ~ `prototype/lib/trails-share.ts`
- ~ `prototype/lib/trails-trigger.ts` (R3–R8 commits)
- ~ `prototype/lib/trails-types.ts` (R3–R8 commits)
- ~ `prototype/lib/trails.ts` (R3–R8 commits)
- ~ `prototype/lib/walk-node-bridge.ts` (R3–R8 commits)
- ~ `prototype/public/autosims-walk.html` (R3–R8 commits)
- ~ `prototype/public/dashboard.html`
- ~ `prototype/public/trails.html`
- ~ `prototype/server.ts`

**Tests (50)**
- + `prototype/lib/author-preflight-route.test.ts`
- + `prototype/lib/autosim-clarify-ui.e2e.test.ts`
- + `prototype/lib/fixture-idempotency.test.ts`
- + `prototype/lib/objective-otp.test.ts`
- + `prototype/lib/objective-preflight.test.ts`
- + `prototype/lib/pdf-render-node.test.ts`
- + `prototype/lib/steel-provider.test.ts`
- + `prototype/lib/test-spawn-guard.test.ts`
- + `prototype/lib/trail-journey.test.ts`
- + `prototype/lib/trails-auth-wait.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-author-guards.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-author-mutation-safety.test.ts`
- + `prototype/lib/trails-author-reliability.test.ts`
- + `prototype/lib/trails-creds-account-otp.test.ts`
- + `prototype/lib/trails-creds-otp-persistence.test.ts`
- + `prototype/lib/trails-creds-test-otp.test.ts`
- + `prototype/lib/trails-mutation-classification.test.ts`
- + `prototype/lib/trails-r4-recovery.test.ts`
- + `prototype/lib/trails-r5-click-drop.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-r5-worker-recovery.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-r8-lifecycle-fencing.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-r8b-owner-worker.e2e.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-r8b-ownership.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-replay-baseline.e2e.test.ts`
- + `prototype/lib/trails-replay-multichain.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-replay-precheck.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-resumability.test.ts`
- + `prototype/lib/trails-resume-ui.test.ts`
- + `prototype/lib/trails-runner-auth-wait.e2e.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-runner-idempotency.e2e.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-runner-multi-mutation.e2e.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-runner-mutation-safety.e2e.test.ts`
- + `prototype/lib/trails-runner-recovery.e2e.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-runner-unknown-click.e2e.test.ts` (R3–R8 commits)
- + `prototype/lib/trails-worker-death.e2e.test.ts` (R3–R8 commits)
- + `prototype/server.trails-dashboard-ui.e2e.test.ts`
- + `prototype/server.trails-replay.route.test.ts`
- ~ `prototype/lib/trails-author-loop-recovery.test.ts`
- ~ `prototype/lib/trails-author.textfirst.test.ts`
- ~ `prototype/lib/trails-browser-page.test.ts`
- ~ `prototype/lib/trails-creds.test.ts`
- ~ `prototype/lib/trails-journey.e2e.test.ts`
- ~ `prototype/lib/trails-network-mocks.e2e.test.ts`
- ~ `prototype/lib/trails-reaper.test.ts` (R3–R8 commits)
- ~ `prototype/lib/trails-runner-replay.e2e.test.ts`
- ~ `prototype/lib/trails-runner-vision.e2e.test.ts`
- ~ `prototype/lib/trails-runner.e2e.test.ts`
- ~ `prototype/lib/trails-trigger.e2e.test.ts`
- ~ `prototype/server.test-accounts.route.test.ts`
- ~ `prototype/server.trails-author.route.test.ts`

**Test infrastructure, CI, fixtures, scripts (18)**
- + `prototype/ci/replay-e2e-known-red.txt`
- + `prototype/lib/test-default-timeout.ts`
- + `prototype/lib/test-hermetic-env.ts`
- + `prototype/lib/test-proc.ts`
- + `prototype/lib/test-spawn-guard.ts`
- + `prototype/lib/test-walk.ts`
- + `prototype/scripts/post-retry-probe.mjs`
- + `prototype/scripts/run-replay-e2e.sh`
- + `prototype/scripts/steel-lifecycle-local.mjs`
- + `prototype/scripts/steel-walk-local.ts`
- + `prototype/test-fixtures/dashboard-driver.mjs`
- + `prototype/test-fixtures/pending-actions/index.html` (R3–R8 commits)
- + `prototype/test-fixtures/serve-fixture.mjs` (R3–R8 commits)
- + `prototype/test-fixtures/serve-pending-actions.mjs` (R3–R8 commits)
- + `prototype/test-fixtures/serve-replay-baseline.mjs`
- + `prototype/test-fixtures/slow-login/index.html` (R3–R8 commits)
- ~ `.github/workflows/ci.yml`
- ~ `prototype/bunfig.toml`

**Documentation (30)**
- + `docs/audit-autosims-hybrid-browser.md`
- + `docs/autosim-lld.md`
- + `docs/autosims-architecture-audit.md`
- + `docs/autosims-audit/backend.md`
- + `docs/autosims-audit/explore-ai.md`
- + `docs/autosims-audit/frontend.md`
- + `docs/autosims-audit/replay-browser.md`
- + `docs/autosims-audit/security-tests.md`
- + `docs/autosims-dev-integration-report.md`
- + `docs/autosims-dev-promotion-manifest.md` (R3–R8 commits)
- + `docs/autosims-dev-promotion-review.md` (R3–R8 commits)
- + `docs/autosims-f2-idempotency-report.md`
- + `docs/autosims-fix-dependency-matrix.md`
- + `docs/autosims-local-stability-acceptance-report.md`
- + `docs/autosims-mutation-safety-final-review.md`
- + `docs/autosims-mutation-safety-fixes-report.md`
- + `docs/autosims-pending-count-assertion-draft.md`
- + `docs/autosims-r3-replay-audit.md` (R3–R8 commits)
- + `docs/autosims-r4-recovery-audit.md` (R3–R8 commits)
- + `docs/autosims-r5-safety-audit.md` (R3–R8 commits)
- + `docs/autosims-r6-release-readiness.md` (R3–R8 commits)
- + `docs/autosims-r8-dev-rollout-report.md`
- + `docs/autosims-r8-final-validation.md` (R3–R8 commits)
- + `docs/autosims-r8-worker-ownership-audit.md` (R3–R8 commits)
- + `docs/autosims-r8b-ownership-rollout.md` (R3–R8 commits)
- + `docs/autosims-regression-test-plan.md`
- + `docs/autosims-remediation-roadmap.md`
- + `docs/investigation-autosims-demo-stability.md`
- ~ `devhandover.md`
- ~ `docs/steel-remote-browser.md`


### Excluded (deliberately)
| Item | Why |
|---|---|
| `prototype/local.db`, `local.db-shm`, `local.db-wal` | your local database (modified; never deploy) |
| `.env*`, any credentials | secrets; none staged (scan: no key/token patterns in added lines) |
| `node_modules`, `.walk-worker/`, `public/uploads/` | generated / dependencies / user data |
| ~85 `prototype/server*.log`, `server*.err.log`, `chrome_cdp.log`, `nul`, `console.log(String(m.isTestRunner())))` | logs and stray files |
| `plan*.html` (9), `investigation-sims-autosim.html` | scratch planning pages (not AutoSims deployment content) |
| `packages/extension/dist-local/`, `packages/sdk/_gen.mjs` | build output / generated; unrelated to AutoSims |
| Anything else in the repo not listed above | unchanged from Dev |
**Judgement calls for you:** (a) 3 root-level docs (`autosim-lld.md`, `audit-autosims-hybrid-browser.md`, `investigation-autosims-demo-stability.md`) are proposed under `docs/` (not the repo root); (b) the 3 Steel probe scripts (`scripts/post-retry-probe.mjs`, `steel-lifecycle-local.mjs`, `steel-walk-local.ts`) are included because committed docs reference them (non-mutating, loopback-only); drop them if you prefer; (c) `public/trails.html` is a **dead page** (redirected, never served) that you modified — included for fidelity, candidate for deletion (finding F-01); (d) `devhandover.md` is included (it documents the required AutoSims env vars).

## 4. Database migrations (execution order)
Both are **additive, nullable `ALTER TABLE … ADD COLUMN`**, guarded by `needCol(...)` (skipped if the column exists), and run automatically at server start: `initDb()` → `applySchema(db)` → `migrateV2(db)`. No data is rewritten; no index/constraint is added.
| Order | Statement | Where | Added by |
|---|---|---|---|
| 1 | `ALTER TABLE test_accounts ADD COLUMN otp_code_enc TEXT` | `applySchema`, `db.ts` ~l.1496 | uncommitted OTP-persistence work |
| 2 | `ALTER TABLE trail_runs ADD COLUMN owner_id TEXT` | `applySchema`, `db.ts` ~l.1552 | R8 commit `a4722a0e` |
Notes: (1) The code tolerates a missing `owner_id` column (it behaves as legacy), so old and new blue/green slots can overlap safely; (2) `WALK_OWNER_FENCE` stays **unset/off**; the column is unused while off; (3) `owner_id` has only ever been created on **temporary** DBs — **run the first Dev boot against a Dev DB copy/branch first** (Turso: `turso db create --from-db`) or confirm Turso point-in-time restore; (4) Dev's own 57 newer commits may add migrations: they run in the same `applySchema` ordering and do not touch these columns (no conflict found in the merge); (5) rollback needs no schema change (the extra nullable columns are ignored by older code).

## 5. Dev environment variable checklist
Set in the Dev environment's own env file (e.g. `/etc/klav/klav.env`, or the per-slot `klav-blue.env` / `klav-green.env`); **never commit values**. I did not read or change any server environment.
| Variable | Required | Dev value / note |
|---|---|---|
| `KLAV_ENV` | **yes** | `dev` (unset ⇒ AutoSims refuses to start a browser) |
| `AUTOSIM_CDP_URL` | **yes** | Dev Steel connect URL, `wss://…` (loopback, `host.docker.internal`, non-TLS are refused in Dev) |
| `STEEL_API_URL` | **yes** | Dev Steel API, `https://…` |
| `STEEL_API_KEY` | **yes** | Dev's **own** key (must differ from Production) |
| `STEEL_REGION`, `STEEL_CONNECT_TIMEOUT_MS` | no | `iad` recommended; default timeout 20000 |
| `OPENROUTER_API_KEY` | **yes** | authoring, vision heal, objective verifier (`OPENROUTER_BASE`, `KLAV_MODEL` optional) |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_FOLDER`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | **yes** for screenshots/recordings/attachments | without all four of endpoint/bucket/key/secret the code falls back to **local disk** (lost on slot flips) |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | **yes** | Dev database (see §4 about a copy for the first boot) |
| `KLAV_SECRET` | **yes** | base64, **stable**; encrypts stored test-account credentials and OTP secrets. Changing it makes existing accounts unreadable |
| `KLAV_BASE_URL` | **yes** | Dev's public origin (used for share/report/PDF links and `/trails-demo`) |
| `KLAV_PUBLIC_ORIGIN` | no (not AutoSims-critical) | defaults to `https://klavity.in`; used only by the heartbeat developer-email feature (`server.ts:15765`). Set it to the Dev origin if that feature is used |
| `PORT` | slot | 4317 / 4318 per slot |
| `OPS_ADMIN_EMAILS`, `OPS_DAILY_CAP_USD` | recommended | admin access; daily LLM spend cap (global) |
| `KLAV_ALLOWED_DOMAINS` / `KLAV_ALLOWED_EMAILS` | as today | login allow-lists |
| `KLAV_WALK_CONCURRENCY` / `KLAV_WALK_PER_PROJECT` / `KLAV_WALK_QUEUE` | optional | default 1 / project cap / 10 |
| `AUTOSIM_MAX_MS`, `AUTOSIM_AUTH_WAIT_MS`, `WALK_BEAT_MS`, `WALK_STALE_MS`, `KLAV_RUN_KEEP_DAYS/COUNT`, `KLAV_PDF_QUEUE_TIMEOUT_MS` | optional | defaults are fine |
| `KLAV_AUTOSIM_VISION_SELFHEAL`, `KLAV_AUTHOR_MODEL_MIX`, `KLAV_AUTHOR_TEXT_FIRST`, `AUTOSIM_TRUSTED_ORIGINS` | optional | leave unset unless you intend the behaviour |
| **`WALK_OWNER_FENCE`** | **do NOT set** | stays off (not approved) |
| `AUTOSIM_ALLOW_LOCAL_CHROMIUM`, `AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK` | **do NOT set** | Local-only; ignored in Dev |
| `KLAV_DEV_SHOW_OTP`, `KLAV_TEST_ALLOW_LOOPBACK`, `KLAV_ALLOW_PRIVATE_MINT_LINKS`, `KLAV_TEST_ALLOW_REAL_ENV` | **do NOT set** on a shared Dev | test/dev toggles |

## 6. Infrastructure prerequisites (Linux Dev server)
| Need | Why | How to verify (read-only) |
|---|---|---|
| **Steel reachable from the box**: outbound `wss` (CDP) and `https` (REST) to the Dev Steel host (default `*.steel.dev`) | all authoring and walks | any HTTPS request from the box to `$STEEL_API_URL` and a TCP/TLS connect to the `AUTOSIM_CDP_URL` host (no documented health endpoint); check firewall egress |
| **Steel can reach the apps under test** (public/staging URLs) | walks drive the target app from Steel's network | per target app |
| **Outbound https**: `openrouter.ai`, the S3 endpoint, Turso (`libsql`), SendGrid | LLM, storage, DB, mail | egress allow-list |
| **`playwright` + Chromium on the server for the PDF report** | `renderWalkPdf` launches `chromium.launch` in-process on Linux (`trails-share.ts:262-295`) | `ls ~klav/.cache/ms-playwright` ; `bunx playwright --version` as `klav`. **Not installed by any script in this repo** (`deploy.sh`/`autodeploy.sh` only run `bun install`). If missing: `bunx playwright install chromium` (as `klav`) and `bunx playwright install-deps chromium` (as root: needs apt libs) |
| **devDependencies installed** (`playwright`, `puppeteer-core` live in `devDependencies`) | authoring (puppeteer-core) and walks/PDF (playwright) | `autodeploy.sh` runs plain `bun install` ✔; **`deploy/deploy.sh` runs `bun install --production` ✘ (would omit them)** — confirm which path Dev uses |
| Caddy/proxy: no response buffering on `/api/trails/walks/*/live` (SSE) and idle timeout > 180 s | live view; Bun `idleTimeout` is 180 s; the repo `Caddyfile` has no explicit timeouts (default OK) | check any extra proxy in front of Dev |
| Memory | one walk slot by default; the box in `deploy/README.md` is 1 GB; **Chromium for PDFs plus the server** needs more headroom | `free -m`; PDFs are queued (`KLAV_PDF_QUEUE_TIMEOUT_MS`) |
| Node binary | **not needed on Linux** (the Node walk worker/PDF subprocess are only used on Bun+Windows) | — |
| ffmpeg | recordings are skipped without S3; not required | — |

## 7. How Dev actually gets deployed — **unknown, please confirm**
`deploy.md` documents **production**: an autodeploy loop on the prod box polls **`origin/master`** (`scripts/autodeploy.sh`, `git reset --hard`, `bun install`, blue/green flip, health + `/api/version` check, 120 s drain, self-rollback). **Nothing in this repo describes a Dev-box deploy from the `Dev` branch** (`scripts/autodeploy.sh` hard-codes `master`; `.github/workflows` has only CI). So **merging to `Dev` may or may not deploy by itself**: I need the owner of the Dev box to confirm (a) what watches `origin/Dev`, (b) whether it runs blue/green, (c) the env file location, (d) that Chromium is installed.

## 8. Deployment and rollback (proposed, to execute only after you approve)
**Pre-flight (no changes):** confirm §7 answers; confirm §5 variables exist on Dev (names only); take a Dev DB copy/branch; confirm from the Dev box that the Steel API and CDP hosts are reachable.
**Deploy:** 1) you approve this document; 2) I create `Balaji_autosim-dev-deploy` from `origin/Dev`, apply the proposed commits, re-run the tests on the real branch; 3) you approve the push; 4) push the branch and open a PR to `Dev` (CI runs; the new `replay-e2e` job runs on GitHub for the first time — **expect to fix first-run issues**); 5) merge to `Dev` only after CI is green and you approve; 6) after Dev updates: `curl <dev>/api/version` (commit must match), `/api/health`, then an authenticated smoke: create a trivial AutoSim against a safe fixture URL, Run, check progress/PDF/share, check logs for `owner_id`/`otp_code_enc` warnings.
**Rollback:** revert the merge commit on `Dev` (the deploy loop redeploys, or restart the slot); the two added columns are nullable and ignored by older code, so **no schema rollback is required**. If a walk is stuck `running` after a flip, the reaper ends it after the stale window (~3–4 min). Keep the DB copy until the soak period ends.

## 9. Outstanding issues and deployment risks
**Verdict: acceptable for a supervised Dev deployment; NOT for Production promotion.** Highest-impact open items (full list: `docs/autosims-architecture-audit.md`, `docs/autosims-remediation-roadmap.md`):
| ID | Sev | Issue | Deployment consequence / mitigation |
|---|---|---|---|
| **N-1** | **P1** | a click step runs a still-visible button's `onclick` twice | replays of such buttons can execute a business action twice while GREEN. **Dev:** use only disposable data; do not point replays at real customer systems |
| S-01 | P1 | author attachment `key` unvalidated (path traversal with local storage; cross-tenant key with S3) | any project member can read a server file / foreign object. Dev: restrict to trusted members; fix in Phase 1 |
| S-02 | P1/P2 | no SSRF/private-IP guard on author/walk URLs | server-side browser can be pointed at internal hosts; depends on Steel network placement |
| S-03/F-04 | P1 | share passcode not enforced on live view and finding write/file routes | protected links are weaker than they look |
| B-01 | P1 | 2nd Run on a project is held in memory (no 409, no run id, lost on restart) | confusing UX, duplicate walks; also a **restart/blue-green flip drops queued runs** |
| B-02 | P1 | worker outlives the server on Linux; restart leaves the row `running` until the reaper (minutes) | during a flip a walk can be reported twice or stay "running" ~4 min |
| F-03 | P1 | live view on the walk and share pages shows no frames | cosmetic for those pages (the dashboard modal works) |
| EXP-AI-01 | P1 | auth-gate pause never fires | an auth wall shows as a plain stall |
| RB-04/RB-02 | P1 | replay of a trail without login steps fails step-by-step; mutation guards switch off on form pages with email/username fields | wrong verdicts/duplicate-save risk on such pages |
| **T-1** | **P2** | 3 tests fail only on the proposal: the concurrent-resume route test (also fails in your working tree; cause unverified) and 2 old Dev `/api/trails/author` tests that now get HTTP 422 from the new objective preflight | **fix before the real branch is created**: update/adjust the 2 Dev tests (or set `AUTOSIM_PREFLIGHT=0` in them) and decide whether the race test is racy or the resume claim has a gap |
| P2 set | P2 | credit enforcement is soft; scheduler non-atomic; no `cancelled` state; plaintext paused secret; token minting per CI poll; etc. | tracked in the roadmap |
**Merge/operational risks:** (1) Dev moved 57 commits; **the merge is textually clean but behaviourally unproven together** until CI and the test list below pass on the real branch; (2) `server.ts` (17k lines), `db.ts`, `dashboard.html` (41k lines) merged automatically — review the diff for those files first; (3) the R8 `owner_id` migration has never run on a real DB; (4) the CI `replay-e2e` job has **never run on GitHub**; keep it **non-required** at first; (5) if Dev is auto-deployed, merging is the deploy — schedule it when someone can watch `/api/version`, logs and Steel.

## 10. Test results (run on the staged proposal tree, Windows/Bun, Node worker, temp DBs)
Unit/route/UI-source suites on the staged proposal tree: 60 files, **796 pass, 8 fail, 28 skip** (composite: the first pass had 115 failures, almost all because my scratch tree lacked the workspace `node_modules` links; the 12 affected files were re-run after fixing that and compared with a **pristine `origin/Dev` checkout**).

| File | pristine Dev pass/fail/skip | proposal pass/fail/skip | verdict |
|---|---|---|---|
| `lib/trails-a11y.test.ts` | 0/1/0 | 0/1/0 | fails on Dev too (existing) |
| `server.trails.test.ts` | 28/0/0 | 28/0/0 | same |
| `server.trails-author.route.test.ts` | 12/0/1 | 29/1/1 | **1 fail: resume race** (also fails 3/3 in your working tree: pre-existing in your uncommitted work, not caused by the merge) |
| `server.test-accounts.route.test.ts` | 10/0/0 | 12/0/0 | proposal has more passing tests |
| `server.walk-report.route.test.ts` | 33/1/0 | 34/0/0 | Dev has 1 failure, proposal fixes it |
| `server.autosims-walks-data.test.ts` | 9/0/0 | 9/0/0 | same |
| `server.autosims-page.test.ts` | 6/0/0 | 6/0/0 | same |
| `server.autosim-auth-config.test.ts` | 4/0/0 | 4/0/0 | same |
| `server.autosim-auth-router.test.ts` | 11/0/0 | 11/0/0 | same |
| `server.autosim-projects.route.test.ts` | 11/0/0 | 9/2/0 | **2 fail: HTTP 422 from the new objective preflight**; 8/8 pass with AUTOSIM_PREFLIGHT=0 in your tree. Dev tests need updating |
| `autosims-copy-unified.test.ts` | 6/3/0 | 6/3/0 | 3 fail on Dev too (existing) |
| `autosim-nav-disambiguation.test.ts` | 2/1/0 | 2/1/0 | 1 fail on Dev too (existing) |

**Net:** of the 8 failing tests, 5 also fail on pristine Dev (existing). **3 fail only on the proposal**, and none is caused by the merge itself: (1) the concurrent-resume route test (fails identically in your working tree; with no LLM key the child drive fails instantly and releases the prior session, so a second request may be a legitimate second resume; **root cause unverified**; if it is real, two concurrent resumes of one needs_auth session create two children), (2) two older Dev tests for `/api/trails/author` hit the new preflight 422. Both are cheap to resolve **before** the real branch is created: update the two Dev tests (or set `AUTOSIM_PREFLIGHT=0` in them) and decide whether the race test is racy or the claim has a gap.

Full per-file results (60 files): `scratchpad/p0/proposal-unit/_results.csv`; comparison logs: `scratchpad/p0/compare/`.

Replay e2e set on the proposal tree: **not yet run** (planned after you review this document; the same set passed 95 pass / 0 fail / 17 skip on your working tree and 112/0 in a Linux container).

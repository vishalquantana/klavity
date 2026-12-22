# AutoSims R5–R8 — Dev promotion review

Read-only review. Nothing was staged, committed, pushed, merged, reset, cleaned or stashed; no source/test/migration/config was changed; no server was touched; Dev and Production were not accessed; `WALK_OWNER_FENCE` was not enabled. (Comparison with Dev uses the **local** `origin/Dev` ref, `4678cbad`, last fetched Nov 23 — it was not refreshed, so re-check it before promoting.)

## 0. Baseline
- Branch `Balaji_autosim-demo-stability`, HEAD `c681dda3` = merge of PR #229 (R2). `HEAD` is an **ancestor** of `origin/Dev`: this branch has 0 commits Dev lacks, and Dev has 8 commits this branch lacks (PRs #227, #230, #231, #197: ticket list view/scroll persistence, reporter notifications, modal submit lock).
- Dev's 7 changed files vs HEAD: `packages/core/src/modal.ts`, `packages/core/tests/modal-submit-lock.test.ts`, `prototype/dashboard-ticket-scroll-keep.test.ts`, `prototype/dashboard-tickets-view-persist.test.ts`, `prototype/lib/db.ts`, `prototype/public/dashboard.html`, `prototype/server.notifications.test.ts`.
- **Overlap with the working tree: `prototype/lib/db.ts` and `prototype/public/dashboard.html`.** A dry-run three-way merge (HEAD base / working tree / `origin/Dev`, line endings normalized, done on temp copies) merged **cleanly with 0 conflicts** for both. It must still be re-tested after the real merge.
- Working tree: 0 staged, 4 stashes, 27 tracked modified (3 of them local DB files), 137 untracked entries (about 110 are logs).

## 1. Inventory by group
"R3/R4" and "foundation" are listed because the R5–R8 code **depends on them** and they are uncommitted too.

### Foundation / pre-R5 AutoSim work (not R5–R8, but required by it)
| Files | Notes |
|---|---|
| `lib/steel-provider.ts` (+`.test`), `lib/trails-browser-page.ts` (+`.test`), `docs/steel-remote-browser.md`, `devhandover.md` | Steel-only browser policy. `trails-browser-page.ts` and `walk-node-bridge.ts` import `steel-provider` (untracked). |
| `lib/trails-author.ts`, `author-checkpoint.ts`, `trails-author-model.ts`, `trails-author-guards.ts` (+test), `trails-author-reliability.test.ts`, `trails-author-loop-recovery.test.ts`, `author-preflight-route.ts` (+test), `objective-preflight.ts` (+test), `trail-journey.ts` (+test), `trails-resumability.test.ts`, `trails-resume-ui.test.ts`, `public/autosim-clarify.js`, `autosim-clarify-ui.e2e.test.ts`, `server.trails-author.route.test.ts`, `server.ts`, `public/trails.html`, `public/dashboard.html` | Author/preflight/resume UI. `server.ts` imports untracked `author-preflight-route` and `trail-journey`. |
| `lib/trails-creds.ts` (+`.test`), `trails-creds-otp-persistence.test.ts`, `trails-creds-test-otp.test.ts`, `lib/trails-auth-wait.ts` (+test) | Test-OTP gating and auth wait. |
| `bunfig.toml`, `lib/test-spawn-guard.ts` (+test) | Adds `test-spawn-guard.ts` to the **bun test preload for every test** (Windows-only behaviour). |

### R3 / R4 (uncommitted, prerequisite of R5)
`lib/trails-replay-precheck.ts` (+test), `trails-replay-multichain.test.ts`, `trails-r4-recovery.test.ts`, `trails-types.ts` (`skipped_already_done`/`blocked_uncertain`, record identity), `public/autosims-walk.html`, R3/R4 hunks of `trails-runner.ts` and `trails-click.ts`, e2e `trails-runner-{auth-wait,idempotency,multi-mutation,recovery}.e2e.test.ts`, `test-fixtures/serve-pending-actions.mjs` (+ `pending-actions/`, `slow-login/`, `serve-fixture.mjs`), `docs/autosims-r3-replay-audit.md`, `docs/autosims-r4-recovery-audit.md`. `trails-runner.ts` imports `trails-replay-precheck`, `trails-auth-wait`, `trails-author-guards` (all untracked).

### R5 — mutation safety and worker recovery
`lib/trails-click.ts` (`isConnectionLoss`), `lib/db.ts` (`finalizeInterruptedWalk`, `interruptedWalkSummary`, `endRunningWalks`, fenced `sweepOrphanedWalks`/`sweepStaleWalks`), `lib/walk-node-bridge.ts` (`WalkWorkerExitError`, `classifyWorkerExit`), `lib/trails-trigger.ts` (worker-death path), `lib/trails-runner.ts` (beat timer), tests `trails-r5-click-drop.test.ts`, `trails-r5-worker-recovery.test.ts`, `trails-runner-unknown-click.e2e.test.ts`, `trails-worker-death.e2e.test.ts`, scripts `scripts/steel-lifecycle-local.mjs`, `steel-walk-local.ts`, `post-retry-probe.mjs`, `docs/autosims-r5-safety-audit.md`.

### R6 — `docs/autosims-r6-release-readiness.md` (docs only).

### R7 — first-heartbeat race: `lib/trails.ts` (`startWalk` atomic first beat), `lib/trails-reaper.test.ts`.

### R8 Step A — lifecycle fencing (no schema): `lib/trails.ts` (`finishWalk` fenced + `lateResult`, `resetWalkForRetry`, `pauseWalk`, `resumeWalk`), `lib/db.ts` (`touchWalkHeartbeat` running|paused), `lib/trails-trigger.ts`, `lib/trails-runner.ts` (refused re-arm), `lib/trails-r8-lifecycle-fencing.test.ts`, `docs/autosims-r8-worker-ownership-audit.md`.

### R8 Step B — ownership (additive migration)
`lib/db.ts` (`owner_id` ALTER in `applySchema`; `walkOwnerFenceFlag`, `walkOwnerColumnPresent`, `walkOwnerFenceActive`, `mintWalkOwnerId`, `walkOwnerLabel`, `walkOwnerPredicate`, owner-fenced `touchWalkHeartbeat`), `lib/trails.ts` (`startWalkOwned`, owner-fenced `finishWalk`/`resetWalkForRetry`), `lib/trails-trigger.ts`, `lib/trails-runner.ts` (`_ownerId`), `lib/walk-node-bridge.ts` (`_ownerId` allow-list), `lib/trails-r8b-ownership.test.ts`, `lib/trails-r8b-owner-worker.e2e.test.ts`, `docs/autosims-r8b-ownership-rollout.md`, `docs/autosims-r8-final-validation.md`, `docs/autosims-r8-dev-rollout-report.md`.

**Intermingling:** `db.ts` (5 hunks), `trails.ts` (14), `trails-runner.ts` (26), `trails-trigger.ts` (10) and `walk-node-bridge.ts` (6) each contain hunks from several groups (R3/R4/R5/R7/R8A/R8B). R5–R8 are cumulative on the same functions, so they cannot be split into independently deployable commits per R without `git add -p` and even then each later commit depends on the earlier ones.

## 2. Unrelated / generated / local artifacts — NOT for promotion
| Item | Why |
|---|---|
| `prototype/local.db`, `local.db-shm`, `local.db-wal` | **Tracked and modified.** Local development databases (contain local data/test rows). Must never be committed; restore/ignore decision belongs to you (no reset performed). |
| `prototype/nul` (744 KB) | Windows reserved-name artifact; `git add` on Windows can fail or hang on it. |
| `prototype/console.log(String(m.isTestRunner())))` | 0-byte accidental file from a shell one-liner. |
| `prototype/server*.log`, `server*.err.log` (≈110 files incl. `server39.*`), `prototype/chrome_cdp.log` | Local server/Chrome logs; keep on disk, do not commit. |
| `packages/extension/dist-local/` (22 files), `packages/sdk/_gen.mjs` | Local build output / scratch generator. |
| Repo-root `plan-*.html`, `plan.html`, `investigation-*.html/.md`, `audit-autosims-hybrid-browser.md`, `autosim-lld.md` | Planning/investigation scratch for other tickets and earlier phases; not part of the deploy. (Doc-only; promote only if you want them tracked.) |
| `prototype/.walk-worker/` | Already git-ignored (generated worker bundle). |
| `docs/autosims-r8-dev-rollout-report.md` | Records a **blocked** attempt; informational — exclude from the Dev deploy commit or keep as docs only. |

A secret scan (API-key/private-key/long-token patterns) over all 90 candidate non-artifact files found nothing. Logs were not scanned for commit because they are excluded.

## 3. Dependencies and commit order
1. **Foundation** (steel-provider, browser-page, author-guards, creds, author/preflight/UI, server.ts, bunfig+spawn-guard) — `trails-runner.ts`, `walk-node-bridge.ts`, `server.ts`, `trails-browser-page.ts` import these untracked files, so they must land **in or before** the commit that contains the lifecycle code or the build breaks (missing modules).
2. **R3/R4 replay** (`trails-replay-precheck`, `trails-auth-wait`, types, fixtures) — imported by `trails-runner.ts`.
3. **R5 → R7 → R8A → R8B lifecycle** (`db.ts`, `trails.ts`, `trails-trigger.ts`, `trails-runner.ts`, `walk-node-bridge.ts`, `trails-click.ts`) — strictly cumulative: R8A edits R5/R7 code; R8B edits R8A functions (`finishWalk`, `resetWalkForRetry`, `touchWalkHeartbeat`).
4. Docs and scripts last. Then merge `origin/Dev` (clean in dry-run) and re-test.

## 4. Backward compatibility with `WALK_OWNER_FENCE` disabled
Verified from the code and tests:
- **Migration:** `ALTER TABLE trail_runs ADD COLUMN owner_id TEXT` — nullable, no default/backfill/index, guarded by `needCol` (skipped when present); `applySchema` run repeatedly is a no-op; a DB lacking the column gains it without touching rows (tested on temp DBs).
- **Flag off = Step A SQL:** `walkOwnerPredicate(false, …)` returns an empty fragment and `walkOwnerFenceActive` short-circuits on the flag, so `touchWalkHeartbeat`, `finishWalk` (including `lateResult`) and `resetWalkForRetry` issue the same predicates as R8 Step A (`status IN ('running','paused')`, `status='red' AND interruptedBy IS NULL`). Tested: any token may still finish/reset/beat with the flag off.
- **New rows with the flag off** still receive an `owner_id` and first heartbeat (safe: nothing enforces it).
- **Column missing:** probe returns false → fence inert and `startWalkOwned` writes a legacy row (no SQL error).
- **Old app version vs new schema/rows:** old code names explicit columns, ignores `owner_id`; unaffected. Reapers are ownership-agnostic.
- **Caveats:** (a) behaviour change from Step A that applies regardless of the flag: `finishWalk` no longer overwrites terminal rows, `resetWalkForRetry` refuses reaped rows, `resumeWalk` is atomic — intended, tested, but visible; (b) flag-on is unsafe until old-version workers are gone (see final-validation §4); (c) PRAGMA probe on Turso/libsql remote is untested.

## 5. Tests that must pass before promotion
Run individually (e2e files are gated on their own filename); no full suite:
- Unit: `trails-r8b-ownership`, `trails-r8-lifecycle-fencing`, `trails-reaper`, `trails-r5-worker-recovery`, `trails-r5-click-drop`, `trails-r4-recovery`, `trails-replay*`, `trails-resume-claim`, `trails-resume-race`, `trails-trigger`, `walk-node-bridge`, `steel-provider`, `trail-journey` — last result 278 pass / 11 skip / 0 fail.
- E2E (one file per `bun test` call): `trails-r8b-owner-worker`, `trails-worker-death`, `trails-runner-unknown-click`, `trails-runner-multi-mutation`, `trails-runner-idempotency`, `trails-runner-recovery` — all passing (1/2/6/11/3/8).
- `trails-author-loop-recovery.test.ts` with `--timeout 30000` (81/81; 5 fail at the default 5 s timeout — timing, not assertions).
- **After merging `origin/Dev`:** re-run the above plus Dev's new tests (`prototype/server.notifications.test.ts`, `dashboard-*.test.ts`, `packages/core/tests/modal-submit-lock.test.ts`) and the `db.ts` consumers, since `db.ts`/`dashboard.html` overlap.
- Known baseline failures (not blockers if unchanged on Dev): Tier-2 vision e2e (`trails-trigger.e2e.test.ts`) and the `trails-browser-page.test.ts` safeClose hang.
- Not yet run: the remaining shards / full suite, CI (`.github/workflows/ci.yml`), remote Steel and Turso migration checks.

## 6. Recommended minimal commit plan (for your approval — nothing executed)
Because of the intermingled hunks, use whole-file commits in dependency order rather than per-R commits:
1. **`chore(test)`**: `bunfig.toml` + `test-spawn-guard.ts` (+test) — optional/separable; consider leaving out of the Dev promotion unless needed (it changes every test run).
2. **`feat(autosims): Steel policy + browser acquisition`**: `steel-provider.ts` (+test), `trails-browser-page.ts` (+test), `docs/steel-remote-browser.md`, `devhandover.md`.
3. **`feat(autosims): author preflight, resume UX, creds/test-OTP`**: author/preflight/journey/creds/UI files, `server.ts`, html, route tests (the foundation group) — or defer if not part of this release.
4. **`feat(autosims): replay safety R3/R4`**: `trails-replay-precheck`, `trails-auth-wait`, `trails-types`, `autosims-walk.html`, fixtures, R3/R4 tests + docs.
5. **`feat(autosims): walk lifecycle R5–R8 (recovery, fencing, ownership)`**: `db.ts`, `trails.ts`, `trails-trigger.ts`, `trails-runner.ts`, `walk-node-bridge.ts`, `trails-click.ts`, their tests (`r5-*`, `reaper`, `r8-lifecycle-fencing`, `r8b-*`, e2e files), plus fixture additions. If you need separable history, `git add -p` can split by R, but only in the order R5→R7→R8A→R8B.
6. **`docs(autosims)`**: R3–R8 audits/readiness/validation docs and the R5 scripts.
7. Merge `origin/Dev` (clean per dry-run), re-run §5.

## 7. Must NOT be in the Dev deployment
`prototype/local.db*`; `prototype/nul`; the accidental `console.log(...)` file; all `prototype/server*.log`/`*.err.log`/`chrome_cdp.log`; `packages/extension/dist-local/`; `packages/sdk/_gen.mjs`; root `plan-*.html`, investigation/audit scratch files; any `.walk-worker/` output; `WALK_OWNER_FENCE=1` (the flag must be unset on deploy); the rollout-report of the blocked attempt as a "deployed" artifact. Do not run the migration or enable the flag as part of the merge.

## 8. Risks / open questions
- A large amount of non-R5–R8 work is sitting uncommitted in the same files; promoting R5–R8 means promoting (or consciously deferring) the foundation group, which has its own review needs.
- `origin/Dev` is a stale local ref; fetch (with your approval) and re-do the dry-run merge.
- The Dev delta touched `db.ts`; the dry-run merge was clean but unverified by tests.
- `bunfig.toml` preload affects every test run on Windows.
- Windows line endings: git warns LF→CRLF on several files; confirm `.gitattributes`/autocrlf so the commit does not rewrite whole files.
- R8B rollout gating (old-version workers, flag-off first) is unchanged from the final-validation document.

## 9. Recommendation
**Ready for promotion review — not blocked — with conditions:** (1) exclude every item in §7, especially the tracked `local.db*`; (2) decide whether the foundation group ships in the same release (the R5–R8 code cannot build without those untracked modules); (3) commit in the §6 order; (4) refresh `origin/Dev`, merge, and re-run §5; (5) deploy with `WALK_OWNER_FENCE` unset and follow the 11-step checklist in `docs/autosims-r8-final-validation.md`. I would **not** promote until you have approved the commit grouping and the handling of `local.db*`.

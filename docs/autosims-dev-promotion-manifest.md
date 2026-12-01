# AutoSims R5–R8 — Dev promotion staging manifest

Read-only. Nothing was staged, committed, pushed, merged, reset, cleaned or stashed; no source/test/migration/config changed; no local process restarted or stopped; Production not accessed; `WALK_OWNER_FENCE` not enabled. The only repository change besides this file is the refreshed remote-tracking ref `origin/Dev` (fetch, no checkout). Validation used a throw-away export of `origin/Dev` in the OS temp dir (deleted afterwards); the working tree was not touched.

## A. Refreshed Dev baseline
| | Value |
|---|---|
| Branch / HEAD | `Balaji_autosim-demo-stability` / `c681dda3` (unchanged) |
| `origin/Dev` before → after fetch | `4678cbad` → **`2718c537`** |
| Merge-base | `c681dda3` (= HEAD; HEAD is an ancestor of Dev) |
| HEAD…origin/Dev (ahead / behind) | **0 / 41** — Dev has 41 new commits since HEAD, we have none Dev lacks (33 more than the earlier 8) |
| Stashes | 4 intact · staged 0 |

Dev changes since HEAD (65 files): core modal/annotation, SDK dist + widget, dashboard UI (full width, ticket review actions, sim-activate confirm, media reuse, scroll/view persistence), notifications, requirement extraction/runs/store, `error-response`, `ticket-key-label`, `autosim-projects`, `db.ts` (transient-read retry), `trails-author.ts`, `trails-author-model.ts`, `server.ts` (+ tests). Not one touches the walk lifecycle files.

**Overlap with the working tree (5 files):** `prototype/lib/db.ts`, `prototype/lib/trails-author.ts`, `prototype/lib/trails-author-model.ts`, `prototype/server.ts`, `prototype/public/dashboard.html`. Dry-run three-way merge (HEAD base / working tree / `origin/Dev`, line endings normalized, temp copies): **0 conflicts in all 5.** No untracked file collides with a path that exists on Dev.

**After the exclusions below, only `db.ts` overlaps** — and its merged result was validated by tests (§E). `trails-author.ts`, `trails-author-model.ts`, `server.ts`, `dashboard.html` are not in the ship set, so no Dev conflict surface remains there.

## B. Dependency inventory
Method: import-closure of the R5–R8 runtime roots (`trails-trigger`, `trails-runner`, `walk-node-bridge`, `walk-worker`, `db`, `trails`, `trails-reaper`) over uncommitted files; symbol check (does the shipped code import anything that exists **only** in the working-tree version of a modified file?); then an **empirical overlay**: `origin/Dev` export + only the ship set → run the tests.

Classes: **REQ** = proven runtime/test dependency · **OPT** = valuable but not proven · **UNREL** = other feature · **UNC** = needs a decision.

### B1. Source files
| File | Purpose / feature | Needed by | Class | Why |
|---|---|---|---|---|
| `lib/db.ts` (M) | R5 finalize/sweeps, R8A heartbeat, **R8B migration + helpers** | all walk code | **REQ** | Mixed R5+R8A+R8B. Overlaps Dev; merge clean. Migration `owner_id` appears **once**. |
| `lib/trails.ts` (M) | R7 atomic first beat, R8A fenced finish/reset/pause/resume, R8B `startWalkOwned` | trigger, runner | **REQ** | Mixed R7+R8A+R8B. |
| `lib/trails-runner.ts` (M) | R3/R4 precheck+replay, R5 beat timer, R8A refused re-arm, R8B owner plumbing | trigger, worker | **REQ** | Mixed R3/R4+R5+R8A+R8B. Imports the 3 untracked modules below. |
| `lib/trails-trigger.ts` (M) | R5 worker-death path, R8A fallback, R8B token | server | **REQ** | Mixed R5+R8A+R8B. |
| `lib/walk-node-bridge.ts` (M) | R5 `WalkWorkerExitError`, R8B `_ownerId` allow-list, `isTestRunner` env propagation | trigger, author | **REQ** | Mixed R5+R8B+Steel(`isTestRunner`). Imports `steel-provider`. |
| `lib/trails-click.ts` (M) | R5 `isConnectionLoss` rethrow (+ earlier widget hunk) | runner | **REQ** | R5 fix F8. |
| `lib/trails-types.ts` (M) | R3 step-outcome/record types | runner, trigger, trails | **REQ (types)** | 3 added lines; runtime-safe either way, needed for type correctness. |
| `lib/trails-replay-precheck.ts` (U) | R3/R4 pre-mutation state check | runner (static import) | **REQ** | Runner would not load without it. |
| `lib/trails-auth-wait.ts` (U) | R3/R4 auth transition wait | runner, precheck | **REQ** | Static import. |
| `lib/trails-author-guards.ts` (U) | `replayMutationVerbOf` + author guards | runner, precheck | **REQ** | Static import. Whole-file ships (author guard helpers inside are inert). Imports only `crypto`. |
| `lib/steel-provider.ts` (U) | Steel policy; `isTestRunner` | **walk-node-bridge** (static import), browser-page | **REQ** | Only because the bridge imports it. |
| `lib/trails-browser-page.ts` (M) | Steel-policy browser acquisition | runner (symbols exist at HEAD) | **UNC (D1)** | Not proven: runner needs only symbols that exist at HEAD. But `steel-provider.test.ts` requires it (5 tests fail without it, 36/36 pass with it). Behaviour change: fails closed when Steel is unset. |
| `lib/trails-reaper.test.ts` (M) | R7 tests | — | **REQ (test)** | |
| `lib/author-checkpoint.ts`, `trails-author.ts`, `trails-author-model.ts` (M) | Author resume/preflight | db.ts imports `author-checkpoint` symbols that **exist at HEAD** | **UNREL** | Not needed; `trails-author.ts` and `-model.ts` also changed on Dev. |
| `lib/trails-creds.ts` (M) + 3 creds tests (M/U) | test-OTP gating | runner imports symbols that exist at HEAD | **UNREL** | Closure only; no new symbol used. |
| `lib/author-preflight-route.ts`, `objective-preflight.ts`, `trail-journey.ts` (+tests), `public/autosim-clarify.js`, `autosim-clarify-ui.e2e`, `trails-resumability.test`, `trails-resume-ui.test`, `trails-author-guards`-adjacent author tests, `server.trails-author.route.test.ts` | Author preflight / journey / resume UX | `server.ts` | **UNREL** | Only `server.ts` (excluded) imports them. |
| `server.ts` (M) | Author UI routes (+ status API fields for R3 outcomes) | — | **UNREL / OPT** | No R5–R8 walk-lifecycle hunk; Dev changed it too. The extra `skipped/outcomes/recovered` fields in the walk-status API ship later with the author/UI work. |
| `public/trails.html`, `public/dashboard.html` (M) | UI | — | **UNREL** | dashboard.html also changed on Dev. |
| `public/autosims-walk.html` (M) | R3 UI: never show skipped/blocked steps as executed | — | **OPT (D3)** | No Dev overlap, no dependency; makes the R3 outcomes honest in the viewer. Recommend including. |
| `bunfig.toml` (M) + `lib/test-spawn-guard.ts` (+test) (U) | Windows test-server leak guard in the test preload for **every** test | none (`closure` shows no R5–R8 import) | **UNREL** | Changes every test run; not needed. Overlay tests all passed with Dev's own bunfig. |
| `devhandover.md`, `docs/steel-remote-browser.md` (M) | Steel docs/handover | — | **OPT** | Ship with the Steel commit if D1=B. |

### B2. Test files and fixtures
| File | Covers | Class |
|---|---|---|
| `trails-r8b-ownership.test.ts`, `trails-r8b-owner-worker.e2e.test.ts` | R8B | REQ |
| `trails-r8-lifecycle-fencing.test.ts` | R8A | REQ |
| `trails-reaper.test.ts` (M) | R7/R5 sweeps | REQ |
| `trails-r5-worker-recovery.test.ts`, `trails-r5-click-drop.test.ts`, `trails-runner-unknown-click.e2e.test.ts`, `trails-worker-death.e2e.test.ts` | R5 | REQ |
| `trails-replay-precheck.test.ts`, `trails-auth-wait.test.ts`, `trails-author-guards.test.ts`, `trails-replay-multichain.test.ts`, `trails-runner-{multi-mutation,idempotency,recovery,auth-wait}.e2e.test.ts` | R3/R4 | REQ |
| `test-fixtures/serve-pending-actions.mjs`, `serve-fixture.mjs`, `pending-actions/index.html`, `slow-login/index.html` | fixtures for the e2e files | REQ |
| `trails-r4-recovery.test.ts` | R4 | **DEFER (D2)** — imports `trail-journey`, which imports `stepOutcomeOf` from the **working-tree** `trails-author.ts` (does not exist at HEAD or Dev). Needs the author work. |
| `steel-provider.test.ts` | Steel | **D1** — passes only with `trails-browser-page.ts` |
| `trails-browser-page.test.ts` | Steel | D1; known pre-existing safeClose hang — do not gate on it |
| `trails-author-loop-recovery.test.ts`, `trails-author-reliability.test.ts`, `trails-creds*.test.ts`, `trail-journey.test.ts`, `objective-preflight.test.ts`, `author-preflight-route.test.ts` | author/creds | UNREL |

### B3. Docs and scripts (no runtime dependency)
Docs: `docs/autosims-r3-replay-audit.md`, `r4-recovery-audit`, `r5-safety-audit`, `r6-release-readiness`, `r8-worker-ownership-audit`, `r8b-ownership-rollout`, `r8-final-validation`, `autosims-dev-promotion-review`, this manifest; `autosims-r8-dev-rollout-report.md` is a record of a blocked attempt — **OPT** (omit or keep as history). Scripts: `scripts/steel-lifecycle-local.mjs`, `steel-walk-local.ts`, `post-retry-probe.mjs` (local Steel/diagnostic tools; **OPT** — they require a local Docker Steel and are not used by tests).

## C. Excluded — never stage
| Item | Reason |
|---|---|
| `prototype/local.db`, `local.db-shm`, `local.db-wal` | Tracked + modified local databases. **Do not stage, delete, reset or overwrite.** Plan uses explicit paths only (never `git add -A`/`-u`/`.`). |
| `prototype/nul` (744 KB), `prototype/console.log(String(m.isTestRunner())))` (0 B) | Accidental files (reserved device name / shell accident). |
| `prototype/server*.log`, `server*.err.log` (incl. `server39.*`), `prototype/chrome_cdp.log` | Local logs. Kept on disk. |
| `packages/extension/dist-local/`, `packages/sdk/_gen.mjs` | Local build output / scratch. |
| Root `plan*.html`, `investigation-*`, `audit-autosims-hybrid-browser.md`, `autosim-lld.md` | Planning scratch. |
| `.walk-worker/` | Git-ignored build output. |
| Any `WALK_OWNER_FENCE` setting in env/config | Flag stays unset. |
| The 4 stashes, local server processes (PIDs incl. 9568) | Untouched. |

## D. Commit plan (not executed — needs separate approval)
Always `git add <explicit paths>`; run `git diff --cached --stat` and confirm none of §C appears before each commit. Mixed files are **not** split (R3/R4/R5/R7/R8 hunks interleave in the same functions; per-hunk splitting would produce non-deploying intermediates).

**Commit 1 — `feat(autosims): replay safety modules (R3/R4 foundation)`** — additive, nothing imports them yet.
`prototype/lib/trails-author-guards.ts`, `trails-author-guards.test.ts`, `trails-replay-precheck.ts`, `trails-replay-precheck.test.ts`, `trails-auth-wait.ts`, `trails-auth-wait.test.ts`, `trails-types.ts`.
Depends on: none. Mixed? `trails-types.ts` R3 only; `trails-author-guards.ts` contains inert author helpers. Risk: low (unused until commit 3). Tests: the 3 `.test.ts` files above.

**Commit 2 — `feat(autosims): steel-provider module`** (D1 = A, minimal) — `prototype/lib/steel-provider.ts` only. Needed because `walk-node-bridge.ts` imports `isTestRunner`. Depends on: none. Risk: ships a module whose own tests are deferred. *(If D1 = B instead: add `trails-browser-page.ts`, `trails-browser-page.test.ts`, `steel-provider.test.ts`, `docs/steel-remote-browser.md`, `devhandover.md` — runtime effect: fail-closed browser acquisition when Steel is not configured; run `steel-provider.test.ts` 36/36.)*

**Commit 3 — `feat(autosims): walk lifecycle R5–R8 (recovery, fencing, ownership; migration owner_id)`**
Source (all mixed, whole-file): `prototype/lib/db.ts`, `trails.ts`, `trails-runner.ts`, `trails-trigger.ts`, `walk-node-bridge.ts`, `trails-click.ts`.
Tests: `trails-reaper.test.ts` (M), `trails-r5-worker-recovery.test.ts`, `trails-r5-click-drop.test.ts`, `trails-r8-lifecycle-fencing.test.ts`, `trails-r8b-ownership.test.ts`, `trails-replay-multichain.test.ts`, e2e: `trails-r8b-owner-worker`, `trails-worker-death`, `trails-runner-unknown-click`, `trails-runner-multi-mutation`, `trails-runner-idempotency`, `trails-runner-recovery`, `trails-runner-auth-wait` (`.e2e.test.ts`); fixtures: `prototype/test-fixtures/serve-pending-actions.mjs`, `serve-fixture.mjs`, `pending-actions/index.html`, `slow-login/index.html`. Optional (D3): `prototype/public/autosims-walk.html`.
Depends on: commits 1 and 2 (static imports). The `owner_id` migration is in `db.ts` — **exactly once**, in this commit only. Risk: highest — behaviour changes visible even with the flag off (fenced `finishWalk`, refused re-arm, atomic resume, R7 first beat). Tests: see §E.

**Commit 4 — `docs(autosims): R3–R8 audits, validation and rollout`** — the docs in B3 (+ optional R5 scripts). Depends on: none. No runtime effect.

**Then:** merge `origin/Dev` into the branch (dry-run clean; `db.ts` is the only overlap), re-run §E, and deploy with `WALK_OWNER_FENCE` unset using the 11-step checklist in `docs/autosims-r8-final-validation.md`.

## E. Validation of this manifest (empirical)
Throw-away tree = `origin/Dev` (`2718c537`) export + the commit-1/2/3 files (merged `db.ts`), Dev's own `bunfig.toml`, no other working-tree file.
| Check | Result |
|---|---|
| Unit: ownership, lifecycle fencing, reaper, R5 worker/click, multichain, precheck, auth-wait, steel (with D1=B), bridge, trigger, resume-claim, resume-race — 13 files | **222 pass, 0 fail** |
| E2E (one file per run): owner-worker 1/1, worker-death 2/2, unknown-click 6/6, multi-mutation 11/11, idempotency 3/3, recovery 8/8, auth-wait 5/5 | **all pass** |
| `trails-author-guards.test.ts` + Dev's `db-transient-retry.test.ts`, `error-response.test.ts` on the merged `db.ts` | 24/24 |
| Every named import in every `lib/*.ts` + `server.ts` of the Dev+overlay tree resolves to an existing export of the shipped modules | 653 imports checked, 0 missing (the one flagged, a type re-export of `Client`, is a regex artifact) |
| Untracked modules required at runtime all included | `trails-author-guards`, `trails-replay-precheck`, `trails-auth-wait`, `steel-provider` ✔ |
| Local DB / generated artifact in ship set | none ✔ |
| Migration count | `ADD COLUMN owner_id` ×1 ✔ |
| Flag | no reference in `deploy/`, `.env*`; default off ✔ |
| Not run | full suite, remaining shards, CI, remote Steel/Turso, Dev; `bun build` bundling check inconclusive (fails on an external Playwright dependency for every file, including unchanged ones) |
Without D1=B, the 5 failing `steel-provider.test.ts` tests are expected (they exercise `trails-browser-page.ts`); they are therefore not part of commit 2 in the minimal plan. `trails-r4-recovery.test.ts` fails to load in the overlay (needs `trail-journey` → author work) and is deferred (D2). The earlier 5 author-loop failures are 5 s timeouts (pass at `--timeout 30000`) and concern deferred files.

## F. Unresolved decisions
1. **D1 — Steel policy:** A (default here): ship `steel-provider.ts` only (bridge dependency, no behaviour change) · B: ship the whole Steel unit incl. `trails-browser-page.ts` and docs (fail-closed browser acquisition; needs confirmation that Dev has Steel/`KLAV_ENV` configured).
2. **D2 — R4 recovery test / author work:** defer `trails-r4-recovery.test.ts` (+ `trail-journey`) until the author/preflight work ships, or ship `trails-author.ts` and friends (touches files Dev also changed; larger review).
3. **D3 — `public/autosims-walk.html`** (R3 honest step display): include (recommended) or defer; and whether R3's API status fields in `server.ts` ship now (not in this plan).
4. **D4 — extras:** `docs/autosims-r8-dev-rollout-report.md` (blocked attempt) and the three R5 scripts: include or omit.
5. Confirm handling of `prototype/local.db*` (left modified on disk, never staged) and the line-ending policy (git warns LF→CRLF on 10 files; none of them in commit 1–2, several in commit 3 — check `.gitattributes`/autocrlf so the commit does not rewrite whole files).
6. Approval to commit, and a separate approval for any deploy and for enabling `WALK_OWNER_FENCE`.

## G. Verdict
**Ready for explicit commit approval** — with the §F decisions (D1–D3 have safe defaults stated above). Not blocked: the refreshed Dev baseline (41 new commits) merges cleanly with the ship set, the ship set is self-contained and passes its tests on top of the new Dev, and it requires no mixing of unrelated work beyond the interleaved R3/R4/R5/R7/R8 hunks that live in the same lifecycle files (shipped together deliberately).

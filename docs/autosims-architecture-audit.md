# AutoSims — architecture, functionality, stability and gap audit

Audit only. No product code was changed, no process restarted, no commit/push. `:4317`, PID 28836, Docker/Steel were not touched. No project 789 / PX4 / customer data. No secrets appear here (a scan of the detail files found none).

Tree audited: `C:\Node\klavity`, branch `Balaji_autosim-demo-stability` @ `1250628f` plus uncommitted edits.
Method: five parallel read-only reviews (backend/DB, Explore+AI, Replay+browser, frontend/reporting, security+tests), then my own spot checks. Detail with ~76 numbered findings, per-area feature tables and dead-code lists is in `docs/autosims-audit/`:
`backend.md` (B-xx), `explore-ai.md` (EXP-AI-xx), `replay-browser.md` (RB-xx), `frontend.md` (F-xx), `security-tests.md` (S-xx).

**Verification labels.** CODE-REVIEWED = read, not run. UNIT-TESTED = covered by a passing test. RUNTIME-VERIFIED = I or an agent reproduced it by running code. UNVERIFIED = needs the stated evidence. Nothing here was exercised end to end against a live Steel + LLM walk in this audit (Steel `:3000` was off-limits); walk-level runtime facts come from earlier work in this session (see §6).

---

## 1. Executive summary

- **Health: usable for supervised demos, not production-ready.** The core loop (author a trail with an LLM, crystallize it, replay it in a browser, report findings) works on the happy path and has strong lifecycle fencing and recovery code with good unit coverage. The weak points are the edges: unsafe-by-default mutation handling, missing guards on navigation and share links, silent truncation/failure paths, and a test setup that does not exercise the real browser paths in CI.
- **Architecture maturity: medium.** Sensible modules (author / runner / reaper / steel-provider / fencing), but a 17k-line `server.ts`, a 10.7k-line `db.ts`, a 40k-line `dashboard.html`, in-memory queues and no schema constraints.
- **Biggest risks (all evidenced):**
  1. **Business mutations are not safe.** Guards (F1/F3/no-retry) are switched off on pages that look like login pages (RB-02), are narrower than replay's list (EXP-AI-02), and a heal can click a different record's button (RB-03). Duplicate-POST (F2) is only mitigated in a fixture.
  2. **Server-side browser can be pointed anywhere** (no SSRF guard on author/walk `base_url`, S-02/B-10) and **attachment keys are trusted** (path traversal / cross-tenant object read, S-01/F-10).
  3. **Share links are weakly enforced** (passcode missing on live view and on finding write/file routes, S-03/F-04/RB-08; revoke not project-scoped).
  4. **Run start is not what the docs say.** A second Run on the same project queues in memory and the POST hangs; no 409, no run id, lost on restart (B-01, RUNTIME-VERIFIED).
  5. **CI does not run any real-browser AutoSim test** and the default 5 s timeout makes loop-recovery flaky.

---

## 2. Existing architecture (as found in code)

```
Browser UI  public/dashboard.html (AutoSims view, ~lines 38500-40700)
 + autosims-walk.html (walk detail), autosims-walk-report.html (public share)
   │  fetch /api/trails/*, /api/autosim-projects/*, /api/sims*, SSE /…/live
   ▼
server.ts (Bun.serve, ~17k lines): session/ext_ bearer auth → resolveProject(membership) → route handlers
   │                                   │
   │                                   ├─ share/report: trails-share.ts, trails-report.ts, PDF (Node subprocess)
   ▼                                   ▼
Business logic (lib/)
  Author (Explore): trails-author.ts ── trails-author-model.ts (LLM, OpenRouter) ── guards, checkpoints, preflight
        └─ crystallize → trails-crystallize.ts / trails-codegen.ts (Playwright export)
  Run (Replay):     trails-runner.ts walkTrail ── replay-precheck (R3) ── click/heal/vision ── judge/findings
  Lifecycle:        trails-reaper.ts, trails-scheduler.ts, trails-trigger.ts, R8/R8B fencing (flag OFF by default)
  Slots/queue:      trails-browser.ts withWalkSlot (in-memory, ≤10 waiters per project)
   │
   ▼
Browser infra:  trails-browser-page.ts (Playwright/CDP) ── steel-provider.ts (Steel API :3000 / cloud)
                walk-node-bridge.ts + walk-worker.ts (Node worker; needed because Playwright launch hangs under Bun on Windows)
   │
   ▼
Storage: SQLite/libSQL (lib/db.ts) tables trail_*, run_steps, author_sessions, sim_*; S3 or local PUB_DIR for screenshots/recordings/attachments
Outputs: findings (trails-findings-*), HTML/PDF report, share tokens, connectors (Jira) for filing
Separate subsystem: Sims (personas) — sim-review*, sim-walk, sims-oracle, sim-preview (guards SSRF per redirect hop)
```

Notes: `/trails` and `/autosims` are redirected to `/dashboard?view=autosims`; `public/trails.html` (3.2k lines) is dead code with ~15 tests still asserting on it (F-01). Walks run through the Node worker on Windows; in-process Playwright under Bun/Windows hangs (RUNTIME-VERIFIED, 45 s acquire timeout seen in `trails-runner-replay.e2e`).

---

## 3. Functionality inventory and validation matrix

Status labels as requested. "Runtime" = reproduced by running code in this audit or earlier in this session.

| Area / feature | Status | Evidence level | Main limitation |
|---|---|---|---|
| SIM create / edit / presets | WORKING | code + UI tests (source-string) | no UNIQUE index (check-then-insert); partial PUT wipes fields (P3) |
| SIM duplicate | NOT IMPLEMENTED | code | no duplicate action; only name check |
| SIM delete | PARTIALLY | code | leaves dangling traits/edits/run state |
| SIM Run / Stop | WORKING (Run/Stop) | code | stale "Running" after refresh (F-06) |
| SIM pause / resume | NOT IMPLEMENTED as SIM feature | code | trail pause + paused-walk secret exist; no UI for secret resume (F-08) |
| SIM history | PARTIALLY | code | "View all walks" dead; walk list API has no consumer (F-02) |
| AutoSim wizard (objective, clarify, preflight) | WORKING / clarify PARTIAL | code + unit | clarify rejects 4-8 digit answers (P3) |
| Explore: author loop, kref snapshot, checkpoints, resume | PARTIALLY | unit + earlier runtime | silent snapshot truncation, auth-gate pause dead, resume loses form state |
| Explore: auth-wall pause (`needs_auth`) | NOT WORKING | **runtime-verified (pure fn) + my grep** | `isAuthGate` never parsed (EXP-AI-01) |
| Explore: F1 mutation guard | PARTIALLY | unit + runtime | narrow verbs; unlabeled submit; Pay/Create (EXP-AI-02) |
| Playwright export (codegen) | PARTIALLY | code | drops hover/keyPress/upload/wait; asserts not awaited (EXP-AI-06/07) |
| Replay: walkTrail, steps, retries, heal | PARTIALLY | unit + fixture e2e | see RB-02/03/04/06/07/10 |
| Replay: R3 precheck | PARTIALLY | unit | skips Confirm/Submit/Continue/Next chains (RB-05) |
| Replay: F3 gate / no-retry | PARTIALLY | fixture e2e | off on pages detected as non-app (RB-02) |
| Replay of trail without login steps | NOT WORKING | **runtime-verified (this session)** | runs signed out, 17/18 fail; no auth preflight (RB-04) |
| Browser infra: Steel + Node worker | PARTIALLY | unit + earlier runtime | timeouts vs deadline (RB-11), teardown w/o timeouts (RB-12), leak on late acquire (RB-13), worker drops options (RB-14) |
| Run start / queue / "already running" | NOT WORKING as documented | **runtime-verified (probe)** | queues, POST hangs (B-01) |
| Cancel | PARTIALLY | code | orphaned walk: `{ok:false}` ignored by UI; no "cancelled" state (B-04, F-07) |
| Lifecycle fencing, reaper, resume claim, worker-death class. | WORKING | **unit-tested (69 + earlier suites)** | R8B ownership fence OFF by default |
| Scheduler | PARTIALLY | code | stamp not compare-and-set; queued occurrences lost (B-03) |
| Findings, judge, severity, dedup | PARTIALLY | unit | judge reads 200/500 project findings then filters (EXP-AI-15, RB-09) |
| Report view, replay, PDF (authenticated) | WORKING | runtime (this session) | attachment disposition; PDF timeout leaves renderer running (RB-16) |
| Share links | PARTIALLY | code | passcode gaps, revoke unscoped, `?pc=` in URL |
| Walk detail / share page Live view | NOT WORKING | code | SSE named events vs `onmessage` (F-03) |
| File finding to Jira | PARTIALLY | code | no atomic claim → duplicates; generic errors (F-09) |
| Credits / budget | PARTIALLY | unit | booked after work, cannot block; authoring never reserves (EXP-AI-14) |
| Auth + project isolation on trails routes | WORKING | code + tests | gaps: S-01, S-05, revoke |
| Walk recordings / HAR / trace | PARTIALLY | code | unredacted artifacts; traces have no route (RB-17) |
| Workspace roles | PARTIALLY | code | viewer denied; no admin/member split on destructive actions |

---

## 4. Consolidated findings (merged across the five reviews)

Duplicates merged: share revoke = B-07 = F-05 = S-09 = RB (P3); attachment key = F-10 = S-01; base_url SSRF = B-10 = S-02 = EXP-AI-20; share live/passcode = F-04 = S-03 = RB-08. Full per-finding tables (expected, actual, root cause, evidence file:line, impact, fix, validation) are in the detail files.

### P0 — critical
None confirmed as data loss at runtime. The nearest are P1 items below with a plausible severe outcome; I did not exploit any of them.

### P1 — high
| ID | Module | Issue | Label |
|---|---|---|---|
| B-01 | run start | 2nd Run on same project hangs in in-memory queue; no 409/runId; lost on restart; idle timeout 180 s | RUNTIME-VERIFIED |
| B-02 | worker lifecycle | Node worker does not exit when server dies; no SIGTERM handler; a new walk can run alongside | CODE (runtime UNVERIFIED) |
| RB-01 | evidence | Resolved credential can land in stored step error text (Playwright `fill("<value>")` message; scrub only applied to rrweb) | message RUNTIME, storage CODE |
| RB-02 | mutation safety | F1/F3/no-retry require `detectAuthState==="app"`; pages with email/username/password fields detected as non-app, so Save can be retried and F3 gate skipped | probe RUNTIME |
| RB-03 | heal | Heal/vision can click another record's "Complete" | CODE |
| RB-04 | replay | No auth preflight/storageState; signed-out replay fails every step (+2.5 s wait and optional paid vision call each) | CODE; outcome RUNTIME (session) |
| EXP-AI-01 | explore | `isAuthGate` never parsed → auth wall is a plain stall | RUNTIME (pure fn) |
| EXP-AI-02 | explore | F1 verbs narrower than replay list; unlabeled submit; repeated Pay/Create allowed | CODE + earlier unit |
| EXP-AI-04 | explore | Snapshot truncated silently (24,000 chars in code; ~12 KB seen at runtime, discrepancy UNVERIFIED) | CODE |
| EXP-AI-06/07 | codegen | Export drops steps, un-awaited asserts, OTP typed literally | CODE |
| EXP-AI-14 | credits | Reserve after work, errors swallowed, authoring never reserves | CODE |
| S-01 | security | Author attachment `key` unvalidated: `join(PUB_DIR,key)` traversal without S3; any bucket key with S3 | CODE |
| S-02 | security | No SSRF/private-IP guard on author/walk `base_url` (only `https?://`) | CODE (impact depends on Steel placement) |
| S-03/F-04/RB-08 | share | Passcode not enforced on live view and on finding write/file; live frames skip PII masking | CODE |
| F-01 | frontend | Dead `trails.html`/`autosims-walks.html` kept alive by ~15 tests | CODE |
| F-02 | frontend | "View all" walks goes nowhere (redirect drops project) | CODE |
| F-03 | frontend | Live view on walk page + share page can't show frames (SSE event names) | CODE |

### P2 — medium (selected; all in detail files)
B-03 scheduler non-atomic/queued-run accounting; B-04 no "cancelled" state, cancel at step boundary only; B-05 un-caught DB errors in a step turn the walk into a crash; B-06 plaintext paused secret + paused walk never reaped (needs temp-DB test); B-08 CI poll mints 30-day public token each time; B-09 resume drops viewport/attachments; S-04 `$` in passwords corrupted by `replaceAll` (RUNTIME-VERIFIED); S-05 `{{cred:…}}` has no origin binding, so a member can send a password to their own site; S-06 default-context page reuse / possible profile persistence across walks (UNVERIFIED); RB-05 R3 skips Confirm/Submit chains (probe RUNTIME); RB-06/07 retried unlisted verbs, swallowed failed click; RB-10 single-shot assertions; RB-11 Steel/watchdog 360 s shorter than scaled deadline → healthy long walk killed and restarted from step 1; RB-12/13/15/16 teardown, leak, kill, PDF renderer; RB-14 Node worker drops options; RB-17 unredacted HAR/trace; EXP-AI-03 verifier fails open without key; EXP-AI-08 verification re-executes authored mutations; EXP-AI-09 resume loses form state; EXP-AI-10 crystallize not atomic; EXP-AI-11 error mislabels, `Retry-After` ignored, ~13 min worst case vs 300 s deadline; EXP-AI-12 random model per step, no temperature/seed, /opsadmin weights ignored; EXP-AI-13 daily cap global across tenants; F-06 stale Running, F-07 cancel hang, F-08 no secret-resume UI, F-09 duplicate Jira filing, F-11 `/api/trails/:id/runs` unreachable; RB-18 `trails-runner-replay.e2e` fails because it runs `walkTrail` in-process under Bun/Windows (inferred from timing).

### P3 — low
Sim duplicate/unique/dangling data, retention gaps (artifacts, S3, author_sessions), no FKs/indexes (`trail_runs(project_id, started_at)`), status enum drift, `unsafe-inline/eval` CSP, OPTIONS reflects Origin, attachment type/quota, CSRF-adjacent notes, defence-in-depth XSS spots, stray untracked files, duplicated `esc()`/poll loops.

### Previously known and still open (from earlier work)
Two extra `trails-author.e2e` failures vs Dev (14/3 vs 16/1, cause unidentified; security agent suspects the modified author/browser-page/runner files); F2 only mitigated in the fixture; F3 gate breadth and `blocked_uncertain` label reuse; legacy trails with duplicate steps need re-authoring; fixture key store non-atomic.

---

## 5. Architecture-level issues
- **Coupling / size:** `server.ts` 17k, `db.ts` 10.7k, `dashboard.html` 40k lines; business rules (auth detection, verb lists, retry rules) duplicated in author, runner, replay-precheck and classifier with different lists (the root of EXP-AI-02, RB-02, RB-05, RB-06).
- **In-memory orchestration:** walk slots/queues, cancel signals, live-watch state live in process memory; restart or two processes break guarantees (B-01, B-02, B-03, B-04, RB-08).
- **No schema integrity:** no FKs, status as free text, no UNIQUE where needed, missing indexes.
- **Two parallel frontends/snapshot engines/dead pages** that diverge and carry misleading tests.
- **Trail model lacks preconditions:** a trail does not record "authenticated start state", so authored-signed-in trails break on replay (EXP-AI-08, RB-04).
- **Safety logic is heuristic per page** (`detectAuthState`) instead of an explicit, tested mutation-intent model.
- **Doc drift:** `autosim-lld.md` is wrong on 409-on-running, session/slot order, column lists, per-query projectId, API list (backend agent). `audit-autosims-hybrid-browser.md`: G1/G4/G6/G7/G9 confirmed, G8/G11 outdated. `docs/steel-remote-browser.md` matches code.

## 6. Stability assessment (failure scenarios)
Source: backend agent table (1–15) plus runtime facts from this session.
| Scenario | Status |
|---|---|
| Page refresh / tab close of running walk | Handled server-side; UI shows stale Running (F-06) |
| Backend restart mid-run | Partial: boot sweep + stale heartbeat reap (~4 min as Running); worker may outlive (B-02); queued runs lost (B-01) |
| Browser crash / CDP / Steel session loss | Partial: classified (blocked_uncertain for mutation clicks, tested); long-walk timeout mismatch (RB-11); teardown leaks (RB-12/13). Steel "unreachable" seen once, transient (runtime) |
| AI provider down / rate limit | Partial: retries exist; `Retry-After` ignored, no runtime fallback, mislabelled errors (EXP-AI-11) |
| DB failure | Partial: un-caught inside steps → whole walk "crash" (B-05) |
| Screenshot upload fails | Handled (backend agent) |
| Feedback persistence fails | Unhandled (B-05) |
| Pause during action / cancel | Partial; no cancelled state |
| Resume already running | Handled (atomic claim, unit-tested) |
| Start same SIM/project twice | Not handled as documented (B-01) |
| Many SIMs at once | Serialised by slot (throughput bound) |
| Stuck forever | Partial; watchdog exists, paused walk never reaped (B-06 unverified) |
| Complete/fail but UI Running | Partial (F-06) |
| Partial results lost | Partial (B-05, crystallize non-atomic) |
Scenarios 16–20 of the brief were not separately enumerated by the backend agent beyond the above.

## 7. Performance assessment (measured only)
No load or concurrency benchmark was run, so no throughput numbers are claimed. Measured/observed: fixture e2e walk ≈ 15.6 s for 4 tests via the Node worker; in-process Playwright under Bun/Windows hangs until the 45 s acquire timeout; `trails-author-loop-recovery` times out at the default 5 s under load (memory ≈ 2.6 GB free) but passes 81/0 at 60 s; B-01 probe shows the queued POST unsettled while a slot is held (idle timeout 180 s). Structural bottlenecks (code-derived, not measured): per-project single walk slot, ≤10 queued waiters; per-step 2.5 s waits on a failing replay (RB-04); 200/500-row project-wide findings fetches; no artifact retention for S3 objects; random-model-per-step LLM latency.

## 8. Security assessment
Baseline good: all trails/autosim-projects/sims-runs routes require session or `ext_` bearer plus project membership; lookups project-scoped; test-account secrets AES-GCM at rest, admin-only management; preview SSRF guarded per redirect hop; no SQL injection in sampled queries; no exploitable stored XSS found (defence-in-depth only).
Issues by priority: S-01 / S-02 / S-03 (P1); S-04 `$` password corruption (runtime), S-05 credential exfil via attacker site, RB-01 credential in evidence, B-06 plaintext paused secret, B-07 revoke scope, B-08 token minting, RB-17 unredacted artifacts (P2); S-07/08/10/11/12 (P3). Exploitation was not attempted for any item.

## 9. Testing gaps
- ~650 test files; ~230 AutoSims/SIM related. By kind: ~21 real-Chromium fixture e2e, ~54 server-spawn route tests, ~47 source-string tests, ~134 pure/injected unit tests; frontend: ~136 files read HTML as text, none exercises DOM/SSE/timers.
- **CI runs `bun test --path-ignore-patterns '**/*.e2e.test.ts'` at 5 s default** (`.github/workflows/ci.yml:96`): no real-browser AutoSim test runs in CI.
- Test runs in this audit: all passing for precheck 10, auth-wait 10, steel-provider 36, walk-node-bridge 12, walk-evidence 29, classification 5, step-retry 7, browser-retry 5, pause-secret 7, creds 11, pdf-render-node 3, mutation-safety e2e 4/4, objective-otp 15, trails-share 10, url-guard 36, attachments 5, sim-preview 16, plus 69 backend lifecycle unit tests. Known failing on Dev baseline too: `trails-runner-replay.e2e` 2/4, `trails-author.textfirst` (stale string "PROJECT INSTRUCTIONS:" vs "—"). Explore/AI sample: 212 pass, 26 skip, 2 fail (one load timeout).
- **No coverage** for: passcode on live/write routes, attachment-key rejection, base_url SSRF, `$` passwords, IDOR/viewer matrix, cross-project revoke, Steel session isolation, replay of a trail without login, auth-gate parsing, full UI→author→walk→share→PDF e2e, quota 402 with enforcement on, SSE event names.
- **Strategy:** (1) set `[test] timeout = 30000` and run the e2e set in a sharded CI job with Chromium and one retry, known-red files on an expected-fail list; (2) table-driven security tests; (3) replace source-string UI tests with behaviour tests for SSE, polling and cancel; (4) nightly real-Steel + real-LLM smoke including cookie isolation between walks; (5) first fix the in-process-Bun replay e2e harness (RB-18).

## 10. Prioritised action plan
**Before any further feature work (P1, small each):**
1. Parse `isAuthGate` (one line + test). 2. Make F1/F3/no-retry independent of `detectAuthState` (treat "unknown/auth-looking" as guarded) and share one verb list across author, runner, precheck. 3. Validate attachment keys (prefix by project, reject `..`). 4. Add private-host/SSRF guard on `base_url` with a local-dev switch. 5. Enforce passcode + PII masking on every `/shared/*` route; scope revoke by project. 6. Return 409/queued state with a runId from Run when a slot is busy. 7. Add auth preflight to replay and record an "authenticated start" precondition on the trail; fail fast with one clear error instead of 17 failures. 8. Scrub resolved credentials from step evidence; fix `replaceAll` replacer. 9. Fix SSE listener names; remove or redirect dead pages and their tests.
**P2 (stability):** SIGTERM handler + worker parent-exit; atomic scheduler stamp; "cancelled" state; try/catch + retry around finding/step writes; align Steel/watchdog timeout with the scaled deadline; teardown timeouts; credit reservation before work; `Retry-After`/fallback; atomic crystallize; paged findings by runId; Jira filing claim.
**P3:** schema constraints/indexes, retention, split `server.ts`, delete dead code.
Open question carried from earlier: bisect the two `trails-author.e2e` failures vs Dev.

## 11. Recommended target architecture
**Necessary:** (a) persistent run queue in the DB with states `queued → running → terminal (incl. cancelled)` and a single worker lease/heartbeat per run, so Run returns immediately, restarts recover queued runs and two processes cannot double-run; (b) one mutation-intent policy module (verbs, auth-state, record-level precheck) imported by author, runner and precheck; (c) trail preconditions (auth state, start URL, test account) validated before every replay; (d) one URL/navigation guard (SSRF) used by author, walk and preview; (e) a share-link service enforcing token, passcode, masking and scope uniformly; (f) DB constraints and indexes.
**Optional later:** provider abstraction with fallback and deterministic model selection per run (temperature/seed), event bus instead of polling+SSE mismatch, splitting `server.ts` into route modules, per-walk isolated Steel profiles verified by a nightly test, idempotency keys in the target applications (F2 is an application-side fix).

## 12. Final conclusion
1. **Reliable?** Not yet. Lifecycle recovery is solid; safety, isolation and orchestration are not.
2. **Genuinely working:** SIM create/edit/presets/Run/Stop; wizard; authoring happy path; replay of a self-contained trail on the fixture; lifecycle fencing/reaper/resume claim (unit-tested); authenticated PDF/report/replay views; auth and project scoping on trails routes.
3. **Partially working:** Explore edge cases, codegen export, replay mutation safety, R3 precheck, browser infra under long walks, share links, Jira filing, credits, findings gating, real-time status.
4. **Broken:** auth-gate pause, run-already-running behaviour (B-01), Live view on walk/share pages, "View all" walks, replay of trails lacking login steps, `$` passwords.
5. **Not implemented:** SIM duplicate, SIM-level pause/resume, paused-walk secret UI, walk-history pagination, trace retrieval, a cancelled state.
6. **Weakest architecture points:** in-memory orchestration; duplicated heuristic safety logic; no preconditions on trails; no integrity constraints; monolithic files.
7. **Biggest stability risks:** mutation guards off on form pages, duplicate or wrong-record mutations; run queue lost on restart; worker outliving the server; long-walk timeout mismatch.
8. **Production?** No. Acceptable for supervised internal demos on disposable data with the P1 list tracked.
9. **Fix before new features:** the nine P1 items in §10 and CI e2e coverage.
10. **Roadmap:** (1) week 1: P1 items + CI tier; (2) next: run queue, cancelled state, timeouts, credits; (3) then policy-module consolidation, schema constraints, dead-code removal; (4) later: provider abstraction, nightly Steel/LLM smoke, route modularisation.

## Limits of this audit
Not run: any walk against Steel, ffmpeg recording, server-route runtime tests for the share/live endpoints, scheduler double-fire, orphan worker after server death, paused-walk reaping, resume dropping attachments (all UNVERIFIED, need the runtime test named in the detail files). The ASP vendor script, test-accounts UI, CI-tokens, `sims-digest.ts`, `sim-ui-identity.ts` and mock SIM pages were not deep-reviewed. Agent findings are model output; I re-checked EXP-AI-01 myself (grep confirms `isAuthGate` is never read from the model reply in `parseAuthorAction`) and the rest are as reported, so line numbers should be re-confirmed before fixing.

---

## Addendum A — Phase 0 results (what changed in this audit after real execution)

Source: `docs/autosims-remediation-roadmap.md` (Phase 0), `docs/autosims-regression-test-plan.md` (Phase 0). Nothing in the product was changed.

**New product findings (not in the first audit)**
- **N-1 (P1, RUNTIME-VERIFIED, FIXED in the stability pass, see the roadmap section "Stability pass 1"; the text below describes the original defect):** one click step invoked a still-visible button's JS/inline `onclick` handler **twice** (`lib/trails-click.ts:230-244`, post-click re-invocation). Business impact: the business action of a replayed Save/Complete/Pay/Send button can run twice while the walk is GREEN. Not detected by F1-F3 or any pre-existing test. A button that hides itself after the click is invoked once.
- **N-2 (P3):** `navigate` ignores its step `timeoutMs`.
- **N-3 (P2, environment-specific, FIXED in the stability pass):** the Node walk worker could not upload step screenshots when S3 is configured (stub client threw, silently). The server now uploads on the worker's behalf and a failed upload is logged; remaining limits: recordings/HAR/trace are still unavailable in the worker (RB-14).
- **D-1 (P3):** a Dev test (`trails-runner-vision.e2e`, low-confidence heal) is stale after the sign-in wait was added; identical on pristine Dev.

**Audit claims updated by runtime evidence**
| Claim | Update |
|---|---|
| B-01 (2nd Run hangs) | **RUNTIME-VERIFIED** at trigger level (15 ms vs 6.3 s), HTTP level (21 ms vs 8.2 s, 9 ms vs 13.4 s on Linux) |
| B-02 (orphan worker) | **Confirmed on Linux** (worker finishes the walk after the server stops); on Windows the worker dies with the server and the row stays `running` ≥120 s. The earlier "unverified" is now platform-dependent |
| B-04 (cancel stored as red) | **RUNTIME-VERIFIED** in the dashboard: terminal ≈10 s after Cancel, red, error `cancelled` |
| F-06 (no polling after refresh) | **RUNTIME-VERIFIED in a real browser**: still `running` 15 s after the backend finished |
| F-07 (cancel of an orphan hangs) | **RUNTIME-VERIFIED in a real browser**: `cancelling…` persists, row stays `running` |
| RB-04 (signed-out replay) | **RUNTIME-VERIFIED**: 3-step trail → 0 green, 1 red, 2 red in ≈7 s; sessions do not leak between walks |
| RB-10 (single-shot assertion) | **RUNTIME-VERIFIED**: text true after 1.5 s → RED |
| RB-18 (`trails-runner-replay.e2e` 2/4) | **Closed as a harness problem**: now 5 pass / 1 skip / 0 fail |
| "`trails-author.e2e` 14/3 vs 16/1, cause unidentified" | **Explained**: the developer `.env` (`OPENROUTER_API_KEY`); not code. Now 16/1 = Dev |
| EXP-AI-14 (credits) | downgraded to P2 (credits are soft by design in Phase 1) — see roadmap §1 |
| §9 "CI excludes all real-browser AutoSim tests" | **Addressed in code** by the `replay-e2e` job (not yet run on GitHub; see roadmap) |
| §9 "no automated test for the dashboard UI behaviour" | now 5 real-browser tests (running, refresh, cancel, restart, orphan cancel) |
| `trails-author.textfirst` 5/1, `loop-recovery` 73/8 | now 6/0 and 81/0 (stale assertion; default timeout) |

**Revised conclusion on Replay Mode.** Replay is **not stable**. The baseline passes 95 tests (17 skipped on Windows only; 112 pass on Linux) and 0 fail, but 13 of those passing tests are deliberate characterisations of defects (`[KNOWN ...]`; the cancel test is labelled "BASELINE or KNOWN B-04"), and 3 are expected-fail tests of the desired behaviour (`[DESIRED N-1]`, `test.failing`). Working today: the core flow, login and non-login journeys, dynamic and re-rendered elements, evidence and finding persistence, crash/disconnect recovery, mutation-safety invariants, status sync while the page stays open. Not working or unsafe: N-1 (double handler execution), B-01 (concurrent run queueing), B-02 (worker lifetime), F-06/F-07/B-04 (refresh, cancel), RB-04/RB-10, N-3.


**Stability pass 2 status (uncommitted).** B-02 (worker aborts when the server pipe closes; server aborts walks on SIGTERM/SIGINT), F-06 (dashboard polls while a walk is running) and F-07 (Cancel ends an unowned running walk) are fixed with before/after tests; the hard-kill recovery window (stale reaper, up to ~120 s) and the missing `cancelled` status (B-04) remain; N-2 awaits a decision. Details: `docs/autosims-remediation-roadmap.md`, "Stability pass 2".

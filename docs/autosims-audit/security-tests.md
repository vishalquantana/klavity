# AutoSims security + test-coverage audit (read-only, code review)
Tree: C:\Node\klavity\prototype, branch Balaji_autosim-demo-stability. No repo files modified, no live system touched.
Labels: CODE-REVIEWED / UNIT-TESTED / RUNTIME-VERIFIED / UNVERIFIED. Severity P0 (exploitable now, severe) .. P3 (hardening).
Line numbers are server.ts unless a file is named.

## Positive baseline (verified by reading)
- Every /api/trails/*, /api/autosim-projects/*, /api/sims/runs* route calls sessionEmail||bearerEmail then resolveProject (member check), and every walk/author/step/screenshot/replay/recording lookup is project-scoped (getWalk(projectId, runId), run_steps WHERE project_id=?, getAuthorSession(projectId,..)). No cross-project IDOR found on authenticated read paths (11480-12420, 8097-8160). /api/sims/runs/:id does getSimRun then projectAccess(run.projectId). CODE-REVIEWED.
- Test-account secrets: AES-GCM-256 (lib/crypto.ts:20), random IV, key from KLAV_SECRET; create/rotate/delete admin-only (15510-15560); list never returns secrets; resolved values not logged; LLM context gets length only (lib/trails-browser-page.ts:274). OTP bypass refused in production (lib/trails-creds.ts). UNIT-TESTED (trails-creds 11/0, objective-otp 15/0 re-run now).
- Share tokens: 32 random bytes, stored as sha256, 64-hex path regex, per-IP rate limits, expiry+revoke, passcode brute-force limiter (8/min per token+IP). PDF/HTML report builder escapes every interpolation (lib/trails-report.ts esc()); shared report page escapes via esc() before innerHTML (public/autosims-walk-report.html:88-282). Masking withholds screenshots. CODE-REVIEWED.
- SQL: every dynamic fragment inspected in db.ts/server.ts/lib/trails-*.ts/autosim-projects.ts/test-accounts.ts is a server-built column list or placeholder list with bound args; no user-controlled string reaches SQL text. CODE-REVIEWED (grep-sampled, not exhaustive over 17k-line server.ts).
- Preview SSRF: sim-preview.ts uses isSafeUrl + guardNavigations per hop (redirect-safe) + final-URL recheck; real-Chromium test sim-preview-ssrf-redirect.real.test.ts. url-guard 36/0, sim-preview 16/0 re-run now. UNIT-TESTED.
- Cookies HttpOnly + SameSite=Lax (lib/auth.ts:55); real responses on /api/trails carry no CORS headers, so cross-site read/CSRF-with-cookie is blocked. Bearer must be ext_ token (2010).

## Findings

### S-01 (P1) Attachment key is client-supplied and never validated -> arbitrary object / file read
- Expected: a fixture key must be one the caller's project just uploaded.
- Actual: POST /api/trails/author takes attachments[].key verbatim (server.ts:11947-11957), stores it on the trail manifest; runner/author later call getObjectBytes(ref.key) (lib/trails-attachments.ts:51-52) and push the bytes into a file input on the member-chosen base_url site. Only check: non-empty string.
- Root cause: key not bound to project or prefix (the .../attachments/<ts>-<uuid>.<ext> shape is not enforced).
- Evidence: server.ts:11950-11956; lib/trails-attachments.ts:51; lib/s3.ts:252-261. When S3 is NOT configured (local/dev/self-host), getObjectBytes does join(LOCAL_PUB_DIR, key), so a key like ../server.ts or ../.env reads any file the server user can read (path traversal). When S3 is configured, any key in the shared bucket (other tenants' attachments/screenshots/recordings) can be named; UUIDs make guessing hard but keys leak via logs/DB/exports.
- Impact: cross-tenant exfiltration (needs key knowledge) in prod; arbitrary local file read in any non-S3 deployment. Exfil channel = the attacker-controlled target site receiving the file as an upload.
- Fix: on create, require the key to match the attachments prefix regex and reject "..", record upload ownership (project id) and verify; add resolve+startsWith guard in the getObjectBytes local branch.
- Verification: CODE-REVIEWED (not exploited; no test asserts rejection).

### S-02 (P1/P2) No SSRF / private-network guard on AutoSim author and walk navigation
- Expected: base_url / goto targets obey the same public-https guard used for previews.
- Actual: author route only requires ^https?:// and <=500 chars (server.ts:11963; also 8665). guardNavigations is installed only in sim-preview.ts:86/169 (grep: no other caller). Step-screenshot endpoints (12085, 12286), replay and live SSE then return what the browser saw.
- Impact: any project member can aim the AutoSim browser at http://169.254.169.254, localhost:4317, internal admin UIs, or anything the Steel host can reach, and read back screenshots/DOM text. Severity depends on Steel network position: remote cloud Steel limits blast radius (P2); local Steel/Docker or AUTOSIM_ALLOW_LOCAL_CHROMIUM on the app box reaches the app's private network (P1). Local http targets are a legitimate dev use, so the guard needs an env switch/allowlist, not a blanket deny.
- Fix: env-aware guard (deny private/link-local/metadata unless KLAV_ENV=local or project allowlist) at author-create, walk-run (trail.baseUrl), plus guardNavigations on author/runner pages. Note sim-preview calls guardNavigations with optional-call (?.), which fails open if a page impl lacks it.
- Verification: CODE-REVIEWED.

### S-03 (P2) Share passcode bypassable on live view and on all write actions
- Expected: a passcode-gated link gates every token-scoped endpoint.
- Actual: passcode enforced only on /shared/walk/:t/data, /shared/walk-replay, /shared/walk-report (9396-9405, 9518-9524, 9542-9548). NOT enforced on GET /shared/walk-live/:t (9447-9455, live CDP screencast), POST /shared/walk/:t/findings (9459), POST /shared/walk/:t/findings/:id/file|dismiss (9490). The token alone suffices. The file action calls fileFindingById with realFiler -> creates tickets in the project's real connector (rate limit 60/min/IP only).
- Impact: someone with the URL but not the passcode can watch a running walk live, inject/dismiss findings, and file external tickets. Also passcode travels as ?pc= query (logs/history) and is stored as unsalted sha256 (offline brute force if DB leaks; 8 attempts/min online). Whether a bare link holder should be able to file/dismiss at all is a product decision.
- Fix: one requireSharePasscode helper used by every /shared/walk* handler; header/POST body instead of query; scrypt/argon2; optional can_review flag on tokens.
- Verification: CODE-REVIEWED; existing test covers only /data passcode (server.walk-report.route.test.ts:657).

### S-04 (P2) Test-account password containing dollar sequences is mangled at fill time
- Expected: resolved credential typed exactly.
- Actual: out.replaceAll(whole, resolved) (lib/trails-creds.ts:126 and :152) interprets $$, $&, $` and $' in the replacement string. RUNTIME-VERIFIED: replaceAll("{{cred:a:password}}", "Pa$$word$&x") returned "Pa$word{{cred:a:password}}x" (placeholder text leaks into the typed value).
- Impact: login failures (reds, retries, possible test-account lockout) for strong passwords containing those sequences; same for autosim_auth secrets. Reliability, not confidentiality.
- Fix: replaceAll(whole, () => resolved); add unit test with $$, $&, $1.
- Verification: RUNTIME-VERIFIED (ad-hoc bun snippet in scratchpad ra.ts); no existing test covers it.

### S-05 (P2) Non-admin members can use admin-managed credentials against any site
- Expected: only admins can cause stored secrets to be typed, or credentials are origin-bound.
- Actual: GET /test-accounts lists names to any member; POST /api/trails/author lets a member pick any testAccount and any base_url (11963-11971); {{cred:name:password}} resolves at run time with no check that the page origin matches the account's site (resolveCredRefs(projectId, value) has no origin parameter; trails-runner.ts:1692).
- Impact: a member (or ext_ Bearer holder) can exfiltrate a test account's plaintext password/OTP by authoring an AutoSim against a site they control. Admin-only password management is nominal. Needs membership, so P2.
- Fix: bind account to allowed origins (or AutoSim project base URLs) and refuse resolve on mismatch; or restrict "use account" to admins.
- Verification: CODE-REVIEWED (not exploited).

### S-06 (P2) Cross-walk browser isolation relies on external Steel config; /tmp/steel-chrome persistence UNVERIFIED
- With STEEL_API_KEY each acquire creates a fresh Steel session and releases it (lib/trails-browser-page.ts:1305-1338, 1774-1785): isolated. But PuppeteerHandle.newPage() reuses browser.pages()[0] of the default context (1189-1191), and the no-key branch connects straight to cdpBase with a no-op release (1787-1788), so all walks would share one Chrome profile (cookies/localStorage/logged-in state) and, if overlapping, the same tab. steel-provider.ts policy says Steel is required, so the branch should be unreachable but is not removed. Concurrency is also limited by the single walk slot (WalkBusyError), which hides the problem.
- No reference to /tmp/steel-chrome exists in the repo (grep over ts/md/yml/sh/html), so whether the local Steel container persists a profile across sessions cannot be confirmed from code. Residual risk: walk logged in as account A leaves session cookies visible to the next walk of another project.
- Fix: createBrowserContext() (incognito) per walk; delete the no-key branch; request non-persistent Steel profile; e2e asserting empty cookies at walk start.
- Verification: CODE-REVIEWED / UNVERIFIED (persistence).

### S-07 (P3) Literal MFA codes remain in objective text and trail intent
- objective-preflight.ts:143 warns but allows ("remain in the objective text"). The code is stored encrypted on the account, but plaintext stays in author_sessions/trail rows, the PDF Objective line, and shared report JSON (trail.intent) unless project masking is on. Low (test codes). CODE-REVIEWED.

### S-08 (P3) ext_ Bearer tokens carry the user's full Trails authority
- bearerEmail is accepted on all /api/trails/* (11486) with the user's role although comments call these narrow-scope. A token held by the browser extension on customer sites can start authors/walks, mint public share links, cancel, resume with a secret, read screenshots. Project-bound tokens are limited to one project. Consider scope claims. CODE-REVIEWED.

### S-09 (P3) Share revoke is not project-scoped
- DELETE /api/trails/walks/:runId/share/:tokenId calls revokeShareToken(tokenId) with only the id (12380-12390; lib/trails-share.ts:138-146 WHERE id = ?). Any member of any project who learns another project's wst_ row id can revoke it (PATCH extend is scoped). IDs unguessable, so low. Fix: add project_id/run_id to WHERE. CODE-REVIEWED.

### S-10 (P3) OPTIONS preflight reflects any Origin with credentials on ALL /api/*
- server.ts:3538-3541 + widgetCorsHeaders (1456-1466): allow-origin = request Origin, allow-credentials true for every /api/ path. Real responses only get CORS headers on isWidgetCorsPath and cookies are SameSite=Lax, so no practical exploit today, but it is one change from exposure. Restrict preflight to isWidgetCorsPath. CSP also allows unsafe-inline and unsafe-eval (3508), so any XSS would be unmitigated. CODE-REVIEWED.

### S-11 (P3) Preview SSRF residuals
- DNS-rebinding TOCTOU between isSafeUrl lookup and Chromium's own resolution; sub-resource requests not guarded (blind only); guardNavigations?.() fails open. UNIT-TESTED for redirects; rebinding UNVERIFIED.

### S-12 (P3) Attachment upload validation
- /api/trails/author/attachments: 25 MB bounded read (good), no type allow-list, filename only truncated, stored private under attachments/, extension from filename; runner sanitises the tmp filename (trails-attachments.ts:46). Acceptable; add per-project quota and content-type allow-list. CODE-REVIEWED.

### Not found / not confirmed (to avoid speculation)
- No SQL injection, no stored XSS in report/PDF/shared page, no plaintext secret logging, no unauthenticated /api/trails or /api/sims endpoint found. The Steel API key is embedded in the CDP connect URL query (apiKey=, trails-browser-page.ts:1336-1337); I found no code that logs connectUrl, keep it out of error text. UNVERIFIED at runtime. rrweb replay of target-site DOM on the klavity origin: sandbox behaviour of the Replayer iframe not verified (UNVERIFIED).

## Test inventory (prototype/lib/*.test.ts + prototype/*.test.ts)
Total test files in tree: 650. AutoSims/SIMs-relevant (name-pattern heuristic, approximate): ~230.
- Fixture e2e with real Chromium (*.e2e.test.ts): 21 in lib/ (trails-author*, trails-runner* x9, trails-journey, trails-network-mocks, trails-select-widget, trails-snapshot, trails-target-check, trails-trigger, trails-worker-death, trails-r8b-owner-worker, sims-onpage-journey, autosim-clarify-ui) + real-browser describe.skipIf(!RUN) blocks (trails-page-role-selectors, trails-semantic-selectors). They use scripted AuthorModel and file:// fixtures (no LLM, no Steel). trails-author.e2e, trails-runner.e2e, trails-worker-death self-skip unless the file is named on argv.
- Server-spawn route tests (Bun.spawn of server.ts on a temp DB): ~54 (server.trails*, server.walk-report.route, server.test-accounts.route, server.autosim-*, server.sim-*).
- Source-string assertions (read server.ts / public/*.html and regex it): ~47 files (autosim-*.test.ts, dashboard-sim-*.test.ts, autosims-copy-unified, new-autosim-close-guard). They prove text exists, not behaviour.
- Pure logic / injected-dependency unit tests: ~134 (trails-creds, objective-*, steel-provider, url-guard, trails-share, R8 fencing/ownership/resume-claim, replay-precheck, mutation-classification, walk-resilience hermetic).
- LLM/Steel/S3-needing: none need live keys by design (fake model; fake S3 in the attachments route test). Skipped: v1-runs-report presign (skipIf !s3Configured), server.simwalk (skipIf browser guard blocks loopback), real-browser blocks gated by RUN flags.
- CI (.github/workflows/ci.yml:96): bun test --path-ignore-patterns '**/*.e2e.test.ts' with the default 5 s timeout. ALL real-browser AutoSim e2e tests are excluded from CI and run only by hand. bunfig.toml: maxConcurrency=1, preloads tmpdb cleanup + Windows spawn guard; no timeout, no retry.
- Known (given): trails-author-loop-recovery 4-8 fail at the 5 s default, 81/0 at --timeout 60000 -> CI default is a flake source (fix: bunfig [test] timeout). trails-author.textfirst 5/1 and trails-runner-replay.e2e 2/4 fail identically on pristine Dev (pre-existing red). trails-author.e2e 14/3 here vs 16/1 Dev: unexplained delta of 2; suspect the modified trails-author.ts / trails-browser-page.ts / trails-runner.ts in the working tree, bisect first.
- Re-run now with --timeout 60000: trails-creds 11/0, objective-otp 15/0, trails-share 10/0, steel-provider 36/0, url-guard 36/0, trails-attachments 5/0, sim-preview 16/0. RUNTIME-VERIFIED.

## Coverage map
| Workflow | Coverage | Gap |
|---|---|---|
| SIM lifecycle (create/active/run/stop/preview) | many route + source-string tests | many are text assertions on dashboard HTML |
| Explore/Author (LLM drive) | author-guards, loop-recovery, resume, reliability, scripted e2e | real-model quality and real-Steel path untested; e2e not in CI |
| Replay | runner-replay.e2e (red on Dev), replay-precheck, multichain, idempotency, mutation-safety e2e | main replay e2e is red on baseline |
| AI integration | scripted models; judge, vision, findings-gate units | no contract test against real OpenRouter shapes |
| Browser automation | fixture e2e (manual only), browser-page units | Steel/CDP puppeteer path covered only by mocks |
| Concurrent execution | walk-queue, resume-race, r8b-owner-worker e2e, fencing | nothing on two walks sharing a Steel profile/context |
| Failure recovery | worker-death e2e, reaper, r4/r5 recovery, resume-claim | e2e manual only |
| DB consistency | fencing, retention tests | no migration up/down test for new columns |
| End-to-end UI -> author -> walk -> report | none automated | only clarify UI e2e |

### Workflows with NO automated coverage
1. Passcode on /shared/walk-live and on shared findings/file/dismiss (S-03).
2. Attachment key validation / path traversal at author-create (S-01); only the happy-path 201 is tested.
3. SSRF/private-IP rejection on author/run base_url (S-02).
4. Dollar-sequence passwords through resolveCredRefs (S-04).
5. Systematic cross-project IDOR matrix and viewer-role denial over every /api/trails/* route.
6. Share revoke across projects (S-09).
7. Real Steel session create/connect/release, the no-key fallback branch, and browser-context isolation between consecutive walks.
8. Full journey UI -> POST author -> activate -> walk -> share -> PDF in one test.
9. Billing/quota gates (autosimFlows 402) with enforcement on.
10. Spend/rate abuse of POST /api/trails/author beyond the single-slot busy check.

## Proposed test strategy
1. Tier 0 (CI, deterministic): pure/injected tests + route tests on temp DB. Set bunfig [test] timeout = 30000 to remove the load flake; keep maxConcurrency = 1.
2. Tier 1 (new CI job): install Playwright Chromium, run the *.e2e.test.ts set with KLAV_E2E=1, sharded, --timeout 60000, 1 retry; keep the known-red baseline (textfirst, runner-replay.e2e) in an explicit expected-fail list so new reds stand out.
3. Table-driven security tests: IDOR matrix (two projects + viewer) over every /api/trails|sims|autosim-projects route; passcode matrix over every /shared/walk* route; attachment-key rejection; base_url SSRF rejection; $$ password; revoke scoping.
4. Tier 2 (nightly, secrets available): one real-Steel + real-LLM smoke against a fixture site asserting context isolation (cookie from walk 1 absent in walk 2) and Steel session release.
5. Prefer behaviour tests over new source-string tests; keep source-string tests only as cheap regression locks.
6. Before the demo: bisect the trails-author.e2e 14/3 vs 16/1 delta against the modified working-tree files.

# AutoSims audit - frontend, reporting, project/workspace management

Scope: C:\Node\klavity\prototype (read-only). Method: static code review plus grep cross-reference of UI fetch() calls against server.ts routes. Nothing was executed, no DB touched. "UNIT-TESTED" in this area almost always means a source-string / function-extraction test, which does NOT prove runtime behaviour.

Labels: CODE-REVIEWED / UNIT-TESTED / RUNTIME-VERIFIED (only facts supplied by the caller) / UNVERIFIED.

## 0. Architecture map (what is actually live)

| File | Lines | Served? |
|---|---|---|
| public/dashboard.html | 40,658 | YES - real AutoSims UI lives inside it (initTrailsView, ~38500-40700), SIM tabs ~25000-25550, ASP via vendor/autosim-projects.js |
| public/autosims-walk.html | ~950 | YES - /autosims/walk/:id (server.ts:9357) |
| public/autosims-walk-report.html | ~290 | YES - public /shared/walk/:token (server.ts:9384) |
| public/trails.html | 3,244 | NO - orphaned (see F-01) |
| public/autosims-walks.html | ~300 | NO - orphaned (see F-01) |
| public/auth-router.html, sim-runs.html, vendor/autosim-projects.js, autosim-clarify.js, vendor/autosims-copy.js | - | YES |

Server: trails routes are one gated block, server.ts:11480-12410 (session or bearer, resolveProject, project-scoped queries). Membership check = projectAccess (lib/db.ts:3538): account owner/admin -> admin; project_members admin/member -> ok; viewer -> null. No trails/personas/ASP mutation checks admin vs member role (only `resolved.access` is echoed at server.ts:11509). Any non-viewer member can approve, archive, file to Jira, dismiss, revoke shares.

## 1. Findings

### F-01  P1  Two whole pages (trails.html, autosims-walks.html) are dead code, but ~15 test files "pass" against them
- Expected: tested UI = shipped UI.
- Actual: `/trails` 301 -> `/autosims` 301 -> `/dashboard?view=autosims` (server.ts:9345-9356). No `htmlPage(PUB + "/trails.html")` or `autosims-walks.html` exists anywhere in server.ts (grep). Tests asserting on them: server.autosims-page.test.ts, dead-end-load-screens.test.ts, autosims-copy-unified.test.ts, lib/trails-draft-review-ui.test.ts, lib/trails-resume-ui.test.ts, server.autosims-walks-data.test.ts, autosim-nav-disambiguation.test.ts, project-history.test.ts. server.autosims-page.test.ts header still claims "GET /autosims (serves trails.html)".
- Root cause: KLA-374 ported the page into dashboard.html and left the original plus its tests.
- Impact: green tests give false assurance (a fix in trails.html is invisible to users); ~3.5k lines of duplicate JS to keep in sync (dashboard.html:2802 literally says "keep these selectors in sync"). Copies have diverged (dashboard wizard has Cancel + SSE live view; trails.html wizard has neither).
- Recommendation: delete trails.html + autosims-walks.html, repoint tests at dashboard.html.
- Verification: CODE-REVIEWED.

### F-02  P1  "View all walks" is a dead loop; All-Walks list and /api/trails/walks have no live consumer
- Expected: "View all ->" opens the paginated walk list.
- Actual: dashboard.html:20729 / :39322 link to `/autosims/walks[?project=..]`; server.ts:9353-9356 301-redirects to `/dashboard?view=autosims` (query string dropped, so ?project= is lost: a multi-project user lands on the default project). The link just reloads the same view. `GET /api/trails/walks` (server.ts:11533) and `GET /api/trails/trends` (:11518) are consumed only by the orphaned autosims-walks.html.
- Impact: users cannot reach walk history older than `recentWalks` (lib/trails-dashboard.ts). 301 is permanent so browsers cache the loop.
- Also: `/autosims` and `/trails` redirects drop `?project=` while `/autosims/projects/*` preserves it.
- Recommendation: build the in-dashboard paginated list on /api/trails/walks or hide the link; carry `project` through redirects; use 302.
- Verification: CODE-REVIEWED. UNVERIFIED in a browser.

### F-03  P1  Live-view panel on the walk detail page and the public share page never receives frames
- Expected: running walk shows live screencast.
- Actual: server emits NAMED SSE events (`event: frame\ndata: ...`, lib/trails-live-watch.ts:39, asserted in lib/trails-live-watch.test.ts:26). `autosims-walk.html:541-544` and `autosims-walk-report.html:191-193` use `es.onmessage`, which per the EventSource spec fires only for unnamed events. The dashboard modal (dashboard.html:38596-38625) correctly uses `addEventListener("frame")`. The `end` handler writes raw JSON (`ev.data`) into the note, and `onerror` does not close (EventSource auto-reconnects forever).
- Impact: Live is blank on /autosims/walk/:id and on client share links while a walk runs.
- Recommendation: use addEventListener("frame"/"status"/"end"), JSON.parse, close on terminal error.
- Verification: CODE-REVIEWED (high confidence). No test covers these pages' live code. UNVERIFIED at runtime.

### F-04  P1  Share-link passcode is not enforced on live stream, finding actions or manual-finding add; masking not applied to live frames
- Expected: a passcode-gated link serves nothing without the passcode (KLA-210 comments say so).
- Actual: passcode checked only on `/shared/walk/:t/data` (server.ts:9398-9407), `/shared/walk-replay/:t` (:9521) and `/shared/walk-report/:t` (:9544). NOT checked on `GET /shared/walk-live/:t` (:9448-9456, streams screencast), `POST /shared/walk/:t/findings` (:9461), `POST /shared/walk/:t/findings/:id/(file|dismiss)` (:9494). Live frames also bypass PII masking (data/pdf/replay mask; live calls `liveWatchSseResponse` directly).
- Impact: anyone with the 64-hex URL (not the passcode) can watch a live run, dismiss findings and push findings to the customer's Jira/connector (`fileFindingById` with `realFiler`). A client "read-only" link is a write capability on the tracker. Add-finding is by design (server.walk-report.route.test.ts:281) but should honour the passcode. Rate limits are per-IP only.
- Recommendation: one `requireSharePasscode()` guard on every /shared/walk* route; restrict file/dismiss to authenticated owners or an explicit per-link flag; mask or disable live when masking is on.
- Verification: CODE-REVIEWED. Existing tests cover passcode only on data/pdf/replay.

### F-05  P2  Share-token revoke is not project-scoped (cross-tenant IDOR, low exploitability)
- `DELETE /api/trails/walks/:runId/share/:tokenId` calls `revokeShareToken(tokenId)` (server.ts:12382-12392) -> `UPDATE ... WHERE id=? AND revoked_at IS NULL` (lib/trails-share.ts:138-146): no project_id/run_id condition, unlike PATCH `extendShareToken(projectId, runId, tokenId)`. Any authenticated user with access to any project can revoke another tenant's link if they know `wst_<uuid>`. Ids are unguessable and only listed to the owner, so exploitability is low.
- Recommendation: add `AND project_id=? AND run_id=?`.
- Verification: CODE-REVIEWED.

### F-06  P2  Stale "Running": no polling for in-flight walks after load/refresh; poll gives up after ~210 s
- Expected: a running AutoSim row converges to its verdict; a refresh re-attaches.
- Actual: the only walk poll is inside `runTrail()` (dashboard.html:38630-38660): 80x1.5 s + 90 s grace = ~210 s, then silently `load()` and stops. After a refresh/second tab/teammate's run, the row shows a "Live" button for running status (dashboard.html ~39340) but nothing re-polls. setInterval inventory: dashboard.html:21924-21932 (tickets/stats/overview), :30903 (notifications), :38573 (elapsed text only). `dashLiveTick` refreshes /api/dashboard, not /api/trails/dashboard. Authoring IS re-attached (`reattachActiveAuthorSession`, :40180); walks are not. autosims-walk.html polls /progress (:852) with the same 210 s cap.
- Impact: long walks look Running forever until manual reload; consistent with the runtime-verified "stale tab can show an old error after a restart". The server reaper `sweepStaleWalks` exists (lib/trails-r5-worker-recovery.test.ts) so DB state converges; the UI does not.
- Recommendation: shared poller keyed on any `status==='running'` row in the dashboard payload (visibility-aware, backoff, no fixed cap); restore Cancel on reload.
- Verification: CODE-REVIEWED.

### F-07  P2  Cancel on a walk with no in-process signal looks like success then hangs
- Server returns `{ok:false, queued:true}` when DB says running but no signal exists (server.ts:12309-12320, e.g. after restart). UI ignores the body (dashboard.html:38641-38645; trails.html:1088): button stays "cancelling..." and the poll runs the full 210 s.
- Recommendation: surface `queued` and offer a force-stop; stop the poll.
- Verification: CODE-REVIEWED.

### F-08  P2  Walk "paused / needs secret" has a server route but no UI
- `POST /api/trails/walks/:runId/resume` (server.ts:12323) is called by no page (grep `secretKey` in public/: 0 hits). Re-verify text says "the walk needs a secret" (dashboard/trails ~1542) with no input. NOT IMPLEMENTED in frontend. Author-session resume (stalled/needs_auth) is implemented.
- Verification: CODE-REVIEWED.

### F-09  P2  Filing a finding to Jira: generic error, no double-click guard, non-atomic transition
- UI `act()` (dashboard.html:39431-39441; trails.html:2387) never disables the button; server `fileFindingById` (lib/trails-findings-gate.ts:147-165) does read `queued` -> call connector -> write `filed` non-atomically, so a double click or two teammates can create two Jira tickets.
- All failures return 400 "Could not file (no connector or no such finding)." (server.ts:11747-11757). The real connector error is stored (`recordConnectorFailure`) but only visible after a reload, so users cannot tell auth failure from missing connector.
- Recommendation: atomic claim (`UPDATE ... SET status='filing' WHERE status='queued'`), disable button, return `connectorError`.
- Verification: CODE-REVIEWED.

### F-10  P2  Wizard attachment `key` is client-supplied and not ownership-checked
- `POST /api/trails/author` (server.ts:11946-11958) accepts `attachments[].key` verbatim (max 10) and the runner later uploads that object into the target site's file input. A member could point it at another tenant's key (unguessable CAS keys limit risk) with an attacker-controlled `base_url`. Verify the key was minted for this project.
- Verification: CODE-REVIEWED, exploitation UNVERIFIED.

### F-11  P2  `GET /api/trails/:id/runs` is unreachable
- Route at server.ts:11842-11857 sits inside a block whose entry gate regex (server.ts:11483) allows `walk|approve|steps|journey|judge-persona` only, so `/api/trails/:id/runs` never enters the block. No UI uses it. `/api/trails/:id/judge-persona` passes the gate but dashboard.html has 0 references (judge UI exists only in autosims-walk.html).
- Verification: CODE-REVIEWED. No route test hits it.

### F-12  P3  Clarify UI rejects legitimate numeric answers
- `SECRETISH = /(?<![\w.])\d{4,8}(?![\w.])|.../` (public/autosim-clarify.js:16) blocks any standalone 4-8 digit answer ("2025", "10000", a zip) with "Do not enter passwords or codes". Number-type questions cannot take common values. Server applies a similar rule (lib/objective-preflight.ts, not re-audited here).
- Verification: CODE-REVIEWED.

### F-13  P3  Partial PUT /api/personas/:id wipes fields
- server.ts:7415-7440: `name` defaults "Unnamed", `summary` -> "", `insights` -> [], `avatar` -> null when omitted. The UI sends full objects; a bearer/API partial update destroys data.

### F-14  P3  No role split on mutating AutoSim/SIM actions
- See section 0. Members can archive Trails, approve drafts, file/dismiss, revoke shares, delete test accounts. Probably intended; document or gate destructive ones.

### F-15  P3  Misc robustness
- Replay modal `await r.json()` unguarded (trails.html:995, dashboard equivalent ~38555): a 200 with a bad body leaves "Loading replay..." forever.
- Wizard poll cap (200 x 2 s = 400 s, dashboard.html:40131) then "Timed out - may still be running" with no reattach button (reattach only at view init).
- Three near-identical hand-rolled phased pollers (runTrail, Re-verify, startRunningPoll); no AbortController, so project switch or modal close keeps polling the old project.
- `fetch("/api/trails/author/"+sessionId)` unencoded (dashboard.html:39947, 40133); ids are server uuids so benign.
- Passcode accepted via `?pc=` query (server.ts:9399) so it lands in access logs; passcode hash is unsalted sha256 (lib/trails-share.ts:46), offline-crackable for short passcodes if the DB leaks.
- `/shared/walk-report/:t` PDF is `inline` (opens in tab) while the authenticated PDF is `attachment` (the runtime-verified download behaviour applies to the authenticated route).

## 2. XSS review (innerHTML)
Result: no exploitable stored XSS found in AutoSim code paths. Every page defines `esc()` (& < > " '). A regex scan of innerHTML lines in dashboard.html (38500+), trails.html, autosim-clarify.js, vendor/autosim-projects.js, autosims-walk.html and autosims-walk-report.html for `.error|.message|.title|.name|.reason|.objective|.detail|.summary` without esc/textContent returned 0 hits. Server-built PDF HTML (lib/trails-report.ts) escapes text and attribute values with `esc()`.
Residual / defence-in-depth:
1. `href="'+esc(trail.baseUrl)+'"` (autosims-walk.html:810): esc does not block `javascript:`. Server enforces `^https?://` on author (server.ts:11963), but ASP test-case start URLs (vendor/autosim-projects.js:546 table) were not re-audited. Add a scheme allow-list at render.
2. `prog.outcomeUncertain` is stripped of `<>&` rather than escaped before innerHTML (dashboard.html ~40326): safe in text context, brittle.
3. `klavToast(msgHtml)` (dashboard.html:31813) takes HTML; callers must pre-escape (simExecAction does). A future caller passing raw server text is XSS.
4. The shared report renders anonymously-added finding titles through esc(): OK.
Verification: CODE-REVIEWED (grep-based, not exhaustive over 40k lines).

## 3. API usage vs routes (UI -> server)
- All fetches in the dashboard.html AutoSim section map to existing routes (trails/*, expectations/*, projects/:id/test-accounts, trails-autofile, ci-tokens, sim-matches, reported-pages, page-bugs, widget/sim-deployments, sims/:id/autosim[-objective]). No missing endpoint found.
- Server routes with no live UI consumer: `GET /api/trails/walks` (F-02), `GET /api/trails/trends`, `GET /api/trails/:id/runs` (F-11), `POST /api/trails/walks/:id/resume` (F-08). Judge routes only used by autosims-walk.html.
- Progress status treated as `!== "running"` = done, so `paused`/`needs_auth` are treated as finished by runTrail (Re-verify special-cases them, dashboard ~1487).
- loadData redirects on 401; 403 "No access" falls into a generic "Couldn't load" retry.

## 4. Data isolation / permissions
- Trails block: every query takes `projectId` from `resolveProject` (never from the body); step screenshot, cancel, resume, pdf, share mint/list/extend use project-scoped lookups. Isolated, with exceptions F-05 and F-10.
- Project-bound bearer tokens honoured by resolveProject (server.ts:2033).
- ASP routes (server.ts:11312) resolve project then `asp.*(pid, ...)`; a test_case_id from another project is "unknown" (server.ts:11973). Not exhaustively reviewed.
- Viewer role correctly gets no access (lib/db.ts:3547).
- Share links: 256-bit random token, sha256 at rest, expiry + revoke checked (lib/trails-share.ts:69-92). Good; gaps in F-04.

## 5. Feature status

| Feature | Status | Note |
|---|---|---|
| AutoSim wizard (name/url/objective/viewport/account) | WORKING (CODE-REVIEWED; string tests) | client min 15 chars vs server min 10 |
| Objective clarify (422 -> questions -> resubmit) | PARTIALLY WORKING | F-12; e2e test lib/autosim-clarify-ui.e2e.test.ts exists |
| Preflight (server) | WORKING | other auditor's area |
| Authoring live progress, cancel, reattach, resume stalled | WORKING (CODE-REVIEWED) | |
| Draft review / edit / reorder / delete / Re-verify / Activate | WORKING | tests extract real functions (partly executable) |
| Run now (POST /walk), progress, cancel | PARTIALLY WORKING | F-06, F-07 |
| Live dashboard modal | WORKING | named events handled correctly |
| Live view on walk detail page + shared page | NOT WORKING | F-03 |
| Walk detail page + rrweb replay | WORKING | Replay button only on RED AutoSims (RUNTIME-VERIFIED) |
| Walks list "View all" / history pagination | NOT WORKING / NOT IMPLEMENTED in live UI | F-02 |
| Pause/resume walk with secret | NOT IMPLEMENTED (UI) | F-08 |
| Trail pause/resume/rename/archive | WORKING | PATCH /api/trails/:id |
| Schedule (cron) set/clear | WORKING (CODE-REVIEWED) | |
| PDF report download | WORKING | attachment disposition RUNTIME-VERIFIED; 429 busy handling UNVERIFIED |
| Share link mint/list/extend/revoke/passcode | PARTIALLY WORKING | F-04, F-05 |
| Public share report (data/replay/pdf) | WORKING | masking applied; live/actions not (F-04) |
| Findings -> Jira (file/dismiss), autofile toggle | PARTIALLY WORKING | F-09 |
| Expectations/Guards board | WORKING (CODE-REVIEWED) | |
| AutoSim Projects/groups/test cases | WORKING (not deep-reviewed) | vendor/autosim-projects.js 798 lines |
| Test accounts CRUD, CI tokens | WORKING (not deep-reviewed) | |
| SIM create/edit/delete/preset | WORKING (CODE-REVIEWED) | POST dedupes name+role and returns existing (200, `existing:true`) |
| SIM duplicate | NOT IMPLEMENTED | no clone UI; dedupe blocks same name+role |
| SIM Run/Stop (per-user), Activate/Deactivate (project-wide) | WORKING | optimistic + revert; UNIT-TESTED by function extraction (dashboard-sims-run-stop.test.ts) |
| Sim runs page (sim-runs.html) | WORKING | AbortController timeout at :696 |
| Real-time status sync UI<->API<->DB | PARTIALLY WORKING | F-06 |
| Workspace/project isolation | WORKING with 2 gaps | F-05, F-10 |

## 6. Dead code and duplicates
- public/trails.html (3,244 lines) and public/autosims-walks.html: unreachable; duplicated inside dashboard.html (runTrail, healDiffFor, draft review, replay, live, wizard, pollAuthor copy-pasted).
- Duplicated `esc()` in 7+ files; three poll loops; two diverged wizard implementations.
- Mock pages under public/ (sim-studio-*.html, sims-onboarding-mocks.html, sims-first-run-mock/final.html, rightclick-mockups.html): serve status not verified.
- prototype/lib/dogfood-debug*.ts and dogfood-diagnose*.ts: ad-hoc scripts in lib/.
- Untracked junk: prototype/console.log(String(m.isTestRunner())) (stray file), packages/sdk/_gen.mjs.
- Unreachable route GET /api/trails/:id/runs (F-11).

## 7. Test quality note
About 136 test files read dashboard.html/trails.html/autosims-walk as text; about 92 use extractFn / `new Function` to execute extracted functions with stubbed globals (better than regex, but no DOM, network, timers or SSE). Nothing covers: SSE event names on the walk pages (would have caught F-03), the /autosims/walks redirect (F-02), passcode on live/actions (F-04), share-token revoke scoping (F-05). Recommend one browser smoke test per screen (wizard -> run -> live -> report -> share) against a fixture server.

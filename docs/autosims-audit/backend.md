# AutoSims backend / walk-run lifecycle / DB audit (read-only)

Scope: C:\Node\klavity\prototype (branch Balaji_autosim-demo-stability, working tree as found). Nothing in the repo was modified. No running process touched. No write to prototype/local.db, no PX4/customer data.
Verification done: code reading; 69 pure unit tests on temp DBs (trails-r8-lifecycle-fencing, trails-reaper, trails-r5-worker-recovery, trails-run-retention, sim-run-state: 69 pass / 0 fail); one in-memory runtime probe of the walk-slot queue (scratchpad\audit\q.mjs, imports lib/trails-browser.ts only, no DB).
Labels: CODE-REVIEWED / UNIT-TESTED / RUNTIME-VERIFIED / UNVERIFIED.

---------------------------------------------------------------------
## 1. Top findings (ordered)

### B-01  P1  Second "Run" on the same project does NOT 409; it silently queues and the HTTP request hangs
- Expected: route comment (server.ts:11862-11865) and autosim-lld.md section 5 say a 2nd concurrent trigger returns 409 "A walk is already running".
- Actual: withWalkSlot queues up to KLAV_WALK_QUEUE=10 waiters per project (lib/trails-browser.ts:270-284). runWalkNow only resolves after the slot is acquired AND startWalkOwned inserted the row (lib/trails-trigger.ts:132-137, 183-184). So the 2nd..11th POST /api/trails/:id/walk (and POST /api/trails/author, which wraps withWalkSlot inside withAuthorSlot, trails-author.ts:2117) block with no runId and no DB row until the walk(s) ahead finish. 409 only on the 11th.
- Root cause: LLD/route comment describe the pre-KLA-266 single-slot behaviour; deferred promise `started` is tied to slot acquisition.
- Evidence: RUNTIME-VERIFIED (q.mjs: with one slot held, a 2nd withWalkSlot for the same project stayed unsettled after 300 ms, walkPoolStats = activeWalks 1, queuedWalks 1, then ran after release). Bun.serve idleTimeout is 180 s (server.ts ~16930) so a request queued behind a long walk is cut by the server while its waiter stays queued.
- Impact: "start same Sim twice" = two sequential walks of the same trail (business mutations twice); user sees spinner/network error, retries, queue grows (each retry is another queued walk). UI cannot show "queued" because no row exists. Queue is in-memory: restart drops queued walks with no record (and scheduled ones are lost without a "missed" row, see B-05).
- Recommendation: create the run row first with status queued (or reject if the same trail already has running/queued), return 202 immediately; add a per-trail in-flight guard; fix comment/LLD.
- Label: RUNTIME-VERIFIED (queue) + CODE-REVIEWED (HTTP consequences).

### B-02  P1  Server restart orphans the Node walk worker; it keeps driving a browser/mutating a business flow with no parent
- Expected: parent death stops the worker.
- Actual: lib/walk-worker.ts:10-17 only listens for stdin lines ("abort"); there is no `rl.on("close")`/stdin-end handler and the parent has no exit hook (server.ts has no SIGTERM/SIGINT handler; only unhandledRejection at 16924). walk-node-bridge.ts:95 hard-stop timer lives in the dead parent. The worker writes run_steps and beats trail_runs.last_beat_at itself (runner beatTimer, trails-runner.ts:1088), so the row stays 'running' while the orphan lives, the new process's boot sweep leaves it alone (fresh beat, db.ts:2294-2297), and the new server can start a second walk of the same trail concurrently (slot map is per-process).
- Impact: duplicate execution of a mutating flow after any restart/deploy during a walk; UI says Running for up to deadline + 3 min stale window (+ up to 60 s reaper tick). Only matters where AUTOSIM_NODE_WALK / bun+win32 is used (shouldUseNodeWalkWorker, walk-node-bridge.ts:23-27), which is the local/Windows setup; on Linux/prod the in-process path is used (restart kills everything).
- Evidence: CODE-REVIEWED. Not reproduced (would require restarting the server, forbidden). To verify: start a walk, kill only the Bun server PID, observe node walk-worker.mjs survivor and trail_runs beats.
- Recommendation: worker exits on stdin 'close'/'end' (parent gone) and on a parent-pid poll; parent registers SIGTERM/SIGINT to abort active walks and mark rows interrupted.
- Label: CODE-REVIEWED (worker-orphan UNVERIFIED at runtime).

### B-03  P2  Scheduler double-fire across two processes and queued-then-lost scheduled runs
- tickScheduler stamps scheduled_last_run_at with a plain UPDATE (trails.ts:128-130; trails-scheduler.ts:266,274) after a non-atomic read. Blue/green (documented in db.ts:2199, R-docs) runs two processes against one DB, each with startTrailScheduler (server.ts:16985): both can read "not yet fired" and both launch. No compare-and-set.
- tryLaunchScheduled awaits runWalkNow, which (B-01) queues instead of throwing WalkBusyError, so the retry queue/"skipped"/"missed" accounting (trails-scheduler.ts:154-246) is effectively dead until the 11th waiter; a scheduled occurrence waiting in the in-memory queue when the server restarts leaves no row at all (stamp already written, no trail_runs row, not "missed"), so schedule-coverage (computeScheduleCoverage, trails.ts:483) silently overstates.
- Label: CODE-REVIEWED.
- Recommendation: atomic claim `UPDATE trails SET scheduled_last_run_at=? WHERE id=? AND (scheduled_last_run_at IS NULL OR scheduled_last_run_at<?)` and require rowsAffected=1; create the run row at enqueue time.

### B-04  P2  Cancel is not authoritative: unsignalled cancel leaves the row running, then it becomes red/stalled, not "cancelled"
- Walk: POST /api/trails/walks/:id/cancel returns {ok:false, queued:true} when no in-process signal exists (server.ts:12313-12320). Nothing is recorded or retried; the row stays 'running' until the reaper marks it red "stale heartbeat" (db.ts:2400-2408). Same for author cancel (server.ts:12033-12040): a session whose worker is gone ends as `stalled` (resumable) with a stale-heartbeat reason, not cancelled.
- A signalled cancel is only honoured at the next step boundary (trails-runner.ts:1101); a walk waiting for a secret ignores the signal for up to 10 min (resolvePauseSecret loop, trails-runner.ts:1369-1392 never checks opts.signal).
- There is no `cancelled` walk state: a cancelled walk is stored as status red with summary.error="cancelled" (trails-runner.ts:1101, 1233) so it counts as a red in dashboards/trends/alerts (notifyWalkRed fires, runner 1237).
- Label: CODE-REVIEWED.
- Recommendation: add status/summary flag cancelled and exclude from precision/red alerts; if no live signal, finalize the row directly (fenced UPDATE); check signal in the pause loop.

### B-05  P2  Persistence calls inside a step are not guarded: one transient DB error turns the whole walk into a "crash" RED and loses the in-flight step record
- recordFinding and addRunStep are awaited without try/catch inside runOneStep (trails-runner.ts:1581, 1634, 1781, 1893, 1970, 2089; addStepRunWithShot 1427-1432). Contrast crystallize which wraps in retryTransient. A thrown Turso/network error propagates to the walk catch (1253-1268) which finalizes red "walk failed: ..." with failureKind from the error, and the step after a possibly-applied business action has no run_step row. The summary R5 "outcomeUncertain" text is only produced by the interrupted-walk path, not here.
- Impact: DB failure mid-run (scenario 5) = handled as RED crash, not retried, not resumable; earlier run_steps remain (partial results kept), later steps never run.
- Label: CODE-REVIEWED.

### B-06  P2  Paused walk secret: plaintext in trail_runs.paused_secret_key; paused rows are never reaped
- resumeWalk stores the secret VALUE in paused_secret_key (trails.ts:417-430); the runner reads it then nulls it (trails-runner.ts:1378-1387). If the walk dies between resume and read, or the DB row is read by any report/export (`SELECT *` rowToWalk does not map it, but backups/DB access do), the secret sits in clear text. It is not encrypted though test-account creds elsewhere are (secret_enc).
- sweepStaleWalks/sweepOrphanedWalks select status='running' only (db.ts:2337); a 'paused' walk whose worker died is never finalized (touchWalkHeartbeat keeps beating while paused, db.ts:2387, so a dead worker simply stops beating, but the sweep still ignores 'paused'). It stays Paused forever and resume returns ok:true into nothing. UNIT test coverage for paused rows not found.
- Label: CODE-REVIEWED (paused-forever UNVERIFIED at runtime; needs a temp-DB test: insert paused row with old last_beat_at, call sweepStaleWalks, assert unchanged).

### B-07  P2  Share-token revoke is not project/run scoped (IDOR on a UUID)
- DELETE /api/trails/walks/:runId/share/:tokenId calls revokeShareToken(tokenId) which updates by id only (server.ts:12383-12393; lib/trails-share.ts:138-147). runId and projectId from the route are ignored; PATCH (extend) is correctly scoped (extendShareToken(projectId, runId, tokenId)). Any authenticated member of ANY project who learns a token row id can revoke another tenant's public share link. Token ids are random but are returned by list endpoints.
- Label: CODE-REVIEWED.

### B-08  P2  CI poll mints a new 30-day public share link on every GET
- GET /api/ci/runs/:id mints a fresh walk share token per call (server.ts:10244-10253, comment admits it). Polling every few seconds creates hundreds of valid public URLs per run, none revoked.
- Label: CODE-REVIEWED. Recommendation: mint once per run (store/reuse), or return the share URL only on terminal status.

### B-09  P2  Resume of an authoring session drops viewport and file attachments
- Route builds the resume AuthorRequest with `viewport: null` and no `attachments` (server.ts:12054-12058; auto-resume trails-author.ts:2315-2323 same). author_sessions has no attachments/viewport column (db.ts:900-907; INSERT cols trails-author.ts:1769) and checkpoint_json holds neither (author-checkpoint.ts has no mention). A resumed upload-scenario session therefore loses its fixtures and the crystallized Trail gets the default viewport. test_case_id IS inherited (trails-author.ts:1774).
- Label: CODE-REVIEWED. UNVERIFIED at runtime (needs a resume of an upload session on a disposable site).

### B-10  P2  No SSRF/host restriction on base_url for author/walk
- POST /api/trails/author only checks /^https?:\/\// and length (server.ts:11963); repo grep for private-host/ssrf guards in lib/ and server.ts returned nothing. Any project member can make the server-side browser (local Chromium on the prod box, or Steel) load internal/metadata/loopback URLs, and the result (screenshots, DOM excerpts, replays) is returned to them. Local dev legitimately needs localhost; prod needs an allowlist/deny on RFC1918, link-local, loopback.
- Label: CODE-REVIEWED (negative grep). Impact depends on deployment network.

### B-11  P3  Run/finish ordering: status is terminal BEFORE replay, screenshots, auto-file
- finishWalk (trails-runner.ts:1227) precedes saveReplay (1246), maybeAutoFileWalkFindings (1242) and shot-upload drain (1316 in finally). A UI polling progress sees green/red while Replay/evidence still absent briefly; saveReplay failure is only warn-logged, so a finished walk can permanently lack replay (handled: "No replay for this walk" 404, server.ts:11566). Also resetWalkForRetry (trails.ts:379-390) flips a finished red row back to running and deletes attempt-1 run_steps, so a UI that already showed Red flips to Running again (by design, R8 D4) and attempt-1 evidence is lost.
- Label: CODE-REVIEWED.

### B-12  P3  Persona (SIM) management
- Duplicate prevention is check-then-insert in the route (server.ts:7374-7381) with read-side dedup in listPersonas (db.ts:3827-3840) and no UNIQUE index on personas(project_id,name,role) (db.ts:159-173, 1989-1994). Race => duplicate rows; PUT can rename onto an existing name (no dedup on edit, server.ts:7426-7453) so the later-created row becomes invisible to list AND to PUT/DELETE (both resolve through the deduped listPersonas -> 404), yet still exists and may still be a Trail judge.
- DELETE removes only the persona row (db.ts:4015-4020): sim_traits, persona_edits, sim_run_state_origin rows and trails.judge_persona_id are left dangling (no FKs anywhere). clearSimRuns is only called on deactivate, not delete.
- Any project member (not only admin) can create/edit/delete/global-toggle Sims (server.ts:7365-7500); only /active requires admin (7508). Possibly intended; confirm with product.
- POST /api/sims/:id/autosim (convert Sim to AutoSim, server.ts:8646-8700) does not reject an inactive Sim as judge (the /author route does, 11944) and has no "already converted" guard, so converting twice makes two Trails + two weekly schedules.
- New Sims start inactive (db.ts:3986); presets served pre-project (7349).
- "Running" for a Sim (sim_run_state_origin) is a per-user flag, not a process: it never self-clears, so "Sim shows Running although nothing is running" is by design (sim-run-state.ts header). sim_runs (v1 manual reviews) have status done|error only, and sim_runs.paused_secret_key (db.ts:896) is an unused column.
- Label: CODE-REVIEWED.

### B-13  P3  Retention gaps
- pruneRunHistory (trails-run-retention.ts:55-121) deletes run_steps, walk_replays, walk_judgments, walk_share_tokens, queued/auto_filed findings, trail_runs; it does NOT delete: walk_artifacts (db.ts:1770-1782, gz blobs in the DB), S3 step screenshots / recordings keyed in evidence_json / run recordings, author_sessions (steps_json + checkpoint_json, never pruned; only a 7-day resume window exists), locator_cache for archived trails. 'filed'/'dismissed' findings keep a run_id that no longer exists (dangling, intentional per header). DB and S3 growth are unbounded for those.
- Label: CODE-REVIEWED.

### B-14  P3  Schema: no foreign keys, missing project-level index on trail_runs
- libsql foreign_keys is off and the schema declares none (db.ts:745 comment); all cascades are hand-written (autosim-projects.ts:93-103, retention). Orphan rows are therefore possible on any partial failure.
- trail_runs only indexed (trail_id, started_at) (db.ts:679); dashboard/list/count queries are `WHERE project_id=? ORDER BY started_at DESC` (trails.ts:464-467, 509-514) => full scan/sort as the table grows. run_steps indexed by (run_id, idx) but queried also by (project_id, run_id) (fine). author_sessions has (project_id, created_at) but getActiveAuthorSession/stalled filter on status.
- trail_runs.status has no CHECK/enum: values in use = running, paused, green, amber, red, skip, skipped, missed (trails.ts:287-306 uses skipped/missed; trails-types.ts:130 type omits them, adds needs_auth). Type vs data mismatch.
- Label: CODE-REVIEWED.

### B-15  P3  Orphan hazards when a test case/AutoSim project is deleted
- deleteTestCase/deleteAutosimProject only unlink trails (autosim-projects.ts:93-103, 178-185); a scheduled Trail keeps running after its test case is deleted. By design per comment; flag for product.

---------------------------------------------------------------------
## 2. Failure scenarios 1-20

Status key: HANDLED / PARTIAL / UNHANDLED. All CODE-REVIEWED unless noted.

| # | Scenario | Status | Evidence / behaviour |
|---|---|---|---|
| 1 | Browser crash mid-run | HANDLED (replay), PARTIAL (author) | Replay: infra transport errors classified (isInfraTransportError) and walkTrailWithBrowserRetry re-arms once via resetWalkForRetry with prior executed step idx so mutations are not repeated (trails-runner.ts:751-773, trails.ts:379). Author: watchdog closes browser and stalls with checkpoint (trails-author.ts:661-754, checkpoint verdict 2199-2225). UNIT-TESTED (trails-worker-death, r5 recovery suites passed). |
| 2 | Backend restart mid-run | PARTIAL | Boot sweep ends running walks/sessions with no/old beat (db.ts:128-129, 2279-2299); fresh-beat rows (<3 min, blue/green safety) wait for reaper (60 s tick, 3 min stale) so a row can show Running ~4 min after restart. Author -> stalled/failed accordingly. Queued (not started) walks are lost silently (B-01/B-03). Node-worker orphan survives restart (B-02). UNIT-TESTED for sweeps; restart itself not run. |
| 3 | Page refresh | HANDLED | State is DB-backed: GET /api/trails/author/active (server.ts:12012), /author/:id (12106), /walks/:id/progress (11623), dashboard. Live screencast is in-memory SSE (lost on refresh but rebuilt on reconnect, 11547). |
| 4 | Tab close | HANDLED | Walk/author run server-side in the slot independent of the HTTP request (runWalkNow/runAuthorNow background). EXCEPT queued requests (B-01): request hangs, closing the tab does not remove the waiter. |
| 5 | DB failure | PARTIAL | Heartbeat/touch errors swallowed (runner 1093; author onHeartbeat). DB down > 3 min => live walk reaped red while still running; its late finish is fenced and kept as summary.lateResult (trails.ts:357-366) - good. recordFinding/addRunStep throw => whole walk red (B-05). finishAuthorSession failure => session left running until reaper (trails-author.ts:2266-2275). |
| 6 | Screenshot upload failure | HANDLED | Capture and upload best-effort, never throw (trails-runner.ts:610-640, upload queue 653-707; maxBuffered 64 drops silently via enqueue false). Evidence screenshotKey simply absent -> endpoint 404 "No screenshot" (server.ts:12299). |
| 7 | Feedback (findings) persistence failure | UNHANDLED in walk | recordFinding awaited unguarded (B-05). Auto-file connector failure is handled (best-effort, finding stays queued, trails-findings-gate.ts:116-118; runner 1242). |
| 8 | Pause during action | PARTIAL | Pause is only entered from a secret step (resolvePauseSecret). There is no user pause of a running walk. Trail-level pause (status paused) only blocks new starts (trails-trigger.ts:107) and does not stop a walk already running. Cancel only at step boundary (B-04). |
| 9 | Resume already-running | HANDLED | Author resume: eligibility (trails-author.ts:1980-1987) + atomic claim transaction (2040-2064) => 409 userFacingResumeError (server.ts:12063); concurrency tests passed (resume-claim/race per docs; trails-resume-race.worker.ts). Walk resume: single conditional UPDATE, exactly one winner (trails.ts:417-430); not paused => 409 (server.ts:12331). UNIT-TESTED (lifecycle fencing suite 69/0). |
| 10 | Start same SIM twice | UNHANDLED | Walk: no per-trail guard; queues and runs twice sequentially (B-01); with KLAV_WALK_CONCURRENCY>1 and default per-project cap = global cap (trails-browser.ts:38-45) the same trail can run concurrently (UNVERIFIED). Author: one author session per project at a time (withAuthorSlot, 409 AuthorBusyError, trails-browser.ts:291-293), but only per process. Sim->AutoSim convert twice creates two trails (B-12). Test-case path has "one AutoSim per test case" 409 (server.ts:11979). |
| 11 | Many SIMs at once | HANDLED (by serialization) | Global concurrency 1, per-project round-robin queue 10, then WalkBusyError 409 (trails-browser.ts:218-284). Consequence: head-of-line hang (B-01). Author is single-active (second 409). |
| 12 | Stuck forever | PARTIAL | running: reaper bounds (3 min stale, 60 s tick; walk beat 20 s independent timer). Rows with beat but wedged event loop in-process are not detectable. paused: never reaped (B-06). Resume-claim ghosts recovered after 5 min grace (db.ts:2237-2277). hardStop for Node worker (walk-node-bridge.ts:83,95). |
| 13 | Completed but UI says Running | PARTIAL | Server state is authoritative and terminal write precedes post-processing (B-11), so server-side not stuck; UI staleness is a frontend polling question (not audited here, UNVERIFIED). A Sim's "Running" is a user flag (B-12). Active-author endpoint lists only status running (trails-author.ts:1967). |
| 14 | Failed but UI says Running | PARTIAL | Failure writers: walk catch finalizes red (trails-trigger.ts:159-174), worker death handled via finalizeInterruptedWalk (db.ts:2327), reaper/boot sweep. Remaining window: up to ~4 min after process loss, plus orphan-worker case (B-02), plus re-armed retry flipping Red->Running (B-11). |
| 15 | Partial results lost | PARTIAL | run_steps are written per step (kept on crash), author steps_json + checkpoint per step (kept). Lost: attempt-1 run_steps deleted on browser-loss retry (trails.ts:388); in-flight step record on persistence error (B-05); walk_replays only saved after finish (a crash before finish leaves no replay); queued walks leave nothing (B-01). |

(Scenarios 16-20 were not enumerated in the brief; covered above: orphan worker, scheduler double-fire, cancel semantics, secret handling, resume losing attachments.)

---------------------------------------------------------------------
## 3. State machines (from code)

Walk (trail_runs.status):
- running -> {green|amber|red|skip} via finishWalk (single fenced UPDATE `status IN ('running','paused')`, trails.ts:343-367); running -> red via finalizeInterruptedWalk (db.ts:2327, kinds worker_killed/worker_crashed/heartbeat_stale/server_restart); running <-> paused via pauseWalk/resumeWalk (trails.ts:401-430); red -> running via resetWalkForRetry (only plain red without interruptedBy, trails.ts:379).
- non-run rows inserted terminal: skipped, missed (trails.ts:287-308).
- Writers: runWalkNow (parent), walk worker (run_steps, beats), reaper (60 s) / boot sweep, resume endpoint. Late result of a loser is kept as summary.lateResult. Ownership fence WALK_OWNER_FENCE is OFF by default (db.ts:2346-2349; docs confirm not enabled anywhere), so by default any writer may touch a row; with it ON the owner token gates heartbeat/finish/reset (db.ts:2378-2380). UNIT-TESTED (r8 suites pass).
- Terminal states are final: confirmed in code and by r8 lifecycle test.

Author session (author_sessions.status): running -> {crystallized|stalled|needs_auth|failed} (finishAuthorSession, fenced to running); stalled|needs_auth -> resuming (claim transaction, child row running); resuming -> consumed(crystallized/stalled/needs_auth child) | stalled (restore) | failed (user cancelled); reaper/boot: running -> stalled (usable checkpoint) or failed. Handled well; strongest part of the codebase (UNIT-TESTED).

Draft/active/paused/archived (trails.status): draft -> active only via /approve (server.ts:12211); PATCH may set active/paused/archived; archived terminal per comment but PATCH does not forbid archived->active (server.ts:11796-11807: only draft is special-cased) - CODE-REVIEWED, likely a gap (an archived trail can be re-activated; comment at 11776 says archived is terminal).

---------------------------------------------------------------------
## 4. HTTP API surface (server.ts)

Auth model: block at 11480-11489: session OR bearer, then resolveProject (member|admin). 401 JSON for anon, 403 for no access. No role differentiation inside /api/trails (any member can run, cancel, approve, archive, schedule, share, file findings). Snap-only lock (402) on author/walk/approve/patch only; read endpoints and cancel/resume are not locked (acceptable).

Routes found (all project-scoped through getWalk/getTrail/getAuthorSession(projectId,...) except noted):
GET dashboard, trends, walks(paged), walks/:id, :id/progress, :id/live (SSE), :id/replay, :id/recording(/video), :id/steps/:stepId/screenshot, walks/shared-links, :id/report.pdf; POST :id/cancel, :id/resume, :id/judge, :id/findings, :id/share; DELETE share/:tokenId (UNSCOPED, B-07), PATCH share/:tokenId; findings/:id/file|dismiss; trails: PATCH :id, POST :id/approve, POST :id/walk, GET :id/runs, :id/journey, :id/steps, POST steps/reorder, PATCH/DELETE steps/:stepId, PATCH :id/judge-persona; author: POST author, POST author/attachments, GET author/active|stalled|:id|:id/live|:id/steps/:n/screenshot, POST :id/cancel|resume. Others: /api/ci/token, /api/ci/trails/:id/trigger, /api/ci/runs/:id (kci_ token bound to project, correct), /api/autosim-projects/* (project-scoped, input-validated, UNIQUE dup -> 409), /api/autosim/auth-config, /api/personas*, /api/sims, /api/sims/runs*, /api/sims/:id/{transcripts,profile,autosim-objective,autosim,traits,evolution}.

Validation/errors: bodies parsed with .catch; name/objective/base_url/cron/tz/viewport validated; consistent oops() 500. Idempotency: none on POST walk/author (no Idempotency-Key; B-01/B-10). Timeouts: no per-request timeout; reliance on Bun idleTimeout 180 s.
Other items: PATCH /api/trails/:id/steps/:stepId calls updateTrailStep(projectId, stepId) after checking only that trail :id is a draft (server.ts:12168-12190) - the stepId is not verified to belong to that trail (cross-trail edit within the same project, P3). `/api/trails/walks/shared-links` is handled before the generic walk matcher (ordering dependency, fine). Dead/duplicate: runWalkNow comment says WalkBusyError is thrown synchronously (it is a rejection of an async fn); startWalk wrapper retained alongside startWalkOwned; resetWalkForRetry duplicated doc blocks (trails.ts:369-378).

---------------------------------------------------------------------
## 5. Feature status table (backend area)

| Feature | Status | Note |
|---|---|---|
| Author session create/poll/cancel | WORKING | cancel only step-boundary; unsignalled cancel = B-04 |
| Author resume (stalled/needs_auth) | WORKING (loses viewport/attachments) | B-09; UNIT-TESTED race/claim |
| Author crash/restart recovery | WORKING | UNIT-TESTED; up to ~4 min zombie window |
| Walk start (manual/CI/scheduled) | PARTIALLY WORKING | queues & hangs (B-01), no dedupe |
| Walk finish/terminal fencing | WORKING | UNIT-TESTED (R8) |
| Reaper + boot sweep | PARTIALLY WORKING | paused rows ignored (B-06) |
| Worker-death recovery (Node worker) | WORKING for worker crash; NOT WORKING for parent crash (B-02) | |
| Ownership fence R8B | NOT IMPLEMENTED by default (flag off); code present, UNIT-TESTED | |
| Cancel walk | PARTIALLY WORKING | B-04 |
| Pause/resume (secret) | PARTIALLY WORKING | plaintext secret, never reaped, cancel ignored |
| User "pause a running walk" | NOT IMPLEMENTED | only secret pause + trail-level pause |
| Scheduler | PARTIALLY WORKING | non-atomic stamp; retry queue largely bypassed (B-03) |
| Schedule coverage (skipped/missed) | PARTIALLY WORKING | lost-on-restart gap |
| Run retention | PARTIALLY WORKING | S3/walk_artifacts/author_sessions not pruned (B-13) |
| DB schema integrity (FK, indexes, enums) | PARTIALLY WORKING | no FKs, missing trail_runs project index |
| Share tokens | PARTIALLY WORKING | revoke unscoped (B-07), CI mint-per-poll (B-08) |
| Sims create/edit/delete/dedupe | PARTIALLY WORKING | B-12 |
| Sim activate/deactivate | WORKING | admin-only, audited, clears run state |
| Sim run/stop state | WORKING (per-user flag) | not a process state |
| Sim run history (sim_runs) | WORKING (v1 sync); unused paused_secret_key column | |
| Sim -> AutoSim convert | PARTIALLY WORKING | no dup/inactive guard |
| AutoSim projects / test cases / groups API | WORKING | scoped, validated, UNIQUE-backed |
| Per-trail mutual exclusion | NOT IMPLEMENTED | |
| Walk "queued" state visible to UI | NOT IMPLEMENTED | |
| SSRF protection on base_url | NOT IMPLEMENTED | B-10 |
| Hard delete of Trail | NOT IMPLEMENTED (archive only) | |
| Frontend polling correctness ("UI says Running") | UNVERIFIED | outside backend scope |

---------------------------------------------------------------------
## 6. Verification of earlier claims (autosim-lld.md, investigation-autosims-demo-stability.md, docs/autosims-*.md)

Verified TRUE (code): reaper 60 s tick / 3 min stale (trails-reaper.ts:8, db.ts:2398); walk pool defaults 1/10 per project round-robin (trails-browser.ts:38-52); heartbeat at step top plus independent 20 s timer (runner 1088-1093); finishWalk terminal-final with lateResult (trails.ts:343-367); resume claim transactional; owner fence default OFF and ownership-agnostic sweeps (db.ts:2346, docs/autosims-r8b-ownership-rollout.md matches code: heartbeat/finish/reset predicates identical to the documented SQL); author stalled/failed on usable checkpoint rule; isolation "projectId first" mostly true.
Verified FALSE / outdated:
- autosim-lld.md section 5.1 "409 if the project already has one running": false, see B-01 (runtime-verified).
- autosim-lld.md section 4.1 order "inserts author_sessions then runAuthorNow takes an author slot": reversed; the session row is created INSIDE the slots (trails-author.ts:2117-2132), so a busy/queued author has no row.
- autosim-lld.md section 3 `author_sessions` column list omits status values `resuming`, `needs_auth` handling nuance, checkpoint_json, last_beat_at, resumed_from, red_cause_json, test_case_id; `trail_runs` list omits owner_id, last_beat_at, trail_version, environment_name, replay_cost_usd; section 7 "Isolation: every query takes projectId first" is false for revokeShareToken (B-07), touchWalkHeartbeat/finalizeInterruptedWalk (run id only, internal), listPersonaEdits (route pre-checks), getSimRun (route checks access).
- autosim-lld.md section 6 API list omits /journey, /walks/shared-links, share DELETE/PATCH, /api/ci/*, /api/autosim-projects, /api/sims/* - incomplete, not wrong.
- docs/autosims-local-stability-acceptance-report.md reports mutation-safety defects F1-F3 on real runs and LOCAL ACCEPTANCE FAILED; I did not re-run (forbidden to touch PX4/servers); the later docs (mutation-safety-fixes-report, final-review) claim fixes. UNVERIFIED by me beyond the unit suites above.
- investigation-autosims-demo-stability.md items A-C (isAuthGate parse, failed-child Resume target, REST resume rejecting needs_auth): the current code already has resumeEligibilityError accepting needs_auth (trails-author.ts:1980-1983) and the stalled route returning resumeTargetId (server.ts:12106-12115), i.e. these look already fixed in the working tree; item A (parseAuthorAction) is in the author-model area, not re-verified.

---------------------------------------------------------------------
## 7. Dead code / duplicates / unused

- Scheduler retry queue (trails-scheduler.ts:154-246) is only exercised on WalkBusyError (11th queued request) - effectively near-dead under default queue 10.
- sim_runs.paused_secret_key column (db.ts:896) unused by sim runs; sim_deployments superseded by sim_run_state (sim-run-state.ts header) - old table "no longer read or written".
- sim_run_state (old, no origin) is only a migration source for sim_run_state_origin (sim-run-state.ts:25-48).
- personas CREATE TABLE declared twice (db.ts:159 and 1989) plus findings index duplicated and later removed (db.ts:715-717 comment) - migration noise.
- startWalk wrapper vs startWalkOwned; doc comment duplication on resetWalkForRetry.
- Stray untracked artifacts in git status: prototype/console.log(String(m.isTestRunner()))) file, chrome_cdp.log, nul (accidental; noted by docs/autosims-dev-promotion-review.md).
- /api/widget/sims (server.ts:4567) and /api/sims (8083) both list Sims; and /api/personas GET list: three overlapping Sim list endpoints.

---------------------------------------------------------------------
## 8. Not verified / needs runtime

1. Orphan worker after parent death (B-02): kill Bun PID in a throw-away environment, observe node.exe survivor.
2. Paused-forever (B-06): temp-DB test of sweepStaleWalks with a paused row.
3. Resume dropping attachments/viewport (B-09): resume an upload session.
4. Scheduler double-fire across two processes (B-03): two server instances on a copy DB.
5. Concurrent same-trail walks with KLAV_WALK_CONCURRENCY>1.
6. Any UI-side "Running" staleness (frontend not audited).

# AutoSims audit - Explore Mode (AI authoring) and AI integration layer
Scope: C:\Node\klavity\prototype\lib (read-only). Labels: CODE-REVIEWED / UNIT-TESTED / RUNTIME-VERIFIED / UNVERIFIED.
RUNTIME-VERIFIED here = cited from the caller's earlier runtime work, or a pure function I executed (no network, DB or LLM).
Paths are relative to prototype/lib unless stated.

## 1. How an authoring session works (traced)
1. Route (server.ts ~11940-12010 POST /api/trails/author; ~10500 POST /api/v1/authored-runs): validates name, objective (>=10 chars), base_url (scheme only), runs runRoutePreflight (objective-preflight.ts, pure regex, may return 422 + questions), then runAuthorNow.
2. runAuthorNow (trails-author.ts:2079): snap-only gate (planOverride==="snap"), withAuthorSlot(withWalkSlot(...)) global single slot, creates author_sessions row (or atomically claims prior + creates child on resume), then authorTrail.
3. authorTrail (trails-author.ts:388): loads project instructions, test-account cred placeholders, registered auth method (mint_link session established BEFORE first recorded navigate, never in trajectory), acquires browser, navigates to baseUrl, records step 0 navigate.
4. Per iteration (defaults: 40 steps, $0.15, 300 s): heartbeat -> cost/abort/deadline checks -> optional JPEG screenshot (text-first default: only after a miss) -> krefSnapshot (in-page krefSnapshotBody, trails-browser-page.ts:87) with empty-snapshot recapture (8 x 1 s) -> drain JS dialogs -> no-op stagnation guard (nudge / auto-advance submit / commit-nudge / proactive verify) -> model call (3 attempts, 1 s / 2 s backoff, 120 s bound, 90 s fetch abort) -> parse/validate -> one stall re-roll -> `done` (forced read-back reload if an unconfirmed commit is pending, then screenshot + LLM objective verifier) or action path.
5. Action path: selector must resolve to exactly 1 element; fingerprint; select-all rejection; stable selector (#id / data-testid / aria-label else fingerprint domPath); target-label and select-option HTML cross-checks; duplicate-commit guard (verbs complete|save|confirm|delete|remove|approve|reject|finalize|archive, once per page); repeated-click and checkbox-toggle protection; Playwright action with hard timeout; post-action network settle; push TrajectoryStep; loop guard (same action x3 -> maybe auto-submit on a login form, maybe verify-before-stall, else "progress stall").
6. After every step: step log + screenshot upload (S3) + checkpoint (traj, history, stepIdx, llmCalls, costUsd, lastUrl, guard counters) via the ownership fence (updateOwnedAuthorSession).
7. On `done` verified: crystallize (trails-crystallize.ts) writes trail + steps + locator_cache seed (status draft); Verification Walk replays zero-LLM (walkTrailWithBrowserRetry, vision self-heal if OPENROUTER_API_KEY set). Verdict green/amber/red (skip->amber); red gets classifyRedCause. On stall/caps: checkpoint saved, partial draft trail crystallized when traj>1, status stalled/needs_auth/failed.
8. Resume: claimResumeAndCreateChild (single fenced transaction) -> child session resumed_from, fresh browser goes to checkpoint.lastUrl; resumeLostSession stalls if app bounced to a login-like path. Child result settles the prior (consume / restore / cancelled) in one batch. Auto-resume for needs_auth capped at 3 attempts (schema_meta counter).
9. Export: generatePlaywright (trails-codegen.ts) from stored steps + locator_cache selectors.

## 2. Feature-status table
| Feature | Status | Notes |
|---|---|---|
| Objective pre-flight / clarification questions | WORKING (UNIT-TESTED) | English regex heuristics only (EXP-AI-18) |
| Objective MFA code extraction (objective-otp.ts) | WORKING (UNIT-TESTED) | |
| Snapshot / kref refs | PARTIALLY WORKING | Silent truncation, text >30 chars invisible, no iframe/shadow DOM (EXP-AI-04/05) |
| Action proposal + strict-JSON parse + ref-shape normalisation | WORKING (UNIT-TESTED, I ran it) | isAuthGate dropped (EXP-AI-01) |
| Action guards (target/select check, select-all, dup commit, repeat click) | WORKING (UNIT-TESTED) | commit verb list narrow (EXP-AI-02) |
| F1 auto-advance mutation guard | PARTIALLY WORKING | Gaps: unlabelled, Pay/Publish/Create/Submit/Send (EXP-AI-02) |
| Stall / loop / no-op detection and recovery | WORKING (UNIT-TESTED) | 9 loop-recovery tests time out on this host (EXP-AI-16) |
| needs_auth pause from the drive (KLA-179) | NOT WORKING | Dead with real models (EXP-AI-01) |
| Registered-auth establish (mint_link) / fixed_otp placeholders | UNVERIFIED | Code present; not exercised by me |
| Checkpoint persist / resume / claim / fencing | WORKING (UNIT-TESTED) | Semantic gaps on resume (EXP-AI-09) |
| Objective verifier (LLM) | PARTIALLY WORKING | Fails OPEN without API key (EXP-AI-03) |
| Crystallize to DB | PARTIALLY WORKING | Not atomic, orphans (EXP-AI-10) |
| Verification Walk after authoring | PARTIALLY WORKING | Re-executes mutations (EXP-AI-08) |
| Playwright export (trails-codegen.ts) | PARTIALLY WORKING | Drops 5 ops, un-awaited asserts, no otp (EXP-AI-06/07) |
| Assertion spec validation (assertion-spec.ts) | WORKING (UNIT-TESTED) | Used for expectation graduation only, not authoring asserts |
| Red-cause classifier | WORKING (UNIT-TESTED) | Regex heuristic (EXP-AI-17) |
| Model mix (KLAV_AUTHOR_MODEL_MIX, default OFF) | WORKING (UNIT-TESTED) | Ignores ops-admin weights (EXP-AI-12) |
| Retry / backoff / timeouts on model calls | PARTIALLY WORKING | 4xx mislabelled, no Retry-After, no model fallback (EXP-AI-11) |
| Daily budget gate (tryReserveDailySpend) | WORKING | Global, not per tenant (EXP-AI-13) |
| Per-run cost cap ($0.15) | WORKING (UNIT-TESTED) | Relies on provider usage.cost (EXP-AI-13) |
| Credits (reserveCredits) for AutoSim / Sim | PARTIALLY WORKING | Post-hoc, swallowed, authoring not metered (EXP-AI-14) |
| Vision self-heal (trails-vision.ts) | WORKING (UNIT-TESTED) | No retry; gate 0.9 |
| Persona judge (trails-judge.ts) | PARTIALLY WORKING | Finding fetch bug (EXP-AI-15) |
| Findings gate / dedup / severity | WORKING (UNIT-TESTED) | Out of core scope; tests passed in my run |
| sim-review / sim-walk / sims-oracle / sim-preview | WORKING (UNIT-TESTED) | sim-walk/oracle pure; credits post-hoc |
| Execution history (author_sessions steps_json) | WORKING | Full JSON rewrite each step (EXP-AI-19) |
| iframe / shadow-DOM / non-file native dialogs | NOT IMPLEMENTED | |
| Authoring private-host / SSRF guard | NOT IMPLEMENTED | EXP-AI-20 |

## 3. Findings

### EXP-AI-01  P1  needs_auth pause is dead code for real models (isAuthGate dropped by parser)
- Expected: model reports isAuthGate:true and project auth not verified -> run pauses in resumable needs_auth and alert fires (KLA-179, trails-author.ts:1107-1110; runAuthorNow deferred alert).
- Actual: parseAuthorAction (trails-author-model.ts:206-229) builds the action without copying isAuthGate. I executed it: input {"op":"stall",...,"isAuthGate":true} returned an object with no isAuthGate. So a.isAuthGate is always undefined for any real model and the branch never fires. A login wall becomes a plain `stalled` after one re-roll, no alert, no auto-resume (listNeedsAuthSessionsForAutoResume never sees it).
- Root cause: field declared on the interface (line 95) and in the prompt (109, 135) but not mapped in the parser.
- Evidence: trails-author-model.ts:213-221; grep shows isAuthGate referenced by no test anywhere under prototype/ (only the two source files). The needs_auth drive path has zero test coverage.
- Impact: the "give it a key and resume" flow and 3x auto-resume are unreachable from the live drive.
- Fix: copy typeof obj.isAuthGate === "boolean"; add parse test and a loop test.
- Label: RUNTIME-VERIFIED (pure function) + CODE-REVIEWED.

### EXP-AI-02  P1  F1 mutation guard gaps (confirms the known runtime fact; root causes traced)
- Expected: stagnation guards never click a business-changing control; unknown controls are not clicked (comment at trails-author.ts:706-710).
- Actual:
  a) isBusinessCommitControl (trails-author.ts:711) uses commitVerbOf = narrow COMMIT_VERB_RE (trails-author-guards.ts:127: complete|save|confirm|delete|remove|approve|reject|finalize|archive). The broader REPLAY_NO_RETRY_RE (adds submit|send|pay|purchase|place order|transfer|publish|create|add|cancel|update, line 129) exists but is not used here. SUBMIT_CANDIDATES starts with button[type="submit"] and form button:not([type=button]), so a lone "Pay now", "Publish", "Create project", "Send", "Place order" is auto-clicked.
  b) Unlabelled controls: matchVerb (guards:131-141) returns null when there is no label/id/selector text; isBusinessCommitControl returns true (do not click) only when the fingerprint LOOKUP fails (!fp). An icon-only submit with a fingerprint but no label is classified safe and clicked, contradicting "unknown is treated as possibly business-changing".
  c) The duplicate-commit counter (commitCounts, trails-author.ts:1403-1417) uses the same narrow verbs, so a model-driven double Pay/Create/Publish/Submit is allowed (only the generic repeated-click guard, which needs an identical DOM, applies).
  Verbs are English-only; \bsave\b misses Saved/Saving.
- Evidence: trails-author.ts:711-716, 982-990, 1406-1417; guards.ts:127-144. Tests: trails-author-guards.test.ts:117 covers the replay verb list only; mutation-safety test covers COMPLETE only. No authoring test for Pay/Publish/Create/unlabelled.
- Impact: duplicate or unintended business mutation (payment, publish, creation) during authoring and, because the click is pushed to traj, in every replay.
- Fix: use replayMutationVerbOf (superset) in isBusinessCommitControl; treat "no label and no id" as commit-like; widen commitCounts; add tests.
- Label: CODE-REVIEWED, UNIT-TESTED (existing tests pass, gap untested); gaps RUNTIME-VERIFIED per caller.

### EXP-AI-03  P2  Objective verifier fails open without OPENROUTER_API_KEY
- Expected: an unconfigured verifier must not certify an objective.
- Actual: openRouterObjectiveVerifier returns {achieved:true, reason:"OPENROUTER_API_KEY not set (auto-verify)"} (trails-author-model.ts:385). The drive loop only refuses this stub in the forced read-back case (trails-author.ts:1228); elsewhere objectiveVerified=true is persisted on the trail. (The author model itself throws fatally without a key, so exposure is dev/test configs, injected models, or a key removed mid-run.)
- Fix: fail closed outside tests. Label: CODE-REVIEWED.

### EXP-AI-04  P1  Snapshot truncation is silent (no marker reaches the model)
- Expected: truncated snapshot carries an explicit marker (outer cap in trails-browser-page.ts:720; TRUNCATION_MARKER in trails-snapshot.ts:13).
- Actual: the authoring snapshot is krefSnapshotBody, which stops at MAX_SNAP_CHARS=24,000 INSIDE the page (lines 93-99; push silently drops, walk returns). The returned string is <=24,000, so the outer cap (limit 24,000) never adds "[snapshot truncated]". The model cannot tell content is missing; late-DOM controls (long-form submit buttons, body-end modals, toasts, cookie banners) get no [ref] and the model reports "absent" or stalls.
- Discrepancy: caller observed truncation near 12 KB at runtime; code shows 24,000 in both places. UNVERIFIED: need the deployed build/env or a captured snapshot length.
- Fix: append a visible marker in the in-page truncated branch; prioritise interactive/viewport elements.
- Label: CODE-REVIEWED (marker absence); 12 KB figure RUNTIME-VERIFIED by caller.

### EXP-AI-05  P2  Snapshot blind spots: long text, iframes, shadow DOM, bare text
- LABEL_TAGS text only when own text is 2-30 chars (browser-page:295); TEXTUAL (label,p,li,td,th,figcaption,blockquote) only for elements without child elements, cut to 80 chars; notices only under inNoticeContext. A div/span message >30 chars outside a notice context (success toast, error text) is not emitted for the driver or the objective verifier. iframe is in SKIP (trails-snapshot.ts:78; browser-page:104) and el.children never pierces shadow roots: embedded payment/auth/chat widgets and web components are invisible.
- Text rows carry no [ref] (known), so assert on bare text is impossible; the prompt tells the model to point at the status element, which only works when the text is inside a ref'd element.
- Duplicate implementation: captureKrefSnapshot (trails-snapshot.ts) is an older second copy (no {field}/{options}, href hints, notices, fill-state), used by the runner's vision heal; authoring uses krefSnapshotBody. trails-snapshot.e2e.test.ts tests the old copy, so tests do not cover what authoring sends.
- {options} limited to 15 entries (browser-page:251) while the prompt demands exact option text.
- Label: CODE-REVIEWED.

### EXP-AI-06  P1  Playwright export silently drops 5 ops
- Expected (trails-codegen.ts:56): steps are "never silently dropped".
- Actual: generatePlaywright's switch handles navigate, click, type, select, wait, assert only; no default. hover, keyPress, clearField, upload, waitForSelector emit NOTHING (not even a TODO). Authoring records all five (OP2ACTION, trails-author.ts:386). A trail whose submit is keyPress Enter, or that waits for a chatbot reply, or uploads a file, exports to a script that skips them.
- Evidence: trails-codegen.ts:73-135; trails-codegen.test.ts has no test for these ops.
- Label: CODE-REVIEWED; UNIT-TESTED gap.

### EXP-AI-07  P1  Exported assertions are not awaited; OTP placeholder leaks as a literal
- expect(page.locator(sel).innerText()).resolves.toBe/toContain and the elementCount variant (codegen:111,114,117) have no await: the test can finish before the promise settles and a late rejection is not tied to it. Only the default visible case is awaited. Authoring emits textContains asserts for business outcomes (trails-author.ts:1512), so the exported outcome check is effectively unenforced.
- CRED_RE matches only email|password (codegen:6,32,44). {{cred:acct:otp}} and {{redacted:*}} values go through q(raw) and are typed literally, no env const, no TODO.
- Label: CODE-REVIEWED. Tests assert only await page.click/fill/selectOption strings (codegen test lines 34-62).

### EXP-AI-08  P2  Verification Walk re-executes the authored mutations; login not recorded
- After a run that already did Complete/Save/Create, the zero-LLM replay performs them again on the same live app (trails-author.ts:1689). Non-idempotent flows go red (state-dependence) or create duplicates. classifyRedCause exists because of this. No reset/cleanup hook, no "skip verify for mutating trail" mode. The replay runner blocks auto-retry of mutation verbs (trails-runner.ts:1142) but not the replay itself.
- Caller runtime fact (persistent Steel profile, login steps may be missing): root cause is that session establishment (mint_link / profile) is deliberately kept out of the trajectory (trails-author.ts:802-804) and nothing records an "authenticated precondition" on the trail; replay success then depends on the replay browser having the same session.
- Label: CODE-REVIEWED (+ caller runtime fact).

### EXP-AI-09  P2  Resume semantics: fresh page, lost state, step-budget regain
- Resume opens a new browser at lastUrl only. Typed-but-unsubmitted fields, open dialogs, wizard state, selected rows are lost while history says they were done. Only an auth redirect is detected, via resumeLostSession's path regex, which can false-positive when the target path itself contains session|auth|verify... (it requires the expected path not to match, so a legitimate /session-... target is safe but a mid-flow redirect to /select-company is read as lost session).
- clickedCheckShapes/clickedToggleKeys are not re-seeded from the trajectory (only commitCounts is), so a resumed run can re-select a checkbox position.
- stepIdx = log.length; on resume the log is rebuilt with one synthetic entry per traj step (failed/skipped originals dropped), so stepIdx can shrink at the next checkpoint and the 40-step budget is partly regained; the 300 s deadline restarts per resume. Cost/llmCalls carry over (good).
- Synthetic entries are op:"resumed" with no selectors, so UI step detail is lost for carried-over steps.
- Label: CODE-REVIEWED; claim/fencing UNIT-TESTED (trails-author-resume.test.ts passed).

### EXP-AI-10  P2  Crystallize is not atomic; orphan and partial drafts
- createTrail then N x addTrailStep + upsertLocatorCache (trails-crystallize.ts:115-163), retried only on transient network errors. A mid-way failure leaves a draft trail with partial steps; the normal path then returns failed with trailId:null (trails-author.ts:1744) while the orphan remains. In stall() the failure is swallowed.
- stall() crystallizes a partial draft on every stall/needs_auth with traj>1 (trails-author.ts:777-792) and again after each resumed stall, so drafts accumulate per attempt (only a successful crystallize stamps the test case).
- Label: CODE-REVIEWED.

### EXP-AI-11  P2  Model-call error handling gaps
- Any non-429/5xx/network status (400, 402 out of credits, 404 unknown model, 413) becomes retryable:false and the loop stalls labelled "model auth error: author model 402" (trails-author.ts:1080; model.ts:273-275). A single bad model id in the weighted mix kills the run instead of trying another model.
- Retry-After ignored; backoff 1 s / 2 s; each retry re-reserves daily spend. Three failed attempts count one miss; 3 misses stall, so worst case ~9 calls x 90 s (~13 min) despite the 300 s drive deadline (deadline is only checked at loop top).
- No runtime model fallback: AUTHOR_FALLBACK_MODEL is used only when the weight table is empty (models.ts:30-33).
- res.json() failure throws a raw error (retried). max_tokens:600 with response_format json_object: a reasoning-capable model in the mix (gemini-2.5-flash) can spend the budget thinking and return truncated JSON -> parse fallback -> miss. UNVERIFIED (needs a runtime sample).
- Label: CODE-REVIEWED; retry/miss behaviour UNIT-TESTED (retry and reliability tests passed).

### EXP-AI-12  P2  Non-determinism; ops-admin model mix ignored
- A model is drawn at random on EVERY step (pickModel(..., Math.random()), model.ts:244); no temperature/seed set anywhere (grep: zero matches in author/verify/vision/judge/sim-review). Qwen3-VL 235B / Gemini 2.5 Flash / Flash-Lite may drive consecutive steps of one run; no per-session stickiness; verifier is another random draw. Identical objectives yield different trails.
- DEFAULT_WEIGHTS (models.ts:20) is a compile-time constant. server.ts has a DB-backed weights cache fed by /opsadmin (server.ts:599-607) but the authoring model, objective verifier and vision resolver use the constant (vision accepts ctx.weights; the runner passes opts.visionWeights, normally unset). Operators changing the mix do not change authoring.
- KLAV_AUTHOR_MODEL_MIX=1 (default OFF) routes <=3-history, <=6000-char, no-cred steps to Flash-Lite; text-only verifier also goes to lite.
- Label: CODE-REVIEWED; selectors UNIT-TESTED (trails-author-model-mix.test.ts).

### EXP-AI-13  P2  Cost and budget controls are coarse
- Daily cap OPS_DAILY_CAP_USD (default $50) is GLOBAL (db.ts:6282, one daily_ai_spend row): one tenant can exhaust it for all customers; stall text gives no scope. Reservation estimate is a flat $0.01 (db.ts:6267) regardless of payload; reconciled after.
- Per-run cap AUTOSIM_MAX_COST_USD $0.15 (trails-author.ts:46) is checked only at loop top and depends on provider usage.cost; if absent (cost=0) the cap never trips. One iteration can add several calls (main + re-roll + verifier). Vision heals in the Verification Walk spend through their own ledger, outside this cap.
- No per-project/workspace AI ceiling for authoring; POST /api/v1/authored-runs has an explicit TODO and no flow-quota gate (server.ts ~10505) and does not pass attachments/judge.
- Prompt growth: history is sent whole each step (including long target-mismatch candidate lists), no summarisation; bounded in practice by 40 steps. Snapshot <=24 KB per step; screenshot only after a miss (text-first default).
- Latency: one sequential model call per step + settle (<=4 s) + screenshot upload per step.
- Label: CODE-REVIEWED.

### EXP-AI-14  P1  Credits are booked after the fact and cannot block; authoring is not metered
- reserveCredits is called in the finally of every walk (trails-runner.ts:1284) and after each Sim review (sim-review.ts:490), inside try/catch that only warns. Even with KLAV_CREDITS_ENFORCE=1, InsufficientCreditsError is swallowed after the work ran, so hard enforcement is structurally impossible on these paths. Default is soft (credits.ts:83).
- runAuthorNow never reserves credits. The 75-credit "autosim" charge is booked once per walk (the authoring Verification Walk counts, the LLM drive - the expensive part - does not). The autosimFlows quota gate is dark unless KLAV_BILLING_ENFORCEMENT=1.
- The debit is a fire-and-forget async block; a crash between work and debit loses it.
- Label: CODE-REVIEWED; credits math UNIT-TESTED (credits.test.ts passed).

### EXP-AI-15  P2  Persona judge can lose findings on large projects
- judgeWalk calls listFindings(projectId, {limit:200}) WITHOUT runId and filters in JS (trails-judge.ts:70-72) although listFindings supports runId (trails.ts:659-668) and orders by recurrence/severity, not run. With >200 findings the walk's findings may not be in the page and the judge records "No findings to review - the Walk produced no regressions".
- Label: CODE-REVIEWED.

### EXP-AI-16  P3  Unit-test health on this host
Ran (temp DBs, stubbed models): trails-author-guards/model/model-mix/retry/resume/reliability/mutation-safety/empty-snapshot/red-cause/instructions/analysis/textfirst, trails-codegen, trails-crystallize, objective-preflight/otp, author-preflight-route, assertion-spec, trails-vision, trails-judge -> 212 pass, 26 skip, 2 fail:
- trails-author.textfirst.test.ts:51 expects "PROJECT INSTRUCTIONS:" but the prompt reads "PROJECT INSTRUCTIONS - ...:" (stale assertion, not a product bug).
- trails-author-instructions.test.ts C1 timed out at the 5 s default in the combined run; passes alone in 4.8 s (timing-fragile).
trails-author-loop-recovery.test.ts alone: 72 pass, 9 fail, all "timed out after 5000ms" (A, E x2, M, O, S, R10-A, I1, I2). Other suites in that second run (sim-review, credits, findings-gate/dedup, sims-oracle, guards) passed. Cause of the timeouts UNVERIFIED (host was loaded by other audit work; rerun idle or with --timeout 30000). The 26 skipped tests were not enumerated (UNVERIFIED).
The two trails-author.e2e failures vs Dev (caller-known) were not re-run (need Chromium/Steel); no code explanation found. Suspects to check: text-first default (no screenshot) vs fixtures, the snapshot cap, or narrowed commit guards refusing a second click. UNVERIFIED.

### EXP-AI-17  P3  Red-cause classifier ordering bias
classifyRedCause (trails-author.ts:287) tests state-dependence, then timing, then selector. Reason text containing "navigation", "network", "deadline", "timeout" (common in Playwright selector-wait errors) is reported as timing-flake with remedy "Re-verify once", which can send users to re-run a genuinely drifted selector or duplicated mutation. Text-only heuristic. UNIT-TESTED for the matrix, not for ambiguous text.

### EXP-AI-18  P3  Pre-flight is regex-only English
analyzeObjective is deterministic regex: MUTATING_RE/VAGUE_TARGET_RE false positives ("Add the project name field") and false negatives for non-English objectives or implicit logins. Answers are folded into the objective as text and re-run through the same regexes; secrets/codes in answers are rejected (good). UNIT-TESTED.

### EXP-AI-19  P3  Persistence volume
Each step stores krefSnapshot up to 50,000 chars in steps_json and saveStep(log) rewrites the whole array every step (O(n^2) bytes), plus checkpoint (traj + history) every step through a remote libsql round trip; ~2 MB per session row at 40 steps. Latency/storage cost, not correctness. CODE-REVIEWED.

### EXP-AI-20  P2  No private-host / SSRF guard on the authoring browser
base_url is validated as ^https?:// and <=500 chars only (server.ts ~11975). checkNavigationOrigin limits later navigations to the same origin, so base_url is the only choke point. The SSRF/redirect hardening in trails-browser-page.ts (~812-963) applies to headless previews, not authorTrail. A project member can point authoring at loopback, link-local metadata or internal hosts; snapshot, screenshots and the stored step log echo the content. Severity depends on browser kind (local Playwright vs remote Steel). UNVERIFIED at runtime: test a loopback base_url with AUTOSIM_CDP_URL unset. CODE-REVIEWED.

### EXP-AI-21  P3  Prompt-injection and fencing details
Good: page content fenced <<< >>> as untrusted; project instructions fenced with a repeated hard rule and fence markers stripped; dialog text heavily sanitised; typed secrets redacted from persisted data; field values length-only in the snapshot. Gaps: snapshot lines and URL are not sanitised for the ">>>" token (only dialogs and targetCheck are), so a hostile element label can close the untrusted block (limited to one 80-char line, whitespace collapsed). Non-password/OTP literals typed (card numbers etc.) are stored in plaintext in trail steps and checkpoints.

### EXP-AI-22  P3  Dead / duplicate code
- Snapshot logic has two sources of truth: captureKrefSnapshot/stableSelectorFor/structuralPathFor (trails-snapshot.ts, used by runner) vs krefSnapshotBody/stableSelectorBody (trails-browser-page.ts, used by authoring).
- isAuthGate plumbing and the projectAuthStatus branch are effectively dead (EXP-AI-01).
- AUTHOR_FALLBACK_MODEL and VISION_FALLBACK_MODEL are the same string; the fetch/reconcile/record block and ENDPOINT are copy-pasted three times (author, verifier, vision) with different error semantics (vision throws plain Error, author/verifier throw ModelCallError).
- TrajectoryStep.checkpoint typed {description} while authoring stores {kind,value,description}.
- tryAutoAdvanceSubmit and the inline no-op auto-advance duplicate the candidate loop.
- trails-author.ts is 2,332 lines mixing engine, red-cause, session DB, resume claims and auto-resume; ten rounds of KLA-786 guard flags with comments as the only spec.

## 4. Verified as working
- Strict JSON parse with fence/think stripping, unknown-op and missing-field fallbacks counted as retryable misses (UNIT-TESTED).
- kref selector normalisation of several model shapes; krefs never persisted (dekref; stable ladder #id -> data-testid -> aria-label -> domPath).
- Secrets: placeholders only to the model, redaction in steps/rationale/checkpoint, OTP via test-account placeholder gated by KLAV_TEST_OTP.
- Cross-origin navigation guard with trusted-origin allowlist.
- Fenced writes, atomic resume claim, watchdog with named stage, heartbeat pulsing during replay, browser-gone/network errors become resumable stalls.
- Daily budget reserve/reconcile is atomic and reconciles on every error path.

## 5. Priority
1. EXP-AI-01 (one-line parser fix + tests), EXP-AI-02, EXP-AI-04 (marker + resolve 12 KB vs 24 KB).
2. EXP-AI-06/07 (codegen ops, await, otp).
3. EXP-AI-14, EXP-AI-15 (pass runId), EXP-AI-03 (fail closed).
4. Design items EXP-AI-08/09/10, EXP-AI-12/13; EXP-AI-20 needs a runtime check.

# AutoSims R5 — Mutation safety and recovery hardening: audit

Branch `Balaji_autosim-demo-stability`. Builds on R3 (`autosims-r3-replay-audit.md`) and R4 (`autosims-r4-recovery-audit.md`).
No schema change, no application-side change, nothing committed. Everything below that is marked "measured" was run in this work against
disposable local fixtures and the local Steel; nothing touched PX4, customer data, Dev or Production.

## 1. The unknown mutation outcome problem

A business-changing click can end three ways from AutoSims' point of view: the page answers (known), the application refuses (known), or the
connection to the browser disappears while the click is in flight (**unknown**). In the unknown case the application may or may not have applied the
change, and nothing inside the browser can tell the two apart.

R4 classified an infrastructure drop during a mutation click as `blocked_uncertain`, but only proved it with classification unit tests: every R4 kill
landed *after* Playwright had returned from the click. Forcing the exact moment end to end exposed a real bug (**F8**).

### F8 — a dropped browser was reported as a successful click (fixed)

`clickWithTransitionFallback` (`lib/trails-click.ts`) treats "the click threw but the page state changed afterwards" as "the click navigated away, the
error is noise" and returns normally. When the browser is gone, the state read returns `null`, which differs from the pre-click state, so the
fallback swallowed the connection loss and the runner recorded the click as **`executed`** (green). The loss was only noticed one step later.
Observed in the first run of the new E2E: steps `[navigate executed, select executed, COMPLETE executed]` with the browser already dead.

Fix: a click error that is a browser/CDP connection loss (`isConnectionLoss`, deliberately narrow and kept in step with `isInfraTransportError`)
is re-thrown immediately. The existing runner branch then records the step as `blocked_uncertain` (`mutationInFlight: true`), never `failed` and
never `executed`, and the click is not retried. Legacy behaviour for non-connection errors is unchanged (tested both ways).

### Deterministic fixture for "the click is in flight"

`test-fixtures/serve-pending-actions.mjs` gained a `/sync` page whose COMPLETE button performs the mutation in a **blocking XHR from the
mousedown handler**. The browser's input acknowledgement cannot return until the server answers, so Playwright's click call is genuinely still in
flight while the server holds the exchange. Server modes: `POST /gate-next?ms=N` holds the exchange *before* the mutation request is sent;
`POST /hold-next?ms=N` applies the mutation and then holds the answer; `POST /fail-next` receives and refuses. The test kills only its own Chromium
(matched by a unique launch marker). No classification function is mocked: the real walk worker, real runner, real Chromium.

### The four cases (E2E, `lib/trails-runner-unknown-click.e2e.test.ts`)

| Case | What reached the server | At the drop | After replay |
|---|---|---|---|
| **Not delivered** (U2, U2b) | 0 requests | click `blocked_uncertain` | record Pending, so the replay **executes** it once (never skipped): 1 request / 1 applied |
| **Delivered and applied, answer lost** (U1, U1b) | 1 request, 1 applied | click `blocked_uncertain` | record Completed (identity-checked), so the replay **skips** it: still 1 / 1 / 0 |
| **Delivered, outcome unknown and unprovable** (U4) | 1 / 1 | click `blocked_uncertain` | the Trail's own outcome cannot be matched to the record, so the run stays `blocked_uncertain` (`error=outcome_uncertain`), never success, nothing re-sent |
| **Failed before application** (U3) | 1 request, 0 applied (HTTP 500) | step `failed` (a known failure, not uncertain) | replay executes it once: 2 requests / 1 applied |

The first two rows are indistinguishable from inside the browser, so both are `blocked_uncertain` at the moment of the drop. They are told apart
only afterwards, by the live record. That is the rule: **uncertain is resolved by evidence in the application, never by assumption, and never by retrying**.

## 2. Browser POST retry behaviour

R4-1b saw the server receive a POST twice after a reset connection. `scripts/post-retry-probe.mjs` reproduces it against a throwaway counter
server (a protocol probe: no application, no records) and compares local Chromium with the local Steel (Chromium in Docker). Measured (stable over two runs):

| Case | Local Chromium: server received | Local Steel: server received |
|---|---|---|
| A form POST, **reused keep-alive socket**, server RST with 0 bytes | **2** (identical headers and body) | 1 |
| B form POST, fresh socket (`Connection: close` on the page), RST | 1 | 1 |
| C fetch POST + custom header, reused socket, RST | **2** (same custom header) | 1 |
| D form POST, reused socket, clean FIN with 0 bytes | **2** | 1 |
| E reused socket, RST *after* response headers | 1 | 1 |
| C2 fetch POST, fresh socket, RST | 1 | 1 |
| F fetch POST through `page.route` + `route.fetch` (Playwright's own HTTP client), RST | 1 | n/a |

Findings:
- **Trigger.** Chromium's network stack transparently re-sends a request when a **reused** connection dies before **any** response byte arrives
  (RST or FIN alike). A fresh connection, or a failure after the first response byte, is not re-sent. The same request is re-sent byte for byte, so a
  client-supplied header such as an idempotency key is identical on the duplicate.
- **Detection.** AutoSims cannot see it: the automation layer (puppeteer and Playwright) reports exactly **one** request event in every case,
  including the ones where the server received two. There is no hook to observe or count the duplicate.
- **Prevention.** There is no supported Chromium switch to turn the resend off. Playwright routing the POST through its own HTTP client
  (`route.fetch`, case F) did avoid the duplicate, but it replaces the browser's own request path (different TLS/proxy/cookie/redirect handling), so it is a
  fidelity trade-off, not a safe default. Not implemented. Server-side options (`Connection: close` on mutation endpoints, or HTTP/2) change the behaviour
  but belong to the application.
- **Local Chromium vs Steel.** They differ in this probe: the Steel browser never produced a duplicate, local Chromium did on a reused socket. The probe
  does not establish why (the Steel browser's connection reuse across the container boundary is the likely factor, not verified). Treat Steel's
  single-send as an observation of this local Docker setup, not a guarantee; remote Steel (Dev/Production) was **not** tested.

## 3. Exactly-once execution: what AutoSims can and cannot promise

AutoSims guarantees about *its own* behaviour: it never re-issues a mutation it cannot prove undone, never reports an unknown outcome as success,
and never skips a mutation whose record is still pending. It **cannot** guarantee exactly-once at the application, because:
1. the browser may re-send a POST below the automation layer (section 2), invisibly;
2. an in-flight mutation (received but not yet applied) is indistinguishable from "not applied" when a retry's precheck runs (R4-F7);
3. a mutation can be applied while its confirmation is lost, and only the application knows.

Without idempotency in the application, exactly-once cannot be guaranteed by any client-side measure. This boundary is intentional and documented.

## 4. Application-side idempotency contract (proposal only; nothing implemented, PX4 untouched)

For an application that wants safe replays, the integration contract would be:
1. Every business-changing request carries a client-generated **idempotency key** (`Idempotency-Key` header or equivalent), generated when the user
   gesture starts and **stable across the browser's transparent re-send** (a header set before the first send is repeated byte for byte, as measured).
2. The server stores `(key → outcome)` atomically with the change, and answers a repeated key with the **original** outcome without re-applying.
3. Keys outlive the retry window (at least the replay deadline plus the stale-worker window, i.e. minutes, not seconds).
4. A read-only status endpoint or a record-level UI element (an identifiable row) exposes the final state, which is exactly what AutoSims' record-identity
   precheck already reads.
5. Optional: a response header echoing the key lets AutoSims distinguish "applied once" from "applied, repeat ignored" in evidence.
This needs application-side work and approval; AutoSims would then only have to pass a stable key per mutation step.

## 5. Worker recovery design

What existed: a walk row is `running` with a `last_beat_at` heartbeat written at the top of each step; a 60 s periodic reaper ended rows whose beat was
older than 3 min with a generic "stale heartbeat" reason; a boot sweep ended **every** running row. When the walk's Node worker was killed, the parent
caught the rejection and wrote a generic "Node walk worker exited …" message.

Gaps found and fixed (no schema change; `last_beat_at` already exists):
- **Generic reason, no outcomes.** Every interruption path now ends the walk through one function, `finalizeInterruptedWalk` (`lib/db.ts`), which writes the true
  cause (`interruptedBy`: `worker_killed` | `worker_crashed` | `heartbeat_stale` | `server_restart`), the recorded step outcomes (`stepOutcomes`,
  `recordedSteps`, `lastRecordedStepIdx`) and an explicit `inFlightStepUnknown` with wording that the step after the last recorded one may have been a
  business-changing action whose result is unknown, that nothing was retried, and that replay re-checks live state first. The step is never labelled
  executed or failed.
- **Worker death classification.** `WalkWorkerExitError` (`lib/walk-node-bridge.ts`) carries kind, exit code and signal. A worker that fails itself always
  writes an error line; "no result and no error line" (OOM-killer, `taskkill /F` → exit 1 on Windows, hard stop) means it never got to report → `worker_killed`.
- **Prompt recovery.** The parent (`runWalkNow`) ends the row the moment the worker dies, measured in seconds (E2E WD1 asserts < 15 s), instead of waiting for the reaper.
- **Idempotent and race-safe.** The end is a single `UPDATE … WHERE status='running' AND <liveness predicate>`; a walk that finished, was already ended, or
  beat again between the reaper's SELECT and UPDATE is left alone. Four concurrent reapers on one dead walk end it exactly once; the original reason is never
  overwritten; a finished (green) walk is never turned red.
- **Ownership / live-worker protection.** There is no owner column (a schema change would be needed for explicit slot ownership; deliberately not introduced).
  The existing proxy is the heartbeat: a fresh beat means a live worker, possibly another blue/green slot's. The **boot sweep previously cleared those too**; it
  now leaves a walk with a fresh heartbeat alone (same rule authoring already used) and only ends stale or never-beat rows. The heartbeat write is fenced
  (`AND status='running'`) so a reaped walk's late beat cannot revive it.
- **Long single step.** The beat used to be written only at step start, so one slow step could look stale. A 20 s timer (`WALK_BEAT_MS`) now keeps a live
  walk fresh and is cleared in the walk's `finally`.
- **Died before its first beat.** Such a row was never swept by the periodic reaper (only a restart would). It is now ended once older than the stale window.

Recovery timing: worker death seen by the parent → seconds. Parent/server death → at most the stale window (3 min, `WALK_STALE_MS`) plus one reaper tick (60 s).

## 6. Steel validation (local Steel only; non-mutating)

`scripts/steel-lifecycle-local.mjs` (raw lifecycle, refuses a non-loopback Steel) and `scripts/steel-walk-local.ts` (the production path: Node walk worker
→ `acquireRemotePlaywrightBrowser` → release) against the local Docker Steel. Measured, all passed (lifecycle run three times):
- session creation, CDP connection (~100 ms), navigation to the fixture's read-only page, page-state inspection (title, heading, 3 Pending rows), disconnection, release (HTTP 200);
- the production-path replay of a navigate + read-only-assertions Trail was green on `steel` (not Chromium, `AUTOSIM_CDP_NO_FALLBACK=1`);
- live/idle sessions 1 → 1 and Chromium processes in the Steel container 10 → 10 on every run. Steel itself keeps one idle warm session and replaces it on release,
  which shows as one "new" idle id; that is Steel's own rotation, not a leak (our session id ends `released`);
- the fixture's counters stayed 0 requests / 0 applied: no business action was executed.
Not done: Dev/Production Steel (no authorization, environment not verified) — **BLOCKED / pending**; any mutation through Steel (outside this validation's rules).

## 7. Remaining risks and recommended next actions

1. **Application idempotency (section 4)** is the only real fix for duplicates (browser re-send, in-flight mutation, lost confirmation). Needs an owner and approval.
2. **In-flight mutation (R4-F7)** remains: a retry that checks while the server has received but not yet applied a change sees the control still present.
3. **Boot-sweep window.** A brand-new walk of the *other* slot with no beat yet (before its first step, seconds) can still be ended by this slot's boot sweep, because
   never-beat rows are treated as dead (kept so existing restart semantics and tests are unchanged). Writing the first beat in `startWalk` would close it; recommended, needs a decision.
4. **Explicit worker ownership** (an owner/slot column) would make cross-slot protection exact rather than heartbeat-based; this is a schema change — not made.
5. **Dev/Production Steel validation** pending authorization. The POST-resend behaviour of *remote* Steel is unknown.
6. **`route.fetch` guard** (section 2, case F) could be offered as an opt-in per-mutation safeguard; not implemented because it changes request fidelity.
7. **Pre-existing, unrelated:** `trails-trigger.e2e.test.ts` "regression demo trail → production Tier-2 vision" fails here (it mocks `globalThis.fetch` in the test
   process, but on bun+Windows the walk runs in the separate Node worker where that mock cannot apply). Test file untouched by R5.

# AutoSims F2 — application-side idempotency (local fixture)

**Verdict: IMPLEMENTED AND VERIFIED ON THE LOCAL FIXTURE ONLY.** A duplicate delivery of the same logical COMPLETE now produces one business execution. This does **not** solve arbitrary third-party sites and is **not** a change to the real PX4 application. Nothing was committed, pushed, merged or deployed. No schema, feature flag, Steel/Docker or OTP code was touched; no PX4 data or project 789 was used. No server or process was restarted or killed except the throw-away fixture instances the tests start and stop themselves (ports 18771, 18772).

## Root cause (recap from the F1–F3 report)
For one business click, Chromium re-sends the POST by itself when the connection resets before any response header arrives on a reused keep-alive socket. That happens below CDP, so the runner cannot see or stop it. The application receives two requests for one click. The original fixture only looked safe because its logic was naturally idempotent (a second COMPLETE became a no-op, counted as `noop`). An app that does something every time (email, invoice) would execute twice. The fixture now has an option to behave that way, so the effect can be measured.

## Design
- **Key = one logical operation.** The server puts a fresh random UUID in every rendered form (hidden `idem` field; for the `/sync` XHR page the same value is sent as an `Idempotency-Key` header; the JSON `/complete` API takes the header). A transparent resend, a double submit or a concurrent duplicate re-sends the same body, so it carries the **same key**. A new page render or a new API call with a new key is a new operation.
- **Scope.** Store key is `complete:<key>`, with a fingerprint of the payload (sorted record ids). The same key with a different payload is refused (`422`, counted as `conflicts`), so a key cannot be reused across records or operations. Keys are random UUIDs, so unrelated operations do not collide.
- **States** per key: `started` (in flight), `applied` (result stored), `uncertain`.
  - Duplicate of `applied`: the stored result is replayed, the business logic is not run.
  - Duplicate while `started` (concurrent): waits on the in-flight execution's promise and returns its result (`joined`).
  - Execution failed with nothing applied (confirmed non-application): the key is **released**, so a retry with the same key executes (it is a genuine first success).
  - Execution threw after applying (outcome unknown): the key becomes `uncertain`. Duplicates get `409 outcome uncertain` and are **never re-executed and never reported as success**.
  - A restart reloads `applied` keys; `started` becomes `uncertain`.
- **Persistence.** In memory, plus optional JSON file (`FIXTURE_IDEM_FILE`) so keys survive a fixture restart.
- **No key = legacy behaviour** (unprotected). Fault injection (drop/hold) applies only to a fresh execution, never to a replay.
- **Counters** separate requests from effects: `completeRequests` (every received request) vs `executions` (business logic ran) vs `applied`/per-record `completions` (actual changes), plus `replayed`, `joined`, `conflicts`, `uncertainRefused`.
- **Test hooks added** to the fixture: `POST /idempotency?mode=off|on` (default on), `/unguarded?mode=on|off` (naive business logic), `/exec-delay?ms=N`, `/crash-next`.

## Files
- `prototype/test-fixtures/serve-pending-actions.mjs` (modified): key store, `complete()` / `runBusiness()` / `finish()`, hooks, counters.
- `prototype/lib/fixture-idempotency.test.ts` (new): 11 plain-HTTP tests.
- `prototype/lib/trails-runner-mutation-safety.e2e.test.ts` (extended): real runner + Chromium, idempotency on and off.
- F1 and F3 fixes (`trails-author.ts`, `trails-runner.ts`) are untouched and their tests still pass.

## Results
**HTTP tests (`fixture-idempotency.test.ts`): 11 pass, 0 fail** (isolated fixture, port 18772, naive business logic on):

| Case | Requests | Executions | Record completions | Outcome |
|---|---|---|---|---|
| 1 one request | 1 | 1 | 1 | applied once |
| 2 sequential duplicate, same key | 2 | 1 | 1 | second returns the original result (`replayed`) |
| 2b control: no key | 2 | **2** | **2** | duplicate effect (the original problem) |
| 3 five concurrent duplicates, same key, first held 400 ms | 5 | **1** | 1 each | 1 original + 4 `joined`, all got the same success |
| 4 applied, response dropped, resend | 2 | 1 | 1 | resend replayed |
| 5 fail-next, retry same key, then duplicate | 3 | 2 | 1 | failed one applied nothing; retry executes; duplicate replayed |
| 6 crash after apply | 2 | 1 | 1 | both `409 uncertain`; no success claimed, no re-execution |
| 7 two different operations, same record | 2 | 2 | 2 | new key executes |
| 8 different records / key reused with other payload | 2 (+1 refused) | 2 | 1/1/0 | `422`, third record stays Pending |
| 9 form POST delivered twice, fresh key per render | 2 | 1 | 1 | `303` both; key absent when idempotency off |
| 10 fixture restart, replay of stored key | 1 | 0 | 0 | stored result returned, not re-executed |

**Real Chromium through the AutoSims runner** (same `drop-next` fault, naive business logic, final state read from `/state.json`):

| | Requests received | Business executions | Record A-1 completions | Walk |
|---|---|---|---|---|
| Idempotency OFF (original F2) | 2 | **2** | **2** | green |
| Idempotency ON | 2 | **1** | **1** | green (and now truthful: A-2 / A-3 untouched, A-1 Completed) |

Request count stays 2 in both; only the number of actual mutations differs. Confirmed by independent fixture state, not by the runner's verdict.

**Regression (fixture-based e2e, after the fixture change):** unknown-click 6, multi-mutation 11, idempotency 3, recovery 8, worker-death 2, r8b-owner-worker 1, auth-wait 5, mutation-safety e2e 5 (F2 expected-failure, F2 idem on/off, F3 ×2) — all 0 failures.

## Remaining limitations
- **Fixture only.** The mechanism proves the approach; real PX4 needs its own server-side implementation (key issued with the form or by the client, stored with the result in the same transaction as the mutation, unique constraint / lock on the key, TTL, payload fingerprint). Nothing here changes the real application.
- **Runner still cannot see the duplicate.** The request count seen by the application is still 2; the old expected-failure test (`F2 [KNOWN LIMITATION]`, which asserts 1 request and `blocked_uncertain`) is intentionally unchanged and still fails as expected. The runner's guarantee for an unknown click result is unchanged; safety now comes from the application.
- **Exactly-once is not claimed.** Dedup is per key within the fixture process (and its optional file). An `uncertain` key is surfaced as an error and needs a human or an application-side status check to resolve.
- **Key lifetime.** A form re-rendered after a lost response gets a new key, so a user who deliberately repeats the action on a stale page is a new operation (that is a business decision, not a retry).
- **Not generic.** Third-party sites without keys are unaffected; no generic retry was added.

## Applies to
The local disposable fixture only. It is a reference design for a real PX4 integration, not an integration.

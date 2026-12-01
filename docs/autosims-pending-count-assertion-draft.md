# Draft: before/after count assertion ("pending count decreased")

**Status: DRAFT for Dev review. Nothing implemented.** Motivated by the PX4 run where the completion succeeded but the AutoSim could not verify it (the record's name is a bare text node with no `[ref=eN]`, so the model had no valid element to assert on).

## What exists today
- `Checkpoint.kind`: `visible | textEquals | textContains | urlMatches | elementCount` (`lib/trails-types.ts:100`, `lib/assertion-spec.ts`).
- `elementCount` compares an **absolute** number (`n === checkpoint.count`, `trails-runner.ts:~1757`). It cannot express "one fewer than before", because the baseline is only known at run time.
- R3 prechecks treat `elementCount` as record-level only when it asserts absence (count 0) (`trails-replay-precheck.ts:60`).

## Proposal
Two small, additive pieces. No schema change (checkpoints are stored as JSON on the step).

1. **Capture step** — a new checkpoint kind `captureCount`: `{ kind: "captureCount", name: "pending", description }` on an `assert` step whose selector matches the list items (or a total-count element with `value`/regex). At run time the runner counts the matched elements (or parses the number) and stores it in a walk-scoped map `walkVars[name]`. It never fails on the number itself, only if the target cannot be resolved.
2. **Compare step** — a new kind `countDelta`: `{ kind: "countDelta", name: "pending", delta: -1 }` (exact change; optional `atMost`/`atLeast`). Passes when `current - walkVars[name] === delta`. Fails with `checkpoint countDelta failed: expected pending to change by -1 (was 22, now 22)`.

Authoring: add two lines to the author prompt (`trails-author-model.ts`, assert section): for a business outcome with no stable element for the record, capture the list count before the mutating click and assert the delta after. `assertion-spec.ts` validates `name` (string) and `delta` (integer). `trails-codegen.ts` gets a matching case.

## Rules that keep it safe
- **The mutation happens once.** The capture precedes the commit click, the compare follows it. The count steps are read-only and never retried as mutations. The F1/F3 guards are unchanged.
- **Weak proof, so label it.** A count change can also come from someone else completing a different record. Prefer the pair `countDelta` **and** a record-level check when one exists. A walk that passes only on `countDelta` should say so in its result ("verified by count, not by record").
- **Same list, same filters.** Capture and compare must read the same view. Paginated or filtered lists change the count for reasons unrelated to the action; use the list's total-count element if it has one, otherwise only count lists that fit on one page.
- **Replay and R3.** On replay the baseline is recaptured each walk, so the delta is evaluated against the new run, not the authored one. `countDelta` is **not** record-level in `trails-replay-precheck.ts`, so it never marks a mutation "already done" (a precheck skip must still come from a record-level assertion). A skipped (already-done) mutation therefore must also skip its `countDelta`, otherwise the delta would be 0 and falsely fail; treat the pair as belonging to the same chain.
- **Missing baseline.** If the compare step runs without a captured baseline (capture step failed or was skipped), it fails as `blocked` rather than passing or guessing.

## Tests to write first (fixture, no PX4)
Fixture `serve-pending-actions.mjs` already counts pending rows (`#pending` rows).
1. Capture 3 → complete A-1 → delta -1 passes.
2. Complete with `fail-next` (nothing applied) → delta fails (was 3, now 3); the walk is red and no second COMPLETE happens (F3).
3. Double delivery with idempotency on → count falls by exactly 1 (delta -1 passes); with the fixture's idempotency off and naive mode, the delta is still -1 per record but `executions` shows the duplicate — documents that a count check cannot detect duplicate executions.
4. Missing baseline → `blocked`, not green.
5. R3 chain: already-done mutation skipped → its `countDelta` skipped, walk not red.
6. Authoring: scripted model emits capture + compare; saved trail contains both; assertion-spec rejects a non-integer delta.

## Open questions for Dev
- Should `walkVars` be general (reusable for other values) or kept count-only?
- Exact `delta` only, or also `atMost`? (Exact is stricter; ranges tolerate concurrent changes.)
- Show "verified by count only" in the walk UI/summary?

## Not in scope
Page-level "text appears anywhere" assertion (separate proposal; this one targets the numeric before/after case). Real PX4 changes. Any use of project 789 for testing.

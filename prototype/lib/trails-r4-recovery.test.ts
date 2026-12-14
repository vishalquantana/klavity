// R4 unit tests (no browser): recovery bookkeeping, outcome reporting, checkpoint backward compatibility, parent/child session wording.
import { test, expect, describe } from "bun:test"
import { priorAttemptOf, walkTrailWithBrowserRetry, type WalkSummary, type WalkOptions } from "./trails-runner"
import { replayStepOutcomeOf, countReplayOutcomes } from "./trails-replay-precheck"
import { buildJourney } from "./trail-journey"
import { isUsableCheckpoint, isNewerUsableCheckpoint, userFacingStallReason } from "./author-checkpoint"
import { serializeWalkOptions } from "./walk-node-bridge"

const summary = (over: Partial<WalkSummary>): WalkSummary => ({ runId: "r1", verdict: "red", llmCalls: 0, steps: [], healedCount: 0, reasons: [], ...over } as WalkSummary)

describe("browser-loss recovery keeps the first attempt's history", () => {
  const first = summary({
    browserLost: true, reasons: ["lost the browser at step 6"],
    steps: [
      { stepId: "a", idx: 0, tier: "none", verdict: "green", healed: false, outcome: "executed" },
      { stepId: "b", idx: 2, tier: "none", verdict: "green", healed: false, outcome: "executed" },
      { stepId: "c", idx: 5, tier: "none", verdict: "red", healed: false, outcome: "blocked_uncertain" },
    ] as any,
  })
  test("priorAttemptOf records executed + uncertain steps, counts and the original reason", () => {
    const p = priorAttemptOf(first)
    expect(p.executedStepIdx).toEqual([0, 2])
    expect(p.uncertainStepIdx).toEqual([5])
    expect(p.stepOutcomes).toEqual({ executed: 2, skipped_already_done: 0, failed: 0, blocked_uncertain: 1 })
    expect(p.reasons).toEqual(["lost the browser at step 6"])
  })
  test("walkTrailWithBrowserRetry hands the first attempt to the retry; a normal result is not retried", async () => {
    const seen: WalkOptions[] = []
    const fn = async (_p: string, _t: string, o: WalkOptions) => { seen.push(o); return seen.length === 1 ? first : summary({ runId: "r2", verdict: "green" }) }
    const out = await walkTrailWithBrowserRetry("p", "t", { fixtureUrl: "http://x" }, fn as any)
    expect(out.runId).toBe("r2")
    expect(seen).toHaveLength(2)
    expect(seen[0]._priorAttempt).toBeUndefined()
    expect(seen[1]._priorAttempt!.executedStepIdx).toEqual([0, 2])
    const calls: number[] = []
    const ok = async () => { calls.push(1); return summary({ verdict: "green" }) }
    await walkTrailWithBrowserRetry("p", "t", { fixtureUrl: "http://x" }, ok as any)
    expect(calls).toHaveLength(1)
  })
  test("the Node walk worker receives _priorAttempt (allow-list)", () => {
    const o = serializeWalkOptions({ fixtureUrl: "http://x", _priorAttempt: { reasons: [], stepOutcomes: {}, executedStepIdx: [1], uncertainStepIdx: [] } } as any) as any
    expect(o._priorAttempt.executedStepIdx).toEqual([1])
  })
})

describe("step outcome reporting", () => {
  test("a mutation interrupted by an infra drop is blocked_uncertain, never failed or executed", () => {
    expect(replayStepOutcomeOf({ verdict: "red", diagnosis: "blocked_uncertain" })).toBe("blocked_uncertain")
    expect(replayStepOutcomeOf({ verdict: "red", diagnosis: "crash" })).toBe("failed")   // a non-mutation step lost to a crash is a plain failure
  })
  test("a recovered run: skipped steps are never counted as executed", () => {
    expect(countReplayOutcomes([{ verdict: "green" }, { verdict: "green", skipped: true }, { verdict: "green", skipped: true }])).toEqual({ executed: 1, skipped_already_done: 2, failed: 0, blocked_uncertain: 0 })
  })
})

describe("resumed author session: carried-over steps are not 'executed'", () => {
  const log = (op: string, over: any = {}) => ({ idx: 0, op, selector: null, value: null, url: "u", rationale: "", ok: true, ...over })
  test("steps carried over from the earlier session are counted separately, do not downgrade the journey and are not executed", () => {
    const carried = { ...log("resumed"), outcome: "skipped", skipNote: "carried over" }
    const j = buildJourney({ id: "s", status: "crystallized", steps: [carried as any, { ...carried, idx: 1 } as any, log("click", { idx: 2 }) as any], verificationVerdict: "green", objectiveVerified: true }, { intent: "x" }, () => "")
    expect(j.counts).toEqual({ executed: 1, skipped: 0, failed: 0, carriedOver: 2 })
    expect(j.status).toBe("success")
    expect(j.steps.filter((s) => s.outcome === "executed")).toHaveLength(1)
  })
  test("a run with no carried-over steps keeps the exact legacy counts shape", () => {
    const j = buildJourney({ id: "s", status: "crystallized", steps: [log("click") as any], verificationVerdict: "green", objectiveVerified: true }, { intent: "x" }, () => "")
    expect(j.counts).toEqual({ executed: 1, skipped: 0, failed: 0 })
  })
})

describe("checkpoint backward compatibility and parent/child recovery", () => {
  const legacy = { traj: [{ action: "navigate" }, { action: "click" }], history: ["a"], stepIdx: 2, llmCalls: 3, costUsd: 0.01, lastUrl: "http://localhost:1/" }
  test("a legacy checkpoint (six required fields only, no R4 or later optional fields) is still usable", () => {
    expect(isUsableCheckpoint(legacy)).toBe(true)
    expect(isUsableCheckpoint({ ...legacy, autoAdvanceClicks: 1, unconfirmedCommitPending: true, someFutureField: { chain: 1 } })).toBe(true)
  })
  test("an unusable checkpoint never replaces a usable one; a further-along child does", () => {
    const further = { ...legacy, traj: [...legacy.traj, { action: "click" }], stepIdx: 3 }
    expect(isNewerUsableCheckpoint(further, legacy)).toBe(true)
    expect(isNewerUsableCheckpoint({ ...further, lastUrl: "about:blank" }, legacy)).toBe(false)
    expect(isNewerUsableCheckpoint(legacy, further)).toBe(false)
  })
  test("the original failure reason survives into the user-facing wording; a non-resumable session gets no resume advice", () => {
    expect(userFacingStallReason("browser/page problem: Target closed", { status: "stalled", checkpoint: legacy })).toContain("You can resume it")
    expect(userFacingStallReason("browser/page problem: Target closed", { status: "failed", checkpoint: legacy })).not.toMatch(/resume it/i)
  })
  test("KD-3266: a lost internet connection is named as such; a plain model timeout is not", () => {
    const raw = "stuck after 3 failed model calls; last error: author model timed out or network error: getaddrinfo ENOTFOUND openrouter.ai"
    const out = userFacingStallReason(raw, { status: "stalled", checkpoint: legacy }) || ""
    expect(out).toMatch(/internet connection was lost/i)
    expect(out).not.toMatch(/ENOTFOUND|getaddrinfo|openrouter/i)
    expect(out).toContain("You can resume it")
    expect(userFacingStallReason(raw, { status: "failed", checkpoint: legacy })).not.toMatch(/resume it/i)
    const timeout = "stuck after 3 failed model calls; last error: author model timed out or network error: The operation timed out"
    expect(userFacingStallReason(timeout, { status: "stalled", checkpoint: legacy })).not.toMatch(/internet connection was lost/i)
  })
})

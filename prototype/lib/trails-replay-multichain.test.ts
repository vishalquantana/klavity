// R3: multiple independent mutation chains, record-level outcome evidence, step outcome classification (pure; fake page).
import { test, expect, describe } from "bun:test"
import { planReplayPrecheck, planReplayPrechecks, decideReplayPrecheck, isAggregateOutcome, replayStepOutcomeOf, countReplayOutcomes, type PcStep } from "./trails-replay-precheck"

const cb = (name: string) => ({ role: "checkbox", accessibleName: name, inputType: "checkbox" })
const btn = (name: string) => ({ role: "button", accessibleName: name })
const cell = (name: string) => ({ role: "cell", accessibleName: name })
const assertText = (id: string, idx: number, value: string, extra: any = {}, target: any = cell(value)): PcStep => ({ id, idx, action: "assert", checkpoint: { kind: "textContains", value, description: id, ...extra }, target })

const one: PcStep[] = [
  { id: "n", idx: 0, action: "navigate" },
  { id: "pick", idx: 1, action: "click", target: cb("Select action A-1") },
  { id: "complete", idx: 2, action: "click", target: btn("COMPLETE") },
  assertText("a-status", 3, "Completed"),
]
const two: PcStep[] = [
  { id: "n", idx: 0, action: "navigate" },
  { id: "pick1", idx: 1, action: "click", target: cb("Select action A-1") },
  { id: "complete1", idx: 2, action: "click", target: btn("COMPLETE") },
  assertText("st1", 3, "Completed"),
  { id: "pick2", idx: 4, action: "click", target: cb("Select action A-2") },
  { id: "complete2", idx: 5, action: "click", target: btn("COMPLETE") },
  assertText("st2", 6, "Completed"),
]
const SEL: Record<string, string> = { pick: "#c-A-1", complete: "#complete", "a-status": "#status-A-1", pick1: "#c-A-1", complete1: "#complete", st1: "#status-A-1", pick2: "#c-A-2", complete2: "#complete", st2: "#status-A-2", "a-title": "#title-A-1" }
const getSel = async (s: PcStep) => SEL[s.id] ?? null

type El = { count: number; visible?: boolean; enabled?: boolean; text?: string }
const fakePage = (els: Record<string, El>) => ({
  locator: (s: string) => {
    const e = els[s] ?? { count: 0 }
    return {
      count: async () => e.count,
      first: () => ({ isVisible: async () => e.visible ?? true, isEnabled: async () => e.enabled ?? true }),
      allInnerTexts: async () => (e.count ? [e.text ?? ""] : []),
    }
  },
})

describe("multiple mutation chains", () => {
  test("each mutation is its own chain; outcome assertions belong to the chain they follow", () => {
    const chains = planReplayPrechecks(two)
    expect(chains.map((c) => c.chainStepIds)).toEqual([["pick1", "complete1"], ["pick2", "complete2"]])
    expect(chains.map((c) => c.outcomeStepIds)).toEqual([["st1"], ["st2"]])
    expect(chains.map((c) => c.firstChainStepId)).toEqual(["pick1", "pick2"])
  })
  test("a single-chain Trail yields exactly one chain, identical to the legacy plan", () => {
    expect(planReplayPrechecks(one)).toEqual([planReplayPrecheck(one)!])
  })
  test("a chain with no outcome assertion of its own is not planned (it simply runs, as before)", () => {
    expect(planReplayPrechecks(two.filter((s) => s.id !== "st1")).map((c) => c.firstChainStepId)).toEqual(["pick2"])
  })
  test("three independent mutations (invoice A, invoice B, customer C) -> three chains", () => {
    const three: PcStep[] = [
      ...two,
      { id: "save3", idx: 7, action: "click", target: btn("Save customer C") },
      assertText("st3", 8, "Updated"),
    ]
    expect(planReplayPrechecks(three).map((c) => c.mutationStepId)).toEqual(["complete1", "complete2", "save3"])
    expect(planReplayPrechecks(three)[2].chainStepIds).toEqual(["save3"])
  })
  test("each chain is decided independently: A done + B pending -> skip A, proceed B", async () => {
    const [c1, c2] = planReplayPrechecks(two)
    const page = fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed" }, "#c-A-2": { count: 1 }, "#status-A-2": { count: 1, text: "Pending" } })
    expect((await decideReplayPrecheck(page, c1, two, getSel)).decision).toBe("skip")
    expect((await decideReplayPrecheck(page, c2, two, getSel)).decision).toBe("proceed")
  })
  test("A done + B uncertain (control gone, outcome absent) -> skip A, stop B", async () => {
    const [c1, c2] = planReplayPrechecks(two)
    const page = fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed" }, "#c-A-2": { count: 0 }, "#status-A-2": { count: 1, text: "Archived" } })
    expect((await decideReplayPrecheck(page, c1, two, getSel)).decision).toBe("skip")
    expect((await decideReplayPrecheck(page, c2, two, getSel)).decision).toBe("stop")
  })
  test("chain 1 is never judged by chain 2's assertions", async () => {
    const [c1] = planReplayPrechecks(two)
    const page = fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed" }, "#status-A-2": { count: 1, text: "Pending" } })
    expect((await decideReplayPrecheck(page, c1, two, getSel)).decision).toBe("skip")
  })
})

describe("record-level outcome evidence", () => {
  const aggStep = (extra: any = {}, role = "status"): PcStep => assertText("a-status", 3, "Completed: 1", extra, { role, accessibleName: "Completed: 1 - Pending: 2" })
  const withAgg = (extra: any = {}, role = "status"): PcStep[] => [...one.slice(0, 3), aggStep(extra, role)]

  test("aggregate evidence is recognised (status role, summary text, 'N of M', counts)", () => {
    expect(isAggregateOutcome(aggStep())).toBe(true)
    expect(isAggregateOutcome(assertText("x", 0, "Completed: 1 - Pending: 2"))).toBe(true)
    expect(isAggregateOutcome(assertText("x", 0, "3 of 5"))).toBe(true)
    expect(isAggregateOutcome({ id: "x", idx: 0, action: "assert", target: cell("n"), checkpoint: { kind: "elementCount", count: 4 } })).toBe(true)
  })
  test("record-level evidence is recognised (cell text, absence count, explicit record id)", () => {
    expect(isAggregateOutcome(assertText("x", 0, "Completed"))).toBe(false)
    expect(isAggregateOutcome({ id: "x", idx: 0, action: "assert", target: cell("n"), checkpoint: { kind: "elementCount", count: 0 } })).toBe(false)
    expect(isAggregateOutcome(aggStep({ record: { id: "A-1" } }))).toBe(false)
  })
  test("aggregate-only outcome + control gone -> STOP (never skip on a count / summary line)", async () => {
    const s2 = withAgg()
    const page = fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed: 1 - Pending: 2" } })
    const d = await decideReplayPrecheck(page, planReplayPrecheck(s2)!, s2, getSel)
    expect(d.decision).toBe("stop")
    expect(d.reason).toContain("aggregate")
  })
  test("aggregate-only outcome + control still available -> PROCEED (unchanged)", async () => {
    const s2 = withAgg()
    expect((await decideReplayPrecheck(fakePage({ "#c-A-1": { count: 1 } }), planReplayPrecheck(s2)!, s2, getSel)).decision).toBe("proceed")
  })
  test("record identity: the matching cell must sit in the expected record's row", async () => {
    const withRec: PcStep[] = [...one.slice(0, 3), assertText("a-status", 3, "Completed", { record: { id: "A-1" } })]
    const mk = (rowText: string | null) => ({
      locator: (sl: string) => {
        if (sl !== "#status-A-1") return { count: async () => 0, first: () => ({ isVisible: async () => false, isEnabled: async () => false }), allInnerTexts: async () => [] }
        return { count: async () => 1, first: () => ({ evaluate: async () => rowText }), allInnerTexts: async () => ["Completed"] }
      },
    })
    const plan = planReplayPrecheck(withRec)!
    expect((await decideReplayPrecheck(mk("A-1 Review onboarding Completed"), plan, withRec, getSel)).decision).toBe("skip")
    expect((await decideReplayPrecheck(mk("A-9 Other record Completed"), plan, withRec, getSel)).decision).toBe("stop")
    expect((await decideReplayPrecheck(mk(null), plan, withRec, getSel)).decision).toBe("stop")
  })
  test("several assertions on one record: ALL must hold to skip", async () => {
    const multi: PcStep[] = [...one, assertText("a-title", 4, "Review onboarding")]
    const plan = planReplayPrecheck(multi)!
    expect(plan.outcomeStepIds).toEqual(["a-status", "a-title"])
    const ok = fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed" }, "#title-A-1": { count: 1, text: "Review onboarding checklist" } })
    const bad = fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed" }, "#title-A-1": { count: 1, text: "Something else" } })
    expect((await decideReplayPrecheck(ok, plan, multi, getSel)).decision).toBe("skip")
    expect((await decideReplayPrecheck(bad, plan, multi, getSel)).decision).toBe("stop")
  })
})

describe("step outcome classification", () => {
  test("executed / skipped_already_done / failed / blocked_uncertain", () => {
    expect(replayStepOutcomeOf({ verdict: "green" })).toBe("executed")
    expect(replayStepOutcomeOf({ verdict: "amber" })).toBe("executed")
    expect(replayStepOutcomeOf({ verdict: "red" })).toBe("failed")
    expect(replayStepOutcomeOf({ verdict: "green", diagnosis: "skipped_already_done" })).toBe("skipped_already_done")
    expect(replayStepOutcomeOf({ verdict: "green", skipped: true })).toBe("skipped_already_done")
    expect(replayStepOutcomeOf({ verdict: "red", diagnosis: "blocked_uncertain" })).toBe("blocked_uncertain")
    expect(replayStepOutcomeOf({ verdict: "green", outcome: "blocked_uncertain" })).toBe("blocked_uncertain")
  })
  test("a not-performed step is never counted as executed", () => {
    expect(countReplayOutcomes([{ verdict: "green" }, { verdict: "green", skipped: true }, { verdict: "red" }, { verdict: "red", diagnosis: "blocked_uncertain" }]))
      .toEqual({ executed: 1, skipped_already_done: 1, failed: 1, blocked_uncertain: 1 })
  })
})

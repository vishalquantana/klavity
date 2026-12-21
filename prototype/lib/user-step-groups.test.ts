import { test, expect, describe } from "bun:test"
import { groupByUserStep, overallFromGroups, parseUserSteps, type ActionResult } from "./user-step-groups"
import { userStepTag } from "./trails-author"

const A = (userStep: number | null, verdict: string | null, healed = false): ActionResult => ({ userStep, verdict, healed })

const OBJECTIVE = "1. visit amazon website\n2. search for a dress for a woman\n3. open detail of any dress under 500\n4. check the price is shown" +
  '\n\n(Progress tagging: the numbered steps above are steps 1 to 4. Begin the "rationale" of every action with "[Step N] " ... sign in ...)'

describe("KD-3155: results by the test case's own steps", () => {
  test("parseUserSteps: numbered steps only, progress-tagging hint ignored", () => {
    expect(parseUserSteps(OBJECTIVE)).toEqual(["visit amazon website", "search for a dress for a woman", "open detail of any dress under 500", "check the price is shown"])
    expect(parseUserSteps("Log in and open Reports.")).toEqual([])
  })

  test("userStepTag reads the [Step N] prefix", () => {
    expect(userStepTag("[Step 2] type the search query")).toBe(2)
    expect(userStepTag("step 3] click")).toBe(3)
    expect(userStepTag("click the search button")).toBeNull()
    expect(userStepTag(null)).toBeNull()
  })

  test("10 browser actions, 4 user steps: shown and counted as 4", () => {
    const actions = [A(null, "green"), A(1, "green"), A(2, "green"), A(2, "green"), A(2, "green"), A(3, "green"), A(3, "green"), A(3, "green"), A(4, "green"), A(4, "green")]
    const g = groupByUserStep(actions, parseUserSteps(OBJECTIVE))!
    expect(g.map((x) => [x.n, x.text, x.verdict, x.actions])).toEqual([
      [1, "visit amazon website", "green", 2],   // the untagged initial page load belongs to step 1
      [2, "search for a dress for a woman", "green", 3],
      [3, "open detail of any dress under 500", "green", 3],
      [4, "check the price is shown", "green", 2],
    ])
    expect(overallFromGroups(g)).toBe("green")
    expect(g.map((x) => x.actionIdx)).toEqual([[0, 1], [2, 3, 4], [5, 6, 7], [8, 9]])   // each action listed under its step
  })

  test("a failed sub-action does not fail the step when its last action passes (run passes)", () => {
    const g = groupByUserStep([A(1, "green"), A(2, "red"), A(2, "green"), A(3, "green"), A(4, "green")], parseUserSteps(OBJECTIVE))!
    expect(g[1]).toMatchObject({ verdict: "green", failedActions: 1, actions: 2 })
    expect(overallFromGroups(g)).toBe("green")
  })

  test("a step whose LAST action failed fails the run", () => {
    const g = groupByUserStep([A(1, "green"), A(2, "green"), A(2, "red"), A(3, null), A(4, null)], parseUserSteps(OBJECTIVE))!
    expect(g.map((x) => x.verdict)).toEqual(["green", "red", null, null])
    expect(g[1].failedActions).toBe(0)   // the deciding failure is the step's own result, not a "recovered" sub-failure
    expect(overallFromGroups(g)).toBe("red")
  })

  test("a step never reached fails a finished run", () => {
    const g = groupByUserStep([A(1, "green"), A(2, "green"), A(3, "green"), A(4, null)], parseUserSteps(OBJECTIVE))!
    expect(overallFromGroups(g)).toBe("red")
  })

  test("repaired (healed) last action -> Fixed, run amber", () => {
    const g = groupByUserStep([A(1, "green"), A(2, "green", true), A(3, "green"), A(4, "green")], [])!
    expect(g[1].healed).toBe(true)
    expect(overallFromGroups(g)).toBe("amber")
  })

  test("a step with no action of its own is done once a later step ran", () => {
    const g = groupByUserStep([A(1, "green"), A(3, "green"), A(4, "green")], parseUserSteps(OBJECTIVE))!
    expect(g[1]).toMatchObject({ n: 2, actions: 0, verdict: "green" })
    expect(overallFromGroups(g)).toBe("green")
  })

  test("a trailing step with no browser action ('close browser') passes once the step before it passed", () => {
    const texts = [...parseUserSteps(OBJECTIVE), "close browser"]
    const passed = groupByUserStep([A(1, "green"), A(2, "green"), A(3, "green"), A(4, "green")], texts)!
    expect(passed[4]).toMatchObject({ n: 5, text: "close browser", actions: 0, verdict: "green" })
    expect(overallFromGroups(passed)).toBe("green")
    // ...but not while the run is still on the step before it, and not after that step failed
    expect(groupByUserStep([A(1, "green"), A(2, "green"), A(3, "green"), A(4, null)], texts)![4].verdict).toBeNull()
    const failed = groupByUserStep([A(1, "green"), A(2, "green"), A(3, "green"), A(4, "red")], texts)!
    expect(failed[4].verdict).toBeNull()
    expect(overallFromGroups(failed)).toBe("red")
  })

  test("KD-3222: an UNFINISHED recording's trailing steps were never run -> failed, never inherited as passed", () => {
    const texts = parseUserSteps(OBJECTIVE)   // 4 steps; only 1-2 were recorded
    const g = groupByUserStep([A(1, "green"), A(2, "green")], texts, { incomplete: true })!
    expect(g.map((x) => x.verdict)).toEqual(["green", "green", "red", "red"])
    expect(overallFromGroups(g)).toBe("red")
    // while the run is still live the unrecorded steps are pending (null), never an inherited pass; they fail only once it finishes
    expect(groupByUserStep([A(1, "green"), A(2, "green")], texts, { incomplete: true, finished: false })!.map((x) => x.verdict)).toEqual(["green", "green", null, null])
    // a step that a LATER step ran still counts as done; and without the flag the old inheritance is unchanged
    expect(groupByUserStep([A(1, "green"), A(3, "green")], texts, { incomplete: true })![1].verdict).toBe("green")
    expect(groupByUserStep([A(1, "green"), A(2, "green")], texts)!.map((x) => x.verdict)).toEqual(["green", "green", "green", "green"])
  })

  test("recordings without step tags keep the per-action view", () => {
    expect(groupByUserStep([A(null, "green"), A(null, "red")], parseUserSteps(OBJECTIVE))).toBeNull()
  })
})

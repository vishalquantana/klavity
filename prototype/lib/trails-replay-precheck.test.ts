import { test, expect, describe } from "bun:test"
import { planReplayPrecheck, decideReplayPrecheck, type PcStep } from "./trails-replay-precheck"

const sel = (id: string, name: string, extra: any = {}) => ({ role: "checkbox", accessibleName: name, ...extra })
const steps: PcStep[] = [
  { id: "n", idx: 0, action: "navigate" },
  { id: "pick", idx: 1, action: "click", target: sel("c1", "Select action A-1", { inputType: "checkbox" }) },
  { id: "complete", idx: 2, action: "click", target: { role: "button", accessibleName: "COMPLETE" } },
  { id: "a-status", idx: 3, action: "assert", checkpoint: { kind: "textContains", value: "Completed", description: "A-1 completed" }, target: { role: "cell", accessibleName: "Completed" } },
]
const SELECTORS: Record<string, string> = { pick: "#c-A-1", complete: "#complete", "a-status": "#status-A-1" }
const getSelector = async (s: PcStep) => SELECTORS[s.id] ?? null

// A fake page: each selector maps to {count, visible, enabled, text}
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

describe("planReplayPrecheck", () => {
  test("chain = selection step(s) + the business-changing click; outcome = content assertions after it", () => {
    const p = planReplayPrecheck(steps)!
    expect(p.chainStepIds).toEqual(["pick", "complete"])
    expect(p.firstChainStepId).toBe("pick")
    expect(p.outcomeStepIds).toEqual(["a-status"])
  })
  test("no business-changing click, or no content assertion after it -> nothing to pre-check (existing Trails unchanged)", () => {
    expect(planReplayPrecheck(steps.filter((s) => s.id !== "complete"))).toBeNull()
    expect(planReplayPrecheck(steps.filter((s) => s.id !== "a-status"))).toBeNull()
    const visibleOnly = steps.map((s) => (s.id === "a-status" ? { ...s, checkpoint: { description: "x" } } : s))
    expect(planReplayPrecheck(visibleOnly)).toBeNull()
  })
  test("navigation clicks before the selection are NOT part of the chain; a sign-in submit is never a mutation", () => {
    const withNav: PcStep[] = [{ id: "menu", idx: 0, action: "click", target: { role: "link", accessibleName: "Pending actions" } }, ...steps]
    expect(planReplayPrecheck(withNav)!.chainStepIds).toEqual(["pick", "complete"])
    const login: PcStep[] = [{ id: "login", idx: 0, action: "click", target: { role: "button", accessibleName: "Submit" } }, { id: "a", idx: 1, action: "assert", checkpoint: { kind: "textContains", value: "x" } }]
    expect(planReplayPrecheck(login)).toBeNull()
  })
})

describe("decideReplayPrecheck", () => {
  test("already complete: selection control gone AND outcome text present -> SKIP, with the reason", async () => {
    const page = fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed" } })
    const d = await decideReplayPrecheck(page, planReplayPrecheck(steps)!, steps, getSelector)
    expect(d.decision).toBe("skip")
    expect(d.reason).toContain("already complete")
  })
  test("disabled / hidden selection control also counts as no longer available", async () => {
    for (const el of [{ count: 1, enabled: false }, { count: 1, visible: false }]) {
      const page = fakePage({ "#c-A-1": el, "#status-A-1": { count: 1, text: "Completed" } })
      expect((await decideReplayPrecheck(page, planReplayPrecheck(steps)!, steps, getSelector)).decision).toBe("skip")
    }
  })
  test("not done yet: the control is still actionable -> PROCEED (even if an assertion looks true: no false skip)", async () => {
    const page = fakePage({ "#c-A-1": { count: 1 }, "#status-A-1": { count: 1, text: "Completed so far: 0" } })
    expect((await decideReplayPrecheck(page, planReplayPrecheck(steps)!, steps, getSelector)).decision).toBe("proceed")
  })
  test("control gone but the expected outcome is NOT present -> STOP (uncertain), never heal onto another record", async () => {
    const page = fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Pending" } })
    const d = await decideReplayPrecheck(page, planReplayPrecheck(steps)!, steps, getSelector)
    expect(d.decision).toBe("stop")
    expect(d.reason).toContain("outcome uncertain")
  })
  test("control gone and the outcome element is missing too -> STOP", async () => {
    const page = fakePage({})
    expect((await decideReplayPrecheck(page, planReplayPrecheck(steps)!, steps, getSelector)).decision).toBe("stop")
  })
  test("ambiguous or uninspectable control -> PROCEED (the normal resolver handles ambiguity)", async () => {
    const amb = fakePage({ "#c-A-1": { count: 2 } })
    expect((await decideReplayPrecheck(amb, planReplayPrecheck(steps)!, steps, getSelector)).decision).toBe("proceed")
    expect((await decideReplayPrecheck(fakePage({}), planReplayPrecheck(steps)!, steps, async () => null)).decision).toBe("proceed")
  })
  test("textEquals / elementCount outcomes", async () => {
    const eq = steps.map((s) => (s.id === "a-status" ? { ...s, checkpoint: { kind: "textEquals", value: "Completed" } } : s))
    expect((await decideReplayPrecheck(fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed" } }), planReplayPrecheck(eq)!, eq, getSelector)).decision).toBe("skip")
    expect((await decideReplayPrecheck(fakePage({ "#c-A-1": { count: 0 }, "#status-A-1": { count: 1, text: "Completed!" } }), planReplayPrecheck(eq)!, eq, getSelector)).decision).toBe("stop")
    const cnt = steps.map((s) => (s.id === "a-status" ? { ...s, checkpoint: { kind: "elementCount", count: 0 } } : s))
    expect((await decideReplayPrecheck(fakePage({ "#c-A-1": { count: 0 } }), planReplayPrecheck(cnt)!, cnt, getSelector)).decision).toBe("skip")
  })
})

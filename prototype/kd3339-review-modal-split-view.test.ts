// KD-3339: the Review AutoSim modal lays the Objective/summary out beside the journey + editable steps.
import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8")
const clarify = read("./public/autosim-clarify.js")

function el(attrs: Record<string, string> = {}) {
  return { innerHTML: "", getAttribute: (k: string) => (k in attrs ? attrs[k] : null) }
}
function load(byId: Record<string, any>) {
  const win: any = {}
  vm.runInNewContext(clarify, { window: win, document: { getElementById: (id: string) => byId[id] || null }, fetch: async () => ({ ok: false }), Response, console })
  return win
}
const journey = {
  status: "partial", statusReason: "1 skipped", objective: "Buy a hat", counts: { executed: 1, skipped: 1, failed: 0 },
  steps: [{ outcome: "executed", op: "click", rationale: "go" }, { outcome: "skipped", op: "type", rationale: "x", skipNote: "n" }],
}

describe("KD-3339 split view", () => {
  test("with a steps target the summary stays left and the step rows go to the target", () => {
    const left = el({ "data-steps-target": "rows" }), right = el()
    load({ rows: right }).klavRenderJourney(left, journey, "")
    expect(left.innerHTML).toContain("Objective:")
    expect(left.innerHTML).toContain("1 executed")
    expect(left.innerHTML).not.toContain("jr-step")
    expect((right.innerHTML.match(/class="jr-step"/g) || []).length).toBe(2)
  })
  test("without a target the rows stay inside the card (unchanged for other hosts)", () => {
    const box = el()
    load({}).klavRenderJourney(box, journey, "")
    expect((box.innerHTML.match(/class="jr-step"/g) || []).length).toBe(2)
    expect(box.innerHTML).toContain("Objective:")
  })
  test("klavClearJourney empties both halves", () => {
    const left = el({ "data-steps-target": "rows" }), right = el(); left.innerHTML = "a"; right.innerHTML = "b"
    load({ rows: right }).klavClearJourney(left)
    expect(left.innerHTML + right.innerHTML).toBe("")
  })
  for (const f of ["dashboard.html", "trails.html"]) {
    test(`${f}: two-column markup, wider modal, journey target wired, stacks on narrow screens`, () => {
      const h = read(`./public/${f}`)
      expect(h).toMatch(/class="dr-split"/)
      expect(h).toMatch(/id="drJourney"[^>]*data-steps-target="drJourneySteps"/)
      expect(h).toMatch(/id="drJourneySteps"/)
      expect(h).toMatch(/#drBg \.modal\s*\{\s*max-width:\s*1040px/)
      expect(h).toMatch(/@media\(max-width:800px\)\{#drBg \.dr-split\{grid-template-columns:minmax\(0,1fr\)\}/)
      expect(h).toContain("klavClearJourney($(\"drJourney\"))")
      // the two halves are siblings inside the split grid, the editable steps live in the right column
      expect(h.indexOf('id="drName"')).toBeLessThan(h.indexOf('id="drJourneySteps"'))
      expect(h.indexOf('id="drJourneySteps"')).toBeLessThan(h.indexOf('id="drSteps"'))
    })
  }
})

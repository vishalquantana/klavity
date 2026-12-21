// @vitest-environment jsdom
// Page-scoped findings in the Sims feedback panel.
//
// Before: observation dedup was keyed `simId::<text>` with no URL, and the near-dup trigram list was "every observation
// already shown this deploy" — both cleared only in undeploy(). A generic finding on /dashboard therefore SUPPRESSED the
// same remark on /reports, so a page that really had been analysed looked like it never was, while the dashboard's rows
// stayed on screen. Findings now carry the page they were found on, dedup is per page, and rows are grouped under it.

import { afterEach, describe, expect, it } from "vitest"
import { SimsLive } from "./sims-live"

const SIM = { id: "sim_a", name: "Alex Walker", initials: "AW", accent: "#7c3aed" }
const SIM2 = { id: "sim_b", name: "Bea Reviewer", initials: "BR", accent: "#37b58f" }

const shadow = () => (document.querySelector("#klav-sims-live") as HTMLElement | null)?.shadowRoot ?? null
const rowTexts = () => Array.from(shadow()?.querySelectorAll(".ksl-r-obs") ?? []).map((e) => e.textContent)
const open = () => (shadow()?.querySelector(".ksl-launcher") as HTMLButtonElement).click()
const groups = () => Array.from(shadow()?.querySelectorAll(".ksl-pagegroup") ?? []).map((g) => ({
  label: g.querySelector(".ksl-pagegroup-name")?.textContent ?? "",
  count: g.querySelector(".ksl-pagegroup-count")?.textContent ?? "",
  current: g.classList.contains("is-current"),
}))
/** Document order of group headers and rows, so grouping (not just counts) is verified. */
const listOrder = () => Array.from(shadow()?.querySelectorAll(".ksl-pagegroup-name,.ksl-r-obs") ?? [])
  .map((e) => (e.classList.contains("ksl-pagegroup-name") ? `# ${e.textContent}` : `- ${e.textContent}`))

const on = (page: string, text: string) => ({ text, sentiment: "confused", priority: "medium", pageUrl: `https://app.test${page}` })
const goto = (page: string) => window.history.pushState({}, "", page)

const SHARED = "The primary button's label is unclear."
// Distinct enough not to trip the existing near-duplicate filter (trigram cosine >= 0.55 within one Sim):
// short labels like "Dash 1" / "Dash 2" ARE near-duplicates of each other, which is correct behaviour.
const D1 = "The revenue tile has no currency symbol, so the amount is ambiguous."
const D2 = "Nothing explains what 'Pending Dual Position' counts, and there is no tooltip."
const D3 = "The chart's x-axis labels overlap at this width and become unreadable."
const R1 = "Exporting to PDF gives no feedback, so I cannot tell whether it started."
const R2 = "The date range picker allows an end date before the start date."
const S1 = "Saving preferences shows no confirmation, so I re-clicked Save twice."

afterEach(() => { SimsLive.undeploy(); goto("/") })

describe("page-scoped findings", () => {
  it("(9) identical finding text on different URLs appears independently", () => {
    SimsLive.deploy("all", [SIM])
    open()
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", SHARED)])
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/reports", SHARED)])
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/settings", SHARED)])
    expect(rowTexts()).toEqual([SHARED, SHARED, SHARED])     // three pages, three findings
  })

  it("a repeat of the same text on the SAME page is still suppressed", () => {
    SimsLive.deploy("all", [SIM])
    open()
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", SHARED)])
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", SHARED)])
    expect(rowTexts()).toEqual([SHARED])
  })

  it("a REWORDED repeat on the same page is suppressed, but the same rewording on another page is kept", () => {
    const A = "The date format for 'Objection Lodged' seems inconsistent, which makes the two dates hard to compare."
    const B = "The date format for \"Objection Lodged\" seems inconsistent, making the two dates hard to compare."
    SimsLive.deploy("all", [SIM])
    open()
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", A)])
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", B)])   // near-dup, same page → dropped
    expect(rowTexts()).toEqual([A])
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/reports", B)])     // same wording, other page → kept
    expect(rowTexts()).toEqual([A, B])
  })

  it("(10) findings stay grouped under their original page, with a label and a count", () => {
    SimsLive.deploy("all", [SIM])
    open()
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", D1), on("/dashboard", D2), on("/dashboard", D3)])
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/reports", R1), on("/reports", R2)])
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/settings", S1)])

    expect(groups()).toEqual([
      { label: "Dashboard", count: "3", current: false },
      { label: "Reports", count: "2", current: false },
      { label: "Settings", count: "1", current: false },
    ])
    expect(listOrder()).toEqual([
      "# Dashboard", `- ${D1}`, `- ${D2}`, `- ${D3}`,
      "# Reports", `- ${R1}`, `- ${R2}`,
      "# Settings", `- ${S1}`,
    ])
  })

  it("(11) navigating away and back preserves the earlier page's findings, and marks the page you are on", () => {
    SimsLive.deploy("all", [SIM])
    open()
    goto("/dashboard")
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", D1)])
    goto("/reports")
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/reports", R1)])
    // Both pages' findings survive the navigation; the current page is flagged.
    expect(rowTexts()).toEqual([D1, R1])
    expect(groups()).toEqual([
      { label: "Dashboard", count: "1", current: false },
      { label: "Reports", count: "1", current: true },
    ])
    goto("/dashboard")
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", D2)])
    expect(rowTexts()).toEqual([D1, D2, R1])   // nothing was dropped on the way back
    expect(groups().find((g) => g.label === "Dashboard")).toEqual({ label: "Dashboard", count: "2", current: true })
  })

  it("two Sims on one page share that page's group", () => {
    SimsLive.deploy("all", [SIM, SIM2])
    open()
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/reports", "From Alex")])
    SimsLive.renderFeedback(SIM2.id, SIM2.name, [on("/reports", "From Bea")])
    expect(groups()).toEqual([{ label: "Reports", count: "2", current: false }])
  })

  it("backward compatible: an observation with no pageUrl falls back to the page it arrives on", () => {
    SimsLive.deploy("all", [SIM])
    open()
    goto("/settings")
    SimsLive.renderFeedback(SIM.id, SIM.name, [{ text: "Legacy finding", sentiment: "confused", priority: "medium" }])
    expect(rowTexts()).toEqual(["Legacy finding"])
    // Single group, and it is the page we are on → the panel keeps its original header-less look.
    expect(groups()).toEqual([])
  })

  it("every CSS custom property the panel uses is actually defined (a typo falls back to the hard-coded colour)", () => {
    // The first cut of the group header used var(--bg-1, #fff). --bg-1 does not exist in this stylesheet, so the fallback
    // won: a white bar across a dark panel. CSS never errors on an unknown property, so only a test catches it.
    SimsLive.deploy("all", [SIM])
    const css = Array.from(shadow()?.querySelectorAll("style") ?? []).map((s) => s.textContent ?? "").join("\n")
    expect(css.length).toBeGreaterThan(0)
    // Set inline per element by packages/core/src/sim.ts (the per-Sim avatar colour), not in this stylesheet.
    const SET_IN_JS = new Set(["--ksim-persona", "--ksim-accent", "--ksim-size"])
    const declared = new Set(Array.from(css.matchAll(/(--[a-z0-9-]+)\s*:/gi), (m) => m[1]))
    const used = new Set(Array.from(css.matchAll(/var\(\s*(--[a-z0-9-]+)/gi), (m) => m[1]))
    const undefinedVars = [...used].filter((v) => !declared.has(v) && !SET_IN_JS.has(v))
    expect(undefinedVars).toEqual([])
  })

  it("the page-group header is not styled with a light background (it sits on a dark panel)", () => {
    SimsLive.deploy("all", [SIM])
    const css = Array.from(shadow()?.querySelectorAll("style") ?? []).map((s) => s.textContent ?? "").join("\n")
    const block = css.slice(css.indexOf(".ksl-pagegroup {"), css.indexOf(".ksl-pagegroup-here"))
    expect(block).toContain("background: var(--surface)")
    // Colour values only — `white-space: nowrap` is not a background.
    expect(block).not.toMatch(/:\s*(#fff\b|#ffffff\b|white\s*[;}])/i)
  })

  it("undeploy() clears every page's findings and dedup memory", () => {
    SimsLive.deploy("all", [SIM])
    open()
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", SHARED)])
    expect(rowTexts()).toEqual([SHARED])
    SimsLive.undeploy()
    SimsLive.deploy("all", [SIM])
    open()
    SimsLive.renderFeedback(SIM.id, SIM.name, [on("/dashboard", SHARED)])
    expect(rowTexts()).toEqual([SHARED])   // a fresh deploy starts clean, not suppressed by the old run
  })
})

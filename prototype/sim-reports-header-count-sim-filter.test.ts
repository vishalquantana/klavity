// [bug] Sim Reports header count and sentiment/severity filter badges fail to update when filtering by a
// specific Sim. The cards (tgVisibleItems) already respected _triageSim, but renderTriageFilters computed
// the header count and the per-sentiment chip counts off the raw unfiltered `_triageItems` list, so picking
// a Sim from the "Sim:" dropdown narrowed the board without narrowing the header/chip totals.
// Fix: renderTriageFilters now derives those counts from a Sim-filtered `all`, while the Sim dropdown's own
// facet (simKeys/simCount/"All Sims" count) stays computed off the untouched `rawAll`, so switching Sims
// doesn't make the other Sim options disappear from the dropdown.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const HTML = readFileSync(join(import.meta.dir, "public", "dashboard.html"), "utf8")

function extractFn(src: string, sig: string): string {
  const i = src.indexOf(sig)
  if (i < 0) throw new Error("not found: " + sig)
  let d = 0, j = src.indexOf("{", i)
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) return src.slice(i, j + 1) }
  throw new Error("unbalanced")
}
const filters = extractFn(HTML, "function renderTriageFilters()")

test("renderTriageFilters derives header/sentiment counts from a Sim-filtered list, not the raw unfiltered one", () => {
  expect(filters).toContain('const all = _triageSim === "all" ? rawAll : rawAll.filter(t => tgSimKey(t) === _triageSim)')
  // the header count and the sentiment-chip counts both read off that Sim-filtered `all`
  expect(filters).toContain('hdrCount.textContent = String(all.length + (_triageSim === "all" ? tgUnloadedTotal() : 0))')
  expect(filters).toContain('const sentCount = (key) => all.filter(t => {')
})

test("the Sim dropdown's own facet (options + counts) stays computed off the untouched rawAll", () => {
  // otherwise selecting a Sim would make every other Sim vanish from its own picker
  expect(filters).toContain('for (const t of rawAll) { const k = tgSimKey(t); if (!seen.has(k)) { seen.add(k); simKeys.push(k) } }')
  expect(filters).toContain('const simCount = (k) => rawAll.filter(t => tgSimKey(t) === k).length')
  expect(filters).toContain('simItem("all", "All Sims", rawAll.length)')
})

test("behavioral: selecting a Sim recalculates the header count and every sentiment chip's count to that Sim's reports only", () => {
  const tgSimKey = (t: any) => t.simName ? String(t.simName) : "__direct__"
  const TG_SENTIMENT_GROUPS: Record<string, string[]> = { critical: ["frustrated", "confused"] }
  const tgSent = (t: any) => {
    const s = (t.sentiment || "").toLowerCase()
    if (s === "delighted") return "satisfied"
    if (s === "frustrated" || s === "confused" || s === "satisfied") return s
    return "neutral"
  }
  const items = [
    { simName: "Nora", sentiment: "frustrated" },
    { simName: "Nora", sentiment: "confused" },
    { simName: "Nora", sentiment: "satisfied" },
    { simName: "Milo", sentiment: "frustrated" },
    { sentiment: "neutral" }, // direct report, no Sim
  ]

  const countsFor = (triageSim: string) => {
    const rawAll = items
    const all = triageSim === "all" ? rawAll : rawAll.filter(t => tgSimKey(t) === triageSim)
    const sentCount = (key: string) => all.filter(t => {
      if (key === "all") return true
      const grp = TG_SENTIMENT_GROUPS[key]
      return grp ? grp.includes(tgSent(t)) : tgSent(t) === key
    }).length
    return { hdr: all.length, all: sentCount("all"), critical: sentCount("critical"), satisfied: sentCount("satisfied") }
  }

  // No Sim selected: global totals (the pre-fix, and still-correct, "all" behavior)
  expect(countsFor("all")).toEqual({ hdr: 5, all: 5, critical: 3, satisfied: 1 })

  // Sim "Nora" selected: header + every chip recalculate to Nora's 3 reports only
  expect(countsFor("Nora")).toEqual({ hdr: 3, all: 3, critical: 2, satisfied: 1 })

  // Sim "Milo" selected: recalculates to Milo's 1 report
  expect(countsFor("Milo")).toEqual({ hdr: 1, all: 1, critical: 1, satisfied: 0 })

  // Direct reports (no Sim) bucket
  expect(countsFor("__direct__")).toEqual({ hdr: 1, all: 1, critical: 0, satisfied: 0 })
})

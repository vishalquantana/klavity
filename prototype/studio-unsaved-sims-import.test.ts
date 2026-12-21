// KD-2879: Sims Studio → Import → Extract Sims.
//  1) Extract used to REPLACE the list (`sims = data.personas`), so previously created Sims vanished. It now appends.
//  2) Unsaved Sims (extracted / preset / brief) stay on the Import tab; only Sims saved to the library show in
//     "Your Sims", and the "Your Sims (N)" count counts saved Sims only.
import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/index.html").text()

function fn(src: string, marker: string): string {
  const i = src.indexOf(marker)
  if (i < 0) throw new Error("marker not found: " + marker)
  let j = i
  while (src[j] !== "{") j++
  let depth = 0
  for (; j < src.length; j++) {
    if (src[j] === "{") depth++
    else if (src[j] === "}") { depth--; if (depth === 0) return src.slice(i, j + 1) }
  }
  throw new Error("unbalanced braces from: " + marker)
}

function merge(existing: any[], extracted: any) {
  const sims = existing.slice()
  const m = new Function("sims", fn(HTML, "function mergeExtractedSims(") + "\nreturn mergeExtractedSims")(sims)(extracted)
  return { sims, m }
}
const status = new Function(fn(HTML, "function extractedStatus(") + "\nreturn extractedStatus")()

const saved = [
  { _id: "p1", _saved: true, name: "Sarah Chen", role: "Ops Manager" },
  { _id: "p2", _saved: true, name: "Raj Patel", role: "CFO" },
]

// ── 1) extract appends ──
test("extracting keeps every previously created Sim and appends the new ones after them", () => {
  const { sims, m } = merge(saved, [{ name: "Balaji", role: "Support Lead" }, { name: "Arun", role: "Engineer" }])
  expect(sims.map(s => s.name)).toEqual(["Sarah Chen", "Raj Patel", "Balaji", "Arun"])
  expect(m).toEqual({ added: 2, skipped: 0, firstNew: 2 })
})

test("a Sim already in the list (same name + role, any case/spacing) is not duplicated", () => {
  const { sims, m } = merge(saved, [{ name: "  sarah   chen ", role: "ops manager" }, { name: "Balaji", role: "Support Lead" }])
  expect(sims.map(s => s.name)).toEqual(["Sarah Chen", "Raj Patel", "Balaji"])
  expect(m).toEqual({ added: 1, skipped: 1, firstNew: 2 })
})

test("same name with a different role is a different Sim; nothing new → firstNew -1; bad payload is a no-op", () => {
  expect(merge(saved, [{ name: "Sarah Chen", role: "Designer" }]).m.added).toBe(1)
  expect(merge(saved, [{ name: "Raj Patel", role: "CFO" }]).m).toEqual({ added: 0, skipped: 1, firstNew: -1 })
  expect(merge(saved, null).m.added).toBe(0)
})

test("status line counts new vs already-added Sims and points at saving", () => {
  expect(status("Extracted", { added: 2, skipped: 0 }, "")).toBe("Extracted 2 new Sims — review below and save to your library.")
  expect(status("Extracted", { added: 1, skipped: 1 }, "")).toBe("Extracted 1 new Sim (1 already added) — review below and save to your library.")
  expect(status("Extracted", { added: 0, skipped: 2 }, "")).toBe("Extracted 0 new Sims (2 already added).")
})

// ── 2) unsaved on Import, saved in Your Sims ──
test("the Your Sims count counts saved-to-library Sims only", () => {
  const count = new Function("sims", fn(HTML, "function savedSimCount(") + "\nreturn savedSimCount")
  expect(count([...saved, { name: "Balaji" }, { name: "Arun" }])()).toBe(2)
  expect(count([{ name: "Balaji" }])()).toBe(0)
  const flow = fn(HTML, "function updateFlow(")
  expect(flow).toContain("const savedN = savedSimCount()")
  expect(flow).toContain('badge.style.display = savedN ? "inline" : "none"; if(simN) simN.textContent=savedN')
})

test("the Import tab has the unsaved-Sims list, and renderDock routes each card by _saved", () => {
  const pane = HTML.slice(HTML.indexOf('id="pane-import"'), HTML.indexOf('id="pane-sims"'))
  expect(pane).toContain('<div id="extractDock" class="extract-dock" hidden></div>')
  const render = fn(HTML, "function renderDock(")
  expect(render).toContain(";(s._saved || !xdock ? dock : xdock).appendChild(el)")
  expect(render).toContain("simLists().forEach(wireDock)")
  expect(render).toContain('data-discard="${i}"')
})

test("both Extract paths append (never replace) and stay on the Import tab; presets, hats, brief do too", () => {
  const handler = fn(HTML, '$("extractBtn").onclick = async () =>')
  expect(handler).not.toContain("sims = data.personas")
  expect(handler).not.toContain("sims = cached.personas")
  expect(handler).toContain("mergeExtractedSims(data.personas)")
  expect(handler).toContain("mergeExtractedSims(cached.personas)")
  expect(handler.match(/switchL1Tab\('import'\); revealDockSim\(m\.firstNew\)/g)?.length).toBe(2)
  expect(handler).not.toContain("switchL1Tab('sims')")
  for (const marker of ["function addPreset(", "function addAllHats(", "async function createFromBrief("]) {
    expect(fn(HTML, marker)).not.toContain("switchL1Tab('sims')")
  }
})

test("Save all only saves unsaved Sims; Discard only drops unsaved ones", () => {
  const saveAll = fn(HTML, "async function saveAllDrafts(")
  expect(saveAll).toContain("const pending = sims.filter(s => !s._saved)")
  const wire = fn(HTML, "function wireDock(")
  expect(wire).toContain("if (!sims[i] || sims[i]._saved) return")
})

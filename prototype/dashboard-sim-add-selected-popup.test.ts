// KD-3239: in Add a Sim → "From your site" / "From a call", picking only SOME of the suggested Sims and
// clicking "Add selected" used to leave the dialog open (just a toast), because the "Sims created!" view
// only appeared once every suggestion was added. "Add selected" now always finishes into that view.
import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/dashboard.html").text()

function extractFn(src: string, marker: string): string {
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

// Run the real showSuccessPanel with a fake modal; `pending` = suggested Sims still not added.
function run(args: any[], { pending = true, source = "from-site" } = {}) {
  const els: Record<string, any> = {}
  for (const id of ["smCreated", "smCreatedT", "smCreatedN", "smCreatedS", "smCreatedClose"]) els[id] = { hidden: true, textContent: "", focus() {} }
  const ovClasses = new Set<string>()
  const ov = { classList: { add: (c: string) => ovClasses.add(c), remove: (c: string) => ovClasses.delete(c) } }
  const out = { querySelector: (sel: string) => (sel === ".sm-sim:not(.added)" && pending ? {} : null) }
  const toasts: string[] = []
  const src = extractFn(HTML, "function clearCreatedView(") + "\n" + extractFn(HTML, "function showSuccessPanel(") + "\nreturn showSuccessPanel"
  const fn = new Function("$", "ov", "out", "klavToast", "esc", "PANE_TO_SOURCE", "lastSimSource", src)(
    (id: string) => els[id], ov, out, (m: string) => toasts.push(m), (s: string) => s,
    { describe: "describe", site: "from-site", call: "transcript", preset: "preset" }, source,
  )
  fn(...args)
  return { popup: !els.smCreated.hidden && ovClasses.has("sm-modal-created"), title: els.smCreatedT.textContent, name: els.smCreatedN.textContent, toasts }
}

test("Add selected with one of several site Sims → 'Sim created!' popup, not just a toast", () => {
  const r = run(["Priya", 1, false, "sim_1", { finish: true }])
  expect(r.popup).toBe(true)
  expect(r.title).toBe("Sim created!")
  expect(r.name).toBe("Priya")
  expect(r.toasts).toEqual([])
})

test("Add selected with several (not all) Sims → 'Sims created!' with the count", () => {
  const r = run([null, 3, false, "sim_1", { finish: true }])
  expect(r.popup).toBe(true)
  expect(r.title).toBe("Sims created!")
  expect(r.name).toBe("3 Sims")
})

test("a single per-card '+ Add' while other suggestions wait still only toasts (unchanged)", () => {
  const r = run(["Priya", 1, false, "sim_1"])
  expect(r.popup).toBe(false)
  expect(r.toasts.length).toBe(1)
})

test("Add selected wires finish only for a clean batch, and counts only Sims that saved", () => {
  const i = HTML.indexOf('else if (addSel) {')
  const region = HTML.slice(i, i + 2200)
  expect(region).toContain("{ finish: saved.length === results.length }")
  expect(region).toContain("if (!saved.length) return;")
})

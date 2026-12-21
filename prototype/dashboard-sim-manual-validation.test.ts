// KD-3240: Add a Sim → "or define Sim name & description manually" → "+ Add New" with empty Name and
// Description used to create a blank Sim (posted as "New Sim"). Both fields are now required.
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

// Minimal fake card: name input, summary textarea, edit toggle; records errors inserted after inputs.
function fakeCard(name: string, summary: string, editing = true) {
  const errs: Array<{ after: string; text: string; removed: boolean }> = []
  let focused = ""
  const classes = new Set(editing ? ["sm-sim", "is-editing"] : ["sm-sim"])
  const input = (key: string, value: string) => ({
    value,
    focus: () => { focused = key },
    addEventListener: () => {},
    insertAdjacentElement: (_pos: string, el: any) => { el._after = key; errs.push(el) },
  })
  const nameInp = input("name", name), sumInp = input("summary", summary)
  const toggle = { click: () => classes.add("is-editing") }
  const card = {
    classList: { contains: (c: string) => classes.has(c) },
    querySelector: (sel: string) => (sel === ".sm-edit-name" ? nameInp : sel === ".sm-edit-summary" ? sumInp : sel === "[data-edit-sim]" ? toggle : null),
  }
  return { card, errs, focused: () => focused, editing: () => classes.has("is-editing") }
}

function run(sim: any, card: any) {
  const doc = { createElement: () => { const el: any = { setAttribute() {}, remove() { el.removed = true } }; return el } }
  let cleared = 0
  const fn = new Function("document", "clearFieldErr", extractFn(HTML, "function manualSimInvalid(") + "\nreturn manualSimInvalid")(doc, () => { cleared++ })
  return fn(sim, card)
}

test("empty Name and Description → blocked, an error under each field, first one focused", () => {
  const c = fakeCard("", "   ")
  expect(run({ _manual: true, name: "New Sim" }, c.card)).toBe(true)
  expect(c.errs.map((e: any) => [e._after, e.textContent])).toEqual([
    ["name", "Enter a Sim name."],
    ["summary", "Enter a description for this Sim."],
  ])
  expect(c.focused()).toBe("name")
})

test("only Description missing → blocked with just that error", () => {
  const c = fakeCard("Sarah Chen", "")
  expect(run({ _manual: true }, c.card)).toBe(true)
  expect(c.errs.map((e: any) => e._after)).toEqual(["summary"])
  expect(c.focused()).toBe("summary")
})

test("a collapsed edit box is reopened so the errors are visible", () => {
  const c = fakeCard("", "", false)
  run({ _manual: true }, c.card)
  expect(c.editing()).toBe(true)
})

test("both filled → allowed; AI-generated (non-manual) Sims are never blocked", () => {
  expect(run({ _manual: true }, fakeCard("Sarah Chen", "Busy ops manager").card)).toBe(false)
  expect(run({ name: "Priya" }, fakeCard("", "").card)).toBe(false)
})

test("saveSim checks before sending anything, and the manual card is marked _manual", () => {
  const save = extractFn(HTML, "async function saveSim(")
  const guard = save.indexOf("if (manualSimInvalid(s, cardEl)) return;")
  expect(guard).toBeGreaterThan(-1)
  expect(guard).toBeLessThan(save.indexOf('postJSON("/api/personas"'))
  expect(HTML).toMatch(/const customSim = \{\s*_manual: true,/)
})

// KD-3242: Sim profile → "Open in Studio" lands on the Studio's Sims list scrolled to that Sim,
// so the user doesn't have to hunt for it manually.
import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/index.html").text()

function grab(re: RegExp): string {
  const m = HTML.match(re)
  expect(m).not.toBeNull()
  return m![0]
}

// Run focusDockSim against a fake dock of cards; returns what got scrolled / highlighted.
function runFocus(search: string, ids: string[]) {
  const src = grab(/function studioFocusId\(\) \{[^\n]*\}/) + "\n" +
    grab(/let dockFocusDone = false\r?\nfunction focusDockSim\(\) \{[\s\S]*?\n\}/)
  const scrolled: string[] = []
  const cards = ids.map((id) => {
    const classes = new Set<string>()
    return {
      dataset: { simId: id },
      classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c), has: (c: string) => classes.has(c) },
      scrollIntoView: (opts: any) => scrolled.push(id + ":" + opts.block),
    }
  })
  const dock = { querySelectorAll: () => cards }
  const timers: Function[] = []
  const fn = new Function("location", "$", "setTimeout", src + "\nreturn focusDockSim")(
    { search }, () => dock, (cb: Function) => { timers.push(cb) },
  )
  return { fn, scrolled, cards, flush: () => { while (timers.length) timers.shift()!() } }
}

test("Open in Studio scrolls the focused Sim into the centre and highlights it", () => {
  const r = runFocus("?focus=sim_b&project=p1", ["sim_a", "sim_b", "sim_c"])
  r.fn(); r.flush()
  expect(r.scrolled).toEqual(["sim_b:center"])
})

test("focus runs once per page load, so later re-renders don't yank the scroll back", () => {
  const r = runFocus("?focus=sim_b", ["sim_a", "sim_b"])
  r.fn(); r.fn(); r.flush()
  expect(r.scrolled).toEqual(["sim_b:center"])
})

test("no ?focus= or an unknown Sim id → no scroll", () => {
  const none = runFocus("?project=p1", ["sim_a"]); none.fn(); none.flush()
  expect(none.scrolled).toEqual([])
  const unknown = runFocus("?focus=sim_zzz", ["sim_a"]); unknown.fn(); unknown.flush()
  expect(unknown.scrolled).toEqual([])
})

test("each Studio Sim card carries its id, and the list focuses after it renders", () => {
  expect(HTML).toContain("if (s._id || s.id) el.dataset.simId = String(s._id || s.id)")
  const load = grab(/async function loadSavedSims\(\) \{[\s\S]*?\n\}/)
  expect(load).toMatch(/switchL1Tab\('sims'\)\s*\n\s*focusDockSim\(\)/)
  expect(HTML).toContain(".dock-sim.ds-focus {")
})

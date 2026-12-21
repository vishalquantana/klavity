// KD-3187: Guards page data failed to load after "Empty Cache and Hard Refresh". On a reload ON #guards the boot
// routing runs setView('guards') while the page is still parsing — before window.loadExpectations exists (it is
// defined at the end of the AutoSims script block, ~4k lines later) and before the project is known — so the
// `typeof window.loadExpectations === 'function'` check silently skipped the fetch and the board stayed empty.
import { test, expect } from "bun:test"

const DASH = await Bun.file(import.meta.dir + "/public/dashboard.html").text()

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

const GUARDS_HOOK = 'if (document.body.getAttribute("data-view") === "guards" && typeof window.loadExpectations === "function") window.loadExpectations()'

test("the root cause still holds: boot setView runs before the Guards loader is defined", () => {
  const bootSetView = DASH.indexOf("else { setView(VIEWS.indexOf(init) >= 0 ? init : 'overview'); }")
  const loaderDefined = DASH.indexOf("window.loadExpectations = loadExpectations")
  expect(bootSetView).toBeGreaterThan(-1)
  expect(loaderDefined).toBeGreaterThan(bootSetView) // so setView('guards') at boot can't reach the loader
})

test("once the dashboard data is applied, a page sitting on #guards loads the board", () => {
  const load = fn(DASH, "async function load() {")
  const applied = load.indexOf("state = data; render() }")
  const hook = load.indexOf(GUARDS_HOOK)
  expect(applied).toBeGreaterThan(-1)
  expect(hook).toBeGreaterThan(applied) // after state (and so the project id) exists
})

test("if the data arrived before the Guards block ran, the block loads the board itself (only when the project is known)", () => {
  const def = DASH.indexOf("window.loadExpectations = loadExpectations")
  const tail = DASH.slice(def, DASH.indexOf("})();", def))
  expect(tail).toContain('if (document.body.getAttribute("data-view") === "guards" && window.klavCurProjId && window.klavCurProjId()) loadExpectations()')
})

test("both hooks only fire on the Guards view", () => {
  // run the load() hook line against a fake body for each view
  for (const [view, expected] of [["guards", 1], ["overview", 0], ["autosims", 0]] as const) {
    let calls = 0
    new Function("document", "window", GUARDS_HOOK)(
      { body: { getAttribute: () => view } }, { loadExpectations: () => { calls++ } },
    )
    expect(calls).toBe(expected)
  }
})

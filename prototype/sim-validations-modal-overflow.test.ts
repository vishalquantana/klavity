// KD bug: in the Add-a-Sim preview modal, the SIM VALIDATIONS rule text overflowed past the modal's
// right edge and overlapped the adjacent side column. Cause: the rule's value <span> was stamped
// "sm-core-v", a class with no CSS rule at all — unlike every sibling value column, which uses
// "sm-core-vl" (flex:1; min-width:0, the two properties that let a flex-row child shrink/wrap instead
// of overflowing). Fix: use the existing, already-styled class.
import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/dashboard.html").text()

test("SIM Validations rule values use the styled sm-core-vl class, not the unstyled sm-core-v", () => {
  expect(HTML).not.toContain('<span class="sm-core-v">')
  expect(HTML).toContain('<span class="sm-core-lb">${esc(r.title)}</span><span class="sm-core-vl">')
})

test("sm-core-vl (used by every sm-core value column, including validations) can shrink/wrap in its flex row", () => {
  const i = HTML.indexOf(".sm-core-vl {")
  expect(i).toBeGreaterThan(-1)
  const rule = HTML.slice(i, HTML.indexOf("}", i) + 1)
  expect(rule).toContain("flex: 1")
  expect(rule).toContain("min-width: 0")
})

// Fixing the overflow above exposed two more squeezes in the same block, both now fixed:
// the rule titles ("Duplicate Issue Prevention"...) are far longer than the 74px label column
// sized for short Core labels (goals/mood/voice), and the header line's inline override tried
// to widen itself via `min-width:auto` — a no-op against the class's fixed `width:74px`.

test("the Validations header line overrides width (not the ineffective min-width) so it spans the row, not the 74px label column", () => {
  expect(HTML).not.toContain('class="sm-core-lb" style="min-width:auto"')
  expect(HTML).toContain('class="sm-core-lb" style="width:auto;flex:1"><b>SIM Validations</b>')
})

test("validation rule titles get a wider label column than the Core section's short labels", () => {
  const i = HTML.indexOf(".sm-validations .sm-core-lb {")
  expect(i).toBeGreaterThan(-1)
  const rule = HTML.slice(i, HTML.indexOf("}", i) + 1)
  expect(rule).toContain("width: 104px")
})

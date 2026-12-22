// KD-3315: on Run test case / Create AutoSim, a long form error (e.g. 'parameter "code_no": couldn't understand ...') was
// squeezed to its 18px min-height by the scrolling form column (a flex column), so its text ran under the Cancel /
// Run test case buttons. The error box must never shrink.
import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"

const src = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

test("the form column is a scrolling flex column (the reason the error could be squeezed)", () => {
  expect(src).toMatch(/#aspModWiz \.mw-left\{[^}]*display:flex;flex-direction:column[^}]*overflow-y:auto/)
})

test("the form error never shrinks, so it does not run under the buttons", () => {
  expect(src).toMatch(/#aspModWiz \.mw-err\{[^}]*flex-shrink:0/)
})

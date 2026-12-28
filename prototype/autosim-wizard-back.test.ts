// KD-3202: "Create a module" Steps 2 and 3 of 3 had no Back - the only way back to an earlier step was Cancel.
import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"

const src = readFileSync(join(import.meta.dir, "public", "vendor", "autosim-projects.js"), "utf8")
const step2 = (src.match(/Create a module &middot; Step 2 of 3[\s\S]*?<\/form>'/) || [""])[0]

test("Step 2 footer has Cancel, Back and Continue", () => {
  expect(step2).toContain('id="mwCancel">Cancel</button>')
  expect(step2).toContain('id="mwBack">\' + WIZ_BACK + \'Back</button>')
  expect(step2).toContain('id="mwNext">Continue')
  // order: Back, Cancel (left) | Continue (right)
  expect(step2.indexOf('id="mwBack"')).toBeLessThan(step2.indexOf('id="mwCancel"'))
  expect(step2.indexOf('id="mwCancel"')).toBeLessThan(step2.indexOf('id="mwNext"'))
})

test("Step 1's button says Continue (not Next), like step 2", () => {
  const step1 = (src.match(/Create a module &middot; Step 1 of 3[\s\S]*?<\/form>'/) || [""])[0]
  expect(step1).toContain('id="mwNext">Continue\' + WIZ_ARROW')
  expect(step1).not.toContain('>Next')
})

test("Back: step 3 -> step 2 keeping the form, step 2 -> step 1 keeping the plain-English path", () => {
  expect(src).toContain("if (wiz.step === 3) { wizReadTc(); wiz.step = 2 }")
  expect(src).toContain("else { if ($('mwEnglish')) wiz.english = $('mwEnglish').value; wiz.step = 1 }")
})

test("Step 3 footer has Back only in the New module wizard, before the module is saved", () => {
  expect(src).toContain("function wizCanGoBack() { return !wiz.standalone && !wiz.autosim && !wiz.created }")
  // Back first, then Cancel; the same button (btn btn-ghost, arrow) as on step 2
  expect(src).toContain(`(wizCanGoBack() ? '<span class="mw-fr"><button type="button" class="btn btn-ghost" id="mwBack">' + WIZ_BACK + 'Back</button>' : '') + '<button type="button" class="' + (wizCanGoBack() ? 'btn btn-ghost' : 'mw-saveclose') + '" id="mwCancel">Cancel</button>'`)
  // the footer never breaks a label over two lines; on a narrow panel Save & Close + Run move to their own row
  expect(src).toContain("#aspModWiz .mw-lfoot-back{flex-wrap:wrap;row-gap:10px;column-gap:8px}")
  expect(src).toContain("#aspModWiz .mw-lfoot-back button{white-space:nowrap}")
})

test("Back and Cancel are the same button on steps 1, 2 and 3", () => {
  const step1 = (src.match(/Create a module &middot; Step 1 of 3[\s\S]*?<\/form>'/) || [""])[0]
  expect(step1).toContain('<button type="button" class="btn btn-ghost" id="mwCancel">Cancel</button>')
  expect(step2).toContain('<button type="button" class="btn btn-ghost" id="mwBack">')
  expect(step2).toContain('<button type="button" class="btn btn-ghost" id="mwCancel">Cancel</button>')
  // one rule sizes all of them, so they match exactly
  expect(src).toContain("'#aspModWiz .mw-foot #mwCancel,#aspModWiz #mwBack,#aspModWiz .mw-lfoot-back #mwCancel{padding:10px 14px;border-radius:12px;font-weight:700;white-space:nowrap}'")
})

test("Step 1 fills the module name and description back in", () => {
  expect(src).toContain('id="mwName" maxlength="80" placeholder="e.g. Login Module" autocomplete="off" value="\' + esc(wiz.name) + \'"')
  expect(src).toContain("Add a brief description of this module...\">' + esc(wiz.description) + '<")
})

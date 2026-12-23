// Test Cases list had no categorization: the Group column defaults to "Ungrouped" and there was no
// Functional/Smoke/Regression/API Testing labeling, in the list, its filters, or either create/edit form.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

const helper = (name: string) => {
  const s = js.indexOf(`function ${name}(`); let i = js.indexOf("{", s), depth = 0
  for (; i < js.length; i++) { if (js[i] === "{") depth++; else if (js[i] === "}" && --depth === 0) break }
  return js.slice(s, i + 1)
}

// ── Filter bar: a Category filter next to All groups / Any status ────────────────────────────────
test("filter bar: a Category filter is offered, with the fixed QA taxonomy as options", () => {
  // The native <select> became the app's own listbox (in the toolbar's overflow menu); the options
  // are built from CATEGORY exactly as before.
  const src = helper("tcCategoryOpts")
  expect(src).toContain("{ value: 'all', label: 'All categories' }")
  expect(src).toContain("Object.keys(CATEGORY)")
  expect(js).toContain("mbDropdownHtml('tccat', 'Filter by category', tcCategoryOpts(), tcState.category")
})

test("filter bar: the category filter is initialized from, and wired to, tcState like group/status", () => {
  expect(js).toContain("tcCategoryOpts(), tcState.category")   // opens on whatever is in state
  expect(js).toContain("bindDropdown('tccat', function (v) { tcState.category = v; tcState.page = 1;")
  expect(js).toContain("var tcState = { q: '', group: 'all', status: 'all', category: 'all', date: 'all', customDate: '', page: 1, view: 'grouped', collapsed: {}, navOpen: false }")
})

test("CATEGORY carries the ticket's exact labels: Functional, Smoke, Regression, API Testing", () => {
  expect(js).toContain("var CATEGORY = { functional: 'Functional', smoke: 'Smoke', regression: 'Regression', api: 'API Testing' }")
})

// ── Table: a Category column + pill, and the filter actually applied ─────────────────────────────
test("test case table: every row shows a category pill, now inline beside the name", () => {
  const rows = helper("tcFiltered") + helper("tcTableHtml")
  // The Figma list has no Category COLUMN: the pill moved into the name cell. Every row still
  // shows its category, which is the guarantee this test exists for — only its place changed.
  expect(rows).not.toContain("<th>Category</th>")
  expect(rows).toContain("esc(categoryLabel(t.category))")
  // It is now its own chip in the meta line under the name, tinted per category.
  expect(rows).toContain('class="tc-cat tc-cat-')
  expect(rows).toContain("tcCatKey(t.category)")
  expect(rows.indexOf("tc-name-row")).toBeLessThan(rows.indexOf("tc-cat"))
})

test("the category filter is actually applied to the row list, defaulting an uncategorized row to functional", () => {
  const rows = helper("tcFiltered") + helper("tcTableHtml")
  expect(rows).toContain("if (tcState.category !== 'all' && (t.category || 'functional') !== tcState.category) return false")
})

// ── categoryLabel(): safe for unknown/missing values ──────────────────────────────────────────────
const categoryLabel = new Function(
  "var CATEGORY = { functional: 'Functional', smoke: 'Smoke', regression: 'Regression', api: 'API Testing' }\n" +
  helper("categoryLabel") + "\nreturn categoryLabel",
)() as (c: any) => string

test("categoryLabel: known keys map to their label; anything else (including missing) falls back to Functional", () => {
  expect(categoryLabel("smoke")).toBe("Smoke")
  expect(categoryLabel("api")).toBe("API Testing")
  expect(categoryLabel("regression")).toBe("Regression")
  expect(categoryLabel("functional")).toBe("Functional")
  expect(categoryLabel(undefined)).toBe("Functional")
  expect(categoryLabel("bogus")).toBe("Functional")
})

// ── Edit form (pencil icon → testCaseForm): a Category select alongside Group/Status ──────────────
test("edit form: a Category select is offered, defaulting an existing test case's own category", () => {
  const form = helper("testCaseForm")
  expect(form).toContain("{ key: 'category', label: 'Category', type: 'select', value: tc ? (tc.category || 'functional') : 'functional', options: Object.keys(CATEGORY).map(function (k) { return { value: k, label: CATEGORY[k] } }) }")
})

// ── "New test case" wizard (standalone Test Cases tab, not the New-module or New-AutoSim wizards) ──
test("wizard: a fresh test case defaults to Functional", () => {
  expect(js).toContain("wiz = { step: 3, standalone: true, tc: { name: '', url: '', steps: '', exec: 'none', group: (tcState.group !== 'all' && tcState.group !== 'none' ? tcState.group : ''), status: 'active', category: 'functional' } }")
})

test("wizard step 3: the Category select renders only for the standalone Test Cases wizard, not New AutoSim or New module", () => {
  const step3 = helper("wizStep3")
  expect(step3).toContain("(wiz.standalone && !wiz.autosim ? sel('mwTcCategory', 'Category', Object.keys(CATEGORY).map(function (k) { return [k, CATEGORY[k]] }), tc.category || 'functional') : '')")
})

test("wizard: the typed category is read back into wiz.tc, and sent on create", () => {
  const readTc = helper("wizReadTc")
  expect(readTc).toContain("category: $('mwTcCategory') ? $('mwTcCategory').value : (wiz.tc && wiz.tc.category)")
  expect(js).toContain("test_account_id: tc.exec === 'creds' && tc.cred ? tc.cred : null, status: tc.status, category: tc.category || 'functional' })")
})

test("wizard: an in-progress edit (wizSaveEdits) also patches the category, standalone only", () => {
  expect(js).toContain("if (!wiz.autosim) { patch.status = tc.status; if (wiz.standalone) { patch.group_id = tc.group || null; patch.category = tc.category || 'functional' } }")
})

test("wizard step 4 (locked, running): shows the chosen category in the read-only summary, standalone only", () => {
  const step4 = helper("wizStep4")
  expect(step4).toContain("(wiz.standalone && !wiz.autosim ? ro('Category', categoryLabel(tc.category)) : '')")
})

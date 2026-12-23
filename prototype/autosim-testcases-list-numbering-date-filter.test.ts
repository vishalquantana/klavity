// Test Cases list (AutoSims → Projects & Test Cases → Test Cases tab) was missing a row-numbering
// column and had no way to filter by creation date — only "All groups" and "Any status".
// KD follow-up: the "Any time/Today/Last 7/30 days" preset dropdown was removed per request — the
// exact-date picker below (search icon + native date input) is the only date filter now.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

const helper = (name: string) => {
  const s = js.indexOf(`function ${name}(`); let i = js.indexOf("{", s), depth = 0
  for (; i < js.length; i++) { if (js[i] === "{") depth++; else if (js[i] === "}" && --depth === 0) break }
  return js.slice(s, i + 1)
}

test("filter bar: the Any time/Today/Last 7/30 days preset dropdown is gone", () => {
  expect(js).not.toContain('id="aspTdate"')
  expect(js).not.toContain("Any time")
  expect(js).not.toContain("tcDateCutoff")
  expect(js).not.toContain("TC_DATE_DAYS")
  expect(js).toContain("var tcState = { q: '', group: 'all', status: 'all', category: 'all', customDate: '', page: 1 }")
})

// ── Calendar date picker: a search-styled, typeable+pickable exact-date field ─────────────────────
test("filter bar: a date-search field (search icon + native date input, typeable and pickable) sits in the toolbar", () => {
  const i = js.indexOf('id="aspTgroup"')
  const j = js.indexOf("Upload &amp; Extract", i)
  const toolbar = js.slice(i, j)
  expect(toolbar).toContain('<div class="asp-datesearch">')
  expect(toolbar).toContain('id="aspTdateSearchBtn" aria-label="Search by date"')
  expect(toolbar).toContain("ui('search', 14)")
  expect(toolbar).toContain('<input type="date" id="aspTdatePick" aria-label="Pick or type a date"')
  expect(toolbar).toContain("esc(todayStr())")
})

test("the picker can't be set to a future date (max = today)", () => {
  expect(js).toContain("function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }")
})

test("the search icon button applies the exact same filter as changing the date field (an explicit 'search' action, not just a decoration)", () => {
  expect(js).toContain("$('aspTdatePick').onchange = applyCustomDate")
  expect(js).toContain("$('aspTdateSearchBtn').onclick = applyCustomDate")
})

test("search icon is defined and the date-search field has polished, theme-aware CSS (not the bare default browser look)", () => {
  expect(js).toContain("search: '<circle cx=\"11\" cy=\"11\" r=\"8\"/><line x1=\"21\" y1=\"21\" x2=\"16.65\" y2=\"16.65\"/>',")
  expect(js).toContain("'#aspRoot .asp-datesearch{display:flex;align-items:center;background:var(--ink-2);border:1px solid var(--line);border-radius:8px;padding-right:6px;transition:border-color .15s,box-shadow .15s}'")
  expect(js).toContain("'#aspRoot .asp-datesearch:focus-within{border-color:var(--indigo);box-shadow:0 0 0 3px rgba(99,102,241,.16)}'")
  expect(js).toContain("color-scheme:dark light")
})

// ── Table: a numbering column ──────────────────────────────────────────────────────────────────────
test("test case table: a '#' numbering column heads the table and every row gets a sequential number", () => {
  const rows = helper("drawTcRows")
  expect(rows).toContain('<th class="asp-tc-num">#</th>')
  expect(rows).toContain('<td class="muted asp-tc-num">')
  // numbers must account for the current page, not restart at 1 on page 2+
  expect(rows).toContain("var pageStart = (tcState.page - 1) * 20")
  expect(rows).toContain("rows.slice(pageStart, tcState.page * 20).map(function (t, i)")
  expect(rows).toContain("(pageStart + i + 1)")
})

test("numbering column has its own narrow, right-aligned style", () => {
  expect(js).toContain("'#aspRoot .asp-tc-num{width:1%;white-space:nowrap;text-align:right}'")
})

// ── Table: a "Created" column alongside "Updated" (createdAt and updatedAt are different timestamps) ──
test("test case table: a 'Created' column shows createdAt next to the existing 'Updated' (updatedAt) column", () => {
  expect(js).toContain('<th>Created</th><th>Updated</th>')
  const rows = helper("drawTcRows")
  expect(rows).toContain("esc(fmtDate(t.createdAt))")
  expect(rows).toContain("esc(fmtDate(t.updatedAt))")
  expect(rows.indexOf("esc(fmtDate(t.createdAt))")).toBeLessThan(rows.indexOf("esc(fmtDate(t.updatedAt))"))
})

// ── Date filter actually applied to the row list ──────────────────────────────────────────────────
test("the custom-date range is used to filter test cases by createdAt", () => {
  const rows = helper("drawTcRows")
  expect(rows).toContain("var customRange = tcCustomDateRange(tcState.customDate)")
  expect(rows).toContain("return !customRange || (t.createdAt >= customRange[0] && t.createdAt < customRange[1])")
})

// ── tcCustomDateRange (pure helper) ───────────────────────────────────────────────────────────────
const customFnStart = js.indexOf("function tcCustomDateRange(")
let ci = js.indexOf("{", customFnStart), cdepth = 0
for (; ci < js.length; ci++) { if (js[ci] === "{") cdepth++; else if (js[ci] === "}" && --cdepth === 0) break }
const tcCustomDateRange = new Function(js.slice(customFnStart, ci + 1) + "; return tcCustomDateRange")() as (s: string) => [number, number] | null

test("an empty or invalid custom date disables the exact-date filter", () => {
  expect(tcCustomDateRange("")).toBeNull()
  expect(tcCustomDateRange("not-a-date")).toBeNull()
})

test("a picked date covers exactly that local calendar day, start inclusive and end exclusive", () => {
  const [start, end] = tcCustomDateRange("2026-03-05")!
  const expectedStart = new Date(2026, 2, 5).getTime()   // March 5, local midnight
  expect(start).toBe(expectedStart)
  expect(end).toBe(expectedStart + 86400000)
  expect(end - start).toBe(86400000)
})

// Test Cases list (AutoSims → Projects & Test Cases → Test Cases tab) was missing a row-numbering
// column and had no way to filter by creation date — only "All groups" and "Any status".
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

const helper = (name: string) => {
  const s = js.indexOf(`function ${name}(`); let i = js.indexOf("{", s), depth = 0
  for (; i < js.length; i++) { if (js[i] === "{") depth++; else if (js[i] === "}" && --depth === 0) break }
  return js.slice(s, i + 1)
}

// ── Filter bar: new "Created" date filter alongside the existing group/status dropdowns ──────────
test("filter bar: a date filter sits next to Any status, with Any time/Today/Last 7/30 days options", () => {
  const i = js.indexOf("id=\"aspTgroup\"")
  const j = js.indexOf("Upload &amp; Extract", i)
  const toolbar = js.slice(i, j)
  expect(toolbar).toContain('id="aspTdate" aria-label="Created"')
  expect(toolbar).toContain('<option value="all">Any time</option>')
  expect(toolbar).toContain('<option value="today">Today</option>')
  expect(toolbar).toContain('<option value="7d">Last 7 days</option>')
  expect(toolbar).toContain('<option value="30d">Last 30 days</option>')
})

test("filter bar: the date select is initialized and wired to tcState, like group/status", () => {
  expect(js).toContain("$('aspTdate').value = tcState.date")
  expect(js).toContain("$('aspTdate').onchange = function () { tcState.date = this.value; tcState.page = 1; drawTcRows() }")
  expect(js).toContain("var tcState = { q: '', group: 'all', status: 'all', date: 'all', page: 1 }")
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

// ── Date-cutoff math (pure helper) ──────────────────────────────────────────────────────────────
const s = js.indexOf("var TC_DATE_DAYS = ")
const fnStart = js.indexOf("function tcDateCutoff(", s)
let i = js.indexOf("{", fnStart), depth = 0
for (; i < js.length; i++) { if (js[i] === "{") depth++; else if (js[i] === "}" && --depth === 0) break }
const tcDateCutoff = new Function(js.slice(s, i + 1) + "; return tcDateCutoff")() as (key: string) => number | null

function localMidnight(): number {
  const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime()
}

test("'all' has no cutoff: nothing gets filtered out by date", () => {
  expect(tcDateCutoff("all")).toBeNull()
  expect(tcDateCutoff("bogus")).toBeNull()
})

test("'today' cuts off at local midnight (not a rolling 24h window)", () => {
  expect(tcDateCutoff("today")).toBe(localMidnight())
})

test("'7d' includes today as one of the 7 days (today's midnight minus 6 days, not 7)", () => {
  expect(tcDateCutoff("7d")).toBe(localMidnight() - 6 * 86400000)
})

test("'30d' includes today as one of the 30 days (today's midnight minus 29 days, not 30)", () => {
  expect(tcDateCutoff("30d")).toBe(localMidnight() - 29 * 86400000)
})

test("cutoffs get strictly older as the window widens, and 'today' is never in the future", () => {
  const today = tcDateCutoff("today")!, d7 = tcDateCutoff("7d")!, d30 = tcDateCutoff("30d")!
  expect(today).toBeLessThanOrEqual(Date.now())
  expect(d7).toBeLessThan(today)
  expect(d30).toBeLessThan(d7)
})

// ── Date filter actually applied to the row list ──────────────────────────────────────────────────
test("the date cutoff is used to filter test cases by createdAt", () => {
  const rows = helper("drawTcRows")
  expect(rows).toContain("var dateCutoff = tcDateCutoff(tcState.date)")
  expect(rows).toContain("return dateCutoff == null || t.createdAt >= dateCutoff")
})

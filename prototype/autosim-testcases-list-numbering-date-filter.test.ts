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

// ── The "Created" date filter: range pills inside the one date control ─────────────────────────
test("filter bar: the date filter still offers Any time/Today/Last 7/30 days", () => {
  // It was a dropdown nested inside the toolbar's \u22ee. The \u22ee now opens the actions bar, so the
  // ranges live in the calendar popup \u2014 same tcState.date, one control for "when".
  expect(js).not.toContain("mbDropdownHtml('tcwhen'")
  expect(js).toContain("data-cal-range=")
  const W = js.slice(js.indexOf("var TC_WHEN_OPTS = ["), js.indexOf("]", js.indexOf("var TC_WHEN_OPTS = [")))
  for (const bit of ["'all', label: 'Any time'", "'today', label: 'Today'", "'7d', label: 'Last 7 days'", "'30d', label: 'Last 30 days'"]) {
    expect(W).toContain(bit)
  }
})

test("filter bar: the date filter is initialized from, and wired to, tcState like group/status", () => {
  expect(js).toContain("tcState.date === o.value")            // the active range opens filled
  expect(js).toContain("var tcState = { q: '', group: 'all', status: 'all', category: 'all', date: 'all', customDate: '', page: 1, view: 'grouped', collapsed: {}, navOpen: false }")
})

// ── Calendar date picker: a search-styled, typeable+pickable exact-date field ─────────────────────
test("filter bar: an exact-date field on the bar, opening a month grid of our own", () => {
  // <input type="date"> opens the operating system's picker, which no stylesheet can reach. The
  // field is now a button plus our own calendar; it still filters on an exact created date.
  const bar = js.slice(js.indexOf("function drawTestCases("), js.indexOf('<div id="aspTcList">'))
  expect(bar).toContain("tcDateFieldHtml()")
  expect(bar).not.toContain('type="date"')
  expect(js).toContain("function tcCalHtml(")
  expect(js).toContain("data-cal-pick=")
  expect(js).toContain("data-cal-range=")   // and the relative ranges, in the same popup
})

test("the picker can't be set to a future date (max = today)", () => {
  expect(js).toContain("function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }")
})

test("the preset range and the exact date are mutually exclusive: picking one clears the other", () => {
  const rng = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-range]')"), js.indexOf("pop.querySelectorAll('[data-cal-pick]')"))
  expect(rng).toContain("tcState.customDate = ''")                                        // a range clears the exact date
  expect(rng).toContain("tcState.date === v ? 'all' : v")                                 // and clears itself when tapped again
  const pick = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-pick]')"), js.indexOf("pop.querySelector('[data-cal-clear]')"))
  expect(pick).toContain("tcState.customDate = b.getAttribute('data-cal-pick')")
  expect(pick).toContain("tcState.date = 'all'")                                           // and a day clears the preset
})

test("the calendar offers Clear and Today, so the filter can be undone without guessing", () => {
  // The old search-icon button was the one explicit way to apply a typed date; with a month grid
  // the day itself is the action, and these two cover the other intents.
  expect(js).toContain("data-cal-clear")
  expect(js).toContain("data-cal-today")
  const clear = js.slice(js.indexOf("[data-cal-clear]')"), js.indexOf("[data-cal-today]')"))
  expect(clear).toContain("tcState.customDate = ''")
})

test("search icon is defined and the date-search field has polished, theme-aware CSS (not the bare default browser look)", () => {
  expect(js).toContain("search: '<circle cx=\"11\" cy=\"11\" r=\"8\"/><line x1=\"21\" y1=\"21\" x2=\"16.65\" y2=\"16.65\"/>',")
  expect(js).toContain("'#aspRoot .asp-datesearch{display:flex;align-items:center;background:var(--ink-2);border:1px solid var(--line);border-radius:8px;padding-right:6px;transition:border-color .15s,box-shadow .15s}'")
  expect(js).toContain("'#aspRoot .asp-datesearch:focus-within{border-color:var(--indigo);box-shadow:0 0 0 3px rgba(99,102,241,.16)}'")
  expect(js).toContain("color-scheme:dark light")
})

// ── Table: a numbering column ──────────────────────────────────────────────────────────────────────
test("every row carries a STABLE id, which supersedes the old positional '#' column", () => {
  // Was: a "#" column counting 1..n down the page, so a row's number changed when you filtered,
  // sorted or paged. The Figma list replaced it with the test case's stored per-module number,
  // which does not move. The guarantee is strictly stronger, so it is pinned here in its place.
  const rows = helper("tcFiltered") + helper("tcTableHtml") + helper("tcCode")
  expect(rows).toContain("'#TC-' +")
  expect(rows).toContain("Number(t && t.seq)")
  expect(rows).toContain('<span class="tc-code">')
  // and the positional number really is gone, not merely hidden
  expect(js).not.toContain('<th class="asp-tc-num">#</th>')
  expect(js).not.toContain("(pageStart + i + 1)")
  expect(js).not.toContain(".asp-tc-num{")
})

test("the test case id is zero-padded to three digits and absent until the row is numbered", () => {
  const src = js.slice(js.indexOf("function tcCode("), js.indexOf("function tcHostOf("))
  const tcCode = new Function(src + "; return tcCode")() as (t: any) => string
  expect(tcCode({ seq: 1 })).toBe("#TC-001")
  expect(tcCode({ seq: 42 })).toBe("#TC-042")
  expect(tcCode({ seq: 7351 })).toBe("#TC-7351")   // past 999 it just grows
  expect(tcCode({ seq: 0 })).toBe("")              // not numbered yet: show nothing, not "#TC-000"
  expect(tcCode({})).toBe("")
  expect(tcCode(null)).toBe("")
})

// ── "Created" and "Updated" after the Figma column change ──────────────────────────────────────
test("created and updated survive the loss of their columns, on the row's id line", () => {
  // The Figma list has no Created/Updated columns — its last column is the last RUN. Dropping
  // the two timestamps outright would strand the date filter, which filters on created date,
  // so both still render: as the title of the id line rather than as columns of their own.
  const rows = helper("tcFiltered") + helper("tcTableHtml")
  expect(rows).toContain("esc(fmtDate(t.createdAt))")
  expect(rows).toContain("esc(fmtDate(t.updatedAt))")
  expect(rows.indexOf("esc(fmtDate(t.createdAt))")).toBeLessThan(rows.indexOf("esc(fmtDate(t.updatedAt))"))
  expect(rows).toContain('title="Created ')
  expect(js).not.toContain("<th>Created</th><th>Updated</th>")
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
test("the date cutoff and the custom-date range are both used to filter test cases by createdAt, custom taking priority", () => {
  const rows = helper("tcFiltered") + helper("tcTableHtml")
  expect(rows).toContain("var dateCutoff = tcDateCutoff(tcState.date)")
  expect(rows).toContain("var customRange = tcCustomDateRange(tcState.customDate)")
  expect(rows).toContain("if (customRange) return t.createdAt >= customRange[0] && t.createdAt < customRange[1]")
  expect(rows).toContain("return dateCutoff == null || t.createdAt >= dateCutoff")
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

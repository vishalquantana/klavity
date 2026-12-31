// Test Cases list (AutoSims → Projects & Test Cases → Test Cases tab) was missing a row-numbering
// column and had no way to filter by creation date — only "All groups" and "Any status".
// KD follow-up: the "Any time/Today/Last 7/30 days" preset dropdown was removed per request — the
// exact-date picker below (search icon + native date input) is the only date filter now.
// KD follow-up #2: the exact-day picker became a range — "From" and "To" — per a later Figma
// screenshot asking for both ends, not one exact day.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

const helper = (name: string) => {
  const s = js.indexOf(`function ${name}(`); let i = js.indexOf("{", s), depth = 0
  for (; i < js.length; i++) { if (js[i] === "{") depth++; else if (js[i] === "}" && --depth === 0) break }
  return js.slice(s, i + 1)
}

// ── The "Created" date filter: a From/To range ─────────────────────────────────────────────────
test("filter bar: the Any time/Today/Last 7/30 days presets stay removed", () => {
  // Removed on master (2068bd5a) and that reached tcFiltered through this merge cleanly. This
  // branch still had the range pills, setting a tcState.date nothing read — they went with it.
  // \b excludes the later, legitimate tcState.dateFrom/dateTo (the From/To range below), while
  // still catching the old stray tcState.date the removed presets used to set.
  expect(js).not.toContain("mbDropdownHtml('tcwhen'")
  expect(js).not.toContain("TC_WHEN_OPTS")
  expect(js).not.toContain("data-cal-range")
  expect(js).not.toContain("tcDateCutoff")
  expect(js).not.toMatch(/\btcState\.date\b/)
})

test("filter bar: the date filter is initialized from, and wired to, tcState like group/status", () => {
  expect(js).toContain("c.iso === from ? ' is-from' : ''")      // the chosen start opens marked
  expect(js).toContain("c.iso === to ? ' is-to' : ''")          // and so does the chosen end
  expect(js).toContain("var tcState = { q: '', group: 'all', status: 'all', category: 'all', dateFrom: '', dateTo: '', page: 1, view: 'grouped', collapsed: {}, navOpen: false }")
})

// ── Calendar date picker: a search-styled, typeable+pickable date-range field ────────────────────────
test("filter bar: a date-range field on the bar, opening a month grid of our own", () => {
  // <input type="date"> opens the operating system's picker, which no stylesheet can reach. The
  // field is now a button plus our own calendar; it filters on a created-date range.
  const bar = js.slice(js.indexOf("function drawTestCases("), js.indexOf('<div id="aspTcList">'))
  expect(bar).toContain("tcDateFieldHtml()")
  expect(bar).not.toContain('type="date"')
  expect(js).toContain("function tcCalHtml(")
  expect(js).toContain("data-cal-pick=")
})

test("the picker can't be set to a future date (max = today)", () => {
  expect(js).toContain("function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }")
})

test("the From and To chips pick which end of the range a day click sets", () => {
  // One grid, two ends: a chip click chooses which field a day sets next, instead of two
  // separate calendars taking up twice the toolbar's width for the same job.
  expect(js).toContain("function tcCalChipHtml(field, label, value)")
  expect(js).toContain("data-cal-field=")
  const pick = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-pick]')"), js.indexOf("pop.querySelector('[data-cal-clear]')"))
  expect(pick).toContain("if (tcCalField === 'to') {")
  expect(pick).toContain("tcState.dateTo = iso")
  expect(pick).toContain("tcState.dateFrom = iso")
})

test("picking From first automatically lines up To as the next field, so a range takes two plain clicks", () => {
  const pick = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-pick]')"), js.indexOf("pop.querySelector('[data-cal-clear]')"))
  expect(pick).toContain("if (!tcState.dateTo) tcCalField = 'to'")
})

test("picking a day stops the click from bubbling, or the popover closes itself right back up", () => {
  // paint() repaints the grid on every pick, which replaces the clicked button's own DOM node
  // before the click finishes bubbling. Measured live: without stopPropagation, the document-
  // level click-away listener saw the now-detached original target, its #aspRoot [data-tc-menu]
  // .closest() check failed, and it force-closed the popover after every single day picked —
  // From alone worked, but there was never a chance to go on and pick To.
  const pick = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-pick]')"), js.indexOf("pop.querySelector('[data-cal-clear]')"))
  expect(pick).toMatch(/b\.onclick = function \(e\) \{[\s\S]*?e\.stopPropagation\(\)/)
})

test("picking a day never leaves From after To: the other end swaps or clamps to match", () => {
  // Without this, picking a "To" before an existing "From" (or vice versa) would silently filter
  // on an inverted, always-empty range instead of doing what a date-range picker is expected to do.
  const pick = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-pick]')"), js.indexOf("pop.querySelector('[data-cal-clear]')"))
  expect(pick).toContain("if (tcState.dateFrom && tcState.dateFrom > iso) tcState.dateFrom = iso")
  expect(pick).toContain("if (tcState.dateTo && tcState.dateTo < iso) tcState.dateTo = iso")
})

test("each end can be cleared on its own, without resetting the other", () => {
  expect(js).toContain("data-cal-field-clear=")
  const clear = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-field-clear]')"), js.indexOf("pop.querySelectorAll('[data-cal-pick]')"))
  expect(clear).toContain("if (b.getAttribute('data-cal-field-clear') === 'from') tcState.dateFrom = ''; else tcState.dateTo = ''")
})

test("the calendar offers Clear and Today, so the whole filter can be undone or jumped to now without guessing", () => {
  expect(js).toContain("data-cal-clear")
  expect(js).toContain("data-cal-today")
  const clear = js.slice(js.indexOf("pop.querySelector('[data-cal-clear]')"), js.indexOf("pop.querySelector('[data-cal-today]')"))
  expect(clear).toContain("tcState.dateFrom = ''; tcState.dateTo = ''")
  const today = js.slice(js.indexOf("pop.querySelector('[data-cal-today]')"), js.indexOf("paint()\n    root.querySelector"))
  // Today is a complete, one-day decision — it sets both ends, not just one.
  expect(today).toContain("tcState.dateFrom = iso; tcState.dateTo = iso")
})

// ── A range outgrows the field's shared toolbar width ──────────────────────────────────────────
test("a long From–To range ellipsizes in its field instead of spilling onto the button next to it", () => {
  // Measured live: the field's box was always correctly capped at the same width as its toolbar
  // neighbors — it was the unclipped TEXT that painted straight past the button's edge and over
  // "Collapse all" next to it, which read as a misaligned/overflowing toolbar even though no
  // element had actually grown.
  expect(js).toContain("'#aspRoot .tc-date-l{min-width:0;overflow:hidden;text-overflow:ellipsis}'")
  const btnRule = js.slice(js.indexOf("'#aspRoot .tc-date-btn{"), js.indexOf("'#aspRoot .tc-date-l{"))
  expect(btnRule).toContain("overflow:hidden")
})

test("the full range still reads on hover once it's truncated, via the button's title", () => {
  const field = js.slice(js.indexOf("function tcDateFieldHtml("), js.indexOf("function tcCalChipHtml("))
  expect(field).toContain("title=\"' + esc(label) + '\"")
  const refresh = js.slice(js.indexOf("function tcDateRefresh("), js.indexOf("function bindTcDateField("))
  expect(refresh).toContain("root.querySelector('.tc-date-btn').setAttribute('title', label)")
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


// ── Date filter actually applied to the row list ───────────────────────────────────────────────────
test("the custom-date range is used to filter test cases by createdAt", () => {
  const rows = helper("tcFiltered") + helper("tcTableHtml")
  expect(rows).toContain("var customRange = tcCustomDateRange(tcState.dateFrom, tcState.dateTo)")
  expect(rows).toContain("return !customRange || (t.createdAt >= customRange[0] && t.createdAt < customRange[1])")
})

// ── tcCustomDateRange (pure helper) ───────────────────────────────────────────────────────
const customFnStart = js.indexOf("function tcCustomDateRange(")
let ci = js.indexOf("{", customFnStart), cdepth = 0
for (; ci < js.length; ci++) { if (js[ci] === "{") cdepth++; else if (js[ci] === "}" && --cdepth === 0) break }
const tcCustomDateRange = new Function(js.slice(customFnStart, ci + 1) + "; return tcCustomDateRange")() as (from: string, to: string) => [number, number] | null

test("no From and no To disables the range filter entirely", () => {
  expect(tcCustomDateRange("", "")).toBeNull()
  expect(tcCustomDateRange("not-a-date", "")).toBeNull()
  expect(tcCustomDateRange("", "not-a-date")).toBeNull()
})

test("From alone filters from that local calendar day onward, with no upper bound", () => {
  const [start, end] = tcCustomDateRange("2026-03-05", "")!
  const expectedStart = new Date(2026, 2, 5).getTime()   // March 5, local midnight
  expect(start).toBe(expectedStart)
  expect(end).toBe(Infinity)
})

test("To alone filters up to and including that local calendar day, with no lower bound", () => {
  const [start, end] = tcCustomDateRange("", "2026-03-05")!
  const expectedEnd = new Date(2026, 2, 6).getTime()   // the START of the NEXT day: end-exclusive
  expect(start).toBe(-Infinity)
  expect(end).toBe(expectedEnd)
})

test("From and To together cover every local calendar day the range spans, start inclusive and end exclusive", () => {
  const [start, end] = tcCustomDateRange("2026-03-05", "2026-03-07")!
  const expectedStart = new Date(2026, 2, 5).getTime()
  const expectedEnd = new Date(2026, 2, 8).getTime()   // one day PAST the 7th: the 7th itself still counts
  expect(start).toBe(expectedStart)
  expect(end).toBe(expectedEnd)
  expect(end - start).toBe(3 * 86400000)
})

test("a single day (From === To) still covers exactly that one day", () => {
  const [start, end] = tcCustomDateRange("2026-03-05", "2026-03-05")!
  const expectedStart = new Date(2026, 2, 5).getTime()
  expect(end - start).toBe(86400000)
})

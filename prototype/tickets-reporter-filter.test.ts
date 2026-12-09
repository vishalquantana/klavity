// [feature] "Reported by" filter on the Tickets dashboard — a new filter alongside status/priority/label/
// assignee/source, so a user can quickly narrow the board/list to tickets filed by a specific reporter (or
// the "Anonymous" bucket for tickets with no reporter email). Mirrors the existing Assignee filter's shape
// end-to-end: HTML select, TKT_MS_CONFIGS entry (drives the generic multi-select UI automatically), the
// client-side board predicate (tktMatchesSelectFilters), the server-driven list's query params
// (ticketQueryParams), URL persistence (syncTicketFiltersToUrl/loadTicketFiltersFromUrl), and the
// active-filter/Clear-filters bookkeeping (hasActiveTktFilters, tktQuickToFilters, deriveQuickFromFilters).
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const html = readFileSync(join(import.meta.dir, "public/dashboard.html"), "utf8").replace(/\r\n/g, "\n")

function extractFn(src: string, sig: string): string {
  const i = src.indexOf(sig); if (i < 0) throw new Error("not found: " + sig)
  let j = src.indexOf("{", i), d = 0
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}") { d--; if (d === 0) return src.slice(i, j + 1) } }
  throw new Error("unbalanced")
}

test("the filter bar HTML has a Reported by select with an Anonymous bucket", () => {
  const i = html.indexOf('<select id="fbReporter"')
  expect(i).toBeGreaterThan(-1)
  const block = html.slice(i, html.indexOf("</select>", i))
  expect(block).toContain('<option value="">All reporters</option>')
  expect(block).toContain('<option value="__unreported__">Anonymous</option>')
})

test("TKT_MS_CONFIGS drives the generic multi-select UI for the reporter filter", () => {
  const i = html.indexOf("const TKT_MS_CONFIGS = [")
  expect(i).toBeGreaterThan(-1)
  const cfg = html.slice(i, html.indexOf("]", i))
  expect(cfg).toContain('{ id: "fbReporter", key: "reporter", defaultLabel: "All reporters", title: "Reported by" }')
})

test("tktMatchesSelectFilters: board-side filtering matches reporterEmail, with an Anonymous bucket", () => {
  const fn = new Function("_tktFilters", `${extractFn(html, "function tktMatchesSelectFilters(")}; return tktMatchesSelectFilters`)({ reporter: ["alice@example.com"] })
  expect(fn({ reporterEmail: "alice@example.com" })).toBe(true)
  expect(fn({ reporterEmail: "bob@example.com" })).toBe(false)
  expect(fn({})).toBe(false)

  const anonFn = new Function("_tktFilters", `${extractFn(html, "function tktMatchesSelectFilters(")}; return tktMatchesSelectFilters`)({ reporter: ["__unreported__"] })
  expect(anonFn({})).toBe(true)
  expect(anonFn({ reporterEmail: "" })).toBe(true)
  expect(anonFn({ reporterEmail: "alice@example.com" })).toBe(false)

  // No reporter filter set → everything passes (same shape as every other filter in this function).
  const noneFn = new Function("_tktFilters", `${extractFn(html, "function tktMatchesSelectFilters(")}; return tktMatchesSelectFilters`)({})
  expect(noneFn({ reporterEmail: "anyone@example.com" })).toBe(true)
})

test("ticketQueryParams: the List view's server query sends the reporter filter", () => {
  const fn = extractFn(html, "function ticketQueryParams(")
  expect(fn).toContain('sp.set("reporter"')
  expect(fn).toContain('_tktFilters.reporter')
})

test("the filter round-trips through the URL (sync + load)", () => {
  const sync = extractFn(html, "function syncTicketFiltersToUrl(")
  expect(sync).toContain("reporter: Array.isArray(_tktFilters.reporter)")
  const load = extractFn(html, "function loadTicketFiltersFromUrl(")
  expect(load).toContain('"reporter"')
})

test("hasActiveTktFilters: reporter counts as an active filter (drives the Clear filters button)", () => {
  const fn = extractFn(html, "function hasActiveTktFilters(")
  const run = (filters: any, kbFilter: any = null) => new Function("_tktFilters", "_kbFilter", `${fn}; return hasActiveTktFilters()`)(filters, kbFilter)
  const none = { status: [], priority: [], label: [], assignee: [], reporter: [], source: [], search: "" }
  expect(run(none)).toBe(false)
  expect(run({ ...none, reporter: ["alice@example.com"] })).toBe(true)
  expect(run({ ...none, reporter: ["__unreported__"] })).toBe(true)
})

test("a quick-filter chip (e.g. 'High priority') resets the reporter filter, same as every other filter", () => {
  const fn = extractFn(html, "function tktQuickToFilters(")
  expect(fn).toContain("_tktFilters.reporter = []")
})

test("Clear filters resets the reporter filter back to empty", () => {
  const i = html.indexOf('fbClear.addEventListener("click"')
  expect(i).toBeGreaterThan(-1)
  const block = html.slice(i, html.indexOf("})", i))
  expect(block).toContain("reporter: []")
})

test("options are populated from actual ticket reporterEmail values, deduped/lowercased/sorted", () => {
  const fn = new Function("state", `${extractFn(html, "function projectReporterEmails(")}; return projectReporterEmails()`)
  const emails = fn({ tickets: [{ reporterEmail: "Bob@Example.com" }, { reporterEmail: "alice@example.com" }, { reporterEmail: "alice@example.com" }, {}] })
  expect(emails).toEqual(["alice@example.com", "bob@example.com"])
})

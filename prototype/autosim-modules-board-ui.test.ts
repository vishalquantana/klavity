// Modules board UI: the Cards and Table views of the AutoSims → Modules page.
// The renderers are pulled out of the shipped bundle and run here, so these tests measure the
// code the browser gets — not a copy of it.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

/** Source of one top-level declaration in the bundle, matched from its first `open` bracket. */
function decl(head: string, open = "{", close = "}"): string {
  const s = js.indexOf("\n  " + head)
  if (s < 0) throw new Error("not found in bundle: " + head)
  let i = js.indexOf(open, s), depth = 0
  for (; i < js.length; i++) { if (js[i] === open) depth++; else if (js[i] === close && --depth === 0) break }
  return js.slice(s, i + 1)
}
/** The bundle's own value for a numeric constant, so a test can never drift from the shipped one. */
function constant(name: string): number {
  const m = new RegExp("\\bvar " + name + " = (\\d+)").exec(js)
  if (!m) throw new Error("not found in bundle: " + name)
  return Number(m[1])
}

const NAMES = ["mbSvg", "ago", "num", "pct", "modCode", "modWho", "modEnvLabel", "modSubtitle",
  "testCaseTile", "autosimTile", "credentialTile", "moduleTone", "modRunTitle", "mbTile",
  "moduleKpis", "kpiStripHtml", "modActionsHtml", "moduleCardHtml", "moduleRowHtml",
  "moduleTableHtml", "envOptions", "modCaseTitle", "mdNames", "mdCaseBreakdown",
  "mdRunCaption", "mdKpis", "mdKpisHtml", "mdGroupBars", "mdBarTitle", "mdRingPoint", "mdRingArc", "mdDonut", "tcRowMenuHtml", "mdGroupChartHtml", "mdDetailsHtml",
  "credTypeLabel", "credTypeOptions", "credVisible", "credRowHtml",
    "ddLabel", "ddOptionsHtml", "mbDropdownHtml", "envDdOptions"]

const esc = (x: any) => String(x == null ? "" : x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as any)[c])
const fmtDate = (ms: number) => (ms ? "Nov 23, 2026" : "")
const urlFor = (s: any) => "/dashboard?asp=" + s.asp + "#autosims"
const navLink = (s: any, label: string) => '<a href="' + esc(urlFor(s)) + '">' + esc(label) + "</a>"

const DD_SEARCH_MIN = constant("DD_SEARCH_MIN")
const src = [decl("var IC = {"), `var DD_SEARCH_MIN = ${DD_SEARCH_MIN}`, decl("var SORT_OPTS = [", "[", "]"),
  decl("var RING = {"), decl("var CRED_TYPES = {"), decl("var CRED_SCOPES = [", "[", "]"),
  
  ...NAMES.map((n) => decl("function " + n + "("))].join("\n")
// histRowsHtml links to the open module, so the sandbox needs one.
const M = new Function("esc", "fmtDate", "navLink", "urlFor", "cur",
  src + "; return Object.assign({IC_ALERT_MARK: IC.alert.slice(0, 28), IC, SORT_OPTS, DD_SEARCH_MIN, CRED_SCOPES}, {" + NAMES.join(",") + "})")(
  esc, fmtDate, navLink, urlFor, { project: { id: "asp_d" } }) as any

/** A module as /api/autosim-projects returns it. Overrides make the case under test. */
const mod = (o: Partial<Record<string, any>> = {}) => ({
  id: "asp_4f2a1b90-0000-4000-8000-000000000001", name: "Sample Module", description: "Core checkout funnel.",
  createdBy: "divya@klavity.in", createdAt: 1_700_000_000_000, updatedAt: Date.now() - 12 * 60_000,
  groupCount: 3, testCaseCount: 14, trailCount: 9, setupSteps: "", seq: 7,
  credentialCount: 2, runsFinished: 0, runsPassed: 0, runsActive: 0, runsToday: 0,
  testCasesPassing: 0, testCasesFailing: 0, testCasesFlaky: 0, envs: [] as string[], ...o,
})
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()

// ── the four per-module tiles ────────────────────────────────────────────────────────────────
test("TEST CASES reads the worst bucket first: failing beats flaky beats all-passing", () => {
  expect(M.testCaseTile(mod({ testCasesFailing: 1, testCasesFlaky: 4, testCasesPassing: 9 })))
    .toEqual({ v: 14, note: "(1 Fail / 9 Pass)", tone: "bad" })
  expect(M.testCaseTile(mod({ testCasesFlaky: 2, testCasesPassing: 12 })))
    .toEqual({ v: 14, note: "(2 flaky)", tone: "warn" })
  expect(M.testCaseTile(mod({ testCaseCount: 8, testCasesPassing: 8 })))
    .toEqual({ v: 8, note: "(All passing)", tone: "ok" })
})
test("TEST CASES says 'All passing' only when every test case has passed, not just the ones that ran", () => {
  // 9 of 14 passed and the other 5 have never finished a Walk: that is not a green module.
  expect(M.testCaseTile(mod({ testCasesPassing: 9 }))).toEqual({ v: 14, note: "(9 passing)", tone: "ok" })
  expect(M.testCaseTile(mod({ testCaseCount: 0 }))).toEqual({ v: 0, note: "(None yet)", tone: "idle" })
  expect(M.testCaseTile(mod({}))).toEqual({ v: 14, note: "(Not run yet)", tone: "idle" })
})
test("AUTOSIMS shows live work first, then the pass rate, then just the count", () => {
  expect(M.autosimTile(mod({ runsActive: 12, runsFinished: 500, runsPassed: 500 })))
    .toEqual({ v: 12, note: "queued", tone: "warn" })
  expect(M.autosimTile(mod({ runsFinished: 1000, runsPassed: 984 })))
    .toEqual({ v: "98.4%", note: "pass", tone: "ok" })
  expect(M.autosimTile(mod({ trailCount: 1 }))).toEqual({ v: 1, note: "AutoSim", tone: "idle" })
  expect(M.autosimTile(mod({ trailCount: 9 }))).toEqual({ v: 9, note: "AutoSims", tone: "idle" })
})
test("the pass rate picks its colour at 95% and 80%", () => {
  const tone = (passed: number, finished: number) => M.autosimTile(mod({ runsFinished: finished, runsPassed: passed })).tone
  expect([tone(95, 100), tone(949, 1000), tone(80, 100), tone(799, 1000)]).toEqual(["ok", "warn", "warn", "bad"])
})
test("CREDENTIALS is the module's own logins — the slot the design left as EXAMPLE", () => {
  expect(M.credentialTile(mod({ credentialCount: 2 }))).toEqual({ v: 2, note: "logins", tone: "idle" })
  expect(M.credentialTile(mod({ credentialCount: 1 }))).toEqual({ v: 1, note: "login", tone: "idle" })
  expect(M.credentialTile(mod({ credentialCount: 0 }))).toEqual({ v: 0, note: "logins", tone: "idle" })
})
test("no finished Walk never prints a 0% pass rate — there is no rate yet", () => {
  expect(M.autosimTile(mod({ runsFinished: 0, runsPassed: 0 })).v).not.toBe("0%")
  expect(text(M.kpiStripHtml([mod()]))).toContain("no Walks yet")
})

// ── module tone ──────────────────────────────────────────────────────────────────────────────
test("tone: a failing test case outranks in-flight work, which outranks all-green", () => {
  expect(M.moduleTone(mod({ testCasesFailing: 1, runsActive: 3, testCasesPassing: 13 }))).toBe("bad")
  expect(M.moduleTone(mod({ runsActive: 3 }))).toBe("warn")
  expect(M.moduleTone(mod({ testCasesFlaky: 1 }))).toBe("warn")
  expect(M.moduleTone(mod({ testCaseCount: 8, testCasesPassing: 8 }))).toBe("ok")
  expect(M.moduleTone(mod({}))).toBe("idle")
})

// ── identity line ────────────────────────────────────────────────────────────────────────────
test("the module code is the module's number, padded to three digits", () => {
  expect(M.modCode({ seq: 1 })).toBe("MOD-001")
  expect(M.modCode({ seq: 7 })).toBe("MOD-007")
  expect(M.modCode({ seq: 42 })).toBe("MOD-042")
  expect(M.modCode({ seq: 999 })).toBe("MOD-999")
})
test("past 999 the number grows rather than wrapping or being cut", () => {
  expect(M.modCode({ seq: 1000 })).toBe("MOD-1000")
  expect(M.modCode({ seq: 12345 })).toBe("MOD-12345")
})
test("a module with no number yet shows no code at all, never MOD-000", () => {
  // Only possible before the seq backfill has run; a zero would read as a real module number.
  for (const p of [{ seq: 0 }, { seq: null }, { seq: undefined }, {}, null, undefined]) {
    expect(M.modCode(p as any)).toBe("")
  }
})
test("the subtitle names the environment, or counts them when a module spans several", () => {
  expect(M.modSubtitle(mod({ envs: ["staging.shop.test"] }))).toBe("MOD-007 \u00b7 staging.shop.test")
  expect(M.modSubtitle(mod({ envs: ["a.test", "b.test", "c.test"] }))).toBe("MOD-007 \u00b7 3 envs")
  expect(M.modSubtitle(mod({ envs: [] }))).toBe("MOD-007")
  // no number yet: the line is the environment alone, with no stray separator
  expect(M.modSubtitle(mod({ seq: 0, envs: ["a.test"] }))).toBe("a.test")
  expect(M.modSubtitle(mod({ seq: 0, envs: [] }))).toBe("")
})
test("the author is shortened for the card but never invented", () => {
  expect(M.modWho("divya@klavity.in")).toBe("divya")
  expect(M.modWho("Divya S.")).toBe("Divya S.")
  expect(M.modWho(null)).toBe("")
})
test("envOptions lists every host once, sorted", () => {
  expect(M.envOptions([mod({ envs: ["b.test", "a.test"] }), mod({ envs: ["a.test", "c.test"] }), mod({})]))
    .toEqual(["a.test", "b.test", "c.test"])
})

// ── workspace totals ─────────────────────────────────────────────────────────────────────────
test("the totals strip sums the rows it is given, so it follows the filters", () => {
  const rows = [mod({ testCaseCount: 100, trailCount: 1000, runsFinished: 500, runsPassed: 500 }),
    mod({ testCaseCount: 64, trailCount: 842, runsFinished: 500, runsPassed: 486 })]
  const k = M.moduleKpis(rows)
  expect(k.map((x: any) => x.v)).toEqual(["2", "164", "1,842", "98.6%"])
  expect(M.moduleKpis([rows[0]]).map((x: any) => x.v)).toEqual(["1", "100", "1,000", "100%"])
})
test("four-digit totals are grouped, as the design shows them", () => {
  expect(M.num(1842)).toBe("1,842")
  expect(M.num(164)).toBe("164")
  expect(M.num(1234567)).toBe("1,234,567")
})

// ── both views ───────────────────────────────────────────────────────────────────────────────
test("a card carries the name, code, description, all four tiles and both activity facts", () => {
  const t = text(M.moduleCardHtml(mod({ envs: ["us-east.shop.test"], testCasesPassing: 14 })))
  expect(t).toContain("Sample Module")
  expect(t).toContain("MOD-007 \u00b7 us-east.shop.test")
  expect(t).toContain("Core checkout funnel.")
  for (const label of ["Groups", "Test cases", "AutoSims", "Credentials"]) expect(t).toContain(label)
  expect(t).toContain("Updated 12 min ago")
  expect(t).toContain("Created Nov 23, 2026 by divya")
  expect(t).toContain("View Module")
})
test("the table row states the same facts as the card", () => {
  const p = mod({ envs: ["us-east.shop.test"], testCasesPassing: 14, credentialCount: 2 })
  const row = text(M.moduleRowHtml(p)), card = text(M.moduleCardHtml(p))
  for (const fact of ["Sample Module", "MOD-007 \u00b7 us-east.shop.test", "Core checkout funnel.",
    "(All passing)", "2 logins", "Updated 12 min ago", "Created Nov 23, 2026 by divya", "View Module"]) {
    expect(row).toContain(fact)
    expect(card).toContain(fact)
  }
})
test("the table header names every column the design shows", () => {
  const head = M.moduleTableHtml([]).split("</thead>")[0]
  expect(["Module", "Groups", "Test cases", "AutoSims", "Credentials", "Activity", "Actions"]
    .every((h) => head.includes("<th>" + h + "</th>"))).toBe(true)
})
test("a failing module is marked in both views: red edge, red glyph, and Rerun instead of Run", () => {
  const bad = mod({ testCasesFailing: 1, testCasesPassing: 2 })
  expect(M.moduleCardHtml(bad)).toContain('class="mb-card t-bad"')   // red top edge
  expect(M.moduleRowHtml(bad)).toContain('<tr class="t-bad"')
  for (const html of [M.moduleCardHtml(bad), M.moduleRowHtml(bad)]) {
    expect(html).toContain(M.IC_ALERT_MARK)        // the warning glyph, not the plain module box
    expect(text(html)).toContain("Rerun")
    expect(text(html)).toContain("(1 Fail / 2 Pass)")
  }
  // A healthy module keeps the plain Run action and the plain glyph.
  const ok = M.moduleCardHtml(mod({ testCaseCount: 8, testCasesPassing: 8 }))
  expect(text(ok)).toContain("Run")
  expect(text(ok)).not.toContain("Rerun")
  expect(ok).not.toContain(M.IC_ALERT_MARK)
})
test("the AutoSims tooltip keeps the measured numbers the tile has no room for", () => {
  const p = mod({ trailCount: 9, runsFinished: 1000, runsPassed: 984, runsActive: 0, runsToday: 26 })
  const tip = M.modRunTitle(p)
  expect(tip).toContain("9 AutoSims")
  expect(tip).toContain("1000 finished Walks, 984 passed")
  expect(tip).toContain("26 started in the last 24 hrs")
  expect(M.moduleCardHtml(p)).toContain(esc(tip))
})

// ── escaping ─────────────────────────────────────────────────────────────────────────────────
test("a module named with HTML is escaped in both views, including inside the tooltip attribute", () => {
  const evil = mod({ name: '<img src=x onerror=alert(1)>', description: '"><script>alert(2)</script>' })
  for (const html of [M.moduleCardHtml(evil), M.moduleRowHtml(evil)]) {
    expect(html).not.toContain("<img src=x")
    expect(html).not.toContain("<script>")
    expect(html).toContain("&lt;img src=x")
  }
})

// ── dropdowns ────────────────────────────────────────────────────────────────────────────────
const opt = (n: number) => Array.from({ length: n }, (_, i) => ({ value: "v" + i, label: "Option " + i }))

test("Env has a search box: that list grows with the workspace", () => {
  const env = M.mbDropdownHtml("env", "Env", M.envDdOptions(["a.test", "b.test"]), "all", { searchPlaceholder: "Search environments" })
  expect(env).toContain("data-dd-q")
  expect(env).toContain('placeholder="Search environments"')
  expect(M.mbDropdownHtml("k", "K", opt(2), "v0")).toContain("data-dd-q")
  // and the Modules toolbar must keep passing it — opting Env out would pass every check above
  const call = js.slice(js.indexOf("mbDropdownHtml('env', 'Filter by environment'"))
  expect(call.slice(0, call.indexOf("\n"))).toContain("searchPlaceholder: 'Search environments'")
  expect(call.slice(0, call.indexOf("\n"))).not.toContain("search: false")
})
test("Sort has no search box — a caller can opt out whatever the option count", () => {
  expect(M.mbDropdownHtml("sort", "Sort", M.SORT_OPTS, "updated", { search: false })).not.toContain("data-dd-q")
  expect(M.mbDropdownHtml("k", "K", opt(50), "v0", { search: false })).not.toContain("data-dd-q")
  // and the opt-out is what the Modules toolbar actually passes for Sort
  expect(js).toContain("mbDropdownHtml('sort', 'Sort modules', SORT_OPTS, listState.sort, { search: false })")
  expect(js).toContain("mbDropdownHtml('env', 'Filter by environment'")
})
test("a one-option list has no search box — there is nothing to search", () => {
  expect(M.DD_SEARCH_MIN).toBe(2)
  expect(M.mbDropdownHtml("k", "K", opt(1), "v0")).not.toContain("data-dd-q")
  expect(M.mbDropdownHtml("env", "Env", M.envDdOptions([]), "all")).not.toContain("data-dd-q")
})
test("the search box carries the search icon, not a bare input", () => {
  const html = M.mbDropdownHtml("k", "K", opt(3), "v0")
  const box = html.slice(html.indexOf('class="mb-dd-search"'), html.indexOf("mb-dd-list"))
  expect(box).toContain("<svg")
  expect(box).toContain(M.IC.search.slice(0, 24))
})
test("the trigger shows the chosen option, with the dropdown's prefix when it has one", () => {
  expect(M.mbDropdownHtml("sort", "Sort", M.SORT_OPTS, "name")).toContain(">Name<")
  const env = M.mbDropdownHtml("env", "Env", M.envDdOptions(["a.test"]), "a.test", { prefix: "Env: " })
  expect(env).toContain(">Env: a.test<")
  expect(env).toContain('data-dd-prefix="Env: "')
})
test("an unknown stored value falls back to the first option rather than blanking the trigger", () => {
  expect(M.ddLabel(M.SORT_OPTS, "a-sort-that-was-removed")).toBe("Last updated")
  expect(M.ddLabel([], "x")).toBe("")
})
test("exactly one option is marked selected, and it carries the tick", () => {
  const html = M.ddOptionsHtml(M.SORT_OPTS, "trails")
  expect((html.match(/aria-selected="true"/g) || []).length).toBe(1)
  expect(html).toContain('data-dd-v="trails" aria-selected="true"')
  expect((html.match(/<svg/g) || []).length).toBe(1)
})
test("the env list opens on All, counts the hosts, and keeps them in order", () => {
  const o = M.envDdOptions(["a.test", "b.test", "c.test"])
  expect(o[0]).toEqual({ value: "all", label: "All (3)" })
  expect(o.map((x: any) => x.value)).toEqual(["all", "a.test", "b.test", "c.test"])
  expect(M.envDdOptions([])[0].label).toBe("All (0)")
})
test("the dropdown is a listbox, not a div: it announces itself to a screen reader", () => {
  const html = M.mbDropdownHtml("env", "Filter by environment", M.envDdOptions(["a.test"]), "all")
  expect(html).toContain('aria-haspopup="listbox"')
  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('role="listbox"')
  expect(html).toContain('aria-label="Filter by environment"')
  expect((html.match(/role="option"/g) || []).length).toBe(2)
})
test("a host containing HTML cannot break out of the option markup", () => {
  const html = M.mbDropdownHtml("env", "Env", M.envDdOptions(['"><img src=x onerror=alert(1)>']), "all")
  expect(html).not.toContain("<img src=x")
  expect(html).toContain("&lt;img src=x")
})

// ── layout rules ─────────────────────────────────────────────────────────────────────────────
// These are CSS, not markup, so the renderer tests above cannot see them. They are the fixes that
// keep a grid of cards from staggering and the two filter triggers from drifting apart.
const CSS: string[] = new Function(decl("var CSS_RULES = [", "[", "]") + "; return CSS_RULES")()
/** The declarations of the first rule whose selector list matches `sel` exactly. */
const rule = (sel: string) => {
  const hit = CSS.find((r) => r.startsWith("#aspRoot " + sel + "{"))
  return hit ? hit.slice(hit.indexOf("{") + 1, hit.lastIndexOf("}")) : ""
}

test("both views reserve two lines for the description, so a module without one is no shorter", () => {
  // The reserved height must be TWO lines of this exact type — "min-height" alone would also be
  // satisfied by min-height:0, which is the bug this rule exists to prevent. It lives on the base
  // selector so it governs the card AND the table row: in the table it is what keeps rows level.
  const base = rule(".mb-desc")
  expect(base).toContain("font-size:12.5px")
  expect(base).toContain("line-height:1.5")
  expect(base).toContain("-webkit-line-clamp:2")                // never grows past two
  expect(base).toContain("min-height:calc(2 * 1.5 * 12.5px)")   // never shrinks below two
  // no later rule may undo it for the table
  expect(CSS.filter((r) => r.includes(".mb-table") && r.includes(".mb-desc") && r.includes("min-height"))).toEqual([])
})
test("the Activity column leads with the newest fact in full strength, provenance stays quiet", () => {
  expect(rule(".mb-cell-act span:first-child")).toContain("color:var(--paper)")
  expect(rule(".mb-cell span")).toContain("color:var(--paper-faint)")
  // and only the Activity cell is marked, not every two-line cell in the row
  const row = M.moduleRowHtml(mod())
  expect((row.match(/mb-cell-act/g) || []).length).toBe(1)
  expect(row).toContain('<div class="mb-cell mb-cell-act"><span>Updated ')
})
test("the card meta stays on one line, so a long author name cannot shift the footer", () => {
  expect(rule(".mb-meta")).toContain("grid-template-columns")
  expect(rule(".mb-meta span")).toContain("white-space:nowrap")
  expect(rule(".mb-meta span")).toContain("text-overflow:ellipsis")
})
test("New Module and View Module use the design's 8px corner, not a pill", () => {
  for (const sel of [".asp-cta", ".mb-view"]) {
    expect(rule(sel)).toContain("border-radius:8px")
    expect(rule(sel)).not.toContain("999px")
  }
})
test("the card actions are filled chips, not outlined ones, and all the same height", () => {
  expect(rule(".mb-act")).toContain("border:0")
  expect(rule(".mb-act")).toContain("height:32px")
  expect(rule(".mb-view")).toContain("height:32px")
  // each action carries its own tint
  expect(rule(".mb-act[data-edit]")).toContain("background:rgba(99,102,241")   // indigo
  expect(rule(".mb-act[data-run]")).toContain("background:rgba(15,157,107")    // green
  expect(rule(".mb-act.is-bad")).toContain("background:rgba(219,39,119")       // rose
})
test("the label stays dark on every chip: the tint decorates, it is never the only signal", () => {
  expect(rule(".mb-act")).toContain("color:var(--paper)")
  for (const sel of [".mb-act[data-edit]", ".mb-act[data-run]", ".mb-act.is-bad"]) {
    expect(rule(sel)).not.toContain("color:var(--rose)")
    expect(rule(sel)).not.toContain("color:var(--green)")
  }
})
test("Edit carries no glyph; Run and Rerun each carry their own", () => {
  const ok = M.moduleCardHtml(mod({ testCaseCount: 8, testCasesPassing: 8 }))
  const bad = M.moduleCardHtml(mod({ testCasesFailing: 1, testCasesPassing: 2 }))
  const editBtn = (h: string) => h.slice(h.indexOf("<button"), h.indexOf("</button>"))
  expect(editBtn(ok)).not.toContain("<svg")
  expect(editBtn(ok)).toContain(">Edit")
  expect(ok).toContain(M.IC.play.slice(0, 12))
  expect(bad).toContain(M.IC.rerun.slice(0, 20))
})
test("the rerun glyph is the design's: a circle opening at the top LEFT", () => {
  expect(M.IC.rerun).toContain('d="M3 3v5h5"')      // arrowhead top-left
  expect(M.IC.rerun).not.toContain('d="M21 3v6h-6"')  // the top-right one I had first
})
test("the two filter triggers are one fixed width, while the popup sizes to its own options", () => {
  expect(rule(".mb-dd-btn")).toContain("width:178px")
  const pop = rule(".mb-dd-pop")
  expect(pop).toContain("width:max-content")   // never clipped to the trigger
  expect(pop).toContain("min-width:100%")      // never narrower than it either
})

test("a filtered-out option is really hidden, not just marked hidden", () => {
  // .mb-dd-opt sets display:flex, which outranks the browser's own [hidden]{display:none}.
  // Without an explicit rule the search filters the DOM and nothing moves on screen.
  expect(rule(".mb-dd-opt")).toContain("display:flex")
  expect(rule(".mb-dd-opt[hidden]")).toBe("display:none")
})
test("the popup and its empty-state obey [hidden] on their own", () => {
  // Neither sets `display`, so the browser's [hidden] rule applies and no override is needed.
  for (const sel of [".mb-dd-pop", ".mb-dd-empty"]) expect(rule(sel)).not.toContain("display:")
})

test("the four stat tiles are separate boxes with a gap, not one block split by dividers", () => {
  const tiles = rule(".mb-tiles"), tile = rule(".mb-tile")
  expect(tiles).toContain("gap:10px")
  expect(tiles).not.toContain("gap:1px")        // the divider trick
  expect(tiles).not.toContain("border")         // no frame around the group
  expect(tiles).not.toContain("background")
  expect(tile).toContain("background:var(--ink-3)")   // each tile carries its own fill
  expect(tile).toContain("border-radius:")            // and its own corner
})
test("there is no rule above the card actions", () => {
  expect(rule(".mb-acts")).not.toContain("border-top")
  expect(CSS.filter((r) => r.includes(".mb-acts") && r.includes("border-top:1px"))).toEqual([])
})
test("the card meta is small enough to fit both halves: body type, not the wider mono", () => {
  const m = rule(".mb-meta")
  expect(m).toContain("var(--body)")
  expect(m).not.toContain("var(--mono)")
  expect(Number(/font:[^;]*?([\d.]+)px/.exec(m)![1])).toBeLessThanOrEqual(10.5)
})
test("the AutoSims tooltip sits on the tile itself, so every tile is a direct grid child", () => {
  const html = M.moduleCardHtml(mod({ runsFinished: 10, runsPassed: 9 }))
  expect(html).toContain('<div class="mb-tile" title="')
  // a wrapper around a tile would stop it stretching to its row
  expect(html).not.toMatch(/<div title="[^"]*"><div class="mb-tile"/)
  expect((html.match(/class="mb-tile"/g) || []).length).toBe(4)
})

test("the stat tile and the card use the design's own radii: 4px inside a 10px card", () => {
  expect(rule(".mb-tile")).toContain("border-radius:4px")
  expect(rule(".mb-card")).toContain("border-radius:10px")
  expect(rule(".mb-card")).toContain("padding:24px")
})
test("the grid minimum leaves room for 24px of padding on both sides", () => {
  const min = Number(/minmax\((\d+)px/.exec(rule(".mb-grid"))![1])
  expect(min).toBeGreaterThanOrEqual(336)   // 288px of content once 24+24 padding is taken
})
test("TEST CASES keeps the total as the headline and puts the verdict split in the note", () => {
  // A module with 295 test cases of which 3 have run must still read 295, not 3.
  expect(M.testCaseTile(mod({ testCaseCount: 295, testCasesFailing: 1, testCasesPassing: 2 })))
    .toEqual({ v: 295, note: "(1 Fail / 2 Pass)", tone: "bad" })
})
test("the TEST CASES tooltip accounts for the test cases the Fail / Pass split leaves out", () => {
  const p = mod({ testCaseCount: 295, testCasesFailing: 1, testCasesFlaky: 0, testCasesPassing: 2 })
  const tip = M.modCaseTitle(p)
  expect(tip).toBe("295 test cases \u00b7 1 failing \u00b7 0 flaky \u00b7 2 passing \u00b7 292 not run yet")
  expect(M.moduleCardHtml(p)).toContain(esc(tip))
})

test("the stat grid uses one gap in both directions, so they can never drift apart", () => {
  // Figma derives 12px (tile 1 is 151 wide, tile 2 starts at x=163); tightened to 10px on review,
  // since the cards render wider here than the 370px frame the design was drawn at.
  // `gap` is shorthand for row and column alike.
  const g = rule(".mb-tiles")
  expect(g).toContain("gap:10px")
  expect(g).not.toContain("row-gap")
  expect(g).not.toContain("column-gap")
})
test("the card keeps one vertical rhythm: 12px above the tiles and 12px below", () => {
  expect(rule(".mb-tiles")).toContain("margin-bottom:12px")
  expect(rule(".mb-desc")).toContain("margin:0 0 12px")
})
test("the stat tile is the design's 62px tall: padding makes up the difference", () => {
  // 36px of content (label + value row) + 13px top + 13px bottom = 62.
  expect(rule(".mb-tile")).toContain("padding:13px 12px")
})

test("the selected view is named in indigo on a white chip, over a faintly indigo track", () => {
  const on = rule(".mb-seg button[aria-selected=true]")
  expect(on).toContain("color:var(--indigo)")
  expect(on).not.toContain("color:var(--paper)")      // body colour does not read as "chosen"
  expect(on).toContain("background:var(--ink-2)")     // white chip
  expect(rule(".mb-seg")).toContain("background:rgba(99,102,241")
  expect(rule(".mb-seg")).not.toContain("background:var(--ink-3)")   // the warm page grey
})
test("the unselected view stays muted, so only one of the two reads as active", () => {
  expect(rule(".mb-seg button")).toContain("color:var(--paper-dim)")
  expect(rule(".mb-seg button")).toContain("background:none")
})

// ── module detail: overview ──────────────────────────────────────────────────────────────────
/** A loaded module, as renderProject holds it. Overrides make the case under test. */
const det = (o: any = {}) => ({
  project: { id: "asp_d", seq: 3, name: "Parameterised Entity creation", description: "A module.",
    createdBy: "arunkumar@quantana.in", createdAt: 1_700_000_000_000, updatedAt: 1_700_100_000_000,
    groupCount: 3, testCaseCount: 14, trailCount: 48, setupSteps: "", credentialCount: 2,
    runsFinished: 300, runsPassed: 288, runsActive: 0, runsToday: 42,
    testCasesPassing: 12, testCasesFlaky: 2, testCasesFailing: 0, envs: [], ...(o.project || {}) },
  groups: o.groups ?? [{ id: "g1", name: "Checkout" }, { id: "g2", name: "Auth" }, { id: "g3", name: "Settings" }],
  testCases: o.testCases ?? [
    ...Array.from({ length: 7 }, (_, i) => ({ id: "a" + i, groupId: "g1" })),
    ...Array.from({ length: 4 }, (_, i) => ({ id: "b" + i, groupId: "g2" })),
    ...Array.from({ length: 2 }, (_, i) => ({ id: "c" + i, groupId: "g3" })),
    { id: "d0", groupId: null },
  ],
  accounts: o.accounts ?? [{ displayName: "QA Admin" }, { displayName: "Public Shopper" }],
})

test("the four overview measures read straight off the loaded module", () => {
  const k = M.mdKpis(det())
  expect(k.map((x: any) => [x.k, x.v, x.unit])).toEqual([
    ["Test case groups", 3, "Groups"], ["Test cases", 14, "Specs"],
    ["AutoSims", 48, "AutoSims"], ["Credentials", 2, "Vaulted"],
  ])
  expect(k[0].sub[0].t).toBe("Checkout, Auth, Settings")
  expect(k[3].sub[0].t).toBe("QA Admin, Public Shopper")
})
test("a long list of names is cut with a count rather than running off the card", () => {
  expect(M.mdNames([{ n: "a" }, { n: "b" }, { n: "c" }], "n")).toBe("a, b, c")
  expect(M.mdNames([{ n: "a" }, { n: "b" }, { n: "c" }, { n: "d" }], "n")).toBe("a, b +2 more")
  expect(M.mdNames([], "n")).toBe("")
})
test("the TEST CASES caption accounts for every test case, the never-run ones included", () => {
  // 14 total, 12 passing, 2 flaky → nothing unaccounted for
  expect(M.mdCaseBreakdown(det().project).map((b: any) => b.t)).toEqual(["12 passing", "2 flaky"])
  // 295 total with 3 verdicts → the other 292 must still be named
  const p = det({ project: { testCaseCount: 295, testCasesPassing: 2, testCasesFlaky: 0, testCasesFailing: 1 } }).project
  expect(M.mdCaseBreakdown(p).map((b: any) => b.t)).toEqual(["2 passing", "1 failing", "292 not run"])
  expect(M.mdCaseBreakdown(det({ project: { testCaseCount: 0, testCasesPassing: 0, testCasesFlaky: 0, testCasesFailing: 0 } }).project))
    .toEqual([{ t: "No test cases yet", tone: "idle" }])
})
test("the AutoSims caption reports measured run health, never an unmeasured 'last run'", () => {
  expect(M.mdRunCaption(det().project).map((b: any) => b.t)).toEqual(["96% pass", "42 in last 24 hrs"])
  expect(M.mdRunCaption(det({ project: { runsActive: 5 } }).project).map((b: any) => b.t)).toContain("5 in flight")
  expect(M.mdRunCaption(det({ project: { trailCount: 0 } }).project)).toEqual([{ t: "None yet", tone: "idle" }])
})

test("the chart is one bar per group, counting that group's test cases", () => {
  expect(M.mdGroupBars(det()).map((b: any) => [b.label, b.n])).toEqual([
    ["Checkout", 7], ["Auth", 4], ["Settings", 2], ["Ungrouped", 1],
  ])
})
test("each group's share is of every test case in the module", () => {
  const bars = M.mdGroupBars(det())
  expect(bars.map((b: any) => [b.n, b.share])).toEqual([[7, 50], [4, 29], [2, 14], [1, 7]])
  expect(bars.reduce((t: number, b: any) => t + b.n, 0)).toBe(14)   // every test case is in exactly one group
})
test("an empty group is still counted, at zero", () => {
  const bars = M.mdGroupBars(det({ testCases: [{ id: "x", groupId: "g1" }] }))
  expect(bars.map((b: any) => [b.label, b.n])).toEqual([["Checkout", 1], ["Auth", 0], ["Settings", 0]])
})
test("no ungrouped bar appears when every test case has a group", () => {
  expect(M.mdGroupBars(det({ testCases: [{ id: "x", groupId: "g2" }] })).some((b: any) => b.label === "Ungrouped")).toBe(false)
})
test("on a tie a real group is listed ahead of the ungrouped pile", () => {
  const bars = M.mdGroupBars(det({ groups: [{ id: "g1", name: "Zeta" }], testCases: [{ id: "x", groupId: "g1" }, { id: "y", groupId: null }] }))
  expect(bars.map((b: any) => b.label)).toEqual(["Zeta", "Ungrouped"])
})
test("one donut slice per group that has test cases, sized by its count", () => {
  const d = M.mdDonut(det())
  expect(d.total).toBe(14)
  expect(d.segs.map((g: any) => [g.label, g.n])).toEqual([["Checkout", 7], ["Auth", 4], ["Settings", 2], ["Ungrouped", 1]])
  expect(d.segs.reduce((t: number, g: any) => t + g.n, 0)).toBe(d.total)   // the ring accounts for every test case
})
test("a group with no test cases cannot be drawn, but is still named in the legend", () => {
  const d = M.mdDonut(det({ testCases: [{ id: "x", groupId: "g1" }] }))
  expect(d.segs.map((g: any) => g.label)).toEqual(["Checkout"])              // only the one with cases
  expect(d.legend.map((b: any) => b.label)).toEqual(["Checkout", "Auth", "Settings"])
})
test("the slices run clockwise from twelve o'clock and together close the circle", () => {
  // Reconstructed from the arc endpoints: the first slice starts at the top, the last ends there,
  // each nudged by half the inter-slice gap — which is why these are near 50, not exactly 50.
  const d = M.mdDonut(det())
  const first = d.segs[0].d.match(/^M([\d.-]+) ([\d.-]+)/)!
  const last = d.segs[d.segs.length - 1].d.match(/([\d.-]+) ([\d.-]+)$/)!
  expect(Math.abs(Number(first[1]) - 50)).toBeLessThan(1.5)   // just clockwise of the centre line
  expect(Math.abs(Number(last[1]) - 50)).toBeLessThan(1.5)    // just anticlockwise of it
  expect(Number(first[1])).toBeGreaterThan(50)
  expect(Number(last[1])).toBeLessThan(50)
  expect(Number(first[2])).toBeLessThan(20)                   // both at the top of the ring
  expect(Number(last[2])).toBeLessThan(20)
})
/** The angle a slice actually sweeps, read back out of its arc path. */
const sweepOf = (d: string) => {
  const m = d.match(/^M([\d.-]+) ([\d.-]+) A[\d.]+ [\d.]+ 0 \d 1 ([\d.-]+) ([\d.-]+)$/)!
  const a = (x: number, y: number) => Math.atan2(y - 50, x - 50)
  let sweep = a(Number(m[3]), Number(m[4])) - a(Number(m[1]), Number(m[2]))
  return sweep < 0 ? sweep + Math.PI * 2 : sweep
}

test("a slice's ARC is sized by its count, not merely its label", () => {
  // Without this the slices can all be drawn the same size while the legend still reads correctly.
  const d = M.mdDonut(det())
  const full = Math.PI * 2
  for (const g of d.segs) {
    // each sweep is its share of the circle, less the gap it gives up to its neighbours
    expect(sweepOf(g.d) / full).toBeGreaterThan(g.n / d.total - 0.02)
    expect(sweepOf(g.d) / full).toBeLessThanOrEqual(g.n / d.total)
  }
  // and they are strictly ordered: 7 sweeps more than 4 sweeps more than 2 sweeps more than 1
  const sweeps = d.segs.map((g: any) => sweepOf(g.d))
  expect(sweeps).toEqual([...sweeps].sort((x, y) => y - x))
  expect(sweeps[0]).toBeGreaterThan(sweeps[3] * 5)   // 7 against 1
})
test("the slices together fill the circle, give or take the gaps between them", () => {
  const d = M.mdDonut(det())
  const total = d.segs.reduce((t: number, g: any) => t + sweepOf(g.d), 0)
  expect(total).toBeLessThan(Math.PI * 2)                       // gaps are taken out
  expect(total).toBeGreaterThan(Math.PI * 2 - d.segs.length * 0.04)   // but no more than that
})
test("a single group fills the ring as a circle: an arc cannot close on itself", () => {
  const d = M.mdDonut(det({ groups: [{ id: "g1", name: "Only" }], testCases: [{ id: "a", groupId: "g1" }, { id: "b", groupId: "g1" }] }))
  expect(d.segs.length).toBe(1)
  expect(d.segs[0].full).toBe(true)
  expect(M.mdGroupChartHtml(det({ groups: [{ id: "g1", name: "Only" }], testCases: [{ id: "a", groupId: "g1" }] })))
    .toContain('<circle class="md-slice a0"')
})
test("every slice carries its own tooltip naming the group and its count", () => {
  const html = M.mdGroupChartHtml(det())
  expect(html).toContain('data-tip="Checkout \u00b7 7 of 14 test cases (50%)"')
  expect(html).toContain('data-tip="Ungrouped \u00b7 1 of 14 test cases (7%)"')
  expect((html.match(/data-tip=/g) || []).length).toBe(4)   // one per slice, none missing
})
test("the tooltip is ours, not the browser's: no <title> is left to render a second black one", () => {
  const html = M.mdGroupChartHtml(det())
  expect(html).not.toContain("<title>")
  expect(html).toContain('<div class="md-tip" role="tooltip" hidden>')
  expect(rule(".md-tip")).toContain("background:var(--ink-2)")   // a white card, not the native black
  expect(rule(".md-tip")).toContain("pointer-events:none")       // never swallows the hover it describes
})
test("a slice still announces itself to a screen reader, which cannot see a hover tooltip", () => {
  expect(M.mdGroupChartHtml(det())).toContain('aria-label="Checkout \u00b7 7 of 14 test cases (50%)"')
})
test("the hole holds the total and says what it counts", () => {
  const html = M.mdGroupChartHtml(det())
  expect(html).toContain('<div class="md-ring-mid"><b>14</b><span>Total Test Cases</span></div>')
})
test("a legend row opens its own group; the ungrouped pile has nothing to open", () => {
  const html = M.mdGroupChartHtml(det())
  expect((html.match(/<button[^>]*data-md-group="g\d"/g) || []).length).toBe(3)
  expect(html).toContain('<span class="md-legend-row">')   // Ungrouped is not a button
  expect(html).not.toContain('data-md-group="null"')
})
test("a module with test cases but no groups still draws, as one Ungrouped ring", () => {
  const d = M.mdDonut(det({ groups: [], testCases: [{ id: "a", groupId: null }, { id: "b", groupId: null }] }))
  expect(d.segs.map((g: any) => [g.label, g.n, g.full])).toEqual([["Ungrouped", 2, true]])
})
test("no test cases draws no ring at all, and says why", () => {
  const html = M.mdGroupChartHtml(det({ testCases: [] }))
  expect(html).not.toContain("md-slice")
  expect(html).toContain("No test cases yet")
  expect(html).toContain("0 test cases")
})
test("the arc helpers are sound: the ring's top is the centre x, and a half turn is the far side", () => {
  const top = M.mdRingPoint(-Math.PI / 2), bottom = M.mdRingPoint(Math.PI / 2)
  expect(top.x).toBeCloseTo(50, 1)
  expect(bottom.x).toBeCloseTo(50, 1)
  expect(top.y).toBeCloseTo(14, 1)      // cy 50 - r 36
  expect(bottom.y).toBeCloseTo(86, 1)   // cy 50 + r 36
  expect(M.mdRingArc(-Math.PI / 2, Math.PI / 2)).toContain(" 0 1 ")   // half turn: small-arc flag
  expect(M.mdRingArc(-Math.PI / 2, Math.PI)).toContain(" 1 1 ")       // three quarters: large-arc flag
})
test("a group named with HTML cannot break out of a slice, its tooltip or the legend", () => {
  const html = M.mdGroupChartHtml(det({ groups: [{ id: "g1", name: '"><img src=x onerror=alert(1)>' }], testCases: [{ id: "t", groupId: "g1" }] }))
  expect(html).not.toContain("<img src=x")
  expect(html).toContain("&lt;img src=x")
  expect(html).not.toContain('title=""><img')
})
test("the two overview panels are one row of equal height", () => {
  expect(rule(".md-split")).toContain("align-items:stretch")
  expect(rule(".md-split>.md-panel")).toContain("display:flex")
  expect(rule(".md-donut")).toContain("flex:1")           // the chart fills whatever height it is given
})
test("the details panel shows the module's own facts and attributes the author", () => {
  const t = text(M.mdDetailsHtml(det().project))
  expect(t).toContain("Parameterised Entity creation")
  expect(t).toContain("arunkumar@quantana.in")
  expect(t).toContain("Last Updated")
  expect(text(M.mdDetailsHtml(det({ project: { description: "" } }).project))).toContain("None")
})
test("the detail labels carry a glyph and sit at the top of their row", () => {
  const html = M.mdDetailsHtml(det().project)
  for (const label of ["Name", "Description", "Created", "Last Updated"]) expect(html).toContain(">" + label + "</dt>")
  expect((html.match(/<dt>/g) || []).length).toBe(4)
  expect(html.slice(html.indexOf("<dt>"), html.indexOf("</dt>"))).toContain("<svg")
  expect(rule(".md-kv dt")).toContain("align-self:start")   // a tall description must not centre its label
})

// ── module detail: header and tabs ───────────────────────────────────────────────────────────
test("the detail header carries the module number, and both actions name what they act on", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function switchTab("))
  expect(src).toContain("md-code")
  expect(src).toContain("Edit Module")
  expect(src).toContain("Delete Module")
  expect(src).toContain("IC.trash")
})
test("each tab carries its own count, and Overview carries none", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function switchTab("))
  expect(src).toContain("['overview', 'Overview', null, IC.grid]")
  expect(src).toContain("['credentials', 'Credentials', cur.accounts.length, IC.key]")
  expect(src).toContain("[WORK_TAB, 'Groups & Test cases', p.groupCount + p.testCaseCount, IC.folder]")
})
test("the open tab is filled indigo, not just underlined, and its label is white", () => {
  expect(rule(".md-tabs .md-tab[aria-selected=true]")).toContain("background:var(--indigo)")
  expect(rule(".md-tabs .md-tab[aria-selected=true]")).toContain("color:#fff")
  // The selector must stay scoped under .md-tabs. Unscoped it is specificity-tied with the
  // generic '.asp-tab[aria-selected=true]' rule further down the sheet, which sets the dark
  // --paper label and, declared later, wins — the open tab's text went dark on indigo.
  const mine = CSS.findIndex((r) => r.startsWith("#aspRoot .md-tabs .md-tab[aria-selected=true]{"))
  const generic = CSS.findIndex((r) => r.startsWith("#aspRoot .asp-tab[aria-selected=true]{"))
  expect(mine).toBeGreaterThan(-1)
  expect(generic).toBeGreaterThan(mine)                                   // the tie this outranks is real
  expect(CSS.some((r) => r.startsWith("#aspRoot .md-tab[aria-selected=true]{"))).toBe(false)
})
test("the open tab's count is a solid white chip, legible on the indigo", () => {
  // Translucent white over indigo reads as indigo-on-indigo. The chip is opaque, the digits indigo.
  const sel = rule(".md-tabs .md-tab[aria-selected=true] .md-tab-n")
  expect(sel).toContain("background:#fff")
  expect(sel).toContain("color:var(--indigo)")
  expect(sel).not.toContain("rgba(255,255,255")
  expect(rule(".md-tab-n")).toContain("background:rgba(25,20,15,.08)")    // closed tabs keep the grey chip
})

// ── module detail: merged tab ────────────────────────────────────────────────────────────────
test("Groups and Test Cases share one tab, in the design's order, with Drafts preserved", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function switchTab("))
  expect(src).toContain("[WORK_TAB, 'Groups & Test cases', p.groupCount + p.testCaseCount, IC.folder]")
  expect(src).toContain("['overview', 'Overview'")
  expect(src).toContain("['credentials', 'Credentials'")
  expect(src).toContain("['drafts', 'Execution History'")   // renamed on request; same tab, same body
  expect(src).not.toContain("'Test Case Groups'")       // folded into the merged tab
})
test("every old tab URL still resolves, so saved links and in-page jumps keep working", () => {
  const norm = js.slice(js.indexOf("function normTab("), js.indexOf("function drawWork("))
  for (const old of ["groups", "test-cases", "requirements"]) expect(norm).toContain("'" + old + "'")
  expect(norm).toContain("WORK_TAB")
  expect(js).toContain("tab = normTab(tab)")
})
test("the merged tab renders the test case views, and remembers where, to redraw on a view switch", () => {
  expect(js).toContain("function drawTestCases(host)")
  expect(js).toContain("var tHost = tcHost = host || 'aspTab'")
  const work = js.slice(js.indexOf("function drawWork()"), js.indexOf("function drawTab("))
  expect(work).toContain("drawTestCases('aspTab')")
})
test("the AutoSims view is the page, not a card on it", () => {
  const flat = CSS.find((r) => r.startsWith(".autosims-card.asp-on{"))!
  expect(flat).toContain("background:transparent")
  expect(flat).toContain("box-shadow:none")
  expect(flat).toContain("padding:0")
})
test("the detail title is set in the sans face the design uses, not the page serif", () => {
  expect(rule(".md-head h1")).toContain("var(--body)")
  expect(rule(".md-head h1")).not.toContain("var(--display)")
})

// ── module detail: credentials ───────────────────────────────────────────────────────────────
const AP = "asp_d"
const cred = (o: any = {}) => ({ id: "c1", displayName: "Staging QA Account", loginEmail: "qa@test.local",
  authShape: "password", autosimProjectId: null, updatedAt: 1_700_000_000_000, ...o })
const creds = [
  cred(), cred({ id: "c2", displayName: "Admin QA", authShape: "password", autosimProjectId: AP }),
  cred({ id: "c3", displayName: "Token", authShape: "token", autosimProjectId: AP }),
  cred({ id: "c4", displayName: "OTP", authShape: "otp", autosimProjectId: AP }),
]

test("the type filter offers only the types actually present, never an empty choice", () => {
  expect(M.credTypeOptions(creds).map((t: any) => t.label)).toEqual(["All Types", "One-time code", "Password", "API token"])
  expect(M.credTypeOptions([cred()]).map((t: any) => t.value)).toEqual(["all", "password"])
  expect(M.credTypeOptions([]).map((t: any) => t.value)).toEqual(["all"])
})
test("the two filters narrow the list, together and apart", () => {
  const names = (st: any) => M.credVisible(creds, AP, st).map((a: any) => a.displayName)
  expect(names({ type: "all", scope: "all" })).toEqual(["Staging QA Account", "Admin QA", "Token", "OTP"])
  expect(names({ type: "token", scope: "all" })).toEqual(["Token"])
  expect(names({ type: "all", scope: "shared" })).toEqual(["Staging QA Account"])
  expect(names({ type: "all", scope: "mine" })).toEqual(["Admin QA", "Token", "OTP"])
  expect(names({ type: "password", scope: "mine" })).toEqual(["Admin QA"])
  expect(names({ type: "token", scope: "shared" })).toEqual([])
})
test("scope is derived from the credential itself, not stored as a field", () => {
  // Belongs to this module when it carries its id; shared otherwise.
  expect(M.credRowHtml(cred({ autosimProjectId: AP }), AP, true)).toContain("<td>This Module</td>")
  expect(M.credRowHtml(cred({ autosimProjectId: null }), AP, true)).toContain("<td>Shared</td>")
  expect(M.credRowHtml(cred({ autosimProjectId: "asp_other" }), AP, true)).toContain("<td>Shared</td>")
})
test("type and the masked secret share one cell, as the design stacks them", () => {
  const row = M.credRowHtml(cred(), AP, true)
  expect(row).toContain('<div class="cr-type"><span class="cr-dot"></span>Password</div>')
  expect(row).toContain('class="cr-secret"')
  expect(row).toContain("\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022")
  expect(row).not.toContain("<th>Password</th>")    // no separate password column any more
})
test("a one-time-code login has no password to mask, and no password action", () => {
  const row = M.credRowHtml(cred({ authShape: "otp" }), AP, true)
  expect(row).toContain("One-time code")
  expect(row).toContain("n/a")
  expect(row).not.toContain("data-cpw")
  expect(M.credRowHtml(cred({ authShape: "password" }), AP, true)).toContain("data-cpw")
})
test("every credential action survives the redesign, and none is shown to a non-admin", () => {
  const admin = M.credRowHtml(cred(), AP, true)
  for (const a of ["data-cedit", "data-cpw", "data-cscope", "data-cdel"]) expect(admin).toContain(a)
  const member = M.credRowHtml(cred(), AP, false)
  for (const a of ["data-cedit", "data-cpw", "data-cscope", "data-cdel"]) expect(member).not.toContain(a)
})
test("the scope action offers the opposite of where the credential is now", () => {
  expect(M.credRowHtml(cred({ autosimProjectId: AP }), AP, true)).toContain(">Make shared<")
  expect(M.credRowHtml(cred({ autosimProjectId: null }), AP, true)).toContain(">Use only here<")
})
test("a credential named with HTML cannot break out of its row", () => {
  const row = M.credRowHtml(cred({ displayName: '<img src=x onerror=alert(1)>', loginEmail: '"><script>' }), AP, true)
  expect(row).not.toContain("<img src=x")
  expect(row).not.toContain("<script>")
  expect(row).toContain("&lt;img src=x")
})
test("the header action follows the tab: Add credential on Credentials, Edit/Delete elsewhere", () => {
  const js2 = js   // headActsHtml reads `role`, so assert on its source rather than calling it
  const src = js2.slice(js2.indexOf("function headActsHtml("), js2.indexOf("function bindHeadActs("))
  expect(src).toContain("normTab(tab) === 'credentials'")
  expect(src).toContain("aspCredAdd")
  expect(src).toContain("Add credential")
  expect(src).toContain("role === 'admin'")     // a member gets no Add button
  expect(src).toContain("Edit Module")
  expect(src).toContain("Delete Module")
})
test("switching tabs re-renders the header action and rebinds it", () => {
  const src = js.slice(js.indexOf("function switchTab("), js.indexOf("async function refreshTab("))
  expect(src).toContain("$('aspHeadActs').innerHTML = headActsHtml(tab)")
  expect(src).toContain("bindHeadActs()")
})
test("the credentials table is banded with a tinted head, and carries no outer frame", () => {
  expect(rule(".cr-table")).toContain("border:0")
  expect(rule(".cr-table thead tr")).toContain("background:rgba(99,102,241")
  expect(rule(".cr-table tbody tr:nth-child(even) td")).toContain("background:rgba(99,102,241")
})

// ── the credentials header: three kinds of thing, not one paragraph ──────────────────────────
const credHead = () => js.slice(js.indexOf("function drawCreds()"), js.indexOf("(!rows.length ?"))
test("the panel heading leads with a glyph and its count, like every other panel", () => {
  const src = credHead()
  expect(src).toContain("mbSvg(IC.key, 16)")
  expect(src).toContain("Configured Keys &amp; Logins")
  expect(src).toContain("<span class=\"cr-n\">' + rows.length")
  expect(rule(".cr-n")).toContain("border-radius:999px")
})
test("'Verify a login' is a button beside the filters, not a link inside the sentence", () => {
  const src = credHead()
  // The anchor must sit in .cr-filters. Inside .cr-note it wrapped mid-sentence and read as
  // an accident; the whole point of the rearrangement is that an action looks like one.
  const note = src.slice(src.indexOf('class="cr-note"'), src.indexOf('class="cr-filters"'))
  expect(note).not.toContain("<a ")
  expect(src.indexOf('class="cr-verify"')).toBeGreaterThan(src.indexOf('class="cr-filters"'))
  expect(src).toContain("Verify a login")
  expect(src).toContain("/autosims/auth?project=")
  const v = rule(".cr-verify")
  expect(v).toContain("height:40px")                       // same height as the dropdowns beside it
  expect(rule(".mb-dd-btn")).toContain("height:40px")
  expect(v).toContain("color:var(--indigo)")
})
test("the policy note is one sentence of running text, so its words keep normal spacing", () => {
  // It was a flex row once. Flex makes every text run its own item, so the 8px gap landed
  // between "Shared" and the word after it and the line read as broken.
  const n = rule(".cr-note")
  expect(n).not.toContain("display:flex")
  expect(n).not.toContain("gap:")
  expect(rule(".cr-sep")).toContain("display:inline-block")   // the dot separates, inline
  expect(rule(".cr-sep")).toContain("margin:0 8px")
  const src = credHead()
  expect(src).toContain("Encrypted on save, never shown again")
  expect(src).toContain("<b>Shared</b> credentials work in every module")
})
test("a member's read-only notice is its own strip, not a clause on the policy sentence", () => {
  const src = credHead()
  expect(src).toContain("cr-locked")
  expect(src).toContain("mbSvg(IC.lock, 14)")
  expect(src).toContain("Only project admins can add or change credentials.")
  const note = src.slice(src.indexOf('class="cr-note"'), src.indexOf('class="cr-filters"'))
  expect(note).not.toContain("Only project admins")        // never appended to the sentence
  expect(rule(".cr-locked")).toContain("border-radius:8px")
})
test("the title block and the controls share one row and align on both edges", () => {
  expect(rule(".cr-head")).toContain("align-items:flex-end")
  expect(rule(".cr-head")).toContain("justify-content:space-between")
  expect(rule(".cr-head")).toContain("flex-wrap:wrap")      // the controls drop below on a narrow page
  expect(rule(".cr-head-l")).toContain("min-width:0")
  expect(rule(".cr-filters")).toContain("align-items:center")
})

test("the legend shows four groups and scrolls, so a many-group module cannot stretch the card", () => {
  const l = rule(".md-legend")
  expect(l).toContain("max-height:calc(var(--md-legend-row) * 4)")
  expect(l).toContain("overflow-y:auto")
  expect(l).toContain("--md-legend-row:33px")
  // rows must not be squashed to fit: each keeps its own height and the list scrolls instead
  expect(rule(".md-legend li")).toContain("flex:0 0 auto")
})
test("a long group name is cut rather than widening the legend", () => {
  expect(rule(".md-legend-l")).toContain("text-overflow:ellipsis")
  expect(rule(".md-legend-l")).toContain("white-space:nowrap")
  const html = M.mdGroupChartHtml(det({ groups: [{ id: "g1", name: "testing".padEnd(60, "g") }], testCases: [{ id: "t", groupId: "g1" }] }))
  expect(html).toContain("testinggg")   // the name is still rendered in full; CSS does the cutting
})

test("the module page has no breadcrumb trail: the back link already says where it goes", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function headActsHtml("))
  expect(src).toContain("crumbs([], { to: { asp: 'list' }, label: 'Back to Modules' })")
  expect(src).not.toContain("navLink({ asp: 'list' }, 'Modules')")
  // an empty trail must not leave its margin behind
  expect(rule(".asp-crumbs:empty")).toContain("display:none")
  expect(rule(".asp-crumbs:empty")).toContain("margin:0")
})
test("the list page keeps its AUTOSIMS eyebrow, and the test case page keeps its trail", () => {
  expect(js).toContain("crumbs(['<span>AUTOSIMS</span>'])")
  expect(js).toContain("navLink({ asp: p.id, tab: 'test-cases' }, 'Test Cases')")   // test case detail, untouched
})

test("the shell's own page heading is hidden on the AutoSims view, and only there", () => {
  const r = CSS.find((x) => x.startsWith('body[data-view="autosims"] .content>.head'))!
  expect(r).toContain("display:none")
  // scoped to this view: every other one keeps the shared header
  expect(CSS.filter((x) => x.includes(".content>.head") && !x.includes('data-view="autosims"'))).toEqual([])
  // and it does not reach the module's own heading, which is nested far deeper
  expect(r).not.toContain("#aspRoot")
})
test("hiding the heading does not touch the browser tab title", () => {
  // applyDocTitle still runs for this view; only the on-page block is hidden, in CSS.
  expect(js).not.toContain("applyDocTitle")
  expect(js).not.toContain("VIEW_TITLES")
})

// ── Groups & Test Cases: grouped view vs flat table ──────────────────────────────────────────
// These helpers read module-scope state (cur, tcState), so they are driven through a sandbox
// rather than the shared extractor above.
const tcSandbox = (cur: any, tcState: any, sel: Record<string, boolean> = {}) => {
  const names = ["tcGroupMatches", "tcFiltered", "tcGroupsOf", "tcGroupSummary", "tcGroupedHtml", "tcFlatHtml", "tcTableHtml",
    "tcCode", "tcCatKey", "tcHostOf", "tcEnvLabel", "tcEnvLine", "tcPassRate", "tcRateCellHtml", "tcCredCellHtml"]
  const src = ["var TC_PAGE = 20;", decl("var TC_CATS = ", "[", "]"), decl("var IC = {"), decl("function mbSvg("), decl("function tcRowMenuHtml("),
    `var tcSel = ${JSON.stringify(sel)}`, "function groupName(id){return (cur.groups.find(g=>g.id===id)||{}).name||''}",
    decl("function tcSelBarHtml("), decl("function tcSelected("), decl("function tcCsv("), decl("function ago("),
    decl("function credOf("),
    ...names.map((n) => decl("function " + n + "("))].join("\n")
  return new Function("esc", "fmtDate", "navLink", "ui", "cur", "tcState", "CATEGORY", "tcDateCutoff", "tcCustomDateRange", "categoryLabel", "pager",
    src + "; return Object.assign({tcSelBarHtml,tcSelected,tcCsv},{" + names.join(",") + "})")(esc, fmtDate, navLink, () => "", cur, tcState,
    { functional: "Functional" }, () => null, () => null, () => "Functional", () => "<nav></nav>") as any
}
const tc = (id: string, groupId: string | null, trails = 1) => ({ id, name: "Case " + id, description: "", groupId,
  status: "active", category: "functional", startUrl: "https://x.test/" + id, trailCount: trails,
  requirementId: null, testAccountId: null, createdAt: 1, updatedAt: 1,
  seq: 0, runsFinished: 0, runsPassed: 0, lastRunAt: null })
const tcCur = (testCases: any[], groups: any[] = [{ id: "g1", name: "Checkout" }, { id: "g2", name: "Auth" }]) =>
  ({ project: { id: "asp_x" }, projectId: "p", groups, testCases, accounts: [] })
const tcSt = (o: any = {}) => ({ q: "", group: "all", status: "all", category: "all", date: "all", customDate: "", page: 1, view: "grouped", collapsed: {}, ...o })

// ── the search box searches groups too, as it says it does ──────────────────────────────────
test("searching a group's name returns that group's test cases", () => {
  // The box says "Search test cases or groups…". It used to match only a test case's own name
  // and description, so typing a group's name returned nothing at all.
  const rows = [tc("a", "g1"), tc("b", "g1"), tc("c", "g2"), tc("d", null)]
  const T = tcSandbox(tcCur(rows), tcSt({ q: "Checkout" }))
  expect(T.tcFiltered().map((t: any) => t.id)).toEqual(["a", "b"])
  expect(T.tcGroupsOf(T.tcFiltered()).map((g: any) => [g.name, g.rows.length])).toEqual([["Checkout", 2]])
})
test("the group search is case-insensitive and matches part of the name", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g2")]), tcSt({ q: "CHECK" }))
  expect(T.tcFiltered().map((t: any) => t.id)).toEqual(["a"])
})
test("'Ungrouped' is a label on screen, so it is searchable like any other section", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", null)]), tcSt({ q: "ungrouped" }))
  expect(T.tcFiltered().map((t: any) => t.id)).toEqual(["b"])
})
test("a test case still matches on its own name, and a miss is still a miss", () => {
  const rows = [tc("a", "g1"), tc("b", "g2")]
  expect(tcSandbox(tcCur(rows), tcSt({ q: "Case b" })).tcFiltered().map((t: any) => t.id)).toEqual(["b"])
  expect(tcSandbox(tcCur(rows), tcSt({ q: "nothing here" })).tcFiltered()).toEqual([])
})
test("the group filter still narrows a group-name search, rather than being overridden by it", () => {
  // Searching "Checkout" matches g1; the dropdown pinned to g2 must still win and show nothing.
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("c", "g2")]), tcSt({ q: "Checkout", group: "g2" }))
  expect(T.tcFiltered()).toEqual([])
})
test("a missing description no longer makes 'undefined' match every test case", () => {
  // `t.name + ' ' + t.description` stringified a null description to "undefined".
  const rows = [{ ...tc("a", "g1"), description: null }, { ...tc("b", "g2"), description: undefined }]
  expect(tcSandbox(tcCur(rows), tcSt({ q: "undefined" })).tcFiltered()).toEqual([])
  expect(tcSandbox(tcCur([{ ...tc("a", "g1"), description: "pays by card" }]), tcSt({ q: "by card" }))
    .tcFiltered().map((t: any) => t.id)).toEqual(["a"])   // a real description still matches
})
test("a group whose id collides with an Object property does not match every query", () => {
  // The match set is keyed by group ID. On a plain {} the lookup walks the prototype, so a
  // group id of "constructor" would come back truthy for every query and show its rows always.
  const T = tcSandbox(tcCur([tc("a", "constructor")], [{ id: "constructor", name: "Checkout" }]), tcSt({ q: "zzz" }))
  expect(T.tcFiltered()).toEqual([])
})

test("grouped view splits the test cases into their groups, ungrouped last", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", null), tc("c", "g2"), tc("d", "g1")]), tcSt())
  expect(T.tcGroupsOf(T.tcFiltered()).map((g: any) => [g.name, g.rows.length]))
    .toEqual([["Checkout", 2], ["Auth", 1], ["Ungrouped", 1]])
})
test("a group the filters emptied is left out — an empty section says nothing", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  expect(T.tcGroupsOf(T.tcFiltered()).map((g: any) => g.name)).toEqual(["Checkout"])
})
test("no ungrouped section when every test case has a group", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g2")]), tcSt())
  expect(T.tcGroupsOf(T.tcFiltered()).some((g: any) => g.name === "Ungrouped")).toBe(false)
})
test("each section head counts its own test cases and their AutoSims", () => {
  const T = tcSandbox(tcCur([tc("a", "g1", 3), tc("b", "g1", 4)]), tcSt())
  expect(T.tcGroupSummary(T.tcGroupsOf(T.tcFiltered())[0])).toBe("2 test cases \u00b7 7 AutoSims")
  const one = tcSandbox(tcCur([tc("a", "g1", 1)]), tcSt())
  expect(one.tcGroupSummary(one.tcGroupsOf(one.tcFiltered())[0])).toBe("1 test case \u00b7 1 AutoSim")
})
test("both views show the same test cases: the toggle changes shape, never content", () => {
  const rows = [tc("a", "g1"), tc("b", null), tc("c", "g2")]
  const T = tcSandbox(tcCur(rows), tcSt())
  const inGroups = T.tcGroupsOf(T.tcFiltered()).reduce((n: number, g: any) => n + g.rows.length, 0)
  expect(inGroups).toBe(T.tcFiltered().length)
})
test("the Group column appears in the flat table and not inside a group section", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  expect(T.tcTableHtml(T.tcFiltered(), true)).toContain("<th>Group</th>")
  expect(T.tcTableHtml(T.tcFiltered(), false)).not.toContain("<th>Group</th>")
  // and the move-to-group control goes with it, so a row never offers it twice
  expect(T.tcTableHtml(T.tcFiltered(), true)).toContain("data-move=")
  expect(T.tcTableHtml(T.tcFiltered(), false)).not.toContain("data-move=")
})
test("a section is foldable, and a shut one renders no rows at all", () => {
  const rows = [tc("a", "g1"), tc("b", "g1")]
  const open = tcSandbox(tcCur(rows), tcSt())
  expect(open.tcGroupedHtml(open.tcFiltered())).toContain('aria-expanded="true"')
  const shut = tcSandbox(tcCur(rows), tcSt({ collapsed: { g1: true } }))
  const html = shut.tcGroupedHtml(shut.tcFiltered())
  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain("is-shut")
  expect(html).not.toContain("<tbody>")      // shut means not rendered, not merely hidden
  expect(html).toContain("2 test cases")     // the head still reports what is inside
})
test("one huge group is capped, with a way through to the rest", () => {
  const many = Array.from({ length: 26 }, (_, i) => tc("t" + i, "g1"))
  const T = tcSandbox(tcCur(many), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect((html.match(/<tr><td/g) || []).length).toBe(20)     // TC_PAGE body rows, not 26
  expect(html).toContain("Showing 20 of 26")
  expect(html).toContain('data-tc-all="g1"')                 // hands off to the flat view, filtered
})
test("a group small enough to fit shows no 'view all' line", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  expect(T.tcGroupedHtml(T.tcFiltered())).not.toContain("tc-more")
})
test("the flat view paginates where the grouped view sections", () => {
  const many = Array.from({ length: 45 }, (_, i) => tc("t" + i, null))
  const T = tcSandbox(tcCur(many), tcSt({ view: "flat" }))
  const html = T.tcFlatHtml(T.tcFiltered())
  expect((html.match(/<tr><td/g) || []).length).toBe(20)
  expect(html).toContain("<nav></nav>")   // the pager
})
test("a group named with HTML cannot break out of its section head", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")], [{ id: "g1", name: '<img src=x onerror=alert(1)>' }]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect(html).not.toContain("<img src=x")
  expect(html).toContain("&lt;img src=x")
})
test("the view toggle is wired to both layouts and is remembered", () => {
  expect(js).toContain("var TC_VIEW_KEY = 'klav.testcases.view'")
  expect(js).toContain("tcState.view === 'grouped' ? tcGroupedHtml(rows) : tcFlatHtml(rows)")
  expect(js).toContain("data-tc-view=")
  expect(js).toContain("localStorage.setItem(TC_VIEW_KEY, tcState.view)")
})
test("Collapse all folds every section, and folds back open when they are all shut", () => {
  const src = js.slice(js.indexOf("if ($('aspTcCollapse'))"), js.indexOf("drawTcRows()\n  }"))
  expect(src).toContain("var anyOpen = tcGroupsOf(tcFiltered()).some")
  expect(src).toContain("tcState.collapsed[g.key] = anyOpen")   // all shut → anyOpen false → all reopen
})

// ── the group cards are gone; what they owned is not ─────────────────────────────────────────
test("the grid of group cards is gone: the grouped view already lists every group", () => {
  expect(js).not.toContain("function drawGroups(")
  expect(js).not.toContain("aspTabG")
  expect(js).toContain("function drawWork() { drawTestCases('aspTab') }")
})
test("creating a group survives, as a header action on the Groups & Test Cases tab", () => {
  const src = js.slice(js.indexOf("function headActsHtml("), js.indexOf("function bindHeadActs("))
  expect(src).toContain("normTab(tab) === WORK_TAB")
  expect(src).toContain("aspGAdd")
  expect(src).toContain("New group")
  expect(src).toContain("New Test case")
  // the whole binding, not just the call: `if (false) … groupForm(null)` would satisfy the call alone
  const bind = js.slice(js.indexOf("function bindHeadActs("), js.indexOf("function switchTab("))
  expect(bind).toContain("if ($('aspGAdd')) $('aspGAdd').onclick = function () { groupForm(null) }")
  expect(bind).toContain("if ($('aspTcAddHead')) $('aspTcAddHead').onclick = function () { openTestCaseWizard() }")
})
test("editing and deleting a group survive, on that group's own section head", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect(html).toContain('data-gedit="g1"')
  expect(html).toContain('data-gdel="g1"')
  expect(js).toContain("groupForm(groupOf(b.dataset.gedit))")
  expect(js).toContain("groupDelete(groupOf(b.dataset.gdel))")
})
test("Ungrouped offers neither: it is not a real group", () => {
  const T = tcSandbox(tcCur([tc("a", null)], []), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect(html).toContain("Ungrouped")
  expect(html).not.toContain("data-gedit")
  expect(html).not.toContain("data-gdel")
})
test("deleting a group still warns what happens to its test cases, and deletes none of them", () => {
  const src = js.slice(js.indexOf("function groupDelete("), js.indexOf("function credLabel("))
  expect(src).toContain("will become ungrouped")
  expect(src).toContain("No test cases or AutoSims are deleted")
  expect(src).toContain("plural(groupCount(g.id), 'test case')")
})

// ── a very long module description ───────────────────────────────────────────────────────────
test("the header shows two lines of the description, however long it is", () => {
  // Someone can paste a whole document into the description; unclamped it pushes the tabs and the
  // rest of the page off the screen.
  const r = rule(".md-head .lead")
  expect(r).toContain("-webkit-line-clamp:2")
  expect(r).toContain("overflow:hidden")
})
test("the full description is still reachable: on hover, and in Module Details", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function headActsHtml("))
  expect(src).toContain(`'<p class="lead" title="' + esc(p.description) + '">' + esc(p.description) + '</p>'`)
  // Module Details carries it in full, uncut
  const long = "x".repeat(4000)
  expect(M.mdDetailsHtml({ name: "n", description: long, createdAt: 1, updatedAt: 1, createdBy: null })).toContain(long)
})
test("Module Details scrolls a huge description instead of stretching its panel", () => {
  // The chart beside it shares the row height, so an unbounded value would stretch both.
  expect(rule(".md-kv dd")).toContain("max-height:150px")
  expect(rule(".md-kv dd")).toContain("overflow-y:auto")
})
test("the header tooltip escapes the description: it is user text in an attribute", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function headActsHtml("))
  const lead = src.slice(src.indexOf("p.description ?"), src.indexOf("</p>"))
  expect((lead.match(/esc\(p\.description\)/g) || []).length).toBe(2)   // attribute AND body
})

// ── the row overflow menu ────────────────────────────────────────────────────────────────────
test("the row's actions move into one menu, and none of them is lost", () => {
  const html = M.tcRowMenuHtml({ id: "t1", name: "Case" })
  for (const a of ["data-topen", "data-tedit", "data-tdel"]) expect(html).toContain(a)
  expect(html).toContain('aria-haspopup="menu"')
  expect(html).toContain('role="menu"')
  expect((html.match(/role="menuitem"/g) || []).length).toBe(3)
  expect(html).toContain("hidden")   // shut until asked for
})
test("the row no longer carries a bar of icon buttons", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const row = T.tcTableHtml(T.tcFiltered(), false)
  expect(row).toContain("tc-menu")
  expect((row.match(/asp-ibtn/g) || []).length).toBe(1)   // the menu trigger only
})
test("the menu is wired: opens, closes on an outside click, and Escape shuts it", () => {
  const src = js.slice(js.indexOf("function bindTcMenus("), js.indexOf("function bindTcRows("))
  // the live call, not a commented-out one: only one menu may be open at a time
  expect(src).toMatch(/\n\s*tcMenuCloseAll\(m\)/)
  expect(src).toContain("aria-expanded")
  expect(src).toContain("e.key === 'Escape'")
  expect(js).toContain("if (!e.target.closest || !e.target.closest('#aspRoot [data-tc-menu]')) tcMenuCloseAll(null)")
})
test("a test case named with HTML cannot break out of the menu's labels", () => {
  const html = M.tcRowMenuHtml({ id: "t1", name: '"><img src=x onerror=alert(1)>' })
  expect(html).not.toContain("<img src=x")
  expect(html).toContain("&lt;img src=x")
})
test("the Groups & Test Cases tab is one card holding its controls and its list", () => {
  expect(js).toContain('<div class="md-panel tc-panel"><div class="toolbar tc-bar">')
  expect(rule(".tc-panel")).toContain("padding:16px")
  expect(rule(".tc-bar")).toContain("align-items:center")
})

// ── the test case toolbar ────────────────────────────────────────────────────────────────────
const tcBar = () => js.slice(js.indexOf("function drawTestCases("), js.indexOf("<div id=\"aspTcList\">"))

test("the bar carries search, groups, the view toggle, status, a date filter and Collapse all", () => {
  const bar = tcBar()
  for (const bit of ["aspTq", "'tcgroup'", "data-tc-view", "'tcstatus'", "tcDateFieldHtml()", "aspTcCollapse"]) {
    expect(bar).toContain(bit)
  }
  expect(bar).not.toContain(">Authenticated")   // not rendered as a control (it is only named in a comment)
})
test("what is left over is behind the menu, not dropped", () => {
  const bar = tcBar()
  const menu = bar.slice(bar.indexOf('class="tc-menu-pop tc-filters"'))
  for (const bit of ["'tccat'", "'tcwhen'", "aspTcExtract"]) expect(menu).toContain(bit)
  // and they are still wired to the same state they always were
  expect(js).toContain("bindDropdown('tccat', function (v) { tcState.category = v;")
  expect(js).toContain("$('aspTcExtract').onclick = function () { uxOpen() }")
})
test("the menu badge counts only the filters you cannot see", () => {
  const src = js.slice(js.indexOf("function tcExtraFilterCount("), js.indexOf("function drawTestCases("))
  expect(src).toContain("tcState.category !== 'all'")
  expect(src).toContain("tcState.date !== 'all'")
  expect(src).not.toContain("tcState.status")      // status is on the bar, in plain sight
  expect(src).not.toContain("tcState.customDate")  // so is the exact date
})
test("the toolbar menu is wired too, not just the row menus", () => {
  // bindTcMenus used to scan only #aspTcList, which left the toolbar's button dead.
  const src = js.slice(js.indexOf("function bindTcMenus("), js.indexOf("function bindTcRows("))
  expect(src).toContain("document.querySelectorAll('#aspRoot [data-tc-menu]')")
  expect(src).not.toContain("$('aspTcList').querySelectorAll('[data-tc-menu]')")
  expect(src).toContain("data-tc-bound")   // and cannot double-bind on a row redraw
})
test("the search is the same width in both views, which a flexible one could never be", () => {
  // Grouped View carries an extra "Collapse all"; a flex search absorbs the leftover space, so it
  // came out ~115px narrower there. Pinned, because it is the control people compare across views.
  expect(rule(".tc-bar input[type=search]")).toContain("flex:0 0 272px")
  expect(rule(".tc-bar input[type=search]")).not.toContain("flex:1 1 1")
})
test("the controls take the leftover space, so the bar never ends in a gap", () => {
  // With the search pinned, the slack has to land somewhere. Spread across the controls it
  // reads as layout; collected at the end of the bar it reads as a hole — which is how it looked.
  // It is now one rule over all of them, because they also have to come out equal to each other.
  expect(rule(".tc-bar>.mb-dd,#aspRoot .tc-bar>.tc-date,#aspRoot .tc-bar>.btn")).toContain("flex:1 1 120px")
  expect(rule(".tc-bar .mb-dd .mb-dd-btn")).toContain("width:100%")
  // nothing pushes the overflow button away from the controls any more
  expect(CSS.filter((r: string) => r.includes(".tc-bar") && r.includes("margin-left:auto"))).toEqual([])
})
test("the bar wraps on what fits, not on a guessed viewport width", () => {
  // The bar is narrower than the window, so a max-width media query wrapped at the wrong moment.
  expect(rule(".tc-bar")).toContain("flex-wrap:wrap")
  expect(CSS.some((r: string) => r.includes("@media") && r.includes("1140px"))).toBe(false)
  // on a phone the search still takes the whole first line
  expect(CSS.some((r: string) => r.startsWith("@media (max-width:620px)") && r.includes("flex:1 1 100%"))).toBe(true)
})

// ── styled dropdowns and a calendar of our own ───────────────────────────────────────────────
test("no native select or date input is left on the test case bar", () => {
  // The OS renders both, and no stylesheet can reach them — they always look like another product.
  const bar = tcBar()
  expect(bar).not.toContain("<select")
  expect(bar).not.toContain('type="date"')
  expect(bar).toContain("mbDropdownHtml('tcgroup'")
  expect(bar).toContain("mbDropdownHtml('tcstatus'")
  expect(bar).toContain("mbDropdownHtml('tccat'")
  expect(bar).toContain("mbDropdownHtml('tcwhen'")
})
test("the group list is searchable; the short fixed lists are not", () => {
  const bar = tcBar()
  expect(bar).toContain("searchPlaceholder: 'Search groups'")
  for (const k of ["'tcstatus'", "'tccat'", "'tcwhen'"]) {
    const call = bar.slice(bar.indexOf("mbDropdownHtml(" + k))
    expect(call.slice(0, call.indexOf("\n"))).toContain("search: false")
  }
})
test("the status, category and created lists carry the same options as before", () => {
  const S = new Function(decl("var TC_STATUS_OPTS = [", "[", "]") + "; return TC_STATUS_OPTS")()
  expect(S.map((o: any) => o.value)).toEqual(["all", "active", "draft", "archived"])
  const W = new Function(decl("var TC_WHEN_OPTS = [", "[", "]") + "; return TC_WHEN_OPTS")()
  expect(W.map((o: any) => o.value)).toEqual(["all", "today", "7d", "30d"])
})
test("the calendar is ours: a month grid, not the operating system's picker", () => {
  expect(js).toContain("function tcCalHtml(")
  expect(js).toContain("data-cal-pick=")
  expect(js).toContain("data-cal-step=")
  expect(js).toContain("data-cal-clear")
  expect(js).toContain("data-cal-today")
  expect(rule(".tc-cal-d.is-on")).toContain("background:var(--indigo)")
})
test("a future date cannot be chosen, and today is marked", () => {
  const src = js.slice(js.indexOf("function tcCalHtml("), js.indexOf("function tcDateRefresh("))
  expect(src).toContain("var future = c.iso > todayIso")
  expect(src).toContain("(future ? ' disabled' : '')")
  expect(src).toContain("is-today")
})
test("picking a date clears the relative-date filter, and vice versa — only one can be in effect", () => {
  const pick = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-pick]')"), js.indexOf("pop.querySelector('[data-cal-clear]')"))
  expect(pick).toContain("tcState.date = 'all'")
  expect(js).toContain("tcState.date = v; tcState.customDate = ''")
})
test("the date button says which date is in effect", () => {
  const L = new Function(decl("var TC_MONTHS = [", "[", "]") + "\n" + decl("function tcDateLabel(") + "; return tcDateLabel")()
  expect(L("2026-12-22")).toBe("22 Dec 2026")
  expect(L("")).toBe("Any date")
  expect(L(null)).toBe("Any date")
})
test("the badge is refreshed in place when a hidden filter changes", () => {
  // drawTcRows redraws only the list, so the toolbar's badge has to be updated by hand.
  expect(js).toContain("function tcSyncMoreBadge(")
  expect(js).toContain("ddSetValue('tccat', tcCategoryOpts(), v); tcSyncMoreBadge()")
})

// ── selection ────────────────────────────────────────────────────────────────────────────────
test("every row has a checkbox, and each table has one to select all it shows", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g1")]), tcSt())
  const html = T.tcTableHtml(T.tcFiltered(), false)
  expect((html.match(/data-tc-pick="/g) || []).length).toBe(2)
  expect(html).toContain('data-tc-pickall="a,b"')   // the select-all knows exactly what it covers
})
test("a selected row is checked and tinted, so the selection is visible without the bar", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g1")]), tcSt(), { a: true })
  const html = T.tcTableHtml(T.tcFiltered(), false)
  expect(html).toContain('<tr class="is-sel">')
  expect((html.match(/<tr class="is-sel">/g) || []).length).toBe(1)
  expect(rule("tr.is-sel>td")).toContain("background:rgba(99,102,241")
})
test("select-all is only pre-checked when every shown row is already selected", () => {
  const some = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g1")]), tcSt(), { a: true })
  expect(some.tcTableHtml(some.tcFiltered(), false)).not.toContain('aria-label="Select all shown" checked')
  const all = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g1")]), tcSt(), { a: true, b: true })
  expect(all.tcTableHtml(all.tcFiltered(), false)).toContain('aria-label="Select all shown" checked')
})
test("the selection only ever covers test cases the filters still show", () => {
  // Select two, then filter one away: the action must not reach the one off screen.
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g2")]), tcSt({ group: "g1" }), { a: true, b: true })
  expect(T.tcSelected(T.tcFiltered()).map((t: any) => t.id)).toEqual(["a"])
})
test("the bar appears only when something is selected, and counts it", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  expect(T.tcSelBarHtml(0)).toBe("")
  expect(text(T.tcSelBarHtml(1))).toContain("1 test case selected")
  expect(text(T.tcSelBarHtml(4))).toContain("4 test cases selected")
})
test("the bar offers only actions with an API behind them — no bulk Run", () => {
  // Runs are serialised per workspace (the single-run path already 409s on a second), so a bulk
  // Run would mostly fail. It needs a queue, not a button.
  const html = M.tcSelBarHtml ? M.tcSelBarHtml(2) : tcSandbox(tcCur([]), tcSt()).tcSelBarHtml(2)
  for (const a of ["data-sel-move", "data-sel-status", "data-sel-csv", "data-sel-del", "data-sel-none"]) {
    expect(html).toContain(a)
  }
  expect(html).not.toContain("data-sel-run")
  expect(text(html)).not.toContain("Run")
})
test("each bulk action is wired to the API the single-row action already uses", () => {
  const src = js.slice(js.indexOf("function bindTcSelection("), js.indexOf("function tcCsv("))
  expect(src).toContain("moveTestCase(t, v.group_id)")
  expect(src).toContain("'/test-cases/' + encodeURIComponent(t.id), { status: v.status }")
  expect(src).toContain("api('DELETE', '/api/autosim-projects/'")
  // a half-finished bulk action has to say which half
  expect(src).toContain("failed.push(")
  expect(src).toContain("done + ' of ' + picked.length")
})
test("every group header offers Add test case, Ungrouped included", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", null)]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect(html).toContain('data-tc-add="g1"')
  expect(html).toContain('data-tc-add=""')          // Ungrouped: the wizard opens with no group
  expect((html.match(/data-tc-add=/g) || []).length).toBe(2)
})
test("CSV quotes every value, so a comma or quote in a name cannot shift the columns", () => {
  const T = tcSandbox(tcCur([{ ...tc("a", "g1"), name: 'Bad, "name"' }]), tcSt())
  const csv = T.tcCsv(T.tcFiltered())
  const [head, row] = csv.split("\r\n")
  expect(head).toBe('"Name","Group","Status","Category","Start URL","AutoSims","Created","Updated"')
  expect(row).toContain('"Bad, ""name"""')
  expect(row.split('","').length).toBe(8)   // still eight columns
})

test("the view toggle carries an icon per layout, as the design has it", () => {
  const bar = tcBar()
  expect(bar).toContain("['grouped', 'Grouped View', IC.grouped]")
  expect(bar).toContain("['flat', 'Flat Table View', IC.flat]")
  expect(bar).toContain("mbSvg(v[2], 14)")
  expect(M.IC.grouped).toBeTruthy()
  expect(M.IC.flat).toBeTruthy()
})
test("the group filter follows the view toggle, not the search", () => {
  const bar = tcBar()
  expect(bar.indexOf("mb-seg tc-seg")).toBeLessThan(bar.indexOf("mbDropdownHtml('tcgroup'"))
  expect(bar.indexOf("aspTq")).toBeLessThan(bar.indexOf("mb-seg tc-seg"))
})

test("each tab carries the design's own glyph, and the label matches its casing", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function headActsHtml("))
  expect(src).toContain("IC.grid")     // Overview: a four-pane dashboard, not the copy/layers mark
  expect(src).toContain("IC.key")      // Credentials: a key, not a padlock
  expect(src).toContain("IC.folder")
  expect(src).toContain("'Groups & Test cases'")   // lower-case c, as the design writes it
  expect(src).not.toContain("'Groups & Test Cases'")
  // the glyphs exist and are distinct from the ones they replaced
  expect(M.IC.grid).toBeTruthy()
  expect(M.IC.key).toBeTruthy()
  expect(M.IC.grid).not.toBe(M.IC.modules)
  expect(M.IC.key).not.toBe(M.IC.lock)
})


// ── the list's columns, as the Figma lays them out ──────────────────────────────────────────
test("the list heads the six design columns, in order", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const head = T.tcTableHtml(T.tcFiltered(), false)
  const ths = [...head.matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => m[1]).filter(Boolean)
  expect(ths).toEqual(["Test case &amp; ID", "Start URL &amp; environment", "Login credentials",
    "Status", "AutoSims pass rate", "Actions / Run"])
})
test("the name owns the first line; the id and its chips are one meta line beneath", () => {
  const T = tcSandbox(tcCur([{ ...tc("a", "g1"), seq: 7, requirementId: "req_1" }]), tcSt())
  const html = T.tcTableHtml(T.tcFiltered(), false)
  const cell = html.slice(html.indexOf('class="tc-c-name"'), html.indexOf('class="tc-c-url"'))
  // Name alone on line one: a chip sharing it pushed a wrapping name around and read as clutter.
  const nameRow = cell.slice(cell.indexOf("tc-name-row"), cell.indexOf("tc-meta"))
  expect(nameRow).toContain("Case a")
  expect(nameRow).not.toContain("tc-cat")
  expect(nameRow).not.toContain("asp-ai")
  // Line two, in order: id, then category, then the AI badge.
  const meta = cell.slice(cell.indexOf("tc-meta"))
  expect(meta).toContain("#TC-007")
  expect(meta).toContain("Functional")
  expect(meta).toContain("asp-ai")
  expect(meta.indexOf("#TC-007")).toBeLessThan(meta.indexOf("tc-cat"))
  expect(meta.indexOf("tc-cat")).toBeLessThan(meta.indexOf("asp-ai"))
  expect(rule(".tc-meta")).toContain("display:flex")
})
test("each category has its own tint, and an unknown one cannot emit a dead class", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  for (const c of ["functional", "smoke", "regression", "api"]) {
    expect(T.tcCatKey(c)).toBe(c)
    expect(rule(".tc-cat-" + c)).toContain("background:")      // every category is actually styled
  }
  expect(T.tcCatKey("made-up")).toBe("functional")
  expect(T.tcCatKey(undefined)).toBe("functional")
  // The four tints must differ, or the colour is not telling anyone anything.
  const tints = ["functional", "smoke", "regression", "api"].map((c) => rule(".tc-cat-" + c))
  expect(new Set(tints).size).toBe(4)
})
test("in the meta line the AI badge is as quiet as the chip beside it, not the headline badge", () => {
  // .asp-ai is a solid gradient pill, which is right on the detail page's H1 and far too loud
  // in a row of small grey meta. Scoped override, so the headline badge is untouched.
  expect(rule(".tc-meta .asp-ai")).toContain("border-radius:4px")
  expect(rule(".tc-meta .asp-ai")).not.toContain("linear-gradient")
  expect(rule(".asp-ai")).toContain("linear-gradient")        // the headline badge keeps it
})
test("the URL cell carries the environment the host names, and nothing when it names none", () => {
  const T = tcSandbox(tcCur([{ ...tc("a", "g1"), startUrl: "https://qa2.px4app.com/x" }]), tcSt())
  expect(T.tcEnvLine({ startUrl: "https://qa2.px4app.com/x" })).toBe("QA \u00b7 qa2.px4app.com")
  expect(T.tcEnvLine({ startUrl: "https://staging.quantana.com.au/y" })).toBe("Staging \u00b7 staging.quantana.com.au")
  expect(T.tcEnvLine({ startUrl: "http://localhost:3000/z" })).toBe("Local \u00b7 localhost")
  // An unrecognised host gets the host alone. Calling it "Production" would be a guess, and a
  // wrong one would tell someone they are pointed at prod when they are not.
  expect(T.tcEnvLine({ startUrl: "https://app.acme.io/z" })).toBe("app.acme.io")
  expect(T.tcEnvLabel("app.acme.io")).toBe("")
  expect(T.tcEnvLine({ startUrl: "not a url" })).toBe("")
  expect(T.tcTableHtml(T.tcFiltered(), false)).toContain("QA \u00b7 qa2.px4app.com")
})
test("a missing start URL still says so, rather than showing an empty environment", () => {
  const T = tcSandbox(tcCur([{ ...tc("a", "g1"), startUrl: null }]), tcSt())
  const html = T.tcTableHtml(T.tcFiltered(), false)
  expect(html).toContain("Not set")
  expect(html).not.toContain('class="tc-env"')
})
test("pass rate is passed over finished, and never-run is words rather than nought per cent", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  expect(T.tcPassRate({ runsFinished: 25, runsPassed: 24 })).toMatchObject({ pct: 96, tone: "good" })
  expect(T.tcPassRate({ runsFinished: 20, runsPassed: 15 })).toMatchObject({ pct: 75, tone: "warn" })
  expect(T.tcPassRate({ runsFinished: 16, runsPassed: 8 })).toMatchObject({ pct: 50, tone: "bad" })
  // The whole point: nobody running a test case is not the same as it failing.
  expect(T.tcPassRate({ runsFinished: 0, runsPassed: 0 })).toBe(null)
  expect(T.tcRateCellHtml({ runsFinished: 0, runsPassed: 0, trailCount: 2 })).toContain("Not run yet")
  expect(T.tcRateCellHtml({ runsFinished: 0, runsPassed: 0, trailCount: 0 })).toContain("No AutoSims")
  expect(T.tcRateCellHtml({ runsFinished: 0, runsPassed: 0, trailCount: 0 })).not.toContain("0%")
})
test("the pass-rate bar is as wide as the rate it reports", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const cell = T.tcRateCellHtml({ runsFinished: 25, runsPassed: 24, trailCount: 1 })
  expect(cell).toContain("96% pass")
  expect(cell).toContain('style="width:96%"')      // the bar cannot drift from the number
  expect(cell).toContain("24/25 runs")
  expect(cell).toContain("tcr-good")
})
test("the credentials cell says which kind of login, or that there is none", () => {
  const withCred = (acc: any, shape: string) => {
    const cur = { ...tcCur([{ ...tc("a", "g1"), testAccountId: acc }]), accounts: [
      { id: "ac1", name: "staging_qa", displayName: "Staging QA", authShape: shape }] }
    return tcSandbox(cur, tcSt()).tcCredCellHtml({ testAccountId: acc })
  }
  expect(withCred("ac1", "password")).toContain("Staging QA")
  expect(withCred("ac1", "password")).toContain("(Encrypted)")   // a stored secret says so
  expect(withCred("ac1", "otp")).toContain("Staging QA")
  expect(withCred("ac1", "otp")).not.toContain("(Encrypted)")    // a one-time code is not stored
  expect(withCred(null, "password")).toContain("None (Public)")
})
test("the last column is the run: when it last ran, a play button, then the menu", () => {
  const T = tcSandbox(tcCur([{ ...tc("a", "g1"), lastRunAt: Date.now() - 16 * 60000 }]), tcSt())
  const html = T.tcTableHtml(T.tcFiltered(), false)
  const cell = html.slice(html.indexOf("tc-run-acts"))
  expect(cell).toContain("16 min ago")
  expect(cell.indexOf("tc-lastrun")).toBeLessThan(cell.indexOf("data-tc-play"))
  expect(cell.indexOf("data-tc-play")).toBeLessThan(cell.indexOf("data-tc-menu"))
  // never run: an em dash, not a date and not "just now"
  const never = tcSandbox(tcCur([tc("b", "g1")]), tcSt())
  expect(never.tcTableHtml(never.tcFiltered(), false)).toContain(">\u2014<")
})
test("the row's play button is a placeholder too, and does not call the API", () => {
  const src = js.slice(js.indexOf("host.querySelectorAll('[data-tc-play]')"), js.indexOf("host.querySelectorAll('[data-tc-run]')"))
  expect(src).toContain("toast(")
  expect(src).not.toContain("api(")
})
test("the flat view's Group picker is capped, so the row menu is never pushed off the edge", () => {
  // Measured at 1400px: uncapped, the select sized to its longest group name and the table
  // overflowed by 47px, clipping the overflow menu. Capped, the overflow is 0.
  expect(rule(".tc-table select[data-move]")).toContain("max-width:150px")
})
test("created and updated are still reachable now that their columns are gone", () => {
  const T = tcSandbox(tcCur([{ ...tc("a", "g1"), seq: 3, createdAt: Date.parse("2026-11-26"), updatedAt: Date.parse("2026-12-20") }]), tcSt())
  const html = T.tcTableHtml(T.tcFiltered(), false)
  expect(html).toContain('title="Created ')
  expect(html).toContain("Updated ")
  expect(html).not.toContain("<th>Created</th>")
})

// ── wiring: every data-tc-* the markup emits must actually be bound ─────────────────────────
test("every data-tc-* hook the markup renders has a handler bound to that same name", () => {
  // "View all in this group" was dead because the markup emitted data-tc-all while the handler
  // bound [data-tc-more]. Nothing failed — the button simply did nothing. This compares the two
  // sets so the next rename that only lands on one side is caught here instead of in the UI.
  const emitted = new Set([...js.matchAll(/data-(tc-[a-z]+)="/g)].map((m) => m[1]))
  const bound = new Set([...js.matchAll(/\[data-(tc-[a-z]+)\]/g)].map((m) => m[1]))
  const unbound = [...emitted].filter((a) => !bound.has(a)).sort()
  expect(unbound).toEqual([])
  expect(emitted.has("tc-all")).toBe(true)     // the one that was broken
  expect(bound.has("tc-all")).toBe(true)
})
test("View all in this group switches to the flat view, filtered to that group", () => {
  const src = js.slice(js.indexOf("querySelectorAll('[data-tc-all]')"), js.indexOf("querySelectorAll('[data-move]')"))
  expect(src).toContain("getAttribute('data-tc-all')")
  expect(src).toContain("tcState.view = 'flat'")
  expect(src).toContain("tcState.page = 1")
  expect(src).toContain("drawTestCases(")
  expect(src).not.toContain("data-tc-more")
})
test("the Ungrouped section's 'view all' filters to ungrouped, not to a group that does not exist", () => {
  const T = tcSandbox(tcCur(Array.from({ length: 25 }, (_, i) => tc("u" + i, null))), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect(html).toContain('data-tc-all="none"')    // 'none' is what tcFiltered reads for ungrouped
})

// ── the toolbar: one equal set of controls ──────────────────────────────────────────────────
test("the controls after the search and the layout toggle are all one width", () => {
  // Measured in the browser at 1400px: grouped 136/136/136/136, flat 171/171/171.
  // Identical flex AND identical min-width is what makes them equal rather than just flexible.
  const r = rule(".tc-bar>.mb-dd,#aspRoot .tc-bar>.tc-date,#aspRoot .tc-bar>.btn")
  expect(r).toContain("flex:1 1 120px")
  expect(r).toContain("min-width:100px")
  expect(r).toContain("height:40px")
  // It has to be declared after .tc-bar .btn, which pins flex-shrink:0 at equal specificity —
  // declared before it, the button alone refused to shrink and broke the set.
  const mine = CSS.findIndex((x) => x.startsWith("#aspRoot .tc-bar>.mb-dd,"))
  const pin = CSS.findIndex((x) => x.startsWith("#aspRoot .tc-bar .btn{"))
  expect(pin).toBeGreaterThan(-1)
  expect(mine).toBeGreaterThan(pin)
  // The room comes from the layout toggle's padding, NOT from the search box: the search has
  // to stay the same width in both views, which a flexible one could never be.
  expect(rule(".tc-bar input[type=search]")).toContain("flex:0 0 272px")
  expect(rule(".tc-bar .mb-seg")).toContain("flex:0 1 auto")
})

// ── the list's column headings ──────────────────────────────────────────────────────────────
test("the list's headings follow the Figma spec exactly, #64748B included", () => {
  const r = rule(".tc-table th")
  expect(r).toContain("font:700 12px var(--body)")
  expect(r).toContain("letter-spacing:0")
  expect(r).toContain("color:#64748B")
  // the base rule it overrides is still there for every other table in the view
  expect(rule("th")).toContain("color:var(--paper-faint)")
  expect(rule("th")).toContain("text-transform:uppercase")
})
test("the ink is on the values, not the headings: a heading never outranks the row under it", () => {
  // A column heading labels the column; the value is the thing you came to read. Heading in
  // the Figma's grey, every primary value in full ink — the one rule this list's colour follows.
  const heading = rule(".tc-table th")
  for (const sel of [".tc-c-url .asp-url", ".tc-cred", ".tc-cred-none", ".tc-rate-none"])
    expect(rule(sel)).toContain("color:var(--paper)")
  expect(heading).not.toContain("color:var(--paper)")
  // The second line of a cell stays the quieter layer, exactly as the Figma has it: the
  // environment under the URL, "(Encrypted)" after the name, the run count under the rate.
  for (const sel of [".tc-env", ".tc-cred i", ".tc-rate-runs", ".tc-code", ".tc-lastrun"])
    expect(rule(sel)).toContain("var(--paper-faint)")
})

// ── the group header bar ─────────────────────────────────────────────────────────────────────
test("every section offers Run Group, Ungrouped included, after Add Test case", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g2"), tc("c", null)]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect((html.match(/data-tc-run=/g) || []).length).toBe(3)
  for (const key of ["g1", "g2", "_none"]) expect(html).toContain('data-tc-run="' + key + '"')
  // Figma order: Add Test case leads, Run Group follows.
  const bar = html.slice(html.indexOf("tc-group-acts"), html.indexOf("table-wrap"))
  expect(bar.indexOf("data-tc-add")).toBeLessThan(bar.indexOf("data-tc-run"))
  expect(bar).toContain(">Add Test case</button>")
  expect(bar).toContain(">Run Group</button>")
})
test("the two section buttons are one button twice, told apart by their glyph alone", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  const btn = (cls: string) => { const at = html.indexOf('class="' + cls + '"'); return html.slice(at, html.indexOf("</button>", at)) }
  expect(btn("tc-gbtn")).toContain("<svg")                 // Add Test case has a plus glyph
  expect(btn("tc-gbtn tc-run")).toContain("<svg")
  expect(btn("tc-gbtn tc-run")).toContain('title="Run every test case in Checkout"')
  // Both carry .tc-gbtn, so they cannot drift apart in height, radius, border or weight —
  // the design makes no distinction between them except the colour of the glyph.
  const base = rule(".tc-gbtn")
  expect(base).toContain("height:34px")
  expect(base).toContain("border-radius:10px")
  expect(base).toContain("background:var(--ink-2)")
  expect(base).toContain("color:var(--paper)")
  expect(rule(".tc-run")).toBe("")                          // no competing box of its own
  expect(rule(".tc-run svg")).toContain("color:var(--indigo)")
  expect(rule(".tc-run svg")).toContain("fill:currentColor")  // the design's triangle is solid
})
test("a group name with markup in it cannot escape the Run group title", () => {
  const T = tcSandbox(tcCur([tc("a", "gX")], [{ id: "gX", name: '"><img src=x onerror=alert(1)>' }]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect(html).not.toContain("<img src=x")
  expect(html).toContain("&lt;img src=x")
})
test("Run group is a placeholder for now, and says so rather than failing silently", () => {
  // STATIC: there is no run-a-whole-group endpoint yet. The handler must exist (a dead button
  // reads as broken) but must not call the API, which would 404 or run the wrong thing.
  const src = js.slice(js.indexOf("host.querySelectorAll('[data-tc-run]')"), js.indexOf("host.querySelectorAll('[data-tc-add]')"))
  expect(src).toContain("b.onclick = function ()")
  expect(src).toContain("toast(")
  expect(src).not.toContain("api(")
  expect(src).not.toContain("refreshTab")
})

test("the count sits beside the group name, not adrift at the far edge", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  // both inside the same fold button, name first
  const head = html.slice(html.indexOf("tc-group-head"), html.indexOf("</button>"))
  expect(head).toContain("tc-group-n")
  expect(head).toContain("tc-group-s")
  expect(head.indexOf("tc-group-n")).toBeLessThan(head.indexOf("tc-group-s"))
  expect(rule(".tc-group-s")).not.toContain("margin-left:auto")   // it no longer floats right
  expect(rule(".tc-group-acts")).toContain("margin-left:auto")    // the actions do instead
})
test("Rename and Delete leave the bar but not the product: they move into the group's menu", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  expect(html).not.toContain('class="asp-ibtn" data-gedit')        // no bare icon buttons
  expect(html).not.toContain('class="asp-ibtn danger" data-gdel')
  expect(html).toContain('data-tc-menu')
  expect(html).toContain('role="menuitem" data-gedit="g1"')
  expect(html).toContain('role="menuitem" class="is-bad" data-gdel="g1"')
  expect(html).toContain("Rename group")
  expect(html).toContain("Delete group")
})
test("Ungrouped gets Add test case but no menu: it is not a real group", () => {
  const T = tcSandbox(tcCur([tc("a", null)], []), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  // scope to the header bar: the test case rows below it carry their own overflow menus
  const bar = html.slice(html.indexOf("tc-group-bar"), html.indexOf("table-wrap"))
  expect(bar).toContain('data-tc-add=""')
  expect(bar).not.toContain("data-tc-menu")
  expect(bar).not.toContain("data-gedit")
})
test("one Execution History tab, and it is the drafts one renamed", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function headActsHtml("))
  expect(src).toContain("['drafts', 'Execution History', nDrafts || null, IC.history]")
  expect(src).not.toContain("['history',")
  expect((src.match(/Execution History/g) || []).length).toBe(1)
  expect(js).toContain("if (tab === 'drafts') return drawDrafts()")
  // the separate renderer is gone, not left dangling
  expect(js).not.toContain("drawHistory")
  expect(js).not.toContain("histState")
})

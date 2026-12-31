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
  "mdRunCaption", "mdKpis", "mdKpisHtml", "mdPassRows", "mdPassRowHtml", "tcRowMenuHtml", "mdPassHtml", "mdDetailsHtml", "mdDescHtml",
  "credTypeLabel", "credVisible", "credRowHtml",
    "ddLabel", "ddOptionsHtml", "mbDropdownHtml", "envDdOptions"]

const esc = (x: any) => String(x == null ? "" : x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as any)[c])
const fmtDate = (ms: number) => (ms ? "Nov 23, 2026" : "")
const urlFor = (s: any) => "/dashboard?asp=" + s.asp + "#autosims"
const navLink = (s: any, label: string) => '<a href="' + esc(urlFor(s)) + '">' + esc(label) + "</a>"

const DD_SEARCH_MIN = constant("DD_SEARCH_MIN")
const src = [decl("var IC = {"), `var DD_SEARCH_MIN = ${DD_SEARCH_MIN}`, decl("var SORT_OPTS = [", "[", "]"),
  decl("var CRED_TYPES = {"), decl("var CRED_SCOPES = [", "[", "]"),
  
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
    .toEqual({ v: 14, note: "1 Fail / 9 Pass", tone: "bad" })
  expect(M.testCaseTile(mod({ testCasesFlaky: 2, testCasesPassing: 12 })))
    .toEqual({ v: 14, note: "2 flaky", tone: "warn" })
  expect(M.testCaseTile(mod({ testCaseCount: 8, testCasesPassing: 8 })))
    .toEqual({ v: 8, note: "All passing", tone: "ok" })
})
test("TEST CASES says 'All passing' only when every test case has passed, not just the ones that ran", () => {
  // 9 of 14 passed and the other 5 have never finished a Walk: that is not a green module.
  expect(M.testCaseTile(mod({ testCasesPassing: 9 }))).toEqual({ v: 14, note: "9 passing", tone: "ok" })
  expect(M.testCaseTile(mod({ testCaseCount: 0 }))).toEqual({ v: 0, note: "None yet", tone: "idle" })
  expect(M.testCaseTile(mod({}))).toEqual({ v: 14, note: "Not run yet", tone: "idle" })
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
    "All passing", "2 logins", "Updated 12 min ago", "Created Nov 23, 2026 by divya", "View Module"]) {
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
    expect(text(html)).toContain("1 Fail / 2 Pass")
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
/** The declarations of the first rule one of whose selectors is exactly `#aspRoot <sel>`.
 *  A list is searched part by part: the dropdown's rules carry a second, modal-scoped selector. */
const rule = (sel: string) => {
  const want = "#aspRoot " + sel
  const hit = CSS.find((r) => {
    const list = r.slice(0, r.indexOf("{"))
    return list === want || list.split(",").some((p) => p.trim() === want)
  })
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

test("the stat tile and the card use the design's own radii: 8px inside a 10px card", () => {
  expect(rule(".mb-tile")).toContain("border-radius:8px")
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
    .toEqual({ v: 295, note: "1 Fail / 2 Pass", tone: "bad" })
})
test("the table colours the figure and its caption by the module's verdict", () => {
  // The markup has always put a tn- class on the caption, and it has always been inert:
  // "#aspRoot .mb-cell span" is (1,1,1) and ".tn-bad" is (1,1,0), so every caption rendered grey.
  // Measured after: 14/"2 flaky" amber, 98.4%/"pass" green, 2/"1 Fail / 1 Pass" rose.
  for (const t of ["ok", "warn", "bad"]) {
    expect(rule(".mb-cell b.tn-" + t)).toContain("color:var(--")
    expect(rule(".mb-cell span.tn-" + t)).toContain("color:var(--")
  }
  expect(rule(".mb-cell b.tn-ok")).toContain("var(--green)")
  expect(rule(".mb-cell b.tn-bad")).toContain("var(--rose)")
  // No tn-idle on the figure: an idle count stays black and only its caption goes grey.
  expect(rule(".mb-cell b.tn-idle")).toBe("")
  expect(rule(".mb-cell b")).toContain("color:var(--paper)")
  const row = js.slice(js.indexOf("function moduleRowHtml("), js.indexOf("function moduleTableHtml("))
  expect(row).toContain('tn-\' + t.tone + \'">\' + esc(t.v)')
  expect(row).toContain('tn-\' + autosimTile(p).tone + \'">\' + esc(autosimTile(p).v)')
})
test("the module table has a tinted header band and the design's corner radius", () => {
  // Both classes in the selector: the element is <div class="table-wrap mb-table">, and a plain
  // "#aspRoot .mb-table" ties with "#aspRoot .table-wrap" — declared later, radius 18px — and
  // loses. The 14px the old rule asked for had never once been applied; measured 18px.
  expect(rule(".table-wrap.mb-table")).toContain("border-radius:8px")
  expect(rule(".mb-table")).not.toContain("border-radius")
  const wrapAt = CSS.findIndex((x: string) => x.startsWith("#aspRoot .table-wrap{"))
  const mine = CSS.findIndex((x: string) => x.startsWith("#aspRoot .table-wrap.mb-table{"))
  expect(wrapAt).toBeGreaterThan(-1)
  expect(mine).toBeGreaterThan(-1)
  // Through the same token the detail page's card headers use, so dark mode is handled once.
  expect(rule(".mb-table thead tr")).toContain("background:var(--td-head-bg)")
  expect(rule(".td-hist thead tr")).toContain("background:var(--td-head-bg)")
})
test("the module table's headings match the test case list's", () => {
  // Bold sans in slate, the treatment already asked for on the other table.
  const th = rule(".mb-table th")
  expect(th).toContain("font:700 12px var(--body)")
  expect(th).toContain("color:#64748B")
  expect(th).toContain("letter-spacing:0")
  expect(rule(".tc-table th")).toContain("color:#64748B")
  expect(th).not.toContain("text-transform")   // the base th is uppercase, as the design shows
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

test("one row per group, counting that group's test cases", () => {
  expect(M.mdPassRows(det()).map((r: any) => [r.label, r.n])).toEqual([
    ["Checkout", 7], ["Auth", 4], ["Settings", 2], ["Ungrouped", 1],
  ])
})
test("an empty group is still listed, at zero", () => {
  const rows = M.mdPassRows(det({ testCases: [{ id: "x", groupId: "g1" }] }))
  expect(rows.map((r: any) => [r.label, r.n])).toEqual([["Checkout", 1], ["Auth", 0], ["Settings", 0]])
})
test("no Ungrouped row appears when every test case has a group", () => {
  expect(M.mdPassRows(det({ testCases: [{ id: "x", groupId: "g2" }] })).some((r: any) => r.label === "Ungrouped")).toBe(false)
})
test("on a tie a real group is listed ahead of the ungrouped pile", () => {
  const rows = M.mdPassRows(det({ groups: [{ id: "g1", name: "Zeta" }], testCases: [{ id: "x", groupId: "g1" }, { id: "y", groupId: null }] }))
  expect(rows.map((r: any) => r.label)).toEqual(["Zeta", "Ungrouped"])
})
test("the biggest group leads, however the groups were listed in", () => {
  // Defined smallest-first, so a passthrough with no sort would leave them in that order too.
  const rows = M.mdPassRows(det({
    groups: [{ id: "g1", name: "A" }, { id: "g2", name: "B" }],
    testCases: [{ id: "x", groupId: "g1" }, { id: "y", groupId: "g2" }, { id: "z", groupId: "g2" }],
  }))
  expect(rows.map((r: any) => r.label)).toEqual(["B", "A"])
})
test("a group's rate is the pass rate across every run any of its test cases finished", () => {
  // The same sum(passed)/sum(finished) arithmetic the module's own Total Health figure uses
  // (moduleKpis), just scoped to one group — not an average of each test case's own rate.
  const rows = M.mdPassRows(det({
    groups: [{ id: "g1", name: "Checkout" }],
    testCases: [
      { id: "a", groupId: "g1", runsFinished: 10, runsPassed: 9 },   // 90%
      { id: "b", groupId: "g1", runsFinished: 2, runsPassed: 0 },    // 0%
    ],
  }))
  // Averaging the two rates gives 45%; summing first gives 9 of 12 = 75%.
  expect(rows[0].rate).toBe(75)
})
test("a group with no finished runs at all has no rate to report", () => {
  const rows = M.mdPassRows(det({ groups: [{ id: "g1", name: "Checkout" }], testCases: [{ id: "a", groupId: "g1" }] }))
  expect(rows[0].rate).toBeNull()
})
test("a cancelled or still-running walk is not counted as a finished one", () => {
  // runsFinished/runsPassed are the server's own finished-run counters; this is only checking the
  // chart does not invent its own notion of "finished" on top of them.
  const rows = M.mdPassRows(det({ groups: [{ id: "g1", name: "Checkout" }], testCases: [{ id: "a", groupId: "g1", runsFinished: 4, runsPassed: 4 }] }))
  expect(rows[0].rate).toBe(100)
})
test("each row's bar colour cycles through four tones, one per row in the panel's own order", () => {
  const rows = M.mdPassRows(det())
  expect(rows.map((r: any) => r.c)).toEqual(["p0", "p1", "p2", "p3"])
})
test("a row names its group, its count and its percentage, in one line of html", () => {
  const html = M.mdPassHtml(det({
    groups: [{ id: "g1", name: "Checkout" }],
    testCases: [{ id: "a", groupId: "g1", runsFinished: 10, runsPassed: 8 }],
  }))
  expect(html).toContain('data-md-group="g1"')
  expect(html).toContain(">Checkout<")
  expect(html).toContain('<span class="md-prow-n">1</span>')
  expect(html).toContain("<b>80%</b> passed")
  expect(html).toContain('<i class="p0" style="width:80%">')
})
test("a group with no runs yet says so, and draws no bar", () => {
  const html = M.mdPassHtml(det({ groups: [{ id: "g1", name: "Checkout" }], testCases: [{ id: "a", groupId: "g1" }] }))
  expect(html).toContain("Not run yet")
  expect(html).toContain('style="width:0%"')
  expect(html).not.toContain("passed</span>")
})
test("the Ungrouped row opens nothing: it is not a real group to jump to", () => {
  const html = M.mdPassHtml(det())
  expect((html.match(/<button[^>]*data-md-group="g\d"/g) || []).length).toBe(3)
  expect(html).toContain('<span class="md-prow-l">Ungrouped</span>')
  expect(html).not.toContain('data-md-group="null"')
})
test("the panel carries the module's total, the same way the old chart did", () => {
  const html = M.mdPassHtml(det())
  expect(html).toContain('Test Cases Pass Percentage')
  expect(html).toContain('<span class="md-tag">14 test cases</span>')
})
test("no test cases at all says so, and draws no rows", () => {
  const html = M.mdPassHtml(det({ testCases: [] }))
  expect(html).not.toContain("md-prow\"")
  expect(html).toContain("No test cases yet")
  expect(html).toContain('<span class="md-tag">0 test cases</span>')
})
test("a group named with HTML cannot break out of its row", () => {
  const html = M.mdPassHtml(det({ groups: [{ id: "g1", name: '"><img src=x onerror=alert(1)>' }], testCases: [{ id: "t", groupId: "g1" }] }))
  expect(html).not.toContain("<img src=x")
  expect(html).toContain("&lt;img src=x")
})
test("more than four groups scrolls instead of growing the panel, with no row sliced in half", () => {
  // Measured against the real rendered rows: pitch (content + the gap below it) is 45px, so a
  // naive "4 * pitch" cap (the first version of this, at a guessed 50px) leaves the cut partway
  // into the 5th row's bar instead of stopping cleanly after the 4th. The gap sits BETWEEN rows,
  // not after the last one, so 4 rows need 4 pitches minus the one trailing gap that does not exist.
  const r = rule(".md-prows")
  expect(r).toContain("--md-prow-gap:14px")
  expect(r).toContain("--md-prow-h:45px")
  expect(r).toContain("max-height:calc(var(--md-prow-h) * 4 - var(--md-prow-gap))")
  expect(r).toContain("overflow-y:auto")
  expect(r).toContain("gap:var(--md-prow-gap)")   // the flex gap and the formula use the same number
})
test("the two overview panels are one row of equal height", () => {
  expect(rule(".md-split")).toContain("align-items:stretch")
  expect(rule(".md-split>.md-panel")).toContain("display:flex")
  expect(rule(".md-prows-mid")).toContain("flex:1")       // the wrapper fills whatever height it is given
})
test("the scrollbar itself is hidden; scrolling still works", () => {
  // Same pattern #aspUxBg .ux-body already uses: scrollbar-width:none covers Firefox, the
  // ::-webkit-scrollbar rule covers Chrome/Safari/Edge. overflow-y stays auto — neither hides
  // scrolling itself, only the bar's own track and thumb.
  const r = rule(".md-prows")
  expect(r).toContain("overflow-y:auto")
  expect(r).toContain("scrollbar-width:none")
  const webkit = rule(".md-prows::-webkit-scrollbar")
  expect(webkit).toContain("width:0")
})
test("the rows sit centred in that leftover height, not pinned to the top of it", () => {
  // Module Details can run much taller than a handful of rows (a long description, several
  // metadata lines) — measured 40px above and 40px below the row list in that case, not 80px
  // left dangling underneath it.
  const mid = rule(".md-prows-mid")
  expect(mid).toContain("flex:1")
  expect(mid).toContain("display:flex")
  expect(mid).toContain("flex-direction:column")
  expect(mid).toContain("justify-content:center")
  // The usual nested-flex-column trap: without this the wrapper refuses to shrink below the
  // rows' own height and centring has no leftover space to work with.
  expect(mid).toContain("min-height:0")
  // The rows themselves must NOT also claim flex:1, or they would stretch to fill the wrapper
  // and there would be nothing left to centre.
  expect(rule(".md-prows")).toContain("flex:0 0 auto")
  expect(rule(".md-prows")).not.toContain("flex:1")
  const html = M.mdPassHtml(det())
  expect(html).toContain('<div class="md-prows-mid"><ul class="md-prows">')
})
test("the details panel shows the module's own facts and attributes the author", () => {
  const t = text(M.mdDetailsHtml(det().project))
  expect(t).toContain("Parameterised Entity creation")
  expect(t).toContain("arunkumar@quantana.in")
  expect(t).toContain("Last Updated")
  expect(text(M.mdDetailsHtml(det({ project: { description: "" } }).project))).toContain("None")
})
test("a description written as plain prose renders as plain prose, no bullets invented", () => {
  const html = M.mdDescHtml("Core checkout funnel, user authentication, and shopping bag regression checks.")
  expect(html).not.toContain("<ul")
  expect(html).not.toContain("<li>")
  expect(html).toContain('<p class="md-desc-p">')
  expect(html).toContain("Core checkout funnel, user authentication, and shopping bag regression checks.")
})
test("a description written with - points keeps them as real points, not a run-on line", () => {
  const html = M.mdDescHtml("## Prompt: Replace the chart\n- Replace the bars with a donut chart.\n- Exclude Credentials and AutoSims.\n- Keep the legend.")
  expect(html).toContain('<ul class="md-desc-list">')
  expect((html.match(/<li>/g) || []).length).toBe(3)
  expect(html).toContain("<li>Replace the bars with a donut chart.</li>")
  // The run-on-paragraph bug this replaces: all four lines used to collapse into one line with
  // the dashes still in the text, which is what the bug report's screenshot showed.
  expect(html).not.toContain("- Replace the bars")
  // The non-bullet header line stays its own line, out of the list.
  expect(html).toContain('<p class="md-desc-p">## Prompt: Replace the chart</p>')
})
test("numbered and bulleted lines both count as points, and a run of them is one list", () => {
  const html = M.mdDescHtml("1. First step\n2. Second step\n* Also this\n\u2022 And this")
  expect((html.match(/<ul class="md-desc-list">/g) || []).length).toBe(1)   // one list, not four
  expect((html.match(/<li>/g) || []).length).toBe(4)
})
test("prose, points, then more prose: each run gets its own block", () => {
  const html = M.mdDescHtml("Intro line.\n- point one\n- point two\nClosing line.")
  expect(html.indexOf('<p class="md-desc-p">Intro line.')).toBeLessThan(html.indexOf("<ul"))
  expect(html.indexOf("<ul")).toBeLessThan(html.indexOf("point one"))
  expect(html.indexOf("</ul>")).toBeLessThan(html.indexOf("Closing line."))
  expect((html.match(/<ul/g) || []).length).toBe(1)
  expect((html.match(/<p/g) || []).length).toBe(2)
})
test("a blank line ends one block and starts a new one, even of the same kind", () => {
  // Without the reset, two separate bullet lists written apart (a note, then a second list)
  // would silently merge into one list — or two prose paragraphs into one run-on paragraph.
  const lists = M.mdDescHtml("- a\n- b\n\n- c\n- d")
  expect((lists.match(/<ul class="md-desc-list">/g) || []).length).toBe(2)
  const paras = M.mdDescHtml("First paragraph.\n\nSecond paragraph.")
  expect((paras.match(/<p class="md-desc-p">/g) || []).length).toBe(2)
  expect(paras).not.toContain("First paragraph.<br>")
})
test("a description with no text at all still says None, not an empty list", () => {
  expect(M.mdDescHtml("")).toContain("None")
  expect(M.mdDescHtml(null)).toContain("None")
  expect(M.mdDescHtml("   \n  ")).toContain("None")
})
test("a point written with HTML in it cannot break out of its <li>", () => {
  const html = M.mdDescHtml('- "><img src=x onerror=alert(1)>')
  expect(html).not.toContain("<img src=x")
  expect(html).toContain("&lt;img src=x")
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
  expect(src).toContain("['drafts', 'Drafted Test Cases'")   // renamed on request; same tab, same body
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

test("the panel filters by scope alone: the All Types dropdown is gone", () => {
  // Removed on request. Nothing may be left behind that still reads a type off credState, or the
  // list would silently filter on a value no control can change.
  expect(js).not.toContain("All Types")
  expect(js).not.toContain("crtype")
  expect(js).not.toContain("credTypeOptions")
  expect(js).not.toContain("credState.type")
  expect(js).not.toContain("st.type")
  expect(js).toContain("var credState = { scope: 'all' }")
  // The Type column itself stays — only the filter went.
  expect(M.credRowHtml(cred({ authShape: "token" }), AP, true)).toContain("API token")
})
test("the scope filter narrows the list", () => {
  const names = (st: any) => M.credVisible(creds, AP, st).map((a: any) => a.displayName)
  expect(names({ scope: "all" })).toEqual(["Staging QA Account", "Admin QA", "Token", "OTP"])
  expect(names({ scope: "shared" })).toEqual(["Staging QA Account"])
  expect(names({ scope: "mine" })).toEqual(["Admin QA", "Token", "OTP"])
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

test("a row is never squashed to fit: each keeps its own height and the list scrolls instead", () => {
  expect(rule(".md-prow")).toContain("flex:0 0 auto")
})
test("a long group name is cut rather than widening the row", () => {
  expect(rule(".md-prow-l")).toContain("text-overflow:ellipsis")
  expect(rule(".md-prow-l")).toContain("white-space:nowrap")
  const html = M.mdPassHtml(det({ groups: [{ id: "g1", name: "testing".padEnd(60, "g") }], testCases: [{ id: "t", groupId: "g1" }] }))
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
  expect(js).toContain(`crumbs(['<span class="asp-eyebrow">AUTOSIMS</span>'])`)
  expect(js).toContain("navLink({ asp: p.id, tab: 'test-cases' }, 'Test Cases')")   // test case detail, untouched
})

test("the Modules header follows the design: indigo eyebrow, sans heading, smaller lead", () => {
  // The eyebrow gets its own class. .asp-crumbs also paints the "/" separators on every other
  // page, and those stay grey — colouring the shared rule would turn them all indigo.
  expect(rule(".asp-eyebrow")).toContain("color:var(--indigo)")
  expect(rule(".asp-crumbs")).toContain("color:var(--paper-faint)")
  // Sans, like the module detail page's h1 already was: the serif was the odd one out.
  expect(rule(".mb-head h1")).toContain("font:700 27px var(--body)")
  expect(rule(".md-head h1")).toContain("font:700 27px var(--body)")
  // Scoped to this header, so the module detail page's own lead is untouched.
  expect(rule(".mb-head .lead")).toContain("font-size:12.5px")
  expect(rule(".lead")).toContain("font-size:14px")
})
test("the four totals are set in the serif, with the unit beside them in the sans", () => {
  expect(rule(".mb-kpi-v")).toContain("var(--display)")
  expect(rule(".mb-kpi-v span")).toContain("var(--body)")
  expect(rule(".mb-kpi")).toContain("border-radius:10px")
  // One tint each, and Total test cases is the neutral one.
  const K = new Function("rows", decl("var IC = {") + "\n" + decl("function num(") + "\n" + decl("function pct(") + "\n" +
    decl("function moduleKpis(") + "; return moduleKpis(rows)")
  expect(K([]).map((k: any) => k.tone)).toEqual(["ind", "neu", "amb", "grn"])
  expect(rule(".mb-kpi-ic.i-neu")).toContain("background:var(--ink-3)")
  expect(rule(".mb-kpi-ic.i-ind")).toContain("rgba(99,102,241")
  expect(rule(".mb-kpi-ic.i-amb")).toContain("rgba(217,131,36")
  expect(rule(".mb-kpi-ic.i-grn")).toContain("rgba(15,157,107")
})
test("the Modules controls row is shorter than the test case toolbar, and only there", () => {
  // Measured: segment 31px, search 34px, dropdowns 34px, New Module 40px.
  expect(rule(".mb-bar .mb-search")).toContain("height:34px")
  expect(rule(".mb-bar .mb-dd-btn")).toContain("height:34px")
  expect(rule(".mb-dd-btn")).toContain("height:40px")          // the shared one is untouched
  expect(rule(".tc-bar>.mb-dd,#aspRoot .tc-bar>.tc-date,#aspRoot .tc-bar>.btn")).toContain("height:40px")
  // White track, so only the active half carries the tint — the reverse of the shared default.
  const seg = rule(".mb-bar .mb-seg")
  expect(seg).toContain("background:var(--ink-2)")
  expect(seg).toContain("border-color:var(--line)")
  expect(rule(".mb-bar .mb-seg button[aria-selected=true]")).toContain("rgba(99,102,241,.16)")
  // Scoped: the test case toolbar's own toggle keeps its tinted track.
  expect(rule(".mb-seg")).toContain("background:rgba(99,102,241,.07)")
})
test("the runs box is named for what it reports", () => {
  // AUTOSIM RUNS while it shows a run figure — a pass rate, or how many are queued — and
  // AUTOSIMS while it shows how many exist. Both labels are in the design.
  const src = js.slice(js.indexOf("function moduleCardHtml("), js.indexOf("function moduleTableHtml("))
  expect(src).toContain("autosimTile(p).tone === 'idle' ? 'AutoSims' : 'AutoSim runs'")
  expect(M.autosimTile(mod({ runsFinished: 10, runsPassed: 9 })).tone).not.toBe("idle")
  expect(M.autosimTile(mod({ runsFinished: 0, runsActive: 0, trailCount: 4 })).tone).toBe("idle")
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
    "tcCode", "tcCatKey", "tcHostOf", "tcEnvLabel", "tcEnvLine", "tcPassRate", "tcRateCellHtml", "tcCredCellHtml", "tcGroupChipHtml"]
  const src = ["var TC_PAGE = 20;", decl("var TC_CATS = ", "[", "]"), decl("var IC = {"), decl("function mbSvg("), decl("function tcRowMenuHtml("),
    `var tcSel = ${JSON.stringify(sel)}`, "function groupName(id){return (cur.groups.find(g=>g.id===id)||{}).name||''}",
    decl("function tcSelBarHtml("), decl("function tcSelected("), decl("function tcCsv("), decl("function ago("),
    decl("var TC_STATUS_OPTS = ", "[", "]"),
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
const tcSt = (o: any = {}) => ({ q: "", group: "all", status: "all", category: "all", dateFrom: "", dateTo: "", page: 1, view: "grouped", collapsed: {}, navOpen: false, ...o })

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
  expect(T.tcTableHtml(T.tcFiltered(), true)).toContain(">Group</th>")
  expect(T.tcTableHtml(T.tcFiltered(), false)).not.toContain(">Group</th>")
  // and the move-to-group control goes with it, so a row never offers it twice
  expect(T.tcTableHtml(T.tcFiltered(), true)).toContain("tc-gchip")
  expect(T.tcTableHtml(T.tcFiltered(), false)).not.toContain("tc-gchip")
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
  // aspTcAddHead now opens a menu (bindTcMenus does that); the wizard moved to its first item.
  expect(bind).toContain("if ($('aspTcAddOne')) $('aspTcAddOne').onclick = function () { openTestCaseWizard() }")
  expect(bind).toContain("bindTcMenus()")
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
  for (const a of ["data-topen", "data-tedit", "data-tmove", "data-tdel"]) expect(html).toContain(a)
  expect(html).toContain('aria-haspopup="menu"')
  expect(html).toContain('role="menu"')
  expect(html).toContain("data-tmove")   // moving one test case, now the Group column only shows it
  expect((html.match(/role="menuitem"/g) || []).length).toBe(4)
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
  for (const bit of ["aspTq", "'tcgroup'", "data-tc-view", "'tcstatus'", "'tccat'", "tcDateFieldHtml()", "aspTcCollapse"]) {
    expect(bar).toContain(bit)
  }
  expect(bar).not.toContain(">Authenticated")   // not rendered as a control (it is only named in a comment)
})
test("there is ONE bar, and the ⋮ opens the same one a tick does", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  expect(T.tcSelBarHtml(0, null)).toBe("")            // nothing open, nothing ticked → no bar
  const only = (h: string) => (h.match(/class="tc-selbar"/g) || []).length
  const picked = T.tcSelBarHtml(2, { name: "Case a" })
  const dots = tcSandbox(tcCur([tc("a", "g1")]), tcSt({ navOpen: true })).tcSelBarHtml(0, null)
  expect(only(picked)).toBe(1)
  expect(only(dots)).toBe(1)
  // Same actions, same order, whichever opened it — not a second bar with different contents.
  const acts = (h: string) => (h.match(/data-sel-[a-z]+/g) || []).filter((x) => x !== "data-sel-none")
  expect(acts(dots)).toEqual(acts(picked))
  expect(acts(dots).length).toBe(6)
  // The filter-pill bar is gone for good, markup and styles.
  expect(dots).not.toContain("data-nav=")
  expect(js).not.toContain("tcNavGroup")
  expect(js).not.toContain("tcNavSync")
  expect(js).not.toContain("tcNavBarHtml")
  expect(rule(".tc-selbar-br")).toBe("")
})
test("with nothing ticked the bar says so, and cannot act", () => {
  const dots = tcSandbox(tcCur([tc("a", "g1")]), tcSt({ navOpen: true })).tcSelBarHtml(0, null)
  expect(dots).toContain("tick a row to act on it")
  expect(dots).not.toContain("data-sel-none")         // nothing to deselect
  // Every action disabled: they all operate on a selection, and there is none.
  for (const a of ["data-sel-run", "data-sel-move", "data-sel-status", "data-sel-cat", "data-sel-csv", "data-sel-del"]) {
    expect(dots).toContain(a + " disabled")
  }
  const picked = tcSandbox(tcCur([tc("a", "g1")]), tcSt()).tcSelBarHtml(2, { name: "Case a" })
  expect(picked).not.toContain(" disabled")
  expect(picked).toContain("data-sel-none")
})
test("the ⋮ only flips a flag; the bar is drawn with the list", () => {
  // From the start index: bindTcMenus is DEFINED earlier in the file, so a plain indexOf would
  // end the slice before it begins and this would assert on an empty string.
  const at = js.indexOf("$('aspTcMore').onclick")
  const src = js.slice(at, js.indexOf("bindTcMenus()", at))
  expect(src.length).toBeGreaterThan(80)
  expect(src).toContain("tcState.navOpen = !tcState.navOpen")
  expect(src).toContain("aria-expanded")
  expect(src).toContain("drawTcRows()")
  expect(js).toContain("navOpen: false }")
})
test("Category is on the bar as well, right after Status", () => {
  const bar = tcBar()
  expect(bar.indexOf("'tcstatus'")).toBeLessThan(bar.indexOf("'tccat'"))
  expect(bar.indexOf("'tccat'")).toBeLessThan(bar.indexOf("tcDateFieldHtml()"))
  expect(js).toContain("bindDropdown('tccat', function (v) { tcState.category = v;")
  // Upload & Extract left this menu for the New Test case button, and is there exactly once.
  expect((js.match(/id="aspTcExtract"/g) || []).length).toBe(1)
})
test("the \u22ee sits on the same line as the rest of the bar", () => {
  // Measured before: the \u22ee alone on line two from 1536px down; now on line one from 1366px.
  // Flex decides wrapping on the BASIS, not the shrunk width, so a basis of 120 reserved room
  // the row never actually needed.
  const r = rule(".tc-bar>.mb-dd,#aspRoot .tc-bar>.tc-date,#aspRoot .tc-bar>.btn")
  expect(r).toContain("flex:1 1 98px")
  expect(r).toContain("min-width:92px")
  // The two biggest fixed items paid for it: 272\u2192248 search, and labels their icons already say.
  expect(rule(".tc-bar input[type=search]")).toContain("flex:0 0 248px")
  expect(js).toContain("[['grouped', 'Grouped', IC.grouped], ['flat', 'Flat Table', IC.flat]]")
  // The \u22ee is last on the bar.
  const bar = tcBar()
  expect(bar.indexOf("aspTcCollapse")).toBeLessThan(bar.indexOf("tcNavHtml()"))
})
test("the controls fill the row, and a wrapped one still cannot run away with it", () => {
  // Flat view has one control fewer than grouped, so a 160px cap left the row ending in a gap:
  // measured 189px of empty bar after the \u22ee at 1680. The cap is only there to stop a control
  // that WRAPS — the lone flex item on its line — taking the whole width: it was 1142px once.
  // 280 is wide enough that both views fill to 1920, and narrow enough that a wrapped one is sane.
  expect(rule(".tc-bar>.mb-dd,#aspRoot .tc-bar>.tc-date,#aspRoot .tc-bar>.btn")).toContain("max-width:280px")
  // Measured, gap after the last control: flat 0 at 1280/1366/1440/1680/1920; grouped 0 from 1366.
})
test("New Test case offers both ways to make one", () => {
  const src = js.slice(js.indexOf("function headActsHtml("), js.indexOf("function bindHeadActs("))
  const menu = src.slice(src.indexOf('class="tc-menu md-newtc"'))
  expect(menu).toContain('id="aspTcAddHead"')
  expect(menu).toContain('aria-haspopup="menu"')
  expect(menu).toContain('id="aspTcAddOne"')      // the wizard this button used to open directly
  expect(menu).toContain('id="aspTcExtract"')     // and the document flow, out of the filter menu
  expect(menu.indexOf("aspTcAddOne")).toBeLessThan(menu.indexOf("aspTcExtract"))
  expect(src).toContain("New Test case' + mbSvg(IC.chev, 15)")   // a menu says so
  // The CTA keeps its own fill when open. The pale open-fill is for bare-glyph triggers; on a
  // button whose text is white it washes the label out to white-on-near-white, i.e. invisible.
  // Excluded by shape so no later rule can out-specify its way back in.
  expect(rule(".tc-menu.open .tc-menu-btn:not(.btn)")).toContain("background:var(--ink-3)")
  expect(rule(".tc-menu.open .tc-menu-btn")).toBe("")
  const cta = rule(".md-newtc.open .tc-menu-btn.asp-cta")
  expect(cta).toContain("background:var(--paper)")
  expect(cta).toContain("color:var(--ink-2)")
  // Measured in the browser, open and closed, light and dark: 14.9:1 and 16.0:1.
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
  expect(rule(".tc-bar input[type=search]")).toContain("flex:0 0 248px")
  expect(rule(".tc-bar input[type=search]")).not.toContain("flex:1 1 1")
})
test("the controls take the leftover space, so the bar never ends in a gap", () => {
  // With the search pinned, the slack has to land somewhere. Spread across the controls it
  // reads as layout; collected at the end of the bar it reads as a hole — which is how it looked.
  // It is now one rule over all of them, because they also have to come out equal to each other.
  expect(rule(".tc-bar>.mb-dd,#aspRoot .tc-bar>.tc-date,#aspRoot .tc-bar>.btn")).toContain("flex:1 1 98px")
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
})
test("the group list is searchable; the short fixed lists are not", () => {
  const bar = tcBar()
  expect(bar).toContain("searchPlaceholder: 'Search groups'")
  for (const k of ["'tcstatus'", "'tccat'"]) {
    const call = bar.slice(bar.indexOf("mbDropdownHtml(" + k))
    expect(call.slice(0, call.indexOf("\n"))).toContain("search: false")
  }
})
test("the status list carries the same options as before", () => {
  const S = new Function(decl("var TC_STATUS_OPTS = [", "[", "]") + "; return TC_STATUS_OPTS")()
  expect(S.map((o: any) => o.value)).toEqual(["all", "active", "draft", "archived"])
})
test("the date filter is the exact day alone: the Any time presets stay removed", () => {
  // Master removed the "filter by any time" (2068bd5a) and that reached tcFiltered cleanly, so
  // the range pills this branch had were setting a tcState.date nothing read. Removed with it.
  expect(js).not.toContain("TC_WHEN_OPTS")
  // \b excludes the later, legitimate tcState.dateFrom/dateTo (a range replaced the single exact
  // day), while still catching the old stray tcState.date the removed presets used to set.
  expect(js).not.toMatch(/\btcState\.date\b/)
  expect(js).not.toContain("data-cal-range")
  expect(js).not.toContain("tcDateCutoff")
  expect(rule(".tc-cal .tc-cal-r")).toBe("")
})
test("the calendar is ours: a month grid, not the operating system's picker", () => {
  expect(js).toContain("function tcCalHtml(")
  expect(js).toContain("data-cal-pick=")
  expect(js).toContain("data-cal-step=")
  expect(js).toContain("data-cal-clear")
  expect(js).toContain("data-cal-today")
  expect(rule(".tc-cal-d.is-from")).toContain("background:var(--indigo)")
  expect(rule(".tc-cal-d.is-in-range")).toContain("rgba(99,102,241")
})
test("the From/To chips beat .tc-menu-pop's own button styling, not lose to it", () => {
  // .tc-menu-pop already styles EVERY button inside it, for its menu-item rows, at one class +
  // one type selector \u2014 higher specificity than a chip selector with just one class. Measured
  // live before this fix: the chips rendered at the menu row's box model (width:100%, gap:9px,
  // padding:8px 10px) instead of their own compact one \u2014 From ballooned to a sliver and the ×
  // button to nearly the whole chip. A bare .tc-cal-chip-b/-x rule can't win that fight; it needs
  // the same extra .tc-cal ancestor class .tc-cal-r already needed for the identical collision.
  expect(js).not.toContain("'#aspRoot .tc-cal-chip-b{")
  expect(js).not.toContain("'#aspRoot .tc-cal-chip-x{")
  expect(rule(".tc-cal .tc-cal-chip-b")).toContain("width:auto")
  expect(rule(".tc-cal .tc-cal-chip-b")).toContain("gap:1px")
  expect(rule(".tc-cal .tc-cal-chip-x")).toContain("width:auto")
  expect(rule(".tc-cal .tc-cal-chip-x")).toContain("flex:0 0 auto")
})
test("a future date cannot be chosen, and today is marked", () => {
  const src = js.slice(js.indexOf("function tcCalHtml("), js.indexOf("function tcDateRefresh("))
  expect(src).toContain("var future = c.iso > todayIso")
  expect(src).toContain("(future ? ' disabled' : '')")
  expect(src).toContain("is-today")
})
test("the date button says which part of the range is in effect", () => {
  const L = new Function(decl("var TC_MONTHS = [", "[", "]") + "\n" + decl("function tcDateShort(") + "\n" +
    decl("function tcDateLabel(") + "; return tcDateLabel")()
  expect(L("", "")).toBe("Any date")
  expect(L(null, null)).toBe("Any date")
  expect(L("2026-12-22", "")).toBe("From 22 Dec 2026")     // only a start picked yet
  expect(L("", "2026-12-22")).toBe("Until 22 Dec 2026")    // only an end picked
  expect(L("2026-12-01", "2026-12-22")).toBe("1 Dec 2026 – 22 Dec 2026")
  expect(L("2026-12-22", "2026-12-22")).toBe("22 Dec 2026")   // a one-day range reads as one date
})
test("From and To are two separate, independently clearable fields in the popover", () => {
  // The old picker set one exact day. The Figma calls for a range, so the popover now shows both
  // ends as their own chips \u2014 click one to make it the active end, \u00d7 to clear just that one.
  const src = js.slice(js.indexOf("function tcCalChipHtml("), js.indexOf("function tcCalHtml("))
  expect(src).toContain("data-cal-field=")
  expect(src).toContain("data-cal-field-clear=")
  const html = js.slice(js.indexOf("function tcCalHtml("), js.indexOf("function tcDateRefresh("))
  expect(html).toContain("tcCalChipHtml('from', 'From', from)")
  expect(html).toContain("tcCalChipHtml('to', 'To', to)")
  const bind = js.slice(js.indexOf("function bindTcDateField("), js.indexOf("function tcNavHtml("))
  expect(bind).toContain("if (!tcState.dateTo) tcCalField = 'to'")   // picking From first lines up To next
  // Picking a day never force-closes the dialog \u2014 unlike Clear/Today, which are complete
  // decisions on their own and still snap it shut, exactly as the old single-day picker did.
  const pickBlock = js.slice(js.indexOf("pop.querySelectorAll('[data-cal-pick]')"), js.indexOf("pop.querySelector('[data-cal-clear]')"))
  expect(pickBlock).not.toContain("tcMenuCloseAll")
  const clearBlock = js.slice(js.indexOf("pop.querySelector('[data-cal-clear]')"), js.indexOf("pop.querySelector('[data-cal-today]')"))
  expect(clearBlock).toContain("tcMenuCloseAll(null)")
  const todayBlock = js.slice(js.indexOf("pop.querySelector('[data-cal-today]')"), js.indexOf("paint()\n    root.querySelector('.tc-date-btn')"))
  expect(todayBlock).toContain("tcMenuCloseAll(null)")
})
test("the range never leaves From after To: picking out of order swaps/clamps the other end", () => {
  const bind = js.slice(js.indexOf("function bindTcDateField("), js.indexOf("function tcNavHtml("))
  expect(bind).toContain("if (tcState.dateFrom && tcState.dateFrom > iso) tcState.dateFrom = iso")
  expect(bind).toContain("if (tcState.dateTo && tcState.dateTo < iso) tcState.dateTo = iso")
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
test("the Group column shows the group, it is not a control in every row", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("c", null)]), tcSt())
  const html = T.tcTableHtml(T.tcFiltered(), true)
  expect(html).not.toContain("<select")            // the OS drew that list, in every single row
  expect(html).toContain('class="tc-gchip"')
  expect(html).toContain("Checkout")               // the group's name, read-only
  expect(html).toContain("tc-gchip-none")          // and Ungrouped, told apart by its tint
  expect(html).toContain('title="Checkout"')       // the full name survives the ellipsis
  expect(rule(".tc-gchip>span")).toContain("text-overflow:ellipsis")
  // Moving one test case did not disappear with the select: it is in that row's \u22ee now.
  const menu = T.tcTableHtml(T.tcFiltered(), true)
  expect(menu).toContain("data-tmove=")
  expect(menu).toContain("Move to group")
  const src = js.slice(js.indexOf("querySelectorAll('[data-tmove]')"), js.indexOf("querySelectorAll('[data-topen]')"))
  expect(src).toContain("key: 'group_id', label: 'Group', type: 'dd'")
  expect(src).toContain("value: t.groupId || ''")   // opens on the group it is in
  expect(src).toContain("{ value: '', label: 'Ungrouped' }")   // and can be moved back out of one
  expect(src).toContain("moveTestCase(t, v.group_id)")
})
test("the selection only ever covers test cases the filters still show", () => {
  // Select two, then filter one away: the action must not reach the one off screen.
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("b", "g2")]), tcSt({ group: "g1" }), { a: true, b: true })
  expect(T.tcSelected(T.tcFiltered()).map((t: any) => t.id)).toEqual(["a"])
})
test("the pass rate puts its run count on the top line, beside the percentage", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcRateCellHtml({ runsFinished: 20, runsPassed: 15, trailCount: 1 })
  const top = html.slice(html.indexOf("tc-rate-top"), html.indexOf("tc-rate-bar"))
  expect(top).toContain("75% pass")
  expect(top).toContain("15/20 runs")                 // same line, not below the bar
  expect(html.indexOf("tc-rate-runs")).toBeLessThan(html.indexOf("tc-rate-bar"))
  expect(rule(".tc-rate-top")).toContain("justify-content:space-between")
})
test("the bar appears only when something is selected, and counts it", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  expect(T.tcSelBarHtml(0)).toBe("")
  expect(text(T.tcSelBarHtml(1))).toContain("1 test case selected")
  expect(text(T.tcSelBarHtml(4))).toContain("4 test cases selected")
})
test("the bar carries every action the design shows, Run Selected included", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcSelBarHtml(2, { name: "Case a" })
  for (const a of ["data-sel-run", "data-sel-move", "data-sel-status", "data-sel-cat", "data-sel-csv", "data-sel-del", "data-sel-none"]) {
    expect(html).toContain(a)
  }
  expect(text(html)).toContain("Run Selected (2)")
  // It starts ONE run, not two: the box reserves a single walk slot, so the honest thing is to
  // say which one rather than fire two requests and let the second 409.
  expect(html).toContain("Runs happen one at a time")
  expect(html).toContain("Case a")
  expect(T.tcSelBarHtml(1, { name: "Case a" })).not.toContain("one at a time")
})
test("Run Selected is the one filled action, Delete the one red one", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcSelBarHtml(1, { name: "Case a" })
  expect((html.match(/tc-selbar-go/g) || []).length).toBe(1)
  expect(rule(".tc-selbar button.tc-selbar-go")).toContain("background:var(--indigo)")
  // Red at rest, not only under the pointer — the design colours the label itself.
  expect(rule(".tc-selbar button.is-bad")).toContain("color:var(--rose)")
  expect(CSS.some((r: string) => r.startsWith('[data-theme="dark"] #aspRoot .tc-selbar button.is-bad{'))).toBe(true)
})
test("the bar's glyphs are the design's, not the ones that happened to be lying around", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcSelBarHtml(1, { name: "Case a" })
  const IC: any = new Function(decl("var IC = {") + "; return IC")()
  const btn = (attr: string) => { const at = html.indexOf(attr); return html.slice(at, html.indexOf("</button>", at)) }
  expect(btn("data-sel-run")).toContain(IC.play)
  expect(btn("data-sel-move")).toContain(IC.grid)        // was a folder
  expect(btn("data-sel-status")).toContain(IC.sliders)   // was a tick
  expect(btn("data-sel-cat")).toContain(IC.tag)
  expect(btn("data-sel-csv")).toContain(IC.download)     // was a document
  expect(btn("data-sel-del")).toContain(IC.trash)
})
test("Run Selected runs one test case and opens it", () => {
  const src = js.slice(js.indexOf("host.querySelector('[data-sel-run]')"), js.indexOf("host.querySelector('[data-sel-move]')"))
  expect(src).toContain("t = picked[0]")
  expect(src).toContain("'/api/trails/' + encodeURIComponent(auto.id) + '/walk'")
  expect((src.match(/go\(\{ asp: cur\.project\.id, tc: t\.id \}\)/g) || []).length).toBe(2)
  // Nothing recorded yet: still open the test case, because that is where recording starts.
  expect(src).toContain("No AutoSim recorded for")
  expect(src).toContain("if (!auto) {")
  expect(src.indexOf("if (!auto) {")).toBeLessThan(src.indexOf("b.disabled = true"))
  // A failure keeps you where you are, with the reason and the selection intact.
  const fail = src.slice(src.indexOf("catch (e)"))
  expect(fail).not.toContain("go({")
  expect(fail).toContain("b.innerHTML = was")
  expect(fail).toContain("409")
})
test("Move to Group and Change Status use the product's dropdown, not a native select", () => {
  // A native <select>'s open list is drawn by the OS: no CSS reaches it, which is why those two
  // modals looked nothing like the rest of the product.
  const src = js.slice(js.indexOf("function bindTcSelection("), js.indexOf("function tcCsv("))
  expect(src).toContain("key: 'group_id', label: 'Group', type: 'dd'")
  expect(src).toContain("key: 'status', label: 'Status', type: 'dd'")
  expect(src).not.toContain("type: 'select'")
  // openForm has to build it, hold the pick, and hand it back at submit.
  const form = js.slice(js.indexOf("function openForm(opts)"), js.indexOf("async function confirmDanger("))
  expect(form).toContain("f.type === 'dd') ctl = mbDropdownHtml(id, f.label, f.options, v, {})")
  expect(form).toContain("bindDropdown(id, function (v) { ddVals[f.key] = v; ddSetValue(id, f.options, v) })")
  expect(form).toContain("if (f.type === 'dd') { vals[f.key] = ddVals[f.key]; continue }")
  // The caption is a span: a <label for> aimed at a button would eat the click that opens it.
  expect(form).toContain('f.type === \'dd\' ? \'<span class="field-l">\'')
})
test("the dropdown reaches the modal, which is mounted outside #aspRoot", () => {
  // ensureModal appends to <body>. Anything scoped to #aspRoot alone would miss it entirely:
  // unstyled markup for the CSS, and a dropdown that never opens for the handlers.
  expect(js).toContain("document.body.appendChild(bg)")
  for (const sel of [".mb-dd", ".mb-dd-btn", ".mb-dd-pop", ".mb-dd-opt", ".mb-dd-list"]) {
    const r = CSS.find((x: string) => x.slice(0, x.indexOf("{")).split(",").some((p: string) => p.trim() === "#aspRoot " + sel))
    expect(r).toBeDefined()
    expect(r!.slice(0, r!.indexOf("{"))).toContain("#aspModalBg " + sel)
  }
  expect(js).not.toContain("'#aspRoot .mb-dd[data-dd=")
  expect(js).not.toContain("querySelectorAll('#aspRoot .mb-dd')")
  expect(js).not.toContain("closest('#aspRoot .mb-dd')")
  // .modal is overflow:auto and these forms are short, so an absolutely-positioned list hangs
  // past the modal and is clipped (measured: 148px lost). In the flow, the modal grows instead.
  expect(rule(".mb-dd-pop")).toContain("position:absolute")
  const inModal = CSS.find((r: string) => r.startsWith("#aspModalBg .field .mb-dd-pop{")) || ""
  expect(inModal).toContain("position:static")
  // A dropdown is a button, so the saving state has to disable it like any other control.
  expect(js).toContain("querySelectorAll('input,textarea,select,.mb-dd-btn')")
  expect(js).toContain("querySelector('input:not([type=radio]),textarea,select,.mb-dd-btn')")
})
test("Change Category sets a category, and offers only real ones", () => {
  const src = js.slice(js.indexOf("host.querySelector('[data-sel-cat]')"), js.indexOf("host.querySelector('[data-sel-csv]')"))
  expect(src).toContain("key: 'category', label: 'Category', type: 'dd'")
  expect(src).toContain("{ category: v.category }")
  expect(src).toContain("api('PATCH', '/api/autosim-projects/'")
  expect(src).toContain("bulk('updated'")
  // From CATEGORY, the one source the chips and the filter also read — three lists cannot drift.
  expect(src).toContain("Object.keys(CATEGORY).map")
  // "All categories" is a filter value; setting it would write a category that does not exist.
  expect(src).not.toContain("tcCategoryOpts()")
  expect(src).not.toContain("'all'")
  expect(src).toContain("tcCommonValue(function (t) { return t.category || 'functional' }, 'functional')")
})
test("a bulk modal opens on the group/status/category the selection already shares, not a blind default", () => {
  // Screenshot that reported this: two test cases already in "tttt", Move to Group opened on
  // "Ungrouped" instead — it ignored what was already true and showed a value neither row had.
  // tcSelBarHtml only renders the bar; the dropdown's starting value is built later, in the
  // click handler, from the actual picked rows — that is where this has to be checked.
  const src = js.slice(js.indexOf("function bindTcSelection("), js.indexOf("function tcCsv("))
  expect(src).toContain("value: tcCommonValue(function (t) { return t.groupId || '' }, '')")
  expect(src).toContain("value: tcCommonValue(function (t) { return t.status }, 'active')")
  expect(src).toContain("value: tcCommonValue(function (t) { return t.category || 'functional' }, 'functional')")
  // The helper itself: agreement \u2192 the shared value; disagreement \u2192 the fallback, never a guess.
  const at = src.indexOf("var tcCommonValue = function")
  const helper = src.slice(at, src.indexOf("}\n", at) + 100)
  expect(helper).toContain("picked.every(function (t) { return get(t) === first }) ? first : fallback")
  // Defined ahead of every field that reads it, and reads the SAME `picked` the bar was built
  // from — not a second, possibly stale, lookup of the selection.
  expect(at).toBeGreaterThan(-1)
  expect(at).toBeLessThan(src.indexOf("data-sel-move"))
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
  // Short labels: the icons say "grouped" and "table", and the 258px the long ones took was the
  // difference between the \u22ee fitting on the row and not.
  expect(bar).toContain("['grouped', 'Grouped', IC.grouped]")
  expect(bar).toContain("['flat', 'Flat Table', IC.flat]")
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
test("every column gets a declared width, so two groups' tables cannot disagree on one", () => {
  // Grouped View renders one <table> per group (tcGroupedHtml calls tcTableHtml once per
  // section), and a native <table>'s default table-layout:auto sizes each one from only ITS OWN
  // rows — a short URL in one group and a long one in the next literally cannot end up the same
  // width unless the width is DECLARED, not left for the browser to infer from content.
  expect(rule(".tc-table")).toContain("table-layout:fixed")
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const grouped = T.tcTableHtml(T.tcFiltered(), false)
  const widths = [...grouped.matchAll(/<th[^>]*style="width:(\d+)%"[^>]*>/g)].map((m) => Number(m[1]))
  expect(widths.length).toBe(6)                 // every column but the checkbox and Group
  expect(widths.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(100)
  // Two groups with very different content must still declare the identical set of widths —
  // the actual guarantee the bug report needed: the same column, the same width, every time.
  const T2 = tcSandbox(tcCur([tc("b", "g2")], [{ id: "g2", name: "A very much longer group name" }]), tcSt())
  const other = T2.tcTableHtml(T2.tcFiltered(), false)
  const widthsB = [...other.matchAll(/<th[^>]*style="width:(\d+)%"[^>]*>/g)].map((m) => Number(m[1]))
  expect(widthsB).toEqual(widths)
})
test("the flat table's extra Group column gets its own declared share, not the grouped tables'", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const flat = T.tcTableHtml(T.tcFiltered(), true)
  const grouped = T.tcTableHtml(T.tcFiltered(), false)
  expect(flat).toContain('<th style="width:9%">Group</th>')
  // Flat still sums sanely on its own; it does not have to match the grouped set, since a flat
  // table and a grouped-section table never sit side by side needing to line up with each other.
  const widthsFlat = [...flat.matchAll(/<th[^>]*style="width:(\d+)%"[^>]*>/g)].map((m) => Number(m[1]))
  expect(widthsFlat.length).toBe(7)
  expect(widthsFlat.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(100)
  expect(widthsFlat).not.toEqual([...grouped.matchAll(/<th[^>]*style="width:(\d+)%"[^>]*>/g)].map((m) => Number(m[1])))
})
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
  expect(never.tcTableHtml(never.tcFiltered(), false)).toContain(">—<")
})
test("the row's play button is a placeholder too, and does not call the API", () => {
  const src = js.slice(js.indexOf("host.querySelectorAll('[data-tc-play]')"), js.indexOf("host.querySelectorAll('[data-tc-run]')"))
  expect(src).toContain("toast(")
  expect(src).not.toContain("api(")
})
test("the flat view's Group picker is capped, so the row menu is never pushed off the edge", () => {
  // Measured at 1400px: uncapped, the select sized to its longest group name and the table
  // overflowed by 47px, clipping the overflow menu. Capped, the overflow is 0.
  expect(rule(".tc-gchip")).toContain("max-width:170px")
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
  const src = js.slice(js.indexOf("querySelectorAll('[data-tc-all]')"), js.indexOf("querySelectorAll('[data-tmove]')"))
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
  // Measured in the browser at 1440px: 119px each across groups/statuses/categories/date/collapse.
  // Identical flex AND identical min-width is what makes them equal rather than just flexible.
  const r = rule(".tc-bar>.mb-dd,#aspRoot .tc-bar>.tc-date,#aspRoot .tc-bar>.btn")
  expect(r).toContain("flex:1 1 98px")
  expect(r).toContain("min-width:92px")
  expect(r).toContain("height:40px")
  // It has to be declared after .tc-bar .btn, which pins flex-shrink:0 at equal specificity —
  // declared before it, the button alone refused to shrink and broke the set.
  const mine = CSS.findIndex((x) => x.startsWith("#aspRoot .tc-bar>.mb-dd,"))
  const pin = CSS.findIndex((x) => x.startsWith("#aspRoot .tc-bar .btn{"))
  expect(pin).toBeGreaterThan(-1)
  expect(mine).toBeGreaterThan(pin)
  // The room comes from the layout toggle's padding, NOT from the search box: the search has
  // to stay the same width in both views, which a flexible one could never be.
  expect(rule(".tc-bar input[type=search]")).toContain("flex:0 0 248px")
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

// ── the test case detail page, as the Figma lays it out ─────────────────────────────────────
const tdSandbox = (cur: any) => {
  const names = ["tcSteps", "tcStepsHtml", "tcRow", "tcConfigHtml", "tdKpi"]
  const src = [decl("function mbSvg("), decl("var IC = {"), ...names.map((n) => decl("function " + n + "("))].join("\n")
  return new Function("esc", "fmtDate", "plural", "cur", src + "; return {" + names.join(",") + "}")(
    esc, fmtDate, (n: number, w: string) => n + " " + w + (n === 1 ? "" : "s"), cur) as any
}
const tdCur = () => ({ project: { id: "asp_x", name: "Mod" }, projectId: "p",
  groups: [{ id: "g1", name: "Regression" }], accounts: [] })
const tdTc = (o: any = {}) => ({ id: "t1", name: "Sample", status: "active", groupId: "g1",
  description: "1. First step\n2. Second step\n3. Third step", startUrl: "https://qa.example.test/",
  testAccountId: null, preconditions: "", expectedResult: "", requirementId: null, params: [],
  createdAt: 1, updatedAt: Date.parse("2026-12-17"), ...o })

test("the execution steps are a numbered list, and the list supplies the number", () => {
  const T = tdSandbox(tdCur())
  // The description is free text people write numbered. If the marker were kept, each row
  // would read "1. 1. First step".
  expect(T.tcSteps(tdTc())).toEqual(["First step", "Second step", "Third step"])
  expect(T.tcSteps(tdTc({ description: "- a\n* b\n\u2022 c" }))).toEqual(["a", "b", "c"])
  expect(T.tcSteps(tdTc({ description: "a\n\n\n  \nb" }))).toEqual(["a", "b"])   // blank lines are not steps
  expect(T.tcSteps(tdTc({ description: "" }))).toEqual([])
  expect(T.tcSteps({})).toEqual([])
  const html = T.tcStepsHtml(tdTc())
  expect((html.match(/<li>/g) || []).length).toBe(3)
  expect(html).toContain('<span class="td-step-n">1</span>')
  expect(html).toContain('<span class="td-step-n">3</span>')
  expect(html).not.toContain("1. First step")
})
test("a test case with no steps says so instead of rendering an empty list", () => {
  const T = tdSandbox(tdCur())
  expect(T.tcStepsHtml(tdTc({ description: "" }))).toContain("No steps yet")
  expect(T.tcStepsHtml(tdTc({ description: "" }))).not.toContain("<ol")
})
test("the configuration card carries one row per field, label and value", () => {
  const T = tdSandbox(tdCur())
  const html = T.tcConfigHtml(tdTc(), null)
  const labels = [...html.matchAll(/class="td-k">([^<]*)</g)].map((m) => m[1])
  expect(labels).toEqual(["Start URL", "Credentials", "Group", "Parameters", "Expected result", "Last updated"])
  expect(html).toContain("https://qa.example.test/")
  expect(html).toContain("None (runs without login)")
  expect(html).toContain('id="aspTcGroup"')
  expect(html).toContain("+ Add expected result")      // the Figma's call to action when it is unset
})
test("preconditions and the requirement keep a row when they hold something", () => {
  // The Figma's card does not list them, but both carry real content on this page today.
  // Losing their columns must not lose the data with them.
  const T = tdSandbox(tdCur())
  const bare = T.tcConfigHtml(tdTc(), null)
  expect(bare).not.toContain("Preconditions")          // nothing to show, so no empty row
  expect(bare).not.toContain("Requirement")
  const full = T.tcConfigHtml(tdTc({ preconditions: "App installed", requirementId: "r1" }), null)
  expect(full).toContain("Preconditions")
  expect(full).toContain("App installed")
  expect(full).toContain('id="aspTcReq"')              // filled in by the validation fetch
})
test("a credential shows its reference name over the address; a lost one says so", () => {
  const T = tdSandbox(tdCur())
  const withCred = T.tcConfigHtml(tdTc({ testAccountId: "ac1" }), { name: "admin", loginEmail: "a@x.test" })
  expect(withCred).toContain("<b>admin</b>")
  expect(withCred).toContain("a@x.test")
  // pointed at a credential that no longer exists: not the same as having none
  const lost = T.tcConfigHtml(tdTc({ testAccountId: "gone" }), null)
  expect(lost).toContain("No longer available")
  expect(lost).not.toContain("None (runs without login)")
})
test("each measure is its own card, five across", () => {
  const T = tdSandbox(tdCur())
  expect(T.tdKpi(7, "Runs")).toContain('class="md-panel td-kpi"')
  expect(T.tdKpi(7, "Runs")).toContain(">7<")
  expect(T.tdKpi(7, "Runs")).toContain(">Runs<")
  expect(rule(".td-kpis")).toContain("grid-template-columns:repeat(5,minmax(0,1fr))")
  // Search the end anchor FROM the start index: "td-hist" also appears in the CSS, far
  // earlier in the file, which made this slice empty and the loop below assert nothing.
  const at = js.indexOf("'<div class=\"td-kpis\">'")
  const src = js.slice(at, js.indexOf("td-hist", at))
  expect(src.length).toBeGreaterThan(100)
  for (const k of ["Runs", "Passed", "Failed", "Pass rate", "Last result"]) expect(src).toContain("'" + k + "'")
})
test("the header carries the design's four buttons, with Run the only filled one", () => {
  const src = js.slice(js.indexOf("'<div class=\"head td-head\">"), js.indexOf("'<div id=\"aspRuns\">"))
  expect(src).toContain("id=\"aspRun\"")
  expect(src).toContain("Re-record")
  expect(src).toContain("Export Script")
  expect(src).toContain("id=\"aspTcEdit\"")
  expect(src.match(/td-btn-go/g)!.length).toBe(1)        // exactly one filled button
  expect(rule(".td-btn-go")).toContain("background:var(--indigo)")
  // Delete is not one of the four, so it has to live somewhere: the overflow, not nowhere.
  expect(src).toContain("id=\"aspTcDel\"")
  expect(src).toContain("Delete test case")
  expect(src).toContain("data-tc-menu")
})
test("steps sit beside configuration, and stack before they get too narrow", () => {
  expect(rule(".td-split")).toContain("display:grid")
  expect(rule(".td-split")).toContain("minmax(0,1.45fr)")   // the steps column takes the slack
  expect(CSS.some((r: string) => r.includes("max-width:1000px") && r.includes(".td-split"))).toBe(true)
})
test("Copy steps copies what the list shows, numbers included", () => {
  const src = js.slice(js.indexOf("$('aspCopySteps').onclick"), js.indexOf("if ($('aspAddExpected'))"))
  expect(src).toContain("tcSteps(tc)")
  expect(src).toContain("(i + 1) + '. '")        // the numbers are on screen, so they are in the copy
  expect(src).toContain("navigator.clipboard.writeText")
  expect(src).toContain("Could not copy")        // a refused clipboard says so rather than lying
})
test("the Run and Re-record buttons keep their glyph after being clicked", () => {
  // Both set textContent to "Starting…" while they work. Restoring with textContent would
  // leave the label without its glyph, permanently, after the very first click.
  const run = js.slice(js.indexOf("$('aspRun').onclick"), js.indexOf("$('aspRerecord').onclick"))
  expect(run).toContain("var b = this, was = b.innerHTML")
  expect(run).toContain("b.innerHTML = was")
  const rec = js.slice(js.indexOf("async function record(btn, replace)"), js.indexOf("if ($('aspTcCreate'))"))
  expect(rec).toContain("var label = btn.innerHTML")
  expect(rec).toContain("btn.innerHTML = label")
})

test("everything below the header is one white card", () => {
  // The design puts breadcrumb, title and buttons on the page background and starts the card at
  // the measures. Wrapping the header too (or putting the class on #aspRoot, which also holds the
  // breadcrumb) is the mistake this pins.
  expect(CSS.some((r: string) => r.includes(".asp-sheet"))).toBe(false)
  const well = rule(".td-well")
  expect(well).toContain("background:var(--ink-2)")
  expect(well).toContain("border:1px solid var(--line)")
  expect(well).toContain("border-radius:14px")
  // Search the end anchor FROM the start: bindTcMenus is DEFINED earlier in the file, so a
  // plain indexOf would end the slice before it begins and assert nothing at all.
  const at = js.indexOf("'<div class=\"head td-head\">")
  const src = js.slice(at, js.indexOf("bindTcMenus()", at))
  expect(src.length).toBeGreaterThan(100)
  const wellAt = src.indexOf("'<div class=\"td-well\">'")
  expect(wellAt).toBeGreaterThan(src.indexOf("td-acts"))      // the header is above the card
  expect(wellAt).toBeLessThan(src.indexOf("aspRuns"))         // the measures are inside it
  expect(src).toContain("'<div id=\"aspVal\"></div></div>'")  // closed exactly once, at the end
  expect((src.match(/td-well/g) || []).length).toBe(1)
})
test("the cards inside the white card still read as cards", () => {
  // A white card on a white card is invisible. The measures have no header strip to give them an
  // edge, so they carry a fill; the panels get theirs from their tinted header instead.
  expect(rule(".td-kpi")).toContain("background:var(--ink-3)")
  expect(rule(".md-panel")).toContain("background:var(--ink-2)")
  expect(rule(".td-card-h")).toContain("background:var(--td-head-bg)")
  expect(rule(".td-hist thead tr")).toContain("background:var(--td-head-bg)")
})
test("every card header sits on its own tinted band", () => {
  // The design tints the band a shade cooler than the warm page background; it is what tells a
  // header apart from the white rows under it.
  const raw = (sel: string) => { const r = CSS.find((x: string) => x.startsWith(sel + "{")) || ""; return r.slice(r.indexOf("{") + 1, r.lastIndexOf("}")) }
  expect(raw(":root")).toBe("--td-head-bg:#f1f5f9")
  expect(rule(".td-card-h")).toContain("background:var(--td-head-bg)")
  expect(rule(".td-hist thead tr")).toContain("background:var(--td-head-bg)")
  // Through a token, not hard-coded: a light grey band would be a white stripe in dark mode.
  const dark = raw('[data-theme="dark"]')
  expect(dark).toContain("--td-head-bg:")
  expect(dark).not.toContain("#f1f5f9")
  for (const sel of [".td-card-h", ".td-hist thead tr"]) expect(rule(sel)).not.toContain("#f1f5f9")
})
test("the detail page drops the back link its breadcrumb already carries", () => {
  const at = js.indexOf("async function renderTestCase(")
  const call = js.slice(js.indexOf("crumbs([", at), js.indexOf("\n", js.indexOf("crumbs([", at)))
  expect(call).toContain("'Test Cases'")      // the breadcrumb is how you get back
  expect(call).not.toContain("Back to Test Cases")
  // The module detail page keeps its own: crumbs([]) leaves it nothing else to go back with.
  const md = js.slice(js.indexOf("async function renderProject("), at)
  expect(md).toContain("crumbs([], { to: { asp: 'list' }, label: 'Back to Modules' })")
})
test("the history table labels its last column, as the design does", () => {
  const at = js.indexOf('<div class="md-panel td-card td-hist">')
  const head = js.slice(at, js.indexOf("</thead>", at))
  expect(head).toContain('<th class="tc-actions-h">Actions</th>')
  expect(head).not.toContain("<th></th>")   // it used to be blank
  expect(rule(".tc-actions-h")).toContain("text-align:right")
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
  expect(bar).toContain("Add Test case")    // the trigger ends in a chevron, so no closing tag here
  expect(bar).toContain(">Run Group</button>")
})
test("the two section buttons are one button twice, told apart by their glyph alone", () => {
  const T = tcSandbox(tcCur([tc("a", "g1")]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  const btn = (cls: string) => { const at = html.indexOf('class="' + cls + '"'); expect(at).toBeGreaterThan(-1); return html.slice(at, html.indexOf("</button>", at)) }
  expect(btn("tc-gbtn tc-menu-btn")).toContain("<svg")     // Add Test case has a plus glyph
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
test("Ungrouped gets Add test case but no rename/delete: it is not a real group", () => {
  const T = tcSandbox(tcCur([tc("a", null)], []), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  // scope to the header bar: the test case rows below it carry their own overflow menus
  const bar = html.slice(html.indexOf("tc-group-bar"), html.indexOf("table-wrap"))
  expect(bar).toContain('data-tc-add=""')
  // One menu only, and it is the Add one — there is no group here to rename or delete.
  expect((bar.match(/data-tc-menu/g) || []).length).toBe(1)
  expect(bar).toContain("tc-addmenu")
  expect(bar).not.toContain("data-gedit")
  expect(bar).not.toContain("data-gdel")
  // The whole cluster (Add Test case, Run Group, menu) is right-aligned as one unit via
  // margin-left:auto, so a section missing its \u22ee is narrower than one that has it — and
  // being right-aligned, a NARROWER cluster starts further right. Without a same-size stand-in,
  // Add Test case and Run Group land at a different x in every section that lacks the real menu,
  // and the bars stop lining up with each other (the actual bug report: Charantra and Smoke's
  // buttons sat left of Ungrouped's, because only Ungrouped has no \u22ee to take up that space).
  expect(bar).toContain('<span class="tc-group-spacer" aria-hidden="true"></span>')
  expect(rule(".tc-group-spacer")).toContain("width:32px")
  expect(rule(".tc-group-spacer")).toContain("height:32px")
  // The real menu button it stands in for is the same 32\u00d732\u00d7: a mismatch would silently
  // reopen the gap this exists to close.
  expect(rule(".asp-ibtn")).toContain("width:32px")
  expect(rule(".asp-ibtn")).toContain("height:32px")
})
test("an open menu is not clipped by the section it sits in", () => {
  // .tc-group is overflow:hidden to round the table's corners into the section. That also cuts
  // off any popup reaching past the section: the WHOLE menu on a collapsed group, the lower half
  // on the last row. Measured before the fix: the section bar's menu was invisible.
  expect(rule(".tc-group")).toContain("overflow:hidden")
  expect(rule(".tc-group.menu-open")).toContain("overflow:visible")
  const bind = js.slice(js.indexOf("function bindTcMenus("), js.indexOf("function bindTcRows("))
  expect(bind).toContain("m.closest('.tc-group'); if (sec) sec.classList.toggle('menu-open', open)")
  // and it has to come back off, or the section stops rounding its table for good
  const close = js.slice(js.indexOf("function tcMenuCloseAll("), js.indexOf("function bindTcMenus("))
  expect(close).toContain("sec.classList.remove('menu-open')")
  expect(close).toContain("!sec.querySelector('[data-tc-menu].open')")
})
test("a row menu with no room below opens upward instead of clipping", () => {
  // .table-wrap sets overflow-x:auto with no overflow-y — CSS then computes the unset axis
  // as auto too, so a short group's table-wrap clips the popup to little more than its first
  // item. Measured before the fix: a 1-row group's menu showed only "Open test case".
  expect(rule(".tc-menu-pop")).toContain("top:calc(100% + 4px)")
  expect(rule(".tc-menu-pop.drop-up")).toContain("top:auto")
  expect(rule(".tc-menu-pop.drop-up")).toContain("bottom:calc(100% + 4px)")
  const bind = js.slice(js.indexOf("function bindTcMenus("), js.indexOf("function bindTcRows("))
  // Measured against the viewport, at open time — not guessed from the row's position on
  // the page, since the table can scroll but the viewport is what actually clips.
  expect(bind).toContain("var r = btn.getBoundingClientRect(), fits = window.innerHeight - r.bottom >= pop.offsetHeight + 8")
  expect(bind).toContain("pop.classList.toggle('drop-up', !fits)")
  // The check only runs on open — reopening always re-measures rather than reusing a stale
  // flag from wherever the page happened to be scrolled last time.
  expect(bind).toMatch(/if \(open\) \{\s*var r = btn\.getBoundingClientRect/)
})
test("a row menu is not clipped by .table-wrap's own box either", () => {
  // Flipping direction (above) only dodges the VIEWPORT edge. .table-wrap clips independently of
  // that — its own box ends right at the table's edge, not the viewport's, so a short table (a
  // 1-row group, or the last row of any group) clipped the popup regardless of which way it
  // opened. Measured live: with plenty of viewport room below, the popup's own bottom still
  // landed past table-wrap's bottom — table-wrap was still doing the cutting, not the viewport.
  expect(rule(".table-wrap.menu-open")).toContain("overflow:visible")
  const bind = js.slice(js.indexOf("function bindTcMenus("), js.indexOf("function bindTcRows("))
  expect(bind).toContain("var tw = m.closest && m.closest('.table-wrap'); if (tw) tw.classList.toggle('menu-open', open)")
  // and it has to come back off, same as .tc-group's own escape does
  const close = js.slice(js.indexOf("function tcMenuCloseAll("), js.indexOf("function bindTcMenus("))
  expect(close).toContain("document.querySelectorAll('#aspRoot .table-wrap.menu-open').forEach(function (tw) {")
  expect(close).toContain("if (!tw.querySelector('[data-tc-menu].open')) tw.classList.remove('menu-open')")
})
test("a section's Add Test case offers both ways in, into that section", () => {
  const T = tcSandbox(tcCur([tc("a", "g1"), tc("c", null)]), tcSt())
  const html = T.tcGroupedHtml(T.tcFiltered())
  for (const g of ['"g1"', '""']) {
    expect(html).toContain("data-tc-add=" + g)        // the wizard
    expect(html).toContain("data-tc-extract=" + g)    // and the document flow
  }
  expect((html.match(/data-tc-extract=/g) || []).length).toBe(2)
  // The trigger carries a chevron as well as the plus: it opens a menu now, and must say so.
  const at = html.indexOf('class="tc-gbtn tc-menu-btn"')
  const trigger = html.slice(at, html.indexOf("</button>", at))
  expect((trigger.match(/<svg/g) || []).length).toBe(2)
  // Both read their default group off tcState, so both land in the section you opened them from.
  const src = js.slice(js.indexOf("host.querySelectorAll('[data-tc-add]')"), js.indexOf("if (!picked.length) return"))
  expect(src).toContain("tcState.group = b.getAttribute('data-tc-add') || 'none'; openTestCaseWizard()")
  expect(src).toContain("tcState.group = b.getAttribute('data-tc-extract') || 'none'; uxOpen()")
  // Upload & Extract's shared step defaults its group from the same place.
  expect(js).toContain("group: (tcState.group !== 'all' && tcState.group !== 'none' ? tcState.group : '')")
})
test("one Drafted Test Cases tab, and it is the drafts one renamed", () => {
  const src = js.slice(js.indexOf("async function renderProject("), js.indexOf("function headActsHtml("))
  expect(src).toContain("['drafts', 'Drafted Test Cases', nDrafts || null, IC.history]")
  expect(src).not.toContain("['history',")
  expect((src.match(/Drafted Test Cases/g) || []).length).toBe(1)
  expect(js).toContain("if (tab === 'drafts') return drawDrafts()")
  // the separate renderer is gone, not left dangling
  expect(js).not.toContain("drawHistory")
  expect(js).not.toContain("histState")
})

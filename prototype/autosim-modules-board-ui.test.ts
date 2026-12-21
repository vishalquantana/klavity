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
  "moduleTableHtml", "envOptions", "modCaseTitle", "ddLabel", "ddOptionsHtml", "mbDropdownHtml", "envDdOptions"]

const esc = (x: any) => String(x == null ? "" : x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as any)[c])
const fmtDate = (ms: number) => (ms ? "Nov 23, 2026" : "")
const urlFor = (s: any) => "/dashboard?asp=" + s.asp + "#autosims"
const navLink = (s: any, label: string) => '<a href="' + esc(urlFor(s)) + '">' + esc(label) + "</a>"

const DD_SEARCH_MIN = constant("DD_SEARCH_MIN")
const src = [decl("var IC = {"), `var DD_SEARCH_MIN = ${DD_SEARCH_MIN}`, decl("var SORT_OPTS = [", "[", "]"),
  ...NAMES.map((n) => decl("function " + n + "("))].join("\n")
const M = new Function("esc", "fmtDate", "navLink", "urlFor",
  src + "; return Object.assign({IC_ALERT_MARK: IC.alert.slice(0, 28), IC, SORT_OPTS, DD_SEARCH_MIN}, {" + NAMES.join(",") + "})")(esc, fmtDate, navLink, urlFor) as any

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
  expect(tiles).toContain("gap:12px")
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

test("the stat grid uses one gap in both directions, at the design's 12px", () => {
  // Figma: tile 1 is 151 wide and tile 2 starts at x=163, so the gap between them is 12.
  // `gap` is shorthand for row and column alike, so the two can never drift apart.
  const g = rule(".mb-tiles")
  expect(g).toContain("gap:12px")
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

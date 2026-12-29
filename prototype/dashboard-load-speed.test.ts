// KD-3192: opening the dashboard (after login, or on a project switch, which is a full page load) was slow because the page
// asked for its data only after ~2 MB of HTML was parsed, then built the hidden Tickets board before showing anything.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

function extractFn(src: string, sig: string): string {
  const i = src.indexOf(sig); if (i < 0) throw new Error("not found: " + sig)
  for (let j = src.indexOf("{", i), d = 0; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) return src.slice(i, j + 1) }
  throw new Error("unbalanced: " + sig)
}

const HTML = readFileSync(join(import.meta.dir, "public/dashboard.html"), "utf8").replace(/\r\n/g, "\n")
const SERVER = readFileSync(join(import.meta.dir, "server.ts"), "utf8").replace(/\r\n/g, "\n")

// ── the early request in <head> ──
const at = HTML.indexOf("window.__klavEarlyDash = { url")
const EARLY = HTML.slice(HTML.lastIndexOf("<script>", at) + 8, HTML.indexOf("</script>", at))
const UID = "a".repeat(32)
function runEarly(o: { search?: string; cookie?: string; last?: Record<string, string>; bootProject?: string; navType?: string }) {
  const calls: string[] = [], window: any = {}
  new Function("window", "document", "location", "localStorage", "performance", "fetch", EARLY)(
    window,
    { cookie: o.cookie ?? "", querySelector: () => (o.bootProject ? { getAttribute: () => o.bootProject } : null) },
    { search: o.search ?? "" }, { getItem: (k: string) => o.last?.[k] ?? null },
    { getEntriesByType: () => [{ type: o.navType ?? "navigate" }] },
    (u: string) => { calls.push(u); return Promise.resolve({ status: 200 }) })
  return { calls, early: window.__klavEarlyDash }
}

test("the data request is sent from <head>, after project-history.js and before the page body", () => {
  expect(at).toBeGreaterThan(HTML.indexOf('src="/project-history.js"'))
  expect(at).toBeLessThan(HTML.indexOf("</head>"))
})
test("it asks for the same project load() will: URL, then booted ticket, then this user's last project", () => {
  const last = { ["klav:dash:last:" + UID]: "proj_last", "klav:dash:last:": "proj_other" }, cookie = "x=1; klav_uid=" + UID
  expect(runEarly({ search: "?project=proj_url", bootProject: "proj_boot", last, cookie }).calls).toEqual(["/api/dashboard?project=proj_url"])
  expect(runEarly({ bootProject: "proj_boot", last, cookie }).calls).toEqual(["/api/dashboard?project=proj_boot"])
  expect(runEarly({ last, cookie }).calls).toEqual(["/api/dashboard?project=proj_last"])
  expect(runEarly({}).calls).toEqual(["/api/dashboard"])
})
test("nothing is sent on Back/Forward (project-history.js may be leaving for another project)", () => {
  expect(runEarly({ search: "?project=proj_old", navType: "back_forward" }).calls).toEqual([])
})
test("dashTakeEarly hands the response out once, and only for the exact same URL", () => {
  const src = extractFn(HTML, "function dashTakeEarly(url)")
  const make = () => { const window: any = { __klavEarlyDash: { url: "/api/dashboard?project=A" } }; return new Function("window", src + "; return dashTakeEarly")(window) }
  const take = make()
  expect(take("/api/dashboard?project=A")).toBeTruthy()
  expect(take("/api/dashboard?project=A")).toBeNull()
  expect(make()("/api/dashboard?project=B")).toBeNull()
})

// ── the hidden board ──
test("the Tickets board is painted only while the Tickets view is showing", () => {
  const src = extractFn(HTML, "function renderBoardIfShown()")
  const run = (view: string, skeleton: boolean) => {
    let painted = 0; const board = { innerHTML: "before", querySelector: () => (skeleton ? {} : null) }
    new Function("document", "$", "renderTicketsKanban", src + "; renderBoardIfShown()")({ body: { getAttribute: () => view } }, () => board, () => { painted++ })
    return { painted, html: board.innerHTML }
  }
  expect(run("tickets", true)).toEqual({ painted: 1, html: "before" })
  expect(run("overview", false)).toEqual({ painted: 0, html: "before" })
  expect(run("overview", true)).toEqual({ painted: 0, html: "" })   // no leftover skeleton to be reported as "Couldn't load"
  expect(extractFn(HTML, "function renderTickets()")).not.toContain("renderTicketsKanban(")
})
test("no ticket detail panel is built per row or per card", () => {
  expect(extractFn(HTML, "function renderTickets()")).not.toContain("buildTktDetail(")
  expect(extractFn(HTML, "function renderTicketsKanban(")).not.toContain("buildTktDetail(")
})

// ── the server ──
test("/api/dashboard reads contacts and reporters in the same wave as the rest", () => {
  const i = SERVER.indexOf("simObsPerSim, contactRows, reporters] = await Promise.all([")
  expect(i).toBeGreaterThan(-1)
  const wave = SERVER.slice(i, SERVER.indexOf("const feedbackTickets = feedbackTicketsRes.rows", i))
  expect(wave).toContain("listProjectContacts(projectId)")
  expect(wave).toContain("listProjectReporters(projectId)")
})

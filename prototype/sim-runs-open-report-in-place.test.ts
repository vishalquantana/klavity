// KD-3308: clicking "Report" / "Open report" on Sim run history stopped a running video / issue recording. Run history is
// shown inside the dashboard shell's #simDetailFrame; the frame sent every link to the TOP window
// (window.top.location.href = "/dashboard?…#triage/<id>"), which reloaded the whole shell — and with it the report widget
// that owns the recording. The shell now routes such links in place (window.klavOpenFromFrame), so it never reloads.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const read = (f: string) => readFileSync(join(import.meta.dir, "public", f), "utf8").replace(/\r\n/g, "\n")
const DASH = read("dashboard.html")
const RUNS = read("sim-runs.html")
const PROFILE = read("sim-profile.html")

function extractFn(src: string, sig: string): string {
  const i = src.indexOf(sig); if (i < 0) throw new Error("not found: " + sig)
  let j = src.indexOf("{", i + sig.length - 1), d = 0
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}") { d--; if (d === 0) return src.slice(i, j + 1) } }
  throw new Error("unbalanced")
}

const VIEWS = ["overview", "tickets", "triage", "recurring", "sims", "autosims", "snap", "pagebugs", "guards", "team", "settings"]
function harness(curPid = "p1") {
  const calls: string[] = []
  const win: any = {
    klavCloseSimDetail: () => calls.push("closeDetail"),
    klavSetFromSimRun: (run: string, t: string) => calls.push(`fromRun:${run}:${t}`),
    scrollTo: () => { },
  }
  const env = {
    window: win,
    location: { href: "http://localhost:4317/sim-runs?project=p1#sims", origin: "http://localhost:4317" },
    curProjId: () => curPid,
    VIEWS,
    setView: (v: string) => calls.push("setView:" + v),
  }
  const fnSrc = extractFn(DASH, "window.klavOpenFromFrame = function (href)").replace(/^window\.klavOpenFromFrame = /, "return ")
  const fn = new Function(...Object.keys(env), fnSrc)(...Object.values(env))
  return { fn, calls, win }
}

test("an Open report link opens that report in place — no page load", () => {
  const h = harness()
  const ok = h.fn("/dashboard?project=p1&fromRun=run9#triage/fb_1")
  expect(ok).toBe(true)
  expect(h.win._pendingTriageFocus).toBe("fb_1")
  expect(h.calls).toEqual(["closeDetail", "fromRun:run9:fb_1", "setView:triage"])
})

test("a plain view link switches view in place", () => {
  const h = harness()
  expect(h.fn("/dashboard?project=p1#triage")).toBe(true)
  expect(h.calls).toEqual(["closeDetail", "setView:triage"])
})

test("links it cannot route here fall back to normal navigation", () => {
  expect(harness().fn("/dashboard?project=OTHER#triage/fb_1")).toBe(false)   // another project → needs a real load
  expect(harness().fn("/sim-runs?project=p1&run=r1")).toBe(false)            // not the dashboard
  expect(harness().fn("https://example.com/dashboard#triage/x")).toBe(false) // another origin
  expect(harness().fn("/dashboard?project=p1#not-a-view")).toBe(false)
})

test("both framed pages try the in-place route before sending the top window anywhere", () => {
  for (const src of [RUNS, PROFILE]) {
    const a = src.indexOf("window.parent.klavOpenFromFrame(h)")
    const b = src.indexOf("window.top.location.href = h")
    expect(a).toBeGreaterThan(0)
    expect(a).toBeLessThan(b)
  }
})

test("the shell hands ?fromRun= over so the report still offers Back to Sim run", () => {
  expect(DASH).toContain("window.klavSetFromSimRun = function (run, ticket)")
})

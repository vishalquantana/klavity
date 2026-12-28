// KD-2877 follow-up: selecting a run starts the screenshot and diff requests at once (they only need ids the slim list row already has),
// in parallel with the full-run fetch, instead of after it.
import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/sim-runs.html").text()
const scripts = [...HTML.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([^]*?)<\/script>/g)].map((m) => m[1])
const PAGE = scripts.reduce((a, b) => (b.length > a.length ? b : a), "")

function body(marker: string): string {
  const i = PAGE.indexOf(marker)
  if (i < 0) throw new Error("marker not found: " + marker)
  let j = i; while (PAGE[j] !== "{") j++
  let d = 0
  for (; j < PAGE.length; j++) { if (PAGE[j] === "{") d++; else if (PAGE[j] === "}") { d--; if (d === 0) return PAGE.slice(i, j + 1) } }
  throw new Error("unbalanced: " + marker)
}

test("the page script still parses", () => { expect(() => new Function(PAGE)).not.toThrow() })

test("showRun prefetches the screenshot and diff before it awaits the full run", () => {
  const f = body("function showRun(")
  expect(f.indexOf("prefetchRunExtras(run)")).toBeGreaterThan(0)
  expect(f.indexOf("prefetchRunExtras(run)")).toBeLessThan(f.indexOf("fetchFullRun(run.id)"))
})

test("prefetch only needs the slim row: screenshotId + run id, and skips placeholder ids", () => {
  const f = body("function prefetchRunExtras(")
  expect(f).toContain("run.screenshotId")
  expect(f).toContain("no-s3-")
  expect(f).toContain("diffFor(run.id)")
})

test("renderScreenshot / renderDiff share those requests instead of fetching again", () => {
  expect(body("async function renderScreenshot(")).toContain("shotUrlFor(sid)")
  expect(body("async function renderScreenshot(")).not.toContain('fetch("/api/screenshots/')
  expect(body("async function renderDiff(")).toContain("diffFor(run.id)")
  expect(body("async function renderDiff(")).not.toContain("fetch(")
})

test("a shared request runs once and a failed one is not cached", async () => {
  const calls: string[] = []
  let fail = true
  const fetchStub = (u: string) => { calls.push(u); return Promise.resolve(fail ? { ok: false } : { ok: true, json: async () => ({ url: "https://s/x.png", diff: {} }) }) }
  const state = { shotCache: {} as Record<string, string> }
  const src = body("const shotFetches").replace(/^const shotFetches[^;]*;/, "") // not a block; build helpers directly below
  void src
  const helpers = PAGE.slice(PAGE.indexOf("const shotFetches"), PAGE.indexOf("function prefetchRunExtras("))
  const api = new Function("fetch", "state", helpers + "\nreturn { shotUrlFor, diffFor }")(fetchStub, state) as any
  expect(await api.shotUrlFor("s1")).toBeNull()        // failed -> null, not cached
  fail = false
  const [a, b] = await Promise.all([api.shotUrlFor("s1"), api.shotUrlFor("s1")])
  expect(a).toBe("https://s/x.png"); expect(b).toBe("https://s/x.png")
  expect(calls.filter((c) => c.includes("/api/screenshots/s1")).length).toBe(2)   // 1 failed + 1 shared success
  expect(await api.shotUrlFor("s1")).toBe("https://s/x.png")                        // now from cache
  expect(calls.filter((c) => c.includes("/api/screenshots/s1")).length).toBe(2)
})

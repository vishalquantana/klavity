// KD-3279 (BUG-06): the single-ticket view is ~230 KB of the dashboard's main script that most page views never use. It sits in
// /*klav-lazy:ticket*/ … /*klav-lazy:end*/ regions, which the build lifts into a lazy file. The only way back into it from the rest of
// the page is openSingleTicket (stubbed in the page head). These tests keep that boundary honest.
import { describe, expect, test } from "bun:test"
import { extractInlineAssets, splitLazyRegions } from "./lib/page-assets"
import manifest from "./lib/dashboard-lazy-ticket-names.json"

const html = await Bun.file(import.meta.dir + "/public/dashboard.html").text()
const mainBlock = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((b) => b.length > 1_000_000)!
const { main, lazy } = splitLazyRegions(mainBlock)
const lazyJs = lazy.get("ticket") ?? ""
// Words of the code only: comments (a // comment may name a function without calling it) are dropped.
const stripComments = (s: string) => s.replace(/<!--[\s\S]*?-->/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[\s;{}),])\/\/.*$/gm, "$1")
const words = (s: string) => new Set(stripComments(s).match(/[A-Za-z_$][\w$]*/g))

describe("ticket view lazy regions", () => {
  test("every start marker has an end marker and nothing nests", () => {
    expect((mainBlock.match(/\/\*klav-lazy:ticket\*\//g) || []).length).toBe((mainBlock.match(/\/\*klav-lazy:end\*\//g) || []).length)
    expect(lazyJs).not.toContain("klav-lazy:")
  })
  test("a big share of the main script moves out", () => {
    expect(lazyJs.length).toBeGreaterThan(200_000)
    expect(main.length).toBeLessThan(mainBlock.length - 200_000)
  })
  test("both halves are valid scripts", () => {
    const t = new Bun.Transpiler({ loader: "js" })
    expect(() => t.transformSync(main)).not.toThrow()
    expect(() => t.transformSync(lazyJs)).not.toThrow()
  })
  test("the rest of the page only reaches in through the entry point", () => {
    const outside = words(main + html.replace(mainBlock, ""))
    const leaked = manifest.names.filter((n) => outside.has(n))
    // If this fails, code outside the regions started using something that lives in them. Either move that code into the regions too,
    // or take the function out of them — and regenerate lib/dashboard-lazy-ticket-names.json.
    expect(leaked).toEqual([])
    const inside = words(lazyJs)
    expect(manifest.names.filter((n) => !inside.has(n))).toEqual([])
    for (const e of manifest.entry) expect(outside.has(e)).toBe(true)
  })
  test("the built page loads the lazy file on demand and has a stub for the entry point", () => {
    const built = extractInlineAssets(html.replaceAll("__APP_VERSION__", "t"), "dash")
    expect(built.html).toMatch(/<meta name="klav-lazy-ticket" content="\/assets\/dash-\d+\.[a-z0-9]+\.js" \/>\s*<script>window\.klavLazyEager&&klavLazyEager\("ticket"\)<\/script>/)
    const bodies = [...built.assets.values()].map((a) => a.body)
    expect(bodies.some((b) => b.includes("function openSingleTicket") || b.includes("openSingleTicket(")) ).toBe(true)
    expect(built.html).toContain('ticket: ["openSingleTicket"]')
  })
})

// KD-3279 (BUG-06): the single-ticket view is ~230 KB of the dashboard's main script that most page views never use. It sits in
// /*klav-lazy:ticket*/ … /*klav-lazy:end*/ regions, which the build lifts into a lazy file. The only way back into it from the rest of
// the page is openSingleTicket (stubbed in the page head). These tests keep that boundary honest.
import { describe, expect, test } from "bun:test"
import { extractInlineAssets, splitLazyRegions } from "./lib/page-assets"
import ticketManifest from "./lib/dashboard-lazy-ticket-names.json"
import viewsManifest from "./lib/dashboard-lazy-views-names.json"

const html = await Bun.file(import.meta.dir + "/public/dashboard.html").text()
const mainBlock = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((b) => b.length > 1_000_000)!
const { main, lazy } = splitLazyRegions(mainBlock)
const lazyJs = lazy.get("ticket") ?? ""
const viewsJs = lazy.get("views") ?? ""
// Words of the code only: comments (a // comment may name a function without calling it) are dropped.
const stripComments = (s: string) => s.replace(/<!--[\s\S]*?-->/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[\s;{}),])\/\/.*$/gm, "$1")
const words = (s: string) => new Set(stripComments(s).match(/[A-Za-z_$][\w$]*/g))

describe("ticket view lazy regions", () => {
  test("every start marker has an end marker and nothing nests", () => {
    const starts = (mainBlock.match(/\/\*klav-lazy:(?:ticket|views)\*\//g) || []).length
    expect(starts).toBe((mainBlock.match(/\/\*klav-lazy:end\*\//g) || []).length)
    expect(lazyJs).not.toContain("klav-lazy:")
    expect(viewsJs).not.toContain("klav-lazy:")
    expect(mainBlock.match(/\/\*klav-lazy:(\w+)\*\//g)!.every((m) => /ticket|views|end/.test(m))).toBe(true)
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
    const outside = words(main + viewsJs + html.replace(mainBlock, ""))
    const leaked = ticketManifest.names.filter((n) => outside.has(n))
    // If this fails, code outside the regions started using something that lives in them. Either move that code into the regions too,
    // or take the function out of them — and regenerate lib/dashboard-lazy-ticket-names.json.
    expect(leaked).toEqual([])
    const inside = words(lazyJs)
    expect(ticketManifest.names.filter((n) => !inside.has(n))).toEqual([])
    for (const e of ticketManifest.entry) expect(outside.has(e)).toBe(true)
  })
  test("the views block (settings, recurring, triage extras, bulk actions, ...) is only reached through its async entry points", () => {
    expect(viewsJs.length).toBeGreaterThan(100_000)
    expect(() => new Bun.Transpiler({ loader: "js" }).transformSync(viewsJs)).not.toThrow()
    // Code in the ticket block counts as "outside" too: it reaches the views block through the stubs, like the main script does.
    const outside = words(main + lazyJs + html.replace(mainBlock, ""))
    expect(viewsManifest.names.filter((n) => outside.has(n))).toEqual([])
    const inside = words(viewsJs)
    expect(viewsManifest.names.filter((n) => !inside.has(n))).toEqual([])
    for (const e of viewsManifest.entry) {
      expect(outside.has(e)).toBe(true)
      expect(new RegExp(`async function ${e.replace(/\$/g, "\\$")}\\b`).test(viewsJs)).toBe(true) // the stub returns a promise, so every entry must too
      expect(html).toContain(`"${e}"`) // and has a stub in the page head
    }
  })
  test("the built page loads the lazy file on demand and has a stub for the entry point", () => {
    const built = extractInlineAssets(html.replaceAll("__APP_VERSION__", "t"), "dash")
    expect(built.html).toMatch(/<meta name="klav-lazy-ticket" content="\/assets\/dash-\d+\.[a-z0-9]+\.js" \/>\s*<script>window\.klavLazyEager&&klavLazyEager\("ticket"\)<\/script>/)
    const bodies = [...built.assets.values()].map((a) => a.body)
    expect(bodies.some((b) => b.includes("function openSingleTicket") || b.includes("openSingleTicket(")) ).toBe(true)
    expect(built.html).toContain('ticket: ["openSingleTicket"]')
  })
})

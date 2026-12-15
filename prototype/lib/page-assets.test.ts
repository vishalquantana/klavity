// KD-3279: the dashboard's big inline blocks are served as cacheable files without changing what the page does.
import { test, expect } from "bun:test"
import { join } from "node:path"
import { extractInlineAssets, minifyCss, minifyJs } from "./page-assets"

const DASH = await Bun.file(join(import.meta.dir, "..", "public", "dashboard.html")).text()
const pad = "/* " + "x".repeat(5000) + " */"

test("CSS: comments and whitespace go; strings, url() and meaningful spaces stay", () => {
  expect(minifyCss(`a  b { color : red ; /* c { } */\n content: "a  /* b */ ;  {" }\n.x/**/.y { width: calc(1px + 2px) }`))
    .toBe(`a b{color : red;content: "a  /* b */ ;  {"}.x.y{width: calc(1px + 2px)}`)
  expect(minifyCss(`i{background:url(data:image/svg+xml;x;y)}`)).toBe(`i{background:url(data:image/svg+xml;x;y)}`)
})

test("JS: a function declared in a block keeps its visibility after the block (original is shipped)", () => {
  const src = "{ function f(){ return 7 } }\nglobalThis.__r = f()"
  expect(minifyJs(src)).toBe(src)
  expect(minifyJs("const a = 1; // note\nconst b = 2")).not.toContain("note")
  expect(minifyJs("this is not js (")).toBe("this is not js (")
})

test("blocks stay in place and in order; placeholders, modules and small blocks stay inline", () => {
  const { html, assets } = extractInlineAssets(
    `<style id="s">a { b: c } ${pad}</style><p>1</p><script>var a=1 ${pad}</script><script>"__POSTHOG_KEY__" ${pad}</script><script type="module">${pad}</script><script>tiny()</script>`, "t")
  expect(assets.size).toBe(2)
  expect(html).toMatch(/^<link rel="stylesheet" id="s" href="\/assets\/t-0\.\w+\.css" \/><p>1<\/p><script src="\/assets\/t-1\.\w+\.js"><\/script><script>"__POSTHOG_KEY__"/)
  expect(html).toContain("<script>tiny()</script>")
})

test("the real dashboard: every served script parses, and the HTML drops by more than 80%", () => {
  const { html, assets } = extractInlineAssets(DASH, "dash")
  expect(html.length).toBeLessThan(DASH.length * 0.2)
  for (const [path, a] of assets) if (path.endsWith(".js")) expect(() => new Function(a.body)).not.toThrow()
  expect(html).not.toMatch(/<\/style>\s*<\/style>/)
})

test("the real dashboard: minified CSS has the same rules as the source", () => {
  const { assets } = extractInlineAssets(DASH, "dash")
  const count = (s: string, c: string) => s.split(c).length
  const src = [...DASH.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).filter((b) => b.length >= 4000).map((b) => b.replace(/\/\*[\s\S]*?\*\//g, "")).join("")
  const out = [...assets].filter(([p]) => p.endsWith(".css")).map(([, a]) => a.body).join("")
  for (const c of ["{", "}", ";"]) expect(count(out, c)).toBe(count(src, c))
})

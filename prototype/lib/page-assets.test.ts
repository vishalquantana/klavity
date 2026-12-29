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

test("KD-3279: a data-lazy script is lifted but the page gets a <meta> URL holder instead of a script tag", () => {
  const { html, assets } = extractInlineAssets(`<p>1</p><script data-lazy="autosims">var a=1 ${pad}</script><script>var b=2 ${pad}</script>`, "t")
  const [[path, asset]] = [...assets].filter(([p]) => p.startsWith("/assets/t-0."))
  expect(asset.body).toContain("var a=1")
  expect(html).toContain(`<meta name="klav-lazy-autosims" content="${path}" />`)
  expect(html).not.toContain('data-lazy')
  // the other block is a normal lifted script and numbering continues
  expect(html).toMatch(/<script src="\/assets\/t-1\.[\w]+\.js"><\/script>/)
  // a small data-lazy block, or one with extra attributes, is left alone
  expect(extractInlineAssets(`<script data-lazy="x">var a=1</script>`, "t").assets.size).toBe(0)
  expect(extractInlineAssets(`<script data-lazy="x" type="module">${pad}</script>`, "t").assets.size).toBe(0)
})

test("KD-3279: the real dashboard's AutoSims/Guards block is lazy and its callers have stubs", () => {
  const { html, assets } = extractInlineAssets(DASH.replace(/\r\n/g, "\n"), "dash")
  const m = /<meta name="klav-lazy-autosims" content="(\/assets\/dash-\d+\.\w+\.js)" \/>/.exec(html)
  expect(m).not.toBeNull()
  const body = assets.get(m![1])!.body
  for (const fn of ["initTrailsView", "loadExpectations", "openWizard", "klavOpenDraftReview", "klavStartAutosimForTestCase"]) {
    expect(body).toContain(`window.${fn}`)                    // the lazy block defines it...
    expect(html).toContain(`"${fn}"`)                          // ...and the head script stubs it until then
  }
  expect(html).toContain("window.klavLazy = function")
  expect(() => new Function(body)).not.toThrow()               // and the lifted block still parses
})

test("a stylesheet splitter turns the main <style> into a critical link plus a part the page fetches on demand", () => {
  const css = "a{color:red}" + "x".repeat(4100).replace(/x/g, "") + ".pad{margin:0;" + "padding:1px;".repeat(400) + "}b{color:blue}"
  const html = `<head><style>${css}</style><style id="later">${"c{top:0}".repeat(600)}</style></head>`
  const { html: out, assets } = extractInlineAssets(html, "t", (c) => ({ critical: c.replace("b{color:blue}", ""), deferred: "b{color:blue}" }))
  // the second part is announced in a meta (klavRestCss / klavRestBoot fetch it), not linked: it must not be fetched at load
  expect(out).toMatch(/<meta name="klav-rest-css" content="\/assets\/t-1\.[a-z0-9]+\.css" \/>/)
  expect(out).not.toContain('media="print"')
  expect(out).toContain("<noscript><link rel=\"stylesheet\" href=")
  const bodies = [...assets.values()].map((a) => a.body)
  expect(bodies.some((b) => b === "b{color:blue}")).toBe(true)
  expect(bodies.filter((b) => b.includes("b{color:blue}")).length).toBe(1)
  // the next block is still an ordinary stylesheet link, after the critical one
  expect(out.indexOf("klav-rest-css")).toBeLessThan(out.indexOf('id="later"'))
})

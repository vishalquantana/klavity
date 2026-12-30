// KD-3279: page-weight helpers for big single-file pages (dashboard.html is ~2 MB of inline CSS + JS).
//
// The source file stays ONE file. When the server builds the page it lifts the large inline <style>/<script> blocks out into
// content-hashed files (/assets/…), so the browser caches (and keeps the compiled code of) ~1.8 MB instead of downloading and
// re-parsing it on every page view. Blocks keep their position and stay classic, blocking scripts, so execution order, the
// shared global scope and the CSS cascade are exactly what they were inline.

export type PageAsset = { body: string; type: string }

const MIN_BYTES = 4000
const BLOCK_RE = /<(script|style)((?:\s[^>]*)?)>([\s\S]*?)<\/\1>/gi
const PLACEHOLDER_RE = /__[A-Z][A-Z_]{3,}__/ // filled in per response → has to stay in the HTML
export const IMMUTABLE = "public, max-age=31536000, immutable"

export function contentHash(body: string | ArrayBuffer | Uint8Array): string {
  return Bun.hash(body as any).toString(36)
}

// Whitespace + comments only: no renaming, no dead-code removal.
export function minifyJs(src: string): string {
  try {
    const out = new Bun.Transpiler({ loader: "js", minifyWhitespace: true, deadCodeElimination: false, treeShaking: false } as any).transformSync(src)
    // Bun rewrites a function declared inside a block ({ function f(){} }) to `let f=function…`, which hides f from code after the
    // block. If that ever happens, ship the original instead of a subtly different program.
    const blockFns = (s: string) => (s.match(/\blet [\w$]+\s*=\s*(?:async )?function\b/g) || []).length
    return out && blockFns(out) === blockFns(src) ? out : src
  } catch {
    return src
  }
}

// Comments and redundant whitespace only. Strings and url(…) are copied through untouched.
const CSS_KEEP = String.raw`"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'|url\([^)"']*\)`
const CSS_GAP_RE = new RegExp(String.raw`(${CSS_KEEP})|(?:\/\*[\s\S]*?\*\/|\s)+`, "g")
const CSS_PUNCT_RE = new RegExp(String.raw`(${CSS_KEEP})| ?([{};]) ?`, "g")
export function minifyCss(src: string): string {
  return src
    // A comment on its own is not a separator (`a/**/b`), so only leave a space where there really was one.
    .replace(CSS_GAP_RE, (m, keep) => keep ?? (/\s/.test(m.replace(/\/\*[\s\S]*?\*\//g, "")) ? " " : ""))
    .replace(CSS_PUNCT_RE, (_m, keep, p) => keep ?? p)
    .trim()
}

// KD-3279: `splitCss` (optional) cuts the page's main (attribute-less) stylesheet into a critical part and a part that is not needed for
// the first paint. The second part is announced in <meta name="klav-rest-css"> and fetched by the page when it is needed (first
// interaction, a view other than Overview, or 8 s after load), so it never competes with the first paint. cascadeConflicts() keeps any
// rule whose place in the cascade could matter (relative to the stylesheets that follow) in the first part, so loading order is moot.
// KD-3279: parts of a big script can be marked /*klav-lazy:NAME*/ ... /*klav-lazy:end*/ (whole top-level statements only). The build lifts them
// out of that script, in order, into one lazy file per NAME that klavLazy(NAME) loads on first use (see the head of dashboard.html).
const LAZY_REGION_RE = /\/\*klav-lazy:([\w-]+)\*\/([\s\S]*?)\/\*klav-lazy:end\*\//g
export function splitLazyRegions(js: string): { main: string; lazy: Map<string, string> } {
  const lazy = new Map<string, string>()
  const main = js.replace(LAZY_REGION_RE, (_m, name: string, body: string) => {
    lazy.set(name, (lazy.get(name) ?? "") + body + "\n")
    return ""
  })
  return { main, lazy }
}

export type CssSplitter = (css: string) => { critical: string; deferred: string }
export function extractInlineAssets(html: string, name: string, splitCss?: CssSplitter): { html: string; assets: Map<string, PageAsset> } {
  const assets = new Map<string, PageAsset>()
  let n = 0
  let split = false
  const out = html.replace(BLOCK_RE, (whole, tag: string, attrs: string, body: string) => {
    // Only plain blocks (optionally with an id): src=, type=module, JSON etc. are left alone.
    // KD-3279: <script data-lazy="name"> is also accepted. It is lifted like any other block, but instead of a script tag the page gets
    // <meta name="klav-lazy-name" content="/assets/…"> and the script is only fetched when the page's klavLazy("name") asks for it.
    const lazy = tag.toLowerCase() === "script" ? /^\s+data-lazy="([\w-]+)"\s*$/.exec(attrs)?.[1] : undefined
    if (body.length < MIN_BYTES || !(lazy || /^(?:\s+id="[\w-]+")?\s*$/.test(attrs)) || PLACEHOLDER_RE.test(body)) return whole
    const js = tag.toLowerCase() === "script"
    if (js && !lazy && body.includes("/*klav-lazy:")) {
      const parts = splitLazyRegions(body)
      if (parts.lazy.size) {
        let head = ""
        for (const [lname, lbody] of parts.lazy) {
          const lmin = minifyJs(lbody)
          const lpath = `/assets/${name}-${n++}.${contentHash(lmin)}.js`
          assets.set(lpath, { body: lmin, type: "text/javascript; charset=utf-8" })
          // klavLazyEager(): on pages that need the block straight away (a ticket deep link) it is loaded as an ordinary blocking
          // script just before the main one, so those pages run in exactly the old order.
          head += `<meta name="klav-lazy-${lname}" content="${lpath}" />\n<script>window.klavLazyEager&&klavLazyEager("${lname}")</script>\n`
        }
        const mmin = minifyJs(parts.main)
        const mpath = `/assets/${name}-${n++}.${contentHash(mmin)}.js`
        assets.set(mpath, { body: mmin, type: "text/javascript; charset=utf-8" })
        return `${head}<script${attrs} src="${mpath}"></script>`
      }
    }
    const min = js ? minifyJs(body) : minifyCss(body)
    if (!js && splitCss && !attrs.trim() && !split) {
      const parts = splitCss(min)
      if (parts.deferred) {
        split = true
        const link = (css: string) => {
          const p = `/assets/${name}-${n++}.${contentHash(css)}.css`
          assets.set(p, { body: css, type: "text/css; charset=utf-8" })
          return p
        }
        const crit = link(parts.critical), def = link(parts.deferred)
        // The second part is not linked: the page fetches it on demand (klavRestCss, dashboard.html), or as a blocking <link> when
        // it starts on anything but a plain Overview (klavRestBoot). Without JS it is a normal stylesheet.
        return `<link rel="stylesheet" href="${crit}" />\n<meta name="klav-rest-css" content="${def}" />\n<noscript><link rel="stylesheet" href="${def}" /></noscript>`
      }
    }
    const path = `/assets/${name}-${n++}.${contentHash(min)}.${js ? "js" : "css"}`
    assets.set(path, { body: min, type: js ? "text/javascript; charset=utf-8" : "text/css; charset=utf-8" })
    if (lazy) return `<meta name="klav-lazy-${lazy}" content="${path}" />`
    return js ? `<script${attrs} src="${path}"></script>` : `<link rel="stylesheet"${attrs} href="${path}" />`
  })
  return { html: out, assets }
}

// CSP/CORS-resilient screenshot capture wrapper around modern-screenshot's domToPng (a maintained,
// faster, API-compatible fork of html-to-image — swapped in for KLAVITYKLA-393).
//
// WHY: to inline a screenshot, the DOM renderer fetch()es every <img>/background URL to read its bytes.
// On strict-CSP customer sites (connect-src 'self'), those cross-origin fetches are blocked, which
// previously (a) made the WHOLE capture fail — blank / "0/5 images" — because a failed resource with no
// imagePlaceholder becomes '' and breaks the final SVG, and (b) flooded the console with one
// browser-emitted "Refused to connect … violates CSP" error PER image (uncatchable from JS — the only
// way to avoid them is to not fetch).
//
// FIX: skip cross-origin <img> up front (they're never fetched → no CSP spam, the image is just omitted),
// and set imagePlaceholder so any resource that still fails (same-origin hiccup, cross-origin CSS
// background image we can't pre-filter) degrades to a transparent gap instead of rejecting. The capture
// then always produces a screenshot of everything readable, and we log at most ONE summary line.

import { domToPng } from "modern-screenshot"

// 1×1 transparent GIF — the most universally-valid tiny placeholder. Used so a blocked image renders as a
// transparent gap rather than breaking the capture.
export const TRANSPARENT_PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

// The renderer clones without yielding, so by the time a timeout can fire most of the work is done: a short
// limit only swaps a nearly finished picture for the rough wireframe on heavy pages (PX4 dashboard).
const CAPTURE_TIMEOUT_MS = 20_000
/**
 * Budget for a Sims live-review capture. The shared default (8s at the time) was sized for an interactive Snap, where a
 * person is waiting; a Sims review runs in the background, and on a heavy page (PX4's Authority Console)
 * the full-page DOM render needs longer. At 8s it was timing out and silently falling back to the
 * fetch-free WIREFRAME painter — which draws boxes and some text but cannot reproduce card contents, so
 * the Sims reviewed a page whose Pending Actions and Completed Actions cards looked empty and filed
 * findings about it. Observed in the field: 20 consecutive "renderer unavailable (capture timed out after
 * 8000ms)" warnings on one page.
 */
export const SIMS_CAPTURE_TIMEOUT_MS = 25_000
// Clamp the render canvas to a browser-safe max edge so a very tall page produces a bounded (down-scaled)
// image instead of an oversized/empty canvas — matches the prior html-to-image clamping behaviour.
const MAX_CAPTURE_CANVAS_EDGE = 16_384
const MAX_FALLBACK_EDGE = 4_096
const MAX_FALLBACK_PIXELS = 16_000_000
const FALLBACK_RENDER_BUDGET_MS = 500
const MAX_FALLBACK_ELEMENTS = 10_000
const EMERGENCY_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z4kwAAAAASUVORK5CYII="

// KLAVITYKLA-460 (blank/white first-capture) tuning.
// Settle budgets: how long we let the page "settle" (fonts/images decode + one paint tick) BEFORE a DOM
// render so we don't snapshot an unrendered page. Bounded so a normal page (fonts already loaded) is never
// slowed — the settle short-circuits when there's nothing to wait for.
const SETTLE_BUDGET_MS = 600        // first, fast settle before the initial render
const RETRY_SETTLE_BUDGET_MS = 1200 // longer settle before the one blank-triggered retry
const MAX_DECODE_IMAGES = 24        // cap how many in-viewport <img> we await decode() on (bounded work)
// Blank-detection: a blank / near-uniform (all-white or fully-transparent) PNG compresses to very few
// bytes, while a real screenshot with content is many KB — so payload size is a cheap, environment-
// independent primary signal. A small pixel-variance sample refines it in real browsers.
const BLANK_PNG_MAX_BYTES = 1024    // a uniform PNG is well under this; real content is far above it
const BLANK_SAMPLE_EDGE = 32        // downscale edge for the (cheap) pixel-variance sample
const BLANK_VARIANCE_EPS = 4        // luminance variance at/below this ~= a single flat color → blank
// KD-3247: was 400ms — too short to decode a tall full-page PNG (e.g. 1920×3066), so the variance sample
// timed out → "can't tell" → a fully-transparent capture slipped through as NOT blank. Still bounded.
const BLANK_IMAGE_LOAD_MS = 1500    // bound the sample image decode so detection never hangs
// KLAVITYKLA-473 (partial white-box detection). A capture is "partial" — real content rendered, but some
// cross-origin images dropped to white gaps — when the DOM renderer had to SKIP any cross-origin <img>
// (definite: those render as white boxes), OR a sampled fraction of the shot is near-total uniform white
// (corroborating browser-only signal, set conservatively so a normal minimalist page is never flagged).
const PARTIAL_WHITE_FRACTION = 0.985 // >= this fraction near-white (but NOT fully blank) → likely missing images
const WHITE_LUM_MIN = 250            // alpha-over-white luminance at/above this counts as a "white" pixel

/**
 * True when an <img> src points to a different origin than the page, so html-to-image's fetch() to inline
 * it would be blocked under a strict CSP (connect-src 'self') / CORS. data:/blob: and relative/same-origin
 * srcs are always fetchable, so they are NOT cross-origin. Pure + unit-tested.
 */
export function isCrossOriginImageSrc(src: string, pageOrigin: string): boolean {
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) return false
  try {
    return new URL(src, pageOrigin).origin !== pageOrigin
  } catch {
    return false
  }
}

function isBlockedCrossOriginImg(node: Node): boolean {
  const el = node as HTMLImageElement
  if (!el || el.tagName !== "IMG") return false
  const src = el.currentSrc || el.src || ""
  return isCrossOriginImageSrc(src, location.origin)
}

/**
 * True for nodes that never contribute a visible pixel to a full-page capture, so the renderer can skip the
 * whole subtree instead of cloning + reading getComputedStyle for every descendant (the O(nodes) cost that
 * makes big pages slow). Deliberately CONSERVATIVE — only unambiguously-invisible cases — so the captured
 * image is pixel-for-pixel unchanged:
 *  - script / style / noscript / template: no visual box at all.
 *  - display:none: the subtree is not rendered.
 *  - opacity:0: the whole subtree is fully transparent (a descendant can't re-opaque an opacity:0 ancestor).
 *  - fully above/left of the PAGE origin (classic `left:-9999px` a11y hide): off the capture canvas. Uses
 *    page (scroll-adjusted) coords, NOT viewport coords, so content the user has scrolled PAST is still kept.
 *  - a cross-origin <iframe>: its document can't be read/serialised, so it renders blank regardless.
 * We intentionally do NOT prune `visibility:hidden` (a descendant may set `visibility:visible`) nor zero-size
 * boxes (`overflow:visible` children can paint outside them) — those could change the visible result.
 * (KLAVITYKLA-393 listed zero-size as a prune target; we deliberately keep it — correctness over the
 * marginal node-count win. `opacity:0` is pruned instead, since it can't be re-opaqued by a descendant.)
 */
export function isUncapturable(node: Node): boolean {
  const el = node as HTMLElement
  if (!el || el.nodeType !== 1) return false
  const tag = el.tagName
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "TEMPLATE") return true
  // A closed <select>'s options have a zero rect; dropping them blanks every dropdown's text.
  if (tag === "OPTION" || tag === "OPTGROUP") return false
  if (tag === "IFRAME" && isCrossOriginImageSrc((el as HTMLIFrameElement).src || "", location.origin)) return true
  let style: CSSStyleDeclaration
  try { style = getComputedStyle(el) } catch { return false }
  if (style.display === "none" || Number(style.opacity) === 0) return true
  // Only out-of-flow boxes: dropping a row scrolled above the page top would pull up the rows after it, on top of
  // the shift applyScrollOffset() makes, leaving a scrolled card near the page top blank.
  if (style.position !== "absolute" && style.position !== "fixed") return false
  let rect: DOMRect
  try { rect = el.getBoundingClientRect() } catch { return false }
  const sx = window.scrollX || window.pageXOffset || 0
  const sy = window.scrollY || window.pageYOffset || 0
  if (rect.right + sx <= 0 || rect.bottom + sy <= 0) return true
  return false
}

function warn(message: string): void {
  try { console.warn(message) } catch { /* noop */ }
}

function isTransparent(color: string): boolean {
  return !color || color === "transparent" || color === "rgba(0, 0, 0, 0)"
}

/**
 * Last-resort renderer used when html-to-image rejects or stalls. It deliberately never reads image
 * bytes, so a customer page's CORS/CSP cannot taint or block the canvas. The result is less detailed than
 * html-to-image, but retains the page's layout, backgrounds, borders and text for a usable Sim review.
 */
function renderFetchFreeFallback(
  node: HTMLElement,
  filter?: (n: HTMLElement) => boolean,
  requestedPixelRatio = 1,
  size?: { width: number; height: number }, // page-top box to paint; defaults to the whole node
): { dataUrl: string; scale: number } {
  try {
    const rootRect = node.getBoundingClientRect()
    const cssWidth = Math.max(1, Math.ceil(size?.width ?? Math.max(node.scrollWidth, node.clientWidth, rootRect.width)))
    const cssHeight = Math.max(1, Math.ceil(size?.height ?? Math.max(node.scrollHeight, node.clientHeight, rootRect.height)))
    const wantedRatio = Math.max(0.1, requestedPixelRatio)
    const edgeRatio = Math.min(MAX_FALLBACK_EDGE / cssWidth, MAX_FALLBACK_EDGE / cssHeight)
    const pixelRatio = Math.min(wantedRatio, edgeRatio, Math.sqrt(MAX_FALLBACK_PIXELS / (cssWidth * cssHeight)))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.floor(cssWidth * pixelRatio))
    canvas.height = Math.max(1, Math.floor(cssHeight * pixelRatio))
    const context = canvas.getContext("2d")
    if (!context) return { dataUrl: EMERGENCY_PNG, scale: 1 }

    context.scale(pixelRatio, pixelRatio)
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, cssWidth, cssHeight)

    const deadline = Date.now() + FALLBACK_RENDER_BUDGET_MS
    let paintedElements = 0
    const outOfBudget = () => paintedElements >= MAX_FALLBACK_ELEMENTS || Date.now() >= deadline
    const paint = (element: HTMLElement, isRoot = false): void => {
      if (outOfBudget()) return
      paintedElements++
      if (!isRoot && filter && !filter(element)) return
      const style = getComputedStyle(element)
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return

      const rect = element.getBoundingClientRect()
      const x = rect.left - rootRect.left
      const y = rect.top - rootRect.top
      if (rect.width > 0 && rect.height > 0) {
        if (!isTransparent(style.backgroundColor)) {
          context.fillStyle = style.backgroundColor
          context.fillRect(x, y, rect.width, rect.height)
        }

        const borderWidth = parseFloat(style.borderTopWidth)
        if (borderWidth > 0 && style.borderTopStyle !== "none" && !isTransparent(style.borderTopColor)) {
          context.strokeStyle = style.borderTopColor
          context.lineWidth = borderWidth
          context.strokeRect(x, y, rect.width, rect.height)
        }

        if (element.tagName === "IMG") {
          context.fillStyle = "#f1f5f9"
          context.fillRect(x, y, rect.width, rect.height)
          context.strokeStyle = "#cbd5e1"
          context.lineWidth = 1
          context.strokeRect(x, y, rect.width, rect.height)
        }
      }

      for (const child of Array.from(element.childNodes)) {
        if (outOfBudget()) break
        if (child instanceof HTMLElement) {
          paint(child)
          continue
        }
        if (child.nodeType !== Node.TEXT_NODE || !child.textContent?.trim()) continue
        try {
          const range = document.createRange()
          range.selectNodeContents(child)
          const textRect = range.getBoundingClientRect()
          if (textRect.width <= 0 || textRect.height <= 0) continue
          context.save()
          context.beginPath()
          context.rect(textRect.left - rootRect.left, textRect.top - rootRect.top, textRect.width, textRect.height)
          context.clip()
          context.fillStyle = style.color
          context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
          context.textBaseline = "top"
          context.fillText(child.textContent.trim(), textRect.left - rootRect.left, textRect.top - rootRect.top)
          context.restore()
        } catch { /* an individual text node must not abort the screenshot */ }
      }
    }

    paint(node, true)
    const dataUrl = canvas.toDataURL("image/png")
    // `scale` is image-px-per-CSS-px so a viewport rect can be cropped correctly: the canvas is
    // cssWidth×pixelRatio, which may be < CSS size when a tall page is clamped to MAX_FALLBACK_EDGE.
    return dataUrl.startsWith("data:image/png") ? { dataUrl, scale: pixelRatio } : { dataUrl: EMERGENCY_PNG, scale: 1 }
  } catch {
    return { dataUrl: EMERGENCY_PNG, scale: 1 }
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve())
    else setTimeout(resolve, 16)
  })
}

// Race a promise against a wall-clock budget, swallowing rejections. Resolves when EITHER the work
// settles or the budget elapses — so a hung font/image decode can never stall the capture.
function withBudget(work: Promise<unknown>, ms: number): Promise<void> {
  return Promise.race([
    Promise.resolve(work).then(() => undefined, () => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, ms))),
  ])
}

// In-viewport <img> that haven't naturally finished loading yet — the ones most likely to render as a
// blank gap if we snapshot too early. Capped so a media-heavy page doesn't await hundreds of decodes.
function inViewportUndecodedImages(root: HTMLElement): HTMLImageElement[] {
  if (!root || typeof root.querySelectorAll !== "function") return []
  const vw = typeof window !== "undefined" ? (window.innerWidth || 0) : 0
  const vh = typeof window !== "undefined" ? (window.innerHeight || 0) : 0
  const out: HTMLImageElement[] = []
  let imgs: NodeListOf<HTMLImageElement>
  try { imgs = root.querySelectorAll("img") } catch { return [] }
  for (let i = 0; i < imgs.length && out.length < MAX_DECODE_IMAGES; i++) {
    const img = imgs[i]
    if (!img || img.complete) continue
    let rect: DOMRect
    try { rect = img.getBoundingClientRect() } catch { continue }
    if (rect.bottom < 0 || rect.right < 0 || rect.top > vh || rect.left > vw) continue // off-screen
    out.push(img)
  }
  return out
}

/**
 * KLAVITYKLA-460: let the page settle BEFORE a DOM-render capture so the first shot isn't fired against an
 * unrendered page (fonts/images not yet decoded → blank/white). Best-effort and BOUNDED at `budgetMs`:
 *   1. await document.fonts.ready — SKIPPED when fonts are already loaded (keeps normal pages fast),
 *   2. await img.decode() of in-viewport not-yet-loaded images (best-effort, capped, bounded),
 *   3. one requestAnimationFrame paint tick so a just-mutated layout is committed before the snapshot.
 * Never throws and never waits past the budget — a stuck resource can't hang the capture.
 */
export async function settleForCapture(root: HTMLElement, budgetMs = SETTLE_BUDGET_MS): Promise<void> {
  if (typeof document === "undefined") return
  const deadline = Date.now() + Math.max(0, budgetMs)
  const left = () => Math.max(0, deadline - Date.now())
  try {
    const fonts = (document as unknown as { fonts?: { status?: string; ready?: Promise<unknown> } }).fonts
    if (fonts && fonts.status !== "loaded" && fonts.ready && typeof (fonts.ready as Promise<unknown>).then === "function") {
      await withBudget(fonts.ready, left())
    }
    const imgs = inViewportUndecodedImages(root)
    if (imgs.length) {
      await withBudget(
        Promise.allSettled(imgs.map((im) => (typeof im.decode === "function" ? im.decode() : Promise.resolve()))),
        left(),
      )
    }
    await withBudget(nextFrame(), Math.min(left(), 50))
  } catch { /* settle is best-effort — never block or delay the capture on error */ }
}

// KLA-587: cross-origin iframes are UNCAPTURABLE by the html-to-image DOM render — their pixels live in a
// separate origin's document the renderer is not allowed to read (the same reason cross-origin <img> drop to
// white gaps). Neither the blank NOR the partial check flags this: the SURROUNDING page renders fine, so the
// PNG is content-rich and non-uniform — the embedded frame just comes back empty. So we detect a RENDERED,
// reasonably-sized cross-origin iframe up front and let the composer steer the reporter to the real "Screen"
// capture (getDisplayMedia), which grabs true tab pixels including embedded frames. Kept cheap (a bounded tag
// scan, no layout thrash beyond offset reads) and conservative — a hidden / 1×1 tracking-pixel frame never
// counts, so a page whose only iframes are invisible ad/analytics beacons is NOT nudged. Browser-only; returns
// false in non-DOM envs. Screen capture stays a user-gesture click — this only decides whether to SUGGEST it.
const MIN_EMBED_AREA_PX = 100 * 100 // ~a 100×100 visible frame; smaller frames are treated as beacons, not content
export function hasUncapturableEmbeds(): boolean {
  if (typeof document === "undefined" || typeof location === "undefined") return false
  let frames: HTMLCollectionOf<HTMLIFrameElement>
  try { frames = document.getElementsByTagName("iframe") } catch { return false }
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]
    if (!f) continue
    const src = f.getAttribute("src") || ""
    // about:/data:/blob:/javascript: frames carry no separate origin the renderer can't reach → not relevant.
    if (!src || /^(?:about:|data:|blob:|javascript:)/i.test(src)) continue
    let origin: string | null = null
    try { origin = new URL(src, location.href).origin } catch { continue }
    if (!origin || origin === location.origin) continue // same-origin frames ARE captured (renderer can read them)
    // Only count a frame that is actually rendered on the page. offsetWidth/Height (0 for hidden frames) is the
    // primary signal; fall back to getBoundingClientRect, then the width/height attributes (drives the tests).
    let w = 0, h = 0
    try {
      w = f.offsetWidth || 0; h = f.offsetHeight || 0
      if (!w || !h) { const r = f.getBoundingClientRect(); w = w || r.width; h = h || r.height }
    } catch { /* fall through to attribute sizes */ }
    if (!w) w = parseFloat(f.getAttribute("width") || "0") || 0
    if (!h) h = parseFloat(f.getAttribute("height") || "0") || 0
    if (w * h >= MIN_EMBED_AREA_PX) return true
  }
  return false
}

function loadImageBounded(src: string, timeoutMs: number): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === "undefined") { resolve(null); return }
    let done = false
    const img = new Image()
    const finish = (ok: boolean) => { if (done) return; done = true; resolve(ok ? img : null) }
    const timer = setTimeout(() => finish(false), Math.max(0, timeoutMs))
    img.onload = () => { clearTimeout(timer); finish(true) }
    img.onerror = () => { clearTimeout(timer); finish(false) }
    try { img.src = src } catch { clearTimeout(timer); finish(false) }
  })
}

// Luminance variance of a downscaled sample of the PNG, alpha-composited over white (matching how a
// transparent capture reads on the composer). ~0 variance ⇒ a single flat color ⇒ blank. Returns null
// when a real canvas isn't available (e.g. jsdom) or the draw fails, so callers fall back to the size check.
async function samplePixelVariance(dataUrl: string): Promise<number | null> {
  if (typeof document === "undefined") return null
  const img = await loadImageBounded(dataUrl, BLANK_IMAGE_LOAD_MS)
  if (!img) return null
  let canvas: HTMLCanvasElement
  try { canvas = document.createElement("canvas") } catch { return null }
  canvas.width = BLANK_SAMPLE_EDGE
  canvas.height = BLANK_SAMPLE_EDGE
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  try {
    ctx.drawImage(img, 0, 0, BLANK_SAMPLE_EDGE, BLANK_SAMPLE_EDGE)
    const { data } = ctx.getImageData(0, 0, BLANK_SAMPLE_EDGE, BLANK_SAMPLE_EDGE)
    let n = 0, sum = 0, sumSq = 0
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] / 255
      const r = data[i] * a + 255 * (1 - a)
      const g = data[i + 1] * a + 255 * (1 - a)
      const b = data[i + 2] * a + 255 * (1 - a)
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      sum += lum; sumSq += lum * lum; n++
    }
    if (!n) return null
    const mean = sum / n
    return sumSq / n - mean * mean
  } catch { return null } // e.g. a tainted canvas — treat as "can't tell", not blank
}

/**
 * KLAVITYKLA-460: cheaply decide whether a capture came back blank / near-uniform (all-white or fully
 * transparent) so we never silently seed an empty shot. Two signals:
 *   1. PAYLOAD SIZE (primary, environment-independent): a uniform PNG compresses to a handful of bytes,
 *      while a real screenshot is many KB. This alone catches the classic blank first-capture and works
 *      without a real canvas (drives the unit tests).
 *   2. PIXEL VARIANCE (browser refinement): a near-zero-variance frame is a single flat color → blank,
 *      even in the rare case it compressed large. Best-effort; unavailable envs leave the size verdict.
 */
export async function isBlankCapture(dataUrl: string): Promise<boolean> {
  if (!dataUrl || !dataUrl.startsWith("data:image/png")) return true
  const comma = dataUrl.indexOf(",")
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : ""
  const approxBytes = Math.floor((b64.length * 3) / 4)
  if (approxBytes <= BLANK_PNG_MAX_BYTES) return true
  try {
    const variance = await samplePixelVariance(dataUrl)
    if (variance !== null && variance <= BLANK_VARIANCE_EPS) return true
  } catch { /* best-effort — fall through to "not blank" */ }
  return false
}

// KLAVITYKLA-473: fraction of a downscaled sample that is near-uniform white (alpha-composited over white,
// matching how a transparent gap reads on the composer). Distinct from the blank check's VARIANCE — a
// partial capture has real content AND large white gaps, so its variance is high but its white FRACTION is
// also high. Returns null when a real canvas isn't available (jsdom) so callers fall back to the skip count.
async function sampleWhiteFraction(dataUrl: string): Promise<number | null> {
  if (typeof document === "undefined") return null
  const img = await loadImageBounded(dataUrl, BLANK_IMAGE_LOAD_MS)
  if (!img) return null
  let canvas: HTMLCanvasElement
  try { canvas = document.createElement("canvas") } catch { return null }
  canvas.width = BLANK_SAMPLE_EDGE
  canvas.height = BLANK_SAMPLE_EDGE
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  try {
    ctx.drawImage(img, 0, 0, BLANK_SAMPLE_EDGE, BLANK_SAMPLE_EDGE)
    const { data } = ctx.getImageData(0, 0, BLANK_SAMPLE_EDGE, BLANK_SAMPLE_EDGE)
    let n = 0, white = 0
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] / 255
      const r = data[i] * a + 255 * (1 - a)
      const g = data[i + 1] * a + 255 * (1 - a)
      const b = data[i + 2] * a + 255 * (1 - a)
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      if (lum >= WHITE_LUM_MIN) white++
      n++
    }
    return n ? white / n : null
  } catch { return null } // e.g. a tainted canvas — treat as "can't tell", not partial
}

/**
 * KLAVITYKLA-473: decide (IN THE BROWSER — no server call, image never leaves the page) whether a NON-blank
 * capture is only PARTIAL — real content rendered but some cross-origin images the DOM renderer couldn't
 * inline dropped out as white gaps. Two signals, mirroring {@link isBlankCapture}:
 *   1. SKIP COUNT (primary, deterministic): the renderer already tracks each cross-origin <img> it skipped
 *      (they can't be fetched under CSP/CORS). Any skip ⇒ at least one white gap ⇒ partial.
 *   2. WHITE FRACTION (browser refinement): a shot that is almost entirely uniform white (but not fully
 *      blank) is what a page whose main imagery is cross-origin looks like once those images drop. Set
 *      conservatively (>=98.5%) so a normal minimalist/white page is never flagged. Unavailable envs skip it.
 * The caller uses this to SUGGEST the sharp "Screen" capture; it never triggers getDisplayMedia itself.
 */
export async function isPartialCapture(dataUrl: string, opts: { skippedImages?: number } = {}): Promise<boolean> {
  if ((opts.skippedImages ?? 0) > 0) return true
  try {
    const frac = await sampleWhiteFraction(dataUrl)
    if (frac !== null && frac >= PARTIAL_WHITE_FRACTION) return true
  } catch { /* best-effort — fall through to "not partial" */ }
  return false
}

// ────────────────────────────────────────────────────────────────────────────────────────────────────────
// KLA-592: RENDERED-path font quality. Two founder-reported failure modes on the DOM-render (non-Screen) path:
//   (A) a non-icon web font falls back to a DIFFERENT face with different metrics → text overlaps neighbours;
//   (B) an icon font (Material Icons/Symbols, FontAwesome, icomoon, …) can't be embedded, so its LIGATURE
//       text ("circle_call") leaks as raw fallback glyphs at the wrong width and collides with labels.
// Fix (A): actually EMBED the page's @font-face bytes into the SVG (buildFontEmbedCss below) so text
// rasterises in the REAL face. Fix (B): when an icon glyph can't be embedded, BLANK that element's text so
// the shot shows a clean empty slot instead of overlapping garbage (blankUnrenderableIconGlyphs).
// ────────────────────────────────────────────────────────────────────────────────────────────────────────

// Conservative allow-list of well-known icon-font family names (lowercased; matched as a substring of the
// computed font-family). These are ligature/PUA fonts whose text is NOT real prose.
const ICON_FONT_SIGNATURES = [
  "material icons",
  "material symbols",
  "fontawesome",
  "font awesome",
  "icomoon",
  "glyphicons",
  "ionicons",
]

// CSS generic/system font keywords — a token that is one of these is never treated as an un-embeddable icon
// font by the GENERIC heuristic (so we never blank normal text that merely happens to be a single token).
const GENERIC_FONT_KEYWORDS = new Set([
  "sans-serif", "serif", "monospace", "system-ui", "cursive", "fantasy",
  "ui-sans-serif", "ui-serif", "ui-monospace", "ui-rounded", "-apple-system", "blinkmacsystemfont",
])

/** The first declared font-family, lowercased & unquoted — the face the browser actually paints text in. */
export function primaryFontFamily(fontFamily: string): string {
  const first = (fontFamily || "").split(",")[0] || ""
  return first.trim().replace(/^['"]+|['"]+$/g, "").toLowerCase()
}

/** True when the font-family names a known icon font (ligature-based, not real text). Pure + unit-tested. */
export function isIconFontFamily(fontFamily: string): boolean {
  const fam = (fontFamily || "").toLowerCase()
  return ICON_FONT_SIGNATURES.some((sig) => fam.includes(sig))
}

// An icon-font ligature token: a single run of letters/digits joined by _ or - with NO spaces
// (e.g. "circle_call", "check_circle", "arrow-down"). Real prose has spaces/punctuation.
const LIGATURE_TOKEN = /^[a-z0-9]+(?:[_-][a-z0-9]+)+$/i
export function isLigatureToken(text: string): boolean {
  const t = (text || "").trim()
  if (!t || t.length > 40 || /\s/.test(t)) return false
  return LIGATURE_TOKEN.test(t)
}

/**
 * Decide whether a cloned element's text is an icon-font ligature that CAN'T be embedded — in which case it
 * would leak as raw fallback glyphs at the wrong width and collide with neighbours, so we blank it. Blanks:
 *   - a KNOWN icon font (Material Icons/Symbols, FontAwesome, icomoon, Glyphicons, Ionicons…) whose face we
 *     did NOT successfully embed; OR
 *   - a GENERIC ligature element: an underscore-joined single token (classic icon ligature, e.g. "circle_call")
 *     in a NAMED (non-generic) font we couldn't embed — but ONLY when embedding was actually attempted.
 * Never blanks normal, multi-word, or successfully-embedded text. Pure + unit-tested. Conservative by design.
 *
 * `fontsAttempted: false` (the skipFonts callers — the Sims live review and the fast viewport preview) disables
 * the GENERIC branch. That branch's whole safety valve is "unless we embedded this face", and under skipFonts
 * nothing is ever embedded, so the valve can never open and the guess runs unchecked on real data. It erased
 * genuine values from a PX4 review — the agreement references C-TEST_9, COMM-TEST_6, C-TEST_16 and C-JV_17 all
 * vanished from the card while the "Current" beside each survived, because every one is an underscore-joined
 * single token. A stray ligature word is a cosmetic blemish; silently deleting a record's identifier makes the
 * Sim review a page that does not exist, so when there is no evidence we keep the text. The KNOWN-icon-font
 * branch still applies: it matches on the family NAME, which needs no embedding evidence.
 */
export function shouldBlankIconGlyph(opts: { fontFamily: string; text: string; embeddedFamilies?: Set<string>; fontsAttempted?: boolean }): boolean {
  const text = (opts.text || "").trim()
  if (!text) return false
  const fam = opts.fontFamily || ""
  const primary = primaryFontFamily(fam)
  // If we embedded the face the text paints in, the glyph renders correctly → never blank.
  if (opts.embeddedFamilies && primary && opts.embeddedFamilies.has(primary)) return false
  if (isIconFontFamily(fam)) return true
  // Generic: an underscore-joined ligature token in a NAMED (non-generic) font we TRIED and failed to embed.
  if (opts.fontsAttempted === false) return false
  if (primary && !GENERIC_FONT_KEYWORDS.has(primary) && text.includes("_") && isLigatureToken(text)) return true
  return false
}

/**
 * onCloneEachNode hook: blank an icon-font ligature on a CLONED element when its face can't be embedded, so
 * the capture shows a clean empty slot instead of overlapping raw fallback glyphs. Only touches LEAF text
 * elements (icon fonts wrap a bare ligature text node); containers with child elements are left untouched, as
 * is any normal text. The renderer has already copied computed styles inline onto the clone, so
 * `el.style.fontFamily` is authoritative. Never throws — one element must not abort the capture.
 */
function blankUnrenderableIconGlyphs(cloned: Node, embeddedFamilies: Set<string>, fontsAttempted: boolean): void {
  try {
    if (!cloned || cloned.nodeType !== 1) return
    const el = cloned as HTMLElement
    if (el.childElementCount > 0) return // only leaf text nodes (icon glyphs are a single bare text node)
    const text = el.textContent || ""
    if (!text.trim()) return
    const fam = el.style?.fontFamily || ""
    if (!fam) return
    if (shouldBlankIconGlyph({ fontFamily: fam, text, embeddedFamilies, fontsAttempted }) && !paintGlyphAsImage(el, text.trim())) el.textContent = ""
  } catch { /* a single element must never abort the capture */ }
}

/**
 * The page's CSP can block fetching an icon font's bytes (PX4 blocks fonts.gstatic.com in connect-src), yet
 * the browser already has the font loaded. Draw the glyph on a canvas with that loaded font and show it as
 * the element's background, so the icon still appears. False when the font isn't loaded or the ligature
 * didn't form (text drew wider than one icon) — the caller then blanks it as before.
 */
function paintGlyphAsImage(el: HTMLElement, text: string): boolean {
  const size = parseFloat(el.style.fontSize) || 0
  if (!size || typeof document === "undefined") return false
  const font = `${el.style.fontStyle || "normal"} ${el.style.fontWeight || "normal"} ${size}px ${el.style.fontFamily}`
  if (!document.fonts?.check(font, text)) return false
  const ratio = 2
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = Math.ceil(size * ratio)
  const ctx = canvas.getContext("2d")
  if (!ctx) return false
  ctx.scale(ratio, ratio)
  ctx.font = font
  if (ctx.measureText(text).width > size * 1.5) return false
  ctx.fillStyle = el.style.color || "#000"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(text, size / 2, size / 2)
  el.textContent = ""
  el.style.backgroundImage = `url("${canvas.toDataURL()}")`
  el.style.backgroundRepeat = "no-repeat"
  el.style.backgroundPosition = "center"
  el.style.backgroundSize = `${size}px ${size}px`
  return true
}

/**
 * Let a text box grow when its font will not be the one it was measured in.
 *
 * modern-screenshot inlines getComputedStyle onto every clone, so an inline-block carrying text is pinned to
 * the exact pixel width that text occupies IN THE LIVE FACE. If that face cannot be embedded the clone paints
 * in a wider fallback and the text no longer fits the box it was measured for, so it wraps inside itself.
 *
 * Measured on PX4: `<a class="auth-link" style="display:inline-block">C-TEST_9</a>` renders 66.13px wide in
 * Ubuntu and is cloned with `width:66.125px`. Ubuntu arrives via fonts.googleapis.com — a cross-origin sheet
 * whose cssRules throw, so collectFontFaceRules() finds no @font-face at all and nothing can be embedded. In
 * the fallback the same string needs more than 66.125px, and the capture showed "C-" above "TEST_9".
 *
 * So: keep the measured width as a FLOOR, let the box size to its content, and stop a single token (no spaces)
 * breaking at a hyphen. Applied only to leaf text elements whose face we did not embed — when the real face is
 * embedded the pinned width is correct and is left exactly as it is.
 */
export function relaxPinnedTextWidth(cloned: Node, embeddedFamilies: Set<string>): void {
  try {
    if (!cloned || cloned.nodeType !== 1) return
    const el = cloned as HTMLElement
    if (el.childElementCount > 0) return               // only leaves: a container's width is real layout
    const text = (el.textContent || "").trim()
    if (!text) return
    const width = el.style?.width || ""
    if (!width.endsWith("px")) return                  // nothing pinned → nothing to relax
    if (!(el.style.display || "").startsWith("inline-")) return  // block widths are genuine layout
    const primary = primaryFontFamily(el.style.fontFamily || "")
    if (primary && embeddedFamilies.has(primary)) return         // the real face renders: trust the measurement
    el.style.minWidth = width
    el.style.width = "auto"
    if (!/\s/.test(text)) el.style.whiteSpace = "nowrap"        // one token must never break at its hyphen
  } catch { /* one element must never abort the capture */ }
}

// ── Scroll-offset preservation ────────────────────────────────────────────────────────────────────────────
/**
 * A DOM clone does not carry scroll positions. `scrollTop` is a live property, not CSS, so nothing about it
 * survives serialisation into the SVG — every scrolled container in the capture renders from its TOP-LEFT.
 * Verified against a browser screenshot of the same page: where Chrome showed "Document row 4" at the top of
 * a scrolled card, the DOM clone showed row 1. On a card whose rows are recycled as it scrolls, the top is
 * empty by then, so the card captures BLANK — a user who scrolls a card to look at something gets a picture
 * of content they are not looking at, or of nothing at all.
 *
 * Fix in two halves, because the clone hook only ever sees the clone: stamp each scrolled container on the
 * LIVE tree first (one data attribute, removed again by the returned cleanup), then shift the matching clone's
 * children by the same amount with a transform, which IS carried in CSS.
 */
const SCROLL_ATTR = "data-klav-scroll"

export function stampScrollOffsets(root: HTMLElement): () => void {
  const stamped: HTMLElement[] = []
  try {
    // NEVER the page itself. <html>/<body> carry the WINDOW scroll, and a full-page capture already spans the
    // whole document from its top — compensating for window scroll as well shifts the entire page up by
    // scrollY and leaves that much blank canvas at the bottom. Only INNER scrollers need the correction,
    // because only their offset is otherwise lost.
    const doc = typeof document !== "undefined" ? document : null
    const isPageScroller = (el: Element) => el === doc?.documentElement || el === doc?.body
    const all = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))]
    for (const el of all) {
      if (isPageScroller(el)) continue
      const top = el.scrollTop || 0
      const left = el.scrollLeft || 0
      if (top <= 0 && left <= 0) continue
      el.setAttribute(SCROLL_ATTR, `${Math.round(top)},${Math.round(left)}`)
      stamped.push(el)
    }
  } catch { /* best effort — a capture never fails because of this */ }
  return () => { for (const el of stamped) { try { el.removeAttribute(SCROLL_ATTR) } catch { /* noop */ } } }
}

/** Shift a cloned scroller's contents to where the live one was scrolled to, then drop the marker. */
export function applyScrollOffset(cloned: Node): void {
  try {
    if (!cloned || cloned.nodeType !== 1) return
    const el = cloned as HTMLElement
    const raw = el.getAttribute?.(SCROLL_ATTR)
    if (!raw) return
    el.removeAttribute(SCROLL_ATTR)
    const [top, left] = raw.split(",").map((n) => Number(n) || 0)
    if (!top && !left) return
    // The children sit in normal flow inside the scroller, so one shared translation reproduces the scroll.
    // Clipping still comes from the scroller's own inlined overflow, so nothing escapes the card.
    for (const child of Array.from(el.children) as HTMLElement[]) {
      const existing = child.style.transform
      child.style.transform = `translate(${-left}px, ${-top}px)${existing ? " " + existing : ""}`
    }
  } catch { /* one element must never abort the capture */ }
}

// ── Font embedding (fix A) ────────────────────────────────────────────────────────────────────────────────
export type FontEmbed = { cssText: string; embeddedFamilies: Set<string> }
const EMPTY_FONT_EMBED: FontEmbed = { cssText: "", embeddedFamilies: new Set<string>() }
const FONT_EMBED_BUDGET_MS = 3_000 // overall wall-clock cap so font prefetch can never stall the capture
const FONT_FETCH_TIMEOUT_MS = 4_000
const MAX_FONT_FACES = 24          // bound the work on a page with a huge @font-face table
const FONT_URL_RE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g

/** Fetch a font file (same-origin or CORS-permitted) → a `data:` URL, or null on ANY failure. Never throws. */
// Klavity backend base. A site's CSP can block font downloads (PX4 blocks fonts.gstatic.com in connect-src)
// while still allowing the Klavity backend, so a blocked font or font stylesheet retries via its /api/font relay.
let fontProxyBase = ""
export function setFontProxy(base: string): void { fontProxyBase = base || "" }
const viaFontProxy = (url: string): string | null =>
  fontProxyBase ? `${fontProxyBase}/api/font?u=${encodeURIComponent(url)}` : null

async function fetchFontDataUrl(url: string, timeoutMs = FONT_FETCH_TIMEOUT_MS): Promise<string | null> {
  const proxied = viaFontProxy(url)
  return (await fetchFontDataUrlOnce(url, timeoutMs)) ?? (proxied ? await fetchFontDataUrlOnce(proxied, timeoutMs) : null)
}

async function fetchFontDataUrlOnce(url: string, timeoutMs: number): Promise<string | null> {
  if (typeof fetch !== "function") return null
  const controller = typeof AbortController === "function" ? new AbortController() : null
  const timer = controller ? setTimeout(() => { try { controller.abort() } catch { /* noop */ } }, timeoutMs) : null
  try {
    const res = await fetch(url, { signal: controller?.signal, cache: "force-cache", mode: "cors", credentials: "omit" })
    if (!res || !res.ok) return null
    const blob = await res.blob()
    return await new Promise<string | null>((resolve) => {
      try {
        const fr = new FileReader()
        fr.onload = () => resolve(typeof fr.result === "string" ? fr.result : null)
        fr.onerror = () => resolve(null)
        fr.readAsDataURL(blob)
      } catch { resolve(null) }
    })
  } catch { return null } // CORS/CSP/network → skip this font, never throw
  finally { if (timer) clearTimeout(timer) }
}

type FontFace_ = { cssText: string; family: string; src: string; base?: string; weight?: string; style?: string; range?: string }

/** Collect readable @font-face rules from the document's stylesheets. Cross-origin (unreadable) sheets are skipped. */
export function collectFontFaceRules(doc: Document): FontFace_[] {
  const out: FontFace_[] = []
  let sheets: StyleSheetList
  try { sheets = doc.styleSheets } catch { return out }
  for (let i = 0; i < sheets.length; i++) {
    let rules: CSSRuleList | null = null
    try { rules = (sheets[i] as CSSStyleSheet).cssRules } catch { continue } // cross-origin sheet → unreadable
    if (rules) pushFontFaces(rules, out, sheets[i].href ?? undefined)
  }
  return out
}

/**
 * Icon fonts usually come from a CDN stylesheet (Font Awesome, Google Material Icons), which the page can't
 * read. Re-fetch those sheets with CORS (CDNs allow it) and parse their @font-face rules; urls resolve
 * against the sheet. A sheet that won't fetch is skipped.
 */
async function collectCrossOriginFontFaces(doc: Document): Promise<FontFace_[]> {
  const hrefs: string[] = []
  try {
    for (const sheet of Array.from(doc.styleSheets)) {
      try { void sheet.cssRules } catch { if (sheet.href) hrefs.push(sheet.href) }
    }
  } catch { return [] }
  const out: FontFace_[] = []
  await Promise.all(hrefs.map(async (href) => {
    try {
      const get = (u: string) => fetch(u, { mode: "cors", credentials: "omit", cache: "force-cache" })
      const proxied = viaFontProxy(href)
      let res = await get(href).catch(() => null)
      if (!res?.ok && proxied) res = await get(proxied)
      if (!res?.ok) return
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(await res.text())
      pushFontFaces(sheet.cssRules, out, href)
    } catch { /* CORS/CSP/parse → skip */ }
  }))
  return out
}

/**
 * Pages often declare far more faces than they use (PX4: 24 Ubuntu subsets + 42 ArcGIS faces). Keep the
 * families the page actually loaded, icon fonts first, so the cap never squeezes out the icons.
 */
export function pickFontFaces(faces: FontFace_[], doc: Document): FontFace_[] {
  let loaded: Set<string> | null = null
  const exact = new Set<string>()
  try {
    const done = Array.from((doc as unknown as { fonts: Iterable<FontFace> }).fonts).filter((f) => f.status === "loaded")
    if (done.length) loaded = new Set(done.map((f) => f.family.replace(/^['"]+|['"]+$/g, "").toLowerCase()))
    for (const f of done) exact.add(faceKey(f.family, f.weight, f.style, f.unicodeRange))
  } catch { /* no FontFaceSet → keep all */ }
  const used = loaded ? faces.filter((f) => loaded!.has(f.family.toLowerCase())) : faces
  // The exact files the page loaded (e.g. Ubuntu bold, Latin subset) go first; other subsets only if room is left.
  const rank = (f: FontFace_) => (exact.has(faceKey(f.family, f.weight, f.style, f.range)) ? 0 : 2) + (isIconFontFamily(f.family) ? 0 : 1)
  return used.sort((a, b) => rank(a) - rank(b)).slice(0, MAX_FONT_FACES)
}

function faceKey(family = "", weight = "", style = "", range = ""): string {
  const w = ({ normal: "400", bold: "700", "": "400" } as Record<string, string>)[weight] ?? weight
  return [family.replace(/^['"]+|['"]+$/g, ""), w, style || "normal", range || "U+0-10FFFF"].join("|").toLowerCase()
}

function pushFontFaces(rules: CSSRuleList, out: FontFace_[], base?: string): void {
  for (let j = 0; j < rules.length; j++) {
    const rule = rules[j] as CSSFontFaceRule & { type?: number }
    const isFace = rule && (rule.constructor?.name === "CSSFontFaceRule" || rule.type === 5)
    if (!isFace) continue
    let family = ""; let src = ""
    try {
      family = (rule.style?.getPropertyValue("font-family") || "").trim().replace(/^['"]+|['"]+$/g, "")
      src = rule.style?.getPropertyValue("src") || ""
    } catch { continue }
    if (!family || !src) continue
    const st = rule.style
    out.push({ cssText: rule.cssText, family, src, base, weight: st.getPropertyValue("font-weight"), style: st.getPropertyValue("font-style"), range: st.getPropertyValue("unicode-range") })
  }
}

// The renderer copies a <select>'s value to a `value` attribute, which browsers ignore; mark the option instead.
function keepSelectedOption(cloned: Node): void {
  const sel = cloned as HTMLSelectElement
  if (sel.tagName !== "SELECT") return
  const v = sel.getAttribute("value")
  for (const o of Array.from(sel.options || [])) o.toggleAttribute("selected", o.value === v)
}

/** True when these text/inline boxes all sit on one visual line (icons and labels of different heights included). */
export function isSingleLine(rects: ArrayLike<{ top: number; bottom: number; width: number; height: number }>): boolean {
  let maxTop = -Infinity, minBottom = Infinity, minHeight = Infinity
  for (const r of Array.from(rects)) {
    if (r.width <= 0 || r.height <= 0) continue
    maxTop = Math.max(maxTop, r.top); minBottom = Math.min(minBottom, r.bottom); minHeight = Math.min(minHeight, r.height)
  }
  // Tight line-heights let neighbouring lines overlap a little, so a small overlap still counts as two lines.
  return minHeight !== Infinity && minBottom - maxTop > minHeight * 0.3
}

/** Does this live element hold text/inline content that the page shows on one line? */
function isOneLineOnPage(el: Element): boolean {
  try {
    const inline = Array.from(el.childNodes).some((c) =>
      c.nodeType === 3 ? !!c.textContent?.trim() : c.nodeType === 1 && getComputedStyle(c as Element).display.startsWith("inline"))
    if (!inline) return false
    const range = el.ownerDocument.createRange()
    range.selectNodeContents(el)
    return isSingleLine(range.getClientRects())
  } catch { return false }
}

function isCanvasBlank(canvas: HTMLCanvasElement): boolean {
  const probe = document.createElement("canvas")
  probe.width = probe.height = 16
  const ctx = probe.getContext("2d")
  if (!ctx) return false
  ctx.drawImage(canvas, 0, 0, 16, 16)
  return !ctx.getImageData(0, 0, 16, 16).data.some((v, i) => i % 4 === 3 && v > 0)
}

const GL_REDRAW_BUDGET_MS = 800 // how long a map gets to redraw before the capture goes on without it
const MAX_GL_CANVASES = 4

/**
 * Pictures of the WebGL canvases (maps, 3D views) inside the capture. The browser clears a WebGL canvas once
 * its frame is on screen, so an idle map reads back empty; it can only be read right after it draws. Map
 * libraries redraw when their container resizes, so make the container 1px shorter for one frame and read the
 * canvas as soon as that draw finishes. A canvas that doesn't redraw in time is left as it was (empty).
 */
export async function snapshotWebglCanvases(root: Element, height = Infinity): Promise<Map<Element, string>> {
  const shots = new Map<Element, string>()
  const targets = Array.from(root.querySelectorAll("canvas")).filter((c) => {
    const r = c.getBoundingClientRect()
    if (r.width < 50 || r.height < 50 || r.top + window.scrollY >= height) return false
    // 300×150 = a canvas nobody has set up yet; asking it for a context would create one and break the page's own.
    return !(c.width === 300 && c.height === 150)
  })
  await Promise.all(targets.slice(0, MAX_GL_CANVASES).map(async (canvas) => {
    try {
      // Readable now can mean "a map that is drawing this very frame" and empty by the time it is cloned: keep it now.
      if (!isCanvasBlank(canvas)) { shots.set(canvas, canvas.toDataURL()); return }
      const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as unknown as Record<string, unknown> | null
      if (!gl) return
      const hooked = ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"].filter((n) => typeof gl[n] === "function")
      const nudged: [HTMLElement, string | null][] = []
      try {
        await new Promise<void>((resolve) => {
          // A busy page can use up the budget before the browser draws at all, so allow two real frames after it
          // (with a hard stop, as a hidden tab gets no frames).
          setTimeout(() => { void nextFrame().then(nextFrame).then(resolve); setTimeout(resolve, GL_REDRAW_BUDGET_MS) }, GL_REDRAW_BUDGET_MS)
          let queued = false
          for (const name of hooked) {
            const draw = gl[name] as (...a: unknown[]) => unknown
            gl[name] = (...args: unknown[]) => {
              const out = draw.apply(gl, args)
              // The microtask runs once the page's whole draw callback is done, before the browser clears the canvas.
              if (!queued && !shots.has(canvas)) {
                queued = true
                queueMicrotask(() => {
                  queued = false
                  try { if (!isCanvasBlank(canvas)) { shots.set(canvas, canvas.toDataURL()); resolve() } } catch { resolve() }
                })
              }
              return out
            }
          }
          // The library watches its own container, a few levels above the canvas.
          for (let el = canvas.parentElement; el && el !== document.body && nudged.length < 4; el = el.parentElement) {
            const h = parseFloat(getComputedStyle(el).height)
            if (!(h > 1)) continue
            nudged.push([el, el.getAttribute("style")])
            el.style.setProperty("height", `${h - 1}px`, "important")
          }
        })
      } finally {
        for (const name of hooked) delete gl[name] // back to the prototype's method
        for (const [el, style] of nudged) style === null ? el.removeAttribute("style") : el.setAttribute("style", style)
      }
    } catch { /* a canvas we can't read must not abort the capture */ }
  }))
  return shots
}

/**
 * The renderer freezes every box at its on-page width, but text (and fractional borders) measure a hair
 * differently inside the SVG, so a label that exactly fits its box dropped its last word to a second line
 * and pushed the layout below it down. Text that is on one line on the page must stay on one line.
 *
 * The renderer only hands us the clone, so `enter` (its filter, parent-first) stacks each live element and
 * `leave` (its per-clone hook, children-first) pops the matching one.
 */
function lineKeeper(root: Element): { enter: (n: Node) => void; leave: (cloned: Node) => Element | undefined } {
  const stack: Element[] = [root]
  let frameDoc: Node | null = null
  return {
    enter: (n) => { if (n.nodeType === 1) stack.push(n as Element) },
    leave: (cloned) => {
      // A same-origin iframe is cloned as its inner <html>, which is reported twice: once for the inner
      // document (never entered) and once for the iframe itself. Skip the first.
      if (stack[stack.length - 1]?.tagName === "IFRAME" && cloned.nodeName.toUpperCase() === "HTML" && cloned !== frameDoc) { frameDoc = cloned; return undefined }
      const el = stack.pop()
      const style = (cloned as HTMLElement).style
      if (!el || !style || !isOneLineOnPage(el)) return el
      style.setProperty("white-space", /^(pre|break-spaces)(?!-line)/.test(getComputedStyle(el).whiteSpace) ? "pre" : "nowrap")
      return el
    },
  }
}

/**
 * The capture is serialised as XML, which is stricter than HTML: a stray `xmlns` (PX4 stores
 * `<span xmlns="http://www.w3.org/2000/xmlns/">` in its data), a prefixed attribute (`v-on:click`) or a prefixed
 * tag (`<o:p>` pasted from Word) makes the browser reject the whole SVG → blank shot. Clean the finished clone:
 * drop those attributes and turn those tags into spans; neither changes how HTML looks (styles are inline).
 * SVG elements keep theirs (xlink:href matters there).
 */
export function makeXmlSafe(root: Node): void {
  if (!(root instanceof Element)) return
  for (const el of [root, ...Array.from(root.querySelectorAll("*"))]) {
    if (!(el instanceof HTMLElement)) continue
    for (const name of el.getAttributeNames()) if (name === "xmlns" || name.includes(":")) el.removeAttribute(name)
    if (!el.localName.includes(":") || el === root) continue
    const span = el.ownerDocument.createElement("span")
    for (const a of Array.from(el.attributes)) span.setAttribute(a.name, a.value)
    span.append(...Array.from(el.childNodes))
    el.replaceWith(span)
  }
}

// Properties that can't change a still picture: CSS variables (computed values are already resolved), logical
// duplicates of physical ones (inline-size = width), and motion / interaction.
const UNUSED_STYLE = /^(--|animation|transition|scroll-|overscroll|view-|cursor|caret|pointer-events|touch-action|user-select|will-change)|(^|-)(block|inline)(-|$)/

/**
 * The style properties worth copying onto each clone. Every one is read for every element, so this list sets
 * the capture's speed: PX4's ~100 variables per element alone made a 29 MB SVG and ran past the timeout.
 */
export function capturedStyleProperties(root: Element): string[] | null {
  try {
    const names = Array.from(getComputedStyle(root)).filter((n) => !UNUSED_STYLE.test(n))
    return names.length ? names : null
  } catch { return null }
}

/**
 * For a capture that stops at `height` (Snap), true for elements that can be skipped because they and their
 * parent are both entirely below it. The parent itself stays, at its frozen size, so nothing above moves.
 * Kept: empty-height wrappers (they often hold an open dialog) and anything containing what is on screen now.
 */
function belowCapture(height: number | undefined): (n: Node) => boolean {
  const doc = document.documentElement
  if (!height || height >= doc.scrollHeight) return () => false
  const onScreen: Element[] = []
  try {
    for (const fx of [0.1, 0.5, 0.9]) for (const fy of [0.1, 0.5, 0.9]) onScreen.push(...document.elementsFromPoint(innerWidth * fx, innerHeight * fy))
  } catch { return () => false } // no hit-testing → skip nothing
  const below = (el: Element) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top + window.scrollY >= height }
  return (n) => {
    const el = n as Element
    return n.nodeType === 1 && !!el.parentElement && below(el) && below(el.parentElement) && !onScreen.some((s) => el.contains(s))
  }
}

function escapeRegExp(s: string): string { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") }

/** Replace a raw url() token (quoted or not) in an @font-face cssText with an embedded data: URL. */
function replaceFontUrl(cssText: string, rawUrl: string, dataUrl: string): string {
  const re = new RegExp(`url\\(\\s*(['"]?)${escapeRegExp(rawUrl)}\\1\\s*\\)`, "g")
  return cssText.replace(re, `url("${dataUrl}")`)
}

/**
 * Assemble the @font-face CSS with each font's bytes inlined as a data: URL, so modern-screenshot can embed
 * the REAL face into the SVG (via its `font.cssText` option) instead of the page's fonts falling back to a
 * different face with different metrics (the overlap bug). Same-origin + CORS-permitted fonts (incl. Google
 * Fonts, which sends Access-Control-Allow-Origin: *) embed; CORS/CSP-blocked fonts are skipped gracefully
 * (never thrown). Returns the assembled cssText plus the set of families we actually embedded (lowercased) —
 * used to decide which icon glyphs are safe to render vs must be blanked. Injectable (`faces`/`fetchAsDataUrl`)
 * for unit tests. Pure of side effects.
 */
export async function buildFontEmbedCss(opts: {
  doc?: Document | null
  baseUrl?: string
  fetchAsDataUrl?: (url: string) => Promise<string | null>
  faces?: FontFace_[]
} = {}): Promise<FontEmbed> {
  const embeddedFamilies = new Set<string>()
  const doc = opts.doc ?? (typeof document !== "undefined" ? document : null)
  const faces = opts.faces ?? (doc ? pickFontFaces([...collectFontFaceRules(doc), ...await collectCrossOriginFontFaces(doc)], doc) : [])
  if (!faces.length) return { cssText: "", embeddedFamilies }
  const baseUrl = opts.baseUrl ?? (typeof location !== "undefined" ? location.href : "")
  const fetchAsDataUrl = opts.fetchAsDataUrl ?? ((u: string) => fetchFontDataUrl(u))
  const parts: string[] = []
  for (const face of faces) {
    const urls: string[] = []
    FONT_URL_RE.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = FONT_URL_RE.exec(face.src)) !== null) {
      const u = m[2]
      if (u && !u.startsWith("data:")) urls.push(u)
    }
    if (!urls.length) {
      // A data:-URL (or pure local()) face — already embeddable as-is.
      parts.push(face.cssText)
      embeddedFamilies.add(face.family.toLowerCase())
      continue
    }
    let rewritten = face.cssText
    let embeddedAny = false
    // Fetch this face's url()s in parallel (bounded per-fetch); embed each that succeeds.
    const results = await Promise.all(urls.map(async (rawUrl) => {
      let abs = rawUrl
      try { abs = new URL(rawUrl, face.base || baseUrl).href } catch { /* keep raw */ }
      return { rawUrl, dataUrl: await fetchAsDataUrl(abs) }
    }))
    for (const { rawUrl, dataUrl } of results) {
      if (dataUrl) { rewritten = replaceFontUrl(rewritten, rawUrl, dataUrl); embeddedAny = true }
    }
    if (embeddedAny) {
      parts.push(rewritten)
      embeddedFamilies.add(face.family.toLowerCase())
    }
  }
  return { cssText: parts.join("\n"), embeddedFamilies }
}

// Bounded wrapper: assemble the font-embed CSS but never let it stall the capture past FONT_EMBED_BUDGET_MS.
async function buildFontEmbedCssBounded(): Promise<FontEmbed> {
  try {
    return await Promise.race<FontEmbed>([
      buildFontEmbedCss({}).catch(() => EMPTY_FONT_EMBED),
      new Promise<FontEmbed>((resolve) => setTimeout(() => resolve(EMPTY_FONT_EMBED), FONT_EMBED_BUDGET_MS)),
    ])
  } catch { return EMPTY_FONT_EMBED }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`capture timed out after ${timeoutMs}ms`)), timeoutMs)
    promise.then(
      (value) => { clearTimeout(timer); resolve(value) },
      (error) => { clearTimeout(timer); reject(error) },
    )
  })
}

/**
 * Resilient toPng: never hard-fails because an image can't be fetched. Composes the caller's filter (e.g.
 * "exclude the widget host") with a cross-origin <img> skip, and sets imagePlaceholder as a safety net.
 * Emits at most ONE summary warning naming how many images were omitted.
 */
export async function safeToPng(
  node: HTMLElement,
  opts: { filter?: (n: HTMLElement) => boolean; pixelRatio?: number; skipFonts?: boolean } = {},
): Promise<string> {
  return (await safeToPngWithScale(node, opts)).dataUrl
}

/**
 * Capture-quality tag for a screenshot the widget produced (JTBD 1.9). `rendered` = the DOM renderer
 * (modern-screenshot — may drop cross-origin images under CSP/CORS); `wireframe` = the fetch-free
 * fallback painter (layout/text only, no image bytes at all). The composer badges the thumbnail
 * accordingly and offers a one-tap "Retake sharp" (getDisplayMedia real-pixel path) on both.
 */
export type WidgetCaptureQuality = "rendered" | "wireframe"

/**
 * Like {@link safeToPng}, but also returns `scale` — the number of image pixels per CSS pixel of the
 * captured page. Callers that crop a viewport rect out of a full-page capture (region screenshot) MUST
 * use this and pass `scale` to `cropDataUrl`: the modern-screenshot path is 1:1 (scale = pixelRatio), but
 * the fetch-free fallback downscales tall pages, so a CSS rect cropped at scale 1 would land in the wrong,
 * often clamped → black, area. Also returns `quality` so the composer can badge the thumbnail
 * ('rendered' on the modern-screenshot path, 'wireframe' when it fell back to the fetch-free painter).
 */
export async function safeToPngWithScale(
  node: HTMLElement,
  opts: {
    filter?: (n: HTMLElement) => boolean; pixelRatio?: number; skipFonts?: boolean
    width?: number; height?: number; timeoutMs?: number
    /**
     * Allow the GENERIC icon-ligature guess (an underscore-joined token in a named font) to blank text.
     * Defaults to "only when we attempted font embedding", which is the historical behaviour. The Sims path
     * passes false outright: that guess once deleted real record identifiers (C-TEST_9, COMM-TEST_6…) from a
     * reviewed page, and a stray ligature word costs far less than a Sim reviewing data that is not there.
     */
    blankGenericLigatures?: boolean
  } = {},
): Promise<{ dataUrl: string; scale: number; quality: WidgetCaptureQuality; blank: boolean; partial: boolean; skippedImages: number }> {
  let skipped = 0
  const callerFilter = opts.filter
  // KLA-592 (crispness): render at the device pixel ratio (capped at 2) so the fallback/real font isn't soft,
  // unless the caller pinned a ratio. The fast throwaway viewport preview (skipFonts) stays at 1 for speed;
  // the tall-page canvas clamp (maximumCanvasSize) still bounds the output either way.
  const dpr = (typeof window !== "undefined" && Number(window.devicePixelRatio)) || 1
  const defaultRatio = opts.skipFonts ? 1 : Math.min(Math.max(dpr, 1), 2)
  const pixelRatio = opts.pixelRatio ?? defaultRatio
  // KLA-592 (fix A): pre-fetch & assemble the page's @font-face bytes ONCE (cached across the blank-retry
  // below so fonts are never refetched) so the REAL face embeds into the SVG instead of a mismatched fallback.
  // Skipped for the fast viewport preview (skipFonts). Bounded — never stalls the capture; CORS-blocked fonts
  // are dropped gracefully. `embeddedFamilies` tells the icon-glyph blanker which faces render vs must be blanked.
  const fontEmbed = opts.skipFonts ? EMPTY_FONT_EMBED : await buildFontEmbedCssBounded()
  // Explicit render box (CSS px). When set, modern-screenshot uses these instead of the node's
  // getBoundingClientRect() — which is how the full-page live-review capture forces the WHOLE
  // scrollable document to render instead of only the body's (often viewport-sized) box.
  const explicitSize = (opts.width && opts.height)
    ? { width: opts.width, height: opts.height }
    : undefined
  let glShots = new Map<Element, string>()
  // One DOM render pass. Throws on a renderer failure / non-PNG result (→ wireframe fallback below).
  const renderOnce = async (): Promise<string> => {
    skipped = 0
    // Renderer: modern-screenshot's domToPng — a maintained, API-compatible fork of html-to-image that is
    // ~1.8× faster on the same DOM (benchmarked KLAVITYKLA-393). Option mapping vs html-to-image:
    //   pixelRatio → scale · imagePlaceholder → fetch.placeholderImage.
    // `maximumCanvasSize` bounds a very tall page's output (parity with html-to-image's implicit clamp).
    // KLA-592 (font quality — supersedes the KLA-587 `font:false` blanket-skip): fonts break in a DOM
    // re-render two ways — (1) the render fires before web fonts load → fallback face, and (2) the font bytes
    // aren't embedded in the SVG → the page's face falls back to a mismatched one → text overlaps.
    //   (1) is fixed by awaiting document.fonts.ready in settleForCapture() BELOW before the first render.
    //   (2) is fixed here: `font.cssText` = the @font-face bytes we pre-fetched & inlined (buildFontEmbedCss),
    //       so text rasterises in the REAL face. Only CORS/CSP-blocked fonts still fall back (unfetchable
    //       client-side); those + icon-font ligatures that can't embed are blanked via onCloneEachNode so a
    //       glyph never leaks as overlapping raw text. When nothing could be embedded we pass `font:false`
    //       (skip the doomed native re-fetch → no CSP spam) and still steer the reporter to Screen for a
    //       truly pixel-perfect shot. The fast viewport preview (skipFonts) also uses `font:false`.
    const fontOption = (!opts.skipFonts && fontEmbed.cssText) ? { cssText: fontEmbed.cssText } : false as const
    const lines = lineKeeper(node)
    const isBelow = belowCapture(explicitSize?.height)
    const out = await withTimeout(domToPng(node, {
      scale: pixelRatio,
      ...(explicitSize ?? {}),
      font: fontOption,
      onCloneEachNode: (cloned: Node) => {
        // Relax first: leave() has the last word on white-space, as it measured the live text.
        relaxPinnedTextWidth(cloned, fontEmbed.embeddedFamilies)
        const live = lines.leave(cloned)
        const shot = live && glShots.get(live)
        if (shot && cloned instanceof HTMLImageElement) cloned.src = shot // the renderer clones a canvas as an <img>
        keepSelectedOption(cloned)
        blankUnrenderableIconGlyphs(cloned, fontEmbed.embeddedFamilies, opts.blankGenericLigatures ?? !opts.skipFonts)
        applyScrollOffset(cloned)
      },
      onCloneNode: makeXmlSafe,
      includeStyleProperties: capturedStyleProperties(node),
      maximumCanvasSize: MAX_CAPTURE_CANVAS_EDGE,
      fetch: { placeholderImage: TRANSPARENT_PIXEL },
      filter: (n: Node) => {
        // Caller filter first (cheapest, e.g. "exclude the widget host"), then the O(1) subtree prunes that
        // cut node count on big pages, then the cross-origin <img> skip (keeps the CSP-spam counter).
        if (callerFilter && !callerFilter(n as HTMLElement)) return false
        if (isUncapturable(n) || isBelow(n)) return false
        if (isBlockedCrossOriginImg(n)) { skipped++; return false }
        lines.enter(n)
        return true
      },
    }), opts.timeoutMs ?? CAPTURE_TIMEOUT_MS)
    if (!out.startsWith("data:image/png")) throw new Error("capture returned a non-PNG result")
    return out
  }
  // KLAVITYKLA-460: let the page settle BEFORE the first render so we don't snapshot an unrendered page
  // (fonts/images not yet decoded) — the classic blank/white first-capture. Bounded + skipped when there's
  // nothing to wait for, so a normal page stays fast.
  await settleForCapture(node, SETTLE_BUDGET_MS)
  // Not for the background Sim reviews (skipFonts): they repeat, and must not keep making the page redraw.
  if (!opts.skipFonts) glShots = await snapshotWebglCanvases(node, explicitSize?.height).catch(() => glShots)
  // Record where every container is scrolled to, so the clone can be shifted to match. Removed in `finally`.
  const unstampScroll = stampScrollOffsets(node)
  try {
    let out = await renderOnce()
    // KLAVITYKLA-460: never silently seed a blank shot. If the render came back blank/near-uniform, settle
    // LONGER and retry the DOM render ONCE — the automatic equivalent of the manual "wait, then recapture"
    // workaround. If it's STILL blank, return it flagged so the caller (widget) can fall back to the sharp
    // getDisplayMedia path instead of an empty PNG.
    let blank = await isBlankCapture(out)
    if (blank) {
      await settleForCapture(node, RETRY_SETTLE_BUDGET_MS)
      try {
        const retry = await renderOnce()
        if (!(await isBlankCapture(retry))) { out = retry; blank = false }
      } catch { /* keep the first (blank-flagged) result; the caller can go sharp */ }
    }
    if (skipped) {
      warn(`[Klavity] capture: omitted ${skipped} cross-origin image(s) the page's CSP/CORS blocks — captured the rest`)
    }
    if (blank) {
      warn("[Klavity] capture: DOM render came back blank after retry — caller may retake with the sharp path")
    }
    // KLAVITYKLA-473: a non-blank render can still be PARTIAL (some cross-origin images dropped to white
    // gaps). Detect it in the browser (skip count + white-fraction) so the caller can SUGGEST the sharp
    // "Screen" capture — never auto-invoke it. Blank shots are already flagged, so don't double-count them.
    const partial = blank ? false : await isPartialCapture(out, { skippedImages: skipped })
    return { dataUrl: out, scale: pixelRatio, quality: "rendered", blank, partial, skippedImages: skipped }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    warn(`[Klavity] capture: renderer unavailable (${reason}); using fetch-free fallback`)
    const fb = renderFetchFreeFallback(node, callerFilter, pixelRatio, explicitSize)
    // The fetch-free painter draws layout/text, but on a near-empty (or unpaintable) page it can still be
    // blank — surface that so the caller can go sharp rather than seed an empty wireframe.
    const blank = await isBlankCapture(fb.dataUrl)
    // The wireframe already draws image placeholders (grey boxes) + carries the degraded 'wireframe' badge
    // + a Retake affordance, so it's not additionally flagged 'partial' (no cross-origin skip count here).
    return { ...fb, quality: "wireframe", blank, partial: false, skippedImages: 0 }
  } finally {
    // The live page must never keep our marker attribute, on success OR on the wireframe fallback path.
    unstampScroll()
  }
}

/**
 * Full-page capture that reports its quality tag alongside the image (JTBD 1.9). Thin wrapper over
 * {@link safeToPngWithScale} for the widget's onCaptureFull, where the crop scale is irrelevant but the
 * composer still needs to know whether the shot is a faithful 'rendered' capture or the degraded
 * 'wireframe' fallback so it can badge it and offer "Retake sharp".
 *
 * width/height: pass {@link fullPageCaptureSize}'s pre-clamped box so the renderer never measures the
 * node's own (potentially unbounded) natural size — without this, a very tall page can make the renderer
 * attempt to allocate its working canvas at native size BEFORE shrinking to a safe max, spiking memory
 * enough to OOM-crash the tab outright (no JS try/catch can intercept a real browser OOM).
 */
export async function safeToPngWithQuality(
  node: HTMLElement,
  opts: { filter?: (n: HTMLElement) => boolean; pixelRatio?: number; skipFonts?: boolean; width?: number; height?: number } = {},
): Promise<{ dataUrl: string; quality: WidgetCaptureQuality; blank: boolean; partial: boolean }> {
  const { dataUrl, quality, blank, partial } = await safeToPngWithScale(node, opts)
  return { dataUrl, quality, blank, partial }
}

// Upper bound (CSS px) on a full-page live-review capture's height. Very tall / infinite-scroll pages are
// clamped here so a single capture can't OOM the tab or POST a multi-MB data URL to /api/sim/review.
// ~6 desktop viewports — enough to cover the whole page on all but pathological feeds, where the top
// portion is still the highest-signal content for a Sim review.
export const MAX_FULLPAGE_CAPTURE_HEIGHT = 6_000

/**
 * The full scrollable document size (CSS px) for a full-page capture — the WHOLE page, not just the
 * visible viewport. Height is the max scrollHeight across <html>/<body> (robust to app-shell / height:100vh
 * layouts where document.body's own box is only viewport-tall), clamped to {@link MAX_FULLPAGE_CAPTURE_HEIGHT}.
 * Width is the viewport width. Exported so tests can assert the requested dimensions.
 */
export function fullPageCaptureSize(): { width: number; height: number } {
  const doc = typeof document !== "undefined" ? document.documentElement : null
  const body = typeof document !== "undefined" ? document.body : null
  const viewportW = typeof window !== "undefined" ? (window.innerWidth || 0) : 0
  const viewportH = typeof window !== "undefined" ? (window.innerHeight || 0) : 0
  const width = Math.max(
    doc?.clientWidth ?? 0,
    doc?.scrollWidth ?? 0,
    body?.scrollWidth ?? 0,
    viewportW,
    1,
  )
  const rawHeight = Math.max(
    doc?.scrollHeight ?? 0,
    doc?.offsetHeight ?? 0,
    doc?.clientHeight ?? 0,
    body?.scrollHeight ?? 0,
    body?.offsetHeight ?? 0,
    viewportH,
    1,
  )
  return { width, height: Math.min(rawHeight, MAX_FULLPAGE_CAPTURE_HEIGHT) }
}

/**
 * Full-page capture for the Sim LIVE-REVIEW path (Manual Sim Trigger): renders the ENTIRE scrollable
 * document (full scrollHeight), not just the above-the-fold viewport, so a Sim reviews the whole page.
 * Bounded by {@link MAX_FULLPAGE_CAPTURE_HEIGHT}. This is distinct from `safeToPng(document.body)`, whose
 * render box is document.body's bounding rect — which collapses to viewport height under common
 * app-shell / height:100vh layouts, causing the "captures only above-the-fold" bug (KLAVITYKLA-404).
 * Captures <html> (document.documentElement) so an inner-scroller layout's content is still included.
 */
export async function safeToPngFullPage(
  opts: { filter?: (n: HTMLElement) => boolean; pixelRatio?: number; skipFonts?: boolean; timeoutMs?: number; blankGenericLigatures?: boolean } = {},
): Promise<string> {
  return (await safeToPngFullPageWithQuality(opts)).dataUrl
}

/**
 * Full-page capture that also reports HOW it was produced. `quality: "wireframe"` means the DOM renderer
 * failed or timed out and the fetch-free painter stood in: the image then shows boxes and partial text, not
 * the page. safeToPngFullPage() drops that flag, which is how the Sims came to review wireframes of PX4
 * without anything noticing — so the Sims path uses THIS and refuses a degraded shot.
 */
export async function safeToPngFullPageWithQuality(
  opts: { filter?: (n: HTMLElement) => boolean; pixelRatio?: number; skipFonts?: boolean; timeoutMs?: number; blankGenericLigatures?: boolean } = {},
): Promise<{ dataUrl: string; quality: WidgetCaptureQuality; blank: boolean; partial: boolean }> {
  const node = (typeof document !== "undefined" ? (document.documentElement ?? document.body) : null) as HTMLElement
  const { width, height } = fullPageCaptureSize()
  // KD-3247 + the Sims degraded-capture guard, merged: fall back in order of fidelity AND report how the
  // image was produced. safeToPngFullPage() keeps its never-blank contract (it unwraps .dataUrl), while the
  // Sims path reads `quality` and still refuses a wireframe instead of reviewing boxes-and-partial-text.
  const full = await safeToPngWithScale(node, { ...opts, width, height })
  if (!full.blank) return { dataUrl: full.dataUrl, quality: full.quality, blank: full.blank, partial: full.partial }
  // KD-3247: the DOM render can come back EMPTY on some layouts (PX4 /index.php/Resources produced a 1920x3066
  // fully-TRANSPARENT PNG that reads as pure white). That empty image used to be sent to /api/sim/review anyway,
  // so the Sims "saw" a blank page, filed false "Blank page" reports, and the Sim Report showed a blank
  // screenshot. Never hand back a blank shot here - fall back in order of fidelity:
  //   1. the visible viewport only (smaller render box - succeeds where the tall full-page render fails),
  //   2. the fetch-free painter (draws layout + text straight onto a canvas, no SVG/foreignObject render),
  //   3. otherwise THROW BlankCaptureError: callers skip this review (the watch loop retries on the next
  //      page change) instead of reviewing / storing an empty image.
  const vp = viewportCaptureSize()
  try {
    const view = await safeToPngWithScale(node, { ...opts, width: vp.width, height: vp.height })
    if (!view.blank) return { dataUrl: view.dataUrl, quality: view.quality, blank: view.blank, partial: view.partial }
  } catch { /* fall through to the painter */ }
  try {
    const fb = renderFetchFreeFallback(node, opts.filter, opts.pixelRatio ?? 1)
    // The painter is a WIREFRAME by construction: boxes and partial text, not the page. Reporting it as such is
    // what lets the Sims path skip it while the reporter path still gets a usable image.
    if (!(await isBlankCapture(fb.dataUrl))) return { dataUrl: fb.dataUrl, quality: "wireframe", blank: false, partial: true }
  } catch { /* fall through to the error */ }
  warn("[Klavity] capture: page rendered blank (full page, viewport and fallback) - skipping this Sim review")
  throw new BlankCaptureError()
}

/** Thrown by {@link safeToPngFullPage} when every capture strategy produced a blank / empty image. */
export class BlankCaptureError extends Error {
  constructor() {
    super("capture: page rendered blank")
    this.name = "BlankCaptureError"
  }
}

/**
 * The visible-viewport render box (CSS px): the above-the-fold slice, width = innerWidth, height =
 * innerHeight. Exported so tests can assert the requested dimensions. Falls back to sane minimums in a
 * non-DOM env.
 */
export function viewportCaptureSize(): { width: number; height: number } {
  const viewportW = typeof window !== "undefined" ? (window.innerWidth || 0) : 0
  const viewportH = typeof window !== "undefined" ? (window.innerHeight || 0) : 0
  const doc = typeof document !== "undefined" ? document.documentElement : null
  return {
    width: Math.max(viewportW, doc?.clientWidth ?? 0, 1),
    height: Math.max(viewportH, doc?.clientHeight ?? 0, 1),
  }
}

/**
 * KLAVITYKLA-509 (viewport-first capture): a FAST, above-the-fold render of the page top used as the
 * IMMEDIATE preview while the slower full-page render finishes in the background. Renders the page
 * clipped to the viewport box (top slice) with fonts skipped for speed. The top slice is consistent with
 * the full-page render (which also renders from the top), so swapping the preview for the full-page image
 * later is not jarring — the full image simply extends below the fold. Returns the same shape as
 * {@link safeToPngWithQuality} so the composer can badge/normalize it identically.
 *
 * KLA-BLANK-VIEWPORT (founder P1, PX4): captures document.documentElement (<html>), NOT document.body. On
 * app-shell / inner-scroller layouts (`display:flex; min-height:100vh` with the real content in a scrolled
 * INNER child — e.g. PX4, a CodeIgniter app), document.body's own rendered box COLLAPSES to viewport height
 * and its visible content lives in a scrolled descendant, so a DOM render of BODY sees an essentially empty
 * box → a pure-white capture. <html> contains the real content on those layouts (same reasoning as
 * {@link safeToPngFullPage} / KLAVITYKLA-404), and clipping it to the viewport box still yields the
 * above-the-fold slice on a normal document. If the render STILL comes back blank/near-white (isBlankCapture
 * after the built-in settle+retry in safeToPngWithScale), the `blank` flag flows out so the widget's
 * withSharpSuggestion() steers the reporter to the pixel-perfect Screen (getDisplayMedia) capture instead of
 * silently handing back a white image; the fetch-free wireframe fallback remains the last resort.
 */
export async function safeToPngViewport(
  opts: { filter?: (n: HTMLElement) => boolean; pixelRatio?: number } = {},
): Promise<{ dataUrl: string; quality: WidgetCaptureQuality; blank: boolean; partial: boolean }> {
  const node = (typeof document !== "undefined" ? (document.documentElement ?? document.body) : null) as HTMLElement
  const { width, height } = viewportCaptureSize()
  // Fonts embedded: this is Snap's final picture, so icon fonts must render.
  const { dataUrl, quality, blank, partial } = await safeToPngWithScale(node, { ...opts, width, height })
  return { dataUrl, quality, blank, partial }
}

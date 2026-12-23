// KD-3247: Sim Reports List view thumbnails.
//  • A thumbnail that can't load shows the "No screenshot" placeholder (not "—"/"!" or a broken <img>); a failing
//    signed link retries ONCE via the same-origin proxy first.
//  • Follow-up: thumbnails were slow on first paint and re-downloaded on every list rebuild (new re-signed URL each
//    /triage response + loading="lazy"). Now one <img> per screenshot is kept and re-attached on rebuild, images
//    load eagerly, an expired signed link is never tried, and rows without a link make ONE request (no API hop).
// Runs the SHIPPED code from dashboard.html in a minimal fake DOM.

import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/dashboard.html").text()
const SERVER = await Bun.file(import.meta.dir + "/server.ts").text()

function extractFn(src: string, startSig: string): string {
  const i = src.indexOf(startSig)
  if (i < 0) throw new Error("source not found: " + startSig)
  let j = i
  while (src[j] !== "{") j++
  let depth = 0
  for (; j < src.length; j++) {
    if (src[j] === "{") depth++
    else if (src[j] === "}") { depth--; if (depth === 0) return src.slice(i, j + 1) }
  }
  throw new Error("unbalanced braces from: " + startSig)
}

const SRC = [
  extractFn(HTML, "function tgShotPlaceholder("),
  "const _tgShotImgs = new Map()",
  extractFn(HTML, "function tgSignedUrlFresh("),
  extractFn(HTML, "function tgWireShotClick("),
  extractFn(HTML, "function loadTriageShots("),
].join("\n")

let created = 0
function fakeImg(): any {
  created++
  const handlers: Record<string, Function[]> = {}
  const img: any = {
    alt: "", loading: "", decoding: "", _src: "", parent: null,
    get src() { return img._src }, set src(v: string) { img._src = v },
    get isConnected() { return !!(img.parent && img.parent.connected) },
    addEventListener(ev: string, fn: Function) { (handlers[ev] ||= []).push(fn) },
    fire(ev: string) { (handlers[ev] || []).slice().forEach((f) => f()) },
    closest: () => img.parent,
    cloneNode: () => { const c = fakeImg(); c.src = img.src; c.clonedFrom = img; return c },
  }
  return img
}

function fakeBox(shotId: string, shotUrl?: string) {
  const attrs: Record<string, string> = { "data-shot": shotId, ...(shotUrl ? { "data-shot-url": shotUrl } : {}) }
  const classes = new Set<string>(["tg-shot"])
  const box: any = {
    connected: true, title: "Open screenshot", style: {} as any, children: [] as any[], _html: "<div class=\"tg-shot-ph\">icon</div>",
    get innerHTML() { return box._html }, set innerHTML(v: string) { box._html = v; box.children.forEach((c: any) => { if (c.parent === box) c.parent = null }); box.children = [] },
    getAttribute: (a: string) => attrs[a] ?? null,
    setAttribute: (a: string, v: string) => { attrs[a] = v },
    removeAttribute: (a: string) => { delete attrs[a] },
    classList: { add: (c: string) => classes.add(c), contains: (c: string) => classes.has(c) },
    addEventListener() { },
    contains: (el: any) => box.children.includes(el),
    appendChild(el: any) { if (el.parent && el.parent !== box) { el.parent.children = el.parent.children.filter((c: any) => c !== el) } el.parent = box; box.children.push(el) },
  }
  return box
}

// One loader = one page lifetime (its image cache persists across calls).
function makeLoader(fetchImpl: (url: string) => Promise<any> = () => Promise.reject(new Error("no fetch expected"))) {
  let fetched = 0
  const fn = new Function("fetch", "esc", "kicon", "document", "window", "location", SRC + "\nreturn loadTriageShots")
  const load = fn((u: string) => { fetched++; return fetchImpl(u) }, (s: string) => String(s), () => "<svg/>",
    { createElement: () => fakeImg() }, { open() { } }, { href: "https://app.test/dashboard" })
  return { load: (...boxes: any[]) => load({ querySelectorAll: () => boxes }), fetched: () => fetched }
}

const amzDate = (msAgo: number) => new Date(Date.now() - msAgo).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
const signedUrl = (msAgo: number, expires = 600) => `https://store.test/t.png?X-Amz-Date=${amzDate(msAgo)}&X-Amz-Expires=${expires}&X-Amz-Signature=abc`

// ── loading ──
test("a fresh signed link from /triage is used directly — no API round-trip", () => {
  const link = signedUrl(60_000)                        // signed 1 min ago, 10-min lifetime
  const L = makeLoader(), box = fakeBox("s1", link)
  L.load(box)
  expect(box.children[0].src).toBe(link)
  expect(L.fetched()).toBe(0)
})

test("an EXPIRED signed link (e.g. repainted from the cached list) is never tried — straight to the stable proxy URL", () => {
  const L = makeLoader(), box = fakeBox("s2", signedUrl(20 * 60_000)) // signed 20 min ago, 10-min lifetime
  L.load(box)
  expect(box.children[0].src).toBe("/api/screenshots/s2?thumb=1&proxy=1")
  expect(L.fetched()).toBe(0)
})

test("a row with no link makes ONE request (the proxy image), not an API call then an image", () => {
  const L = makeLoader(), box = fakeBox("s3")
  L.load(box)
  expect(box.children[0].src).toBe("/api/screenshots/s3?thumb=1&proxy=1")
  expect(L.fetched()).toBe(0)
})

test("local /uploads links (no expiry params) are used as-is", () => {
  const L = makeLoader(), box = fakeBox("s4", "/uploads/thumb.png")
  L.load(box)
  expect(box.children[0].src).toBe("/uploads/thumb.png")
})

test("thumbnails load eagerly (not loading=lazy)", () => {
  const L = makeLoader(), box = fakeBox("s5")
  L.load(box)
  expect(box.children[0].loading).not.toBe("lazy")
  expect(extractFn(HTML, "function loadTriageShots(")).not.toContain('loading = "lazy"')
})

// ── no re-download on rebuild ──
test("a list rebuild re-attaches the SAME image element — no new download, even with a newly re-signed link", () => {
  const L = makeLoader()
  const first = fakeBox("s6", signedUrl(60_000))
  L.load(first)
  const img = first.children[0]
  img.fire("load")
  expect(first.getAttribute("data-shot-ok")).toBe("1")
  const before = created
  first.connected = false                                  // the old row is thrown away by innerHTML
  const rebuilt = fakeBox("s6", signedUrl(1_000))          // new row, new signature from the next /triage
  L.load(rebuilt)
  expect(created).toBe(before)                             // no new <img>
  expect(rebuilt.children[0]).toBe(img)
  expect(rebuilt.getAttribute("data-shot-ok")).toBe("1")
})

test("an image still loading when the list rebuilds marks the NEW row once it arrives", () => {
  const L = makeLoader()
  const first = fakeBox("s7"); L.load(first)
  const img = first.children[0]
  first.connected = false
  const rebuilt = fakeBox("s7"); L.load(rebuilt)
  img.fire("load")
  expect(rebuilt.getAttribute("data-shot-ok")).toBe("1")
})

test("if the image is showing elsewhere (report panel open over the list) the second spot gets a copy", () => {
  const L = makeLoader()
  const row = fakeBox("s8", "/uploads/a.png"); L.load(row)
  row.children[0].fire("load")
  const panel = fakeBox("s8"); L.load(panel)
  expect(panel.children[0]).not.toBe(row.children[0])
  expect(panel.children[0].clonedFrom).toBe(row.children[0])
  expect(panel.children[0].src).toBe("/uploads/a.png")
  expect(row.children[0].parent).toBe(row)                // the list row keeps its image
})

// ── failures → placeholder ──
test("signed link fails → retries once via the proxy, then the No screenshot placeholder", () => {
  const L = makeLoader(), box = fakeBox("s9", signedUrl(60_000))
  L.load(box)
  const img = box.children[0]
  img.fire("error")
  expect(img.src).toBe("/api/screenshots/s9?thumb=1&proxy=1")
  expect(box.classList.contains("tg-shot-empty")).toBe(false)
  img.fire("error")
  expect(box.innerHTML).toContain("No screenshot")
  expect(box.classList.contains("tg-shot-empty")).toBe(true)
  expect(box.title).toBe("No screenshot: image failed to load")
  expect(box.style.cursor).toBe("default")
})

test("proxy-only image fails → placeholder straight away (no second proxy try)", () => {
  const L = makeLoader(), box = fakeBox("s10")
  L.load(box)
  box.children[0].fire("error")
  expect(box.innerHTML).toContain("No screenshot")
})

test("a failed thumbnail stays a placeholder on later rebuilds (no re-request every poll)", () => {
  const L = makeLoader(), box = fakeBox("s11")
  L.load(box); box.children[0].fire("error")
  const before = created
  const rebuilt = fakeBox("s11"); L.load(rebuilt)
  expect(created).toBe(before)
  expect(rebuilt.innerHTML).toContain("No screenshot")
})

// ── markup + server ──
test("rows carry the thumbnail link from /triage into data-shot-url", () => {
  expect(HTML).toContain('${t.screenshotThumbUrl ? ` data-shot-url="${esc(String(t.screenshotThumbUrl))}"` : ""}')
})

test("rows with no screenshotId render the same placeholder", () => {
  expect(HTML).toContain('<div class="tg-shot tg-shot-empty" title="No screenshot"><div class="tg-shot-ph tg-shot-none">')
})

test("server: the stable proxy thumbnail URL is browser-cacheable for a day (full-size reads stay short)", () => {
  expect(SERVER).toContain('const cacheCtl = url.searchParams.get("thumb") === "1" && !isDownload ? "private, max-age=86400" : "private, max-age=300"')
  expect(SERVER).toContain('"cache-control": cacheCtl')
})

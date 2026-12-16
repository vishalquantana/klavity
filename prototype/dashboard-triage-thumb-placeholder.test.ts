// KD-3247: Sim Reports List view — a thumbnail that can't load (screenshot row missing → 404, no access,
// network error, or the image bytes failing) must show the "No screenshot" placeholder instead of a bare
// "—"/"!" or a broken <img>. A signed-URL image failure retries ONCE via the same-origin proxy first.
// Runs the SHIPPED loadTriageShots/tgShotPlaceholder from dashboard.html in a minimal fake DOM.

import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/dashboard.html").text()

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

const SRC = extractFn(HTML, "function tgShotPlaceholder(") + "\n" + extractFn(HTML, "function loadTriageShots(")

function fakeImg() {
  const handlers: Record<string, Function[]> = {}
  return {
    alt: "", loading: "", src: "",
    addEventListener(ev: string, fn: Function) { (handlers[ev] ||= []).push(fn) },
    fire(ev: string) { (handlers[ev] || []).forEach((f) => f()) },
  }
}

function fakeBox(shotId: string, shotUrl?: string) {
  const attrs: Record<string, string> = { "data-shot": shotId, ...(shotUrl ? { "data-shot-url": shotUrl } : {}) }
  const classes = new Set<string>(["tg-shot"])
  const box: any = {
    innerHTML: "<div class=\"tg-shot-ph\">icon</div>", title: "Open screenshot", style: {} as any, children: [] as any[],
    getAttribute: (a: string) => attrs[a] ?? null,
    setAttribute: (a: string, v: string) => { attrs[a] = v },
    removeAttribute: (a: string) => { delete attrs[a] },
    classList: { add: (c: string) => classes.add(c), contains: (c: string) => classes.has(c) },
    addEventListener() { },
    appendChild(el: any) { box.children.push(el) },
  }
  return box
}

async function run(box: any, fetchImpl: (url: string) => Promise<any>) {
  const imgs: any[] = []
  const host = { querySelectorAll: () => [box] }
  const fn = new Function("fetch", "esc", "kicon", "document", "window", SRC + "\nreturn loadTriageShots")
  const load = fn(fetchImpl, (s: string) => String(s), () => "<svg/>",
    { createElement: () => { const i = fakeImg(); imgs.push(i); return i } }, { open() { } })
  load(host)
  await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0))
  return imgs
}

const resp = (status: number, body: any) => Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body })

test("404 (screenshot row missing) → No screenshot placeholder", async () => {
  const box = fakeBox("shot_missing")
  await run(box, () => resp(404, { error: "Not found." }))
  expect(box.innerHTML).toContain("No screenshot")
  expect(box.classList.contains("tg-shot-empty")).toBe(true)
  expect(box.title).toBe("No screenshot: Not found.")
  expect(box.style.cursor).toBe("default")
})

test("network error → No screenshot placeholder", async () => {
  const box = fakeBox("shot_x")
  await run(box, () => Promise.reject(new Error("offline")))
  expect(box.innerHTML).toContain("No screenshot")
  expect(box.title).toBe("No screenshot: network error")
})

test("signed URL loads → image shown, no placeholder", async () => {
  const box = fakeBox("shot_ok")
  const imgs = await run(box, () => resp(200, { url: "https://store/s.png" }))
  expect(imgs[0].src).toBe("https://store/s.png")
  imgs[0].fire("load")
  expect(box.getAttribute("data-shot-ok")).toBe("1")
  expect(box.classList.contains("tg-shot-empty")).toBe(false)
})

test("signed URL image fails → retries once via same-origin proxy, then placeholder", async () => {
  const box = fakeBox("shot_1")
  const imgs = await run(box, () => resp(200, { url: "https://store/s.png" }))
  imgs[0].fire("error")
  expect(imgs[0].src).toBe("/api/screenshots/shot_1?thumb=1&proxy=1")
  expect(box.classList.contains("tg-shot-empty")).toBe(false)
  imgs[0].fire("error")
  expect(box.innerHTML).toContain("No screenshot")
  expect(box.title).toBe("No screenshot: image failed to load")
})

test("list-supplied thumbnail link (data-shot-url) is used directly — NO per-row API round-trip", async () => {
  const box = fakeBox("shot_fast", "/uploads/thumb.png")
  let fetched = 0
  const imgs = await run(box, () => { fetched++; return resp(200, { url: "/should-not-be-used" }) })
  expect(fetched).toBe(0)
  expect(imgs[0].src).toBe("/uploads/thumb.png")
})

test("an expired list-supplied link still recovers via the same-origin proxy", async () => {
  const box = fakeBox("shot_old", "https://store/expired.png")
  const imgs = await run(box, () => resp(200, {}))
  imgs[0].fire("error")
  expect(imgs[0].src).toBe("/api/screenshots/shot_old?thumb=1&proxy=1")
})

test("rows carry the thumbnail link from /triage into data-shot-url", () => {
  expect(HTML).toContain('${t.screenshotThumbUrl ? ` data-shot-url="${esc(String(t.screenshotThumbUrl))}"` : ""}')
})

test("rows with no screenshotId render the same placeholder", () => {
  expect(HTML).toContain('<div class="tg-shot tg-shot-empty" title="No screenshot"><div class="tg-shot-ph tg-shot-none">')
})

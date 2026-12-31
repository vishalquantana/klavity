// @vitest-environment jsdom
//
// KD-3220: right-click on an OPEN dropdown / menu / tooltip.
//  • A dropdown option that is an <a href> gets the Klavity menu (not the native "Open link in new tab" menu);
//    an ordinary page link still gets the native menu.
//  • The snapshot is taken the moment the menu opens (while the dropdown is still open), and "Report a Bug"
//    opens the composer with THAT shot — not a fresh capture after the click has closed the dropdown.
//  • Nothing open → no early capture (the existing capture-on-open path runs as before).
// Harness mirrors widget-launcher.test.ts: the real mount(), with only network/side-effect modules stubbed.

import { describe, it, expect, vi, beforeEach } from "vitest"
import { readFileSync } from "node:fs"
import { join } from "node:path"

vi.mock("./capture-context", () => ({
  installCaptureContext: vi.fn(),
  buildCaptureContext: vi.fn(() => ({} as any)),
}))
vi.mock("./session-replay", () => ({
  createSessionReplay: vi.fn(() => ({ snapshot: () => [], hasRecording: () => false, stop: () => {} })),
}))
vi.mock("./widget-lib", async () => {
  const actual = await vi.importActual<typeof import("./widget-lib")>("./widget-lib")
  return { ...actual, parseScriptConfig: vi.fn(() => ({ projectId: "", backendUrl: "" })) }
})
const PRE_SHOT = "data:image/png;base64,UFJFU0hPVA=="
vi.mock("./capture", async () => {
  const actual = await vi.importActual<typeof import("./capture")>("./capture")
  return {
    ...actual,
    safeToPngViewport: vi.fn(async () => ({ dataUrl: PRE_SHOT, quality: "rendered", blank: false, partial: false })),
  }
})

import { mount } from "./widget"
import { parseScriptConfig } from "./widget-lib"
import { safeToPngViewport } from "./capture"

const HOST_ID = "klavity-widget-host"
const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200, headers: { "content-type": "application/json" } })

beforeEach(() => {
  // keep the widget host (mounted once for the whole file); drop whatever the previous test put on the page
  Array.from(document.body.children).forEach((n) => { if (n.id !== HOST_ID) n.remove() })
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false } }))
  const storage = new Map<string, string>()
  vi.stubGlobal("localStorage", { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, String(v)) }, removeItem: (k: string) => { storage.delete(k) }, clear: () => storage.clear() })
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === "string" ? input : input.toString()
    if (url.includes("/api/projects/") && url.includes("/config")) return json({ modalConfig: {}, widget: { mode: "support", ctaUrl: "https://cta.test", reportGate: "anonymous" } })
    if (url.includes("/api/widget/sims")) return json({ sims: [] })
    return json({ ok: true })
  }))
  vi.mocked(safeToPngViewport).mockClear()
})

let mounted = false
async function mountOnce() {
  // mount() installs document-level listeners that live for the page; mount once per file (re-mounting would stack them)
  if (mounted) return
  mounted = true
  vi.mocked(parseScriptConfig).mockReturnValue({ projectId: "proj_kd3220", backendUrl: "https://srv.test" })
  await mount()
}
const host = () => document.getElementById(HOST_ID) as HTMLElement & { shadowRoot: ShadowRoot }
function ensureHost() { if (!host()) throw new Error("widget host not mounted") }
const tick = async (n = 4) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)) }
// jsdom has no layout, so every element has an empty box — "visible popup" detection by scanning the page can't
// match here; these tests drive the right-click TARGET path (right-click lands inside the open popup).
function rightClick(el: Element): MouseEvent {
  const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, composed: true, clientX: 40, clientY: 40 })
  el.dispatchEvent(ev)
  return ev
}
const menu = () => host().shadowRoot.querySelector(".klm-menu") as HTMLElement | null
const closeAll = () => { host()?.shadowRoot.querySelectorAll(".klm-menu").forEach((m) => m.remove()) }
const wait400 = () => new Promise((r) => setTimeout(r, 420))   // the menu re-arms 400ms after each open

describe("KD-3220 — right-click on an open dropdown / tooltip", () => {
  it("a link inside an open dropdown gets the Klavity menu; an ordinary page link keeps the native menu", async () => {
    await mountOnce(); ensureHost()
    document.body.insertAdjacentHTML("beforeend", `<ul class="dropdown-menu show"><li><a id="opt" class="dropdown-item" href="/settings">Settings</a></li></ul><p><a id="plain" href="/docs">Docs</a></p>`)
    const ev = rightClick(document.getElementById("opt")!)
    expect(ev.defaultPrevented).toBe(true)          // native "Open link in new tab" menu suppressed
    expect(menu()).not.toBeNull()                    // Klavity menu shown
    closeAll(); await wait400()
    const ev2 = rightClick(document.getElementById("plain")!)
    expect(ev2.defaultPrevented).toBe(false)        // plain link → native menu, as before
  })

  it("snapshots the page the moment the menu opens over an open dropdown, and Report a Bug uses that shot", async () => {
    await mountOnce(); ensureHost(); closeAll(); await wait400()
    document.body.insertAdjacentHTML("beforeend", `<div role="menu"><button id="mi" role="menuitem">Export CSV</button></div>`)
    rightClick(document.getElementById("mi")!)
    expect(safeToPngViewport).toHaveBeenCalledTimes(1)     // taken at menu-open, BEFORE the reporter clicks anything
    // the page's dropdown closes as soon as the reporter clicks our menu — the shot is already taken
    document.querySelector('[role="menu"]')!.remove()
    const report = Array.from(menu()!.querySelectorAll("button")).find((b) => /Report a Bug/.test(b.textContent || ""))!
    report.click()
    await tick(12)
    // composer opened seeded with the early shot; no second capture after the click
    let seeded = false
    for (const el of Array.from(document.body.querySelectorAll("div")) as HTMLElement[]) {
      if (el.shadowRoot && el.shadowRoot.innerHTML.includes(PRE_SHOT)) seeded = true
    }
    expect(seeded).toBe(true)
    expect(safeToPngViewport).toHaveBeenCalledTimes(1)
  })

  // "Unable to Capture Screenshots of Popup Windows": a modal dialog is reported as broken while it's open,
  // but dialogs commonly close on any outside click — including the click that reaches our menu/composer —
  // so without this the composer's own (later) capture shows the page with the dialog already gone.
  it("snapshots the page the moment the menu opens over an open modal dialog, and Report a Bug uses that shot", async () => {
    await mountOnce(); ensureHost(); closeAll(); await wait400()
    document.body.insertAdjacentHTML("beforeend", `<div role="dialog" aria-modal="true" aria-label="Settle Remittances"><button id="save">Save</button></div>`)
    rightClick(document.getElementById("save")!)
    expect(safeToPngViewport).toHaveBeenCalledTimes(1)     // taken at menu-open, BEFORE the reporter clicks anything
    // the page's dialog closes (outside-click dismiss) as soon as the reporter clicks our menu — the shot is already taken
    document.querySelector('[role="dialog"]')!.remove()
    const report = Array.from(menu()!.querySelectorAll("button")).find((b) => /Report a Bug/.test(b.textContent || ""))!
    report.click()
    await tick(12)
    let seeded = false
    for (const el of Array.from(document.body.querySelectorAll("div")) as HTMLElement[]) {
      if (el.shadowRoot && el.shadowRoot.innerHTML.includes(PRE_SHOT)) seeded = true
    }
    expect(seeded).toBe(true)
    expect(safeToPngViewport).toHaveBeenCalledTimes(1)
  })

  it("nothing open → no early snapshot when the menu opens (existing capture-on-open path)", async () => {
    await mountOnce(); ensureHost()
    closeAll(); await wait400()
    document.body.insertAdjacentHTML("beforeend", `<section id="plainArea">Just content</section>`)
    rightClick(document.getElementById("plainArea")!)
    expect(menu()).not.toBeNull()
    expect(safeToPngViewport).not.toHaveBeenCalled()
  })
})

describe("KD-3220 — source guards", () => {
  it("showMenu decides the early snapshot from the right-clicked target before rendering the menu", async () => {
    const src = readFileSync(join(__dirname, "widget.ts"), "utf8")
    expect(src).toContain("const preShot = pageHasOpenPopup(lastRightTarget) ? startPreShot() : null")
    expect(src).toContain("if (e.button === 2) { lastRightTarget = e.target;")
    expect(src).toContain("onClick: () => { if (preShot) void preShot.then((s) => (s ? reportWithShot(s) : void startBugReport())); else void startBugReport() }")
  })
})

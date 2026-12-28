// @vitest-environment jsdom
//
// KLAVITYKLA: capturing a page's own transient UI (an open dropdown/menu) needs a way to trigger the report
// flow WITHOUT a click — clicking the launcher (or anything else on the page) is itself a click OUTSIDE that
// dropdown, so the page's own click-outside-to-close handler closes it before any capture happens. Alt+Shift+S
// runs the exact same entrypoint as clicking the launcher (startBugReport), but via a keydown, which a page's
// click/mousedown-based outside-click logic never sees.
//
// Harness mirrors widget-report-retrigger.test.ts: mock the orthogonal side-effecting modules, then mount()
// and drive the shortcut instead of the launcher click.

import { describe, it, expect, vi, beforeEach } from "vitest"
import "fake-indexeddb/auto"

vi.mock("./capture-context", () => ({
  installCaptureContext: vi.fn(),
  buildCaptureContext: vi.fn(() => ({} as any)),
}))
vi.mock("./session-replay", () => ({
  createSessionReplay: vi.fn(() => ({ snapshot: () => [], hasRecording: () => false, start: vi.fn(), stop: vi.fn() })),
}))
const freshCapture = vi.fn(async () => ({ dataUrl: "data:image/png;base64,BBBB", quality: "rendered", blank: false, partial: false }))
vi.mock("./capture", () => ({
  setFontProxy: vi.fn(),
  safeToPng: vi.fn(async () => "data:image/png;base64,AAAA"),
  safeToPngWithScale: vi.fn(async () => ({ dataUrl: "data:image/png;base64,AAAA", scale: 1, quality: "rendered", blank: false, partial: false })),
  safeToPngWithQuality: (..._a: any[]) => freshCapture(),
  safeToPngViewport: vi.fn(async () => ({ dataUrl: "data:image/png;base64,VVVV", quality: "rendered", blank: false, partial: false })),
  safeToPngFullPage: vi.fn(async () => "data:image/png;base64,AAAA"),
  hasUncapturableEmbeds: vi.fn(() => false),
  fullPageCaptureSize: vi.fn(() => ({ w: 2, h: 2 })),
}))
vi.mock("./widget-lib", async () => {
  const actual = await vi.importActual<typeof import("./widget-lib")>("./widget-lib")
  return { ...actual, parseScriptConfig: vi.fn(() => ({ projectId: "", backendUrl: "" })) }
})

import { mount } from "./widget"
import { parseScriptConfig } from "./widget-lib"

const HOST_ID = "klavity-widget-host"
// Unique per test (not a shared constant): an evidence session/draft from one test must never bleed into
// the next via the shared fake-indexeddb instance (it isn't reset between tests in this file).
let PROJECT = "proj_snap_hotkey_test"

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } })
}
function installFetchStub() {
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === "string" ? input : input.toString()
    if (url.includes("/api/projects/") && url.includes("/config")) {
      return jsonResponse({ modalConfig: {}, reportClarity: true, widget: { mode: "support", reportGate: "anonymous" } })
    }
    return jsonResponse({ ok: true })
  }))
}
function host(): HTMLElement & { shadowRoot: ShadowRoot } {
  const h = document.getElementById(HOST_ID) as HTMLElement & { shadowRoot: ShadowRoot }
  if (!h || !h.shadowRoot) throw new Error("widget host not mounted")
  return h
}
function composerRoot(): ShadowRoot | null {
  for (const el of Array.from(document.body.querySelectorAll("div")) as HTMLElement[]) {
    if (el.shadowRoot?.getElementById("klavity-desc")) return el.shadowRoot
  }
  return null
}
function composerOpen(): boolean { return !!composerRoot() }
function thumbs(): HTMLElement[] {
  const root = composerRoot()
  if (!root) return []
  return Array.from(root.querySelectorAll("#klavity-strip .klavity-thumb")) as HTMLElement[]
}
function pressHotkey(opts: Partial<KeyboardEventInit> = {}) {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", altKey: true, shiftKey: true, bubbles: true, cancelable: true, ...opts }))
}
async function waitUntil(fn: () => boolean, timeoutMs = 1500): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (!fn()) {
    if (Date.now() > deadline) throw new Error("timed out waiting for condition")
    await new Promise((r) => setTimeout(r, 10))
  }
}

beforeEach(() => {
  document.body.innerHTML = ""
  freshCapture.mockClear()
  PROJECT = "proj_snap_hotkey_test_" + Math.random().toString(36).slice(2)
  vi.mocked(parseScriptConfig).mockReturnValue({ projectId: PROJECT, backendUrl: "https://srv.test" })
  installFetchStub()
  const storage = new Map<string, string>()
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => { storage.set(k, String(v)) },
    removeItem: (k: string) => { storage.delete(k) },
    clear: () => { storage.clear() },
  })
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false } }))
})

describe("Alt+Shift+S triggers a report capture without a click", () => {
  it("opens the composer on a cold start, same as clicking the launcher", async () => {
    await mount()
    await waitUntil(() => !!host().shadowRoot.querySelector(".kl-launcher-btn"))
    expect(composerOpen()).toBe(false)

    pressHotkey()
    await waitUntil(() => composerOpen())
    await waitUntil(() => thumbs().length >= 1)
    expect(thumbs().length).toBe(1)
  })

  it("still fires while focus is on an <input> or <select> (many dropdown/combobox triggers ARE one)", async () => {
    // KLAVITYKLA: the whole point of this hotkey is capturing a page's own OPEN dropdown — and plenty of
    // those are implemented as a searchable combobox (a text <input> as the trigger) or a native <select>.
    // No browser inserts a character into a field while Alt is held, so unlike the plain 's' submit
    // shortcut, Alt+Shift+S can't "steal" a real keystroke — it must NOT be gated on isEditableTarget.
    await mount()
    await waitUntil(() => !!host().shadowRoot.querySelector(".kl-launcher-btn"))
    const input = document.createElement("input")
    document.body.appendChild(input)
    input.focus()
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "s", altKey: true, shiftKey: true, bubbles: true, cancelable: true }))
    await waitUntil(() => composerOpen())
    await waitUntil(() => thumbs().length >= 1)
    expect(thumbs().length).toBe(1)
  })

  it("plain 's' (no modifiers) does not trigger the report flow", async () => {
    await mount()
    await waitUntil(() => !!host().shadowRoot.querySelector(".kl-launcher-btn"))
    pressHotkey({ altKey: false, shiftKey: false })
    await new Promise((r) => setTimeout(r, 60))
    expect(composerOpen()).toBe(false)
  })

  // KD-3220: the hotkey is "Print Screen for Klavity" — the viewport is rendered the moment the keys go down (while a
  // hovered tooltip / open dropdown is still showing), and THAT shot seeds the composer; no capture-after-open.
  it("Alt+Shift+K snaps the viewport at key-press time and opens the composer with that shot", async () => {
    const { safeToPngViewport } = await import("./capture")
    vi.mocked(safeToPngViewport).mockClear()
    await mount()
    await waitUntil(() => !!host().shadowRoot.querySelector(".kl-launcher-btn"))
    pressHotkey({ key: "K", code: "KeyK" })
    expect(vi.mocked(safeToPngViewport)).toHaveBeenCalledTimes(1)   // synchronously, inside the keydown
    await waitUntil(() => composerOpen())
    await waitUntil(() => thumbs().length >= 1)
    expect(thumbs().length).toBe(1)
    expect(freshCapture).not.toHaveBeenCalled()   // the composer used the key-press shot, not a later capture
  })

  it("matches the physical key on macOS (Option+Shift+K types '' but e.code is KeyK)", async () => {
    await mount()
    await waitUntil(() => !!host().shadowRoot.querySelector(".kl-launcher-btn"))
    pressHotkey({ key: "", code: "KeyK" })
    await waitUntil(() => composerOpen())
  })

  it("a held-down (auto-repeat) key press does not start another capture", async () => {
    const { safeToPngViewport } = await import("./capture")
    vi.mocked(safeToPngViewport).mockClear()
    await mount()
    await waitUntil(() => !!host().shadowRoot.querySelector(".kl-launcher-btn"))
    pressHotkey({ key: "K", code: "KeyK", repeat: true })
    await new Promise((r) => setTimeout(r, 60))
    expect(vi.mocked(safeToPngViewport)).not.toHaveBeenCalled()
    expect(composerOpen()).toBe(false)
  })

  // Runs LAST: it leaves the composer open with two shots and nothing after it in this file re-checks
  // composerOpen(), so it can't contaminate a later test (mount() has no teardown — see widget-report-retrigger.test.ts,
  // which has the same shape for the same reason).
  it("pressing it again while the composer is OPEN appends a fresh shot (the #637 re-trigger path)", async () => {
    await mount()
    await waitUntil(() => !!host().shadowRoot.querySelector(".kl-launcher-btn"))

    pressHotkey()
    await waitUntil(() => composerOpen())
    await waitUntil(() => thumbs().length >= 1)
    expect(freshCapture).not.toHaveBeenCalled()

    // KD-3220: the second press appends ITS key-press viewport shot (taken before anything could change the page),
    // not a capture taken afterwards.
    const { safeToPngViewport } = await import("./capture")
    vi.mocked(safeToPngViewport).mockClear()
    pressHotkey()
    expect(vi.mocked(safeToPngViewport)).toHaveBeenCalledTimes(1)
    await waitUntil(() => thumbs().length >= 2)
    expect(thumbs().length).toBe(2)
    expect(freshCapture).not.toHaveBeenCalled()
  })
})

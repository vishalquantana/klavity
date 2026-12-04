// @vitest-environment jsdom
// KD-3195/KD-3192: the fetch-free fallback painter (used when modern-screenshot's DOM renderer throws or
// times out) painted every descendant at its raw getBoundingClientRect() position with no clipping against
// a scrollable ancestor — so a card's off-screen (scrolled-past) rows still got painted at their natural
// stacked position, bleeding straight through and past the card into everything below it on the page.
// Verified against a real browser (Playwright + Chromium) before and after the fix in capture.ts.
import { describe, it, expect, vi, beforeEach } from "vitest"
import { renderFetchFreeFallback } from "./capture"

// jsdom does no layout, so every element's rect must be stubbed explicitly.
function stubRect(el: Element, rect: { left: number; top: number; width: number; height: number }) {
  el.getBoundingClientRect = () => ({
    ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height, x: rect.left, y: rect.top, toJSON() {},
  }) as DOMRect
}

type Call = [string, ...unknown[]]

// A minimal fake 2D context that just logs every call, so the test can assert on ORDER (save/clip wrap the
// children paint calls) without needing the native `canvas` package jsdom would otherwise require.
function installFakeContext(): Call[] {
  const calls: Call[] = []
  const ctx: Record<string, unknown> = {
    scale: () => calls.push(["scale"]),
    fillRect: (...a: unknown[]) => calls.push(["fillRect", ...a]),
    strokeRect: (...a: unknown[]) => calls.push(["strokeRect", ...a]),
    save: () => calls.push(["save"]),
    restore: () => calls.push(["restore"]),
    beginPath: () => calls.push(["beginPath"]),
    rect: (...a: unknown[]) => calls.push(["rect", ...a]),
    clip: () => calls.push(["clip"]),
    measureText: () => ({ width: 0 }),
    fillText: (...a: unknown[]) => calls.push(["fillText", ...a]),
    set fillStyle(v: unknown) { /* noop */ },
    set strokeStyle(v: unknown) { /* noop */ },
    set lineWidth(v: unknown) { /* noop */ },
    set font(v: unknown) { /* noop */ },
    set textBaseline(v: unknown) { /* noop */ },
  }
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.toDataURL = vi.fn(() => "data:image/png;base64,AAAA")
  return calls
}

describe("renderFetchFreeFallback — clips a scrollable container's off-screen children (KD-3195)", () => {
  beforeEach(() => { document.body.innerHTML = "" })

  it("wraps a scrollable (overflow-y:auto) ancestor's children paint in save/clip/restore", () => {
    const calls = installFakeContext()
    const root = document.createElement("div")
    stubRect(root, { left: 0, top: 0, width: 400, height: 1000 })

    const scroller = document.createElement("div")
    scroller.style.overflowY = "auto"
    stubRect(scroller, { left: 0, top: 0, width: 400, height: 50 }) // small visible box
    const offscreenRow = document.createElement("div")
    offscreenRow.style.backgroundColor = "red"
    // A row the scroller has scrolled past — a REAL, but off-screen-for-the-scroller, position.
    stubRect(offscreenRow, { left: 0, top: 200, width: 400, height: 20 })
    scroller.appendChild(offscreenRow)
    root.appendChild(scroller)
    document.body.appendChild(root)

    renderFetchFreeFallback(root)

    const saveIdx = calls.findIndex((c) => c[0] === "save")
    const clipIdx = calls.findIndex((c) => c[0] === "clip")
    const restoreIdx = calls.findIndex((c) => c[0] === "restore")
    const rowPaintIdx = calls.findIndex((c, i) => c[0] === "fillRect" && i > clipIdx)
    expect(saveIdx).toBeGreaterThanOrEqual(0)
    expect(clipIdx).toBeGreaterThan(saveIdx)
    // The clip rect is the scroller's OWN visible box (400x50), not the page/root.
    expect(calls[clipIdx - 1]).toEqual(["rect", 0, 0, 400, 50])
    // The off-screen row is still painted (so a human can scroll a static export / it isn't just deleted),
    // but AFTER the clip is established and BEFORE it's lifted — so the canvas itself clips it away.
    expect(rowPaintIdx).toBeGreaterThan(clipIdx)
    expect(restoreIdx).toBeGreaterThan(rowPaintIdx)
  })

  it("does NOT add a clip for an ordinary (overflow:visible) container", () => {
    const calls = installFakeContext()
    const root = document.createElement("div")
    stubRect(root, { left: 0, top: 0, width: 400, height: 1000 })
    const card = document.createElement("div") // default overflow: visible
    stubRect(card, { left: 0, top: 0, width: 400, height: 180 })
    root.appendChild(card)
    document.body.appendChild(root)

    renderFetchFreeFallback(root)

    expect(calls.some((c) => c[0] === "save")).toBe(false)
    expect(calls.some((c) => c[0] === "clip")).toBe(false)
  })
})

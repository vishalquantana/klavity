// A Sims review must never run on a degraded capture.
//
// Field evidence (PX4 Authority Console, DevTools console, 20 consecutive occurrences):
//   [Klavity] capture: renderer unavailable (capture timed out after 8000ms); using fetch-free fallback
// capture.ts races the DOM render against CAPTURE_TIMEOUT_MS (8s, sized for an interactive Snap). On a heavy
// page the full-page render exceeds it, throws, and the catch falls back to renderFetchFreeFallback() — a
// canvas painter that draws boxes and partial text. safeToPngFullPage() returns only `.dataUrl`, dropping the
// `quality: "wireframe"` flag, so the Sims reviewed those wireframes as if they were the page and reported
// cards empty that are full on screen.
//
// Fix: a longer budget for the background Sims render, and the widget hands the watcher NULL when the render
// degraded, so the review is skipped rather than paid for.
import { describe, it, expect, vi, afterEach } from "vitest"
import { startSimsWatch } from "./sims-watch"
import { SIMS_CAPTURE_TIMEOUT_MS } from "./capture"

function harness() {
  vi.stubGlobal("document", {
    title: "Authority Console",
    documentElement: { scrollHeight: 4214 }, body: { scrollHeight: 4214 },
    getElementById: () => null, querySelectorAll: () => [],
  })
  vi.stubGlobal("window", {
    scrollY: 0, scrollX: 0, innerWidth: 1920, innerHeight: 942,
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
    KlavitySims: { renderFeedback: vi.fn(), setRunStatus: vi.fn() },
  })
  vi.stubGlobal("location", { href: "http://px4mvp.local/index.php/Authority/authority_console/963/24", pathname: "/index.php/Authority/authority_console/963/24", search: "", hash: "" })
  vi.stubGlobal("history", { pushState: vi.fn(), replaceState: vi.fn() })
}

describe("Sims reviews and degraded captures", () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it("a null (degraded) capture spends no AI review", async () => {
    vi.useFakeTimers(); harness()
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const ctrl = startSimsWatch({
      backendUrl: "https://k.test", projectId: "p1", minIntervalMs: 0,
      captureViewport: async () => null,          // widget refused: the render was a wireframe
    })
    history.pushState({}, "", "/x")
    await vi.advanceTimersByTimeAsync(100)
    expect(fetchMock).not.toHaveBeenCalled()
    expect((window as any).KlavitySims.renderFeedback).not.toHaveBeenCalled()
    ctrl.stop()
  })

  it("the page is retried on the next signal — a skipped capture is not remembered as reviewed", async () => {
    vi.useFakeTimers(); harness()
    let degraded = true
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, reviews: [] }) } as unknown as Response))
    vi.stubGlobal("fetch", fetchMock)
    const ctrl = startSimsWatch({
      backendUrl: "https://k.test", projectId: "p1", minIntervalMs: 0,
      captureViewport: async () => (degraded ? null : "data:image/png;base64,ZmFrZQ=="),
    })
    history.pushState({}, "", "/x")
    await vi.advanceTimersByTimeAsync(100)
    expect(fetchMock).not.toHaveBeenCalled()

    degraded = false                                // the retry renders properly
    history.pushState({}, "", "/x")
    await vi.advanceTimersByTimeAsync(100)
    expect(fetchMock).toHaveBeenCalledTimes(1)      // same page, same hash — only possible if it was un-marked
    ctrl.stop()
  })

  it("a good capture still reviews normally", async () => {
    vi.useFakeTimers(); harness()
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ ok: true, reviews: [] }) } as unknown as Response))
    vi.stubGlobal("fetch", fetchMock)
    const ctrl = startSimsWatch({
      backendUrl: "https://k.test", projectId: "p1", minIntervalMs: 0,
      captureViewport: async () => "data:image/png;base64,ZmFrZQ==",
    })
    history.pushState({}, "", "/x")
    await vi.advanceTimersByTimeAsync(100)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    ctrl.stop()
  })
})

describe("capture budgets", () => {
  it("the Sims budget exceeds the 8s interactive default that was timing out on PX4", () => {
    expect(SIMS_CAPTURE_TIMEOUT_MS).toBeGreaterThan(8_000)
  })

  it("the watcher's own race sits ABOVE the renderer budget, so it cannot pre-empt the renderer", async () => {
    const src = await import("node:fs").then((fs) =>
      fs.readFileSync(new URL("", "file:///" + process.cwd().replace(/\\/g, "/") + "/src/sims-watch.ts"), "utf8"))
    const m = src.match(/const CAPTURE_TIMEOUT_MS = ([\d_]+)/)
    expect(m, "sims-watch CAPTURE_TIMEOUT_MS not found").toBeTruthy()
    const watcherRace = Number(m![1].replace(/_/g, ""))
    expect(watcherRace).toBeGreaterThan(SIMS_CAPTURE_TIMEOUT_MS)
  })
})

// @vitest-environment jsdom
// Sims review capture: dimensions and wiring.
//
// A PX4 report showed the reviewed image with cards overlapping and the sticky nav missing. The first theory was
// that the full-page render box re-resolved `vh` units. That theory was MEASURED AND DISPROVED: modern-screenshot
// bakes getComputedStyle onto every cloned node, so clone geometry is identical whatever box it is given —
// verified at 1280x800 vs 1280x1959 with the same heights, tops, and scroller clipping, and again with blocked
// cross-origin images removed vs kept (no shift either way). Render size is NOT the cause.
//
// These tests keep the two sizing helpers honest and pin the Sims wiring to full page, so the distinction stays
// visible if someone revisits it.

import { describe, it, expect, beforeEach } from "vitest"
import { fullPageCaptureSize, viewportCaptureSize } from "./capture"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

/** The widget source on disk — these are wiring assertions, so they read the file rather than execute it. */
const readWidgetSource = () => readFileSync(resolve(process.cwd(), "src/widget.ts"), "utf8")

/** A page much taller than the window — the shape that triggered the bug. */
function tallPage(viewportH = 900, scrollH = 4214, viewportW = 1920) {
  Object.defineProperty(window, "innerWidth", { value: viewportW, configurable: true })
  Object.defineProperty(window, "innerHeight", { value: viewportH, configurable: true })
  Object.defineProperty(document.documentElement, "clientWidth", { value: viewportW, configurable: true })
  Object.defineProperty(document.documentElement, "clientHeight", { value: viewportH, configurable: true })
  Object.defineProperty(document.documentElement, "scrollWidth", { value: viewportW, configurable: true })
  Object.defineProperty(document.documentElement, "scrollHeight", { value: scrollH, configurable: true })
  Object.defineProperty(document.body, "scrollWidth", { value: viewportW, configurable: true })
  Object.defineProperty(document.body, "scrollHeight", { value: scrollH, configurable: true })
}

describe("Sims review capture dimensions", () => {
  beforeEach(() => tallPage())

  it("the viewport renderer asks for the window box, so `vh` units resolve as they do on screen", () => {
    expect(viewportCaptureSize()).toEqual({ width: 1920, height: 900 })
  })

  it("the full-page renderer asks for the whole scrollHeight — the box that broke the layout", () => {
    expect(fullPageCaptureSize()).toEqual({ width: 1920, height: 4214 })
  })

  it("the two differ on a tall page, which is why the choice matters", () => {
    const vp = viewportCaptureSize()
    const fp = fullPageCaptureSize()
    expect(fp.height).toBeGreaterThan(vp.height)
    // 100vh inside a full-page foreignObject would be ~4.7x its real value here.
    expect(fp.height / vp.height).toBeGreaterThan(4)
  })

  it("on a short page the two agree, so nothing changes for pages that fit the fold", () => {
    tallPage(900, 700)
    expect(viewportCaptureSize().height).toBe(900)
    expect(fullPageCaptureSize().height).toBe(900)   // clamped up to the viewport
  })
})

describe("Sims capture wiring in widget.ts", () => {
  it("both Sims review paths capture the FULL page, through the quality-checked helper", () => {
    const src = readWidgetSource()
    // Both go via simsPageCapture(), which uses the full-page renderer and refuses a degraded result.
    const helper = src.slice(src.indexOf("async function simsPageCapture"), src.indexOf("async function simsPageCapture") + 1600)
    expect(helper).toContain("safeToPngFullPageWithQuality")
    expect(helper).toContain("SIMS_CAPTURE_TIMEOUT_MS")
    expect(helper).toContain('quality === "wireframe"')

    expect(src).toContain("captureViewport: simsPageCapture")
    const boot = src.slice(src.indexOf("async function bootReview"), src.indexOf("async function bootReview") + 3000)
    expect(boot).toContain("simsPageCapture()")
  })
})

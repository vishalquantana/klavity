// @vitest-environment jsdom
// KD-3247: PM-SIM-70 "Blank page on Resources route" — the Sim live-review capture (safeToPngFullPage) came back
// as a fully-transparent 1920×3066 PNG on PX4, and that empty image was still sent to /api/sim/review: the Sims
// reported a blank page and the Sim Report showed a blank screenshot. safeToPngFullPage must NEVER return a blank
// shot: full page → viewport → fetch-free painter → BlankCaptureError (caller skips the review and retries).
import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("modern-screenshot", () => ({ domToPng: vi.fn() }))
import { domToPng } from "modern-screenshot"
import { safeToPngFullPage, BlankCaptureError, viewportCaptureSize, MAX_FULLPAGE_CAPTURE_HEIGHT } from "./capture"

const mock = domToPng as unknown as ReturnType<typeof vi.fn>
const BLANK_PNG = "data:image/png;base64,AAAA"                        // tiny payload → reads as blank
const GOOD_PNG = "data:image/png;base64," + "A".repeat(4000)          // content-ful
const setScrollHeight = (el: HTMLElement, h: number) => Object.defineProperty(el, "scrollHeight", { configurable: true, value: h })

beforeEach(() => {
  mock.mockReset()
  setScrollHeight(document.documentElement, 3066)
  setScrollHeight(document.body, 3066)
})

describe("safeToPngFullPage never returns a blank shot (KD-3247)", () => {
  it("returns the full-page render when it has content (single render, full height)", async () => {
    mock.mockResolvedValue(GOOD_PNG)
    expect(await safeToPngFullPage({ skipFonts: true })).toBe(GOOD_PNG)
    expect(mock).toHaveBeenCalledTimes(1)
    expect((mock.mock.calls[0][1] as { height: number }).height).toBe(3066)
  })

  it("falls back to the VIEWPORT render when the full page renders blank (even after its retry)", async () => {
    const VIEW_PNG = "data:image/png;base64," + "B".repeat(4000)
    mock.mockResolvedValueOnce(BLANK_PNG).mockResolvedValueOnce(BLANK_PNG).mockResolvedValueOnce(VIEW_PNG)
    expect(await safeToPngFullPage({ skipFonts: true })).toBe(VIEW_PNG)
    expect(mock).toHaveBeenCalledTimes(3)
    const viewCall = mock.mock.calls[2][1] as { width: number; height: number }
    expect(viewCall.height).toBe(viewportCaptureSize().height)
    expect(viewCall.height).toBeLessThan(3066)
  })

  it("throws BlankCaptureError when every strategy is blank — no empty image is handed to the Sim review", async () => {
    mock.mockResolvedValue(BLANK_PNG)
    const err = await safeToPngFullPage({ skipFonts: true }).catch((e) => e)
    expect(err).toBeInstanceOf(BlankCaptureError)
    expect(err.name).toBe("BlankCaptureError") // widget.ts matches on the name (test mocks of ./capture omit the class)
  })

  it("still clamps the full-page request to the max height", async () => {
    setScrollHeight(document.documentElement, 100_000)
    mock.mockResolvedValue(GOOD_PNG)
    await safeToPngFullPage({ skipFonts: true })
    expect((mock.mock.calls[0][1] as { height: number }).height).toBe(MAX_FULLPAGE_CAPTURE_HEIGHT)
  })
})

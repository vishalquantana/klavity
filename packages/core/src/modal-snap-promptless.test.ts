// @vitest-environment jsdom
// KD-988 (ext↔widget parity): the Chrome extension now wires the primary Snap button too. Its Snap is a
// captureVisibleTab full-page grab — real pixels with NO screen-share prompt — so the host passes
// snapWithoutSharePrompt:true and the composer must not promise a "share this tab" dialog that never comes:
//   1. the Snap tooltip drops the screen-share / "share this tab" copy,
//   2. hovering Snap shows the plain "what Snap does" tip.
// KD-3151: without the flag (the widget) Snap draws the visible page, so it never prompts either.

import { describe, it, expect, beforeEach, vi } from "vitest"
import { buildModal } from "./modal"

function modalShadow(): ShadowRoot {
  for (const el of Array.from(document.body.children) as HTMLElement[]) {
    if (el.shadowRoot) return el.shadowRoot
  }
  throw new Error("no modal shadow root found")
}

const callbacks = (extra: Record<string, unknown> = {}) => ({
  onCaptureFull: vi.fn().mockResolvedValue({ dataUrl: "data:image/png;base64,FULL", quality: "real-pixel" as const }),
  onCaptureSharp: vi.fn().mockResolvedValue({ dataUrl: "data:image/png;base64,SHARP", quality: "real-pixel" as const }),
  onClose: vi.fn(),
  onSubmit: vi.fn().mockResolvedValue({ issueKey: "KLA-1", issueUrl: "" }),
  ...extra,
})

const wait = () => new Promise((r) => setTimeout(r, 20))

beforeEach(() => { document.body.innerHTML = "" })

describe("KD-988 prompt-less Snap (extension)", () => {
  it("snapWithoutSharePrompt: the Snap tooltip has no screen-share / share-this-tab copy", () => {
    buildModal("bug", callbacks({ snapWithoutSharePrompt: true }) as any, { theme: "light" } as any)
    const tip = modalShadow().getElementById("klavity-sharp-tip")!
    expect(tip.textContent).toContain("pixel-perfect")
    expect(tip.textContent).not.toMatch(/screen-share|share this tab/i)
  })

  it("snapWithoutSharePrompt: hovering Snap shows the plain tip", () => {
    buildModal("bug", callbacks({ snapWithoutSharePrompt: true }) as any, { theme: "light" } as any)
    const shadow = modalShadow()
    shadow.getElementById("klavity-sharp")!.dispatchEvent(new Event("mouseenter"))
    expect(shadow.querySelector(".kl-float-tip")!.classList.contains("kl-show")).toBe(true)
  })

  it("KD-3151 widget: Snap draws the visible page and never opens the share dialog, even when some of it is missing", async () => {
    const onRetakeSharp = vi.fn(async () => ({ dataUrl: "data:image/png;base64,REAL", quality: "real-pixel" as const }))
    const onCaptureViewport = vi.fn(async () => ({ dataUrl: "data:image/png;base64,VIEW", quality: "rendered" as const, suggestSharp: true }))
    const cbs = callbacks({ onCaptureViewport, onRetakeSharp })
    buildModal("bug", cbs as any, { theme: "light" } as any)
    const shadow = modalShadow()
    expect(shadow.getElementById("klavity-sharp-tip")!.textContent).not.toMatch(/share/i)
    shadow.getElementById("klavity-sharp")!.click()
    await wait()
    expect(onCaptureViewport).toHaveBeenCalledTimes(1)
    expect(cbs.onCaptureSharp).not.toHaveBeenCalled()
    expect(onRetakeSharp).not.toHaveBeenCalled()
    // Only the button that says so shares the tab, and it redoes this same shot.
    const share = shadow.querySelector(".kl-sh-use") as HTMLButtonElement
    expect(share.textContent).toBe("Share tab")
    share.click()
    await wait()
    expect(onRetakeSharp).toHaveBeenCalledWith({ kind: "viewport" })
    expect(shadow.querySelectorAll(".klavity-strip .klavity-thumb-media")).toHaveLength(1)
  })

  it("KD-3151 widget: a page that can't be drawn adds no white shot and offers Share tab, again after a decline", async () => {
    const onCaptureSharpViewport = vi.fn().mockRejectedValue(Object.assign(new Error("no"), { name: "NotAllowedError" }))
    const onCaptureViewport = async () => ({ dataUrl: "data:image/png;base64,WHITE", quality: "rendered" as const, blank: true })
    buildModal("bug", callbacks({ onCaptureViewport, onCaptureSharpViewport }) as any, { theme: "light" } as any)
    const shadow = modalShadow()
    shadow.getElementById("klavity-sharp")!.click()
    await wait()
    expect(shadow.querySelectorAll(".klavity-strip .klavity-thumb-media")).toHaveLength(0)
    const hint = shadow.getElementById("klavity-sharphint")!
    expect(hint.hidden).toBe(false)
    expect(onCaptureSharpViewport).not.toHaveBeenCalled()
    ;(hint.querySelector(".kl-sh-use") as HTMLButtonElement).click()
    await wait()
    expect(onCaptureSharpViewport).toHaveBeenCalledTimes(1)
    expect(hint.hidden).toBe(false)
  })
})

// @vitest-environment jsdom
// A cloned text box must not be pinned to a width measured in a font the clone cannot use.
//
// Measured on PX4 (console output from the live page):
//   display: "inline-block", width 66.13px for <a class="auth-link">C-TEST_9</a>, font "Ubuntu, sans-serif",
//   and EVERY stylesheet cross-origin — "BLOCKED: fonts.googleapis.com/css?family=Ubuntu".
// modern-screenshot inlines getComputedStyle, so the clone carries width:66.125px — the width that string
// occupies IN UBUNTU. collectFontFaceRules() cannot read a cross-origin sheet, so Ubuntu never embeds, the
// clone paints in a wider fallback, and the text no longer fits its own box: the capture showed "C-" / "TEST_9".
// Confirmed in a Playwright harness: the clone really does carry inlinedWidth "66.125px" / "100.344px".
import { describe, it, expect } from "vitest"
import { relaxPinnedTextWidth } from "./capture"

const NONE = new Set<string>()
function el(html: string): HTMLElement {
  const d = document.createElement("div"); d.innerHTML = html
  return d.firstElementChild as HTMLElement
}
/** The PX4 anchor exactly as modern-screenshot clones it. */
const px4Anchor = () => el('<a style="display:inline-block;width:66.125px;font-family:Ubuntu, sans-serif">C-TEST_9</a>')

describe("relaxPinnedTextWidth", () => {
  it("the reported case: an un-embeddable face releases the pin and the token cannot break", () => {
    const a = px4Anchor()
    relaxPinnedTextWidth(a, NONE)
    expect(a.style.width).toBe("auto")        // the box may grow to whatever the fallback needs
    expect(a.style.minWidth).toBe("66.125px") // but never shrinks below the measured footprint
    expect(a.style.whiteSpace).toBe("nowrap") // "C-TEST_9" can no longer break at its hyphen
  })

  it("an EMBEDDED face keeps its measured width — that measurement is correct", () => {
    const a = px4Anchor()
    relaxPinnedTextWidth(a, new Set(["ubuntu"]))
    expect(a.style.width).toBe("66.125px")
    expect(a.style.whiteSpace).toBe("")
  })

  it("multi-word text may still wrap: only a single token gets nowrap", () => {
    const a = el('<a style="display:inline-block;width:120px;font-family:Ubuntu">new name testing</a>')
    relaxPinnedTextWidth(a, NONE)
    expect(a.style.width).toBe("auto")
    expect(a.style.whiteSpace).toBe("")       // prose wrapping is normal and must be preserved
  })

  it("containers are untouched — their width is real layout, not text measurement", () => {
    const card = el('<div style="display:inline-block;width:465px"><span>C-TEST_9</span></div>')
    relaxPinnedTextWidth(card, NONE)
    expect(card.style.width).toBe("465px")
  })

  it("block-level widths are untouched", () => {
    const d = el('<div style="display:block;width:300px;font-family:Ubuntu">C-TEST_9</div>')
    relaxPinnedTextWidth(d, NONE)
    expect(d.style.width).toBe("300px")
  })

  it("no pinned width, no text, or a non-px width: nothing to do", () => {
    for (const html of [
      '<a style="display:inline-block;font-family:Ubuntu">C-TEST_9</a>',
      '<a style="display:inline-block;width:50%;font-family:Ubuntu">C-TEST_9</a>',
      '<a style="display:inline-block;width:66px;font-family:Ubuntu">   </a>',
    ]) {
      const a = el(html); const before = a.style.width
      relaxPinnedTextWidth(a, NONE)
      expect(a.style.width).toBe(before)
      expect(a.style.minWidth).toBe("")
    }
  })

  it("never throws on a malformed node", () => {
    expect(() => relaxPinnedTextWidth(document.createTextNode("x"), NONE)).not.toThrow()
    expect(() => relaxPinnedTextWidth(null as unknown as Node, NONE)).not.toThrow()
  })
})

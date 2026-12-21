// @vitest-environment jsdom
// A capture must show what the user is LOOKING at inside a scrolled card, not that card's top.
//
// scrollTop/scrollLeft are live DOM properties, not CSS, so nothing about them survives serialisation into
// the SVG the renderer builds — every scrolled container captured from its top-left. Measured against a real
// browser screenshot of the same page: Chrome showed "Document row 4" at the top of a card scrolled by 60px,
// the DOM clone showed row 1. On a card that recycles its rows while scrolling, the top is empty by then and
// the card captures blank, which is what was reported: "I scrolled these two cards but the data wasn't captured".
//
// Verified end-to-end in a Playwright harness (scrollTop 60 + scrollLeft 520):
//   LIVE "Document row 4" / "...263"  ·  clone BEFORE "row 1" / "...261"  ·  clone AFTER "row 4" / "...263"
import { describe, it, expect } from "vitest"
import { stampScrollOffsets, applyScrollOffset } from "./capture"

const ATTR = "data-klav-scroll"

/** A scroller with `n` children; jsdom has no layout, so scroll offsets are set directly. */
function scroller(top: number, left: number, n = 3): HTMLElement {
  const el = document.createElement("div")
  for (let i = 0; i < n; i++) { const c = document.createElement("div"); c.textContent = `row ${i}`; el.appendChild(c) }
  Object.defineProperty(el, "scrollTop", { value: top, configurable: true })
  Object.defineProperty(el, "scrollLeft", { value: left, configurable: true })
  return el
}

describe("scroll-offset preservation", () => {
  it("NEVER stamps the page itself — window scroll must not shift a full-page capture", () => {
    // Regression: stamping <html> translated the whole document up by scrollY, so a capture taken while
    // scrolled down came back with the page shifted and the bottom of the canvas blank.
    Object.defineProperty(document.documentElement, "scrollTop", { value: 2000, configurable: true })
    Object.defineProperty(document.body, "scrollTop", { value: 2000, configurable: true })
    const inner = scroller(60, 0)
    document.body.appendChild(inner)
    const undo = stampScrollOffsets(document.documentElement)
    expect(document.documentElement.hasAttribute(ATTR)).toBe(false)
    expect(document.body.hasAttribute(ATTR)).toBe(false)
    expect(inner.getAttribute(ATTR)).toBe("60,0")   // inner scrollers are still corrected
    undo(); inner.remove()
  })

  it("stamps only the containers that are actually scrolled", () => {
    const root = document.createElement("div")
    const a = scroller(60, 0), b = scroller(0, 0), c = scroller(0, 520)
    root.append(a, b, c)
    const undo = stampScrollOffsets(root)
    expect(a.getAttribute(ATTR)).toBe("60,0")
    expect(c.getAttribute(ATTR)).toBe("0,520")
    expect(b.hasAttribute(ATTR)).toBe(false)      // unscrolled containers are left alone
    undo()
    expect(root.querySelectorAll(`[${ATTR}]`).length).toBe(0)   // the live page is restored
  })

  it("the reported case: the clone's children shift by the scrolled amount", () => {
    const el = scroller(60, 520)
    el.setAttribute(ATTR, "60,520")
    applyScrollOffset(el)
    for (const child of Array.from(el.children) as HTMLElement[]) {
      expect(child.style.transform).toBe("translate(-520px, -60px)")
    }
    expect(el.hasAttribute(ATTR)).toBe(false)     // the marker never reaches the image
  })

  it("an existing transform on a child is preserved, not replaced", () => {
    const el = scroller(40, 0)
    ;(el.children[0] as HTMLElement).style.transform = "rotate(2deg)"
    el.setAttribute(ATTR, "40,0")
    applyScrollOffset(el)
    expect((el.children[0] as HTMLElement).style.transform).toBe("translate(0px, -40px) rotate(2deg)")
  })

  it("a clone with no marker, or a zero offset, is untouched", () => {
    const plain = scroller(0, 0)
    applyScrollOffset(plain)
    expect((plain.children[0] as HTMLElement).style.transform).toBe("")
    const zero = scroller(0, 0); zero.setAttribute(ATTR, "0,0")
    applyScrollOffset(zero)
    expect((zero.children[0] as HTMLElement).style.transform).toBe("")
    expect(zero.hasAttribute(ATTR)).toBe(false)
  })

  it("never throws on a text node, null, or a detached element", () => {
    expect(() => applyScrollOffset(document.createTextNode("x"))).not.toThrow()
    expect(() => applyScrollOffset(null as unknown as Node)).not.toThrow()
    expect(() => stampScrollOffsets(document.createElement("div"))()).not.toThrow()
  })

  it("the renderer cleans up even when the render throws (stamping is paired with a finally)", async () => {
    const src = await import("node:fs").then((fs) =>
      fs.readFileSync(require("node:path").resolve(process.cwd(), "src/capture.ts"), "utf8"))
    expect(src).toContain("const unstampScroll = stampScrollOffsets(node)")
    expect(src).toMatch(/\}\s*finally\s*\{[\s\S]{0,200}unstampScroll\(\)/)
  })
})

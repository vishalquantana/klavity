// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest"
import { installRegionDrag, isEditableTarget, isLinkTarget, isInTransientPopup } from "./region-drag"

const down = (x: number, y: number) => document.dispatchEvent(new MouseEvent("mousedown", { button: 2, clientX: x, clientY: y, bubbles: true }))
const move = (x: number, y: number) => document.dispatchEvent(new MouseEvent("mousemove", { clientX: x, clientY: y, bubbles: true }))
const up = (x: number, y: number) => document.dispatchEvent(new MouseEvent("mouseup", { button: 2, clientX: x, clientY: y, bubbles: true }))

describe("installRegionDrag", () => {
  it("right-click-drag fires onRegion with the selected viewport rect + suppresses the next menu", () => {
    const onRegion = vi.fn()
    const h = installRegionDrag({ onRegion })
    down(100, 120); move(140, 170); up(300, 420)
    expect(onRegion).toHaveBeenCalledTimes(1)
    expect(onRegion.mock.calls[0][0]).toEqual({ x: 100, y: 120, w: 200, h: 300 }) // normalized from start→end
    expect(h.suppressNextMenu()).toBe(true)
    h.destroy()
  })

  it("fires onDragStart ONCE when the drag begins (so the host can dismiss its menu), not on a plain click", () => {
    const onDragStart = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onDragStart })
    // plain right-click (no movement past threshold) → no drag start
    down(50, 50); up(52, 51)
    expect(onDragStart).not.toHaveBeenCalled()
    // a real drag → onDragStart fires exactly once, on the first qualifying move
    down(100, 100); move(108, 108); move(160, 160); up(160, 160)
    expect(onDragStart).toHaveBeenCalledTimes(1)
    h.destroy()
  })

  it("normalizes a drag made up-and-to-the-left", () => {
    const onRegion = vi.fn()
    const h = installRegionDrag({ onRegion })
    down(300, 400); move(280, 380); up(100, 150) // dragged toward the origin
    expect(onRegion.mock.calls[0][0]).toEqual({ x: 100, y: 150, w: 200, h: 250 })
    h.destroy()
  })

  it("a plain right-click (no drag) does NOT capture; the contextmenu event that follows the release is still suppressed (KD-213), then clears", () => {
    vi.useFakeTimers()
    const onRegion = vi.fn()
    const h = installRegionDrag({ onRegion })
    down(50, 50); up(52, 51) // moved < threshold (6)
    expect(onRegion).not.toHaveBeenCalled()
    // Windows/Linux fire contextmenu AFTER mouseup, on the menu the host just opened under the pointer — must not reach the native menu.
    expect(h.suppressNextMenu()).toBe(true)
    vi.advanceTimersByTime(401)
    // Later contextmenu events (e.g. the keyboard menu key) are not suppressed.
    expect(h.suppressNextMenu()).toBe(false)
    h.destroy(); vi.useRealTimers()
  })

  it("suppressNextMenu() returns true WHILE right button is held (pressing) and for the contextmenu event right after release", () => {
    const h = installRegionDrag({ onRegion: vi.fn() })
    down(50, 50)
    // contextmenu fires synchronously with mousedown on macOS — must be suppressed while pressing
    expect(h.suppressNextMenu()).toBe(true)
    up(52, 51) // release without drag
    expect(h.suppressNextMenu()).toBe(true)   // KD-213: still true for the contextmenu event that follows the release (Windows/Linux)
    h.destroy()
  })

  it("onRightDown fires on every right mousedown (both plain clicks and drags), NOT on left clicks", () => {
    const onRightDown = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onRightDown })
    // plain right-click
    down(50, 50); up(52, 51)
    expect(onRightDown).toHaveBeenCalledTimes(1)
    // right-click-drag
    down(100, 100); move(110, 110); up(200, 200)
    expect(onRightDown).toHaveBeenCalledTimes(2)
    // left click — should NOT fire
    document.dispatchEvent(new MouseEvent("mousedown", { button: 0, clientX: 0, clientY: 0, bubbles: true }))
    expect(onRightDown).toHaveBeenCalledTimes(2)
    h.destroy()
  })

  it("onRightDown does NOT fire when shouldIgnore() is true or isOwnTarget() is true", () => {
    const onRightDown = vi.fn()
    const hA = installRegionDrag({ onRegion: vi.fn(), onRightDown, shouldIgnore: () => true })
    down(10, 10); up(10, 10)
    expect(onRightDown).not.toHaveBeenCalled()
    hA.destroy()

    const onRightDown2 = vi.fn()
    const hB = installRegionDrag({ onRegion: vi.fn(), onRightDown: onRightDown2, isOwnTarget: () => true })
    down(10, 10); up(10, 10)
    expect(onRightDown2).not.toHaveBeenCalled()
    hB.destroy()
  })

  it("onPlainRightClick fires on mouseup when no drag, with the release coordinates", () => {
    const onPlainRightClick = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onPlainRightClick })
    down(50, 50); up(53, 52) // < threshold (6) → plain click
    expect(onPlainRightClick).toHaveBeenCalledTimes(1)
    expect(onPlainRightClick).toHaveBeenCalledWith(53, 52)
    h.destroy()
  })

  it("onPlainRightClick does NOT fire when a drag occurred", () => {
    const onPlainRightClick = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onPlainRightClick })
    down(100, 100); move(110, 110); up(200, 200)
    expect(onPlainRightClick).not.toHaveBeenCalled()
    h.destroy()
  })

  it("ignores presses on own UI (isOwnTarget) and when shouldIgnore() is true", () => {
    const a = vi.fn(); const hA = installRegionDrag({ onRegion: a, isOwnTarget: () => true })
    down(10, 10); move(90, 90); up(90, 90)
    expect(a).not.toHaveBeenCalled(); hA.destroy()

    const b = vi.fn(); const hB = installRegionDrag({ onRegion: b, shouldIgnore: () => true })
    down(10, 10); move(90, 90); up(90, 90)
    expect(b).not.toHaveBeenCalled(); hB.destroy()
  })

  it("a drag smaller than minSize does not capture", () => {
    const onRegion = vi.fn()
    const h = installRegionDrag({ onRegion, minSize: 20 })
    down(0, 0); move(10, 10); up(10, 10) // 10×10 < 20
    expect(onRegion).not.toHaveBeenCalled()
    h.destroy()
  })

  it("a left-click drag is ignored (only right button starts a region)", () => {
    const onRegion = vi.fn()
    const h = installRegionDrag({ onRegion })
    document.dispatchEvent(new MouseEvent("mousedown", { button: 0, clientX: 0, clientY: 0, bubbles: true }))
    move(100, 100); up(100, 100)
    expect(onRegion).not.toHaveBeenCalled()
    h.destroy()
  })
})

// QPLANE-21: right-clicking a misspelled word in an editable field must surface the NATIVE browser
// menu (spellcheck corrections, cut/copy/paste), not Klavity's report menu. The gesture must yield
// on editable targets so the native contextmenu is never suppressed.
describe("isEditableTarget", () => {
  it("is true for INPUT, TEXTAREA, SELECT and contenteditable; false for plain elements / null", () => {
    const input = document.createElement("input")
    const textarea = document.createElement("textarea")
    const select = document.createElement("select")
    const ce = document.createElement("div"); ce.setAttribute("contenteditable", "true")
    const plain = document.createElement("div")
    const off = document.createElement("div"); off.setAttribute("contenteditable", "false")
    expect(isEditableTarget(input)).toBe(true)
    expect(isEditableTarget(textarea)).toBe(true)
    expect(isEditableTarget(select)).toBe(true)
    expect(isEditableTarget(ce)).toBe(true)
    expect(isEditableTarget(plain)).toBe(false)
    expect(isEditableTarget(off)).toBe(false)
    expect(isEditableTarget(null)).toBe(false)
  })

  it("is true for a descendant of a contenteditable region (editability is inherited)", () => {
    const ce = document.createElement("div"); ce.setAttribute("contenteditable", "true")
    const child = document.createElement("b"); ce.appendChild(child)
    document.body.appendChild(ce)
    expect(isEditableTarget(child)).toBe(true)
    ce.remove()
  })
})

describe("installRegionDrag — editable targets pass through to the native menu (QPLANE-21)", () => {
  it("a right-click on an <input> does NOT engage the gesture, so the native menu is not suppressed", () => {
    const input = document.createElement("input"); document.body.appendChild(input)
    const onPlainRightClick = vi.fn(); const onRightDown = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onPlainRightClick, onRightDown })
    input.dispatchEvent(new MouseEvent("mousedown", { button: 2, clientX: 10, clientY: 10, bubbles: true }))
    // pressing never started → the synchronous contextmenu event will NOT be suppressed
    expect(h.suppressNextMenu()).toBe(false)
    expect(onRightDown).not.toHaveBeenCalled()
    document.dispatchEvent(new MouseEvent("mouseup", { button: 2, clientX: 11, clientY: 11, bubbles: true }))
    expect(onPlainRightClick).not.toHaveBeenCalled()
    h.destroy(); input.remove()
  })

  it("a right-click inside a contenteditable region also yields to the native menu", () => {
    const ce = document.createElement("div"); ce.setAttribute("contenteditable", "true")
    const child = document.createElement("span"); ce.appendChild(child); document.body.appendChild(ce)
    const onPlainRightClick = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onPlainRightClick })
    child.dispatchEvent(new MouseEvent("mousedown", { button: 2, clientX: 10, clientY: 10, bubbles: true }))
    expect(h.suppressNextMenu()).toBe(false)
    document.dispatchEvent(new MouseEvent("mouseup", { button: 2, clientX: 10, clientY: 10, bubbles: true }))
    expect(onPlainRightClick).not.toHaveBeenCalled()
    h.destroy(); ce.remove()
  })
})

// ROOT-CAUSE regression: customer pages (e.g. qa1.px4app.com via priority-nav.min.js) clobber the DOM
// with a broken, non-spec Element.prototype.remove that has NO null-guard and THROWS on a detached node.
// Our right-mousedown → dismiss → drag path must (a) never throw and (b) still arm menu suppression, so
// the native browser menu can't leak and our composer menu wins. See safe-remove.ts.
describe("installRegionDrag — resilient to a clobbered/throwing Element.prototype.remove", () => {
  const originalRemove = Element.prototype.remove
  // Always restore so we don't leak the poisoned prototype into other tests / files.
  afterEach(() => { Element.prototype.remove = originalRemove })

  const poison = () => {
    // Mirrors the broken polyfill: no parentNode guard → TypeError on a detached node.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Element.prototype.remove = function (this: any) { this.parentNode.removeChild(this) }
  }

  it("swallows a throwing onRightDown but STILL arms suppression (native menu can't leak)", () => {
    poison()
    // Prove the poison is live: a detached node's .remove() now throws.
    expect(() => document.createElement("div").remove()).toThrow()

    // onRightDown mimics the widget's dismissMenuNow, which under pollution throws while tearing down a
    // (possibly detached) menu node.
    const onRightDown = vi.fn(() => { document.createElement("div").remove() })
    const h = installRegionDrag({ onRegion: vi.fn(), onRightDown })

    expect(() => down(50, 50)).not.toThrow()          // the handler must not throw out
    expect(onRightDown).toHaveBeenCalledTimes(1)
    expect(h.suppressNextMenu()).toBe(true)           // press-state armed BEFORE the throw → menu stays suppressed
    up(51, 51)
    h.destroy()
  })

  it("a full drag-select tears down its selection rect without throwing under pollution", () => {
    poison()
    const onRegion = vi.fn()
    const h = installRegionDrag({ onRegion })
    expect(() => { down(100, 100); move(140, 140); up(220, 220) }).not.toThrow()
    expect(onRegion).toHaveBeenCalledTimes(1) // region still captured
    // The selection rect (appended to document.body) was removed via safeRemove — nothing left behind.
    expect(document.querySelectorAll("div[style*='2147483646']").length).toBe(0)
    h.destroy()
  })
})

// Right-clicking a link must fall through to the NATIVE browser menu (Open in new tab / Copy link),
// mirroring the editable-target carve-out (QPLANE-21).
describe("isLinkTarget", () => {
  it("is true for an <a href> and a descendant; false for a plain div, an <a> without href, and null", () => {
    const a = document.createElement("a"); a.setAttribute("href", "/x")
    const child = document.createElement("span"); a.appendChild(child); document.body.appendChild(a)
    const bare = document.createElement("a") // no href attribute
    const plain = document.createElement("div")
    expect(isLinkTarget(a)).toBe(true)
    expect(isLinkTarget(child)).toBe(true)
    expect(isLinkTarget(bare)).toBe(false)
    expect(isLinkTarget(plain)).toBe(false)
    expect(isLinkTarget(null)).toBe(false)
    a.remove()
  })
})

describe("installRegionDrag — links pass through to the native menu", () => {
  it("a right-click on an <a href> does NOT engage the gesture, so the native menu is not suppressed", () => {
    const a = document.createElement("a"); a.setAttribute("href", "/x"); document.body.appendChild(a)
    const onRightDown = vi.fn(); const onPlainRightClick = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onRightDown, onPlainRightClick })
    a.dispatchEvent(new MouseEvent("mousedown", { button: 2, clientX: 10, clientY: 10, bubbles: true }))
    expect(h.suppressNextMenu()).toBe(false)   // pressing never started → contextmenu not suppressed
    expect(onRightDown).not.toHaveBeenCalled()
    document.dispatchEvent(new MouseEvent("mouseup", { button: 2, clientX: 11, clientY: 11, bubbles: true }))
    expect(onPlainRightClick).not.toHaveBeenCalled()
    h.destroy(); a.remove()
  })

  it("a right-click on a plain element STILL engages our gesture", () => {
    const div = document.createElement("div"); document.body.appendChild(div)
    const onRightDown = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onRightDown })
    div.dispatchEvent(new MouseEvent("mousedown", { button: 2, clientX: 10, clientY: 10, bubbles: true }))
    expect(h.suppressNextMenu()).toBe(true)
    expect(onRightDown).toHaveBeenCalledTimes(1)
    up(11, 11); h.destroy(); div.remove()
  })
})

// KD-3220: dropdown options are very often <a href>. Right-clicking one in an OPEN dropdown / menu / tooltip is the
// reporter pointing at that menu, so it gets the Klavity menu — not the native "Open link in new tab" menu.
describe("links inside an open dropdown / menu / tooltip (KD-3220)", () => {
  const mk = (html: string) => { const host = document.createElement("div"); host.innerHTML = html; document.body.appendChild(host); return host }

  it("isInTransientPopup recognises ARIA menus/listboxes/tooltips and common dropdown/popper markers", () => {
    const host = mk(`
      <ul role="menu"><li><a id="m" href="/a"><span id="ms">Item</span></a></li></ul>
      <a id="mi" role="menuitem" href="/b">B</a>
      <div role="listbox"><a id="lb" href="/c">C</a></div>
      <div role="tooltip"><a id="tt" href="/d">D</a></div>
      <div class="dropdown-menu show"><a id="bs" class="dropdown-item" href="/e">E</a></div>
      <div data-popper-placement="bottom"><a id="pp" href="/f">F</a></div>
      <div data-radix-popper-content-wrapper><a id="rx" href="/g">G</a></div>
      <div data-tippy-root><a id="tp" href="/h">H</a></div>
      <nav class="has-tooltips dropdown-ish"><a id="nav" href="/i">I</a></nav>`)
    for (const id of ["m", "ms", "mi", "lb", "tt", "bs", "pp", "rx", "tp"]) expect(isInTransientPopup(document.getElementById(id))).toBe(true)
    expect(isInTransientPopup(document.getElementById("nav"))).toBe(false)   // class substrings never count
    expect(isInTransientPopup(null)).toBe(false)
    host.remove()
  })

  // "Can't screenshot popup windows": a modal dialog closes on outside click same as a dropdown does, so it
  // needs the same early-pre-shot treatment — covered via the shared TRANSIENT_POPUP_SELECTOR.
  it("isInTransientPopup also recognises modal dialogs: role=dialog/alertdialog, aria-modal, and <dialog open>", () => {
    const host = mk(`
      <div role="dialog" aria-label="Settle Remittances"><button id="rd">Save</button></div>
      <div role="alertdialog"><button id="rad">Confirm</button></div>
      <div aria-modal="true"><button id="am">OK</button></div>
      <dialog open><button id="do">Close</button></dialog>
      <dialog><button id="dc">Hidden</button></dialog>`)
    for (const id of ["rd", "rad", "am", "do"]) expect(isInTransientPopup(document.getElementById(id))).toBe(true)
    expect(isInTransientPopup(document.getElementById("dc"))).toBe(false)   // a <dialog> with no "open" isn't showing
    host.remove()
  })

  it("isLinkTarget is false for a link inside an open dropdown, still true for an ordinary page link", () => {
    const host = mk(`<div class="dropdown-menu"><a id="opt" href="/x"><span id="optc">Option</span></a></div><p><a id="plain" href="/y">Read more</a></p>`)
    expect(isLinkTarget(document.getElementById("opt"))).toBe(false)
    expect(isLinkTarget(document.getElementById("optc"))).toBe(false)
    expect(isLinkTarget(document.getElementById("plain"))).toBe(true)
    host.remove()
  })

  it("right-click on a dropdown link ENGAGES our gesture (Klavity menu); a plain page link still passes through", () => {
    const host = mk(`<ul role="menu"><li><a id="opt" href="/x">Option</a></li></ul><a id="plain" href="/y">Y</a>`)
    const onRightDown = vi.fn(); const onPlainRightClick = vi.fn()
    const h = installRegionDrag({ onRegion: vi.fn(), onRightDown, onPlainRightClick })
    document.getElementById("opt")!.dispatchEvent(new MouseEvent("mousedown", { button: 2, clientX: 10, clientY: 10, bubbles: true }))
    expect(h.suppressNextMenu()).toBe(true)
    up(11, 11)
    expect(onPlainRightClick).toHaveBeenCalledTimes(1)
    onRightDown.mockClear()
    document.getElementById("plain")!.dispatchEvent(new MouseEvent("mousedown", { button: 2, clientX: 10, clientY: 10, bubbles: true }))
    expect(onRightDown).not.toHaveBeenCalled()
    h.destroy(); host.remove()
  })
})

// KD-213 regression: Windows/Linux fire contextmenu AFTER mouseup, on whatever is under the pointer. The host opens its menu on
// release with its corner under the pointer, so the contextmenu event targets the host's OWN menu — and a host that lets right-clicks
// on its own UI through to the native menu then shows Chrome's menu on top of its own (both menus appear).
describe("installRegionDrag — contextmenu that follows a plain right-click release (KD-213)", () => {
  it("is suppressed even when the pointer is now over the host's freshly opened menu", () => {
    vi.useFakeTimers()
    const menu = document.createElement("div"); menu.setAttribute("data-own-ui", "1"); document.body.appendChild(menu)
    const isOwn = (e: Event) => !!(e.target as Element).closest?.("[data-own-ui]")
    const h = installRegionDrag({ onRegion: vi.fn(), onPlainRightClick: () => { /* host opens its menu under the pointer */ } })
    // the host's contextmenu listener, in the same order as widget.ts: suppress check first, then the own-UI pass-through
    const results: boolean[] = []
    const onCtx = (e: MouseEvent) => {
      if (h.suppressNextMenu()) { e.preventDefault(); return }
      if (isOwn(e)) return                                  // would leave the native menu open
      e.preventDefault()
    }
    document.addEventListener("contextmenu", onCtx, true)
    down(200, 200); up(200, 200)
    const ev = new MouseEvent("contextmenu", { button: 2, clientX: 200, clientY: 200, bubbles: true, cancelable: true })
    menu.dispatchEvent(ev)                                  // Windows/Linux: arrives after mouseup, targeting the new menu
    results.push(ev.defaultPrevented)
    expect(results).toEqual([true])                         // native menu stays suppressed → only the host's menu shows
    vi.advanceTimersByTime(401)
    // a later right-click on the host's own UI is the host's call again (native menu allowed there)
    const later = new MouseEvent("contextmenu", { button: 2, bubbles: true, cancelable: true })
    menu.dispatchEvent(later)
    expect(later.defaultPrevented).toBe(false)
    document.removeEventListener("contextmenu", onCtx, true)
    h.destroy(); menu.remove(); vi.useRealTimers()
  })
})

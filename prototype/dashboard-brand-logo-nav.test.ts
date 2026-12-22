// The Klavity brand mark in the sidebar (and its mobile top-bar twin) never had a click handler, so
// clicking it did nothing — unlike every other page in the app, where the same mark is a real link
// back to /dashboard. Inside this shell "go to the dashboard" means switching to the overview view.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const HTML = readFileSync(join(import.meta.dir, "public", "dashboard.html"), "utf8").replace(/\r\n/g, "\n")

// The body of the forEach callback that wires up every `.brand` element.
function brandWireBody(): string {
  const anchor = HTML.indexOf("document.querySelectorAll('.brand').forEach(function (el) {")
  if (anchor < 0) throw new Error("brand click-wiring block not found")
  let j = HTML.indexOf("{", anchor + "document.querySelectorAll('.brand').forEach(function (el) ".length), d = 0
  const start = j + 1
  for (; j < HTML.length; j++) { if (HTML[j] === "{") d++; else if (HTML[j] === "}") { d--; if (d === 0) return HTML.slice(start, j) } }
  throw new Error("unbalanced")
}

function fakeEl() {
  const listeners: Record<string, (e: any) => void> = {}
  const attrs: Record<string, string> = {}
  return {
    dataset: {} as Record<string, string>,
    setAttribute(k: string, v: string) { attrs[k] = v },
    hasAttribute(k: string) { return k in attrs },
    getAttribute(k: string) { return attrs[k] },
    addEventListener(type: string, fn: (e: any) => void) { listeners[type] = fn },
    attrs,
    listeners,
  }
}

function wire(el: ReturnType<typeof fakeEl>, setView: (v: string) => void) {
  const fn = new Function("el", "setView", brandWireBody())
  fn(el, setView)
}

test("brand mark: clicking it navigates to the overview (dashboard) view", () => {
  const el = fakeEl()
  const calls: string[] = []
  wire(el, (v) => calls.push(v))
  expect(el.listeners.click).toBeDefined()
  el.listeners.click({})
  expect(calls).toEqual(["overview"])
})

test("brand mark: Enter and Space also navigate (keyboard-accessible, not mouse-only)", () => {
  const el = fakeEl()
  const calls: string[] = []
  wire(el, (v) => calls.push(v))
  let prevented = 0
  el.listeners.keydown({ key: "Enter", preventDefault: () => prevented++ })
  el.listeners.keydown({ key: " ", preventDefault: () => prevented++ })
  el.listeners.keydown({ key: "Tab", preventDefault: () => prevented++ })
  expect(calls).toEqual(["overview", "overview"])
  expect(prevented).toBe(2)
})

test("brand mark: marked as a focusable, labeled button for assistive tech", () => {
  const el = fakeEl()
  wire(el, () => { })
  expect(el.attrs.role).toBe("button")
  expect(el.attrs.tabindex).toBe("0")
  expect(el.attrs["aria-label"]).toBeTruthy()
})

test("brand mark: wiring is idempotent (won't double-bind if run again)", () => {
  const el = fakeEl()
  const calls: string[] = []
  wire(el, (v) => calls.push(v))
  const firstClick = el.listeners.click
  wire(el, (v) => calls.push(v))
  expect(el.listeners.click).toBe(firstClick) // second pass bailed before re-registering
})

test("sidebar + mobile top-bar brand marks are both clickable (cursor: pointer)", () => {
  const rule = HTML.slice(HTML.indexOf(".brand {"), HTML.indexOf("}", HTML.indexOf(".brand {")))
  expect(rule).toContain("cursor: pointer")
})

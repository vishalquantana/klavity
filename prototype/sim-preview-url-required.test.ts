// KD-3238: "Preview a URL with your Sims" → clicking Run Sims with an empty URL gave no validation error.
// With 2+ Sims the button was DISABLED while the URL was empty, so the click was swallowed silently; with one
// Sim the only feedback was faint grey text. Run Sims now stays clickable and shows a red "URL is required."
import { test, expect } from "bun:test"

const DASH = await Bun.file(import.meta.dir + "/public/dashboard.html").text()

function fn(src: string, marker: string): string {
  const i = src.indexOf(marker)
  if (i < 0) throw new Error("marker not found: " + marker)
  let j = i
  while (src[j] !== "{") j++
  let depth = 0
  for (; j < src.length; j++) {
    if (src[j] === "{") depth++
    else if (src[j] === "}") { depth--; if (depth === 0) return src.slice(i, j + 1) }
  }
  throw new Error("unbalanced braces from: " + marker)
}

function el() {
  const cls = new Set<string>(), attrs: Record<string, string> = {}
  return {
    value: "", textContent: "", hidden: false, disabled: false, title: "", focused: false,
    classList: { add: (c: string) => cls.add(c), remove: (c: string) => cls.delete(c), contains: (c: string) => cls.has(c),
      toggle: (c: string, on: boolean) => { on ? cls.add(c) : cls.delete(c) } },
    setAttribute: (k: string, v: string) => { attrs[k] = v }, removeAttribute: (k: string) => { delete attrs[k] },
    attrs, focus() { (this as any).focused = true },
  }
}

// Fake page for supPickRefresh + supUrlErr: `sims` active Sims, `ticked` = selected Sim ids.
function page(sims: number, ticked: string[] = []) {
  const els: Record<string, any> = { supRunBtn: el(), supUrlInput: el(), supMsg: el(), supPicker: el(), supSpinner: el() }
  const doc = { getElementById: (id: string) => els[id] || null }
  const list = Array.from({ length: sims }, (_, i) => ({ id: "s" + i, active: true }))
  const src = "var SUP_URL_REQUIRED = \"URL is required.\"\n" + fn(DASH, "function supUrlErr(") + "\n" + fn(DASH, "function supPickRefresh(") +
    "\nreturn { supPickRefresh, supUrlErr }"
  const api = new Function("document", "curProjId", "supPickSync", "supPickSims", "supPickRender", "_supPick", "state", src)(
    doc, () => "p1", () => {}, () => list, () => {}, { open: false, selected: new Set(ticked) }, { sims: list },
  )
  return { els, ...api }
}

test("2+ Sims and an empty URL: Run Sims stays clickable (was disabled, swallowing the click)", () => {
  const p = page(3)
  p.supPickRefresh()
  expect(p.els.supRunBtn.disabled).toBe(false)
})

test("2+ Sims, URL typed, no Sim ticked: still disabled until a Sim is picked (unchanged)", () => {
  const p = page(3); p.els.supUrlInput.value = "https://example.com"
  p.supPickRefresh()
  expect(p.els.supRunBtn.disabled).toBe(true)
  const q = page(3, ["s1"]); q.els.supUrlInput.value = "https://example.com"
  q.supPickRefresh()
  expect(q.els.supRunBtn.disabled).toBe(false)
})

test("the error shows red 'URL is required.', outlines the input, and clears once a URL is typed", () => {
  const p = page(3)
  p.supUrlErr(true)
  expect(p.els.supMsg.textContent).toBe("URL is required.")
  expect(p.els.supMsg.classList.contains("sup-msg-err")).toBe(true)
  expect(p.els.supUrlInput.classList.contains("sup-invalid")).toBe(true)
  expect(p.els.supUrlInput.attrs["aria-invalid"]).toBe("true")
  p.els.supUrlInput.value = "https://example.com"
  p.supPickRefresh() // runs on every keystroke in the URL box
  expect(p.els.supMsg.textContent).toBe("")
  expect(p.els.supMsg.classList.contains("sup-msg-err")).toBe(false)
  expect(p.els.supUrlInput.classList.contains("sup-invalid")).toBe(false)
})

test("runSimUrlPreview checks the URL first and sends nothing when it's empty", () => {
  const run = fn(DASH, "async function runSimUrlPreview(")
  const guard = run.indexOf("if (!pvUrl) { supUrlErr(true); urlInput?.focus(); return }")
  expect(guard).toBeGreaterThan(-1)
  expect(guard).toBeLessThan(run.indexOf("supPickDecide("))          // before the Sim-picker gate
  expect(guard).toBeLessThan(run.indexOf('fetch("/api/sim/preview"')) // and long before any request
  expect(DASH).toContain(".sup-msg.sup-msg-err {")
  expect(DASH).toContain("#supUrlInput.sup-invalid {")
})

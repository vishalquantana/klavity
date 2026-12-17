// KD-3245: on the Sim profile, the outcome chips in "Feedback & triage outcomes" filter the list to that status.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const html = readFileSync(join(import.meta.dir, "public/sim-profile.html"), "utf8")
const start = html.indexOf("let fbAll = []")
const endMarker = html.indexOf("function transcriptsCard")
const src = html.slice(start, endMarker)
const esc = (x: any) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as any)[c])
const OUTCOME = { confirmed: { label: "Confirmed", icon: "check" }, dismissed: { label: "Dismissed", icon: "x" }, pending: { label: "In triage", icon: "clock" } }

function mount(feedback: any[]) {
  const host = { innerHTML: "" }
  const make = new Function("esc", "ic", "OUTCOME", "fmtDate", "document", "window", src + "; return { feedbackCard, setFbFilter }")
  const api = make(esc, () => "", OUTCOME, () => "d", { getElementById: (id: string) => (id === "fbWrap" ? host : null) }, {})
  host.innerHTML = api.feedbackCard(feedback)
  return { host, api }
}
const titles = (h: string) => [...h.matchAll(/class="fb-t">([^<]*)</g)].map((m) => m[1])
const FB = [
  { title: "A", outcome: "pending" }, { title: "B", outcome: "confirmed" }, { title: "C", outcome: "pending" }, { title: "D", outcome: "dismissed" },
]

test("shows everything by default and the chips are buttons with counts", () => {
  const { host } = mount(FB)
  expect(titles(host.innerHTML)).toEqual(["A", "B", "C", "D"])
  expect(host.innerHTML).toContain("2 in triage")
  expect(host.innerHTML).toContain('<button type="button" class="oc pending"')
})

test("clicking 'In triage' shows only pending items; clicking it again clears the filter", () => {
  const { host, api } = mount(FB)
  api.setFbFilter("pending")
  expect(titles(host.innerHTML)).toEqual(["A", "C"])
  expect(host.innerHTML).toContain('class="oc pending" aria-pressed="true"')
  api.setFbFilter("pending")
  expect(titles(host.innerHTML)).toEqual(["A", "B", "C", "D"])
})

test("switching chips swaps the filter, and 'All' clears it", () => {
  const { host, api } = mount(FB)
  api.setFbFilter("pending"); api.setFbFilter("confirmed")
  expect(titles(host.innerHTML)).toEqual(["B"])
  api.setFbFilter(null)
  expect(titles(host.innerHTML)).toEqual(["A", "B", "C", "D"])
})

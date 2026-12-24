// KD-3279: work that used to run on every dashboard load/render and must not come back.
import { test, expect } from "bun:test"
import { join } from "node:path"
const HTML = (await Bun.file(join(import.meta.dir, "public", "dashboard.html")).text()).replace(/\r\n/g, "\n")

test("the ticket detail panel is built only by the single-ticket view, not per card/row", () => {
  expect(HTML.match(/= buildTktDetail\(/g)?.length).toBe(1)
})
test("the board DOM is skipped while hidden, after its data is merged", () => {
  const fn = HTML.slice(HTML.indexOf("function renderTicketsKanban(boardTickets) {"))
  const skip = fn.indexOf('if (document.body.classList.contains("tkt-page-open")')
  expect(skip).toBeGreaterThan(fn.indexOf("refreshAssigneeOptions()"))
  expect(skip).toBeLessThan(fn.indexOf('boardEl.className = "kanban"'))
})
test("a render repaints the plan pill without fetching plan/usage", () => {
  const render = HTML.slice(HTML.indexOf("if (want([\"overview\"])) safeRender(\"stats\""), HTML.indexOf("window.klavRerenderActiveView = function"))
  expect(render).toContain("window.repaintPlanPill()")
  expect(render).not.toContain("refreshPlan()")
})
test("heavy bundles and analytics are not requested while the page opens", () => {
  expect(HTML).not.toMatch(/<script src="\/vendor\/(klv-view\.min|autosim-projects)\.js"/)
  expect(HTML.match(/klavAfterLoad\(function/g)?.length).toBe(2)
})
test("image previews use the small variant: uploads and report screenshots", () => {
  const at = HTML.indexOf("function attachThumbUrl(")
  const thumb = new Function(HTML.slice(at, HTML.indexOf("function triggerAttachmentDownload(", at)) + "; return attachThumbUrl")()
  expect(thumb({ id: "fb_1" }, { key: "a b", url: "/full" })).toBe("/api/feedback/fb_1/attachments?key=a%20b&thumb=1")
  expect(thumb({ id: "fb_1" }, { screenshotId: "shot_1", url: "/full" })).toBe("/api/screenshots/shot_1?thumb=1&proxy=1")
  expect(thumb({ id: "fb_1" }, { url: "/full" })).toBe("/full")
})
test("main data is requested from <head>, handed over once, and only to the matching URL", () => {
  const src = HTML.slice(HTML.indexOf("<script>") + 8, HTML.indexOf("</script>"))
  const sent: string[] = [], win: any = {}
  const meta = { getAttribute: (k: string) => (k === "data-id" ? "fb_1" : "p1") }
  const run = (search: string, boot: any, last: string | null) => new Function("window", "document", "location", "localStorage", "fetch", src)(
    win, { querySelector: () => boot, cookie: "" }, { search }, { getItem: () => last }, (u: string) => { sent.push(u); return Promise.resolve(u) })
  run("", meta, "other"); run("?project=a%20b", null, "other"); run("", null, "last1"); run("", null, null)
  expect(sent).toEqual(["/api/dashboard?project=p1", "/api/feedback/fb_1", "/api/dashboard?project=a%20b", "/api/dashboard?project=last1", "/api/dashboard"])
  expect(win.klavEarly("/api/dashboard?project=x")).toBeNull()
  expect(win.klavEarly("/api/dashboard")).not.toBeNull()
  expect(win.klavEarly("/api/dashboard")).toBeNull()
})

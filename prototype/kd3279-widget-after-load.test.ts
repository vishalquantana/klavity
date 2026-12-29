import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

// KD-3279 (Lighthouse BUG-06/BUG-04): the report widget (widget.js, 427 KB) must not load inside the page-load window.
const html = readFileSync(join(import.meta.dir, "public", "dashboard.html"), "utf8")

test("the report widget is mounted on first interaction / 5 s after load, not from an idle callback", () => {
  const i = html.indexOf("if (typeof klavAfterLoad === \"function\") klavAfterLoad(mountReportWidget)")
  expect(i).toBeGreaterThan(-1)
  expect(html).not.toContain("requestIdleCallback(mountReportWidget")
  // klavAfterLoad is defined in <head>, before any code that can call it
  expect(html.indexOf("window.klavAfterLoad = function")).toBeGreaterThan(-1)
  expect(html.indexOf("window.klavAfterLoad = function")).toBeLessThan(i)
})

test("klavAfterLoad waits for a real interaction or a 5 s timer after load", () => {
  const a = html.indexOf("window.klavAfterLoad = function")
  const body = html.slice(a, html.indexOf("</script>", a))
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) expect(body).toContain(`"${ev}"`)
  // 5 s unless the caller passes its own delay (the on-demand stylesheet uses 8 s)
  expect(body).toContain("ms == null ? 5000 : ms")
  expect(body).toContain("setTimeout(go, wait)")
})

test("the explicit Report-a-bug entry still mounts the widget immediately", () => {
  expect(html).toContain("mountReportWidget()                     // no-op if already mounted")
})

// KD-3104: the test case page's Run button must not stay on "Starting…" while the runs list refetches.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8").replace(/\r\n/g, "\n")
const start = js.indexOf("$('aspRun').onclick = async function () {")
const handler = js.slice(start, js.indexOf("$('aspRerecord').onclick", start))

test("KD-3104: Run starts the walk, then resets the button without awaiting the runs-list refetch", () => {
  expect(start).toBeGreaterThan(0)
  expect(handler).toContain("await api('POST', '/api/trails/'")
  expect(handler).not.toMatch(/await\s+drawRuns/)
  expect(handler).toMatch(/drawRuns\(tc, tcBase\)\.catch\(/)
  expect(handler).toContain("var b = this, was = b.innerHTML")
  expect(handler).toContain("b.innerHTML = was")   // restores the glyph textContent would drop
})

// KD-3299: Share on the run report page (/autosims/walk/:id, opened by Replay in the test execution popup) said "Not found"
// for a run outside the user's default project: the POST left out the page's ?project=, so the server looked in the wrong project.
import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"

const html = readFileSync(join(import.meta.dir, "public/autosims-walk.html"), "utf8")
const fnBody = (name: string) => { const i = html.indexOf("async function " + name + "("); expect(i).toBeGreaterThan(-1); return html.slice(i, html.indexOf("\n}", i)) }

test("Share sends the page's project with its request", () => {
  expect(fnBody("handleShare")).toContain('"/share"+(qs||"")')
})

test("the Share button passes the project query string in", () => {
  expect(html).toContain("shareBtn.onclick=function(){handleShare(walkId,qs)}")
  expect(html).toContain('var qs=pid?"?project="+encodeURIComponent(pid):""')
})

// KD-3343: "Project settings - bug tracking / Where triaged bugs get filed" is no longer shown under the Tickets board.
// It stays on the Settings page (it also holds workspace rename, project plan and the tracker connectors).
import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"

const html = readFileSync(join(import.meta.dir, "public/dashboard.html"), "utf8")
const tag = (html.match(/<details[^>]*id="settingsDrawer"[^>]*>/) || [""])[0]

test("the bug tracking drawer belongs to the Settings view only", () => {
  expect(tag).toContain('data-view="settings"')
  expect(tag).not.toMatch(/data-view="[^"]*\btickets\b/)
})

test("views hide blocks that are not marked for them (so Tickets no longer shows it)", () => {
  expect(html).toContain('body[data-view="tickets"] [data-view]:not([data-view~="tickets"])')
})

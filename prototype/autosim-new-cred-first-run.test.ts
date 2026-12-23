// KD-3297: a login typed in the New module wizard failed the FIRST run with "unknown test account". The server saves the
// login under a key derived from the typed Reference name ("Admin User" -> "admin-user", "-2" on a clash), but the run sent
// the typed name. Later runs worked because they pick the saved account (by its key). The run must send the saved key.
import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"
import { sanitizeCredName } from "./lib/test-accounts"

const src = readFileSync(join(import.meta.dir, "public", "vendor", "autosim-projects.js"), "utf8")

test("the typed name is not the lookup key the server saves", () => {
  expect(sanitizeCredName("Admin User")).toBe("admin-user")   // so sending "Admin User" can never be found
})

test("both places that save a typed login keep the saved key", () => {
  expect(src).toContain(".then(function (a) { accId = a.account.id; accName = a.account.name }")   // wizCreate
  expect(src).toContain("accId: accId, accName: accName }")
  expect(src).toContain("wiz.created.accId = na.id; wiz.created.accName = na.name")             // wizSaveNewCred (KD-3155 path)
})

test("Run sends the saved key, the typed name only as a fallback", () => {
  const m = src.match(/test_account: \(tc\.exec === 'creds' \? (.*?) : undefined\)/)
  expect(m).not.toBeNull()
  expect(m![1]).toContain("(made.accName || (tc.newCred || {}).name)")
})

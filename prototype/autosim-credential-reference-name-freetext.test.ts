// [feature] "Reference name" (a saved login credential's label) no longer validates charset on the
// client — "Test 123", uppercase, punctuation, anything is accepted, matching how Test case name already
// behaves. The server (see server.test-accounts.route.test.ts / lib/test-accounts.ts) derives the
// internal a-z0-9_- {{cred:<name>:field}} lookup key from whatever was typed and returns BOTH `name` (the
// key) and `displayName` (verbatim) — every place that shows a credential to a human must read
// displayName, while anything that needs the real lookup key (option values sent to the authoring API,
// the {{cred:...}} text in the Delete-confirm message) must keep reading `name`.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const asp = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8").replace(/\r\n/g, "\n")
const dash = readFileSync(join(import.meta.dir, "public/dashboard.html"), "utf8").replace(/\r\n/g, "\n")

function extract(src: string, name: string) {
  const start = src.indexOf("function " + name + "(")
  if (start < 0) throw new Error("not found: " + name)
  let i = src.indexOf("{", start), depth = 0
  for (; i < src.length; i++) { if (src[i] === "{") depth++; else if (src[i] === "}" && --depth === 0) break }
  return src.slice(start, i + 1)
}

// ── New Module wizard (autosim-projects.js) ─────────────────────────────────────────────────────────────
test("wizTcError: the credential Reference name has no charset check — only 'required'", () => {
  const fn = extract(asp, "wizTcError")
  expect(fn).not.toMatch(/a-z0-9_-\]\{1,40\}.*mwCredName|mwCredName.*a-z0-9_-/)
  expect(fn).toContain("if (!c.name) return { msg: 'Reference name is required.', id: 'mwCredName' }")
})

test("mwCredName: maxlength is a generous free-text cap (80, matching Module/AutoSim name fields), not the old 40-char key limit", () => {
  expect(asp).toContain('id="mwCredName" maxlength="80"')
})

test("credLabel and every credential-management title/row read displayName, not the internal key", () => {
  expect(asp).toContain("function credLabel(a) { return a.displayName + ' (' + a.loginEmail + ')'")
  // The row is built by credRowHtml now; the name cell still reads displayName.
  expect(asp).toContain("'<tr><td><b>' + esc(a.displayName) + '</b></td>'")
  expect(asp).toContain("title: 'Edit \"' + a.displayName + '\"'")
  expect(asp).toContain("title: 'Update password for \"' + a.displayName + '\"'")
  expect(asp).toContain("confirmDanger('Delete \"' + a.displayName + '\"?'")
})

test("the 'Execute with credentials' review-step subtitle (picking a saved login) shows displayName", () => {
  expect(asp).toContain("(wizAccs().find(function (a) { return a.id === tc.cred }) || {}).displayName || ''")
})

test("openForm's 'Add credentials' name field has no pattern/patternMsg (free text) and a generous max", () => {
  const line = asp.split("\n").find((l) => l.includes("key: 'name', label: 'Reference name'"))
  expect(line).toBeTruthy()
  expect(line).not.toContain("pattern")
  expect(line).not.toContain("patternMsg")
  expect(line).toContain("max: 80")
})

// ── New AutoSim wizard's inline "add a test account" (dashboard.html #wizAccName) ──────────────────────
test("wizAccName: maxlength 80, no charset regex gating the Save click", () => {
  expect(dash).toContain('id="wizAccName" placeholder="name (e.g. admin)" maxlength="80"')
})

test("wizAcc / ntAcc select options: value stays the lookup key (what the authoring API expects), text shows displayName", () => {
  const fn = extract(dash, "loadAccounts")
  expect(fn).toContain("o.value = a.name; o.textContent = a.displayName")
  expect(fn).toContain("o2.value = a.name; o2.textContent = a.displayName")
})

test("_wireWizAcc's Save click has no charset regex, just a required check, and the freshly-created option's visible text uses displayName", () => {
  const fn = extract(dash, "_wireWizAcc")
  expect(fn).not.toMatch(/a-z0-9_-\]\{1,40\}/)
  expect(fn).toContain('if (!body.name) {')
  expect(fn).toContain("o.textContent = (acc.displayName || acc.name)")
  expect(fn).toContain("o3.textContent = (acc.displayName || acc.name)")
})

// ── Settings → Test accounts drawer (dashboard.html #taccName / taccRender) ─────────────────────────────
test("taccName: maxlength 80, required-only validation (no charset rejection) on Add account", () => {
  expect(dash).toContain('id="taccName" placeholder="name (e.g. admin)" maxlength="80"')
  const fn = extract(dash, "_wireTacc")
  expect(fn).not.toMatch(/a-z0-9_-\]\{1,40\}/)
  expect(fn).toContain('if (!body.name) {')
})

test("taccRender shows displayName in the row and Rotate prompt, but keeps BOTH displayName and the real key for Delete", () => {
  const fn = extract(dash, "taccRender")
  expect(fn).toContain("data-tacc-rot-name=\"' + esc(a.displayName)")
  expect(fn).toContain("<b>' + esc(a.displayName) + '</b>")
  expect(fn).toContain("data-tacc-del-name=\"' + esc(a.displayName)")
  expect(fn).toContain("data-tacc-del-key=\"' + esc(a.name)")
})

test("the Delete confirm's {{cred:...}} reference uses the real lookup key, not the free-text display name", () => {
  const fn = extract(dash, "_wireTacc")
  expect(fn).toContain('var accKey = b.dataset.taccDelKey || accName')
  expect(fn).toContain('{{cred:\" + accKey + \":')
})

// ── Server contract (behavioral: the exact sanitize+fallback+suffix logic lives in lib/test-accounts.ts,
// covered end-to-end in server.test-accounts.route.test.ts; this just locks the shared rule in as data) ──
test("sanitizeCredName's rule, mirrored here as data: lowercase, spaces→'-', strip anything else, empty→'cred'", () => {
  const sanitize = (s: string) => {
    const r = String(s ?? "").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "").slice(0, 40)
    return r || "cred"
  }
  expect(sanitize("Test 123")).toBe("test-123")
  expect(sanitize("John 1 to 3")).toBe("john-1-to-3")
  expect(sanitize("🎉🎉🎉")).toBe("cred")
  expect(sanitize("already-valid_1")).toBe("already-valid_1")
})

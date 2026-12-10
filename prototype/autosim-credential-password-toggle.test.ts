// Bug report: the Password/Token input in the "New test case"/"New AutoSim" wizard's "Execute with
// credentials" step (wizNewCredHtml's #mwCredPw) had no show/hide toggle — users could not verify what
// they had typed. Fix: wrap the input in .mw-pwwrap with a #mwCredPwEye button that flips input.type
// between "password" and "text" and swaps the eye/eye-off icon + aria-pressed/aria-label.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const asp = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8").replace(/\r\n/g, "\n")

function extract(name: string) {
  const start = asp.indexOf("function " + name + "(")
  let i = asp.indexOf("{", start), depth = 0
  for (; i < asp.length; i++) { if (asp[i] === "{") depth++; else if (asp[i] === "}" && --depth === 0) break }
  return asp.slice(start, i + 1)
}

const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as any)[c])

function renderNewCredHtml(tc: { newCred?: { password?: string } } = {}) {
  const fn = new Function("esc", "WIZ_EYE", extract("wizNewCredHtml") + "; return wizNewCredHtml")(esc, '<svg data-eye-icon></svg>')
  return fn(tc) as string
}

test("the password/token field is wrapped with a show/hide toggle button", () => {
  const html = renderNewCredHtml()
  expect(html).toContain('<div class="mw-pwwrap">')
  expect(html).toContain('id="mwCredPw" type="password"')
  expect(html).toContain('id="mwCredPwEye"')
  // Starts masked: toggle announces the action it will perform ("Show"), not the current state.
  expect(html).toContain('aria-label="Show password"')
  expect(html).toContain('aria-pressed="false"')
})

test("the toggle button sits inside the same wrapper as the password input (not detached)", () => {
  const html = renderNewCredHtml()
  const wrapStart = html.indexOf('<div class="mw-pwwrap">')
  const wrapEnd = html.indexOf("</div>", wrapStart)
  const wrap = html.slice(wrapStart, wrapEnd)
  expect(wrap).toContain('id="mwCredPw"')
  expect(wrap).toContain('id="mwCredPwEye"')
})

test("wizRender wires #mwCredPwEye to flip input type and swap the icon/aria state", () => {
  const wizRenderSrc = extract("wizRender")
  expect(wizRenderSrc).toContain("mwCredPwEye")
  expect(wizRenderSrc).toContain("inp.type = show ? 'text' : 'password'")
  expect(wizRenderSrc).toContain("WIZ_EYE_OFF")
})

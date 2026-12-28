// KD-3209: the New test case execution (run) view had no window controls. The popup's header now shows only
// Minimize; minimized, it shrinks to a live card (no backdrop, the page stays usable) that shows only Maximize,
// which brings the popup back. The run keeps polling in both states.
import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"

const src = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")
const dash = readFileSync(join(import.meta.dir, "public/dashboard.html"), "utf8")
const fn = (name: string) => {
  const i = src.indexOf("function " + name + "(")
  expect(i).toBeGreaterThan(-1)
  const open = src.indexOf("{", i)
  let depth = 0
  for (let j = open; j < src.length; j++) {
    if (src[j] === "{") depth++
    else if (src[j] === "}" && --depth === 0) return src.slice(i, j + 1)
  }
  throw new Error("unbalanced " + name)
}
const winBtns = (view: string | null) =>
  new Function("wiz", "WIZ_MIN", "WIZ_MAX", fn("wizWinBtns") + "; return wizWinBtns()")({ view }, "[min]", "[max]") as string
const labels = (html: string) => [...html.matchAll(/data-mwwin="(\w+)" aria-label="([^"]+)"/g)].map((m) => m[1] + ":" + m[2])

test("the run view header carries the window controls", () => {
  const head = fn("wizRunHtml")
  expect(head).toContain("wizWinBtns()")
  expect(head.indexOf("wizWinBtns()")).toBeGreaterThan(head.indexOf("mwRunCancel"))   // after Cancel run, at the right end
})

test("popup shows only Minimize, minimized card shows only Maximize", () => {
  expect(labels(winBtns(null))).toEqual(["min:Minimize"])
  expect(labels(winBtns("min"))).toEqual(["max:Maximize"])
  expect(winBtns(null)).toContain('type="button"')   // never submits a form
})

test("wizSetView toggles the classes and aria-modal", () => {
  const mk = () => { const s = new Set<string>(); return { s, classList: { toggle: (c: string, on: boolean) => (on ? s.add(c) : s.delete(c)) } } }
  const bg = mk(), box: any = { ...mk(), attrs: {} as Record<string, string> }
  box.setAttribute = (k: string, v: string) => (box.attrs[k] = v)
  const ctx: any = { wiz: {}, $: (id: string) => (id === "aspModWiz" ? bg : id === "aspModWizBox" ? box : null) }
  const set = new Function("ctx", `with (ctx) { ${fn("wizSetView")}; return wizSetView }`)(ctx)
  set("min"); expect([...bg.s]).toEqual(["mw-min"]); expect(box.attrs["aria-modal"]).toBe("false")
  set(null); expect(ctx.wiz.view).toBeNull(); expect([...bg.s]).toEqual([]); expect(box.attrs["aria-modal"]).toBe("true")
  set("max"); expect(ctx.wiz.view).toBeNull()   // there is no full-screen state: Maximize means "back to the popup"
})

test("the view is reset outside the form / run view and on close", () => {
  expect(fn("wizRender")).toContain("wizSetView(wiz.step >= 3 ? wiz.view : null)")
  expect(fn("wizRender")).toContain("if (wiz.step === 3) wizBindWin(box)")
  expect(fn("wizClose")).toContain("wizSetView(null)")
  expect(fn("wizRender4")).toContain("wizBindWin(pane)")
  expect(fn("wizBindWin")).toContain("[data-mwwin]")
  expect(fn("wizBindWin")).toContain("wizSetView(act === 'min' ? 'min' : null)")
})

test("the New test case form has the run view's header bar with Minimize on the right side", () => {
  const form = fn("wizStep3")
  expect(form).toContain('<div class="mw-right"><div class="mw-runpane mw-prevpane"><div class="mw-rhead"><div class="mw-rtitle">')
  expect(form).toContain("wizWinBtns() + '</div>'")
  expect(form.indexOf("wizWinBtns()")).toBeGreaterThan(form.indexOf("mw-right"))
})

test("the form swaps only the button, never redraws (typed input is kept)", () => {
  const b = fn("wizBindWin")
  expect(b).toContain("if (wiz.step === 4) wizRender4()")
  expect(b).toContain("span.outerHTML = wizWinBtns()")
  expect(b).not.toContain("wizRender()")
})

test("minimized form CSS: the same card as the run view (form and preview hidden)", () => {
  expect(src).toContain("#aspModWiz.mw-min .mw:not(.mw-running) .mw-left,#aspModWiz.mw-min .mw-prevpane .mw-prev{display:none}")
  expect(src).not.toContain("mw-lhead")
})

test("back on the form after a stopped run (Edit execution steps): Minimize stays enabled and wired", () => {
  const e = fn("wizEditSteps")
  expect(e).toContain("querySelectorAll('button:not([data-mwwin])')")
  expect(e).not.toContain("querySelectorAll('button').forEach")
  expect(e.indexOf("wizBindWin(right)")).toBeGreaterThan(e.indexOf("button:not([data-mwwin])"))
})

test("Esc: ignored when minimized, closes the popup otherwise", () => {
  const w = fn("ensureWiz")
  expect(w).toContain("wiz.view === 'min') return")
  expect(w).toContain("wizClose()")
})

test("minimized CSS: backdrop gone and click-through, card stays clickable, details hidden", () => {
  expect(src).toContain("#aspModWiz.mw-min{background:none;backdrop-filter:none")
  expect(src).toMatch(/#aspModWiz\.mw-min\{[^}]*pointer-events:none/)
  expect(src).toMatch(/#aspModWiz\.mw-min \.mw\.mw-wide\{pointer-events:auto/)
  expect(src).toContain("#aspModWiz.mw-min .mw-rbody>:not(.mw-barrow){display:none}")
  expect(src).not.toContain("mw-max")
})

test("a minimized run does not pause the dashboard's live refresh", () => {
  expect(dash).toContain('.modal-bg.show:not(.mw-min)')
})

// The New AutoSim dialog (#ntBg in dashboard.html) shows its run through window.klavRunPane. Its Minimize button was drawn
// but never wired, and the minimized-card CSS was only written for #aspModWiz, so clicking it did nothing (stopped or running).
test("New AutoSim dialog: klavRunPane wires Minimize / Maximize on the dialog's backdrop", () => {
  const i = src.indexOf("window.klavRunPane = function"), body = src.slice(i, src.indexOf("function wizStep4(", i))
  expect(body).toContain("st.view = bg && bg.classList.contains('mw-min') ? 'min' : null")
  expect(body).toContain("box.querySelectorAll('[data-mwwin]')")
  expect(body).toContain("bg.classList.toggle('mw-min', min)")
  expect(body).toContain("window.klavRunPane(box, s, ctx)")
})

test("New AutoSim dialog: the minimized-card CSS is copied to #ntBg too", () => {
  expect(src).toContain(".map(function (l) { return l.replace(/#aspModWiz(?=[ .])/g, '#ntBg') })")
  expect("#aspModWiz.mw-min .mw-rfoot{x}#aspModWiz .mw-bar{y}#aspModWizBox".replace(/#aspModWiz(?=[ .])/g, "#ntBg")).toBe("#ntBg.mw-min .mw-rfoot{x}#ntBg .mw-bar{y}#aspModWizBox")
})

test("New AutoSim dialog: opens at full size and forgets the minimized state on close", () => {
  expect(dash).toContain("function ntRestoreSize()")
  expect(dash.match(/ntRestoreSize\(\); document\.getElementById\("ntBg"\)\.classList\.add\("show"\)/g)?.length).toBe(3)
  const close = dash.slice(dash.indexOf("function closeNtDialog()"), dash.indexOf("function closeNtDialog()") + 400)
  expect(close).toContain("ntRestoreSize()")
})

// Refreshing the browser while a test case runs: the popup reopens on the same run (live, or with its result),
// instead of the dashboard's old New AutoSim dialog reattaching it (unlocked form, not linked to the test case).
test("refresh: the run popup remembers its run in sessionStorage, without passwords", () => {
  const r = fn("wizRemember")
  expect(r).toContain("sessionStorage.setItem(WIZ_RUN_KEY")
  expect(r).toContain("tc.newCred = { name: tc.newCred.name || '' }")
  expect(fn("wizStartRun")).toContain("wizRemember()")
  expect(fn("wizResume")).toContain("wizRemember()")
})

test("refresh: forgotten when the popup closes or goes back to the form", () => {
  expect(fn("wizClose")).toContain("wizForget()")
  expect(fn("wizEditSteps")).toContain("wizForget()")
})

test("refresh: the popup reopens itself on load, and the old dialog defers to it", () => {
  const r = fn("wizRestore")
  expect(r).toContain("saved.project !== pid()")
  expect(r).toContain("wizApply(s, gen)")
  expect(r).toContain("if (wiz.run.status === 'running') wizPoll(gen)")
  expect(src).toContain("window.klavAspReattach = wizRestore")
  expect(src).toContain("  wizRestore()   // a run that was open in this tab before a refresh")
  const re = dash.slice(dash.indexOf("async function reattachActiveAuthorSession()"), dash.indexOf('fetch("/api/trails/author/active"'))
  expect(re).toContain("if (window.klavAspReattach && await window.klavAspReattach()) return")
})

test("refresh: the reopened run starts minimized", () => {
  expect(fn("wizRestore")).toContain("wiz = { step: 4, view: 'min',")
})

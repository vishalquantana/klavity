// TEST-ONLY real-browser driver for the AutoSims dashboard (Phase 0). Runs under NODE (Playwright cannot launch a browser under Bun on Windows).
// Protocol: one JSON command per stdin line, one JSON reply per stdout line {id, ok, ...}. The test drives it and interleaves server actions
// (stop/start) between commands. Never touches anything except the URL it is given; the session cookie is a throw-away test session.
//   open  {url, cookie:{name,value,url}}  launch Chromium, add the cookie, goto url, wait for the AutoSims trail rows
//   snap  {trailId}                       read what the USER SEES for that trail: run button text/disabled, run message, cancel button, walk pills
//   click {sel}                           real pointer click (falls back to a DOM click if an overlay intercepts it)
//   reload                                page.reload() and wait for the trail rows again
//   close
import { createInterface } from "node:readline"
import { createRequire } from "node:module"
import { resolve } from "node:path"

const require = createRequire(resolve(process.cwd(), "package.json"))
const { chromium } = require("playwright")
let browser = null, ctx = null, page = null
const consoleErrors = []

const out = (o) => process.stdout.write(JSON.stringify(o) + "\n")
// Dev hides the legacy per-trail AutoSims list behind `.asp-on` (autosim-projects.js, SHOW_AUTOSIMS_TAB=false) and re-applies it on every view sync.
// This driver tests that legacy list (run / cancel / walks), so it forces the legacy list visible with CSS (robust to the class being re-toggled).
// Test-only: no app code is changed, and the list's own behaviour is exactly what is exercised.
const LEGACY_CSS = ".autosims-card.asp-on>.autosims-wrap:not(#aspRoot){display:block!important}.autosims-card.asp-on>#aspRoot{display:none!important}"
const rows = async (p) => { await p.addStyleTag({ content: LEGACY_CSS }); return p.waitForSelector(".trail", { timeout: 30_000 }) }

async function snap(trailId) {
  return await page.evaluate((tid) => {
    const txt = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : null)
    const btn = document.querySelector('button[data-run="' + tid + '"]')
    const row = btn ? btn.closest(".trail") : null
    const cancel = row ? row.querySelector(".cancel-btn") : document.querySelector(".cancel-btn")
    const walks = Array.from(document.querySelectorAll("#walks .walk")).slice(0, 8).map((w) => ({
      id: (txt(w.querySelector(".d")) || "").split(" ")[0],
      pill: txt(w.querySelector(".pill")),
      live: !!w.querySelector("button[data-live-run]"),
    }))
    return {
      runBtnText: txt(btn), runBtnDisabled: btn ? btn.disabled : null,
      runMsg: row ? txt(row.querySelector(".run-msg")) : null,
      cancelPresent: !!cancel, cancelText: txt(cancel), cancelDisabled: cancel ? cancel.disabled : null,
      rowPill: row ? txt(row.querySelector(".pill")) : null,
      walks,
    }
  }, trailId)
}

const handlers = {
  async open({ url, cookie }) {
    browser = await chromium.launch({ headless: true })
    ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } })
    await ctx.addCookies([cookie])
    page = await ctx.newPage()
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)) })
    page.on("pageerror", (e) => consoleErrors.push("pageerror: " + String(e.message || e).slice(0, 200)))
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 })
    await rows(page)
    return { url: page.url() }
  },
  async snap({ trailId }) { return { snap: await snap(trailId) } },
  async click({ sel }) {
    try { await page.click(sel, { timeout: 5_000 }); return { how: "pointer" } }
    catch { await page.evaluate((s) => document.querySelector(s).click(), sel); return { how: "dom" } }
  },
  async reload() { await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 }); await rows(page); return {} },
  async errors() { return { consoleErrors: consoleErrors.slice(-20) } },
  async close() { try { await browser?.close() } catch {} ; setTimeout(() => process.exit(0), 50); return {} },
}

createInterface({ input: process.stdin }).on("line", async (line) => {
  let msg; try { msg = JSON.parse(line) } catch { return }
  try { out({ id: msg.id, ok: true, ...(await handlers[msg.cmd](msg)) }) }
  catch (e) { out({ id: msg.id, ok: false, error: String(e?.message || e).slice(0, 400) }) }
})

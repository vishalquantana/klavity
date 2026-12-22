// R5: controlled, NON-MUTATING lifecycle validation of the LOCAL Steel server (Docker, loopback only).
//   node scripts/steel-lifecycle-local.mjs
// Phases, each reported PASS/FAIL: baseline -> session create -> browser connect -> navigate -> page-state inspect -> disconnect -> release -> leak check.
// Safety: refuses to run unless the Steel API is loopback; the only page visited is the stateful fixture's read-only GET / (no form is touched; the
// fixture's own counters prove zero mutation requests). Never prints a key. Cleans up exactly what it created (its own session id + its own fixture PID).
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { execFileSync } from "node:child_process"
import puppeteer from "puppeteer-core"

const API = process.env.STEEL_API_URL || "http://localhost:3000"
const KEY = process.env.STEEL_API_KEY || "local-placeholder"        // the local Steel accepts any non-empty value
const host = new URL(API).hostname
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) { console.error(`REFUSED: ${host} is not loopback. This script only validates the LOCAL Steel.`); process.exit(2) }

const here = dirname(fileURLToPath(import.meta.url))
const PORT = 18771
const results = []
const phase = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  - " + detail : ""}`) }
const api = (path, init = {}) => fetch(API + path, { ...init, headers: { "Steel-Api-Key": KEY, "Content-Type": "application/json", ...(init.headers || {}) } })
const sessions = async () => ((await (await api("/v1/sessions")).json()).sessions ?? [])
const live = (list) => list.filter((s) => s.status === "live" || s.status === "idle" || s.status === "active")

const fixture = spawn(process.execPath, [join(here, "..", "test-fixtures", "serve-pending-actions.mjs"), String(PORT)], { stdio: "ignore", windowsHide: true })
// Optional container-side process count (only if Docker + the default container name exist): a leaked browser would show as growth.
const chromeProcs = () => { try { return Number(execFileSync("docker", ["exec", process.env.STEEL_CONTAINER || "steel-api-1", "sh", "-c", "ps aux | grep -i chrom | grep -vc grep"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()) } catch { return null } }
let sessionId = null, browser = null
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/state.json`)).ok) break } catch {} await new Promise((r) => setTimeout(r, 150)) }
  await fetch(`http://127.0.0.1:${PORT}/reset`, { method: "POST" })

  const procsBefore = chromeProcs()
  const before = await sessions()
  const beforeIds = new Set(before.map((s) => s.id))
  phase("0 baseline: Steel API reachable, existing sessions recorded (not ours, never touched)", true, `${before.length} existing (${live(before).length} live/idle)`)

  const created = await (await api("/v1/sessions", { method: "POST", body: JSON.stringify({ timeout: 120000 }) })).json()
  sessionId = created.id
  phase("1 session creation", !!sessionId && !beforeIds.has(sessionId), `id=${String(sessionId).slice(0, 8)}…`)
  const ws = created.websocketUrl || created.webSocketUrl
  const connectUrl = ws ? (ws.includes("apiKey=") ? ws : `${ws}${ws.includes("?") ? "&" : "?"}apiKey=${KEY}`) : `ws://localhost:3000/?apiKey=${KEY}&sessionId=${sessionId}`

  const t0 = Date.now()
  let lastErr
  for (let i = 0; i < 6 && !browser; i++) {   // self-hosted Steel can take ~1.5s before the session accepts CDP (same transient retry as the product)
    try { browser = await puppeteer.connect({ browserWSEndpoint: connectUrl, defaultViewport: null }) } catch (e) { lastErr = e; await new Promise((r) => setTimeout(r, 1000)) }
  }
  phase("2 browser connection (CDP)", !!browser && browser.connected !== false, browser ? `${Date.now() - t0}ms` : String(lastErr?.message ?? lastErr))
  if (!browser) throw new Error("no browser")

  const page = (await browser.pages())[0] ?? (await browser.newPage())
  const url = `http://host.docker.internal:${PORT}/`      // the fixture as seen from inside the Steel container
  await page.goto(url, { waitUntil: "load", timeout: 20000 })
  phase("3 page navigation", page.url().startsWith(url), page.url())

  const snap = await page.evaluate(() => ({ title: document.title, h1: document.querySelector("h1")?.textContent, pending: document.querySelectorAll("#pending tbody tr").length, summary: document.querySelector("#summary")?.textContent }))
  phase("4 page-state inspection (read-only)", snap.h1 === "Pending Actions" && snap.pending === 3, JSON.stringify(snap))

  await browser.disconnect(); browser = null
  phase("5 browser disconnection", true)
  const rel = await api(`/v1/sessions/${sessionId}/release`, { method: "POST" })
  phase("6 session release", rel.ok, `HTTP ${rel.status}`)

  await new Promise((r) => setTimeout(r, 1500))
  const after = await sessions()
  const mine = after.find((s) => s.id === sessionId)
  const newLive = live(after).filter((s) => !beforeIds.has(s.id))
  // Self-hosted Steel keeps ONE idle warm session and replaces it when one is released, so a "new" idle id is not a leak: what matters is that OURS
  // is released and the live/idle TOTAL did not grow.
  phase("7 no leaked session", (!mine || !["live", "idle", "active"].includes(mine.status)) && live(after).length <= live(before).length, `our session status=${mine?.status ?? "gone"}; live/idle sessions ${live(before).length} -> ${live(after).length} (new ids: ${newLive.length}, Steel's own warm-session rotation)`)
  const procsAfter = chromeProcs()
  phase("7b no leaked browser processes in the Steel container", procsBefore == null || (procsAfter != null && procsAfter <= procsBefore + 0), procsBefore == null ? "docker not available - skipped" : `chromium processes ${procsBefore} -> ${procsAfter}`)

  const st = await (await fetch(`http://127.0.0.1:${PORT}/state.json`)).json()
  phase("8 non-mutating: fixture saw zero mutation requests, all records still Pending", st.completeRequests === 0 && st.applied === 0 && st.actions.every((a) => a.status === "Pending"), `requests=${st.completeRequests} applied=${st.applied}`)
  sessionId = null
} catch (e) {
  phase("ABORT", false, String(e?.message ?? e))
} finally {
  try { await browser?.disconnect() } catch {}
  if (sessionId) await api(`/v1/sessions/${sessionId}/release`, { method: "POST" }).catch(() => {})     // only the session THIS script created
  try { fixture.kill() } catch {}
}
const failed = results.filter((r) => !r.ok).length
console.log(failed ? `\nRESULT: ${failed} phase(s) FAILED` : "\nRESULT: all phases passed")
process.exit(failed ? 1 : 0)

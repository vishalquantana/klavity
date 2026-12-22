// R5: protocol probe - when does Chromium transparently RE-SEND a POST, and can AutoSims see or prevent it?
//   node scripts/post-retry-probe.mjs            (local Chromium via Playwright's bundled binary, plus the LOCAL Steel if it is reachable)
// This is a PROTOCOL probe against a throwaway counter server on loopback: no application, no records, no business action. It counts how many times
// the SERVER receives the same POST (same body, same custom header) for several connection-failure shapes, and how many `request` events the
// automation layer (puppeteer / Playwright) reports for the same navigation. Prints a table; exits 0 always (it is an investigation, not a gate).
import http from "node:http"
import puppeteer from "puppeteer-core"
import { chromium } from "playwright"

const PORT = 18772
const API = process.env.STEEL_API_URL || "http://localhost:3000"
const KEY = process.env.STEEL_API_KEY || "local-placeholder"
const hits = {}                                   // case -> [{ idem, bodyLen }]
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x")
  if (req.method === "GET" && u.pathname === "/page") {
    const kind = u.searchParams.get("kind"), mode = u.searchParams.get("mode"), close = u.searchParams.get("close") === "1"
    res.writeHead(200, { "content-type": "text/html", connection: close ? "close" : "keep-alive" })
    return res.end(kind === "form"
      ? `<form id="f" method="post" action="/p/${mode}"><input name="a" value="1"><button id="b">go</button></form>`
      : `<button id="b" onclick="fetch('/p/${mode}',{method:'POST',headers:{'x-idem':'KEY-1'},body:'a=1'}).catch(function(){document.title='err'})">go</button>`)
  }
  if (req.method === "POST" && u.pathname.startsWith("/p/")) {
    const mode = u.pathname.slice(3)
    let body = ""; for await (const c of req) body += c
    ;(hits[mode] ||= []).push({ idem: req.headers["x-idem"] ?? null, bodyLen: body.length })
    if (mode.startsWith("reset")) return req.socket.destroy()                       // RST, zero response bytes
    if (mode.startsWith("fin")) return req.socket.end()                              // clean close, zero response bytes
    if (mode.startsWith("partial")) { res.writeHead(200, { "content-type": "text/plain", "content-length": "100" }); res.flushHeaders(); return setTimeout(() => req.socket.destroy(), 50) }
    return res.end("ok")
  }
  res.writeHead(404).end()
})
await new Promise((r) => server.listen(PORT, "0.0.0.0", r))

const CASES = [
  { id: "A", desc: "form POST, page on keep-alive socket, server RESETS (0 bytes)",       kind: "form",  mode: "reset-A", close: false },
  { id: "B", desc: "form POST, page sent Connection: close (POST on a FRESH socket), RESET", kind: "form",  mode: "reset-B", close: true },
  { id: "C", desc: "fetch POST + custom header, keep-alive socket, server RESETS",         kind: "fetch", mode: "reset-C", close: false },
  { id: "D", desc: "form POST, keep-alive socket, server closes cleanly (FIN, 0 bytes)",   kind: "form",  mode: "fin-D",   close: false },
  { id: "E", desc: "form POST, keep-alive socket, RESET AFTER response headers were sent", kind: "form",  mode: "partial-E", close: false },
  { id: "C2", desc: "fetch POST, FRESH socket (page Connection: close), server RESETS",    kind: "fetch", mode: "reset-C2", close: true },
]

async function runCase(ctx, origin, c) {
  const page = await ctx.newPage()
  let events = 0
  page.on("request", (r) => { if (r.method() === "POST" && r.url().includes("/p/")) events++ })
  await page.goto(`${origin}/page?kind=${c.kind}&mode=${c.mode}&close=${c.close ? 1 : 0}`, { waitUntil: "load" })
  await page.click("#b").catch(() => {})
  await new Promise((r) => setTimeout(r, 2500))
  const n = (hits[c.mode] || []).length
  const sameKey = new Set((hits[c.mode] || []).map((h) => h.idem)).size <= 1
  await page.close().catch(() => {})
  return { id: c.id, serverReceived: n, automationLayerSawRequests: events, resent: n > 1, sameHeaderOnResend: n > 1 ? sameKey : null }
}

async function viaLocal() {
  const browser = await chromium.launch({ headless: true })
  const out = []
  for (const c of CASES) { const ctx = await browser.newContext(); out.push(await runCase({ newPage: () => ctx.newPage() , close: () => ctx.close() }, `http://127.0.0.1:${PORT}`, c)); await ctx.close() }
  // F: can the automation layer PREVENT it? route the POST through Playwright's own HTTP client (not Chromium's net stack).
  const ctx = await browser.newContext(); const page = await ctx.newPage(); let events = 0
  await page.route("**/p/**", async (route) => { events++; try { await route.fetch() } catch { await route.abort() } })
  await page.goto(`http://127.0.0.1:${PORT}/page?kind=fetch&mode=reset-F&close=0`)
  await page.click("#b"); await new Promise((r) => setTimeout(r, 2500))
  out.push({ id: "F", serverReceived: (hits["reset-F"] || []).length, automationLayerSawRequests: events, resent: (hits["reset-F"] || []).length > 1, sameHeaderOnResend: null })
  await browser.close()
  return out
}

async function viaSteel() {
  let session
  try { session = await (await fetch(`${API}/v1/sessions`, { method: "POST", headers: { "Steel-Api-Key": KEY, "Content-Type": "application/json" }, body: JSON.stringify({ timeout: 120000 }) })).json() } catch { return null }
  if (!session?.id) return null
  const ws = session.websocketUrl; const url = ws.includes("apiKey=") ? ws : `${ws}${ws.includes("?") ? "&" : "?"}apiKey=${KEY}`
  let browser
  try {
    for (let i = 0; i < 6 && !browser; i++) { try { browser = await puppeteer.connect({ browserWSEndpoint: url, defaultViewport: null }) } catch { await new Promise((r) => setTimeout(r, 1000)) } }
    if (!browser) return null
    const out = []
    for (const c of CASES) {
      const orig = { ...c, mode: "steel-" + c.mode }
      const ctx = await browser.createBrowserContext()
      out.push(await runCase(ctx, `http://host.docker.internal:${PORT}`, orig).then((r) => ({ ...r, id: c.id })))
      await ctx.close().catch(() => {})
    }
    return out
  } finally { try { await browser?.disconnect() } catch {} await fetch(`${API}/v1/sessions/${session.id}/release`, { method: "POST", headers: { "Steel-Api-Key": KEY } }).catch(() => {}) }
}

const local = await viaLocal()
const steel = await viaSteel()
const row = (r) => `${r.id.padEnd(3)} server=${r.serverReceived}  automation-layer-requests=${r.automationLayerSawRequests}  ${r.resent ? "RE-SENT" : "single"}${r.sameHeaderOnResend === true ? " (identical x-idem header on resend)" : ""}`
console.log("== local Chromium (Playwright bundled build) ==");  for (const r of local) console.log(row(r))
console.log(steel ? "== local Steel (Chromium in Docker, via CDP) ==" : "== local Steel unreachable - skipped ==")
for (const r of steel ?? []) console.log(row(r))
console.log("\ncases:"); for (const c of CASES) console.log(`  ${c.id.padEnd(3)} ${c.desc}`); console.log("  F   fetch POST through page.route + route.fetch (Playwright's own HTTP client)")
server.close(); process.exit(0)

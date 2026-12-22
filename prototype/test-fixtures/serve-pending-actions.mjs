// STATEFUL disposable fixture: node test-fixtures/serve-pending-actions.mjs [port]
// Unlike the static fixture, the server HOLDS the records, so a second COMPLETE is a real, countable mutation.
//   GET  /            page: Pending table (checkbox per record) + COMPLETE button + Completed table (+ summary)
//   POST /complete    {ids:[...]} completes the selected PENDING records; every call is counted
//   GET  /state.json  read-only view: records + counters (completeRequests, applied, noop) - used to PROVE no duplicate mutation
//   POST /fail-next   the NEXT /complete request is counted but fails with HTTP 500 and applies nothing (simulates a failed mutation)
//   POST /drop-next   the NEXT form COMPLETE is APPLIED, then the connection is destroyed (the browser never sees the success)
//   POST /hold-next?ms=N[&skip=K]  (skip the first K) the NEXT form COMPLETE is APPLIED, then the response is held N ms (a window to kill the browser/worker mid-mutation)
//   GET  /sync        the SAME page, but COMPLETE does its work in a BLOCKING (synchronous) XHR: the browser's renderer is stuck inside the click
//                     handler until the server answers, so the click itself is still in flight - the exact moment a connection loss makes a click's result UNKNOWN (R5)
//   POST /gate-next?ms=N  the NEXT /sync click is held N ms BEFORE its mutation request is even sent (kill the browser here = click NOT delivered)
//   POST /reset       restores the initial state and counters
// F2 IDEMPOTENCY (fixture-only, see docs/autosims-f2-idempotency-report.md): every rendered form carries a one-time key (hidden "idem" field / Idempotency-Key header).
//   A re-delivered POST (Chromium's silent resend, a double submit, a concurrent duplicate) carries the SAME key, so the server replays the stored result and does NOT
//   run the business mutation again. Counters keep REQUESTS (completeRequests) apart from BUSINESS EXECUTIONS (executions) and per-record completions.
//   POST /idempotency?mode=off|on  turn the key protection off/on (default on; off = legacy page without keys)
//   POST /unguarded?mode=on|off    naive business logic (default off): completing an already-Completed record is NOT a no-op, it runs again (completions++),
//                                  like an app that sends an email / creates an invoice each time - what makes a duplicate delivery visible
//   POST /exec-delay?ms=N          the next business execution takes N ms before applying (widens the window for concurrent duplicates)
//   POST /crash-next               the next business execution applies the change and then crashes before its result is stored (outcome UNCERTAIN)
//   Env FIXTURE_IDEM_FILE=path     persist the key store to a JSON file so keys survive a fixture restart
// Binds 0.0.0.0 so a Dockerised Steel browser can reach it via host.docker.internal. No network, no real data.
import { createServer } from "node:http"
import { randomUUID } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"

const initial = () => [
  { id: "A-1", title: "Review onboarding checklist", status: "Pending", completions: 0 },
  { id: "A-2", title: "Approve vendor profile", status: "Pending", completions: 0 },
  { id: "A-3", title: "Confirm renewal date", status: "Pending", completions: 0 },
]
let actions = initial()
const freshCounters = () => ({ completeRequests: 0, applied: 0, noop: 0, executions: 0, replayed: 0, joined: 0, conflicts: 0, uncertainRefused: 0, executionFailures: 0 })
let counters = freshCounters()
let idemOn = true
let unguarded = false
let execDelayMs = 0
let crashNext = false
// key store: "complete:<key>" -> { state: started|applied|uncertain, fp, result }. A failed (nothing applied) execution is REMOVED so the same key may retry.
const idem = new Map()
const IDEM_FILE = process.env.FIXTURE_IDEM_FILE || ""
const persist = () => { if (!IDEM_FILE) return; try { writeFileSync(IDEM_FILE, JSON.stringify([...idem].map(([k, v]) => [k, { state: v.state, fp: v.fp, result: v.result }]))) } catch {} }
if (IDEM_FILE && existsSync(IDEM_FILE)) { try { for (const [k, v] of JSON.parse(readFileSync(IDEM_FILE, "utf8"))) idem.set(k, { ...v, state: v.state === "started" ? "uncertain" : v.state }) } catch {} }
let failNext = false
let dropNext = false
let holdNextMs = 0
let holdSkip = 0
let gateNextMs = 0
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))

function page(sync = false) {
  const key = idemOn ? randomUUID() : ""
  const pending = actions.filter((a) => a.status === "Pending")
  const done = actions.filter((a) => a.status === "Completed")
  return `<!doctype html><html><head><meta charset="utf-8"><title>Pending Actions (stateful demo)</title>
<style>body{font:14px sans-serif;margin:24px}table{border-collapse:collapse;margin-bottom:12px}td,th{border:1px solid #ccc;padding:6px 10px}.done{color:#2a7}</style></head><body>
<h1>Pending Actions</h1>
<form id="f" method="post" action="${sync ? "/sync" : "/complete-form"}">
${key ? `<input type="hidden" name="idem" id="idem" value="${key}">` : ""}
<table id="pending"><thead><tr><th></th><th>Action</th><th>Status</th></tr></thead><tbody>
${pending.map((a) => `<tr id="row-${a.id}"><td><input type="checkbox" name="ids" value="${a.id}" id="c-${a.id}" aria-label="Select action ${a.id}"></td><td>${esc(a.id)} ${esc(a.title)}</td><td id="status-${a.id}">Pending</td></tr>`).join("") || `<tr><td colspan="3">No pending actions</td></tr>`}
</tbody></table>
<p><button id="complete" type="submit">COMPLETE</button></p>
</form>
<h2>Completed Actions</h2>
<table id="completed"><tbody>
${done.map((a) => `<tr id="row-${a.id}"><td>${esc(a.id)} ${esc(a.title)}</td><td id="status-${a.id}" class="done">Completed</td></tr>`).join("") || `<tr><td colspan="2">None yet</td></tr>`}
</tbody></table>
<p id="summary" role="status">Completed: ${done.length} - Pending: ${pending.length}</p>
${sync ? `<script>
function doWork() {
  var ids = Array.prototype.map.call(document.querySelectorAll("input[name=ids]:checked"), function (i) { return i.value })
  try {
    var g = new XMLHttpRequest(); g.open("GET", "/sync-gate", false); g.send()
    var x = new XMLHttpRequest(); x.open("POST", "/sync-complete", false); x.setRequestHeader("content-type", "application/json"); var k = document.getElementById("idem"); if (k) x.setRequestHeader("idempotency-key", k.value); x.send(JSON.stringify({ ids: ids }))
  } catch (err) {}
}
// The mutation is issued from the button's PRESS handler (mousedown) as a BLOCKING XHR: the browser's input acknowledgement for the press cannot
// come back until the server has answered, so the click call is still in flight for as long as the server holds the exchange.
document.getElementById("complete").addEventListener("mousedown", function () { doWork() })
document.getElementById("f").addEventListener("submit", function (e) { e.preventDefault(); location.href = "/sync" })
</script>` : ""}
</body></html>`
}


// The ONE place the business mutation happens (counted as an "execution").
async function runBusiness(ids) {
  counters.executions++
  if (execDelayMs) { const ms = execDelayMs; execDelayMs = 0; await new Promise((r) => setTimeout(r, ms)) }
  if (failNext) { failNext = false; counters.failed = (counters.failed || 0) + 1; counters.executionFailures++; return { ok: false } }
  let n = 0
  for (const a of actions) {
    if (!ids.includes(a.id)) continue
    if (a.status === "Pending") { a.status = "Completed"; a.completions = 1; n++ }
    else if (unguarded) { a.completions = (a.completions || 0) + 1; n++ }   // naive app: runs again
  }
  counters.applied += n
  if (!n) counters.noop++
  if (crashNext) { crashNext = false; throw new Error("simulated crash after apply") }
  return { ok: true, n }
}
// every received COMPLETE goes through here: counts the request, then dedups by key. Returns { ok, n, fresh } | { conflict } | { uncertain } | { ok:false }
async function complete(ids, key) {
  counters.completeRequests++
  if (!key) { try { const r = await runBusiness(ids); return { ...r, fresh: true } } catch { return { uncertain: true, fresh: true } } }
  const sk = "complete:" + key, fp = [...ids].sort().join(",")
  const hit = idem.get(sk)
  if (hit) {
    if (hit.fp !== fp) { counters.conflicts++; return { conflict: true } }
    if (hit.state === "applied") { counters.replayed++; return { ...hit.result, replayed: true } }
    if (hit.state === "uncertain") { counters.uncertainRefused++; return { uncertain: true } }
    counters.joined++; return { ...(await hit.promise), replayed: true }          // concurrent duplicate: wait for the in-flight first execution
  }
  const entry = { state: "started", fp }
  idem.set(sk, entry); persist()
  entry.promise = (async () => {
    try {
      const r = await runBusiness(ids)
      if (!r.ok) { idem.delete(sk); persist(); return r }                         // confirmed not applied: the key may retry
      entry.state = "applied"; entry.result = { ok: true, n: r.n }; persist(); return entry.result
    } catch { entry.state = "uncertain"; persist(); return { uncertain: true } }
  })()
  return { ...(await entry.promise), fresh: true }
}

// Writes the response for a complete() outcome; connection faults (drop/hold) only apply to a FRESH execution, never to a replay.
async function finish(req, res, send, r, kind) {
  if (r.conflict) return send(422, { error: "idempotency key reused with a different payload" })
  if (r.uncertain) return send(409, { error: "outcome uncertain: a previous attempt with this key may have been applied; not re-executing" })
  if (!r.ok) { if (kind === "form") { res.writeHead(303, { location: "/?error=1" }); return res.end() } return send(500, { error: "simulated failure" }) }
  if (r.fresh) {
    if (dropNext) { dropNext = false; counters.dropped = (counters.dropped || 0) + 1; return req.socket.destroy() }
    if (holdNextMs) { if (holdSkip > 0) holdSkip--; else { const ms = holdNextMs; holdNextMs = 0; await new Promise((x) => setTimeout(x, ms)) } }
  }
  if (kind === "form") { res.writeHead(303, { location: "/" }); return res.end() }
  return send(200, { completed: r.n, replayed: !!r.replayed })
}

const port = Number(process.argv[2]) || 8765
createServer(async (req, res) => {
  const url = (req.url || "/").split("?")[0]
  const send = (code, body, type = "application/json") => { res.writeHead(code, { "content-type": type + "; charset=utf-8", "cache-control": "no-store" }); res.end(typeof body === "string" ? body : JSON.stringify(body)) }
  if (req.method === "GET" && url === "/") return send(200, page(), "text/html")
  if (req.method === "GET" && url === "/sync") return send(200, page(true), "text/html")
  if (req.method === "GET" && url === "/sync-gate") { counters.gateHits = (counters.gateHits || 0) + 1; if (gateNextMs) { const ms = gateNextMs; gateNextMs = 0; await new Promise((r) => setTimeout(r, ms)) } return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/gate-next") { gateNextMs = Number(new URL(req.url, "http://x").searchParams.get("ms")) || 5000; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/sync-complete") {
    let raw = ""; for await (const c of req) raw += c
    let ids = []; try { ids = JSON.parse(raw).ids || [] } catch {}
    return finish(req, res, send, await complete(ids, String(req.headers["idempotency-key"] || "")), "json")
  }
  if (req.method === "GET" && url === "/state.json") return send(200, { actions, ...counters, idempotency: idemOn, unguarded, keys: idem.size })
  if (req.method === "POST" && url === "/reset") { actions = initial(); counters = freshCounters(); idem.clear(); persist(); idemOn = true; unguarded = false; execDelayMs = 0; crashNext = false; failNext = false; dropNext = false; holdNextMs = 0; gateNextMs = 0; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/drop-next") { dropNext = true; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/hold-next") { const q = new URL(req.url, "http://x").searchParams; holdNextMs = Number(q.get("ms")) || 5000; holdSkip = Number(q.get("skip")) || 0; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/fail-next") { failNext = true; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/complete-form") {
    let raw = ""; for await (const c of req) raw += c
    const q = new URLSearchParams(raw)
    return finish(req, res, send, await complete(q.getAll("ids"), q.get("idem") || ""), "form")
  }
  if (req.method === "POST" && url === "/complete") {
    let raw = ""; for await (const c of req) raw += c
    let ids = []; try { ids = JSON.parse(raw).ids || [] } catch {}
    return finish(req, res, send, await complete(ids, String(req.headers["idempotency-key"] || "")), "api")
  }
  if (req.method === "POST" && url === "/idempotency") { idemOn = new URL(req.url, "http://x").searchParams.get("mode") !== "off"; return send(200, { ok: true, idempotency: idemOn }) }
  if (req.method === "POST" && url === "/unguarded") { unguarded = new URL(req.url, "http://x").searchParams.get("mode") === "on"; return send(200, { ok: true, unguarded }) }
  if (req.method === "POST" && url === "/exec-delay") { execDelayMs = Number(new URL(req.url, "http://x").searchParams.get("ms")) || 500; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/crash-next") { crashNext = true; return send(200, { ok: true }) }
  send(404, { error: "not found" })
}).listen(port, "0.0.0.0", () => console.log(`stateful pending-actions fixture on http://0.0.0.0:${port}`))

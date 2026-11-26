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
// Binds 0.0.0.0 so a Dockerised Steel browser can reach it via host.docker.internal. No network, no real data.
import { createServer } from "node:http"

const initial = () => [
  { id: "A-1", title: "Review onboarding checklist", status: "Pending" },
  { id: "A-2", title: "Approve vendor profile", status: "Pending" },
  { id: "A-3", title: "Confirm renewal date", status: "Pending" },
]
let actions = initial()
let counters = { completeRequests: 0, applied: 0, noop: 0 }
let failNext = false
let dropNext = false
let holdNextMs = 0
let holdSkip = 0
let gateNextMs = 0
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))

function page(sync = false) {
  const pending = actions.filter((a) => a.status === "Pending")
  const done = actions.filter((a) => a.status === "Completed")
  return `<!doctype html><html><head><meta charset="utf-8"><title>Pending Actions (stateful demo)</title>
<style>body{font:14px sans-serif;margin:24px}table{border-collapse:collapse;margin-bottom:12px}td,th{border:1px solid #ccc;padding:6px 10px}.done{color:#2a7}</style></head><body>
<h1>Pending Actions</h1>
<form id="f" method="post" action="${sync ? "/sync" : "/complete-form"}">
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
    var x = new XMLHttpRequest(); x.open("POST", "/sync-complete", false); x.setRequestHeader("content-type", "application/json"); x.send(JSON.stringify({ ids: ids }))
  } catch (err) {}
}
// The mutation is issued from the button's PRESS handler (mousedown) as a BLOCKING XHR: the browser's input acknowledgement for the press cannot
// come back until the server has answered, so the click call is still in flight for as long as the server holds the exchange.
document.getElementById("complete").addEventListener("mousedown", function () { doWork() })
document.getElementById("f").addEventListener("submit", function (e) { e.preventDefault(); location.href = "/sync" })
</script>` : ""}
</body></html>`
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
    counters.completeRequests++
    if (failNext) { failNext = false; counters.failed = (counters.failed || 0) + 1; return send(500, { error: "simulated failure" }) }
    let n = 0
    for (const a of actions) if (ids.includes(a.id) && a.status === "Pending") { a.status = "Completed"; n++ }
    counters.applied += n
    if (!n) counters.noop++
    if (dropNext) { dropNext = false; counters.dropped = (counters.dropped || 0) + 1; return req.socket.destroy() }
    if (holdNextMs) { if (holdSkip > 0) holdSkip--; else { const ms = holdNextMs; holdNextMs = 0; await new Promise((r) => setTimeout(r, ms)) } }
    return send(200, { completed: n })
  }
  if (req.method === "GET" && url === "/state.json") return send(200, { actions, ...counters })
  if (req.method === "POST" && url === "/reset") { actions = initial(); counters = { completeRequests: 0, applied: 0, noop: 0 }; failNext = false; dropNext = false; holdNextMs = 0; gateNextMs = 0; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/drop-next") { dropNext = true; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/hold-next") { const q = new URL(req.url, "http://x").searchParams; holdNextMs = Number(q.get("ms")) || 5000; holdSkip = Number(q.get("skip")) || 0; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/fail-next") { failNext = true; return send(200, { ok: true }) }
  if (req.method === "POST" && url === "/complete-form") {
    let raw = ""; for await (const c of req) raw += c
    const ids = new URLSearchParams(raw).getAll("ids")
    counters.completeRequests++
    if (failNext) { failNext = false; counters.failed = (counters.failed || 0) + 1; res.writeHead(303, { location: "/?error=1" }); return res.end() }
    let n = 0
    for (const a of actions) if (ids.includes(a.id) && a.status === "Pending") { a.status = "Completed"; n++ }
    counters.applied += n
    if (!n) counters.noop++
    if (dropNext) { dropNext = false; counters.dropped = (counters.dropped || 0) + 1; return req.socket.destroy() }
    if (holdNextMs) { if (holdSkip > 0) holdSkip--; else { const ms = holdNextMs; holdNextMs = 0; await new Promise((r) => setTimeout(r, ms)) } }
    res.writeHead(303, { location: "/" }); return res.end()
  }
  if (req.method === "POST" && url === "/complete") {
    let raw = ""; for await (const c of req) raw += c
    let ids = []; try { ids = JSON.parse(raw).ids || [] } catch {}
    counters.completeRequests++
    if (failNext) { failNext = false; counters.failed = (counters.failed || 0) + 1; return send(500, { error: "simulated failure" }) }
    let n = 0
    for (const a of actions) if (ids.includes(a.id) && a.status === "Pending") { a.status = "Completed"; n++ }
    counters.applied += n
    if (!n) counters.noop++
    return send(200, { completed: n })
  }
  send(404, { error: "not found" })
}).listen(port, "0.0.0.0", () => console.log(`stateful pending-actions fixture on http://0.0.0.0:${port}`))

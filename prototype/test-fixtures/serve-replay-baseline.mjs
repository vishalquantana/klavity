// TEST-ONLY fixture for the Replay baseline (Phase 0): node test-fixtures/serve-replay-baseline.mjs [port]
// Small, deterministic pages that exercise Replay behaviour the other fixtures do not: delayed / re-rendered elements, async text,
// a slow page, and a cookie-gated "app" behind a login form. No network, no real data. Binds 127.0.0.1.
//   GET  /            index with a link to every scenario page
//   GET  /next        plain destination page (navigation + page-load check)
//   GET  /guarded     capture guard swallows the trusted click; onclick must be reached ONLY via the runner fallback (N-1 control)
//   GET  /late?ms=N   #late button appears N ms after load (wait conditions)
//   GET  /rerender?ms=N  #rr button is DESTROYED and re-created every 120 ms for N ms (stale element); clicking the live one sets #out
//   GET  /async-text?ms=N  #status says "Loading" and becomes "Done" after N ms (assertion timing)
//   GET  /slow?ms=N   the response itself is delayed N ms (navigation / page-load timeout)
//   GET  /login       email + password + Sign in; POST /login with password "pw" sets a session cookie and redirects to /app
//   GET  /app         "Dashboard" when the cookie is present, otherwise redirects to /login (login-dependent journeys)
//   GET  /state.json  counters; POST /reset zeroes them
import { createServer } from "node:http"

const port = Number(process.argv[2] || 18780)
let counters = { hits: {}, loginSubmits: 0, loginOk: 0, appViews: 0, appDenied: 0, clicks: 0 }
const hit = (p) => { counters.hits[p] = (counters.hits[p] || 0) + 1 }
const html = (body, head = "") => `<!doctype html><html><head><meta charset="utf-8"><title>Replay baseline</title>${head}</head><body>${body}</body></html>`
const num = (u, k, d) => { const v = Number(u.searchParams.get(k)); return Number.isFinite(v) && v >= 0 ? v : d }

const server = createServer(async (req, res) => {
  const u = new URL(req.url || "/", "http://x")
  const send = (code, body, headers = {}) => { res.writeHead(code, { "content-type": "text/html; charset=utf-8", ...headers }); res.end(body) }
  const json = (o) => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(o)) }
  if (req.method === "POST" && u.pathname === "/reset") { counters = { hits: {}, loginSubmits: 0, loginOk: 0, appViews: 0, appDenied: 0, clicks: 0 }; return json({ ok: true }) }
  if (u.pathname === "/state.json") return json(counters)
  if (u.pathname === "/click") { counters.clicks++; res.writeHead(204); return res.end() }
  hit(u.pathname)

  if (u.pathname === "/") return send(200, html(`<h1>Replay baseline</h1><ul>
    <li><a id="to-next" href="/next">Next page</a></li><li><a href="/late?ms=1500">Late</a></li><li><a href="/rerender?ms=2500">Rerender</a></li>
    <li><a href="/async-text?ms=1500">Async text</a></li><li><a href="/slow?ms=3000">Slow</a></li><li><a href="/login">Login</a></li></ul>`))
  if (u.pathname === "/next") return send(200, html(`<h1>Next page</h1><div id="ok">arrived</div><a id="back" href="/">Home</a>`))

  if (u.pathname === "/oneshot") {   // control: a handler button that HIDES itself after the click (the panel-transition shape)
    return send(200, html(`<h1>One shot</h1><button id="once">One shot action</button><div id="out" role="status">idle</div>
      <script>document.getElementById("once").onclick=function(){this.style.display="none";document.getElementById("out").textContent="once-clicked";fetch("/click")}</script>`))
  }
  if (u.pathname === "/inline") {    // legacy shape: an inline onclick="..." ATTRIBUTE; the button stays on screen after the click (N-1)
    return send(200, html(`<h1>Inline handler</h1><button id="inl" onclick="document.getElementById('out').textContent='inline-clicked';fetch('/click')">Inline action</button><div id="out" role="status">idle</div>`))
  }
  if (u.pathname === "/guarded") {   // a capture-phase guard SWALLOWS the real (trusted) click before the button's own onclick runs; the runner's fallback must still reach the handler exactly once
    return send(200, html(`<h1>Guarded</h1><button id="grd">Guarded action</button><div id="out" role="status">idle</div>
      <script>document.addEventListener("click",function(e){if(e.isTrusted&&e.target&&e.target.id==="grd"){e.stopImmediatePropagation();e.stopPropagation()}},true);
      document.getElementById("grd").onclick=function(){document.getElementById("out").textContent="guarded-clicked";fetch("/click")}</script>`))
  }
  if (u.pathname === "/late") {
    const ms = num(u, "ms", 1500)
    return send(200, html(`<h1>Late</h1><div id="host"></div><div id="out" role="status">idle</div>
      <script>setTimeout(function(){var b=document.createElement("button");b.id="late";b.textContent="Late action";
      b.onclick=function(){document.getElementById("out").textContent="late-clicked";fetch("/click")};document.getElementById("host").appendChild(b)},${ms})</script>`))
  }
  if (u.pathname === "/rerender") {
    const ms = num(u, "ms", 2500)
    return send(200, html(`<h1>Rerender</h1><div id="host"></div><div id="out" role="status">idle</div>
      <script>(function(){var host=document.getElementById("host"),t0=Date.now();
      function mk(){host.innerHTML="";var b=document.createElement("button");b.id="rr";b.textContent="Re-rendered action";
        b.onclick=function(){document.getElementById("out").textContent="rerender-clicked";fetch("/click")};host.appendChild(b)}
      mk();var iv=setInterval(function(){if(Date.now()-t0>${ms}){clearInterval(iv);return}mk()},120)})()</script>`))
  }
  if (u.pathname === "/async-text") {
    const ms = num(u, "ms", 1500)
    return send(200, html(`<h1>Async text</h1><div id="status" role="status">Loading</div>
      <script>setTimeout(function(){document.getElementById("status").textContent="Done"},${ms})</script>`))
  }
  if (u.pathname === "/slow") {
    const ms = num(u, "ms", 3000)
    await new Promise((r) => setTimeout(r, ms))
    return send(200, html(`<h1>Slow page</h1><div id="ok">slow-arrived</div>`))
  }
  if (u.pathname === "/login" && req.method === "GET") {
    return send(200, html(`<h1>Sign in</h1><form method="post" action="/login"><label for="email">Email</label><input id="email" name="email" type="email">
      <label for="password">Password</label><input id="password" name="password" type="password"><button id="signin" type="submit">Sign in</button></form>`))
  }
  if (u.pathname === "/login" && req.method === "POST") {
    let body = ""; for await (const c of req) body += c
    counters.loginSubmits++
    const pw = new URLSearchParams(body).get("password")
    if (pw === "pw") { counters.loginOk++; return send(303, "", { location: "/app", "set-cookie": "rb_session=1; Path=/; HttpOnly" }) }
    return send(200, html(`<h1>Sign in</h1><div role="alert">Invalid password</div>`))
  }
  if (u.pathname === "/app") {
    if (!/rb_session=1/.test(req.headers.cookie || "")) { counters.appDenied++; return send(302, "", { location: "/login" }) }
    counters.appViews++
    return send(200, html(`<h1>Dashboard</h1><div id="welcome">Welcome back</div>`))
  }
  send(404, html(`<h1>Not found</h1>`))
})
server.listen(port, "127.0.0.1", () => console.log("replay-baseline fixture on " + port))

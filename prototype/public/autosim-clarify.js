/* AutoSim objective clarification UI (functional first; styling intentionally minimal).
 *
 * window.klavAuthorSubmit(url, body, box) -> Promise<Response>
 *   POSTs the objective. If the server answers 422 {needsClarification, questions[]}, renders the questions into `box`
 *   as dynamically generated controls, validates required answers, and re-POSTs the SAME body plus
 *   `clarifications: { <key>: <answer> }` until the server accepts it. Resolves with the final Response, so existing
 *   call sites keep their own `if (!r.ok) ...` / `r.json()` handling unchanged. Cancel resolves a synthetic 400.
 *
 * Question shape (server: lib/objective-preflight.ts PreflightQuestion):
 *   { key, question, why?, type?: "text"|"textarea"|"select"|"boolean"|"number", options?: [{value,label}], required?: boolean, placeholder? }
 * Unknown `type` falls back to a text box, so new question kinds need only a server change.
 * Secrets: the UI refuses answers that look like a typed code or "password: ..." (the server enforces the same).
 */
(function () {
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] }) }
  var SECRETISH = /(?<![\w.])\d{4,8}(?![\w.])|\b(pass(word|wd)?|pwd|secret|token|api[-_ ]?key)\s*[:=]\s*\S+/i

  function controlHtml(q, id) {
    var t = q.type || "text"
    var req = q.required === false ? "" : " required"
    var ph = q.placeholder ? ' placeholder="' + esc(q.placeholder) + '"' : ""
    var base = ' id="' + id + '" data-key="' + esc(q.key) + '" data-type="' + esc(t) + '" style="width:100%;padding:6px 8px;box-sizing:border-box"'
    if (t === "select") {
      var opts = Array.isArray(q.options) ? q.options : []
      if (!opts.length) return '<div class="klav-clar-empty" style="color:var(--rose,#b00)">No choices are available for this question.</div><input type="hidden"' + base + ' value="">'
      return '<select' + base + req + '><option value="">Select…</option>' + opts.map(function (o) { return '<option value="' + esc(o.value) + '">' + esc(o.label || o.value) + "</option>" }).join("") + "</select>"
    }
    if (t === "boolean") return '<select' + base + req + '><option value="">Select…</option><option value="Yes">Yes</option><option value="No">No</option></select>'
    if (t === "textarea") return "<textarea" + base + ' rows="3"' + ph + req + "></textarea>"
    if (t === "number") return '<input type="number"' + base + ph + req + ">"
    return '<input type="text"' + base + ph + req + ">"
  }

  /** Renders the questions and resolves with {key: answer}, or null if the user cancels. */
  function ask(data, objective, box) {
    return new Promise(function (resolve) {
      var qs = data.questions || []
      var html = '<div class="klav-clar" data-testid="klav-clarify" style="border:1px solid var(--line,#ccc);border-radius:8px;padding:12px;margin:8px 0">'
        + '<div style="font-weight:600;margin-bottom:6px">A few details are needed before AutoSim can start</div>'
        + '<div style="font-size:12px;opacity:.7">Your objective</div>'
        + '<pre class="klav-clar-objective" style="white-space:pre-wrap;margin:2px 0 10px;font:inherit">' + esc(objective || data.objective || "") + "</pre>"
      if (Array.isArray(data.planSteps) && data.planSteps.length) {
        html += '<div style="font-size:12px;margin-bottom:8px"><b>Planned steps</b><ol class="klav-clar-plan" style="margin:4px 0 0 18px;padding:0">'
          + data.planSteps.map(function (s) {
            return '<li data-kind="' + esc(s.kind) + '">' + esc(s.text)
              + (s.kind === "business-changing" ? ' <span style="color:var(--amber,#a60)">[changes data' + (s.requiresConfirmation ? ", needs care" : "") + "]</span>" : ' <span style="opacity:.6">[read-only]</span>') + "</li>"
          }).join("") + "</ol></div>"
      }
      if (data.expectedOutcome) html += '<div style="font-size:12px;margin-bottom:8px"><b>Expected outcome:</b> ' + esc(data.expectedOutcome) + "</div>"
      qs.forEach(function (q, i) {
        var id = "klavClar" + i
        html += '<div class="klav-clar-q" style="margin-bottom:10px"><label for="' + id + '" style="display:block;font-weight:500">' + esc(q.question) + (q.required === false ? "" : ' <span style="color:var(--rose,#b00)">*</span>') + "</label>"
          + (q.why ? '<div style="font-size:11px;opacity:.7;margin:2px 0 4px">' + esc(q.why) + "</div>" : "")
          + controlHtml(q, id) + '<div class="klav-clar-err" style="color:var(--rose,#b00);font-size:11px;min-height:14px"></div></div>'
      })
      if (data.warnings && data.warnings.length) html += '<div style="font-size:11px;color:var(--amber,#a60)">' + data.warnings.map(esc).join("<br>") + "</div>"
      html += '<div style="font-size:11px;opacity:.7;margin:4px 0 8px">Do not type passwords or verification codes here. Credentials come from saved test accounts.</div>'
        + '<button type="button" class="klav-clar-go" data-testid="klav-clarify-go">Continue</button> <button type="button" class="klav-clar-cancel" data-testid="klav-clarify-cancel">Cancel</button></div>'
      box.style.display = ""
      box.innerHTML = html
      var root = box.querySelector(".klav-clar")
      function collect() {
        var answers = {}, ok = true
        qs.forEach(function (q, i) {
          var el = root.querySelector("#klavClar" + i), errEl = root.querySelectorAll(".klav-clar-err")[i]
          var v = el ? String(el.value || "").trim() : ""
          var msg = ""
          if (!v && q.required !== false) msg = "This answer is required."
          else if (v && SECRETISH.test(v)) msg = "Do not enter passwords or codes. Choose a saved credential or describe where the value comes from."
          errEl.textContent = msg
          if (msg) ok = false
          else if (v) answers[q.key] = v
        })
        return ok ? answers : null
      }
      root.querySelector(".klav-clar-go").addEventListener("click", function () { var a = collect(); if (a) { box.innerHTML = '<div class="nt-live">Starting AutoSim…</div>'; resolve(a) } })
      root.querySelector(".klav-clar-cancel").addEventListener("click", function () { box.innerHTML = ""; resolve(null) })
    })
  }

  window.klavAskClarifications = ask
  window.klavAuthorSubmit = async function (url, body, box) {
    var clar = null
    for (var round = 0; round < 5; round++) {
      var payload = clar ? Object.assign({}, body, { clarifications: clar }) : body
      var r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
      if (r.status !== 422) return r
      var d = await r.clone().json().catch(function () { return null })
      if (!d || !d.needsClarification || !Array.isArray(d.questions) || !d.questions.length || !box) return r
      var answers = await ask(d, body.objective, box)
      if (!answers) return new Response(JSON.stringify({ error: "Cancelled - no AutoSim was started." }), { status: 400, headers: { "content-type": "application/json" } })
      clar = Object.assign({}, clar || {}, answers)
    }
    return new Response(JSON.stringify({ error: "Could not collect all required details." }), { status: 400, headers: { "content-type": "application/json" } })
  }
})()

/* Recorded-journey panel (shared by trails.html and dashboard.html review modals).
 * klavLoadJourney(trailId, qs, el, stillCurrent): GET /api/trails/:id/journey and render into `el`; silently empty if the Trail has none. */
;(function () {
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] }) }
  function render(el, j, qs) {
    var col = j.status === "success" ? "var(--green,#2a7)" : (j.status === "partial" ? "var(--amber,#a60)" : "var(--rose,#b00)")
    var label = j.status === "success" ? "Succeeded" : (j.status === "partial" ? "Partially succeeded" : "Failed")
    var icon = { executed: "✓ executed", skipped: "↷ skipped", failed: "✗ failed" }
    var scol = { executed: "var(--green,#2a7)", skipped: "var(--paper-faint,#888)", failed: "var(--rose,#b00)" }
    var h = '<div style="border:1px solid var(--line,#ccc);border-radius:8px;padding:10px;margin-bottom:14px">'
      + '<div style="font-weight:600">Recorded journey <span data-testid="journey-status" style="color:' + col + '">— ' + esc(label) + "</span></div>"
      + '<div style="font-size:12px;opacity:.8;margin:2px 0 6px">' + esc(j.statusReason || "") + "</div>"
      + (j.objective ? '<div style="font-size:12px;margin-bottom:6px"><b>Objective:</b> ' + esc(j.objective) + "</div>" : "")
      + '<div style="font-size:12px;margin-bottom:6px">' + j.counts.executed + " executed · " + j.counts.skipped + " skipped · " + j.counts.failed + " failed"
      + (j.verificationVerdict ? " · replay check: " + esc(j.verificationVerdict) : "")
      + (j.objectiveVerified === true ? " · outcome confirmed" : (j.objectiveVerified === false ? " · outcome NOT confirmed" : "")) + "</div>"
    var rows = (j.steps || []).map(function (s) {
      return '<div class="jr-step" data-outcome="' + esc(s.outcome) + '" style="font-size:12px;padding:3px 0;border-top:1px solid var(--line,#eee)">'
        + '<span style="color:' + scol[s.outcome] + ';font-weight:600">' + (icon[s.outcome] || esc(s.outcome)) + "</span> "
        + "<b>" + esc(s.op) + "</b> " + esc(s.rationale || "") + (s.selector ? ' <code style="opacity:.7">' + esc(s.selector) + "</code>" : "")
        + (s.skipNote ? '<div style="opacity:.8">' + esc(s.skipNote) + "</div>" : "")
        + (s.error ? '<div style="color:var(--rose,#b00)">' + esc(s.error) + "</div>" : "")
        + (s.screenshotUrl ? ' <a href="' + esc(s.screenshotUrl + (qs || "")) + '" target="_blank" rel="noopener">screenshot</a>' : "") + "</div>"
    }).join("")
    // KD-3339: split view - when the host gives a steps target (data-steps-target="<id>"), the summary card (objective, status,
    // counts) stays in `el` and the per-step rows go to the target, so the dialog can lay them out side by side.
    var tgt = stepsTarget(el)
    if (tgt) { el.innerHTML = h + "</div>"; tgt.innerHTML = rows }
    else el.innerHTML = h + rows + "</div>"
  }
  function stepsTarget(el) {
    var id = el && el.getAttribute && el.getAttribute("data-steps-target")
    return id ? document.getElementById(id) : null
  }
  function clear(el) { el.innerHTML = ""; var t = stepsTarget(el); if (t) t.innerHTML = "" }
  window.klavRenderJourney = render
  window.klavLoadJourney = async function (trailId, qs, el, stillCurrent) {
    if (!el) return
    clear(el)
    try {
      var r = await fetch("/api/trails/" + encodeURIComponent(trailId) + "/journey" + (qs || ""))
      if (!r.ok) { clear(el); return }
      if (stillCurrent && !stillCurrent()) return
      render(el, await r.json(), qs)
    } catch (e) { clear(el) }
  }
  window.klavClearJourney = clear
})()

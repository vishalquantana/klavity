// KD-2255: AutoSim Projects → Test Case Groups → Test Cases → AutoSims.
// Mounted inside the dashboard's AutoSims view (sidebar + top bar stay), as the "Projects & Test Cases"
// sub-tab. State lives in the URL so Back/refresh/links work:
//   /dashboard?project=P&asp=list#autosims                      → project list
//   /dashboard?project=P&asp=<apId>&asp_tab=<tab>#autosims      → project detail
//   /dashboard?project=P&asp=<apId>&asp_tc=<tcId>#autosims      → test case detail
// The dashboard calls window.klavAsp.sync() whenever the AutoSims view is shown.
(function () {
  var PAGE = 12
  var listState = { q: '', sort: 'updated', page: 1, view: 'cards', env: 'all' }   // view: Cards | Table, remembered per browser
  var tcState = { q: '', group: 'all', status: 'all', category: 'all', dateFrom: '', dateTo: '', page: 1, view: 'grouped', collapsed: {}, navOpen: false }
  var TC_VIEW_KEY = 'klav.testcases.view'   // Grouped | Flat, remembered per browser
  var tcSel = {}          // id -> true for each selected test case; pruned to what the filters show
  var tcHost = 'aspTab'   // where the test case table was last rendered: its own half of the
  function tcHostId() { return tcHost }   // merged tab, or the whole tab on its own
  // Categorization labels (distinct from Test Case Groups, which are user-named folders): a fixed QA
  // taxonomy so every test case is organized the same way, with no setup required.
  var CATEGORY = { functional: 'Functional', smoke: 'Smoke', regression: 'Regression', api: 'API Testing' }
  function categoryLabel(c) { return CATEGORY[c] || CATEGORY.functional }
  var role = null, cur = null, listData = []
  var PARAMS = ['asp', 'asp_tc', 'asp_tab']

  function $(id) { return document.getElementById(id) }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  function fmtDate(ms) { try { return ms ? new Date(Number(ms)).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '' } catch (e) { return '' } }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's') }

  // ── Test case parameters: named values the steps use as {{name}}. A constant, or generated fresh on every run
  // from a plain description ("random email id", "random 10 digit phone number") so each run can create a unique record.
  // The server (lib/test-params.ts) validates the description and generates the values.
  var PARAM_TYPES = [['constant', 'Constant'], ['generate', 'Generate each run']]
  var PARAM_PH = { constant: 'value, e.g. 9848022338', generate: 'describe it, e.g. random 10 digit phone number' }
  function paramRowHtml(p) {
    p = p || { name: '', type: 'constant', value: '' }
    if (p.type === 'timestamp') p = { name: p.name, type: 'generate', value: 'timestamp' }   // saved before descriptions existed
    if (p.type === 'random') p = { name: p.name, type: 'generate', value: 'random 6 digit number' }
    return '<div class="prm-row" data-prm-row>' +
      '<input data-prm-name maxlength="40" placeholder="name, e.g. phone_number" aria-label="Parameter name" value="' + esc(p.name) + '" autocomplete="off">' +
      '<select data-prm-type aria-label="Parameter type">' + PARAM_TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === p.type ? ' selected' : '') + '>' + t[1] + '</option>' }).join('') + '</select>' +
      '<input data-prm-value maxlength="200" placeholder="' + esc(PARAM_PH[p.type] || PARAM_PH.constant) + '" aria-label="Value or description" value="' + esc(p.value) + '">' +
      '<button type="button" class="prm-del" data-prm-del aria-label="Remove parameter" title="Remove">&times;</button></div>'
  }
  function paramsEditorHtml(id, params) {
    return '<div id="' + id + '" class="prm"><div data-prm-rows>' + (params || []).map(paramRowHtml).join('') + '</div>' +
      '<button type="button" class="prm-add" data-prm-add>+ Add parameter</button></div>'
  }
  // Reads + validates an editor: { params } or { error, el } (el = the input to focus).
  function readParamsEditor(id) {
    var box = $(id), out = [], seen = {}
    if (!box) return { params: [] }
    var rows = box.querySelectorAll('[data-prm-row]')
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], n = r.querySelector('[data-prm-name]'), t = r.querySelector('[data-prm-type]').value, v = r.querySelector('[data-prm-value]')
      var name = n.value.trim(), value = v.value.trim()
      if (!name && !value) continue   // an untouched empty row is ignored
      if (!/^[A-Za-z_]\w{0,39}$/.test(name)) return { error: 'Parameter name "' + name + '" must start with a letter or _ and use only letters, digits and _.', el: n }
      if (seen[name.toLowerCase()]) return { error: 'Parameter "' + name + '" is defined twice.', el: n }
      if (!value) return { error: t === 'constant' ? 'Enter a value for the constant parameter "' + name + '".' : 'Describe what to generate for "' + name + '", e.g. random email id, random 10 digit phone number, random 5 digit number.', el: v }
      seen[name.toLowerCase()] = true
      out.push({ name: name, type: t, value: value })
    }
    return { params: out }
  }
  function paramsSummary(params) {
    return (params || []).map(function (p) { return '<code>{{' + esc(p.name) + '}}</code> ' + (p.type === 'constant' ? '= ' + esc(p.value) : esc(p.value) + ' <span class="muted">(new each run)</span>') }).join('<br>')
  }
  document.addEventListener('click', function (e) {
    var add = e.target.closest && e.target.closest('[data-prm-add]')
    if (add) { var rows = add.parentNode.querySelector('[data-prm-rows]'); rows.insertAdjacentHTML('beforeend', paramRowHtml()); rows.lastChild.querySelector('[data-prm-name]').focus(); return }
    var del = e.target.closest && e.target.closest('[data-prm-del]')
    if (del) del.closest('[data-prm-row]').remove()
  })
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-prm-type]')) return
    e.target.closest('[data-prm-row]').querySelector('[data-prm-value]').placeholder = PARAM_PH[e.target.value] || PARAM_PH.constant
  })
  function pid() {
    try { return (window.klavCurProjId && window.klavCurProjId()) || new URLSearchParams(location.search).get('project') || '' } catch (e) { return '' }
  }
  function card() { return document.querySelector('.autosims-card') }

  // ── Styles (scoped; buttons/cards/modals/seg reuse the dashboard's own classes) ─
  var css = document.createElement('style')
  var CSS_RULES = [
    '.autosims-card.asp-on>.autosims-wrap:not(#aspRoot){display:none}',
    '.autosims-card:not(.asp-on)>#aspRoot{display:none}',
    '.asp-switch{padding:18px 26px 0}',
    '#aspRoot .asp-crumbs{font-family:var(--mono);font-size:11px;letter-spacing:.04em;color:var(--paper-faint);margin-bottom:14px;display:flex;flex-wrap:wrap;gap:6px}',
    '#aspRoot .asp-crumbs a{color:var(--indigo);text-decoration:none}',
    '#aspRoot .asp-eyebrow{color:var(--indigo);font-weight:600;letter-spacing:.09em}',
    '#aspRoot .asp-crumbs:empty{display:none;margin:0}',
    '#aspRoot .asp-back{display:inline-flex;align-items:center;gap:4px;margin-bottom:10px;color:var(--paper-dim);font:600 12.5px var(--body);text-decoration:none;cursor:pointer;transition:color .15s}',
    '#aspRoot .asp-back:hover,#aspRoot .asp-back:focus-visible{color:var(--indigo);outline:none}',
    '#aspRoot .asp-back svg{flex-shrink:0}',
    '#aspRoot .head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:20px}',
    '#aspRoot .lead{color:var(--paper-dim);font-size:14px;margin-top:4px;max-width:70ch;white-space:pre-wrap}',
    '#aspRoot .actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '#aspRoot .toolbar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}',
    '#aspRoot .asp-drafts{display:flex;flex-direction:column;gap:8px;margin-top:12px}',
    '#aspRoot .asp-draft{display:flex;align-items:center;gap:12px;background:var(--ink-2);border:1px solid var(--line);border-radius:10px;padding:12px 16px}',
    '#aspRoot .asp-draft-info{flex:1;min-width:0}',
    '#aspRoot .asp-draft-name{font:600 14px var(--body);color:var(--paper);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#aspRoot .asp-draft-sub{font-size:12px;color:var(--paper-dim);margin-top:4px;display:flex;align-items:center;gap:6px}',
    '#aspRoot .asp-draft-acts{display:flex;gap:8px;flex-shrink:0}',
    '#aspRoot input,#aspRoot select,#aspModalBg input,#aspModalBg select,#aspModalBg textarea{font:14px var(--body);color:var(--paper);background:var(--ink-2);border:1px solid var(--line);border-radius:8px;padding:7px 10px}',
    '#aspRoot .toolbar input[type=search]{flex:1;min-width:180px}',
    // Exact-date search: the native <input type=date> (typeable AND calendar-pickable) wrapped with a
    // search icon so the whole thing reads as one polished search field, not a bare default-styled input.
    '#aspRoot .asp-datesearch{display:flex;align-items:center;background:var(--ink-2);border:1px solid var(--line);border-radius:8px;padding-right:6px;transition:border-color .15s,box-shadow .15s}',
    '#aspRoot .asp-datesearch:hover{border-color:var(--paper-faint)}',
    '#aspRoot .asp-datesearch:focus-within{border-color:var(--indigo);box-shadow:0 0 0 3px rgba(99,102,241,.16)}',
    '#aspRoot .asp-datesearch-ic{display:inline-flex;align-items:center;justify-content:center;width:30px;height:32px;border:0;background:none;color:var(--paper-faint);cursor:pointer;border-radius:6px;flex-shrink:0}',
    '#aspRoot .asp-datesearch-ic:hover{color:var(--indigo);background:rgba(99,102,241,.1)}',
    '#aspRoot .asp-datesearch-ic:focus-visible{outline:2px solid var(--indigo);outline-offset:-2px}',
    '#aspRoot .asp-datesearch input[type=date]{border:0;background:none;border-radius:0;padding:7px 6px 7px 0;color-scheme:dark light}',
    '#aspRoot .asp-datesearch input[type=date]:focus{outline:none}',
    '#aspRoot .asp-datesearch input[type=date]::-webkit-calendar-picker-indicator{cursor:pointer;opacity:.6;transition:opacity .15s;border-radius:4px}',
    '#aspRoot .asp-datesearch input[type=date]::-webkit-calendar-picker-indicator:hover{opacity:1}',
    '#aspRoot .asp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}',
    '#aspRoot .asp-card{background:var(--ink-2);border:1px solid var(--line);border-radius:18px;padding:18px}',
    '#aspRoot .asp-card h3{font-size:16px;margin-bottom:4px;word-break:break-word}',
    '#aspRoot .asp-card h3 a{color:var(--paper);text-decoration:none}#aspRoot .asp-card h3 a:hover{color:var(--indigo)}',
    '#aspRoot .desc{color:var(--paper-dim);font-size:13px;margin-bottom:10px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '#aspRoot .stats{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:10px}',
    '#aspRoot .stat .n{font:500 20px var(--display)}',
    '#aspRoot .stat .k{font:10px var(--mono);text-transform:uppercase;letter-spacing:.06em;color:var(--paper-faint)}',
    '#aspRoot .meta{font:11px var(--mono);color:var(--paper-faint);margin-bottom:10px}',
    // ── Modules board (Cards + Table) ──────────────────────────────────────────
    '#aspRoot .mb-head{align-items:flex-start;margin-bottom:18px}',
    '#aspRoot .mb-head h1{font:700 27px var(--body);letter-spacing:-.02em}',
    '#aspRoot .mb-head .lead{font-size:12.5px;line-height:1.55;max-width:58ch;margin-top:6px}',
    '#aspRoot .asp-cta{display:inline-flex;align-items:center;justify-content:center;gap:12px;height:40px;background:var(--paper);color:var(--ink-2);border-radius:8px;padding:8px 16px;flex-shrink:0}',
    '#aspRoot .asp-cta:hover{opacity:.9}',
    // Workspace totals. Four equal tiles that wrap to two, then one, on narrow screens.
    '#aspRoot .mb-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:16px}',
    '#aspRoot .mb-kpi{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--ink-2);border:1px solid var(--line);border-radius:10px;padding:14px 16px}',
    '#aspRoot .mb-kpi-k{font:10px var(--mono);text-transform:uppercase;letter-spacing:.07em;color:var(--paper-faint)}',
    '#aspRoot .mb-kpi-v{font:450 26px var(--display);color:var(--paper);margin-top:2px;letter-spacing:-.01em;display:flex;align-items:baseline;gap:6px}',
    '#aspRoot .mb-kpi-v span{font:500 11.5px var(--body);color:var(--paper-faint);letter-spacing:0}',
    '#aspRoot .mb-kpi-ic{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;flex-shrink:0}',
    '#aspRoot .mb-kpi-ic.i-ind{background:rgba(99,102,241,.12);color:var(--indigo)}',
    '#aspRoot .mb-kpi-ic.i-neu{background:var(--ink-3);color:var(--paper-dim)}',
    '#aspRoot .mb-kpi-ic.i-amb{background:rgba(217,131,36,.14);color:var(--amber)}',
    '#aspRoot .mb-kpi-ic.i-grn{background:rgba(15,157,107,.13);color:var(--green)}',
    // Toolbar: layout toggle · search · sort · environment.
    '#aspRoot .mb-bar{align-items:center;gap:10px}',
    '#aspRoot .mb-seg{display:inline-flex;gap:2px;background:rgba(99,102,241,.07);border:1px solid rgba(99,102,241,.10);border-radius:10px;padding:3px}',
    '#aspRoot .mb-seg button{border:0;background:none;font:600 12.5px var(--body);color:var(--paper-dim);padding:5px 14px;border-radius:7px;cursor:pointer}',
    '#aspRoot .mb-seg button[aria-selected=true]{background:var(--ink-2);color:var(--indigo);box-shadow:0 1px 2px rgba(25,20,15,.08)}',
    // The modules bar sits above a grid of cards, not a table, and the design draws it lighter:
    // 34px controls against the 40px the test case toolbar uses.
    '#aspRoot .mb-bar .mb-seg{padding:2px;background:var(--ink-2);border-color:var(--line)}',
    '#aspRoot .mb-bar .mb-seg button[aria-selected=true]{background:rgba(99,102,241,.16);box-shadow:none}',
    '#aspRoot .mb-bar .mb-seg button{padding:4px 13px}',
    '#aspRoot .mb-bar .mb-search{height:34px}',
    '#aspRoot .mb-bar .mb-dd-btn{height:34px}',
    '#aspRoot .mb-search{display:flex;align-items:center;gap:7px;flex:1;min-width:200px;background:var(--ink-2);border:1px solid var(--line);border-radius:10px;padding-left:11px;color:var(--paper-faint)}',
    '#aspRoot .mb-search:focus-within{border-color:var(--indigo);box-shadow:0 0 0 3px rgba(99,102,241,.14)}',
    '#aspRoot .mb-search svg{flex-shrink:0}',
    '#aspRoot .mb-search input[type=search]{flex:1;min-width:0;border:0;background:none;padding:8px 10px 8px 0}',
    '#aspRoot .mb-search input[type=search]:focus{outline:none}',
    // Both triggers are the same width so the pair reads as one control; the popup is sized to its
    // own options instead, so a long environment name is never clipped to fit the trigger.
    '#aspRoot .mb-dd,#aspModalBg .mb-dd{position:relative;flex-shrink:0}',
    '#aspRoot .mb-dd-btn,#aspModalBg .mb-dd-btn{display:flex;align-items:center;justify-content:space-between;gap:10px;width:178px;height:40px;padding:0 12px;background:var(--ink-2);border:1px solid var(--line);border-radius:8px;font:500 13px var(--body);color:var(--paper);cursor:pointer}',
    '#aspRoot .mb-dd-btn:hover,#aspModalBg .mb-dd-btn:hover{border-color:var(--paper-faint)}',
    '#aspRoot .mb-dd.open .mb-dd-btn,#aspModalBg .mb-dd.open .mb-dd-btn{border-color:var(--indigo);box-shadow:0 0 0 3px rgba(99,102,241,.14)}',
    '#aspRoot .mb-dd-btn>svg,#aspModalBg .mb-dd-btn>svg{color:var(--paper-faint);flex-shrink:0;transition:transform .15s}',
    '#aspRoot .mb-dd.open .mb-dd-btn>svg,#aspModalBg .mb-dd.open .mb-dd-btn>svg{transform:rotate(180deg)}',
    '#aspRoot .mb-dd-cur,#aspModalBg .mb-dd-cur{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#aspRoot .mb-dd-pop,#aspModalBg .mb-dd-pop{position:absolute;z-index:40;top:calc(100% + 6px);right:0;min-width:100%;width:max-content;max-width:min(340px,80vw);background:var(--ink-2);border:1px solid var(--line);border-radius:12px;box-shadow:0 14px 34px rgba(25,20,15,.16);padding:6px;animation:mbDdIn .12s ease-out}',
    '@keyframes mbDdIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}',
    '#aspRoot .mb-dd-search,#aspModalBg .mb-dd-search{display:flex;align-items:center;gap:7px;padding:0 9px;margin-bottom:4px;border:1px solid var(--line);border-radius:8px;color:var(--paper-faint)}',
    '#aspRoot .mb-dd-search:focus-within,#aspModalBg .mb-dd-search:focus-within{border-color:var(--indigo)}',
    '#aspRoot .mb-dd-search input,#aspModalBg .mb-dd-search input{flex:1;min-width:0;border:0;background:none;border-radius:0;padding:7px 0;font-size:13px}',
    '#aspRoot .mb-dd-search input:focus,#aspModalBg .mb-dd-search input:focus{outline:none}',
    '#aspRoot .mb-dd-list,#aspModalBg .mb-dd-list{max-height:264px;overflow-y:auto;display:flex;flex-direction:column;gap:1px}',
    '#aspRoot .mb-dd-opt,#aspModalBg .mb-dd-opt{display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;border:0;background:none;text-align:left;font:500 13px var(--body);color:var(--paper);padding:8px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}',
    // display:flex above outranks the browser's own [hidden]{display:none}, so a filtered-out
    // option would stay on screen without this. Filtering sets .hidden; this is what obeys it.
    '#aspRoot .mb-dd-opt[hidden],#aspModalBg .mb-dd-opt[hidden]{display:none}',
    '#aspRoot .mb-dd-opt:hover,#aspRoot .mb-dd-opt:focus-visible,#aspModalBg .mb-dd-opt:hover,#aspModalBg .mb-dd-opt:focus-visible{background:var(--ink-3);outline:none}',
    '#aspRoot .mb-dd-opt[aria-selected=true],#aspModalBg .mb-dd-opt[aria-selected=true]{color:var(--indigo);font-weight:600}',
    '#aspRoot .mb-dd-opt>svg,#aspModalBg .mb-dd-opt>svg{color:var(--indigo);flex-shrink:0}',
    '#aspRoot .mb-dd-empty,#aspModalBg .mb-dd-empty{padding:12px 10px;font-size:12.5px;color:var(--paper-faint);text-align:center}',
    // Cards.
    '#aspRoot .mb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(336px,1fr));gap:14px}',
    '#aspRoot .mb-card{display:flex;flex-direction:column;background:var(--ink-2);border:1px solid var(--line);border-top:3px solid var(--line);border-radius:10px;padding:24px;transition:box-shadow .15s,border-color .15s}',
    '#aspRoot .mb-card:hover{box-shadow:0 6px 20px rgba(25,20,15,.07)}',
    // A failing module is the one thing on this page that must be visible without reading: red edge + red glyph.
    '#aspRoot .mb-card.t-bad{border-top-color:var(--rose)}',
    '#aspRoot .mb-card-top{display:flex;align-items:flex-start;gap:10px;margin-bottom:8px}',
    '#aspRoot .mb-card-ic{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;flex-shrink:0;background:rgba(99,102,241,.12);color:var(--indigo)}',
    '#aspRoot .t-bad .mb-card-ic{background:rgba(219,39,119,.12);color:var(--rose)}',
    '#aspRoot .t-warn .mb-card-ic{background:rgba(217,131,36,.14);color:var(--amber)}',
    '#aspRoot .t-ok .mb-card-ic{background:rgba(15,157,107,.13);color:var(--green)}',
    '#aspRoot .mb-card-id{min-width:0;flex:1}',
    '#aspRoot .mb-card-id h3{font:600 15px var(--body);margin:0;word-break:break-word}',
    '#aspRoot .mb-card-id h3 a{color:var(--paper);text-decoration:none}',
    '#aspRoot .mb-card-id h3 a:hover{color:var(--indigo)}',
    '#aspRoot .mb-code{font:10.5px var(--mono);text-transform:uppercase;letter-spacing:.05em;color:var(--paper-faint);margin-top:3px}',
    '#aspRoot .mb-desc{color:var(--paper-dim);font-size:12.5px;line-height:1.5;margin:0 0 12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:calc(2 * 1.5 * 12.5px)}',
    '#aspRoot .mb-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}',
    '#aspRoot .mb-tile{background:var(--ink-3);border-radius:8px;padding:13px 12px}',
    '#aspRoot .mb-tile-k{font:9.5px var(--mono);text-transform:uppercase;letter-spacing:.07em;color:var(--paper-faint)}',
    '#aspRoot .mb-tile-v{display:flex;align-items:baseline;gap:6px;margin-top:2px;min-width:0}',
    '#aspRoot .mb-tile-v b{font:600 16px var(--body);color:var(--paper);letter-spacing:-.01em}',
    '#aspRoot .mb-tile-v span{font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    // Tone is colour only — the words next to it already say what happened.
    '#aspRoot .tn-idle{color:var(--paper-faint)}',
    '#aspRoot .tn-ok{color:var(--green)}',
    '#aspRoot .tn-warn{color:var(--amber)}',
    '#aspRoot .tn-bad{color:var(--rose)}',
    // Exactly one line, always: a long author name must not wrap and shift the footer of one card
    // out of step with the card beside it.
    '#aspRoot .mb-meta{display:grid;grid-template-columns:minmax(0,auto) minmax(0,auto);justify-content:space-between;gap:10px;font:500 10.5px var(--body);letter-spacing:.01em;color:var(--paper-faint);margin-bottom:10px}',
    '#aspRoot .mb-meta span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#aspRoot .mb-meta span:last-child{text-align:right}',
    '#aspRoot .mb-acts{display:flex;align-items:center;gap:6px;margin-top:auto;padding-top:2px}',
    '#aspRoot .mb-act{display:inline-flex;align-items:center;gap:6px;border:0;background:var(--ink-3);color:var(--paper);font:600 12px var(--body);height:32px;padding:0 13px;border-radius:8px;cursor:pointer;transition:filter .15s}',
    '#aspRoot .mb-act:hover{filter:brightness(.96)}',
    '#aspRoot .mb-act[data-edit]{background:rgba(99,102,241,.11)}',
    '#aspRoot .mb-act[data-run]{background:rgba(15,157,107,.13)}',
    '#aspRoot .mb-act[data-run] svg{color:var(--green)}',
    '#aspRoot .mb-act.is-bad{background:rgba(219,39,119,.11)}',
    '#aspRoot .mb-act.is-bad svg{color:var(--rose)}',
    '#aspRoot .mb-view{display:inline-flex;align-items:center;gap:8px;margin-left:auto;background:var(--indigo);color:#fff;font:600 12px var(--body);height:32px;padding:0 14px;border-radius:8px;text-decoration:none;white-space:nowrap}',
    '#aspRoot .mb-view:hover{background:var(--indigo-deep,var(--indigo))}',
    // Table — the same rows, one line each.
    '#aspRoot .table-wrap.mb-table{border-radius:8px}',
    // The header sits on the same tinted band the detail page's card headers use, through the
    // same token, so the two cannot drift and dark mode is handled once.
    '#aspRoot .mb-table thead tr{background:var(--td-head-bg)}',
    '#aspRoot .mb-table th{padding:11px 12px;white-space:nowrap;font:700 12px var(--body);letter-spacing:0;color:#64748B}',
    '#aspRoot .mb-table td{padding:12px;vertical-align:top}',
    '#aspRoot .mb-table .mb-td-mod{min-width:280px;width:40%}',
    '#aspRoot .mb-table .mb-row-mod{display:flex;align-items:flex-start;gap:10px}',
    '#aspRoot .mb-table .mb-desc{margin:3px 0 0;max-width:46ch}',
    '#aspRoot .mb-table .mb-code{margin-top:4px}',
    '#aspRoot .mb-cell{display:flex;flex-direction:column;gap:2px;white-space:nowrap}',
    '#aspRoot .mb-cell b{font:600 14px var(--body);color:var(--paper)}',
    // The figure takes the row's verdict, the way the design colours it. Spelled per tone because
    // '#aspRoot .mb-cell b' is (1,1,1) and a bare '.tn-ok' is (1,1,0) — it would lose. tn-idle is
    // deliberately absent: an idle figure stays black, only its caption goes grey.
    '#aspRoot .mb-cell b.tn-ok{color:var(--green)}',
    '#aspRoot .mb-cell b.tn-warn{color:var(--amber)}',
    '#aspRoot .mb-cell b.tn-bad{color:var(--rose)}',
    // Same trap for the caption: '#aspRoot .mb-cell span' is (1,1,1), so the tn- class the markup
    // has always put there was inert and every caption rendered grey.
    '#aspRoot .mb-cell span.tn-ok{color:var(--green)}',
    '#aspRoot .mb-cell span.tn-warn{color:var(--amber)}',
    '#aspRoot .mb-cell span.tn-bad{color:var(--rose)}',
    '#aspRoot .mb-cell span{font-size:11px;color:var(--paper-faint)}',
    '#aspRoot .mb-cell-act span:first-child{color:var(--paper);font-weight:500}',
    '#aspRoot .mb-table .mb-acts{padding-top:0;margin-top:0;justify-content:flex-end}',
    '#aspRoot .mb-table .mb-td-acts{text-align:right}',
    '#aspRoot .mb-table tr.t-bad .mb-card-ic{background:rgba(219,39,119,.12);color:var(--rose)}',
    '@media (max-width:760px){#aspRoot .mb-bar{align-items:stretch}#aspRoot .mb-search{order:-1;flex-basis:100%}}',
    // The AutoSims view is the page, not a card on it: drop the shell's white panel so the content
    // sits on the grey background at full width, as the design has it.
    // The shell's own page heading ("AutoSims — Critical paths…") is redundant here: this view
    // titles itself, as Modules or as the module you opened. Hidden only on this view; every other
    // one still uses the shared header, and the browser tab title is untouched.
    'body[data-view="autosims"] .content>.head{display:none}',
    '.autosims-card.asp-on{background:transparent;box-shadow:none;border-radius:0;padding:0}',
    '#aspRoot{padding:4px 2px 28px}',
    // ── Module detail ─────────────────────────────────────────────────────────
    '#aspRoot .md-head h1{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font:700 27px var(--body);letter-spacing:-.02em}',
    // A module description can be anything the author pasted in. Two lines in the header, the rest
    // on hover — otherwise one long description pushes the tabs and the whole page off the screen.
    '#aspRoot .md-head .lead{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    // Module Details keeps the whole description, but scrolls rather than stretching its panel
    // (and the chart beside it, which shares the row height).
    '#aspRoot .md-kv dd{max-height:150px;overflow-y:auto;overscroll-behavior:contain}',
    '#aspRoot .md-kv dd::-webkit-scrollbar{width:6px}',
    '#aspRoot .md-kv dd::-webkit-scrollbar-thumb{background:var(--line);border-radius:999px}',
    '#aspRoot .md-code{font:600 11px var(--mono);letter-spacing:.04em;color:var(--indigo);background:rgba(99,102,241,.11);border-radius:999px;padding:4px 10px}',
    '#aspRoot .md-btn{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 15px;border-radius:8px;border:1px solid var(--line);background:var(--ink-2);color:var(--paper);font:600 13px var(--body)}',
    '#aspRoot .md-btn:hover{border-color:var(--paper-faint)}',
    '#aspRoot .md-btn-danger{color:var(--rose);border-color:rgba(219,39,119,.28);background:rgba(219,39,119,.08)}',
    '#aspRoot .md-btn-danger:hover{border-color:var(--rose)}',
    // Tabs are pills on a card, and the open one is filled — the design leads with it.
    '#aspRoot .md-tabs{gap:4px;border-bottom:0;background:var(--ink-2);border:1px solid var(--line);border-radius:12px;padding:6px;margin-bottom:16px}',
    '#aspRoot .md-tab{display:inline-flex;align-items:center;gap:7px;border-bottom:0;border-radius:8px;padding:8px 13px;color:var(--paper-dim)}',
    '#aspRoot .md-tab svg{flex-shrink:0;opacity:.75}',
    '#aspRoot .md-tab:hover{background:var(--ink-3);color:var(--paper)}',
    '#aspRoot .md-tabs .md-tab[aria-selected=true]{background:var(--indigo);color:#fff;border-bottom-color:transparent}',
    '#aspRoot .md-tabs .md-tab[aria-selected=true] svg{opacity:1}',
    '#aspRoot .md-tabs .md-tab[aria-selected=true]:hover{background:var(--indigo);color:#fff}',
    '#aspRoot .md-tab-n{font:600 11px var(--mono);background:rgba(25,20,15,.08);border-radius:999px;padding:1px 7px}',
    // On the open tab the badge is a solid white chip with the tab's own indigo on it. A
    // translucent white left the number sitting on indigo-over-indigo, barely legible.
    '#aspRoot .md-tabs .md-tab[aria-selected=true] .md-tab-n{background:#fff;color:var(--indigo)}',
    // The four measures.
    '#aspRoot .md-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:12px;margin-bottom:14px}',
    '#aspRoot .md-kpi{background:var(--ink-2);border:1px solid var(--line);border-radius:12px;padding:15px 16px}',
    '#aspRoot .md-kpi-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}',
    '#aspRoot .md-kpi-k{font:10px var(--mono);text-transform:uppercase;letter-spacing:.07em;color:var(--paper-faint)}',
    '#aspRoot .md-kpi-ic{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;flex-shrink:0}',
    '#aspRoot .md-kpi-ic.i-ind{background:rgba(99,102,241,.12);color:var(--indigo)}',
    '#aspRoot .md-kpi-ic.i-amb{background:rgba(217,131,36,.14);color:var(--amber)}',
    '#aspRoot .md-kpi-ic.i-grn{background:rgba(15,157,107,.13);color:var(--green)}',
    '#aspRoot .md-kpi-v{display:flex;align-items:baseline;gap:7px;margin-top:6px;font:600 26px var(--body);color:var(--paper);letter-spacing:-.02em}',
    '#aspRoot .md-kpi-v span{font:500 12.5px var(--body);color:var(--paper-dim);letter-spacing:0}',
    '#aspRoot .md-kpi-s{margin-top:7px;font-size:11.5px;color:var(--paper-faint);display:flex;flex-wrap:wrap;gap:5px;align-items:baseline}',
    '#aspRoot .md-kpi-s i{color:var(--paper-faint);font-style:normal;opacity:.6}',
    // Details beside the chart.
    // Both panels take the height of the taller one, so the pair reads as one row.
    '#aspRoot .md-split{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px;align-items:stretch}',
    '#aspRoot .md-split>.md-panel{display:flex;flex-direction:column}',
    '#aspRoot .md-chart{display:flex;flex-direction:column;justify-content:space-between;gap:13px;flex:1}',
    '#aspRoot .md-panel{background:var(--ink-2);border:1px solid var(--line);border-radius:12px;padding:18px}',
    '#aspRoot .md-panel h3{display:flex;align-items:center;gap:8px;font:600 14px var(--body);color:var(--paper);margin-bottom:14px}',
    '#aspRoot .md-panel h3 svg{color:var(--indigo);flex-shrink:0}',
    '#aspRoot .md-tag{margin-left:auto;font:10px var(--mono);text-transform:uppercase;letter-spacing:.06em;color:var(--paper-faint);font-weight:400}',
    '#aspRoot .md-who{font:11px var(--mono);background:var(--ink-3);border-radius:6px;padding:2px 7px;color:var(--paper-dim)}',
    // ── Test Cases Pass Percentage: one row per group, its own pass rate as a bar ─────────
    '#aspRoot .md-prows-mid{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:0}',
    '#aspRoot .md-prows{list-style:none;margin:0;padding:0;flex:0 0 auto;display:flex;flex-direction:column;--md-prow-gap:14px;gap:var(--md-prow-gap);--md-prow-h:45px;max-height:calc(var(--md-prow-h) * 4 - var(--md-prow-gap));overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}',
    '#aspRoot .md-prows::-webkit-scrollbar{width:0;height:0}',
    '#aspRoot .md-prow{flex:0 0 auto}',
    '#aspRoot .md-prow-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:6px}',
    '#aspRoot .md-prow-l{display:inline-flex;align-items:center;gap:5px;border:0;background:none;padding:0;font:600 13px var(--body);color:var(--paper);cursor:default;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#aspRoot .md-prow-l.is-go{cursor:pointer}',
    '#aspRoot .md-prow-l.is-go:hover{color:var(--indigo)}',
    '#aspRoot .md-prow-l svg{color:var(--paper-faint);flex-shrink:0}',
    '#aspRoot .md-prow-l.is-go:hover svg{color:var(--indigo)}',
    '#aspRoot .md-prow-meta{display:flex;align-items:baseline;gap:8px;flex-shrink:0;font:500 12.5px var(--body);color:var(--paper-faint)}',
    '#aspRoot .md-prow-n{font:600 13px var(--body);color:var(--paper)}',
    '#aspRoot .md-prow-pct b{font:600 13px var(--body);color:var(--paper)}',
    '#aspRoot .md-prow-bar{height:8px;border-radius:999px;background:var(--ink-3);overflow:hidden}',
    '#aspRoot .md-prow-bar i{display:block;height:100%;border-radius:999px;min-width:2px;transition:width .3s}',
    '#aspRoot .md-prow-bar i.p0{background:var(--indigo)}',
    '#aspRoot .md-prow-bar i.p1{background:var(--amber)}',
    '#aspRoot .md-prow-bar i.p2{background:var(--green)}',
    '#aspRoot .md-prow-bar i.p3{background:#475569}',
    // A category that has its own tab is a link to it; AutoSims has none, so it stays plain text.
    '#aspRoot .md-asset-l{display:inline-flex;align-items:center;gap:6px;border:0;background:none;padding:0;cursor:pointer;font:500 12.5px var(--body);color:var(--paper)}',
    '#aspRoot .md-asset-l svg{color:var(--paper-faint);transition:transform .15s,color .15s}',
    '#aspRoot .md-asset-l:hover{color:var(--indigo)}',
    '#aspRoot .md-asset-l:hover svg{color:var(--indigo);transform:translateX(2px)}',
    '#aspRoot .md-asset-l.is-flat{cursor:default;color:var(--paper)}',
    // Details: an icon beside each label, values in their own column.
    // Labels sit at the top of their row: a multi-line description must not drag its label to the middle.
    '#aspRoot .md-kv{gap:14px 18px;align-items:start}',
    '#aspRoot .md-kv dt{display:flex;align-items:center;gap:7px;align-self:start}',
    '#aspRoot .md-kv dd{color:var(--paper);line-height:1.55}',
    '#aspRoot .md-kv dd .md-desc-p{margin:0 0 8px}',
    '#aspRoot .md-kv dd .md-desc-p:last-child{margin-bottom:0}',
    '#aspRoot .md-kv dd .md-desc-list{margin:0 0 8px;padding-left:18px}',
    '#aspRoot .md-kv dd .md-desc-list:last-child{margin-bottom:0}',
    '#aspRoot .md-kv dd .md-desc-list li{margin-bottom:2px}',
    '#aspRoot .md-kv dt svg{color:var(--paper-faint);flex-shrink:0}',
    // ── Groups & Test Cases: grouped sections vs one flat table ───────────────
    // Everything for this tab lives in one card: the controls and the list they act on.
    '#aspRoot .tc-panel{padding:16px}',
    '#aspRoot .tc-menu{position:relative;display:inline-flex}',
    '#aspRoot .tc-menu-pop{position:absolute;z-index:30;top:calc(100% + 4px);right:0;min-width:172px;background:var(--ink-2);border:1px solid var(--line);border-radius:10px;box-shadow:0 12px 30px rgba(25,20,15,.16);padding:5px}',
    // Opens upward when there is no room below: the pop keeps its right edge, swaps which
    // edge of the trigger it hangs from.
    '#aspRoot .tc-menu-pop.drop-up{top:auto;bottom:calc(100% + 4px)}',
    '#aspRoot .tc-menu-pop[hidden]{display:none}',
    '#aspRoot .tc-menu-pop button{display:flex;align-items:center;gap:9px;width:100%;border:0;background:none;text-align:left;font:500 13px var(--body);color:var(--paper);padding:8px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}',
    '#aspRoot .tc-menu-pop button:hover,#aspRoot .tc-menu-pop button:focus-visible{background:var(--ink-3);outline:none}',
    '#aspRoot .tc-menu-pop button svg{color:var(--paper-faint);flex-shrink:0}',
    '#aspRoot .tc-menu-pop button.is-bad{color:var(--rose)}',
    '#aspRoot .tc-menu-pop button.is-bad svg{color:var(--rose)}',
    // The pale fill marks an open BARE-GLYPH trigger (a row's ⋮). A trigger that is a .btn
    // already has a fill of its own, and this would wash it out: on the New Test case CTA that
    // means white text on near-white, i.e. an invisible label. Excluded by shape, not out-
    // specified, so no future rule can start the fight again. The toolbar's ghost ⋮ is a .btn
    // too and sets its own open fill below.
    '#aspRoot .tc-menu.open .tc-menu-btn:not(.btn){background:var(--ink-3)}',
    '#aspRoot .md-newtc.open .tc-menu-btn.asp-cta{background:var(--paper);color:var(--ink-2)}',
    '#aspRoot .md-newtc .tc-menu-btn svg:last-child{margin-left:-2px;transition:transform .15s}',
    '#aspRoot .md-newtc.open .tc-menu-btn svg:last-child{transform:rotate(180deg)}',
    '#aspRoot .md-newtc .tc-menu-pop{min-width:100%}',
    '#aspRoot .tc-addmenu .tc-menu-btn svg:last-child{margin-left:-2px;color:var(--paper-faint);transition:transform .15s}',
    '#aspRoot .tc-addmenu.open .tc-menu-btn svg:last-child{transform:rotate(180deg)}',
    // The overflow menu on the toolbar: the same popup as a row's, but holding labelled controls.
    '#aspRoot .tc-filters{min-width:238px;padding:10px}',
    '#aspRoot .tc-f{display:flex;flex-direction:column;gap:5px;margin-bottom:10px}',
    '#aspRoot .tc-f>span{font:10px var(--mono);text-transform:uppercase;letter-spacing:.07em;color:var(--paper-faint)}',
    '#aspRoot .tc-f select,#aspRoot .tc-f .asp-datesearch{width:100%}',
    '#aspRoot .tc-f-sep{height:1px;background:var(--line);margin:4px 0 8px}',
    '#aspRoot .tc-filters>button[role=menuitem]{display:flex;align-items:center;gap:9px;width:100%;border:0;background:none;text-align:left;font:500 13px var(--body);color:var(--paper);padding:8px 10px;border-radius:7px;cursor:pointer}',
    '#aspRoot .tc-filters>button[role=menuitem]:hover{background:var(--ink-3)}',
    // The toolbar's date control is a plain field, not the wide search-styled one it is in a menu.
    '#aspRoot .tc-bar .asp-datesearch{flex-shrink:0}',
    '#aspRoot .tc-bar{align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap}',
    // A FIXED width, not flex: Grouped View carries an extra "Collapse all" button, so a flexible
    // search would be ~115px narrower there than in Flat Table View. It is the one control people
    // compare between the two views, so it is the one that is pinned.
    // Fixed, not flexible: the search box must be the SAME width in both views, and a flexible
    // one could never be — the two views hold a different number of controls beside it.
    '#aspRoot .tc-bar input[type=search]{flex:0 0 248px;min-width:0}',
    // The dropdowns take up whatever is left, so the difference between the two views lands on
    // them rather than as a gap at the end of the bar.
    '#aspRoot .tc-bar .mb-dd .mb-dd-btn{width:100%}',
    '#aspRoot .tc-bar>select{flex:0 1 auto;min-width:0;max-width:150px}',
    // The toggle yields its padding so the four controls after it can be equal on one row.
    // Its labels stay whole; only the slack around them goes.
    '#aspRoot .tc-bar .mb-seg{flex:0 1 auto;min-width:0}',
    '#aspRoot .tc-bar .mb-seg button{padding-left:10px;padding-right:10px}',
    '#aspRoot .tc-bar .btn{flex-shrink:0;white-space:nowrap}',
    // Every control after the search box and the layout toggle is one equal division of the
    // space left over: both dropdowns, the date field and Collapse all. Identical flex and
    // identical min-width is what makes them equal rather than merely flexible — and this
    // block must sit AFTER .tc-bar .btn above, which pins flex-shrink:0 at equal specificity.
    // Equal widths, and a cap: the bar wraps on a narrow screen, and without a max-width the
    // one control that wraps is the only flex item on its row and stretches the full width.
    // Wrapping is decided on the flex BASIS, not the shrunk width, so a basis of 120 pushed the
    // ⋮ onto a line of its own at 1440 even though the row had room once everything shrank.
    '#aspRoot .tc-bar>.mb-dd,#aspRoot .tc-bar>.tc-date,#aspRoot .tc-bar>.btn{flex:1 1 98px;min-width:92px;max-width:280px;height:40px}',
    '#aspRoot .tc-bar>.btn{justify-content:center;text-align:center;overflow:hidden;padding:0 10px}',
    // The date field is a shell around its button; the button has to fill it or the field
    // would be the right width with the wrong-sized control inside it.
    '#aspRoot .tc-bar>.tc-date .tc-date-btn{width:100%;justify-content:center}',
    // Our own date field and month grid: an <input type=date> opens the OS picker, which no
    // stylesheet can reach, so it always looks like a different product than the page around it.
    '#aspRoot .tc-date{position:relative;display:inline-flex;flex-shrink:0}',
    '#aspRoot .tc-date-btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 12px;background:var(--ink-2);border:1px solid var(--line);border-radius:8px;font:500 13px var(--body);color:var(--paper);cursor:pointer;white-space:nowrap;overflow:hidden}',
    // A From\u2013To range easily outgrows the width every other filter on this bar is held to.
    // Without this, the label never grows the button itself (max-width already caps that) \u2014
    // it just paints straight past the button's own edge and over whatever sits to its right.
    '#aspRoot .tc-date-l{min-width:0;overflow:hidden;text-overflow:ellipsis}',
    '#aspRoot .tc-date-btn:hover{border-color:var(--paper-faint)}',
    '#aspRoot .tc-date.open .tc-date-btn{border-color:var(--indigo);box-shadow:0 0 0 3px rgba(99,102,241,.14)}',
    '#aspRoot .tc-date-btn>svg{color:var(--paper-faint);flex-shrink:0}',
    '#aspRoot .tc-date.is-set .tc-date-btn{border-color:var(--indigo);color:var(--indigo)}',
    '#aspRoot .tc-date.is-set .tc-date-btn>svg{color:var(--indigo)}',
    '#aspRoot .tc-more-menu{position:relative;display:inline-flex;flex-shrink:0}',
    '#aspRoot .tc-more-menu .tc-menu-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 11px}',
    '#aspRoot .tc-more-menu.open .tc-menu-btn{background:var(--ink-3);border-color:var(--paper-faint)}',
    // The filter bar IS the selection bar, minus the sticky footer position: same black pill,
    // same white pills, same filled-indigo for the one in effect.
    '#aspRoot .tc-cal{padding:12px;width:266px}',
    // From/To: which end of the range the next day you click sets. Picking From first and
    // leaving To empty advances here automatically; re-clicking a chip switches it back.
    '#aspRoot .tc-cal-range{display:flex;gap:6px;margin-bottom:10px}',
    '#aspRoot .tc-cal-chip{flex:1;min-width:0;display:flex;align-items:stretch;background:var(--ink-3);border:1px solid var(--line);border-radius:7px}',
    '#aspRoot .tc-cal-chip.is-active{border-color:var(--indigo);box-shadow:0 0 0 2px rgba(99,102,241,.16)}',
    // .tc-cal-chip-b/-x are both <button>s inside .tc-menu-pop, which already styles EVERY button
    // in here for its menu-item rows (width:100%, gap:9px, padding:8px 10px) at one class + one
    // type \u2014 higher specificity than a single class alone, so these two lost that fight and
    // rendered at the menu row's box model instead of their own. The extra .tc-cal ancestor class
    // is what actually wins it (same fix as .tc-cal .tc-cal-r for the same kind of collision).
    '#aspRoot .tc-cal .tc-cal-chip-b{flex:1;min-width:0;width:auto;display:flex;flex-direction:column;gap:1px;border:0;background:none;padding:5px 8px;text-align:left;cursor:pointer}',
    '#aspRoot .tc-cal-chip-l{font:600 10px var(--mono);text-transform:uppercase;letter-spacing:.04em;color:var(--paper-faint)}',
    '#aspRoot .tc-cal-chip-v{font:500 12.5px var(--body);color:var(--paper);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#aspRoot .tc-cal .tc-cal-chip-x{flex:0 0 auto;width:auto;border:0;background:none;padding:0 7px;color:var(--paper-faint);cursor:pointer;display:flex;align-items:center}',
    '#aspRoot .tc-cal .tc-cal-chip-x:hover{color:var(--paper)}',
    '#aspRoot .tc-cal-head{display:flex;align-items:center;gap:4px;margin-bottom:8px}',
    '#aspRoot .tc-cal-head b{flex:1;font:600 13px var(--body);color:var(--paper);white-space:nowrap}',
    '#aspRoot .tc-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}',
    '#aspRoot .tc-cal-dow{display:flex;align-items:center;justify-content:center;height:26px;font:10px var(--mono);text-transform:uppercase;color:var(--paper-faint)}',
    '#aspRoot .tc-cal-d,#aspRoot .tc-cal-out{display:flex;align-items:center;justify-content:center;height:30px;border:0;background:none;border-radius:7px;font:500 12.5px var(--body);color:var(--paper)}',
    '#aspRoot .tc-cal-d{cursor:pointer}',
    '#aspRoot .tc-cal-d:hover:not(:disabled){background:var(--ink-3)}',
    '#aspRoot .tc-cal-d:disabled{color:var(--paper-faint);opacity:.45;cursor:default}',
    '#aspRoot .tc-cal-d.is-today{box-shadow:inset 0 0 0 1px var(--line);font-weight:700}',
    // A day BETWEEN the two ends reads as part of the range without competing with them for
    // attention \u2014 From/To stay the only two fully filled cells in the grid.
    '#aspRoot .tc-cal-d.is-in-range{background:rgba(99,102,241,.14);border-radius:0}',
    '#aspRoot .tc-cal-d.is-from,#aspRoot .tc-cal-d.is-to{background:var(--indigo);color:#fff;font-weight:700}',
    '#aspRoot .tc-cal-d.is-from:hover,#aspRoot .tc-cal-d.is-to:hover{background:var(--indigo)}',
    '#aspRoot .tc-cal-out{color:var(--paper-faint);opacity:.4}',
    '#aspRoot .tc-cal-foot{display:flex;justify-content:space-between;margin-top:10px;padding-top:9px;border-top:1px solid var(--line)}',
    '#aspRoot .tc-cal-foot button{border:0;background:none;padding:2px 4px;font:600 12.5px var(--body);color:var(--indigo);cursor:pointer}',
    '#aspRoot .tc-cal-foot button:hover{text-decoration:underline}',
    // The filter menu holds dropdowns now, so its rows stack label over control.
    '#aspRoot .tc-f .mb-dd,#aspRoot .tc-f .mb-dd-btn{width:100%}',
    '#aspRoot .tc-bar input[type=date]{min-width:0;width:118px}',
    // Below this the row genuinely cannot hold seven controls: let it wrap rather than clip them.
    // Wrapping is driven by what actually fits, not by a guessed viewport breakpoint: the bar is
    // narrower than the window. On a phone the search takes the whole first line.
    '@media (max-width:620px){#aspRoot .tc-bar input[type=search]{flex:1 1 100%}}',
    '#aspRoot .tc-seg{flex-shrink:0}',
    '#aspRoot .tc-seg button{display:inline-flex;align-items:center;gap:7px}',
    '#aspRoot .tc-seg button svg{flex-shrink:0;opacity:.8}',
    '#aspRoot .tc-seg button[aria-selected=true] svg{opacity:1}',
    '#aspRoot .tc-group{border:1px solid var(--line);border-radius:12px;background:var(--ink-2);margin-bottom:12px;overflow:hidden}',
    // overflow:hidden above rounds the table's corners to the section's; it also clips any open
    // menu inside. bindTcMenus lifts it for exactly as long as one is open.
    '#aspRoot .tc-group.menu-open{overflow:visible}',
    '#aspRoot .tc-group-bar{display:flex;align-items:center;background:var(--ink-3)}',
    '#aspRoot .tc-group-bar:hover{background:rgba(99,102,241,.07)}',
    '#aspRoot .tc-group-head{display:flex;align-items:center;gap:10px;flex:1;min-width:0;border:0;background:none;padding:12px 16px;cursor:pointer;font:inherit;text-align:left}',
    '#aspRoot .tc-group-acts{display:flex;align-items:center;gap:6px;padding-right:12px;flex-shrink:0;margin-left:auto}',
    '#aspRoot .tc-group-spacer{width:32px;height:32px;flex-shrink:0}',
    '#aspRoot .tc-group-head>svg{color:var(--paper-faint);flex-shrink:0;transition:transform .15s}',
    '#aspRoot .tc-group.is-shut .tc-group-head>svg{transform:rotate(-90deg)}',
    '#aspRoot .tc-group-n{font:600 13.5px var(--body);color:var(--paper)}',
    '#aspRoot .tc-group-s{font:11.5px var(--mono);color:var(--paper-faint)}',
    '#aspRoot .tc-group .table-wrap{border:0;border-radius:0;border-top:1px solid var(--line)}',
    '#aspRoot .tc-more{padding:10px 16px;border-top:1px solid var(--line);font-size:12.5px;color:var(--paper-faint)}',
    '#aspRoot .tc-more-go{border:0;background:none;padding:0;font:600 12.5px var(--body);color:var(--indigo);cursor:pointer}',
    '#aspRoot .tc-more-go:hover{text-decoration:underline}',
    // Selection: a narrow checkbox column, a tinted row, and a bar that only appears when it has
    // something to act on.
    '#aspRoot .tc-ck{width:34px;padding-right:0}',
    '#aspRoot .tc-ck input{width:15px;height:15px;accent-color:var(--indigo);cursor:pointer;margin:0}',
    '#aspRoot tr.is-sel>td{background:rgba(99,102,241,.07)}',
    '#aspRoot tr.is-sel .asp-tcname a{color:var(--indigo)}',
    '#aspRoot .tc-selbar{position:sticky;bottom:12px;z-index:25;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:14px auto 0;width:fit-content;max-width:100%;background:var(--paper);color:var(--ink-2);border-radius:999px;padding:8px 10px 8px 16px;box-shadow:0 10px 30px rgba(25,20,15,.28)}',
    '#aspRoot .tc-selbar-n{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;border-radius:999px;background:var(--indigo);color:#fff;font:600 12px var(--mono)}',
    '#aspRoot .tc-selbar-t{font:600 12.5px var(--body);white-space:nowrap}',
    '#aspRoot .tc-selbar-x{border:0;background:none;color:var(--ink-2);opacity:.7;font:500 12.5px var(--body);text-decoration:underline;cursor:pointer;padding:0 2px}',
    '#aspRoot .tc-selbar-x:hover{opacity:1}',
    '#aspRoot .tc-selbar-sep{width:1px;height:18px;background:rgba(255,255,255,.22);margin:0 2px}',
    '#aspRoot .tc-selbar button:not(.tc-selbar-x){display:inline-flex;align-items:center;gap:7px;border:0;background:rgba(255,255,255,.10);color:var(--ink-2);font:600 12.5px var(--body);padding:7px 12px;border-radius:999px;cursor:pointer;white-space:nowrap}',
    '#aspRoot .tc-selbar button:not(.tc-selbar-x):hover{background:var(--indigo);color:#fff}',
    '#aspRoot .tc-selbar button svg{opacity:.85}',
    '#aspRoot .tc-selbar button.is-bad{color:var(--rose)}',
    '#aspRoot .tc-selbar button.is-bad:hover{background:var(--rose);color:#fff}',
    // The one filled action on the bar, as the design has it.
    '#aspRoot .tc-selbar button.tc-selbar-go{background:var(--indigo);color:#fff}',
    '#aspRoot .tc-selbar button.tc-selbar-go:hover{background:var(--indigo);filter:brightness(1.1)}',
    '#aspRoot .tc-selbar button.tc-selbar-go svg{opacity:1;fill:currentColor}',
    '#aspRoot .tc-selbar button[disabled]{opacity:.6;cursor:default}',
    '[data-theme="dark"] #aspRoot .tc-selbar{color:var(--ink)}',
    '[data-theme="dark"] #aspRoot .tc-selbar button:not(.tc-selbar-x){color:var(--ink)}',
    '[data-theme="dark"] #aspRoot .tc-selbar button.is-bad{color:var(--rose)}',
    '[data-theme="dark"] #aspRoot .tc-selbar button.tc-selbar-go{color:#fff}',
    // "+ Add test case" sits with the group's own actions.
    '#aspRoot .tc-group-acts .btn-sm{padding:5px 11px;font-size:12px}',
    // The two section buttons are one button, twice: same white card, same border, same weight.
    // The design distinguishes them by glyph alone, so the styling must not reintroduce a
    // difference the design does not make.
    '#aspRoot .tc-gbtn{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 14px;border-radius:10px;border:1px solid var(--line);background:var(--ink-2);color:var(--paper);font:600 13px var(--body);cursor:pointer;white-space:nowrap}',
    '#aspRoot .tc-gbtn:hover{border-color:var(--paper-faint)}',
    '#aspRoot .tc-gbtn svg{flex-shrink:0}',
    // mbSvg draws stroke-only; the design's play triangle is solid, so fill it here.
    '#aspRoot .tc-run svg{color:var(--indigo);fill:currentColor}',
    // ── the test case list's cells ────────────────────────────────────────────────────────
    '#aspRoot .tc-table td{vertical-align:top;padding-top:12px;padding-bottom:12px}',
    // Name, category and the AI badge share a line and wrap together; the ID sits under them.
    '#aspRoot .tc-name-row{display:flex;align-items:center;flex-wrap:wrap;gap:7px}',
    '#aspRoot .tc-c-name{min-width:230px;max-width:360px}',
    '#aspRoot .tc-name-row a{font-weight:600}',
    // One quiet meta line under the name: id, category, AI. Small and low-contrast, so it
    // labels the name rather than competing with it.
    '#aspRoot .tc-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:5px}',
    '#aspRoot .tc-code{font:600 10.5px var(--mono);color:var(--paper-faint);letter-spacing:.04em}',
    '#aspRoot .tc-cat{font:600 9.5px var(--mono);letter-spacing:.06em;text-transform:uppercase;border-radius:4px;padding:2px 6px;white-space:nowrap}',
    // PLACEHOLDER PALETTE — one tint per category so they are told apart at a glance. Swap these
    // four for the Figma's own values when they arrive; nothing else needs to change.
    '#aspRoot .tc-cat-functional{background:rgba(25,20,15,.07);color:var(--paper-dim)}',
    '#aspRoot .tc-cat-smoke{background:rgba(217,119,6,.12);color:#b45309}',
    '#aspRoot .tc-cat-regression{background:rgba(99,102,241,.12);color:var(--indigo)}',
    '#aspRoot .tc-cat-api{background:rgba(13,148,136,.12);color:#0f766e}',
    // The solid gradient badge is right on the detail page's headline, but in a row of quiet
    // meta it shouted over the category chip beside it. Same geometry as that chip here.
    '#aspRoot .tc-meta .asp-ai{font:600 9.5px var(--mono);letter-spacing:.06em;padding:2px 6px;border-radius:4px;background:rgba(139,92,246,.13);color:#7c3aed;gap:2px}',
    '#aspRoot .tc-c-url{max-width:300px}',
    '#aspRoot .tc-c-url .asp-url{font:12px var(--mono);color:var(--paper);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#aspRoot .tc-env{font-size:11px;color:var(--paper-faint);margin-top:4px}',
    '#aspRoot .tc-cred{display:flex;align-items:flex-start;gap:6px;font-size:12.5px;color:var(--paper);max-width:190px}',
    '#aspRoot .tc-cred svg{color:var(--paper-faint);flex-shrink:0;margin-top:2px}',
    '#aspRoot .tc-cred i{font-style:normal;color:var(--paper-faint);font-size:11.5px}',
    '#aspRoot .tc-cred-none{color:var(--paper)}',
    // Pass rate: the number, then the bar it describes, then the runs it is out of.
    '#aspRoot .tc-rate{min-width:112px}',
    '#aspRoot .tc-rate-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px}',
    '#aspRoot .tc-rate-n{font:600 12.5px var(--body)}',
    '#aspRoot .tc-rate-bar{height:5px;border-radius:999px;background:var(--line);margin:6px 0 0;overflow:hidden}',
    '#aspRoot .tc-rate-bar i{display:block;height:100%;border-radius:999px;background:currentColor}',
    '#aspRoot .tc-rate-runs{font:10.5px var(--mono);color:var(--paper-faint)}',
    '#aspRoot .tcr-good{color:var(--green)}',
    '#aspRoot .tcr-warn{color:var(--amber)}',
    '#aspRoot .tcr-bad{color:var(--rose)}',
    // "Never run" is not 0%: it gets words, not a bar sitting empty at zero.
    '#aspRoot .tc-rate-none{font-size:12px;color:var(--paper)}',
    // The flat view's Group picker sized itself to its longest group name and pushed the row
    // menu off the right edge. Capped, with the full name still on hover via the option list.
    '#aspRoot .tc-gchip{display:inline-flex;align-items:center;gap:6px;max-width:170px;padding:4px 9px;border-radius:7px;background:rgba(99,102,241,.10);color:var(--indigo);font:600 12px var(--body)}',
    '#aspRoot .tc-gchip>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#aspRoot .tc-gchip svg{flex-shrink:0;opacity:.8}',
    '#aspRoot .tc-gchip-none{background:rgba(25,20,15,.06);color:var(--paper-dim)}',
    '#aspRoot .tc-actions-h{text-align:right}',
    '#aspRoot .tc-run-acts{display:flex;align-items:center;justify-content:flex-end;gap:4px}',
    '#aspRoot .tc-lastrun{font-size:11.5px;color:var(--paper-faint);white-space:nowrap;margin-right:2px}',
    '#aspRoot .tc-play{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:0;border-radius:7px;background:none;color:var(--paper-dim);cursor:pointer;flex-shrink:0}',
    '#aspRoot .tc-play:hover{background:rgba(99,102,241,.12);color:var(--indigo)}',
    '#aspRoot .asp-pill.hist-ok{background:rgba(15,157,107,.14);color:var(--green)}',
    '#aspRoot .asp-pill.hist-warn{background:rgba(217,131,36,.14);color:var(--amber)}',
    '#aspRoot .asp-pill.hist-bad{background:rgba(219,39,119,.12);color:var(--rose)}',
    '#aspRoot .asp-pill.hist-idle{background:var(--ink-3);color:var(--paper-dim)}',
    // ── Test case detail ──────────────────────────────────────────────────────
    // Everything below the header is one white card, as the design has it: breadcrumb, title
    // and buttons stay on the page background above it.
    // Every card header is a tinted band a shade cooler than the warm page background, which is
    // what tells it apart from the white rows under it. Its own token: in dark mode the band has
    // to go the other way, and a hard-coded light grey would be a white stripe there.
    ':root{--td-head-bg:#f1f5f9}',
    '[data-theme="dark"]{--td-head-bg:var(--ink-3)}',
    '#aspRoot .td-well{background:var(--ink-2);border:1px solid var(--line);border-radius:14px;padding:16px}',
    '#aspRoot .td-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;margin-bottom:16px}',
    '@media (max-width:860px){#aspRoot .td-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '#aspRoot .td-kpi{padding:16px 18px;background:var(--ink-3)}',
    '#aspRoot .td-kpi-n{font:500 26px var(--display);color:var(--paper);line-height:1.1}',
    '#aspRoot .td-kpi-k{font:10px var(--mono);text-transform:uppercase;letter-spacing:.07em;color:var(--paper-faint);margin-top:6px}',
    '#aspRoot .td-hist{margin-bottom:0}',
    '#aspRoot .td-hist .table-wrap{border:0;border-radius:0}',
    '#aspRoot .td-hist thead tr{background:var(--td-head-bg)}',
    '#aspRoot .td-hist th{border-bottom:1px solid var(--line);padding:13px 14px}',
    '#aspRoot .td-hist td{padding:14px}',
    '#aspRoot .td-head{align-items:center;margin-bottom:16px}',
    '#aspRoot .td-head h1{display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap}',
    '#aspRoot .td-acts{gap:8px}',
    // One button, four times. Run is the only filled one, as the design has it.
    '#aspRoot .td-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;padding:0 14px;border-radius:9px;border:1px solid var(--line);background:var(--ink-2);color:var(--paper);font:600 13px var(--body);cursor:pointer;white-space:nowrap;text-decoration:none}',
    '#aspRoot .td-btn:hover{border-color:var(--paper-faint)}',
    '#aspRoot .td-btn svg{flex-shrink:0}',
    '#aspRoot .td-btn-go{background:var(--indigo);border-color:var(--indigo);color:#fff}',
    '#aspRoot .td-btn-go:hover{background:var(--indigo);border-color:var(--indigo);filter:brightness(1.07)}',
    '#aspRoot .td-btn-go svg{fill:currentColor}',
    '#aspRoot .td-btn-sm{height:30px;padding:0 10px;font-size:12px;border-radius:7px}',
    '#aspRoot .td-btn-sm.is-ok{border-color:var(--green);color:var(--green)}',
    '#aspRoot .td-btn-wide{width:100%;margin-top:10px}',
    // Steps beside configuration. The steps list is the long column, so it takes the slack.
    '#aspRoot .td-split{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(300px,1fr);gap:16px;align-items:start;margin-top:16px}',
    '@media (max-width:1000px){#aspRoot .td-split{grid-template-columns:minmax(0,1fr)}}',
    '#aspRoot .td-side{display:flex;flex-direction:column;gap:16px;min-width:0}',
    '#aspRoot .td-card{padding:0;overflow:hidden}',
    '#aspRoot .td-card-h{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line);background:var(--td-head-bg)}',
    '#aspRoot .td-card-h h3{font:700 12px var(--body);text-transform:uppercase;letter-spacing:.04em;color:#64748B;margin:0}',
    '#aspRoot .td-card-h .td-btn{margin-left:auto}',
    '#aspRoot .td-chip{font:600 10.5px var(--mono);color:var(--indigo);background:rgba(99,102,241,.11);border-radius:999px;padding:2px 8px}',
    // Each step is its own numbered line; the circle keeps the number out of the text.
    '#aspRoot .td-steps-l{list-style:none;margin:0;padding:8px 16px 14px}',
    '#aspRoot .td-steps-l li{display:flex;align-items:flex-start;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)}',
    '#aspRoot .td-steps-l li:last-child{border-bottom:0}',
    '#aspRoot .td-step-n{flex:0 0 22px;height:22px;border-radius:50%;background:var(--ink-3);border:1px solid var(--line);display:inline-flex;align-items:center;justify-content:center;font:600 10.5px var(--mono);color:var(--paper-dim);margin-top:1px}',
    '#aspRoot .td-step-t{font-size:13px;line-height:1.5;color:var(--paper)}',
    '#aspRoot .td-steps .empty{margin:16px}',
    // Configuration: label left, value right, one row per line.
    '#aspRoot .td-rows{padding:2px 16px 8px}',
    '#aspRoot .td-row{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:1px solid var(--line)}',
    '#aspRoot .td-row:last-child{border-bottom:0}',
    '#aspRoot .td-k{flex:0 0 auto;font:10px var(--mono);text-transform:uppercase;letter-spacing:.06em;color:var(--paper-faint);padding-top:3px}',
    '#aspRoot .td-v{flex:1 1 auto;min-width:0;text-align:right;font-size:13px;color:var(--paper);display:flex;flex-direction:column;align-items:flex-end;gap:2px}',
    '#aspRoot .td-v a{color:var(--indigo);display:inline-flex;align-items:center;gap:5px;word-break:break-all}',
    '#aspRoot .td-v select{max-width:170px}',
    '#aspRoot .td-sub{font-size:11.5px;color:var(--paper-faint)}',
    '#aspRoot .td-muted{color:var(--paper-faint)}',
    '#aspRoot .td-warn{color:var(--amber)}',
    '#aspRoot .td-bad{color:var(--rose)}',
    '#aspRoot .td-wrap{text-align:right;line-height:1.5;white-space:pre-wrap}',
    '#aspRoot .td-param{display:flex;flex-direction:column;align-items:flex-end}',
    '#aspRoot .td-param code{font:600 11px var(--mono);color:var(--indigo);background:rgba(99,102,241,.11);border-radius:4px;padding:2px 6px}',
    '#aspRoot .td-link{border:0;background:none;color:var(--indigo);font:600 13px var(--body);cursor:pointer;padding:0}',
    '#aspRoot .td-runner-p{font-size:12.5px;color:var(--paper-dim);line-height:1.5;margin:14px 16px 0}',
    '#aspRoot .td-runner-note{font-size:12px;color:var(--paper-faint);margin:8px 16px 0}',
    '#aspRoot .td-card .td-btn-wide{width:calc(100% - 32px);margin:10px 16px}',
    '#aspRoot .td-menu .tc-menu-pop{right:0;left:auto}',
    // ── Credentials panel ─────────────────────────────────────────────────────
    '#aspRoot .cr-panel{padding:18px 18px 8px}',
    // Title block and controls sit on one line and stay bottom-aligned, so the 40px filters
    // line up with the note rather than floating above it.
    '#aspRoot .cr-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:14px}',
    '#aspRoot .cr-head-l{min-width:0}',
    '#aspRoot .cr-head h3{margin-bottom:5px}',
    '#aspRoot .cr-n{font:600 11px var(--mono);color:var(--indigo);background:rgba(99,102,241,.11);border-radius:999px;padding:2px 8px}',
    // One line of policy, two clauses, a dot between them. It no longer wraps mid-sentence
    // around a link, because the link is no longer in it.
    // Deliberately NOT a flex row: flex makes every text run its own item, so the gap lands
    // between "Shared" and the word after it and the sentence reads broken.
    '#aspRoot .cr-note{font-size:12.5px;color:var(--paper-dim);margin:0}',
    '#aspRoot .cr-note b{font-weight:600;color:var(--paper)}',
    '#aspRoot .cr-sep{display:inline-block;width:3px;height:3px;border-radius:50%;background:var(--paper-faint);margin:0 8px;vertical-align:middle}',
    '#aspRoot .cr-filters{display:flex;align-items:center;gap:10px;flex-wrap:wrap;flex-shrink:0}',
    // The action reads as an action: same height as the filters beside it, indigo, not prose.
    '#aspRoot .cr-verify{display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 14px;border-radius:8px;border:1px solid rgba(99,102,241,.28);background:rgba(99,102,241,.08);color:var(--indigo);font:600 13px var(--body);text-decoration:none;white-space:nowrap}',
    '#aspRoot .cr-verify:hover{border-color:var(--indigo);background:rgba(99,102,241,.14)}',
    '#aspRoot .cr-locked{display:flex;align-items:center;gap:8px;margin-bottom:14px;padding:9px 12px;border-radius:8px;background:var(--ink-3);border:1px solid var(--line);font-size:12.5px;color:var(--paper-dim)}',
    '#aspRoot .cr-locked svg{color:var(--paper-faint);flex-shrink:0}',
    // The table reads as a block inside the panel: tinted head, banded rows, no outer frame.
    '#aspRoot .cr-table{border:0;border-radius:10px;background:var(--ink-3)}',
    '#aspRoot .cr-table thead tr{background:rgba(99,102,241,.06)}',
    '#aspRoot .cr-table th{border-bottom:1px solid var(--line);padding:11px 14px;white-space:nowrap}',
    '#aspRoot .cr-table td{padding:13px 14px;border-bottom:1px solid var(--line);vertical-align:top;background:var(--ink-2)}',
    '#aspRoot .cr-table tbody tr:nth-child(even) td{background:rgba(99,102,241,.04)}',
    '#aspRoot .cr-table tbody tr:last-child td{border-bottom:0}',
    '#aspRoot .cr-mono{font:12.5px var(--mono);color:var(--paper-dim)}',
    // Type and the masked secret share one cell, as the design stacks them.
    '#aspRoot .cr-type{display:flex;align-items:center;gap:7px;font-weight:500}',
    '#aspRoot .cr-dot{width:7px;height:7px;border-radius:50%;background:var(--indigo);flex-shrink:0}',
    '#aspRoot .cr-secret{font:12px var(--mono);color:var(--paper-faint);margin-top:4px;letter-spacing:.08em}',
    '#aspRoot .cr-when{font-size:12px;color:var(--paper-faint);white-space:nowrap}',
    '#aspRoot .cr-acts .actions{justify-content:flex-end}',
    '#aspRoot .cr-acts .btn-sm{padding:5px 10px;font-size:12px}',
    '#aspRoot .asp-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:18px;overflow-x:auto}',
    '#aspRoot .asp-tab{background:none;border:none;border-bottom:2px solid transparent;padding:9px 14px;font:600 13px var(--body);color:var(--paper-dim);cursor:pointer;white-space:nowrap}',
    '#aspRoot .asp-tab[aria-selected=true]{color:var(--paper);border-bottom-color:var(--indigo)}',
    '#aspRoot .table-wrap{overflow-x:auto;background:var(--ink-2);border:1px solid var(--line);border-radius:18px}',
    // overflow-x:auto above leaves overflow-y unset, which the spec then computes as auto too
    // (CSS2.1 11.1.1) — so the wrap clips a row's open menu the moment it reaches past the
    // table's own box, which for a short table is almost immediately. bindTcMenus lifts it for
    // exactly as long as one is open, the same way .tc-group already does for its rounded corners.
    '#aspRoot .table-wrap.menu-open{overflow:visible}',
    '#aspRoot table{width:100%;border-collapse:collapse;font-size:13.5px}',
    '#aspRoot th{text-align:left;font:10px var(--mono);text-transform:uppercase;letter-spacing:.06em;color:var(--paper-faint);padding:10px;border-bottom:1px solid var(--line)}',
    // The test case list's headings, to the Figma's own spec: 700, 12px, uppercase, no
    // letter-spacing, #64748B. A heading is a label for the column, not content — it stays
    // lighter than the values under it, which carry the ink.
    '#aspRoot .tc-table{table-layout:fixed}',
    '#aspRoot .tc-table th{font:700 12px var(--body);letter-spacing:0;color:#64748B}',
    '#aspRoot td{padding:10px;border-bottom:1px solid var(--line);vertical-align:middle}',
    '#aspRoot tr:last-child td{border-bottom:none}',
    '#aspRoot td a{color:var(--indigo);text-decoration:none;font-weight:600}',
    '#aspRoot .asp-pill{display:inline-block;font:600 10px var(--mono);text-transform:uppercase;letter-spacing:.05em;padding:2px 8px;border-radius:999px;background:var(--ink-3);color:var(--paper-dim)}',
    '#aspRoot .asp-pill.active,#aspRoot .asp-pill.green{background:rgba(15,157,107,.14);color:var(--green)}',
    '#aspRoot .asp-pill.draft,#aspRoot .asp-pill.paused{background:rgba(217,131,36,.14);color:var(--amber)}',
    '#aspRoot .asp-pill.red{background:rgba(219,39,119,.12);color:var(--rose)}',
    '#aspRoot .empty{text-align:center;color:var(--paper-dim);padding:36px 16px;font-size:14px}',
    '#aspRoot .muted,#aspModalBg .muted{color:var(--paper-faint);font-size:12.5px}',
    '#aspRoot .note{font-size:13px;color:var(--paper-dim);background:var(--ink-3);border-radius:10px;padding:10px 12px;margin-bottom:14px}',
    '#aspRoot .note a{color:var(--indigo)}',
    '#aspRoot .pager{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:12px;font-size:13px;color:var(--paper-dim)}',
    '#aspRoot .loading{padding:48px 0;text-align:center;color:var(--paper-faint);font:12px var(--mono)}',
    '#aspRoot .kv{display:grid;grid-template-columns:160px 1fr;gap:10px 16px;font-size:14px}',
    '#aspRoot .kv dt{color:var(--paper-faint);font:11px var(--mono);text-transform:uppercase;letter-spacing:.05em;padding-top:3px}',
    '#aspRoot .kv dd{word-break:break-word}',
    '#aspRoot .asp-steps{margin:4px 0 4px 18px;display:grid;gap:6px;font-size:13px;color:var(--paper)}',
    '#aspRoot .asp-steps-row td{background:var(--ink-3)}',
    // Live run: the step being executed is highlighted with a spinner; later steps are dimmed until reached.
    '#aspRoot .asp-steps li{padding:3px 6px;border-radius:6px;transition:background .2s}',
    '#aspRoot .asp-steps li.is-current{background:rgba(99,102,241,.14);font-weight:600}',
    '#aspRoot .asp-steps li.is-pending{opacity:.55}',
    '#aspRoot .asp-steps .asp-spin{display:inline-block;width:10px;height:10px;margin-right:5px;vertical-align:-1px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:asp-spin .7s linear infinite}',
    '@media (prefers-reduced-motion:reduce){#aspRoot .asp-steps .asp-spin{animation:none}}',
    // KD-3155: the test case's own steps, each with the browser actions that carried it out nested under it.
    '#aspRoot .asp-usteps{gap:10px}',
    '#aspRoot .asp-usteps>li{padding:6px 8px}',
    '#aspRoot .asp-usteps>li.is-current{font-weight:400}',
    '#aspRoot .asp-ustep-head{font-weight:600}',
    '#aspRoot .asp-substeps{margin:6px 0 0 22px;display:grid;gap:4px;font-size:12px;color:var(--paper-faint);list-style:lower-alpha}',
    '#aspRoot .asp-substeps li.is-current{background:rgba(99,102,241,.10);color:var(--paper)}',
    '#aspRoot .asp-usteps>li.is-pending .asp-substeps li.is-pending{opacity:1}',
    '#aspRoot .steps{white-space:pre-wrap;background:var(--ink-3);border-radius:10px;padding:10px 12px;font-size:13.5px}',
    '#aspRoot .btn-danger,#aspModalBg .btn-danger{color:var(--rose)}',
    '#aspModalBg .modal{max-width:520px;width:100%;max-height:90vh;overflow-y:auto;padding:22px}',
    '#aspModalBg h2{font:500 21px var(--display);margin-bottom:14px}',
    '#aspModalBg .field{margin-bottom:12px}',
    '#aspModalBg .field>label{display:block;font-size:12.5px;font-weight:600;margin-bottom:4px}',
    // A 'dd' field's caption is a <span>: its control is a button, and a <label for> pointing at
    // one would steal the click that opens the list.
    '#aspModalBg .field>.field-l{display:block;font-size:12.5px;font-weight:600;margin-bottom:4px}',
    '#aspModalBg .field .mb-dd{width:100%}',
    '#aspModalBg .field .mb-dd-btn{width:100%;height:42px}',
    // In the flow, not floating: .modal is overflow:auto and these forms are short, so an
    // absolutely-positioned list hangs past the modal and gets clipped (measured: 148px lost).
    // Static, the modal grows instead, and its own max-height:92vh scrolls the long case.
    '#aspModalBg .field .mb-dd-pop{position:static;width:auto;max-width:none;margin-top:6px;box-shadow:none;animation:none}',
    '#aspModalBg .field input,#aspModalBg .field select,#aspModalBg .field textarea{width:100%}',
    '#aspModalBg textarea{min-height:110px;resize:vertical}',
    '#aspModalBg .radios{display:grid;gap:8px}',
    '#aspModalBg .field .radio{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:10px 12px;cursor:pointer;font-weight:400}',
    '#aspModalBg .radio:has(input:checked){border-color:var(--indigo);background:rgba(99,102,241,.06)}',
    '#aspModalBg .radio input{width:auto;margin-top:3px}',
    '#aspModalBg .radio span{display:grid;gap:2px;font-size:13.5px}',
    '#aspModalBg .err{color:var(--rose);font-size:13px;min-height:18px}',
    '#aspModalBg .acts{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}',
    '#aspRoot .toolbar .btn svg{vertical-align:-3px;margin-right:2px}',
    // Test case list: AI badge, one-line URL, side-by-side icon actions
    '#aspRoot .asp-tcname{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '#aspRoot .asp-ai{display:inline-flex;align-items:center;gap:3px;font:700 10px var(--body);letter-spacing:.04em;padding:2px 7px;border-radius:99px;color:#fff;background:linear-gradient(135deg,#8b5cf6,var(--indigo));white-space:nowrap;cursor:default}',
    '#aspRoot .asp-url{max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#aspRoot .asp-nowrap{white-space:nowrap}',
    '#aspRoot .asp-tc-acts{display:flex;gap:6px;justify-content:flex-end}',
    '#aspRoot .asp-ibtn{width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border:1px solid var(--line);background:var(--ink-2);color:var(--paper-dim);cursor:pointer;transition:background .15s,color .15s,border-color .15s}',
    '#aspRoot .asp-ibtn:hover{color:var(--indigo);border-color:var(--indigo);background:rgba(99,102,241,.07)}',
    '#aspRoot .asp-ibtn.danger:hover{color:var(--rose);border-color:var(--rose);background:rgba(225,29,72,.07)}',
    '#aspRoot .asp-ibtn:focus-visible{outline:2px solid var(--indigo);outline-offset:1px}',
    // New module wizard (step 1 of 3)
    '#aspModWiz .mw{max-width:560px;width:100%;padding:0;overflow:hidden;border-radius:20px}',
    '#aspModWiz .mw-head{display:flex;align-items:center;gap:14px;padding:20px 24px;background:rgba(99,102,241,.08);border-bottom:1px solid var(--line)}',
    '#aspModWiz .mw-ic{width:44px;height:44px;border-radius:12px;background:rgba(99,102,241,.18);color:var(--indigo);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}',
    '#aspModWiz .mw-title{flex:1;min-width:0}',
    '#aspModWiz .mw-title h2{font:700 22px var(--display);margin:0 0 2px}',
    '#aspModWiz .mw-eyebrow{font:600 11px var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--indigo)}',
    '#aspModWiz .mw-x{background:none;border:0;color:var(--paper-dim);cursor:pointer;padding:6px;border-radius:8px;line-height:0}#aspModWiz .mw-x:hover{background:var(--ink-3);color:var(--paper)}',
    '#aspModWiz .mw-body{padding:22px 24px 8px}',
    '#aspModWiz .mw-body label{display:block;font:700 14px var(--body);margin-bottom:8px}',
    '#aspModWiz .mw-body input,#aspModWiz .mw-body textarea,#aspModWiz .mw-body select{width:100%;font:15px var(--body);color:var(--paper);background:var(--ink-2);border:1px solid var(--line);border-radius:12px;padding:12px 14px}',
    '#aspModWiz .mw-body input:focus,#aspModWiz .mw-body textarea:focus,#aspModWiz .mw-body select:focus{outline:none;border-color:var(--indigo);box-shadow:0 0 0 2px rgba(99,102,241,.25)}',
    '#aspModWiz .mw-body textarea{min-height:120px;resize:vertical}',
    '#aspModWiz .mw-field{margin-bottom:18px}',
    // KD-3315: flex-shrink:0 - in the scrolling form column a long error (e.g. a parameter the server couldn't understand) was squeezed to
    // its 18px min-height and its text ran under the Cancel / Run test case buttons. It now takes the height it needs.
    '#aspModWiz .mw-err{color:var(--rose);font-size:13px;min-height:18px;padding:0 24px;flex-shrink:0}',
    '#aspModWiz .mw-foot{display:flex;justify-content:flex-end;gap:12px;padding:16px 24px 20px;border-top:1px solid var(--line)}',
    '#aspModWiz .mw-foot .btn{padding:10px 20px;border-radius:12px;font-weight:700}',
    '#aspModWiz .mw-head2{display:flex;align-items:flex-start;gap:14px;padding:22px 24px 14px}',
    '#aspModWiz .mw-head2 h2{font:700 21px var(--display);margin:6px 0 0;line-height:1.25}',
    '#aspModWiz .mw-prog{display:flex;gap:8px;padding:0 24px 18px}',
    '#aspModWiz .mw-prog i{flex:1;height:5px;border-radius:99px;background:var(--ink-3)}#aspModWiz .mw-prog i.on{background:var(--indigo)}',
    '#aspModWiz .mw-cards{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px}',
    '#aspModWiz .mw-card{text-align:left;display:grid;gap:6px;align-content:start;background:var(--ink-2);border:1.5px solid var(--line);border-radius:16px;padding:16px;cursor:pointer;color:var(--paper);font:inherit}',
    '#aspModWiz .mw-card.sel{border-color:var(--indigo);background:rgba(99,102,241,.08)}',
    '#aspModWiz .mw-card b{font:700 16px var(--body)}#aspModWiz .mw-card>span:last-child{font-size:13.5px;color:var(--paper-dim)}',
    '#aspModWiz .mw-cic{width:44px;height:44px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:var(--ink-3);color:var(--paper-dim);margin-bottom:8px}',
    '#aspModWiz .mw-cic.on{background:var(--indigo);color:#fff}',
    '#aspModWiz .mw-paths{display:grid;gap:10px}',
    '#aspModWiz .mw-path{display:flex;align-items:center;gap:14px;border:1.5px solid var(--line);border-radius:14px;padding:14px 16px;cursor:pointer;background:var(--ink-2)}',
    '#aspModWiz .mw-path.sel{border-color:var(--indigo);background:rgba(99,102,241,.08)}',
    '#aspModWiz .mw-path input{position:absolute;opacity:0;pointer-events:none}',
    '#aspModWiz .mw-dot{width:20px;height:20px;border-radius:50%;border:1.5px solid var(--line);flex-shrink:0;position:relative}',
    '#aspModWiz .mw-path.sel .mw-dot{border-color:var(--indigo);background:var(--indigo)}',
    '#aspModWiz .mw-path.sel .mw-dot::after{content:\'\';position:absolute;inset:5px;border-radius:50%;background:#fff}',
    '#aspModWiz .mw-path:has(input:focus-visible){outline:2px solid var(--indigo);outline-offset:2px}',
    '#aspModWiz .mw-path b{display:block;font:700 15px var(--body);margin-bottom:3px}',
    '#aspModWiz .mw-steps{display:block;font:12px var(--mono);color:var(--paper-dim)}',
    '#aspModWiz .mw-body .mw-path{display:flex;align-items:flex-start;gap:14px;margin:0;font-weight:400}#aspModWiz .mw-body .mw-path b{display:block;font:700 15px var(--body);margin-bottom:3px}#aspModWiz .mw-body .mw-dot{display:block;width:20px;height:20px;margin-top:1px}#aspModWiz .mw-body .mw-path>span:last-child{min-width:0;flex:1}',
    '#aspModWiz .mw-body{max-height:calc(100vh - 340px);min-height:160px;overflow-y:auto}',
    // Same size as the Klavity widget's report popup (packages/core/src/modal.ts .klavity-modal)
    '#aspModWiz{padding:16px}#aspModWiz .mw.mw-wide{width:calc(100vw - 72px);max-width:none;height:calc(100vh - 32px);max-height:calc(100vh - 32px);border-radius:22px}',
    '#aspModWiz .mw-split{display:grid;grid-template-columns:minmax(300px,420px) minmax(0,1fr);gap:0;min-height:560px}',
    '#aspModWiz .mw-left{padding:24px;display:flex;flex-direction:column;gap:14px;max-height:86vh;overflow-y:auto}',
    '#aspModWiz .mw-h3{font:700 22px var(--display);margin:0}',
    '#aspModWiz .mw-f>label{display:block;font:700 13px var(--body);margin-bottom:6px}',
    '#aspModWiz .mw-f input,#aspModWiz .mw-f textarea,#aspModWiz .mw-f select{width:100%;font:14px var(--body);color:var(--paper);background:var(--ink-2);border:1px solid var(--line);border-radius:10px;padding:10px 12px}',
    '#aspModWiz .mw-f input:focus,#aspModWiz .mw-f textarea:focus,#aspModWiz .mw-f select:focus{outline:none;border-color:var(--indigo);box-shadow:0 0 0 2px rgba(99,102,241,.25)}',
    '#aspModWiz .mw-f textarea{min-height:96px;resize:vertical}',
    '#aspModWiz .mw-pwwrap{position:relative}',
    '#aspModWiz .mw-pwwrap input{padding-right:40px}',
    '#aspModWiz .mw-pweye{position:absolute;top:0;right:0;width:40px;height:100%;display:flex;align-items:center;justify-content:center;background:none;border:0;padding:0;cursor:pointer;color:var(--paper-faint)}',
    '#aspModWiz .mw-pweye:hover{color:var(--paper)}',
    '#aspModWiz .mw-hint{font-size:12px;color:var(--paper-faint);margin-top:5px}',
    '.prm-row{display:grid;grid-template-columns:0.9fr 0.9fr 1.6fr 32px;gap:6px;margin-bottom:6px;align-items:center}',
    '.prm-row input,.prm-row select{min-width:0}',
    '.prm-del{height:32px;border:1px solid var(--line);border-radius:8px;background:none;color:var(--paper-faint);cursor:pointer;font-size:18px;line-height:1}',
    '.prm-del:hover{color:var(--rose);border-color:var(--rose)}',
    '.prm-add{border:1px dashed var(--line);border-radius:8px;background:none;color:var(--indigo);cursor:pointer;padding:6px 12px;font:600 13px var(--body)}',
    '#aspModWiz .mw-opts{display:grid;gap:8px}',
    '#aspModWiz .mw-opt{display:flex;align-items:center;gap:12px;border:1.5px solid var(--line);border-radius:12px;padding:11px 14px;cursor:pointer;background:var(--ink-2)}',
    '#aspModWiz .mw-opt.sel{border-color:var(--indigo);background:rgba(99,102,241,.08)}#aspModWiz .mw-opt.dis{opacity:.7;cursor:not-allowed}',
    '#aspModWiz .mw-opt input{position:absolute;opacity:0;pointer-events:none}',
    '#aspModWiz .mw-opt.sel .mw-dot{border-color:var(--indigo);background:var(--indigo)}#aspModWiz .mw-opt.sel .mw-dot::after{content:"";position:absolute;inset:5px;border-radius:50%;background:#fff}',
    '#aspModWiz .mw-opt b{display:block;font:700 14px var(--body)}#aspModWiz .mw-steps2{display:block;font-size:12.5px;color:var(--paper-dim)}',
    '#aspModWiz .mw-lfoot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:10px}',
    '#aspModWiz .mw-saveclose{background:var(--ink-3);border:0;border-radius:10px;padding:10px 16px;font:600 14px var(--body);color:var(--indigo);cursor:pointer}',
    '#aspModWiz .mw-right{padding:18px;min-width:0}#aspModWiz .mw-runpane,#aspModWiz .mw-rbody{min-width:0}#aspModWiz .mw-rbody{overflow-x:hidden}',
    '#aspModWiz .mw-prev{height:100%;min-height:420px;border:1.5px dashed rgba(99,102,241,.35);border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;gap:8px;background:rgba(99,102,241,.04)}',
    '#aspModWiz .mw.mw-wide .mw-split{height:100%;min-height:0;grid-template-rows:minmax(0,1fr)}#aspModWiz .mw.mw-wide .mw-left,#aspModWiz .mw.mw-wide .mw-right{min-height:0;max-height:none;overflow-y:auto}',
    // wider left (form) panel in the big popup; narrow screens keep the single column below
    '@media (min-width:821px){#aspModWiz .mw.mw-wide .mw-split{grid-template-columns:minmax(400px,34%) minmax(0,1fr)}}',
    // specific enough to beat the narrow-screen rule that hides .mw-right
    '#aspModWiz .mw.mw-wide.mw-running .mw-left{display:none}#aspModWiz .mw.mw-wide.mw-running .mw-split{grid-template-columns:minmax(0,1fr)}#aspModWiz .mw.mw-wide.mw-running .mw-right{display:block}',
    '#aspModWiz .mw-prev h3{font:700 20px var(--display);margin:10px 0 0}#aspModWiz .mw-prev p{max-width:360px;color:var(--paper-dim);font-size:14px;margin:0}',
    '#aspModWiz .mw-hintpill{margin-top:14px;padding:10px 18px;border-radius:99px;background:rgba(99,102,241,.12);color:var(--indigo);font:600 14px var(--body)}',
    '@media (max-width:820px){#aspModWiz .mw-split{grid-template-columns:1fr}#aspModWiz .mw-right{display:none}}',
    '@media (max-width:760px){#aspModWiz .mw.mw-wide{width:96vw;height:auto;max-height:96vh;overflow-y:auto}#aspModWiz .mw.mw-wide .mw-split{height:auto;grid-template-rows:none}}',
    '#aspModWiz .mw-lock{background:rgba(99,102,241,.1);border-radius:12px;padding:10px 14px;display:grid;gap:2px;font-size:12.5px;color:var(--paper-dim)}#aspModWiz .mw-lock b{color:var(--indigo);font-size:13px}',
    '#aspModWiz .mw-ro{background:var(--ink-3);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--paper-dim);white-space:pre-wrap;word-break:break-word}#aspModWiz .mw-ro.tall{max-height:120px;overflow:auto}',
    '#aspModWiz .mw-left button:disabled{opacity:.55;cursor:not-allowed}',
    '#aspModWiz .mw-runpane{height:100%;border:1.5px solid rgba(99,102,241,.35);border-radius:18px;display:flex;flex-direction:column;overflow:hidden;max-height:86vh}',
    '#aspModWiz .mw-rhead{display:flex;align-items:center;gap:14px;padding:18px 20px;border-bottom:1px solid var(--line)}',
    '#aspModWiz .mw-rtitle{flex:1;min-width:0}#aspModWiz .mw-rtitle h3{font:700 19px var(--display);margin:0}#aspModWiz .mw-rtitle div{font-size:13.5px;color:var(--paper-dim)}',
    '#aspModWiz .mw-rstate{font-size:13px;color:var(--paper-dim);text-align:right;line-height:1.35}',
    '#aspModWiz .mw-pause{border:1.5px solid var(--indigo);color:var(--indigo);background:none;border-radius:10px;padding:8px 14px;font:700 14px var(--body);cursor:pointer}',
    '#aspModWiz .mw-spin,#aspModWiz .mw-sic.spin{width:26px;height:26px;border-radius:50%;border:3px solid rgba(99,102,241,.25);border-top-color:var(--indigo);animation:asp-spin .9s linear infinite;flex-shrink:0}',
    '#aspModWiz .mw-ricon{width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700;flex-shrink:0}#aspModWiz .mw-ricon.ok{background:var(--green)}#aspModWiz .mw-ricon.bad{background:var(--rose)}',
    '#aspModWiz .mw-rbody{padding:16px 20px;overflow-y:auto;display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-content:start}#aspModWiz .mw-rbody>*{min-width:0}#aspModWiz .mw-rbody h4{font:700 17px var(--display);margin:8px 0 0}',
    '#aspModWiz .mw-bar{height:10px;border-radius:99px;background:var(--ink-3);overflow:hidden;position:relative}#aspModWiz .mw-bar i{position:absolute;inset:0 auto 0 0;width:100%;background:var(--indigo);border-radius:99px}',
    '#aspModWiz .mw-bar.ind i{width:35%;animation:mw-ind 1.4s ease-in-out infinite}#aspModWiz .mw-bar.ok i{background:var(--green)}#aspModWiz .mw-bar.bad i{background:var(--rose)}',
    '@keyframes mw-ind{0%{left:-35%}100%{left:100%}}@media (prefers-reduced-motion:reduce){#aspModWiz .mw-bar.ind i{animation:none;width:100%;opacity:.5}}',
    '#aspModWiz .mw-counts{display:flex;gap:18px;flex-wrap:wrap;font-size:13.5px;color:var(--paper-dim)}#aspModWiz .c-ok{color:var(--green)}#aspModWiz .c-bad{color:var(--rose)}#aspModWiz .c-run{color:var(--indigo)}#aspModWiz .mw-el{margin-left:auto}',
    '#aspModWiz .mw-step{border:1.5px solid var(--line);border-radius:14px;background:var(--ink-2)}#aspModWiz .mw-step.pass{background:rgba(15,157,107,.07);border-color:rgba(15,157,107,.3)}#aspModWiz .mw-step.fail{background:rgba(219,39,119,.07);border-color:rgba(219,39,119,.3)}#aspModWiz .mw-step.run{background:rgba(99,102,241,.08);border-color:rgba(99,102,241,.4)}',
    '#aspModWiz .mw-srow{display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;background:none;border:0;text-align:left;color:var(--paper);font:inherit;cursor:pointer}#aspModWiz .mw-step.run .mw-srow{cursor:default}',
    '#aspModWiz .mw-sic{width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700;flex-shrink:0}#aspModWiz .mw-step.pass .mw-sic{background:var(--green)}#aspModWiz .mw-step.fail .mw-sic{background:var(--rose)}',
    '#aspModWiz .mw-stext{flex:1;min-width:0;display:grid;gap:2px}#aspModWiz .mw-stext b{font:700 14.5px var(--body)}#aspModWiz .mw-stext span{font-size:12.5px;color:var(--paper-dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#aspModWiz .mw-stext b{overflow-wrap:anywhere}#aspModWiz .mw-step,#aspModWiz .mw-srow,#aspModWiz .mw-sgrid{min-width:0}#aspModWiz .mw-srow>.mw-badge,#aspModWiz .mw-srow>.mw-stime{flex-shrink:0}',
    '#aspModWiz .mw-badge{font:700 12px var(--body);padding:3px 12px;border-radius:99px;background:var(--ink-3);color:var(--paper-dim)}#aspModWiz .mw-badge.pass{background:rgba(15,157,107,.16);color:var(--green)}#aspModWiz .mw-badge.fail{background:rgba(219,39,119,.14);color:var(--rose)}#aspModWiz .mw-badge.run{background:rgba(99,102,241,.16);color:var(--indigo)}',
    '#aspModWiz .mw-runpane{border-color:rgba(99,102,241,.55);box-shadow:0 0 0 3px rgba(99,102,241,.12)}',
    '#aspModWiz .mw-rhead{padding:20px 24px}#aspModWiz .mw-rtitle h3{font-size:21px}#aspModWiz .mw-rstate{font-size:13px;color:var(--paper-dim);text-align:right;line-height:1.4;margin-right:6px}',
    '#aspModWiz .mw-pause{display:inline-flex;align-items:center;gap:8px;padding:9px 18px;border-radius:12px}',
    // KD-3099: Pause / Continue. While paused nothing spins, so the run does not look busy.
    '#aspModWiz .mw-pause:disabled{opacity:.6;cursor:default}#aspModWiz .mw-pause.go{background:var(--indigo);color:#fff}#aspModWiz .mw-ricon.held{background:var(--amber)}#aspModWiz .mw-step.held .mw-sic.spin,#aspModWiz .mw-step.held .mw-ai.spin{animation:none}',
    '#aspModWiz .mw-rbody{padding:18px 24px;gap:14px}#aspModWiz .mw-rbody h4{font:700 22px var(--display);margin:10px 0 0}',
    '#aspModWiz .mw-barrow{display:flex;align-items:center;gap:14px}#aspModWiz .mw-barrow .mw-bar{flex:1;height:12px}#aspModWiz .mw-barrow .mw-bar i{transition:width .5s}#aspModWiz .mw-barrow b{font:700 14px var(--body);min-width:40px;text-align:right}',
    '#aspModWiz .mw-counts{gap:34px;align-items:center;padding-bottom:14px;border-bottom:1px solid var(--line)}#aspModWiz .mw-counts>span{display:inline-flex;align-items:center;gap:8px;color:var(--paper)}',
    '#aspModWiz .ci{width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:#fff}#aspModWiz .ci svg{width:11px;height:11px}',
    '#aspModWiz .ci.ok{background:var(--green)}#aspModWiz .ci.bad{background:var(--rose)}#aspModWiz .ci.run{border:2px dashed var(--indigo);animation:asp-spin 1.6s linear infinite}#aspModWiz .ci.pend{border:2px solid var(--line)}',
    '#aspModWiz .mw-vdiv{width:1px;height:22px;background:var(--line);margin:0 -6px}#aspModWiz .mw-el{margin-left:0;color:var(--paper)}',
    '#aspModWiz .mw-step{border-radius:16px}#aspModWiz .mw-step.run{border-color:var(--indigo)}',
    '#aspModWiz .mw-step.pending .mw-srow{cursor:default}#aspModWiz .mw-step.pending .mw-sic{background:none;border:2px solid var(--line)}#aspModWiz .mw-step.pending .mw-badge{background:var(--ink-3)}',
    '#aspModWiz .mw-srow{padding:16px 18px}#aspModWiz .mw-sic{width:30px;height:30px}#aspModWiz .mw-sic svg{width:15px;height:15px}#aspModWiz .mw-stext b{font-size:16px}#aspModWiz .mw-stext span{font-size:13.5px}',
    '#aspModWiz .mw-badge{padding:5px 16px;font-size:13px}#aspModWiz .mw-stime{font:13.5px var(--mono);color:var(--paper-dim);min-width:62px;text-align:right}#aspModWiz .mw-chev{display:inline-flex;color:var(--paper-dim)}',
    '#aspModWiz .mw-step .mw-sbody{padding:0 18px 18px;display:block}',
    '#aspModWiz .mw-sgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:16px;align-items:start;background:var(--ink);border:1px solid var(--line);border-radius:14px;padding:16px}',
    '#aspModWiz .mw-alist{list-style:none;margin:0;padding:0 4px 0 0;display:grid;gap:4px;align-content:start;max-height:260px;overflow-y:auto;min-width:0}#aspModWiz .mw-alist li{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;color:var(--paper);font-size:14px}',
    '#aspModWiz .mw-alist li.run{background:rgba(99,102,241,.12);color:var(--paper)}#aspModWiz .mw-at{flex:1;min-width:0;overflow-wrap:anywhere}#aspModWiz .mw-at em{color:var(--rose);font-style:normal}',
    '#aspModWiz .mw-ai{width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--green);color:#fff}#aspModWiz .mw-ai svg{width:11px;height:11px}#aspModWiz .mw-alist li.bad .mw-ai{background:var(--rose)}',
    '#aspModWiz .mw-ai.spin{background:none;border:2px dashed var(--indigo);animation:asp-spin 1.4s linear infinite}#aspModWiz .mw-atime{font:13px var(--mono);color:var(--paper-dim)}#aspModWiz .mw-prog{color:var(--indigo);font-weight:700;font-size:13px;white-space:nowrap}',
    // The screenshot keeps the screen's own 16:9 shape however many actions the step has (it never stretches with the list).
    '#aspModWiz .mw-shot{position:relative;align-self:start;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;border:1px solid var(--line);background:var(--ink-3)}#aspModWiz .mw-sgrid .mw-shot img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain;max-width:none;border:0;border-radius:0}#aspModWiz .mw-shot .mw-noshot{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px}',
    '#aspModWiz .mw-expand{position:absolute;top:10px;right:10px;width:34px;height:34px;border-radius:9px;background:rgba(0,0,0,.55);color:#fff;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}',
    '#aspModWiz .mw-noshot{padding:40px 12px;text-align:center;color:var(--paper-dim);font-size:13px}@media (max-width:760px){#aspModWiz .mw-sgrid{grid-template-columns:1fr}}',
    // KD-3209: minimize the run (execution) view to a card, and maximize it back to the popup.
    '#aspModWiz .mw-winbtns{display:inline-flex;gap:6px;flex-shrink:0}#aspModWiz .mw-winbtn{width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);background:none;color:var(--paper-dim);border-radius:10px;cursor:pointer;line-height:0;padding:0}#aspModWiz .mw-winbtn:hover{color:var(--paper);border-color:var(--indigo)}#aspModWiz .mw-winbtn:focus-visible{outline:2px solid var(--indigo);outline-offset:2px}',
    // Minimized: the backdrop goes away and stops catching clicks, so the page behind stays usable; the run shrinks to a live card bottom-right, above the floating help button.
    '#aspModWiz.mw-min{background:none;backdrop-filter:none;-webkit-backdrop-filter:none;pointer-events:none;padding:0;align-items:flex-end;justify-content:flex-end}#aspModWiz.mw-min .mw.mw-wide{pointer-events:auto;width:min(440px,calc(100vw - 32px));height:auto;max-height:none;margin:0 16px 84px 0;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);overflow:hidden}',
    '#aspModWiz.mw-min .mw-split{display:block;height:auto;min-height:0}#aspModWiz.mw-min .mw-right{padding:0;overflow:visible}#aspModWiz.mw-min .mw-runpane{border:0;box-shadow:none;border-radius:0;max-height:none}#aspModWiz.mw-min .mw-rhead{padding:12px 14px;gap:10px;border-bottom:0}#aspModWiz.mw-min .mw-rtitle h3{font-size:15px}#aspModWiz.mw-min .mw-rtitle div{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    // KD-3209: the New test case form (step 3) minimizes too. Its right side gets the run view's header bar (title + Minimize) in the same
    // bordered pane, so both screens look alike. Minimized it becomes the same card as the run view; the typed input stays in the (hidden) form.
    '#aspModWiz .mw-prevpane .mw-prev{flex:1;min-height:0;height:auto;border:0;border-radius:0;background:rgba(99,102,241,.04)}#aspModWiz.mw-min .mw:not(.mw-running) .mw-left,#aspModWiz.mw-min .mw-prevpane .mw-prev{display:none}#aspModWiz.mw-min .mw-right{display:block}',
    '#aspModWiz.mw-min .mw-rstate,#aspModWiz.mw-min #mwRunPause,#aspModWiz.mw-min #mwRunCancel,#aspModWiz.mw-min .mw-rfoot,#aspModWiz.mw-min .mw-rbody>:not(.mw-barrow){display:none}#aspModWiz.mw-min .mw-rbody{padding:0 14px 12px;overflow:visible}#aspModWiz.mw-min .mw-barrow .mw-bar{height:8px}',
    '#aspModWiz .mw-report{border:1px solid var(--line);border-radius:14px;padding:14px 16px;display:grid;gap:12px;background:var(--ink)}#aspModWiz .mw-rsum{display:flex;gap:28px;flex-wrap:wrap}#aspModWiz .mw-rsum>div{display:grid;gap:4px}#aspModWiz .mw-rsum span{font-size:12px;color:var(--paper-dim)}#aspModWiz .mw-rsum b{font:700 14.5px var(--body)}',
    '#aspModWiz .mw-ract{display:flex;gap:10px;flex-wrap:wrap}#aspModWiz .mw-pdf{display:inline-flex;align-items:center;gap:7px}',
    '#aspModWiz .mw-verdict{font-size:13.5px}#aspModWiz .mw-verdict b{font-weight:800}#aspModWiz .v-green{color:var(--green)}#aspModWiz .v-red{color:var(--rose)}#aspModWiz .v-amber{color:var(--amber)}#aspModWiz .mw-sharemsg{font-size:12.5px;align-self:center}#aspModWiz .mw-activated{color:var(--green);font-weight:700;align-self:center}',
    '#aspModWiz .mw-lock{display:flex;gap:12px;align-items:center;padding:12px 16px;border-radius:14px;background:rgba(99,102,241,.12)}#aspModWiz .mw-lock>span:last-child{display:grid;gap:2px}#aspModWiz .mw-lockic{color:var(--indigo);display:inline-flex}',
    '#aspModWiz .mw-ro{border:1px solid var(--line);background:var(--ink-3)}#aspModWiz .mw-opts{display:grid;gap:10px}#aspModWiz .mw-opt.dis{opacity:1;cursor:default}#aspModWiz .mw-left .mw-opt.dis:not(.sel){opacity:.6}',
    '#aspModWiz .mw-sbody{padding:0 14px 14px 52px;display:grid;gap:8px;font-size:13px;color:var(--paper-dim)}#aspModWiz .mw-sbody p{margin:0}#aspModWiz .mw-sbody img{max-width:100%;border-radius:10px;border:1px solid var(--line)}#aspModWiz .mw-serr{color:var(--rose)}',
    '#aspModWiz .mw-rmsg{border-radius:12px;padding:10px 14px;font-size:13.5px}#aspModWiz .mw-rmsg.ok{background:rgba(15,157,107,.12);color:var(--green)}#aspModWiz .mw-rmsg.bad{background:rgba(219,39,119,.1);color:var(--rose)}',
    '#aspModWiz .mw-rhint{font-size:12.5px;opacity:.7;margin-top:6px}#aspModWiz .mw-rmsg{font-family:ui-monospace,Menlo,Consolas,monospace;line-height:1.5}#aspModWiz #mwRunDraft{background:#fff;border:1px solid var(--line);color:inherit}#aspModWiz .mw-rfoot{display:flex;justify-content:flex-start;align-items:center;flex-wrap:wrap;gap:10px;padding:14px 20px;border-top:1px solid var(--line)}',
    '#aspModWiz .mw-foot2{justify-content:space-between;align-items:center}#aspModWiz .mw-fr{display:flex;gap:10px;align-items:center}',
    // KD-3202: Back and Cancel look the same on steps 1, 2 and 3 of Create a module (white, thin border, rounded, bold).
    '#aspModWiz .mw-foot #mwCancel,#aspModWiz #mwBack,#aspModWiz .mw-lfoot-back #mwCancel{padding:10px 14px;border-radius:12px;font-weight:700;white-space:nowrap}',
    // KD-3202: Step 3 footer with Back = two groups (Back + Cancel | Save & Close + Run); Back is the same button as on step 2. The left panel is only ~350-420px
    // wide, so on a narrow screen the right group moves to its own row instead of labels breaking mid-word.
    '#aspModWiz .mw-lfoot-back{flex-wrap:wrap;row-gap:10px;column-gap:8px}#aspModWiz .mw-lfoot-back .mw-fr{gap:6px}#aspModWiz .mw-lfoot-back .mw-fr:last-child{margin-left:auto}#aspModWiz .mw-lfoot-back button{white-space:nowrap}#aspModWiz .mw-lfoot-back .mw-saveclose,#aspModWiz .mw-lfoot-back #mwRun{padding:10px 10px}',
    '#aspModWiz .mw-cancel{background:none;border:0;font:600 14px var(--body);color:var(--paper-dim);cursor:pointer;padding:10px 4px}#aspModWiz .mw-cancel:hover{color:var(--paper)}',
    '@media (max-width:520px){#aspModWiz .mw-cards{grid-template-columns:1fr}}',
    // Upload & Extract dialog
    // KLAVITYKLA: was a single scrolling block (overflow-y:auto on .asp-ux itself) — with enough requirements/
    // test cases the whole dialog hit max-height and scrolled as one, so the Back/Generate/Add button row at
    // the bottom scrolled out of view along with everything else. Now only the body between the (fixed) title
    // and the (fixed) action row scrolls, so the primary button is always visible without scrolling to find it.
    // KD-3249: every step of this wizard shares one fixed size (not a small card that jumps to a big one
    // partway through) — a real `height`, not just a cap, so a short step (e.g. Document Uploaded) is
    // exactly as tall as the busiest one (Review Test Cases) instead of shrinking to fit its own content.
    '#aspUxBg .asp-ux{max-width:920px;width:100%;height:85vh;overflow:hidden;padding:22px 24px;display:flex;flex-direction:column}',
    '@media (max-width:980px){#aspUxBg .asp-ux{max-width:94vw}}',
    // "Complete Test Case Details" is a plain form, not a long list — keep it at its original width.
    '#aspUxBg .asp-ux.ux-narrow{max-width:520px}',
    // #aspUxBody is a static wrapper (only its innerHTML is replaced per step) sitting between .asp-ux and
    // .ux-head/.ux-body/.ux-acts — display:contents removes it from the box tree so those three are direct
    // flex children of .asp-ux, instead of all being squashed into one unflexed, clipped child box.
    '#aspUxBg #aspUxBody{display:contents}',
    '#aspUxBg .ux-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;flex-shrink:0}',
    // KD-3249: the body itself no longer scrolls — only the row list inside it does (.ux-list/.ux-form
    // below, both flex-grow to fill whatever's left here). One scrollbar per screen, not a nested pair.
    // Still true for the steps that hold exactly one list, which absorbs the overflow so this never needs
    // its own scrollbar. But it must not CLIP either: "Review Extracted Requirements" stacks a card, an
    // issues block and a list PER document, and with overflow:hidden none of that could be reached. Worse,
    // centering overflowing flex content pushes it out of both ends at once and the top end cannot be
    // scrolled back to — which is why that screen's first file card was sliced off along its top edge.
    // `safe center` keeps short steps centered but falls back to flush-top the moment content overflows.
    // The bar itself is hidden (asked for): the content is visibly cut mid-row, which is the cue that
    // there is more, and wheel / trackpad / keyboard / touch all still scroll it normally.
    '#aspUxBg .ux-body{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;justify-content:safe center;scrollbar-width:none}',
    '#aspUxBg .ux-body::-webkit-scrollbar{width:0;height:0}',
    // Review stacks several sections, so the BODY is the one scroll region and each list sits at its
    // natural height inside it — otherwise every document's list would grow a scrollbar of its own.
    '#aspUxBg .ux-body-flow{justify-content:flex-start}',
    '#aspUxBg .ux-body-flow>.ux-list{flex:0 0 auto;overflow:visible}',
    '#aspUxBg .ux-eyebrow{font:600 10.5px var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--paper-faint);margin-bottom:4px}',
    '#aspUxBg h2{font:600 21px var(--display);margin:0}',
    '#aspUxBg .ux-x{background:none;border:0;color:var(--paper-faint);cursor:pointer;padding:4px;border-radius:6px;line-height:0}#aspUxBg .ux-x:hover{color:var(--paper);background:var(--ink-3)}',
    // KD-3249: sized for the now much bigger card — bigger dots and a thicker, more visible connecting
    // line, instead of a small 260px-wide stepper floating lost in all the extra width.
    // KD-3249: needs an explicit width, not just max-width — .ux-body is now a flex column (for the
    // single-scrollbar fix above), and a flex item with auto side margins but no definite width shrinks
    // to fit its content instead of stretching, which starved the connecting lines (flex:1) of any room
    // to grow and made them disappear. width:100% (capped by max-width) keeps it a definite size so the
    // auto margins just center it, same as it did back when .ux-body was plain block flow.
    '#aspUxBg .ux-stepper{display:flex;align-items:center;justify-content:center;gap:0;width:100%;max-width:320px;margin:16px auto 16px}',
    '#aspUxBg .ux-dot{width:32px;height:32px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font:600 13px var(--body);border:1.5px solid var(--line);color:var(--paper-faint);background:var(--ink-2);flex-shrink:0}',
    '#aspUxBg .ux-dot.on{background:var(--indigo);border-color:var(--indigo);color:#fff}',
    '#aspUxBg .ux-dot.done{border-color:var(--green);color:var(--green);background:rgba(15,157,107,.08)}',
    '#aspUxBg .ux-line{flex:1;height:2.5px;background:var(--line);margin:0 8px}#aspUxBg .ux-line.done{background:var(--green)}',
    '#aspUxBg .ux-steplbl{text-align:center;font:600 11.5px var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--paper-faint);margin-bottom:18px}',
    '#aspUxBg .ux-lead{color:var(--paper-dim);font-size:13.5px;margin:0 0 12px}',
    // KD-3249: bigger dropzone/file card so "Upload Requirements"/"Document Uploaded" (no big list to
    // grow into) actually fill the shared card size instead of sitting as a small island in empty space.
    '#aspUxBg .ux-drop{border:1.5px dashed var(--line);border-radius:14px;padding:56px 24px;text-align:center;color:var(--paper-dim);cursor:pointer;display:grid;gap:10px;justify-items:center;font-size:15px;transition:border-color .15s,background .15s}',
    '#aspUxBg .ux-drop:hover,#aspUxBg .ux-drop.over,#aspUxBg .ux-drop:focus-visible{border-color:var(--indigo);background:rgba(99,102,241,.05);outline:none}',
    '#aspUxBg .ux-drop svg{color:var(--paper-faint)}#aspUxBg .ux-linktxt{color:var(--indigo);font-weight:600}',
    '#aspUxBg .ux-hint{font-size:13px;color:var(--paper-faint)}',
    '#aspUxBg .ux-file{display:flex;align-items:center;gap:16px;border:1px solid var(--line);border-radius:12px;padding:18px 20px;margin-bottom:14px;background:var(--ink-2)}',
    '#aspUxBg .ux-fic{width:46px;height:46px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:rgba(219,39,119,.1);color:var(--rose);flex-shrink:0}',
    '#aspUxBg .ux-fmeta{display:grid;flex:1;min-width:0}#aspUxBg .ux-fmeta b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#aspUxBg .ux-fmeta span{font-size:13px;color:var(--paper-faint)}',
    '#aspUxBg .ux-fok{width:20px;height:20px;border-radius:50%;background:var(--green);color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}',
    '#aspUxBg .ux-link{background:none;border:0;color:var(--indigo);font:600 12.5px var(--body);cursor:pointer;display:inline-flex;align-items:center;gap:4px;padding:0}',
    '#aspUxBg .ux-remove{margin:-4px 0 6px}',
    '#aspUxBg .ux-note{display:flex;gap:12px;align-items:flex-start;background:rgba(99,102,241,.07);border-radius:10px;padding:16px 18px;font-size:14.5px;color:var(--paper-dim);margin:4px 0}#aspUxBg .ux-note svg{color:var(--indigo);flex-shrink:0;margin-top:1px}',
    '#aspUxBg .ux-center{text-align:center;padding:6px 0 4px;color:var(--paper-dim);font-size:13.5px}',
    '#aspUxBg .ux-hero{position:relative;width:70px;height:70px;border-radius:18px;margin:4px auto 10px;display:flex;align-items:center;justify-content:center;background:rgba(99,102,241,.08);color:var(--indigo)}',
    '#aspUxBg .ux-spark{position:absolute;top:-6px;right:-6px;width:24px;height:24px;border-radius:50%;background:var(--indigo);color:#fff;display:flex;align-items:center;justify-content:center;animation:uxPulse 1.4s ease-in-out infinite}',
    '@keyframes uxPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}',
    '#aspUxBg .ux-progress{display:flex;align-items:center;gap:10px;margin:10px 0 4px}',
    '#aspUxBg .ux-bar{flex:1;height:8px;border-radius:99px;background:var(--ink-3);overflow:hidden}#aspUxBg .ux-bar span{display:block;height:100%;background:var(--indigo);border-radius:99px;transition:width .4s ease}',
    '#aspUxBg #uxPct{font:600 12px var(--mono);color:var(--paper-dim);min-width:34px;text-align:right}',
    '#aspUxBg .ux-tiles{display:grid;gap:8px;margin-bottom:12px}#aspUxBg .ux-tiles.four{grid-template-columns:repeat(4,1fr)}#aspUxBg .ux-tiles.three{grid-template-columns:repeat(3,1fr)}#aspUxBg .ux-tiles.two{grid-template-columns:repeat(2,1fr)}#aspUxBg .ux-tiles.one{grid-template-columns:1fr}',
    '#aspUxBg .ux-tile{border-radius:12px;padding:12px;background:var(--ink-3);text-align:center;display:grid;justify-items:center;gap:2px}',
    '#aspUxBg .ux-tic{color:var(--indigo)}#aspUxBg .ux-tn{font:600 20px var(--display)}#aspUxBg .ux-tk{font-size:11.5px;color:var(--paper-dim)}',
    '#aspUxBg .ux-tile.green .ux-tic{color:var(--green)}#aspUxBg .ux-tile.warn{background:rgba(217,131,36,.12)}#aspUxBg .ux-tile.warn .ux-tic{color:var(--amber)}',
    // Summary tiles double as filters on "Review Test Cases" — same look, just clickable/toggleable.
    '#aspUxBg .ux-tile-btn{appearance:none;-webkit-appearance:none;border:1.5px solid transparent;cursor:pointer;font:inherit;color:inherit;width:100%}',
    '#aspUxBg .ux-tile-btn:hover{border-color:var(--paper-faint)}#aspUxBg .ux-tile-btn:focus-visible{outline:2px solid var(--indigo);outline-offset:1px}',
    '#aspUxBg .ux-tile-btn.active{border-color:var(--indigo)}#aspUxBg .ux-tile-btn.warn.active{border-color:var(--amber)}',
    '#aspUxBg .ux-clar{font-size:13px;color:var(--paper-dim);margin-bottom:6px}#aspUxBg .ux-clar summary{cursor:pointer;color:var(--amber);font-weight:600}#aspUxBg .ux-clar ul{margin:6px 0 0 18px;display:grid;gap:4px}',
    // Grows to fill whatever's left in .ux-body (or .ux-form on "Complete Test Case Details") instead of
    // a fixed max-height — so it's the ONLY thing that scrolls, right where the rows are.
    '#aspUxBg .ux-list{border:1px solid var(--line);border-radius:12px;flex:1 1 auto;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--paper-faint) var(--ink-3)}',
    // KLAVITYKLA: every scrollable panel in this file (Upload & Extract, the run wizard, the project tabs/
    // table) was relying on scrollbar-width alone — Firefox-only, and with no track/thumb colors — so WebKit/
    // Blink (Chrome, Edge) fell back to the bulky native arrowed scrollbar seen in the review screenshots.
    // One shared thin/rounded treatment (same tokens the dashboard's own kb-hscroll/kdd-menu already use)
    // for every such panel, vertical or horizontal.
    '#aspUxBg .ux-body::-webkit-scrollbar,#aspUxBg .ux-list::-webkit-scrollbar,#aspModalBg .modal::-webkit-scrollbar,#aspModWiz .mw-body::-webkit-scrollbar,#aspModWiz .mw-left::-webkit-scrollbar,#aspModWiz .mw-ro.tall::-webkit-scrollbar,#aspModWiz .mw-rbody::-webkit-scrollbar,#aspModWiz .mw-alist::-webkit-scrollbar,#ntBg .mw-runpane .mw-rbody::-webkit-scrollbar{width:8px}',
    '#aspRoot .asp-tabs::-webkit-scrollbar,#aspRoot .table-wrap::-webkit-scrollbar{height:8px}',
    '#aspUxBg .ux-body::-webkit-scrollbar-track,#aspUxBg .ux-list::-webkit-scrollbar-track,#aspModalBg .modal::-webkit-scrollbar-track,#aspModWiz .mw-body::-webkit-scrollbar-track,#aspModWiz .mw-left::-webkit-scrollbar-track,#aspModWiz .mw-ro.tall::-webkit-scrollbar-track,#aspModWiz .mw-rbody::-webkit-scrollbar-track,#aspModWiz .mw-alist::-webkit-scrollbar-track,#ntBg .mw-runpane .mw-rbody::-webkit-scrollbar-track,#aspRoot .asp-tabs::-webkit-scrollbar-track,#aspRoot .table-wrap::-webkit-scrollbar-track{background:var(--ink-3);border-radius:999px}',
    '#aspUxBg .ux-body::-webkit-scrollbar-thumb,#aspUxBg .ux-list::-webkit-scrollbar-thumb,#aspModalBg .modal::-webkit-scrollbar-thumb,#aspModWiz .mw-body::-webkit-scrollbar-thumb,#aspModWiz .mw-left::-webkit-scrollbar-thumb,#aspModWiz .mw-ro.tall::-webkit-scrollbar-thumb,#aspModWiz .mw-rbody::-webkit-scrollbar-thumb,#aspModWiz .mw-alist::-webkit-scrollbar-thumb,#ntBg .mw-runpane .mw-rbody::-webkit-scrollbar-thumb,#aspRoot .asp-tabs::-webkit-scrollbar-thumb,#aspRoot .table-wrap::-webkit-scrollbar-thumb{background:var(--paper-faint);border-radius:999px}',
    '#aspUxBg .ux-body::-webkit-scrollbar-thumb:hover,#aspUxBg .ux-list::-webkit-scrollbar-thumb:hover,#aspModalBg .modal::-webkit-scrollbar-thumb:hover,#aspModWiz .mw-body::-webkit-scrollbar-thumb:hover,#aspModWiz .mw-left::-webkit-scrollbar-thumb:hover,#aspModWiz .mw-ro.tall::-webkit-scrollbar-thumb:hover,#aspModWiz .mw-rbody::-webkit-scrollbar-thumb:hover,#aspModWiz .mw-alist::-webkit-scrollbar-thumb:hover,#ntBg .mw-runpane .mw-rbody::-webkit-scrollbar-thumb:hover,#aspRoot .asp-tabs::-webkit-scrollbar-thumb:hover,#aspRoot .table-wrap::-webkit-scrollbar-thumb:hover{background:var(--paper-dim)}',
    '#aspUxBg .ux-body,#aspModalBg .modal,#aspModWiz .mw-body,#aspModWiz .mw-left,#aspModWiz .mw-ro.tall,#aspModWiz .mw-rbody,#aspModWiz .mw-alist,#ntBg .mw-runpane .mw-rbody,#aspRoot .asp-tabs,#aspRoot .table-wrap{scrollbar-width:thin;scrollbar-color:var(--paper-faint) var(--ink-3)}',
    '#aspUxBg .ux-row{border-bottom:1px solid var(--line)}#aspUxBg .ux-row:last-child{border-bottom:0}',
    '#aspUxBg .ux-rhead{display:flex;align-items:center;gap:10px;padding:9px 12px;font-size:13px}',
    '#aspUxBg .ux-rhead input[type=checkbox]{width:16px;height:16px;accent-color:var(--indigo);flex-shrink:0}',
    '#aspUxBg .ux-id{font:600 11px var(--mono);color:var(--paper-faint);flex-shrink:0}',
    '#aspUxBg .ux-rt{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#aspUxBg .ux-pill{font:600 10.5px var(--body);padding:2px 8px;border-radius:99px;flex-shrink:0}#aspUxBg .ux-pill.ok{background:rgba(15,157,107,.13);color:var(--green)}#aspUxBg .ux-pill.warn{background:rgba(217,131,36,.15);color:var(--amber)}',
    '#aspUxBg .ux-chev{background:none;border:0;color:var(--paper-faint);cursor:pointer;line-height:0;padding:2px;transition:transform .15s}#aspUxBg .ux-chev[aria-expanded=true]{transform:rotate(180deg)}',
    '#aspUxBg .ux-rbody{padding:0 12px 12px 38px;display:grid;gap:6px}',
    '#aspUxBg .ux-runone{display:flex;align-items:center;gap:10px;margin-top:6px;flex-wrap:wrap}',
    '#aspUxBg .ux-steps{white-space:pre-wrap;font-size:12.5px;color:var(--paper-dim);background:var(--ink-3);border-radius:8px;padding:8px 10px}',
    '#aspUxBg .ux-miss{display:flex;gap:6px;align-items:flex-start;font-size:12.5px;color:var(--amber)}#aspUxBg .ux-miss svg{flex-shrink:0;margin-top:2px}',
    '#aspUxBg .ux-allready{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;margin-top:10px}#aspUxBg .ux-allready input{width:16px;height:16px;accent-color:var(--indigo)}',
    // Flex column (not grid) so its own .ux-list (the selected test cases, last in the form) can flex-grow
    // and fill the remaining height, same trick as .ux-body — every other field just keeps its own size.
    '#aspUxBg .ux-form{display:flex;flex-direction:column;gap:6px;flex:1 1 auto;min-height:0}',
    '#aspUxBg .ux-fl{font-size:12.5px;font-weight:600;margin-top:6px;display:flex;align-items:center;gap:6px}',
    '#aspUxBg .ux-tag{font:600 10px var(--mono);text-transform:uppercase;letter-spacing:.04em;padding:1px 6px;border-radius:5px;background:rgba(99,102,241,.1);color:var(--indigo)}#aspUxBg .ux-tag.warn{background:rgba(217,131,36,.15);color:var(--amber)}',
    '#aspUxBg input[type=url],#aspUxBg #uxNewGroup,#aspUxBg .ux-name,#aspUxBg select,#aspUxBg textarea{font:13.5px var(--body);color:var(--paper);background:var(--ink-2);border:1px solid var(--line);border-radius:8px;padding:7px 10px;width:100%}',
    '#aspUxBg .ux-name{padding:5px 8px;flex:1;min-width:0;font-weight:600}',
    '#aspUxBg textarea{resize:vertical;min-height:90px}',
    '#aspUxBg .ux-radios{display:grid;gap:6px}#aspUxBg .ux-radio{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:9px 12px;cursor:pointer;font-size:13px}',
    '#aspUxBg .ux-radio:has(input:checked){border-color:var(--indigo);background:rgba(99,102,241,.06)}#aspUxBg .ux-radio input{margin-top:3px}#aspUxBg .ux-radio span{display:grid;gap:1px}',
    '#aspUxBg .ux-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '#aspUxBg .ux-fails{margin:0 0 10px 18px;font-size:12.5px;color:var(--rose);display:grid;gap:4px}',
    '#aspUxBg .ux-err{color:var(--rose);font-size:13px;margin-top:10px}',
    '#aspUxBg .ux-acts{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:18px;flex-shrink:0}#aspUxBg .ux-acts>div{display:flex;gap:8px}',
    // Figma look for every card of this popup: black primary buttons (cream in dark theme), compact
    // white secondary buttons, bold sans titles, black active step, neutral selected radios.
    '#aspUxBg .asp-ux{border-radius:16px;padding:20px 22px}',
    '#aspUxBg h2{font:700 19px var(--body);letter-spacing:-.01em}',
    '#aspUxBg .ux-eyebrow{font:700 10px var(--body);letter-spacing:.06em;color:var(--paper-dim)}',
    '#aspUxBg .ux-acts .btn{font-size:13px;padding:8px 16px;border-radius:8px;box-shadow:none}',
    '#aspUxBg .ux-acts .btn-indigo{background:var(--paper);color:var(--ink-2)}#aspUxBg .ux-acts .btn-indigo:hover:not(:disabled){opacity:.88}',
    '#aspUxBg .ux-acts .btn-indigo:disabled{opacity:.4;cursor:not-allowed}',
    '#aspUxBg .ux-acts .btn-ghost{background:var(--ink-2);border:1px solid var(--line);color:var(--paper)}#aspUxBg .ux-acts .btn-ghost:hover{background:var(--ink-3)}',
    '#aspUxBg .ux-acts .btn-ghost svg{vertical-align:-2px}',
    '#aspUxBg .ux-dot.on{background:var(--paper);border-color:var(--paper);color:var(--ink-2)}',
    '#aspUxBg .ux-steplbl{font:700 11.5px var(--body);letter-spacing:.06em}',
    '#aspUxBg .ux-lead{font-size:13px}',
    '#aspUxBg .ux-radio{border-radius:10px;padding:10px 12px}#aspUxBg .ux-radio:has(input:checked){border-color:var(--paper);background:var(--ink-3)}',
    '#aspUxBg .ux-radio input,#aspUxBg .ux-rhead input[type=checkbox],#aspUxBg .ux-allready input{accent-color:var(--paper)}',
    '#aspUxBg input[type=url],#aspUxBg #uxNewGroup,#aspUxBg .ux-name,#aspUxBg select,#aspUxBg textarea{font-size:13px}',
    '#aspUxBg input[type=url]:focus,#aspUxBg #uxNewGroup:focus,#aspUxBg .ux-name:focus,#aspUxBg select:focus,#aspUxBg textarea:focus{outline:none;border-color:var(--paper)}',
    '#aspUxBg .ux-fl{font-size:12.5px;font-weight:700}',
    '#aspUxBg .ux-app{grid-template-columns:1fr 1fr;gap:10px}#aspUxBg .ux-app .ux-radio{align-items:center}@media (max-width:480px){#aspUxBg .ux-app{grid-template-columns:1fr}}',
    '#aspUxBg .ux-list{border-radius:10px}#aspUxBg .ux-rhead{padding:8px 12px}',
    '#aspUxBg .ux-acts .btn{display:inline-flex;align-items:center;gap:4px}',
    '#aspUxBg .muted{color:var(--paper-faint);font-size:12px}',
    '@media (max-width:560px){#aspUxBg .ux-tiles.four{grid-template-columns:repeat(2,1fr)}#aspUxBg .ux-two{grid-template-columns:1fr}}',
    // Live view of the running test case in the queue
    '#aspUxBg .ux-live,#aspRoot .ux-live{padding:0 12px 12px;display:grid;gap:8px;font-size:12.5px}',
    '#aspUxBg .ux-live a,#aspRoot .ux-live a{color:var(--indigo);font-weight:600}',
    '#aspUxBg .ux-live-shot,#aspRoot .ux-live-shot{width:100%;max-height:220px;object-fit:contain;border-radius:8px;border:1px solid var(--line);background:var(--ink-3)}',
    '#aspUxBg .ux-live-empty,#aspRoot .ux-live-empty{display:flex;align-items:center;justify-content:center;height:90px;color:var(--paper-faint)}',
    '#aspUxBg .ux-live-steps,#aspRoot .ux-live-steps{margin:0 0 0 16px;display:grid;gap:3px;color:var(--paper-dim)}',
    '#aspUxBg .ux-live-steps li.bad,#aspRoot .ux-live-steps li.bad{color:var(--rose)}#aspUxBg .ux-live-err,#aspRoot .ux-live-err{color:var(--rose)}',
    '#aspUxBg .ux-indet span{width:35%!important;animation:uxIndet 1.2s ease-in-out infinite}@keyframes uxIndet{0%{margin-left:-35%}100%{margin-left:100%}}',
    // Back link, progress bars, tiles + validation rows (shared by test case pages and Upload & Extract)
    '#aspRoot .asp-back{display:inline-flex;align-items:center;gap:4px;margin-bottom:10px;background:none;border:0;padding:0;color:var(--paper-dim);font:600 12.5px var(--body);cursor:pointer}#aspRoot .asp-back:hover{color:var(--indigo)}',
    '#aspRoot .asp-reqhead .head{margin-bottom:12px}',
    '#aspRoot .ux-bar{height:8px;border-radius:99px;background:var(--ink-3);overflow:hidden}#aspRoot .ux-bar span{display:block;height:100%;background:var(--indigo);border-radius:99px;transition:width .4s ease}',
    '#aspRoot .asp-runbox{margin-bottom:14px;border-color:rgba(99,102,241,.35)}',
    '#aspRoot .asp-reqtiles{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-bottom:14px}',
    '#aspRoot .ux-tile{border-radius:12px;padding:10px;background:var(--ink-2);border:1px solid var(--line);text-align:center}#aspRoot .ux-tn{font:600 20px var(--display)}#aspRoot .ux-tk{font-size:11.5px;color:var(--paper-dim)}',
    '#aspRoot .asp-reqdetail{display:grid;gap:8px;font-size:13px;padding:4px 0}',
    '#aspRoot .asp-reqdetail blockquote{margin:0;padding:6px 10px;border-left:3px solid var(--line);color:var(--paper-dim);font-style:italic}',
    '#aspRoot .asp-reqtc{border-top:1px solid var(--line);padding-top:8px;display:grid;gap:4px}',
    '#aspRoot .asp-val{display:grid;gap:3px;font-size:13px;padding:8px 0;border-bottom:1px solid var(--line)}#aspRoot .asp-val:last-child{border-bottom:0}',
    '#aspRoot .asp-ev{font-size:12.5px;color:var(--paper-faint)}#aspRoot .asp-ev a{color:var(--indigo);text-decoration:none;font-weight:600}',
    '@media (max-width:760px){#aspRoot .asp-reqtiles{grid-template-columns:repeat(3,1fr)}}',
    // KD-3106: loading state while a form submits (spinner in the primary button, form locked).
    '#aspModalBg .asp-spin{display:inline-block;width:13px;height:13px;margin-right:7px;vertical-align:-2px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:asp-spin .7s linear infinite}',
    '@keyframes asp-spin{to{transform:rotate(360deg)}}',
    '#aspModalBg .modal[aria-busy=true] #aspModalBody{opacity:.6;pointer-events:none}',
    '#aspModalBg .modal[aria-busy=true] #aspModalOk{cursor:progress;opacity:1}',
    '@media (prefers-reduced-motion:reduce){#aspModalBg .asp-spin{animation-duration:2s}}',
    '@media (max-width:640px){#aspRoot .kv{grid-template-columns:1fr}.asp-switch{padding:14px 16px 0}}',
  ]
  css.textContent = CSS_RULES.join('\n') + '\n' + CSS_RULES.filter(function (l) { return l.indexOf('#aspModWiz') > -1 }).map(function (l) { return l.replace(/#aspModWiz(?=[ .])/g, '#ntBg') }).join('\n') +   // KD-3209: also copies the #aspModWiz.mw-min (minimized card) rules
    '\n#ntBg #ntProgress.mw-runpane:empty{display:none}#ntBg #ntProgress.mw-runpane{margin:0;height:auto;max-height:86vh;min-height:0}#ntBg .mw-runpane .mw-rbody{flex:1 1 auto;min-height:0;overflow-y:auto}#ntBg .mw-right{min-height:0}'
  document.head.appendChild(css)

  function toast(msg, bad) {
    var t = $('aspToast')
    if (!t) { t = document.createElement('div'); t.id = 'aspToast'; document.body.appendChild(t) }
    t.className = 'tg-toast show' + (bad ? ' tg-toast-warn' : '')
    t.innerHTML = '<span class="tg-toast-msg">' + esc(msg) + '</span>'
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'tg-toast' }, 3200)
  }

  // KD-3266: a failed fetch() (offline, DNS, server unreachable) throws the browser's bare "Failed to fetch" /
  // "NetworkError…" / "Load failed". Say what happened instead; e.network lets callers tell it from a server error.
  var NET_MSG = 'Connection lost. Klavity could not be reached, so this run could not be followed. Check your internet connection, then reopen the test case to see whether the run finished.'
  function netError() { var e = new Error(NET_MSG); e.network = true; return e }
  async function api(method, path, body) {
    var p = pid(), sep = path.indexOf('?') >= 0 ? '&' : '?'
    var r
    try {
      r = await fetch(path + (p ? sep + 'project=' + encodeURIComponent(p) : ''), {
        method: method, credentials: 'include',
        headers: body ? { 'content-type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      })
    } catch (err) { throw netError() }
    if (r.status === 401) { location.href = '/login?next=' + encodeURIComponent(location.pathname + location.search + location.hash); throw new Error('Signed out') }
    var d = await r.json().catch(function () { return {} })
    if (!r.ok) { var e = new Error(d.error || ('Request failed (' + r.status + ')')); e.status = r.status; throw e }
    return d
  }

  // ── Modal form (dashboard .modal-bg/.modal) + confirm (dashboard klavConfirm) ──
  var modalSubmit = null
  var modalBusy = false   // KD-3106: true while a form submit is in flight — the modal can't be closed mid-save
  function ensureModal() {
    if ($('aspModalBg')) return
    var bg = document.createElement('div')
    bg.className = 'modal-bg'; bg.id = 'aspModalBg'
    bg.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="aspModalTitle"><h2 id="aspModalTitle"></h2>' +
      '<form id="aspModalForm" novalidate><div id="aspModalBody"></div><div class="err" id="aspModalErr" role="alert"></div>' +
      '<div class="acts"><button type="button" class="btn btn-ghost" id="aspModalCancel">Cancel</button><button type="submit" class="btn btn-indigo" id="aspModalOk">Save</button></div></form></div>'
    document.body.appendChild(bg)
    $('aspModalForm').addEventListener('submit', function (e) { e.preventDefault(); if (modalSubmit) modalSubmit() })
    $('aspModalCancel').addEventListener('click', function () { if (!modalBusy) closeModal() })
    // KD-3155: no close on a backdrop click (a stray click outside lost what was typed) - only Cancel / Esc.
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && bg.classList.contains('show') && !modalBusy) closeModal() })
  }
  // KD-3106: show/hide the submit loading state — spinner + busy label, fields and Cancel disabled.
  function setModalBusy(on, busyLabel, idleLabel) {
    modalBusy = !!on
    var ok = $('aspModalOk'), modal = ok && ok.closest('.modal')
    if (!ok) return
    ok.disabled = !!on
    $('aspModalCancel').disabled = !!on
    if (modal) modal.setAttribute('aria-busy', on ? 'true' : 'false')
    $('aspModalBody').querySelectorAll('input,textarea,select,.mb-dd-btn').forEach(function (el) {
      if (on) { el.dataset.aspWasDisabled = el.disabled ? '1' : ''; el.disabled = true }
      else { el.disabled = el.dataset.aspWasDisabled === '1'; delete el.dataset.aspWasDisabled }
    })
    if (on) ok.innerHTML = '<span class="asp-spin" aria-hidden="true"></span>' + esc(busyLabel || 'Saving…')
    else ok.textContent = idleLabel || 'Save'
  }
  function closeModal() { var bg = $('aspModalBg'); if (bg) bg.classList.remove('show'); modalSubmit = null }
  function openForm(opts) {
    ensureModal()
    setModalBusy(false, '', opts.okLabel)   // never open a new form in a stale loading state
    $('aspModalTitle').textContent = opts.title
    $('aspModalErr').textContent = ''
    $('aspModalOk').textContent = opts.okLabel || 'Save'
    $('aspModalBody').innerHTML = (opts.message ? '<p class="muted" style="margin-bottom:12px;font-size:13.5px">' + esc(opts.message) + '</p>' : '') +
      (opts.fields || []).map(function (f) {
        var id = 'mf_' + f.key, v = f.value == null ? '' : f.value, ctl
        if (f.type === 'radio') ctl = '<div id="' + id + '" role="radiogroup" class="radios">' + f.options.map(function (o) {
          return '<label class="radio"><input type="radio" name="' + id + '" value="' + esc(o.value) + '"' + (String(o.value) === String(v) ? ' checked' : '') + (o.disabled ? ' disabled' : '') + '><span><b>' + esc(o.label) + '</b>' + (o.hint ? '<span class="muted">' + esc(o.hint) + '</span>' : '') + '</span></label>'
        }).join('') + '</div>'
        else if (f.type === 'textarea') ctl = '<textarea id="' + id + '" maxlength="' + (f.max || 4000) + '"' + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + '>' + esc(v) + '</textarea>'
        else if (f.type === 'params') ctl = paramsEditorHtml(id, f.value)
        // 'dd' is the product's own dropdown, not a native <select>: a <select>'s open list is
        // drawn by the OS and cannot be styled at all.
        else if (f.type === 'dd') ctl = mbDropdownHtml(id, f.label, f.options, v, {})
        else if (f.type === 'select') ctl = '<select id="' + id + '">' + f.options.map(function (o) { return '<option value="' + esc(o.value) + '"' + (String(o.value) === String(v) ? ' selected' : '') + '>' + esc(o.label) + '</option>' }).join('') + '</select>'
        else ctl = '<input id="' + id + '" type="' + (f.type || 'text') + '" value="' + esc(v) + '" maxlength="' + (f.max || 200) + '"' + (f.type === 'password' ? ' autocomplete="new-password"' : '') + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + '>'
        return '<div class="field" id="fld_' + f.key + '">' +
          (f.type === 'dd' ? '<span class="field-l">' + esc(f.label) + '</span>'
            : '<label for="' + id + '">' + esc(f.label) + (f.required ? ' *' : '') + '</label>') + ctl +
          (f.hint ? '<div class="muted">' + esc(f.hint) + '</div>' : '') + '</div>'
      }).join('')
    // showIf: { key, value } — shown (and validated/submitted) only while that radio or dropdown has that value.
    var radioVal = function (key) { var c = document.querySelector('input[name="mf_' + key + '"]:checked'); return c ? c.value : '' }
    var shown = function (f) { return !f.showIf || (radioVal(f.showIf.key) || $('mf_' + f.showIf.key).value) === f.showIf.value }
    var sync = function () { (opts.fields || []).forEach(function (f) { if (f.showIf) $('fld_' + f.key).style.display = shown(f) ? '' : 'none' }) }
    $('aspModalBody').querySelectorAll('input[type=radio]').forEach(function (r) { r.addEventListener('change', sync) })
    ;(opts.fields || []).filter(function (f) { return f.type === 'select' }).forEach(function (f) {
      $('mf_' + f.key).addEventListener('change', function () {
        sync()
        var opened = opts.fields.find(function (x) { return x.showIf && x.showIf.key === f.key && shown(x) })
        if (opened) $('mf_' + opened.key).focus()   // e.g. "+ Add group" → straight to typing its name
      })
    })
    // bindDropdown reports a pick and nothing more, so the chosen value is held here and the
    // tick moved by hand — there is no element to read it back off at submit time.
    var ddVals = {}
    ;(opts.fields || []).filter(function (f) { return f.type === 'dd' }).forEach(function (f) {
      var id = 'mf_' + f.key
      ddVals[f.key] = f.value == null ? '' : String(f.value)
      bindDropdown(id, function (v) { ddVals[f.key] = v; ddSetValue(id, f.options, v) })
    })
    sync()
    modalSubmit = async function () {
      var vals = {}
      for (var i = 0; i < (opts.fields || []).length; i++) {
        var f = opts.fields[i], el = $('mf_' + f.key)
        if (!shown(f)) continue
        if (f.type === 'radio') { vals[f.key] = radioVal(f.key); continue }
        if (f.type === 'dd') { vals[f.key] = ddVals[f.key]; continue }
        if (f.type === 'params') { var pr = readParamsEditor('mf_' + f.key); if (pr.error) { $('aspModalErr').textContent = pr.error; pr.el.focus(); return } vals[f.key] = pr.params; continue }
        var v = f.type === 'password' ? el.value : el.value.trim()
        if (f.required && !v) { $('aspModalErr').textContent = f.label + ' is required.'; el.focus(); return }
        if (f.pattern && v && !f.pattern.test(v)) { $('aspModalErr').textContent = f.patternMsg; el.focus(); return }
        vals[f.key] = v
      }
      $('aspModalErr').textContent = ''
      setModalBusy(true, opts.busyLabel, opts.okLabel)
      try { await opts.submit(vals); setModalBusy(false, '', opts.okLabel); closeModal() }
      catch (e) { setModalBusy(false, '', opts.okLabel); $('aspModalErr').textContent = e.message }
    }
    $('aspModalBg').classList.add('show')
    var first = $('aspModalBody').querySelector('input:not([type=radio]),textarea,select,.mb-dd-btn'); if (first) first.focus()
  }
  // cancelLabel: the dismiss button's text (default "Cancel") — pass one when the action itself is a "cancel"
  // so the two buttons can't be confused ("Cancel" vs "Cancel run").
  async function confirmDanger(title, message, okLabel, fn, cancelLabel, icon) {
    var ok = typeof window.klavConfirm === 'function'
      ? await window.klavConfirm({ title: title, message: message, confirmText: okLabel, cancelText: cancelLabel || 'Cancel', icon: icon })
      : window.confirm(title + '\n\n' + message)
    if (!ok) return
    try { await fn() } catch (e) { toast(e.message, true) }
  }

  // ── URL state + routing ───────────────────────────────────────────────────────
  function state() { var q = new URLSearchParams(location.search); return { asp: q.get('asp'), tc: q.get('asp_tc'), tab: q.get('asp_tab') } }
  function urlFor(s) {
    var u = new URL(location.href)
    PARAMS.forEach(function (k) { u.searchParams.delete(k) })
    if (s) { u.searchParams.set('asp', s.asp || 'list'); if (s.tc) u.searchParams.set('asp_tc', s.tc); if (s.tab) u.searchParams.set('asp_tab', s.tab) }
    var p = pid(); if (p) u.searchParams.set('project', p)
    return u.pathname + (u.search || '') + '#autosims'
  }
  function go(s, replace) { history[replace ? 'replaceState' : 'pushState'](null, '', urlFor(s)); sync() }
  function navLink(s, label) { return '<a href="' + esc(urlFor(s)) + '" data-asp-nav="' + esc(JSON.stringify(s)) + '">' + esc(label) + '</a>' }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-asp-nav]')
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault(); go(JSON.parse(a.getAttribute('data-asp-nav')))
  })
  window.addEventListener('popstate', function () { if (document.body.getAttribute('data-view') === 'autosims') sync() })

  // back = { to: <state for go(); null = the AutoSims sub-tab>, label } — every level gets a "← <parent>"
  // button above the breadcrumb, so the flow never relies on the breadcrumb or the browser's Back alone.
  function crumbs(items, back) {
    $('aspCrumbs').innerHTML = items.join('<span aria-hidden="true">/</span>')
    var b = $('aspBack')
    if (!b) { b = document.createElement('div'); b.id = 'aspBack'; $('aspCrumbs').parentNode.insertBefore(b, $('aspCrumbs')) }
    b.innerHTML = back
      ? '<a class="asp-back" href="' + esc(urlFor(back.to)) + '" data-asp-nav="' + esc(JSON.stringify(back.to)) + '">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>' +
      esc(back.label) + '</a>'
      : ''
  }
  function setSwitch(on) {
    var c = card(); if (!c) return
    c.classList.toggle('asp-on', on)
    document.querySelectorAll('[data-asp-switch]').forEach(function (b) {
      var active = (b.getAttribute('data-asp-switch') === 'projects') === on
      b.classList.toggle('active', active); b.setAttribute('aria-selected', String(active))
    })
  }

  // The old "AutoSims" sub-tab is hidden for now: the AutoSims view opens on Modules & Test Cases.
  // Set to true to bring the tab bar and the old tab back.
  var SHOW_AUTOSIMS_TAB = false

  // Show the sub-tab the URL asks for. Called by the dashboard each time the AutoSims view is shown.
  async function sync() {
    // A direct /dashboard…#autosims load runs setView before initTrailsView exists, leaving the AutoSims
    // list (and the wizard this tab opens) uninitialised. initTrailsView is idempotent, so make sure here.
    if (typeof window.initTrailsView === 'function') window.initTrailsView()
    var s = state()
    if (!SHOW_AUTOSIMS_TAB) {
      var bar = document.querySelector('.asp-switch'); if (bar) bar.style.display = 'none'
      if (!s.asp) { history.replaceState(null, '', urlFor({ asp: 'list' })); s = state() }
    }
    setSwitch(!!s.asp)
    if (!s.asp) return
    $('aspMain').innerHTML = '<div class="loading">Loading…</div>'
    try {
      if (s.asp === 'list') await renderList()
      else if (s.tc) await renderTestCase(s.asp, s.tc)
      else await renderProject(s.asp, s.tab || 'overview')
    } catch (e) {
      // A project/test case from another Klavity project (e.g. after switching projects) → back to the list.
      if (e.status === 404 && s.asp !== 'list') { go({ asp: 'list' }, true); return }
        $('aspMain').innerHTML = '<div class="empty">' + esc(e.message) + '<br><br>' + navLink({ asp: 'list' }, 'Back to modules') + '</div>'
    }
  }
  async function refresh() { if (state().asp) await sync() }

  // ── Project list ──────────────────────────────────────────────────────────────
  function stat(n, k) { return '<div class="stat"><div class="n">' + esc(n) + '</div><div class="k">' + esc(k) + '</div></div>' }
  /** One measure as its own card, for the test case detail page's five across the top. */
  function tdKpi(n, k) { return '<div class="md-panel td-kpi"><div class="td-kpi-n">' + esc(n) + '</div><div class="td-kpi-k">' + esc(k) + '</div></div>' }
  function pager(page, pages, total, key) {
    if (pages <= 1) return ''
    return '<div class="pager"><span>' + total + ' total</span><button class="btn btn-ghost btn-sm" data-pg-' + key + '="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>Previous</button>' +
      '<span>Page ' + page + ' of ' + pages + '</span><button class="btn btn-ghost btn-sm" data-pg-' + key + '="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>Next</button></div>'
  }
  function bindPager(key, fn) { document.querySelectorAll('[data-pg-' + key + ']').forEach(function (b) { b.onclick = function () { fn(Number(b.getAttribute('data-pg-' + key))) } }) }

  // ── Modules board ─────────────────────────────────────────────────────────────
  // Two views over the same rows: Cards (default) and Table. Every number on them is derived
  // server-side in lib/autosim-projects.ts — nothing here invents a value it was not given.
  var MB_VIEW_KEY = 'klav.modules.view'
  function mbSvg(d, size) {
    return '<svg width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'
  }
  var IC = {
    modules: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    cases: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
    sims: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    health: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    box: '<path d="m21 16-9 5-9-5V8l9-5 9 5z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    specs: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><rect x="7" y="13" width="3" height="5" rx="1"/><rect x="12" y="9" width="3" height="9" rx="1"/><rect x="17" y="5" width="3" height="13" rx="1"/>',
    trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    tag: '<path d="M12.6 2.7a2 2 0 0 0-1.4-.6H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8 8a2 2 0 0 0 2.8 0l6.8-6.8a2 2 0 0 0 0-2.8z"/><circle cx="7" cy="7" r="1.2"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    dots: '<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
    grouped: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/>',
    flat: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9h18M3 14.5h18M9 9v11"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    key: '<circle cx="7.5" cy="12" r="3.5"/><path d="M11 12h9M17.5 12v3M20 12v2.5"/>',
    history: '<path d="M3 12a9 9 0 1 0 2.6-6.36L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3.5 2"/>',
    download: '<path d="M12 3v12M7 11l5 5 5-5M5 21h14"/>',
    ext: '<path d="M15 3h6v6M10 14 21 3M18 13v8H3V6h8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    play: '<path d="m6 3 14 9-14 9z"/>',
    sliders: '<path d="M4 6h9M19 6h1M4 12h1M11 12h9M4 18h9M19 18h1"/><circle cx="16" cy="6" r="2.4"/><circle cx="8" cy="12" r="2.4"/><circle cx="16" cy="18" r="2.4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    rerun: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  }

  // Same wording as the dashboard's own relative clock (KLA-833): every unit spelled so "min" and
  // "mo" can never be read as each other.
  function ago(ts) {
    if (!ts) return ''
    var s = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000))
    if (s < 45) return 'just now'
    var m = Math.floor(s / 60); if (m < 60) return m + ' min ago'
    var h = Math.floor(s / 3600); if (h < 24) return h + (h === 1 ? ' hr ago' : ' hrs ago')
    var d = Math.floor(s / 86400); if (d < 7) return d + (d === 1 ? ' day ago' : ' days ago')
    var w = Math.floor(d / 7); if (d < 30) return w + (w === 1 ? ' wk ago' : ' wks ago')
    var mo = Math.floor(d / 30); if (mo < 12) return mo + (mo === 1 ? ' mo ago' : ' mos ago')
    var y = Math.floor(d / 365); return y + (y === 1 ? ' yr ago' : ' yrs ago')
  }
  function num(n) { return String(Number(n) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',') }
  function pct(n, d) { return d > 0 ? Math.round((Number(n) / Number(d)) * 1000) / 10 : 0 }
  /** The module's number, in the order modules were created: MOD-001, MOD-002, ... The server
   *  assigns it once and never reuses it, so deleting a module does not renumber the rest.
   *  Padded to three digits and allowed to grow past 999. '' when the row has no number yet. */
  function modCode(p) {
    var n = Math.floor(Number(p && p.seq) || 0)
    if (n < 1) return ''
    var d = String(n)
    while (d.length < 3) d = '0' + d
    return 'MOD-' + d
  }
  /** The person, short enough for a card: the local part of an email, else whatever was stored. */
  function modWho(by) {
    var v = String(by == null ? '' : by).trim()
    if (!v) return ''
    var at = v.indexOf('@')
    return at > 0 ? v.slice(0, at) : v
  }
  /** The module's start environments: one host, or how many when its test cases span several. */
  function modEnvLabel(p) {
    var e = (p && p.envs) || []
    return e.length === 0 ? '' : e.length === 1 ? e[0] : e.length + ' envs'
  }
  function modSubtitle(p) {
    var code = modCode(p), env = modEnvLabel(p)
    return code && env ? code + ' \u00b7 ' + env : (code || env)
  }

  // ── The four per-module tiles. Each returns { v, note, tone }; tone drives colour only. ──
  // Read from the most alarming bucket down, so a module with a failing test case says so first.
  // "All passing" needs EVERY test case to have passed its latest Walk, not just the ones that ran.
  function testCaseTile(p) {
    var n = p.testCaseCount
    if (p.testCasesFailing > 0) return { v: n, note: p.testCasesFailing + ' Fail / ' + p.testCasesPassing + ' Pass', tone: 'bad' }
    if (p.testCasesFlaky > 0) return { v: n, note: p.testCasesFlaky + ' flaky', tone: 'warn' }
    if (n > 0 && p.testCasesPassing === n) return { v: n, note: 'All passing', tone: 'ok' }
    if (p.testCasesPassing > 0) return { v: n, note: p.testCasesPassing + ' passing', tone: 'ok' }
    return { v: n, note: n ? 'Not run yet' : 'None yet', tone: 'idle' }
  }
  /** The whole picture behind the TEST CASES note, including the ones that have never run — the
   *  Fail / Pass split alone does not account for them. */
  function modCaseTitle(p) {
    var bucketed = p.testCasesFailing + p.testCasesFlaky + p.testCasesPassing
    return p.testCaseCount + (p.testCaseCount === 1 ? ' test case' : ' test cases') + ' \u00b7 ' +
      p.testCasesFailing + ' failing \u00b7 ' + p.testCasesFlaky + ' flaky \u00b7 ' + p.testCasesPassing + ' passing \u00b7 ' +
      Math.max(0, p.testCaseCount - bucketed) + ' not run yet'
  }
  // Walks in flight win — that is the module's live state. Otherwise the pass rate over every
  // finished Walk. With no Walks at all there is no rate to show, so show the AutoSim count.
  function autosimTile(p) {
    if (p.runsActive > 0) return { v: p.runsActive, note: 'queued', tone: 'warn' }
    if (p.runsFinished > 0) {
      var r = pct(p.runsPassed, p.runsFinished)
      return { v: r + '%', note: 'pass', tone: r >= 95 ? 'ok' : r >= 80 ? 'warn' : 'bad' }
    }
    return { v: p.trailCount, note: p.trailCount === 1 ? 'AutoSim' : 'AutoSims', tone: 'idle' }
  }
  // Credentials: the Test Accounts this module's AutoSims log in with.
  function credentialTile(p) {
    return { v: p.credentialCount, note: p.credentialCount === 1 ? 'login' : 'logins', tone: 'idle' }
  }
  function moduleTone(p) {
    if (p.testCasesFailing > 0) return 'bad'
    if (p.runsActive > 0 || p.testCasesFlaky > 0) return 'warn'
    if (p.testCaseCount > 0 && p.testCasesPassing === p.testCaseCount) return 'ok'
    return 'idle'
  }
  /** What the AUTOSIMS tile is not showing, kept in its tooltip so no measured number is lost. */
  function modRunTitle(p) {
    return p.trailCount + (p.trailCount === 1 ? ' AutoSim' : ' AutoSims') + ' \u00b7 ' +
      p.runsFinished + ' finished Walks, ' + p.runsPassed + ' passed \u00b7 ' +
      p.runsActive + ' in flight \u00b7 ' + p.runsToday + ' started in the last 24 hrs'
  }

  // ── Dropdown ──────────────────────────────────────────────────────────────────
  // A listbox, not a native <select>: the triggers can then be a matched pair while each popup
  // sizes itself to its own options, and a long list can be filtered. Keyboard and screen-reader
  // behaviour is carried by role=listbox/option + aria-expanded, which a styled <select> loses.
  // A dropdown gets a search box when it has at least this many options, unless the caller opts
  // out with search:false. Sort opts out: its four options are a fixed vocabulary you read, not a
  // set you hunt through. Env keeps it — that list grows with the workspace.
  var DD_SEARCH_MIN = 2
  function ddLabel(opts, value) {
    var hit = null
    opts.forEach(function (o) { if (String(o.value) === String(value)) hit = o })
    return hit ? hit.label : (opts[0] ? opts[0].label : '')
  }
  function ddOptionsHtml(opts, value) {
    return opts.map(function (o) {
      var on = String(o.value) === String(value)
      return '<button type="button" role="option" class="mb-dd-opt" data-dd-v="' + esc(o.value) + '" aria-selected="' + on + '">' +
        '<span>' + esc(o.label) + '</span>' + (on ? mbSvg(IC.check, 15) : '') + '</button>'
    }).join('')
  }
  function mbDropdownHtml(key, label, opts, value, cfg) {
    cfg = cfg || {}
    var prefix = cfg.prefix || ''
    return '<div class="mb-dd" data-dd="' + esc(key) + '" data-dd-prefix="' + esc(prefix) + '">' +
      '<button type="button" class="mb-dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="' + esc(label) + '">' +
      '<span class="mb-dd-cur">' + esc(prefix + ddLabel(opts, value)) + '</span>' + mbSvg(IC.chev, 15) + '</button>' +
      '<div class="mb-dd-pop" role="listbox" aria-label="' + esc(label) + '" hidden>' +
      (cfg.search !== false && opts.length >= DD_SEARCH_MIN
        ? '<div class="mb-dd-search">' + mbSvg(IC.search, 14) +
        '<input type="text" data-dd-q placeholder="' + esc(cfg.searchPlaceholder || 'Search') + '" aria-label="' + esc(cfg.searchPlaceholder || 'Search') + '"></div>'
        : '') +
      '<div class="mb-dd-list">' + ddOptionsHtml(opts, value) + '</div>' +
      '<div class="mb-dd-empty" hidden>No matches</div></div></div>'
  }
  /** Move the tick and the trigger text to `value` without re-rendering, so handlers survive. */
  function ddSetValue(key, opts, value) {
    var root = document.querySelector('.mb-dd[data-dd="' + key + '"]'); if (!root) return
    root.querySelector('.mb-dd-cur').textContent = (root.getAttribute('data-dd-prefix') || '') + ddLabel(opts, value)
    root.querySelectorAll('.mb-dd-opt').forEach(function (o) {
      var on = o.getAttribute('data-dd-v') === String(value)
      o.setAttribute('aria-selected', String(on))
      var mark = o.querySelector('svg')
      if (on && !mark) o.insertAdjacentHTML('beforeend', mbSvg(IC.check, 15))
      if (!on && mark) mark.remove()
    })
  }
  function ddCloseAll(except) {
    document.querySelectorAll('.mb-dd').forEach(function (d) {
      if (d === except) return
      d.classList.remove('open')
      var pop = d.querySelector('.mb-dd-pop'); if (pop) pop.hidden = true
      var b = d.querySelector('.mb-dd-btn'); if (b) b.setAttribute('aria-expanded', 'false')
    })
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.mb-dd')) ddCloseAll(null)
  })
  function bindDropdown(key, onPick) {
    var root = document.querySelector('.mb-dd[data-dd="' + key + '"]'); if (!root) return
    var btn = root.querySelector('.mb-dd-btn'), pop = root.querySelector('.mb-dd-pop')
    var q = root.querySelector('[data-dd-q]'), empty = root.querySelector('.mb-dd-empty')
    var opts = function () { return [].slice.call(root.querySelectorAll('.mb-dd-opt')) }
    var filter = function () {
      var t = (q ? q.value : '').trim().toLowerCase(), n = 0
      opts().forEach(function (o) {
        var hit = !t || o.textContent.toLowerCase().indexOf(t) >= 0
        o.hidden = !hit; if (hit) n++
      })
      if (empty) empty.hidden = n > 0
    }
    var open = function (on) {
      ddCloseAll(root)
      root.classList.toggle('open', on); pop.hidden = !on; btn.setAttribute('aria-expanded', String(on))
      if (!on) return
      if (q) { q.value = ''; filter(); q.focus() }
      else { var sel = root.querySelector('.mb-dd-opt[aria-selected=true]'); (sel || opts()[0] || btn).focus() }
    }
    btn.onclick = function (e) { e.stopPropagation(); open(pop.hidden) }
    if (q) q.oninput = filter
    opts().forEach(function (o) {
      o.onclick = function () { open(false); btn.focus(); onPick(o.getAttribute('data-dd-v')) }
    })
    root.onkeydown = function (e) {
      if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); open(false); btn.focus(); return }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      if (pop.hidden) { open(true); return }
      var vis = opts().filter(function (o) { return !o.hidden }); if (!vis.length) return
      var step = e.key === 'ArrowDown' ? 1 : -1, i = vis.indexOf(document.activeElement)
      vis[i < 0 ? (step > 0 ? 0 : vis.length - 1) : (i + step + vis.length) % vis.length].focus()
    }
  }
  var SORT_OPTS = [
    { value: 'updated', label: 'Last updated' }, { value: 'created', label: 'Newest' },
    { value: 'name', label: 'Name' }, { value: 'trails', label: 'Most AutoSims' },
  ]
  function envDdOptions(envs) {
    return [{ value: 'all', label: 'All (' + envs.length + ')' }]
      .concat(envs.map(function (h) { return { value: h, label: h } }))
  }

  function mbTile(label, t, title) {
    return '<div class="mb-tile"' + (title ? ' title="' + esc(title) + '"' : '') + '><div class="mb-tile-k">' + esc(label) + '</div>' +
      '<div class="mb-tile-v"><b>' + esc(t.v) + '</b><span class="tn-' + t.tone + '">' + esc(t.note) + '</span></div></div>'
  }
  /** The four workspace totals above the list. Sums the rows it is given, so it always agrees
   *  with what is on screen when a filter is on. */
  function moduleKpis(rows) {
    var tc = 0, sims = 0, fin = 0, pass = 0
    rows.forEach(function (p) { tc += p.testCaseCount; sims += p.trailCount; fin += p.runsFinished; pass += p.runsPassed })
    return [
      { k: 'Total modules', v: num(rows.length), ic: IC.modules, tone: 'ind' },
      { k: 'Total test cases', v: num(tc), ic: IC.cases, tone: 'neu' },
      { k: 'Total AutoSims', v: num(sims), ic: IC.sims, tone: 'amb' },
      // No finished Walk means there is no rate to report: say so rather than print a 0%.
      fin ? { k: 'Total health', v: pct(pass, fin) + '%', note: 'pass rate', ic: IC.health, tone: 'grn' }
        : { k: 'Total health', v: '\u2014', note: 'no Walks yet', ic: IC.health, tone: 'grn' },
    ]
  }
  function kpiStripHtml(rows) {
    return '<div class="mb-strip">' + moduleKpis(rows).map(function (s) {
      return '<div class="mb-kpi"><div class="mb-kpi-txt"><div class="mb-kpi-k">' + esc(s.k) + '</div>' +
        '<div class="mb-kpi-v">' + esc(s.v) + (s.note ? '<span>' + esc(s.note) + '</span>' : '') + '</div></div>' +
        '<span class="mb-kpi-ic i-' + s.tone + '">' + mbSvg(s.ic, 18) + '</span></div>'
    }).join('') + '</div>'
  }

  function modActionsHtml(p, tone) {
    var s = { asp: p.id }
    return '<button type="button" class="mb-act" data-edit="' + esc(p.id) + '">Edit</button>' +
      '<button type="button" class="mb-act' + (tone === 'bad' ? ' is-bad' : '') + '" data-run="' + esc(p.id) + '" ' +
      'title="Open this module&#39;s test cases, where a run is started">' +
      mbSvg(tone === 'bad' ? IC.rerun : IC.play, 13) + (tone === 'bad' ? 'Rerun' : 'Run') + '</button>' +
      '<a class="mb-view" href="' + esc(urlFor(s)) + '" data-asp-nav="' + esc(JSON.stringify(s)) + '">View Module' + mbSvg(IC.arrow, 14) + '</a>'
  }

  function moduleCardHtml(p) {
    var s = { asp: p.id }, tone = moduleTone(p)
    return '<article class="mb-card t-' + tone + '">' +
      '<div class="mb-card-top"><span class="mb-card-ic">' + mbSvg(tone === 'bad' ? IC.alert : IC.box, 17) + '</span>' +
      '<div class="mb-card-id"><h3>' + navLink(s, p.name) + '</h3>' +
      '<div class="mb-code">' + esc(modSubtitle(p)) + '</div></div></div>' +
      '<p class="mb-desc">' + (p.description ? esc(p.description) : '<span class="muted">No description</span>') + '</p>' +
      '<div class="mb-tiles">' + mbTile('Groups', { v: p.groupCount, note: p.groupCount === 1 ? 'group' : 'groups', tone: 'idle' }) +
      mbTile('Test cases', testCaseTile(p), modCaseTitle(p)) +
      mbTile(autosimTile(p).tone === 'idle' ? 'AutoSims' : 'AutoSim runs', autosimTile(p), modRunTitle(p)) +
      mbTile('Credentials', credentialTile(p)) + '</div>' +
      '<div class="mb-meta"><span>Updated ' + esc(ago(p.updatedAt)) + '</span>' +
      '<span>Created ' + esc(fmtDate(p.createdAt)) + (modWho(p.createdBy) ? ' by ' + esc(modWho(p.createdBy)) : '') + '</span></div>' +
      '<div class="mb-acts">' + modActionsHtml(p, tone) + '</div></article>'
  }

  function moduleRowHtml(p) {
    var s = { asp: p.id }, tone = moduleTone(p)
    var cell = function (t) { return '<td><div class="mb-cell"><b class="tn-' + t.tone + '">' + esc(t.v) + '</b><span class="tn-' + t.tone + '">' + esc(t.note) + '</span></div></td>' }
    return '<tr class="t-' + tone + '">' +
      '<td class="mb-td-mod"><div class="mb-row-mod"><span class="mb-card-ic">' + mbSvg(tone === 'bad' ? IC.alert : IC.box, 16) + '</span>' +
      '<div class="mb-card-id"><h3>' + navLink(s, p.name) + '</h3>' +
      '<div class="mb-desc">' + (p.description ? esc(p.description) : '<span class="muted">No description</span>') + '</div>' +
      '<div class="mb-code">' + esc(modSubtitle(p)) + '</div></div></div></td>' +
      '<td>' + esc(p.groupCount) + '</td>' +
      cell(testCaseTile(p)) +
      '<td title="' + esc(modRunTitle(p)) + '"><div class="mb-cell"><b class="tn-' + autosimTile(p).tone + '">' + esc(autosimTile(p).v) + '</b><span class="tn-' + autosimTile(p).tone + '">' + esc(autosimTile(p).note) + '</span></div></td>' +
      cell(credentialTile(p)) +
      '<td><div class="mb-cell mb-cell-act"><span>Updated ' + esc(ago(p.updatedAt)) + '</span>' +
      '<span>Created ' + esc(fmtDate(p.createdAt)) + (modWho(p.createdBy) ? ' by ' + esc(modWho(p.createdBy)) : '') + '</span></div></td>' +
      '<td class="mb-td-acts"><div class="mb-acts">' + modActionsHtml(p, tone) + '</div></td></tr>'
  }
  function moduleTableHtml(rows) {
    return '<div class="table-wrap mb-table"><table><thead><tr>' +
      ['Module', 'Groups', 'Test cases', 'AutoSims', 'Credentials', 'Activity', 'Actions']
        .map(function (h) { return '<th>' + h + '</th>' }).join('') +
      '</tr></thead><tbody>' + rows.map(moduleRowHtml).join('') + '</tbody></table></div>'
  }

  /** Every distinct start-environment host across the modules, for the Env filter. */
  function envOptions(rows) {
    var seen = {}
    rows.forEach(function (p) { (p.envs || []).forEach(function (h) { seen[h] = 1 }) })
    return Object.keys(seen).sort()
  }

  async function renderList() {
    crumbs(['<span class="asp-eyebrow">AUTOSIMS</span>'])   // top level: the AUTOSIMS tab above already goes back, no back link
    var d = await api('GET', '/api/autosim-projects')
    role = d.role; listData = d.projects
    try { var v = localStorage.getItem(MB_VIEW_KEY); if (v === 'cards' || v === 'table') listState.view = v } catch (e) { }
    var envs = envOptions(listData)
    if (listState.env !== 'all' && envs.indexOf(listState.env) < 0) listState.env = 'all'
    $('aspMain').innerHTML =
      '<div class="head mb-head"><div><h1>Modules</h1><p class="lead">Group AutoSims into modules and test cases. ' +
      'Each module keeps its own test cases, login credentials and start environments.</p></div>' +
      '<button class="btn asp-cta" id="aspNewProj">' + mbSvg('<path d="M12 5v14M5 12h14"/>', 15) + 'New Module</button></div>' +
      '<div id="aspKpis"></div>' +
      '<div class="toolbar mb-bar">' +
      '<div class="mb-seg" role="tablist" aria-label="Module layout">' +
      ['cards', 'table'].map(function (v) {
        return '<button type="button" role="tab" data-mb-view="' + v + '" aria-selected="' + (listState.view === v) + '">' + (v === 'cards' ? 'Cards' : 'Table') + '</button>'
      }).join('') + '</div>' +
      '<div class="mb-search">' + mbSvg(IC.search, 15) +
      '<input type="search" id="aspPq" placeholder="Search modules by name or description" aria-label="Search modules" value="' + esc(listState.q) + '"></div>' +
      mbDropdownHtml('sort', 'Sort modules', SORT_OPTS, listState.sort, { search: false }) +
      mbDropdownHtml('env', 'Filter by environment', envDdOptions(envs), listState.env, { prefix: 'Env: ', searchPlaceholder: 'Search environments' }) +
      '</div><div id="aspPlist"></div>'
    $('aspPq').addEventListener('input', function () { listState.q = this.value; listState.page = 1; drawList() })
    bindDropdown('sort', function (v) { listState.sort = v; ddSetValue('sort', SORT_OPTS, v); drawList() })
    bindDropdown('env', function (v) { listState.env = v; ddSetValue('env', envDdOptions(envs), v); listState.page = 1; drawList() })
    $('aspNewProj').addEventListener('click', openModuleWizard)
    $('aspMain').querySelectorAll('[data-mb-view]').forEach(function (b) {
      b.onclick = function () {
        listState.view = b.getAttribute('data-mb-view')
        try { localStorage.setItem(MB_VIEW_KEY, listState.view) } catch (e) { }
        $('aspMain').querySelectorAll('[data-mb-view]').forEach(function (o) { o.setAttribute('aria-selected', String(o === b)) })
        drawList()
      }
    })
    drawList()
  }
  function drawList() {
    var q = listState.q.trim().toLowerCase()
    var rows = listData.filter(function (p) {
      if (q && (p.name + ' ' + p.description).toLowerCase().indexOf(q) < 0) return false
      return listState.env === 'all' || (p.envs || []).indexOf(listState.env) >= 0
    })
    rows.sort({ updated: function (a, b) { return b.updatedAt - a.updatedAt }, created: function (a, b) { return b.createdAt - a.createdAt }, name: function (a, b) { return a.name.localeCompare(b.name) }, trails: function (a, b) { return b.trailCount - a.trailCount } }[listState.sort])
    $('aspKpis').innerHTML = kpiStripHtml(rows)
    if (!listData.length) { $('aspPlist').innerHTML = '<div class="empty">No modules yet. Create one to start organising your AutoSims into test cases.</div>'; return }
    if (!rows.length) { $('aspPlist').innerHTML = '<div class="empty">No modules match these filters.</div>'; return }
    var pages = Math.max(1, Math.ceil(rows.length / PAGE)); listState.page = Math.min(listState.page, pages)
    var page = rows.slice((listState.page - 1) * PAGE, listState.page * PAGE)
    $('aspPlist').innerHTML = (listState.view === 'table'
      ? moduleTableHtml(page)
      : '<div class="mb-grid">' + page.map(moduleCardHtml).join('') + '</div>') + pager(listState.page, pages, rows.length, 'p')
    var byId = function (id) { return listData.find(function (p) { return p.id === id }) }
    $('aspPlist').querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { editProject(byId(b.dataset.edit)) } })
    $('aspPlist').querySelectorAll('[data-run]').forEach(function (b) { b.onclick = function () { go({ asp: b.dataset.run, tab: 'test-cases' }) } })
    bindPager('p', function (n) { listState.page = n; drawList() })
  }

  // ── New module wizard (steps 1-2 of 4) ─────────────────────────────────────────
  // 1 = name + description, 2 = which path to add. Steps 3-4 (test case form, run view) plug in at wizNext.
  var WIZ_PATHS = [   // TODO: replace with the paths AutoSims already knows once that list has an API
    { id: 'checkout', name: 'Checkout path', steps: 'Log in → Open billing → Select Pro Plan → Complete checkout' },
    { id: 'signup', name: 'Sign up path', steps: 'Open signup → Enter details → Verify email → Land in app' },
    { id: 'invite', name: 'Invite a teammate path', steps: 'Open team → Send invite → Accept invite' },
  ]
  var wiz = { step: 1, name: '', description: '', mode: 'existing', pathId: 'checkout' }
  var WIZ_X = '<button type="button" class="mw-x" id="mwX" aria-label="Close"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>'
  var WIZ_BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>'
  var WIZ_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-left:6px"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  function wizClose() {
    var bg = $('aspModWiz'); if (bg) bg.classList.remove('show')
    wizSetView(null)   // KD-3209: the next wizard opens at normal size
    wizForget()        // closed on purpose: a refresh must not bring it back
    clearInterval(wiz.tick); wiz.gen = (wiz.gen || 0) + 1   // stop the live poll/timer; a run in progress keeps going server-side
  }
  // Step 2 "Use an existing path": pick a project (e.g. PX4 MVP), then one of ITS test cases. The chosen test
  // case's execution steps are copied into step 3.
  // KD-3201: the wizard prefetches the module list (and the first module's test cases) the moment it opens,
  // while the user is still typing the name, so step 1 -> 2 no longer waits on two serial server round trips.
  // Returns the in-flight promise so step 1's duplicate-name check reuses it instead of fetching again.
  // `w` pins the wizard that started a load: a late response from a closed wizard must not leak into a new one.
  function wizStep2Live(w) { return wiz === w && w.step === 2 && w.mode === 'existing' }
  function wizLoadProjects() {
    var w = wiz
    if (w.projects) return Promise.resolve()
    if (w.projPromise) return w.projPromise
    w.loadingProjects = true
    w.projPromise = api('GET', '/api/autosim-projects').then(function (d) {
      w.projects = d.projects || []; w.projectId = d.projectId || ''
      if (!w.srcId && w.projects.length) w.srcId = w.projects[0].id
    }).catch(function (e) { w.projects = []; w.projErr = e.message }).then(function () {
      w.loadingProjects = false
      if (wiz !== w) return
      wizLoadCases()
      if (wizStep2Live(w)) wizRender()
    })
    return w.projPromise
  }
  function wizLoadCases() {
    var w = wiz
    if (!w.srcId) return
    w.caseCache = w.caseCache || {}
    if (w.caseCache[w.srcId]) { w.cases = w.caseCache[w.srcId]; return }   // switching back to a module already seen is instant
    if (w.loadingCases === w.srcId) return
    var id = w.loadingCases = w.srcId
    api('GET', '/api/autosim-projects/' + encodeURIComponent(id)).then(function (d) {
      w.caseCache[id] = { id: id, list: d.testCases || [] }
    }).catch(function (e) { w.caseCache[id] = { id: id, list: [], err: e.message } }).then(function () {
      if (w.srcId === id) w.cases = w.caseCache[id]   // a failure is cached too, so a render never re-fires a failing request in a loop
      if (w.loadingCases === id) w.loadingCases = null
      if (wizStep2Live(w) && w.srcId === id) wizRender()
    })
  }
  function wizExistingHtml() {
    if (!wiz.projects) { wizLoadProjects(); return '<div class="loading">Loading modules...</div>' }
    if (!wiz.srcId || !wiz.projects.some(function (p) { return p.id === wiz.srcId })) wiz.srcId = wiz.projects.length ? wiz.projects[0].id : null
    if (!wiz.projects.length) return '<div class="empty">' + esc(wiz.projErr || 'No modules yet. Create a path in plain English instead.') + '</div>'
    wizLoadCases()
    var sel = '<div class="mw-field"><label for="mwSrc">Module</label><select id="mwSrc">' + wiz.projects.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === wiz.srcId ? ' selected' : '') + '>' + esc(p.name) + '</option>' }).join('') + '</select></div>'
    if (!wiz.cases || wiz.cases.id !== wiz.srcId) return sel + '<div class="loading">Loading test cases...</div>'
    var list = wiz.cases.list
    if (!list.length) return sel + '<div class="empty">' + esc(wiz.cases.err || 'This module has no test cases yet.') + '</div>'
    if (!list.some(function (t) { return t.id === wiz.tcPick })) wiz.tcPick = list[0].id
    return sel + '<div class="mw-paths" role="radiogroup" aria-label="Test cases">' + list.map(function (t) {
      var on = wiz.tcPick === t.id, steps = String(t.description || '').trim()
      return '<label class="mw-path' + (on ? ' sel' : '') + '"><input type="radio" name="mwPath" value="' + esc(t.id) + '"' + (on ? ' checked' : '') + '><span class="mw-dot"></span><span><b>' + esc(t.name) + '</b><span class="mw-steps">' + esc(steps ? steps.replace(/\s*\n\s*/g, ' → ').slice(0, 160) : 'No execution steps yet') + '</span></span></label>'
    }).join('') + '</div>'
  }
  function wizRender() {
    var box = $('aspModWizBox'), h
    if (wiz.step === 1) {
      h = '<div class="mw-head"><span class="mw-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="m2 13 10 5 10-5"/></svg></span>' +
        '<div class="mw-title"><h2 id="aspModWizTitle">New module</h2><div class="mw-eyebrow">Create a module &middot; Step 1 of 3</div></div>' + WIZ_X + '</div>' +
        '<div class="mw-prog" aria-hidden="true"><i class="on"></i><i></i><i></i></div>' +
        '<form id="mwForm" novalidate><div class="mw-body">' +
        '<div class="mw-field"><label for="mwName">Module name *</label><input id="mwName" maxlength="80" placeholder="e.g. Login Module" autocomplete="off" value="' + esc(wiz.name) + '"></div>' +
        '<div class="mw-field"><label for="mwDesc">Description</label><textarea id="mwDesc" maxlength="2000" placeholder="Add a brief description of this module...">' + esc(wiz.description) + '</textarea></div></div>' +
        '<div class="mw-err" id="mwErr" role="alert"></div>' +
        '<div class="mw-foot"><button type="button" class="btn btn-ghost" id="mwCancel">Cancel</button><button type="submit" class="btn btn-indigo" id="mwNext">Continue' + WIZ_ARROW + '</button></div></form>'
    } else if (wiz.step === 4) {
      h = wizStep4()
    } else if (wiz.step === 3) {
      h = wizStep3()
    } else {
      var ex = wiz.mode === 'existing'
      h = '<div class="mw-head2"><div class="mw-title"><div class="mw-eyebrow">Create a module &middot; Step 2 of 3</div><h2 id="aspModWizTitle">Which path do you want to add to this module?</h2></div>' + WIZ_X + '</div>' +
        '<div class="mw-prog" aria-hidden="true"><i class="on"></i><i class="on"></i><i></i></div>' +
        '<form id="mwForm" novalidate><div class="mw-body">' +
        '<div class="mw-cards" role="radiogroup" aria-label="Path source">' +
        '<button type="button" role="radio" aria-checked="' + ex + '" class="mw-card' + (ex ? ' sel' : '') + '" data-mode="existing"><span class="mw-cic' + (ex ? ' on' : '') + '"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="m2 13 10 5 10-5"/><path d="m2 18 10 5 10-5"/></svg></span><b>Use an existing path</b><span>Reuse a path AutoSims already knows.</span></button>' +
        '<button type="button" role="radio" aria-checked="' + !ex + '" class="mw-card' + (!ex ? ' sel' : '') + '" data-mode="english"><span class="mw-cic' + (!ex ? ' on' : '') + '"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 4 5 5L9 20H4v-5L15 4z"/><path d="M3 3v2M2 4h2M20 15v2M19 16h2"/></svg></span><b>Create a path in plain English</b><span>Describe what to test &mdash; no code needed.</span></button></div>' +
        (ex ? wizExistingHtml() : '<div class="mw-field"><label for="mwEnglish">Describe the path</label><textarea id="mwEnglish" placeholder="e.g. Log in, open billing, pick the Pro plan and complete checkout">' + esc(wiz.english || '') + '</textarea></div>') +
        '</div><div class="mw-err" id="mwErr" role="alert"></div>' +
        '<div class="mw-foot mw-foot2"><span class="mw-fr"><button type="button" class="btn btn-ghost" id="mwBack">' + WIZ_BACK + 'Back</button><button type="button" class="btn btn-ghost" id="mwCancel">Cancel</button></span><button type="submit" class="btn btn-indigo" id="mwNext">Continue' + WIZ_ARROW + '</button></div></form>'
    }
    box.innerHTML = h
    box.classList.toggle('mw-wide', wiz.step >= 3)
    box.classList.toggle('mw-running', wiz.step === 4)   // run view: form panel hidden, run screen takes the whole popup
    wizSetView(wiz.step >= 3 ? wiz.view : null)   // KD-3209: minimize applies to the New test case form and the run view
    if (wiz.step === 4) { wizRender4(); return }
    if (wiz.step === 3) wizBindWin(box)
    $('mwCancel').onclick = wizClose; if ($('mwX')) $('mwX').onclick = wizClose
    // KD-3202: Step 2 of 3 had only Cancel / Continue. Back returns to step 1 (name + description are filled back in)
    // and keeps this step's choice: the picked test case is already in wiz.tcPick, the plain-English text is saved here.
    if ($('mwBack')) $('mwBack').onclick = function () {
      if (wiz.step === 3) { wizReadTc(); wiz.step = 2 }   // keeps what was typed; step 2's Continue only re-fills the steps if the path choice changed
      else { if ($('mwEnglish')) wiz.english = $('mwEnglish').value; wiz.step = 1 }
      $('mwErr') && ($('mwErr').textContent = ''); wizRender()
    }
    if (wiz.step === 3) { $('mwRun').onclick = wizRunStub; box.querySelectorAll('input[name=mwExec]').forEach(function (r) { r.onchange = function () { wizReadTc(); wiz.tc.exec = r.value; if ($('mwCredWrap')) $('mwCredWrap').style.display = r.value === 'creds' ? '' : 'none'; box.querySelectorAll('.mw-opt').forEach(function (l) { l.classList.toggle('sel', l.contains(r) && r.checked) }) } })
      if ($('mwTcGroup')) $('mwTcGroup').onchange = function () {
        var on = this.value === WIZ_NEW_GROUP; $('mwNewGroupWrap').style.display = on ? '' : 'none'
        if (on) $('mwTcNewGroup').focus()
      }
      if ($('mwCredShape')) $('mwCredShape').onchange = function () { $('mwCredPwWrap').style.display = this.value === 'otp' ? 'none' : '' }
      if ($('mwCredPwEye')) $('mwCredPwEye').onclick = function () {
        var inp = $('mwCredPw'), show = inp.type === 'password'
        inp.type = show ? 'text' : 'password'
        this.setAttribute('aria-pressed', String(show)); this.setAttribute('aria-label', show ? 'Hide password' : 'Show password')
        this.innerHTML = show ? WIZ_EYE_OFF : WIZ_EYE
      } }
    box.querySelectorAll('.mw-card').forEach(function (b) { b.onclick = function () { wiz.mode = b.dataset.mode; wizRender() } })
    box.querySelectorAll('input[name=mwPath]').forEach(function (r) { r.onchange = function () { wiz.tcPick = r.value; box.querySelectorAll('.mw-path').forEach(function (l) { l.classList.toggle('sel', l.contains(r) && r.checked) }) } })
    if ($('mwSrc')) $('mwSrc').onchange = function () { wiz.srcId = this.value; wiz.tcPick = null; wizRender() }
    if ($('mwEnglish')) $('mwEnglish').oninput = function () { wiz.english = this.value }
    $('mwForm').onsubmit = wizNext
    var f = $('mwName') || $('mwEnglish'); if (f) f.focus()
  }
  async function wizNext(e) {
    e.preventDefault()
    if (wiz.step === 1) {
      wiz.name = $('mwName').value.trim(); wiz.description = $('mwDesc').value.trim()
      if (!wiz.name) { $('mwErr').textContent = 'Module name is required.'; $('mwName').focus(); return }
      // Duplicate-name check happens here (step 1), not at the final save in step 3.
      // KD-3201: checked against the list prefetched when the wizard opened (usually already here, so this is
      // instant); if it is still in flight we wait for that same request rather than starting a new one.
      var nxt = $('mwNext'), w = wiz
      if (!w.projects) { if (nxt) nxt.disabled = true; await wizLoadProjects(); if (nxt) nxt.disabled = false }
      if (wiz !== w || w.step !== 1) return   // closed or moved on while waiting
      var low = w.name.toLowerCase()
      // A failed lookup leaves projects empty: fall through, the server still enforces uniqueness on save.
      if ((w.projects || []).some(function (p) { return String(p.name || '').trim().toLowerCase() === low })) { $('mwErr').textContent = 'A module named "' + w.name + '" already exists.'; $('mwName').focus(); return }
      w.step = 2; wizRender(); return
    }
    if (wiz.step === 2) {
      var steps = '', pickUrl = ''
      if (wiz.mode === 'existing') {
        var pick = wiz.cases && wiz.cases.list.find(function (t) { return t.id === wiz.tcPick })
        if (!pick) { $('mwErr').textContent = 'Select a test case to copy its steps, or choose "Create a path in plain English".'; return }
        steps = String(pick.description || '').trim(); pickUrl = String(pick.startUrl || '').trim()
      } else {
        steps = ($('mwEnglish') ? $('mwEnglish').value : wiz.english || '').trim(); wiz.english = steps
      }
      // Copy into step 3's Execution steps (only when the choice changed, so edits made there survive Back/Next).
      var key = wiz.mode + ':' + (wiz.mode === 'existing' ? wiz.tcPick : steps)
      wiz.tc = wiz.tc || { name: '', url: '', steps: '', exec: 'none', group: 'Regression', status: 'active' }
      if (wiz.prefillKey !== key) { wiz.tc.steps = steps; if (wiz.mode === 'existing') wiz.tc.url = pickUrl; wiz.prefillKey = key }
      wiz.step = 3; wizRender(); return
    }
    // Step 3: Save & Close creates the module, the chosen group and the test case.
    var tc = wizReadTc()
    var bad = wizTcError(tc); if (bad) { $('mwErr').textContent = bad.msg; (bad.el || $(bad.id)).focus(); return }
    var btn = $('mwNext'); btn.disabled = true; $('mwRun').disabled = true
    try {
      var made = await wizCreate()
      if (wiz.standalone) { wizClose(); await sync(); toast(wiz.dirty ? 'Test case updated' : 'Test case created') }
      else { wizClose(); toast(wiz.dirty ? 'Test case updated' : 'Module created'); go({ asp: made.apId, tab: 'test-cases' }) }
    } catch (err) { $('mwErr').textContent = err.message; btn.disabled = false; $('mwRun').disabled = false }
  }
  // Creates the module, the chosen group and the test case once (Save & Close and Run share it).
  async function wizCreate() {
    await wizResolveGroup()
    await wizSaveNewCred()
    if (wiz.created) {
      if (wiz.dirty) await wizSaveEdits()
      // The server fills {{name}} from the SAVED parameters, so save them when they changed here (e.g. in Create AutoSim).
      else if (JSON.stringify(wiz.tc.params || []) !== JSON.stringify(wiz.origParams || [])) await api('PATCH', '/api/autosim-projects/' + encodeURIComponent(wiz.created.apId) + '/test-cases/' + encodeURIComponent(wiz.created.tcId), { params: wiz.tc.params || [] })
      wiz.origParams = wiz.tc.params || []
      return wiz.created
    }
    var tc = wiz.tc
    if (wiz.standalone) {   // New test case inside the module that is already open
      var sb = '/api/autosim-projects/' + encodeURIComponent(cur.project.id)
      var st = await api('POST', sb + '/test-cases', { name: tc.name, start_url: tc.url, description: tc.steps, params: tc.params || [], group_id: tc.group || null, test_account_id: tc.exec === 'creds' && tc.cred ? tc.cred : null, status: tc.status, category: tc.category || 'functional' })
      wiz.created = { apId: cur.project.id, tcId: st.testCase.id }
      return wiz.created
    }
    var d = await api('POST', '/api/autosim-projects', { name: wiz.name, description: wiz.description })
    var base = '/api/autosim-projects/' + encodeURIComponent(d.project.id)
    var gid = null, accId = null, accName = null
    var mkGroup = tc.group ? api('POST', base + '/groups', { name: tc.group }).then(function (g) { gid = g.group.id }) : Promise.resolve()
    var mkAcc = Promise.resolve()
    if (tc.exec === 'creds' && tc.newCred) {
      var c = tc.newCred, cb = { name: c.name, login_email: c.email, auth_shape: c.shape, autosim_project_id: d.project.id }
      if (c.shape !== 'otp') cb.password = c.password
      mkAcc = api('POST', '/api/projects/' + encodeURIComponent(wiz.projectId || pid()) + '/test-accounts', cb)
        .then(function (a) { accId = a.account.id; accName = a.account.name }, function (e) { throw new Error('Module created, but credentials were not saved: ' + e.message) })
    }
    await Promise.all([mkGroup, mkAcc])
    var t = await api('POST', base + '/test-cases', { name: tc.name, start_url: tc.url, description: tc.steps, params: tc.params || [], group_id: gid, test_account_id: accId, status: tc.status })
    wiz.created = { apId: d.project.id, tcId: t.testCase.id, accId: accId, accName: accName }
    return wiz.created
  }
  // KD-3202: Back on Step 3 of 3 only in the New module wizard, and only before the module is saved (after a run or
  // "Edit execution steps" the module exists, so steps 1-2 - its name and path - can no longer change anything).
  function wizCanGoBack() { return !wiz.standalone && !wiz.autosim && !wiz.created }
  function wizAccs() { return (cur && cur.accounts) || [] }
  // New module wizard: no credentials exist yet, so "Execute with credentials" asks for the same inputs as the
  // Credentials tab's "Add credentials" form. They are saved with the module and used to run the test case.
  function wizNewCredHtml(tc) {
    var c = tc.newCred || {}, shape = c.shape || 'password'
    return '<div id="mwCredWrap"' + (tc.exec === 'creds' ? '' : ' style="display:none"') + '>' +
      '<div class="mw-f"><label for="mwCredName">Reference name *</label><input id="mwCredName" maxlength="80" placeholder="e.g. admin" autocomplete="off" value="' + esc(c.name || '') + '"><div class="mw-hint">Test cases pick credentials by this name.</div></div>' +
      '<div class="mw-f"><label for="mwCredEmail">Email ID / username *</label><input id="mwCredEmail" type="email" maxlength="200" autocomplete="off" value="' + esc(c.email || '') + '"></div>' +
      '<div class="mw-f"><label for="mwCredShape">Login type</label><select id="mwCredShape">' + [['password', 'Email + password'], ['otp', 'Email + one-time code'], ['token', 'API token']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === shape ? ' selected' : '') + '>' + o[1] + '</option>' }).join('') + '</select></div>' +
      '<div class="mw-f" id="mwCredPwWrap"' + (shape === 'otp' ? ' style="display:none"' : '') + '><label for="mwCredPw">Password / token *</label><div class="mw-pwwrap"><input id="mwCredPw" type="password" maxlength="2000" autocomplete="new-password" value="' + esc(c.password || '') + '"><button type="button" class="mw-pweye" id="mwCredPwEye" aria-label="Show password" aria-pressed="false">' + WIZ_EYE + '</button></div><div class="mw-hint">Encrypted when saved and never shown again.</div></div></div>'
  }
  // No saved login to pick from: the New module wizard (before the module exists, or it was created without a login),
  // or a test case in a module without credentials.
  function wizNeedsNewCred() { return wiz.standalone ? !wizAccs().length : !(wiz.created && wiz.created.accId) }
  // A test case in an existing module: save the typed login to that module first, then use it like any saved credential.
  async function wizSaveNewCred() {
    var tc = wiz.tc
    // KD-3155: New module wizard, module already created WITHOUT a login (first run chose "without credentials"), and the
    // user went back and chose "with credentials": save the login to that module and link it to the test case.
    if (!wiz.standalone && wiz.created && !wiz.created.accId && tc.exec === 'creds' && tc.newCred) {
      var nc = tc.newCred, nb = { name: nc.name, login_email: nc.email, auth_shape: nc.shape, autosim_project_id: wiz.created.apId }
      if (nc.shape !== 'otp') nb.password = nc.password
      var na = (await api('POST', '/api/projects/' + encodeURIComponent(wiz.projectId || pid()) + '/test-accounts', nb)).account
      wiz.created.accId = na.id; wiz.created.accName = na.name
      wiz.dirty = true   // wizSaveEdits links it (test_account_id = created.accId); tc.newCred stays: the run uses its name
      return
    }
    if (!wiz.standalone || tc.exec !== 'creds' || wizAccs().length || !tc.newCred) return
    var c = tc.newCred, body = { name: c.name, login_email: c.email, auth_shape: c.shape, autosim_project_id: cur.project.id }
    if (c.shape !== 'otp') body.password = c.password
    var acc = (await api('POST', '/api/projects/' + encodeURIComponent(cur.projectId) + '/test-accounts', body)).account
    cur.accounts = wizAccs().concat([acc]); tc.cred = acc.id; delete tc.newCred
    if (wiz.created) wiz.dirty = true   // the test case already exists: link the new login to it
  }
  function wizReadCred() {
    if (!$('mwCredName')) return
    wiz.tc.newCred = { name: $('mwCredName').value.trim(), email: $('mwCredEmail').value.trim(), shape: $('mwCredShape').value, password: $('mwCredPw').value }
  }
  function wizReadTc() {
    if ($('mwTcName')) wiz.tc = Object.assign(wiz.tc || {}, { name: $('mwTcName').value.trim(), url: $('mwTcUrl').value.trim(), steps: $('mwTcSteps').value.trim(), group: $('mwTcGroup') ? $('mwTcGroup').value : (wiz.tc && wiz.tc.group), newGroup: $('mwTcNewGroup') ? $('mwTcNewGroup').value.trim() : (wiz.tc && wiz.tc.newGroup), status: $('mwTcStatus') ? $('mwTcStatus').value : (wiz.tc && wiz.tc.status), category: $('mwTcCategory') ? $('mwTcCategory').value : (wiz.tc && wiz.tc.category), cred: $('mwTcCred') ? $('mwTcCred').value : (wiz.tc && wiz.tc.cred) })
    wizReadCred()
    if ($('mwTcParams')) { var pr = readParamsEditor('mwTcParams'); wiz.tc.params = pr.params || wiz.tc.params || []; wiz.tc.paramsErr = pr.error ? pr : null }
    return wiz.tc
  }
  function wizTcError(tc) {
    if (!tc.name) return { msg: 'Test case name is required.', id: 'mwTcName' }
    if (!/^https?:\/\/\S+$/.test(tc.url)) return { msg: 'Start URL must start with http:// or https://', id: 'mwTcUrl' }
    if (tc.group === WIZ_NEW_GROUP && !tc.newGroup) return { msg: 'Enter a name for the new group.', id: 'mwTcNewGroup' }
    if (tc.paramsErr) return { msg: tc.paramsErr.error, el: tc.paramsErr.el }
    if (tc.exec === 'creds' && wizNeedsNewCred()) {
      var c = tc.newCred || {}
      // Free text — any charset. The server derives the a-z0-9_- {{cred:...}} lookup key from whatever's typed here.
      if (!c.name) return { msg: 'Reference name is required.', id: 'mwCredName' }
      if (!c.email || c.email.indexOf('@') < 0) return { msg: 'Enter the email ID / username for the login.', id: 'mwCredEmail' }
      if (c.shape !== 'otp' && !c.password) return { msg: 'Password is required for this login type.', id: 'mwCredPw' }
    }
    return null
  }
  // ── Step 4: run the test case live. Saves the module + test case, starts the real AI recording
  // (POST /api/trails/author, the same call the New AutoSim dialog makes) and polls its session.
  async function wizRunStub() {
    var tc = wizReadTc(), bad = wizTcError(tc)
    if (!bad && tc.steps.length < 10) bad = { msg: 'Describe the execution steps (at least 10 characters) before running.', id: 'mwTcSteps' }
    if (bad) { $('mwErr').textContent = bad.msg; (bad.el || $(bad.id)).focus(); return }
    $('mwErr').textContent = ''
    $('mwRun').disabled = true; $('mwNext').disabled = true
    // KD-3207: switch to the run view immediately; the module / test case are saved while it shows "starting".
    // If saving fails the form comes back with the error.
    await wizStartRun(wizCreate(), function (err) { $('mwErr').textContent = err.message })
  }
  // Starts the real AI recording for wiz.tc / `made` and shows the live run view (step 4). Shared by the
  // New module wizard and "Run test case" on the requirements Review Test Cases step.
  // "made" may be a promise (the save is still in flight): the run view opens first, and onSaveFail(err) runs if it rejects.
  // KD-3297: a login typed in the New module wizard is looked up by the KEY the server saved it under ("Admin User" ->
  // "admin-user", "-2" on a clash), not the typed Reference name - sending the typed name failed the first run with
  // "unknown test account". made.accName is that key (set when wizCreate / wizSaveNewCred save the login).
  async function wizStartRun(made, onSaveFail) {
    var tc = wiz.tc
    try {
      var gen = wiz.gen = (wiz.gen || 0) + 1
      wiz.step = 4; wiz.run = { sid: null, status: 'starting', steps: [], startedAt: Date.now(), open: {}, error: '' }
      wizRender()
      if (made && typeof made.then === 'function') {
        try { made = await made }
        catch (err) { if (wiz.gen !== gen) return; wiz.step = 3; wiz.run = null; wizRender(); if (onSaveFail) onSaveFail(err); return }
        if (wiz.gen !== gen) return
      }
      var d = await api('POST', '/api/trails/author', {
        name: tc.name.slice(0, 80), objective: wizNumbered(tc.steps) + (wiz.extra ? '\n\n' + wiz.extra : '') + wizTagHint(wizUserSteps(tc.steps).length), base_url: tc.url, viewport: { preset: 'desktop', width: 1920, height: 1080 }, test_case_id: made.tcId, replace: true, test_account: (tc.exec === 'creds' ? (wiz.standalone ? (wizAccs().find(function (a) { return a.id === tc.cred }) || {}).name : (made.accName || (tc.newCred || {}).name)) : undefined) || undefined,
        // KD-3155: "Execute without credentials" is the user's answer to "which test account?" - the server must not ask it.
        without_credentials: tc.exec !== 'creds'
      })
      wiz.run.sid = d.sessionId; wiz.run.status = 'running'; wizRemember(); wizRender4()
      wizPoll(gen)
    } catch (err) {
      wiz.run.status = 'error'; wiz.run.error = err.message; wizRender4()
    }
  }
  // "Run test case" on Review Test Cases: save this one scenario as a test case (linked to its requirement),
  // then record it live in the same run view as the New module wizard.
  async function uxRunOne(id) {
    var s = uxScenarios().find(function (x) { return x.id === id }); if (!s) return
    uxReadShared()
    var name = uxVal(s, 'title').trim(), steps = uxVal(s, 'steps').trim(), url = uxVal(s, 'url').trim() || (ux.shared && ux.shared.url) || (ux.result && ux.result.startUrl) || ''
    var bad = !name ? 'add a test case name.' : steps.length < 10 ? 'describe the execution steps (at least 10 characters).' : !/^https?:\/\/\S+$/.test(url) ? 'add a Start URL (http:// or https://) in the row below.' : ''
    if (bad) { ux.open[id] = true; ux.err = id + ': ' + bad; return uxDraw() }
    ux.err = ''
    var b = document.querySelector('[data-ux="runone"][data-id="' + id + '"]'); if (b) { b.disabled = true; b.textContent = 'Starting…' }
    try {
      var out = await api('POST', reqBase() + '/requirement-docs/' + encodeURIComponent(ux.result.docId) + '/test-cases', {
        items: [{ scenario_id: s.dbId, name: name.slice(0, 120), start_url: url, steps: steps.slice(0, 4000), preconditions: uxVal(s, 'pre').trim().slice(0, 1000), expected_result: uxVal(s, 'exp').trim().slice(0, 1000) }],
        test_account_id: null, group_id: null, status: 'active',
      })
      if (!out.created.length) throw new Error((out.failed[0] && out.failed[0].error) || 'Could not save the test case.')
      var made = { apId: cur.project.id, tcId: out.created[0].testCaseId }
      ux.created = (ux.created || []).concat([Object.assign({ testCaseId: made.tcId }, s)])
      ux.selected[s.id] = false   // already added: "Add N Test Cases" must not add it again
      var bg = ensureWiz(); document.body.appendChild(bg)   // on top of this dialog
      wiz = { step: 3, tc: { name: name, url: url, steps: steps, group: '', status: 'active', exec: 'none' }, created: made }
      bg.classList.add('show')
      uxDraw()
      await wizStartRun(made)
    } catch (e) { ux.err = id + ': ' + e.message; ux.open[id] = true; uxDraw() }
  }
  async function wizPoll(gen) {
    var fails = 0
    while (wiz.gen === gen && wiz.step === 4 && wiz.run.status === 'running') {
      await new Promise(function (r) { setTimeout(r, wiz.run.cancelling ? 400 : 2000) })
      if (wiz.gen !== gen || wiz.step !== 4) return
      try {
        var asked = Date.now(), s = await api('GET', '/api/trails/author/' + encodeURIComponent(wiz.run.sid)); fails = 0; s.askedAt = asked
        if (wiz.gen !== gen) return
        wizApply(s, gen)
        wizRender4()
      } catch (err) { if (++fails >= (err.network ? 10 : 5)) { wiz.run.status = 'error'; wiz.run.error = err.message; wizRender4() } }
    }
  }
  // KD-3099: Pause / Continue. r.pause is '' | 'pausing' (asked, the action in progress is finishing) | 'paused', as the server
  // reports it. r.pausedMs is this session's paused time; r.pausedBase that of the sessions before a "Resume from checkpoint".
  function runApplyPause(r, s) {
    if (s.id && r.pauseSid && r.pauseSid !== s.id) { r.pausedBase = (r.pausedBase || 0) + (r.pausedMs || 0); r.pausedMs = 0 }
    if (s.id) r.pauseSid = s.id
    if (s.status === 'running' && s.askedAt && s.askedAt < (r.pauseAt || 0)) return   // asked before the last click on Pause / Continue: out of date
    if (s.pausedMs != null) { r.pausedMs = s.pausedMs; r.pauseSeen = Date.now() }
    if (!r.pauseBusy) r.pause = s.status === 'running' ? s.pauseState || '' : ''
  }
  // The run's own clock: it stands still while the run is paused. Every time shown in the run view is measured on it.
  function runNow(r) { return (r.pause === 'paused' && r.pauseSeen || Date.now()) - (r.pausedBase || 0) - (r.pausedMs || 0) }
  // s: the object the next redraw reads the pause state from. redraw() returns false when another run is shown by then.
  async function runTogglePause(r, s, sid, redraw) {
    if (r.pauseBusy || r.status !== 'running' || r.pause === 'pausing') return
    var was = r.pause || '', go = was === 'paused', d = null
    r.pauseBusy = true; r.pause = go ? '' : 'pausing'; redraw()
    try { d = await api('POST', '/api/trails/author/' + encodeURIComponent(sid) + (go ? '/continue' : '/pause')) }
    catch (e) { r.pause = was; if (e.status !== 409) toast((go ? 'Could not continue the run: ' : 'Could not pause the run: ') + e.message, true) }   // 409: it just ended, the next poll shows the result
    r.pauseBusy = false; r.pauseAt = Date.now()
    var show = function (x) { s.pauseState = x.pauseState; s.pausedMs = x.pausedMs; s.askedAt = 0; runApplyPause(r, { status: 'running', pauseState: x.pauseState, pausedMs: x.pausedMs }); return redraw() }
    if (!d || r.status !== 'running') { redraw(); return }
    // An action is on the page right now: look again shortly (not at the next 2s poll), so "paused" shows as soon as it is.
    for (var i = 0; show(d) !== false && r.pause === 'pausing' && r.status === 'running' && i < 60; i++) {
      await new Promise(function (f) { setTimeout(f, 300) })
      try { d = await api('GET', '/api/trails/author/' + encodeURIComponent(sid)) } catch (e) { return }
      if (d.status !== 'running' || r.pauseBusy) return   // ended meanwhile: the normal poll shows the result
    }
  }
  // Copies a polled /api/trails/author/:id session into wiz.run.
  function wizApply(s, gen) {
    wiz.run.steps = s.steps || []; wiz.run.limitMs = s.limitMs; runApplyPause(wiz.run, s)
    if (s.status !== 'running') { wiz.run.status = s.status; wiz.run.stall = s.stallReason; wiz.run.verdict = s.verificationVerdict; wiz.run.redCause = s.redCause || null; wiz.run.vRunId = s.verificationRunId || ''; wiz.run.canResume = s.resumable === true && !!s.resumeTargetId; wiz.run.resumeTarget = s.resumeTargetId || ''; wiz.run.trailId = s.trailId || ''; wiz.run.endedAt = runNow(wiz.run); if (s.status === 'crystallized' && wiz.run.vRunId) wizLoadResult(gen) }
  }
  // KD-3209 (refresh): a browser refresh used to drop the run view, and the dashboard's old New AutoSim dialog then
  // reattached to the run instead (unlocked form, not linked to the test case). The run view now remembers its run in
  // this tab's sessionStorage (no passwords) and reopens itself after a refresh, still live, or with the result if
  // the run ended meanwhile. Forgotten when the popup closes.
  var WIZ_RUN_KEY = 'klav.wizRun'
  function wizRemember() {
    try {
      var r = wiz.run; if (wiz.step !== 4 || !r || !r.sid || !wiz.created) return
      var tc = Object.assign({}, wiz.tc)
      if (tc.newCred) tc.newCred = { name: tc.newCred.name || '' }   // never the password
      if (wiz.standalone) { tc._groupLabel = groupName(tc.group); var a = wizAccs().find(function (x) { return x.id === tc.cred }); tc._credLabel = a ? a.displayName || '' : '' }
      sessionStorage.setItem(WIZ_RUN_KEY, JSON.stringify({ sid: r.sid, at: Date.now(), project: pid(), standalone: !!wiz.standalone, autosim: !!wiz.autosim, created: wiz.created, tc: tc, startedAt: r.startedAt }))
    } catch (e) { }
  }
  function wizForget() { try { sessionStorage.removeItem(WIZ_RUN_KEY) } catch (e) { } }
  var wizRestoring = null
  // Resolves true when it reopened the run view (the dashboard then must not reattach the run into its own dialog).
  function wizRestore() {
    if (wizRestoring) return wizRestoring
    wizRestoring = (async function () {
      var saved = null; try { saved = JSON.parse(sessionStorage.getItem(WIZ_RUN_KEY) || 'null') } catch (e) { }
      if (!saved || !saved.sid || !saved.created) return false
      if (saved.project !== pid() || Date.now() - (saved.at || 0) > 6 * 3600 * 1000) { wizForget(); return false }
      var s
      try { s = await api('GET', '/api/trails/author/' + encodeURIComponent(saved.sid)) }
      catch (e) { if (e.status === 404) wizForget(); return false }
      var bg = ensureWiz()
      var gen = ((wiz && wiz.gen) || 0) + 1
      // Comes back minimized (the card bottom-right): the page the user refreshed stays usable; Maximize opens the full view.
      wiz = { step: 4, view: 'min', standalone: saved.standalone, autosim: saved.autosim, tc: saved.tc, created: saved.created, gen: gen,
        run: { sid: saved.sid, status: 'running', steps: [], startedAt: saved.startedAt || s.createdAt || Date.now(), open: {}, error: '' } }
      wizApply(s, gen)
      if (s.status !== 'running' && s.updatedAt) wiz.run.endedAt = s.updatedAt   // ended during the refresh: its real end time
      wizRender(); bg.classList.add('show')
      if (wiz.run.status === 'running') wizPoll(gen)
      return true
    })()
    return wizRestoring
  }
  window.klavAspReattach = wizRestore
  // The finished recording's verification run is a real run of the test case: fetch its row (result, steps,
  // duration) so the report summary here matches the test case's Execution results table.
  async function wizLoadResult(gen) {
    for (var i = 0; i < 4 && wiz.gen === gen; i++) {
      try {
        var d = await api('GET', '/api/autosim-projects/' + encodeURIComponent(wiz.created.apId) + '/test-cases/' + encodeURIComponent(wiz.created.tcId) + '/runs')
        var row = (d.runs || []).find(function (x) { return x.runId === wiz.run.vRunId })
        if (row) { wiz.run.result = row; if (wiz.step === 4) wizRender4(); return }
      } catch (e) { /* retry */ }
      await new Promise(function (r) { setTimeout(r, 1500) })
    }
  }
  // Same as "Resume from checkpoint" in the Create AutoSim dialog: continue a stopped recording from its
  // saved checkpoint as a new session, and keep showing it live in this view.
  async function wizResume() {
    var b = $('mwRunResume'); if (b) { b.disabled = true; b.textContent = 'Resuming...' }
    var r = wiz.run
    r.resumeErr = ''
    var stoppedOn = wizGroups().filter(function (g) { return g.status === 'fail' || g.status === 'run' })[0]   // the step the run stopped on
    try {
      // Same target rule as the old dialog: the server names the session to resume (a failed resume resumes its restored parent).
      var d = await api('POST', '/api/trails/author/' + encodeURIComponent(r.resumeTarget || r.sid) + '/resume')
      var gen = wiz.gen = (wiz.gen || 0) + 1
      // Keep the steps already completed (with their actions and screenshots): they are not run again, the resumed session only continues.
      r.prior = (r.prior || []).concat((r.steps || []).filter(function (a) { return a.op !== 'resumed' }).map(function (a) { return Object.assign({}, a, { _sid: r.sid }) }))
      r.resumeFrom = stoppedOn ? stoppedOn.i : 0; r.resumeAt = runNow(r); r.seen = {}
      r.steps = []   // they are in r.prior now; the resumed session's own log arrives with the next poll
      r.sid = d.sessionId; r.status = 'running'; r.canResume = false; r.error = ''; r.stall = ''; r.endedAt = null
      var T = r.stepT || {}, ks = Object.keys(T).map(Number).sort(function (x, y) { return y - x }); if (ks.length && T[ks[0]].e != null) delete T[ks[0]].e   // re-open the step that stopped
      wizRemember(); wizRender4(); wizPoll(gen)
    } catch (e) {
      // The server's plain-language refusal is shown as is (not paused / too old / no checkpoint / already resumed / another AutoSim running).
      r.resumeErr = e.status ? (/^Request failed \(\d+\)$/.test(e.message) ? "Couldn't resume (" + e.status + '). Please start a new run.' : e.message) : 'Network error - try again.'
      wizRender4()
    }
  }
  // "Edit execution steps" on a stopped run: unlock the left panel with the test case's values; the stopped log stays on the
  // right, read-only. "Run test case" then saves the edits to the SAME test case and starts a new run from step 1.
  function wizEditSteps() {
    var pane = $('mwRunPane'), log = pane ? pane.innerHTML : ''
    clearInterval(wiz.tick); wiz.gen = (wiz.gen || 0) + 1
    wiz.step = 3; wiz.run = null; wiz.dirty = true; wizForget()
    wizRender()
    var right = document.querySelector('#aspModWizBox .mw-right')
    if (right && log) {
      right.innerHTML = '<div class="mw-runpane">' + log + '</div>'
      right.querySelectorAll('.mw-rfoot,.mw-pause').forEach(function (e) { e.remove() })
      right.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id') })
      right.querySelectorAll('button:not([data-mwwin])').forEach(function (b) { b.disabled = true })
      wizBindWin(right)   // KD-3209: the old log is read-only, but Minimize must still work on this screen
    }
    var close = function () { var c = wiz.created; wizClose(); if (ux) uxClose(); go(wiz.autosim ? { asp: c.apId, tc: c.tcId } : { asp: c.apId, tab: 'test-cases' }) }   // the test case already exists: show it
    if ($('mwCancel')) $('mwCancel').onclick = close
    if ($('mwTcSteps')) $('mwTcSteps').focus()
  }
  // Saves what was edited in the left panel to the test case this popup already created.
  async function wizSaveEdits() {
    var tc = wiz.tc, c = wiz.created
    var patch = { name: tc.name, start_url: tc.url, description: tc.steps, params: tc.params || [], test_account_id: tc.exec === 'creds' ? ((wiz.standalone ? tc.cred : c.accId) || null) : null }
    if (!wiz.autosim) { patch.status = tc.status; if (wiz.standalone) { patch.group_id = tc.group || null; patch.category = tc.category || 'functional' } }
    await api('PATCH', '/api/autosim-projects/' + encodeURIComponent(c.apId) + '/test-cases/' + encodeURIComponent(c.tcId), patch)
  }
  // KD-3214: confirm once, then cancel at once. The popup flips to "cancelled" immediately; the stop request goes to the
  // server in the background (it ends the in-flight AI call at once). If the request fails the run is shown running again.
  async function wizCancelRun() {
    var r = wiz.run
    if (!r || r.status !== 'running' || r.cancelAsking) return
    r.cancelAsking = true
    var ok
    try {
      ok = typeof window.klavConfirm === 'function'
        ? await window.klavConfirm({ title: 'Cancel this run?', message: 'The run will stop now and cannot be resumed.', confirmText: 'Yes, cancel run', cancelText: 'Keep running' })
        : window.confirm('Cancel this run?\n\nThe run will stop now and cannot be resumed.')
    } finally { r.cancelAsking = false }
    if (!ok || wiz.run !== r || r.status !== 'running') return
    var sid = r.sid, gen = wiz.gen
    r.status = 'failed'; r.stall = 'cancelled by user'; r.canResume = false; r.endedAt = runNow(r)
    wizRender4()
    api('POST', '/api/trails/author/' + encodeURIComponent(sid) + '/cancel').catch(function (e) {
      if (e && e.status === 409) return   // already finished on its own
      if (wiz.run !== r || r.sid !== sid) return
      r.status = 'running'; r.stall = ''; r.endedAt = null; wizRender4(); wizPoll(gen)
    })
  }
  function wizTick() {
    var el = $('mwElapsed'); if (!el || !wiz.run) return
    var end = wiz.run.endedAt || runNow(wiz.run), sec = Math.max(0, Math.floor((end - wiz.run.startedAt) / 1000))
    // KD-3248: once the saved result is in, show its duration (rounded like fmtDur) so it matches the Duration column.
    var saved = wiz.run.result && wiz.run.result.durationMs
    if (saved != null) sec = Math.round(saved / 1000)
    el.textContent = fmtClock(sec * 1000)
    var T = wiz.run.stepT || {}
    document.querySelectorAll('#aspModWiz [data-mws]').forEach(function (e) { var t = T[e.getAttribute('data-mws')]; if (t && t.s != null && t.e == null) e.textContent = fmtClock(runNow(wiz.run) - t.s) })
  }
  // The run view is rebuilt on every poll (~2s). Put the scroll position back so scrolling down to follow
  // the log, or to read a step, does not jump to the top.
  function setRunHtml(box, html) {
    var old = box.querySelector('.mw-rbody'), top = old ? old.scrollTop : 0, pane = box.scrollTop
    // Each step's action list scrolls on its own: follow the newest action, unless the user scrolled up to read.
    var lists = function (fn) { box.querySelectorAll('.mw-step').forEach(function (s) { var b = s.querySelector('[data-mwstep]'), l = s.querySelector('.mw-alist'); if (b && l) fn(b.getAttribute('data-mwstep'), l) }) }
    var kept = {}; lists(function (id, l) { kept[id] = { top: l.scrollTop, end: l.scrollTop + l.clientHeight >= l.scrollHeight - 8 } })
    box.innerHTML = html
    lists(function (id, l) { var k = kept[id]; l.scrollTop = !k || k.end ? l.scrollHeight : k.top })
    var nu = box.querySelector('.mw-rbody'); if (nu && top) nu.scrollTop = top
    if (pane) box.scrollTop = pane
  }
  // KD-3209: window control for the run (execution) view. wiz.view: null (the popup) | 'min' (a small live card
  // bottom-right, no backdrop, so the page behind stays usable while the test runs). The popup shows only Minimize;
  // the card shows only Maximize, which brings the popup back. The run keeps polling in both states.
  var WIZ_MIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>'
  var WIZ_MAX = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>'
  function wizWinBtns() {
    var b = function (act, label, icon) { return '<button type="button" class="mw-winbtn" data-mwwin="' + act + '" aria-label="' + label + '" title="' + label + '">' + icon + '</button>' }
    return '<span class="mw-winbtns">' + (wiz.view === 'min' ? b('max', 'Maximize', WIZ_MAX) : b('min', 'Minimize', WIZ_MIN)) + '</span>'
  }
  function wizSetView(v) {
    wiz.view = v === 'min' ? 'min' : null
    var bg = $('aspModWiz'), box = $('aspModWizBox'); if (!bg || !box) return
    bg.classList.toggle('mw-min', wiz.view === 'min')
    box.setAttribute('aria-modal', wiz.view === 'min' ? 'false' : 'true')   // minimized it no longer blocks the page
  }
  // Wires the Minimize / Maximize button. The run view redraws itself; the form only swaps the button, so nothing typed is lost.
  function wizBindWin(root) {
    root.querySelectorAll('[data-mwwin]').forEach(function (b) {
      b.onclick = function () {
        var act = b.dataset.mwwin, box = $('aspModWizBox')
        wizSetView(act === 'min' ? 'min' : null)   // Maximize = back to the popup
        if (wiz.step === 4) wizRender4()
        else { var span = b.closest('.mw-winbtns'); if (span) { span.outerHTML = wizWinBtns(); wizBindWin(box) } }
        var again = box && box.querySelector('.mw-winbtn'); if (again) again.focus()   // keep keyboard focus in the controls
      }
    })
  }
  function wizRender4() {
    var pane = $('mwRunPane'); if (!pane) return
    setRunHtml(pane, wizRunHtml())
    wizBindWin(pane)
    pane.querySelectorAll('[data-mwstep]').forEach(function (b) { b.onclick = function () { var k = b.dataset.mwstep; wiz.run.open[k] = b.getAttribute('aria-expanded') !== 'true'; wizRender4() } })
    if ($('mwRunPause')) $('mwRunPause').onclick = function () { var r = wiz.run; runTogglePause(r, {}, r.sid, function () { if (wiz.run !== r || wiz.step !== 4) return false; wizRender4() }) }
    if ($('mwRunCancel')) $('mwRunCancel').onclick = wizCancelRun
    if ($('mwRunResume')) $('mwRunResume').onclick = wizResume
    if ($('mwRunEdit')) $('mwRunEdit').onclick = wizEditSteps
    if ($('mwRunShare')) $('mwRunShare').onclick = async function () {
      var b = this, m = $('mwShareMsg'); b.disabled = true; m.textContent = ''
      try {
        var d = await api('POST', '/api/trails/walks/' + encodeURIComponent(wiz.run.vRunId) + '/share')
        await navigator.clipboard.writeText(d.url); m.style.color = 'var(--green)'; m.textContent = 'Link copied - valid 30 days'
      } catch (e) { m.style.color = 'var(--rose)'; m.textContent = e.message || 'Share failed.' }
      setTimeout(function () { b.disabled = false }, 3000)
    }
    if ($('mwRunActivate')) $('mwRunActivate').onclick = async function () {
      var b = this; b.disabled = true; b.textContent = 'Activating...'
      try { await api('POST', '/api/trails/' + encodeURIComponent(wiz.run.trailId) + '/approve'); wiz.run.activated = true; toast('AutoSim activated'); wizRender4() }
      catch (e) { b.disabled = false; b.textContent = 'Looks right - activate'; toast(e.message, true) }
    }
    if ($('mwRunDraft')) $('mwRunDraft').onclick = function () { var t = wiz.run.trailId; wizClose(); if (ux) uxClose(); if (typeof window.klavOpenDraftReview === 'function') window.klavOpenDraftReview(t); else toast('AutoSims is still loading. Try again in a moment.', true) }
    if ($('mwRunView')) $('mwRunView').onclick = function () { wizClose(); if (ux) uxClose(); go({ asp: wiz.created.apId, tc: wiz.created.tcId }) }
    if ($('mwRunClose')) $('mwRunClose').onclick = function () { wizClose(); if (ux) uxClose(); go(wiz.autosim ? { asp: wiz.created.apId, tc: wiz.created.tcId } : { asp: wiz.created.apId, tab: 'test-cases' }) }
    wizTick()
  }
  // The test case's own written steps ("1. Log in" ...), so the live log is grouped by THEM, not by every
  // low-level browser action the AI takes (open page, type email, type password, click Login -> "Step 1").
  function wizUserSteps(text) {
    var out = String(text || '').split(/\r?\n/).map(function (l) { return l.replace(/^\s*(?:step\s*)?\d+\s*[.):\-]\s*/i, '').replace(/^\s*[-*]\s+/, '').trim() }).filter(Boolean)
    return out.length ? out : ['Run the test case']
  }
  var WIZ_TAG = /^\s*\[?\s*step\s*(\d+)\s*\]?\s*[:.\-]?\s*/i
  // Appended to the objective: the AI starts each action's rationale with the user's step number.
  function wizTagHint(n) {
    return '\n\n(Progress tagging: the numbered steps above are steps 1 to ' + n + '. Begin the "rationale" of every action with "[Step N] " where N is the number, as written above, of the step whose goal that action carries out (for example every action needed to sign in, including the sign-in button, belongs to the sign-in step). Finish step N before starting step N+1 and never skip ahead. Never go back to a finished step either: its result is still on the page (for example a form you opened stays open while you fill it), and redoing it (re-opening the form) throws away what was entered since.)'
  }
  // The steps exactly as the run view lists them, numbered, so the AI's "[Step N]" tags and the cards on screen mean the same step.
  function wizNumbered(text) { return wizUserSteps(text).map(function (t, i) { return (i + 1) + '. ' + t }).join('\n') }
  function wizDesc(s) {
    var t = String(s.rationale || '').replace(WIZ_TAG, '').trim().split(/\n+/)[0]
    if (t.length > 130) t = t.slice(0, 127).replace(/\s+\S*$/, '') + '...'
    return t || [s.op || 'action', s.selector || s.url || ''].join(' ').trim()
  }
  function fmtClock(ms) { var sec = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map(function (x) { return String(x).padStart(2, '0') }).join(':') }
  var WIZ_CHEV_UP = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>'
  var WIZ_CHEV_DN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
  var WIZ_CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>'
  var WIZ_PAUSE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
  var WIZ_PLAY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>'
  var WIZ_X_ICON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  var WIZ_EXPAND = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>'
  var WIZ_EYE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>'
  var WIZ_EYE_OFF = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>'
  var WIZ_LOCK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
  // Groups the recorded actions under the user's steps and decides each step's status.
  function wizGroups() {
    var r = wiz.run, defs = wizUserSteps(wiz.tc.steps), n = defs.length, st = (r.prior || []).concat(r.steps || [])   // r.prior: the steps already done before a Resume
    var running = r.status === 'running' || r.status === 'starting', crys = r.status === 'crystallized'
    // After "Resume from checkpoint" the new session's log starts with one untagged "resumed" placeholder per earlier action. They
    // are not work: skip them and start at the step the run stopped on (r.resumeFrom), so the view continues from there instead of
    // showing Step 1 until the first new action arrives. The first tagged action then decides where the run really is - if the AI
    // had to start over (for example the login was lost) that is shown as it is.
    var groups = defs.map(function (t, i) { return { i: i, title: t, acts: [], status: 'pending' } }), hadPrior = !!(r.prior && r.prior.length), prev = hadPrior ? 0 : Math.min(n - 1, r.resumeFrom || 0), afterResume = false, curStarted = false
    var now = runNow(r); r.seen = r.seen || {}
    var lastT = r.resumeAt || r.startedAt
    st.forEach(function (a) {
      if (a.op === 'resumed') return   // placeholder rows a resumed session starts with (one per earlier action): not work
      if (!a._sid && !curStarted) { curStarted = true; afterResume = r.resumeFrom != null }   // first action of the resumed session
      var m = WIZ_TAG.exec(a.rationale || ''), k = m ? Math.min(n, Math.max(1, +m[1])) - 1 : prev
      if (k < prev && !(afterResume && m)) k = prev   // steps only move forward (except the first tagged action after a resume)
      if (m) afterResume = false
      if (!a._sid) {   // actions of earlier sessions keep the duration they already have
        if (r.seen[a.idx] == null) r.seen[a.idx] = now   // poll granularity ~2s: good enough for a per-action clock
        a.dur = Math.max(0, r.seen[a.idx] - lastT); lastT = r.seen[a.idx]
      }
      groups[k].acts.push(a); prev = k
    })
    var curIdx = st.length ? prev : 0
    groups.forEach(function (g) {
      if (crys) g.status = 'done'
      else if (g.i < curIdx) g.status = 'done'
      else if (g.i === curIdx) g.status = running ? 'run' : (st.length ? 'fail' : 'pending')
      else g.status = 'pending'
    })
    r.stepT = r.stepT || {}
    groups.forEach(function (g) {
      var t = r.stepT[g.i] = r.stepT[g.i] || {}
      if (g.status !== 'pending' && t.s == null) t.s = now
      if ((g.status === 'done' || g.status === 'fail') && t.e == null) t.e = r.endedAt || now
    })
    return groups
  }
  function wizRunHtml() {
    var r = wiz.run, running = r.status === 'running' || r.status === 'starting', held = running && r.pause === 'paused'
    var done = !running, good = r.status === 'crystallized', groups = wizGroups(), n = groups.length
    var nDone = groups.filter(function (g) { return g.status === 'done' }).length
    var nRun = groups.filter(function (g) { return g.status === 'run' }).length
    var nPend = groups.filter(function (g) { return g.status === 'pending' }).length
    var nFail = groups.filter(function (g) { return g.status === 'fail' }).length
    var curG = groups.filter(function (g) { return g.status === 'run' || g.status === 'fail' })[0]
    var pct = Math.round((nDone + (nRun ? 0.5 : 0)) / n * 100); if (good) pct = 100
    if (running) clearInterval(wiz.tick), wiz.tick = setInterval(wizTick, 1000); else clearInterval(wiz.tick)
    var head = '<div class="mw-rhead"><span class="' + (held ? 'mw-ricon held' : running ? 'mw-spin' : good ? 'mw-ricon ok' : 'mw-ricon bad') + '">' + (held ? WIZ_PAUSE : running ? '' : good ? WIZ_CHECK : '!') + '</span>' +
      '<div class="mw-rtitle"><h3>' + (held ? 'Test case paused' : running ? 'Running test case' : good ? 'Test case recorded' : r.status === 'error' ? 'Could not run' : 'Run stopped') + '</h3><div>' + esc(wiz.tc.name) + '</div></div>' +
      '<div class="mw-rstate">' + (running ? (held ? 'Paused' : r.pause === 'pausing' ? 'Pausing ...' : 'Running ...') + '<br>Step ' + (curG ? curG.i + 1 : 1) + ' of ' + n : '') + '</div>' +
      (r.status === 'running' && r.sid ? '<button type="button" class="mw-pause' + (held ? ' go' : '') + '" id="mwRunPause"' + (r.pause === 'pausing' ? ' disabled title="Finishing the current action"' : '') + '>' + (held ? WIZ_PLAY + 'Continue' : WIZ_PAUSE + (r.pause === 'pausing' ? 'Pausing...' : 'Pause')) + '</button>' : '') +
      (running && r.sid ? '<button type="button" class="mw-pause" id="mwRunCancel"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Cancel run</button>' : '') + wizWinBtns() + '</div>'
    var bar = '<div class="mw-barrow"><div class="mw-bar' + (good ? ' ok' : nFail ? ' bad' : '') + '"><i style="width:' + pct + '%"></i></div><b>' + pct + '%</b></div>' +
      '<div class="mw-counts"><span class="c-ok"><i class="ci ok">' + WIZ_CHECK + '</i>' + nDone + ' Completed</span>' + (nRun ? '<span class="c-run"><i class="ci run"></i>' + nRun + (held ? ' Paused</span>' : ' In Progress</span>') : '') + (nFail ? '<span class="c-bad"><i class="ci bad">' + WIZ_X_ICON + '</i>' + nFail + ' Failed</span>' : '') +
      '<span class="c-pend"><i class="ci pend"></i>' + nPend + ' Pending</span><span class="mw-vdiv"></span><span class="mw-el">Elapsed time: <b id="mwElapsed">00:00:00</b></span></div>'
    var P = encodeURIComponent(pid())
    var LBL = { done: 'Completed', run: held ? 'Paused' : 'In Progress', fail: 'Failed', pending: 'Pending' }
    var rows = groups.map(function (g) {
      var open = g.i in r.open ? !!r.open[g.i] : g.status === 'run' || g.status === 'fail'
      if (g.status === 'pending') open = false
      var last = g.acts[g.acts.length - 1], t = r.stepT[g.i] || {}
      var sub = g.status === 'pending' ? 'Will start after the previous step' : g.status === 'run' ? (last ? wizDesc(last) : 'Starting...') : g.status === 'fail' ? ((last && last.error) || (r.stall || 'This step did not finish')) : (last ? wizDesc(last) : 'Completed')
      var shotAct = null; g.acts.forEach(function (a) { if (a.screenshotKey) shotAct = a })
      // A step only ever shows its OWN screenshot: borrowing a later step's picture showed the wrong screen under this step.
      var shotUrl = shotAct ? '/api/trails/author/' + encodeURIComponent(shotAct._sid || r.sid) + '/steps/' + encodeURIComponent(shotAct.idx) + '/screenshot?project=' + P : ''
      var shot = shotAct ? '<img src="' + shotUrl + '" alt="Screen after step ' + (g.i + 1) + '" loading="lazy"><a class="mw-expand" href="' + shotUrl + '" target="_blank" rel="noopener" aria-label="Open screenshot full size" title="Open full size">' + WIZ_EXPAND + '</a>' : '<div class="mw-noshot">' + (g.status === 'run' ? 'Waiting for the next screenshot...' : 'No screenshot for this step.') + '</div>'
      var list = g.acts.map(function (a) {
        return '<li class="' + (a.ok ? 'ok' : 'bad') + '"><span class="mw-ai">' + (a.ok ? WIZ_CHECK : WIZ_X_ICON) + '</span><span class="mw-at">' + esc(wizDesc(a)) + (a.error ? '<em> - ' + esc(a.error) + '</em>' : '') + '</span><span class="mw-atime">' + fmtClock(a.dur || 0) + '</span></li>'
      }).join('') + (!g.acts.length && g.status === 'done' ? '<li class="ok"><span class="mw-ai">' + WIZ_CHECK + '</span><span class="mw-at">' + (g.i === 0 ? 'Opened ' + esc(wiz.tc.url) : 'Completed') + '</span><span class="mw-atime">' + fmtClock(((r.stepT[g.i] || {}).e || 0) - ((r.stepT[g.i] || {}).s || 0)) + '</span></li>' : '') + (g.status === 'run' ? '<li class="run"><span class="mw-ai spin"></span><span class="mw-at">' + (held ? 'Paused. Press Continue to go on from here.' : 'Working on the next action ...') + '</span><span class="mw-prog">' + LBL.run + '</span></li>' : '')
      return '<div class="mw-step ' + (g.status === 'done' ? 'pass' : g.status) + (held && g.status === 'run' ? ' held' : '') + '"><button type="button" class="mw-srow" data-mwstep="' + g.i + '" aria-expanded="' + open + '"' + (g.status === 'pending' ? ' disabled' : '') + '>' +
        '<span class="mw-sic' + (g.status === 'run' ? ' spin' : '') + '">' + (g.status === 'done' ? WIZ_CHECK : g.status === 'fail' ? WIZ_X_ICON : '') + '</span>' +
        '<span class="mw-stext"><b>Step ' + (g.i + 1) + ' \u00B7 ' + esc(g.title) + '</b><span>' + esc(sub) + '</span></span>' +
        '<span class="mw-badge ' + (g.status === 'done' ? 'pass' : g.status) + '">' + LBL[g.status] + '</span><span class="mw-stime" data-mws="' + g.i + '">' + (t.s != null ? fmtClock((t.e || runNow(r)) - t.s) : '') + '</span>' +
        '<span class="mw-chev">' + (open ? WIZ_CHEV_UP : WIZ_CHEV_DN) + '</span></button>' +
        (open ? '<div class="mw-sbody"><div class="mw-sgrid"><ul class="mw-alist">' + (list || (g.status === 'run' ? '<li class="run"><span class="mw-ai spin"></span><span class="mw-at">Starting ...</span><span class="mw-prog">In progress</span></li>' : '<li><span class="mw-at">No actions were needed.</span></li>')) + '</ul><div class="mw-shot">' + shot + '</div></div></div>' : '') + '</div>'
    }).join('')
    var report = ''
    if (good && r.vRunId && wiz.created) {
      var rr = r.result, res = rr ? (RESULT[rr.status] || [rr.status, '']) : null
      var rid = encodeURIComponent(r.vRunId), reportHref = '/autosims/walk/' + rid + '?project=' + P + '&from=' + encodeURIComponent(urlFor({ asp: wiz.created.apId, tc: wiz.created.tcId }))
      var vv = String(r.verdict || '').toLowerCase()
      var guide = vv === 'red' || vv === 'false' ? " - AutoSim couldn't replay deterministically; review the PDF before activating." : vv === 'amber' ? ' - healed but unconfirmed; review the findings queue or activate to enable enforcement.' : ''
      report = '<h4>Execution report</h4><div class="mw-report"><div class="mw-verdict">AutoSim created (draft). Verification walk: <b class="v-' + esc(vv) + '">' + esc(String(r.verdict || '?').toUpperCase()) + '</b><span class="muted">' + esc(guide) + '</span></div><div class="mw-rsum">' +
        '<div><span>Result</span><b>' + (res ? '<span class="asp-pill ' + res[1] + '">' + esc(res[0]) + '</span>' : esc(String(r.verdict || 'Checking...').toUpperCase())) + '</b></div>' +
        '<div><span>Steps</span><b>' + (rr && rr.steps ? runStepsSummary(rr) : '-') + '</b></div>' +
        '<div><span>Duration</span><b>' + (rr ? esc(fmtDur(rr.durationMs)) : '-') + '</b></div>' +
        '<div><span>Mode</span><b>' + (rr ? (rr.aiCalls === 0 ? 'Script replay' : 'Replay + AI fixes (' + rr.aiCalls + ')') : '-') + '</b></div>' + (rr && rr.findings ? '<div><span>Findings</span><b>' + rr.findings + '</b></div>' : '') + '</div>' +
        '<div class="mw-ract"><a class="btn btn-ghost btn-sm" href="' + esc(reportHref) + '" target="_blank" rel="noopener">View report</a>' +
        '<a class="btn btn-ghost btn-sm" data-recorded-replay="' + esc(r.vRunId) + '" href="' + esc(reportHref + '#recordingSection') + '" target="_blank" rel="noopener" title="Watch the recording of this run (opens the report at the video)">Replay</a>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="mwRunShare" title="Copy a link to this report (valid 30 days)">Share</button>' +
        '<a class="btn btn-ghost btn-sm mw-pdf" href="/api/trails/walks/' + rid + '/report.pdf?project=' + P + '" target="_blank" rel="noopener"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>PDF</a><span class="mw-sharemsg" id="mwShareMsg"></span>' +
        '</div></div>' +
        '<h4>Execution results</h4><div class="mw-report"><div class="mw-rsum"><div><span>When</span><b>' + (rr ? esc(fmtWhen(rr.startedAt)) : '-') + '</b></div><div><span>Result</span><b>' + (res ? '<span class="asp-pill ' + res[1] + '">' + esc(res[0]) + '</span>' : '-') + '</b></div><div><span>Duration</span><b>' + (rr ? esc(fmtDur(rr.durationMs)) : '-') + '</b></div></div>' +
        '<div class="muted" style="font-size:12.5px">Saved to this test case. Every later run is listed under Execution results on the test case page.</div></div>'
    }
    var msg = ''
    if (r.status === 'error') msg = '<div class="mw-rmsg bad">' + esc(r.error) + '</div>'
    else if (done && !good) msg = '<div class="mw-rmsg bad">Stopped: ' + esc(String(r.stall || r.status).replace(/\.\s*$/, '')) + '. ' + (r.canResume ? 'Resume from checkpoint continues from where it stopped.' : 'The test case is saved - open it to refine the steps and record again.') + (r.resumeErr ? ' <b>Could not resume: ' + esc(r.resumeErr) + '</b>' : '') + '</div><div class="mw-rhint">Refine the objective above and hit Run test case again.</div>'
    else if (good) msg = '<div class="mw-rmsg ok">AutoSim created (draft)' + (r.verdict ? ' \u00B7 verification: <b>' + esc(String(r.verdict).toUpperCase()) + '</b>' : '') + '.</div>' +
      // The recording steps above can all be Completed while the follow-up script replay (verification) fails: say why.
      (String(r.verdict).toLowerCase() === 'red' && r.redCause ? '<div class="mw-rmsg bad">' + (r.redCause.authoredStep ? 'Replay failed at: ' + esc(r.redCause.authoredStep) + '. ' : '') + esc(r.redCause.explanation || '') + (r.redCause.remedy ? ' <b>' + esc(r.redCause.remedy) + '</b>' : '') + '</div>' : '')
    var pdfBtn = good && r.vRunId ? '<a class="btn btn-ghost mw-pdf" id="mwRunPdf" href="/api/trails/walks/' + encodeURIComponent(r.vRunId) + '/report.pdf?project=' + P + '" target="_blank" rel="noopener" title="Download the execution report as a PDF"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>PDF</a>' : ''
    var resumeBtn = done && !good && r.canResume ? '<button type="button" class="btn btn-indigo" id="mwRunResume"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-2px;margin-right:6px"><path d="M7 4v16l13-8z"/></svg>Resume from checkpoint</button>' : ''
    var draftBtn = done && !good && r.trailId ? '<button type="button" class="mw-saveclose" id="mwRunDraft">Review partial draft</button>' : ''
    var actBtn = good && r.trailId ? (r.activated ? '<span class="mw-activated">Activated</span>' : '<button type="button" class="btn btn-indigo" id="mwRunActivate">Looks right - activate</button>') : ''
    var editBtn = done && !good && wiz.created ? '<button type="button" class="btn btn-ghost" id="mwRunEdit">Edit execution steps</button>' : ''
    // KD-3264: Replay sits in the footer of a passed run, next to PDF, and opens the report at its recording.
    var replayBtn = good && r.vRunId ? '<a class="btn btn-ghost mw-pdf" data-recorded-replay="' + esc(r.vRunId) + '" href="/autosims/walk/' + encodeURIComponent(r.vRunId) + '?project=' + P + (wiz.created ? '&from=' + encodeURIComponent(urlFor({ asp: wiz.created.apId, tc: wiz.created.tcId })) : '') + '#recordingSection" target="_blank" rel="noopener" title="Watch the recording of this run (opens the report at the video)">Replay</a>' : ''
    var foot = done ? '<div class="mw-rfoot">' + editBtn + resumeBtn + actBtn + draftBtn + replayBtn + pdfBtn + '<button type="button" class="mw-saveclose" id="mwRunClose">Close</button></div>' : ''
    // Execution report / Execution results are shown on the test case detail page, not in this popup.
    return head + '<div class="mw-rbody">' + bar + '<h4>Execution log</h4>' + rows + msg + '</div>' + foot
  }
  // The New AutoSim dialog (dashboard.html) shows its live run in this same view. `s` is the
  // /api/trails/author/:id session; ctx = { name, url, objective, stall, onCancel, onResume, onDraft, onActivate, onClose }.
  window.klavRunPane = function (box, s, ctx) {
    var keep = wiz
    try {
      var sid = s.sessionId || s.id   // KD-3099: the API returns `id`; without it the header's Pause and Cancel never showed in this dialog
      var st = box._rp && box._rp.sid === sid ? box._rp.state : null
      if (!st) {
        st = { step: 4, tc: { name: '', url: '', steps: '' }, run: { sid: sid, steps: [], open: {}, startedAt: s.createdAt || Date.now() } }
        box._rp = { sid: sid, state: st }
      }
      st.tc.name = ctx.name || ''; st.tc.url = ctx.url || ''; st.tc.steps = ctx.objective || ''
      var r = st.run
      r.status = s.status || 'running'; r.steps = s.steps || []; r.limitMs = s.limitMs; runApplyPause(r, s); r.stall = ctx.stall || s.stallReason || ''
      r.verdict = s.verificationVerdict; r.redCause = s.redCause || null; r.vRunId = s.verificationRunId || ''; r.canResume = !!s.checkpoint; r.trailId = s.trailId || ''
      r.error = s.error || ''; if (r.status !== 'running' && r.status !== 'starting' && !r.endedAt) r.endedAt = runNow(r)
      // KD-3209: Minimize / Maximize here too. The dialog's backdrop carries the state (mw-min), so a resumed run
      // (a new session) keeps it; the dialog clears it when it closes or opens again.
      var bg = box.closest('.modal-bg'), modal = box.closest('.modal')
      st.view = bg && bg.classList.contains('mw-min') ? 'min' : null
      wiz = st
      box.classList.add('mw-runpane')
      setRunHtml(box, wizRunHtml())
      box.querySelectorAll('[data-mwwin]').forEach(function (b) {
        b.onclick = function () {
          var min = b.dataset.mwwin === 'min'
          if (bg) bg.classList.toggle('mw-min', min)
          if (modal) modal.setAttribute('aria-modal', min ? 'false' : 'true')   // minimized it no longer blocks the page
          window.klavRunPane(box, s, ctx)
          var again = box.querySelector('.mw-winbtn'); if (again) again.focus()   // keep keyboard focus in the controls
        }
      })
      clearInterval(st.tick); st.tick = null   // wizRunHtml arms a global tick for the wizard; this dialog runs its own below
      var tickNt = function () {
        var el = box.querySelector('#mwElapsed'); if (el) el.textContent = fmtClock((r.endedAt || runNow(r)) - r.startedAt)
        box.querySelectorAll('[data-mws]').forEach(function (e) { var t = (r.stepT || {})[e.getAttribute('data-mws')]; if (t && t.s != null && t.e == null) e.textContent = fmtClock(runNow(r) - t.s) })
      }
      tickNt(); clearInterval(box._rpTick)
      if (r.status === 'running' || r.status === 'starting') box._rpTick = setInterval(tickNt, 1000)
      box.querySelectorAll('[data-mwstep]').forEach(function (b) { b.onclick = function () { var k = b.dataset.mwstep; r.open[k] = b.getAttribute('aria-expanded') !== 'true'; window.klavRunPane(box, s, ctx) } })
      var hook = function (id, fn) { var el = box.querySelector('#' + id); if (el && fn) el.onclick = function () { fn(el) } }
      hook('mwRunPause', function () { runTogglePause(r, s, sid, function () { if (!box.querySelector('#mwRunPause') || !box._rp || box._rp.sid !== sid) return false; window.klavRunPane(box, s, ctx) }) })
      hook('mwRunCancel', ctx.onCancel); hook('mwRunResume', ctx.onResume); hook('mwRunDraft', ctx.onDraft); hook('mwRunActivate', ctx.onActivate); hook('mwRunClose', ctx.onClose)
    } finally { wiz = keep }
  }
  function wizStep4() {
    var tc = wiz.tc
    var ro = function (label, val, tall) { return '<div class="mw-f"><label>' + label + '</label><div class="mw-ro' + (tall ? ' tall' : '') + '">' + esc(val) + '</div></div>' }
    var opt = function (t, hint, sel) { return '<label class="mw-opt dis' + (sel ? ' sel' : '') + '"><span class="mw-dot"></span><span><b>' + t + '</b><span class="mw-steps2">' + hint + '</span></span></label>' }
    return '<div class="mw-split"><div class="mw-left"><h2 id="aspModWizTitle" class="mw-h3">' + (wiz.autosim ? 'New AutoSim' : 'New test case') + '</h2>' +
      '<div class="mw-lock"><span class="mw-lockic">' + WIZ_LOCK + '</span><span><b>Running in progress</b><span>Test case details are locked and cannot be edited.</span></span></div>' +
      ro('Test case name', tc.name) + ro('Start URL', tc.url) + '<div class="mw-hint" style="margin-top:-8px">Where the AutoSim opens the browser.</div>' + ro('Execution steps', tc.steps, true) +
      '<div class="mw-hint" style="margin-top:-8px">What the AutoSim should do and check, in plain words. Used as the AutoSim objective.</div>' +
      '<div class="mw-f"><label>How should this test case run?</label><div class="mw-opts">' + opt('Execute without credentials', 'Public pages only. No login step.', tc.exec !== 'creds') + opt('Execute with credentials', wiz.standalone ? (((wizAccs().find(function (a) { return a.id === tc.cred }) || {}).displayName || '') || tc._credLabel || '') : ((tc.newCred || {}).name || ''), tc.exec === 'creds') + '</div></div>' +
      ro('Group', (wiz.standalone ? groupName(tc.group) || tc._groupLabel : tc.group) || 'No group') + ro('Status', tc.status === 'draft' ? 'Draft' : 'Active') +
      (wiz.standalone && !wiz.autosim ? ro('Category', categoryLabel(tc.category)) : '') +
      '<div class="mw-lfoot"><button type="button" class="mw-saveclose" id="mwCancel" disabled>Cancel</button><button type="button" class="btn btn-indigo" disabled>&#9655; ' + (wiz.autosim ? 'Create AutoSim' : 'Run test case') + '</button></div></div>' +
      '<div class="mw-right"><div class="mw-runpane" id="mwRunPane"></div></div></div>'
  }
  var WIZ_NEW_GROUP = '__new_group__'
  // Group options: the module's groups (or the wizard's presets), "No group", and "+ Add group" last.
  function wizGroupOptions(tc) {
    var base = wiz.standalone
      ? [['', 'No group']].concat(cur.groups.map(function (g) { return [g.id, g.name] }))
      : [['Regression', 'Regression'], ['Smoke', 'Smoke'], ['Sanity', 'Sanity'], ['', 'No group']]
    // The wizard keeps a group typed earlier as a plain name; keep it selectable after the form is redrawn.
    if (!wiz.standalone && tc.group && tc.group !== WIZ_NEW_GROUP && !base.some(function (o) { return o[0] === tc.group })) base.splice(base.length - 1, 0, [tc.group, tc.group])
    return base.concat([[WIZ_NEW_GROUP, '+ Add group']])
  }
  // Turns "+ Add group" + the typed name into a real group choice. Module already open: create the group now and select it.
  // New module wizard: the group is created together with the module, so the typed name becomes the choice.
  async function wizResolveGroup() {
    var tc = wiz.tc
    if (tc.group !== WIZ_NEW_GROUP) return
    var name = (tc.newGroup || '').trim()
    if (!wiz.standalone) { tc.group = name; tc.newGroup = ''; return }
    tc.group = await groupIdByName(name); tc.newGroup = ''
  }
  // The open module's group with this name (any letter case), created now if there is none. Returns its id.
  async function groupIdByName(name) {
    var same = cur.groups.find(function (g) { return g.name.toLowerCase() === name.toLowerCase() })
    if (!same) {
      var made = await api('POST', '/api/autosim-projects/' + encodeURIComponent(cur.project.id) + '/groups', { name: name })
      same = made.group; cur.groups.push(same)
    }
    return same.id
  }
  function wizStep3() {
    var tc = wiz.tc = wiz.tc || { name: '', url: '', steps: '', exec: 'none', group: 'Regression', status: 'active', category: 'functional' }
    var opt = function (v, t, hint, dis) {
      return '<label class="mw-opt' + (tc.exec === v ? ' sel' : '') + (dis ? ' dis' : '') + '"><input type="radio" name="mwExec" value="' + v + '"' + (tc.exec === v ? ' checked' : '') + (dis ? ' disabled' : '') + '><span class="mw-dot"></span><span><b>' + t + '</b><span class="mw-steps2">' + hint + '</span></span></label>'
    }
    var sel = function (id, label, opts, cur) {
      return '<div class="mw-f"><label for="' + id + '">' + label + '</label><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>' }).join('') + '</select></div>'
    }
    return '<form id="mwForm" novalidate class="mw-split"><div class="mw-left"><div><div class="mw-eyebrow">' + (wiz.autosim ? esc(cur.project.name) + ' &middot; AutoSim' : wiz.standalone ? esc(cur.project.name) + ' &middot; Test cases' : 'Create a module &middot; Step 3 of 3') + '</div><h2 id="aspModWizTitle" class="mw-h3" style="margin-top:6px">' + (wiz.autosim ? 'New AutoSim' : 'New test case') + '</h2></div>' +
      '<div class="mw-f"><label for="mwTcName">Test case name *</label><input id="mwTcName" maxlength="120" value="' + esc(tc.name) + '" autocomplete="off"></div>' +
      '<div class="mw-f"><label for="mwTcUrl">Start URL *</label><input id="mwTcUrl" type="url" maxlength="500" placeholder="https://app.example.com/login" value="' + esc(tc.url) + '"><div class="mw-hint">Where the AutoSim opens the browser.</div></div>' +
      '<div class="mw-f"><label for="mwTcSteps">Execution steps</label><textarea id="mwTcSteps" maxlength="4000" placeholder="1. Log in\n2. Choose the &quot;PX4 Softwares&quot; company\n3. Open Reports and check the totals load">' + esc(tc.steps) + '</textarea><div class="mw-hint">What the AutoSim should do and check, in plain words. Used as the AutoSim objective. Use {{name}} to insert a parameter.</div></div>' +
      '<div class="mw-f"><label>Parameters</label>' + paramsEditorHtml('mwTcParams', tc.params) + '<div class="mw-hint">Values the steps use as {{name}}. A constant, or generated fresh on every run from a description (e.g. random email id, random 10 digit phone number, random 5 digit number) so each run creates a unique record.</div></div>' +
      '<div class="mw-f"><label>How should this test case run?</label><div class="mw-opts">' +
      opt('none', 'Execute without credentials', 'Public pages only. No login step.') +
      // KD-3155: always selectable. After "Edit execution steps" on a module created without a login, the login form is
      // shown again and saved to that module (wizSaveNewCred) - this used to stay disabled, a dead end.
      opt('creds', 'Execute with credentials', 'For flows with a login form: the AutoSim types this email/username and password.') + '</div></div>' +
      (wizNeedsNewCred() ? wizNewCredHtml(tc) : '') +
      (wiz.standalone && wizAccs().length ? '<div class="mw-f" id="mwCredWrap"' + (tc.exec === 'creds' ? '' : ' style="display:none"') + '><label for="mwTcCred">Credentials (reference name)</label><select id="mwTcCred">' + wizAccs().map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === (tc.cred || wizAccs()[0].id) ? ' selected' : '') + '>' + esc(credLabel(a)) + '</option>' }).join('') + '</select></div>' : '') +
      (wiz.autosim ? '' : sel('mwTcGroup', 'Group', wizGroupOptions(tc), tc.group) +
        // KD-3212: "+ Add group" in the dropdown reveals this input; the group is created when the test case is saved.
        '<div class="mw-f" id="mwNewGroupWrap"' + (tc.group === WIZ_NEW_GROUP ? '' : ' style="display:none"') + '><label for="mwTcNewGroup">New group name *</label><input id="mwTcNewGroup" maxlength="80" autocomplete="off" placeholder="e.g. Checkout" value="' + esc(tc.newGroup || '') + '"></div>' +
        sel('mwTcStatus', 'Status', [['active', 'Active'], ['draft', 'Draft']], tc.status)) +
      // Categorization (Functional/Smoke/Regression/API Testing): only in the standalone Test Cases
      // wizard, which is what KD's "no categorization" report was about — the New-module wizard already
      // has its own ad hoc Group presets (Regression/Smoke/Sanity) and isn't touched here.
      (wiz.standalone && !wiz.autosim ? sel('mwTcCategory', 'Category', Object.keys(CATEGORY).map(function (k) { return [k, CATEGORY[k]] }), tc.category || 'functional') : '') +
      '<div class="mw-err" id="mwErr" role="alert"></div>' +
      '<div class="mw-lfoot' + (wizCanGoBack() ? ' mw-lfoot-back' : '') + '">' + (wizCanGoBack() ? '<span class="mw-fr"><button type="button" class="btn btn-ghost" id="mwBack">' + WIZ_BACK + 'Back</button>' : '') + '<button type="button" class="' + (wizCanGoBack() ? 'btn btn-ghost' : 'mw-saveclose') + '" id="mwCancel">Cancel</button>' + (wizCanGoBack() ? '</span><span class="mw-fr">' : '') + '<button type="submit" class="mw-saveclose" id="mwNext"' + (wiz.autosim ? ' style="display:none"' : '') + '>Save &amp; Close</button><button type="button" class="btn btn-indigo" id="mwRun"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:6px"><path d="M7 4v16l13-8z"/></svg>' + (wiz.autosim ? 'Create AutoSim' : 'Run test case') + '</button>' + (wizCanGoBack() ? '</span>' : '') + '</div></div>' +
      '<div class="mw-right"><div class="mw-runpane mw-prevpane"><div class="mw-rhead"><div class="mw-rtitle"><h3>' + (wiz.autosim ? 'New AutoSim' : 'New test case') + '</h3><div>Not run yet</div></div>' + wizWinBtns() + '</div>' +
      '<div class="mw-prev"><svg width="150" height="110" viewBox="0 0 150 110" fill="none" aria-hidden="true"><rect x="18" y="14" width="114" height="78" rx="10" fill="var(--ink-2)" stroke="var(--indigo)" stroke-width="2"/><path d="M18 34h114" stroke="var(--indigo)" stroke-width="2"/><circle cx="29" cy="24" r="2.5" fill="var(--indigo)"/><circle cx="38" cy="24" r="2.5" fill="var(--indigo)"/><rect x="28" y="44" width="46" height="36" rx="4" fill="rgba(99,102,241,.18)"/><path d="M45 54v16l13-8z" fill="var(--indigo)"/><path d="M84 48h38M84 58h38M84 68h24" stroke="var(--indigo)" stroke-width="3" stroke-linecap="round" opacity=".5"/></svg>' +
      '<h3>Run test case to see preview here</h3><p>The execution log, step-by-step progress, and results will appear here once you run the test case.</p><div class="mw-hintpill">&#9655; Click &ldquo;Run test case&rdquo; to start</div></div></div></div></form>'
  }
  function ensureWiz() {
    var bg = $('aspModWiz')
    if (!bg) {
      bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'aspModWiz'
      bg.innerHTML = '<div class="modal mw" id="aspModWizBox" role="dialog" aria-modal="true" aria-labelledby="aspModWizTitle"></div>'
      document.body.appendChild(bg)
      // KD-3155: no close on a backdrop click (it lost the wizard's input or hid a running test case) - only the close button / Close / Esc.
      // KD-3209: minimized, Esc belongs to the page the user went back to: it must not close the run.
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !bg.classList.contains('show') || wiz.view === 'min') return
        wizClose()
      })
    }
    return bg
  }
  // "Create test case" inside a module: the same split-view dialog as step 3 of New module (form left, run preview right).
  function openTestCaseWizard() {
    var bg = ensureWiz()
    wiz = { step: 3, standalone: true, tc: { name: '', url: '', steps: '', exec: 'none', group: (tcState.group !== 'all' && tcState.group !== 'none' ? tcState.group : ''), status: 'active', category: 'functional' } }
    wizRender(); bg.classList.add('show'); $('mwTcName').focus()
  }
  // "Create AutoSim" on a test case: the same split-view dialog, prefilled from that test case, headed "New AutoSim".
  // Runs against the existing test case (nothing new is created); preconditions / expected result ride along as extra objective text.
  function openAutosimWizard(tc, fullObjective) {
    var bg = ensureWiz(), base = String(tc.description || '').trim(), full = String(fullObjective || '')
    wiz = {
      step: 3, standalone: true, autosim: true, created: { apId: cur.project.id, tcId: tc.id }, origParams: tc.params || [],
      extra: base && full.indexOf(base) === 0 ? full.slice(base.length).trim() : '',
      tc: { name: tc.name || '', url: tc.startUrl || '', steps: base, params: tc.params || [], exec: tc.testAccountId ? 'creds' : 'none', cred: tc.testAccountId || '', group: tc.groupId || '', status: tc.status || 'active' }
    }
    wizRender(); bg.classList.add('show')
  }
  function openModuleWizard() {
    var bg = ensureWiz()
    wiz = { step: 1, name: '', description: '', mode: 'existing', pathId: 'checkout' }
    wizRender(); bg.classList.add('show'); $('mwName').focus()
    wizLoadProjects()   // KD-3201: prefetch step 2's data while the user fills in step 1
  }
  function editProject(p) {
    openForm({
      title: p ? 'Edit module' : 'New module', okLabel: p ? 'Save' : 'Create module',
      fields: [
        { key: 'name', label: 'Module name', required: true, max: 80, value: p && p.name, placeholder: 'e.g. Website Automation' },
        { key: 'description', label: 'Description', type: 'textarea', max: 2000, value: p && p.description },
        // Setup steps are not asked here: the project may not be a PX4 app. Upload & Extract asks
        // "PX4 or other application" at the Start URL step and adds the PX4 steps only for PX4.
      ],
      submit: async function (v) {
        if (p) { await api('PATCH', '/api/autosim-projects/' + encodeURIComponent(p.id), v); toast('Module updated'); sync() }
        else {
          var d = await api('POST', '/api/autosim-projects', v)
          toast('Module created'); go({ asp: d.project.id })
        }
      },
    })
  }
  function deleteProject(p, stay) {
    confirmDanger('Delete "' + p.name + '"?',
      'Its ' + plural(p.groupCount, 'group') + ' and ' + plural(p.testCaseCount, 'test case') + ' will be deleted. Its ' + plural(p.trailCount, 'AutoSim') + ' and credentials are kept and become unassigned. This cannot be undone.',
      'Delete module',
      async function () { await api('DELETE', '/api/autosim-projects/' + encodeURIComponent(p.id)); toast('Module deleted'); if (stay) sync(); else go({ asp: 'list' }) })
  }

  // ── Project detail ────────────────────────────────────────────────────────────
  async function loadProject(apId) {
    var d = await api('GET', '/api/autosim-projects/' + encodeURIComponent(apId))
    role = d.role
    var accs = []
    try { accs = (await api('GET', '/api/projects/' + encodeURIComponent(d.projectId) + '/test-accounts')).accounts || [] } catch (e) { }
    d.accounts = accs.filter(function (a) { return !a.autosimProjectId || a.autosimProjectId === apId })
    // Requirements documents whose scenarios aren't all test cases yet show up under the Drafts tab.
    try { d.reqDocs = (await api('GET', '/api/autosim-projects/' + encodeURIComponent(apId) + '/requirement-docs')).docs || [] } catch (e) { d.reqDocs = [] }
    cur = d
    return d
  }
  // A document is a resumable draft while it still has extracted test cases nobody has added yet.
  function draftDocs() { return (cur.reqDocs || []).filter(function (d) { return d.scenarioCount > 0 && d.testCaseCount < d.scenarioCount }) }
  function groupName(gid) { var g = ((cur && cur.groups) || []).find(function (x) { return x.id === gid }); return g ? g.name : '' }

  async function renderProject(apId, tab) {
    await loadProject(apId)
    var p = cur.project
    crumbs([], { to: { asp: 'list' }, label: 'Back to Modules' })   // the back link already says where this goes; the trail repeated it
    var nDrafts = draftDocs().length
    // Counts ride on the tab itself, so the shape of the module is readable without opening each one.
    var TABS = [['overview', 'Overview', null, IC.grid], ['credentials', 'Credentials', cur.accounts.length, IC.key],
      [WORK_TAB, 'Groups & Test cases', p.groupCount + p.testCaseCount, IC.folder],
      // Renamed on request (again). What it lists is unchanged: uploaded documents part-way
      // through becoming test cases, each resumable.
      ['drafts', 'Drafted Test Cases', nDrafts || null, IC.history]]
    tab = normTab(tab)   // ?asp_tab=groups | test-cases | requirements all open the merged tab
    if (!TABS.some(function (t) { return t[0] === tab })) tab = 'overview'
    var code = modCode(p)
    $('aspMain').innerHTML =
      '<div class="head md-head"><div><h1>' + esc(p.name) + (code ? '<span class="md-code">#' + esc(code) + '</span>' : '') + '</h1>' +
      (p.description ? '<p class="lead" title="' + esc(p.description) + '">' + esc(p.description) + '</p>' : '') + '</div>' +
      '<div class="actions" id="aspHeadActs">' + headActsHtml(tab) + '</div></div>' +
      '<div class="asp-tabs md-tabs" role="tablist">' + TABS.map(function (t) {
        return '<button class="asp-tab md-tab" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' +
          mbSvg(t[3], 15) + esc(t[1]) + (t[2] ? '<span class="md-tab-n">' + esc(t[2]) + '</span>' : '') + '</button>'
      }).join('') + '</div>' +
      '<section id="aspTab"></section>'
    bindHeadActs()
    $('aspMain').querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { switchTab(b.dataset.tab) } })
    drawTab(tab)
  }
  // The header's action belongs to the tab you are on: the design puts "+ Add credential" where
  // Edit / Delete Module sit everywhere else.
  function headActsHtml(tab) {
    if (normTab(tab) === 'credentials') {
      return role === 'admin'
        ? '<button class="btn asp-cta" id="aspCredAdd">' + mbSvg('<path d="M12 5v14M5 12h14"/>', 15) + 'Add credential</button>'
        : ''
    }
    if (normTab(tab) === WORK_TAB) {
      return '<button class="btn md-btn" id="aspGAdd">' + mbSvg('<path d="M12 5v14M5 12h14"/>', 15) + 'New group</button>' +
        // Two ways to make test cases, so the button that makes them offers both. Upload &
        // Extract used to hide in the filter menu, which is for filters.
        '<div class="tc-menu md-newtc" data-tc-menu>' +
        '<button class="btn asp-cta tc-menu-btn" id="aspTcAddHead" aria-haspopup="menu" aria-expanded="false">' +
        mbSvg('<path d="M12 5v14M5 12h14"/>', 15) + 'New Test case' + mbSvg(IC.chev, 15) + '</button>' +
        '<div class="tc-menu-pop" role="menu" hidden>' +
        '<button type="button" role="menuitem" id="aspTcAddOne" title="Fill in one test case: name, start URL and its steps">' + mbSvg(IC.pencil, 15) + 'Create manually</button>' +
        '<button type="button" role="menuitem" id="aspTcExtract" title="Create test cases from a requirements document (PDF, DOCX, TXT)">' + ui('upload', 15) + 'Upload &amp; Extract</button>' +
        '</div></div>'
    }
    return '<button class="btn md-btn" id="aspPEdit">' + mbSvg(IC.pencil, 15) + 'Edit Module</button>' +
      '<button class="btn md-btn md-btn-danger" id="aspPDel">' + mbSvg(IC.trash, 15) + 'Delete Module</button>'
  }
  function bindHeadActs() {
    var p = cur.project
    if ($('aspPEdit')) $('aspPEdit').onclick = function () { editProject(p) }
    if ($('aspPDel')) $('aspPDel').onclick = function () { deleteProject(p, false) }
    if ($('aspGAdd')) $('aspGAdd').onclick = function () { groupForm(null) }
    if ($('aspTcAddOne')) $('aspTcAddOne').onclick = function () { openTestCaseWizard() }
    if ($('aspTcExtract')) $('aspTcExtract').onclick = function () { uxOpen() }
    // The header is re-rendered on every tab switch, so its menu is bound here, not once.
    bindTcMenus()
  }
  function switchTab(tab) {
    tab = normTab(tab)
    history.replaceState(null, '', urlFor({ asp: cur.project.id, tab: tab }))
    $('aspMain').querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === tab)) })
    if ($('aspHeadActs')) { $('aspHeadActs').innerHTML = headActsHtml(tab); bindHeadActs() }
    drawTab(tab)
  }
  async function refreshTab(tab) { await loadProject(cur.project.id); drawTab(tab) }
  // The design shows one "Groups & Test Cases" tab. Both bodies still render themselves, each into
  // its own half, so every action inside them keeps working and their URLs keep resolving.
  var WORK_TAB = 'work'
  function normTab(tab) {
    return (tab === 'groups' || tab === 'test-cases' || tab === 'requirements') ? WORK_TAB : tab
  }
  function drawWork() { drawTestCases('aspTab') }
  function drawTab(tab) {
    tab = normTab(tab)
    if (tab === 'credentials') return drawCreds()
    if (tab === WORK_TAB) return drawWork()
    if (tab === 'drafts') return drawDrafts()
    return drawOverview()
  }

  // ── Module overview ───────────────────────────────────────────────────────────
  // Four measures across the top, then the module's own details beside a chart of where its test
  // cases actually sit. Every figure is read off the loaded module; none is a placeholder.
  function mdNames(list, key) {
    var names = list.map(function (x) { return x[key] }).filter(Boolean)
    if (!names.length) return ''
    return names.length <= 3 ? names.join(', ') : names.slice(0, 2).join(', ') + ' +' + (names.length - 2) + ' more'
  }
  /** The TEST CASES caption: every bucket named, including the ones that have never run. */
  function mdCaseBreakdown(p) {
    var bits = []
    if (p.testCasesPassing) bits.push({ t: p.testCasesPassing + ' passing', tone: 'ok' })
    if (p.testCasesFlaky) bits.push({ t: p.testCasesFlaky + ' flaky', tone: 'warn' })
    if (p.testCasesFailing) bits.push({ t: p.testCasesFailing + ' failing', tone: 'bad' })
    var notRun = Math.max(0, p.testCaseCount - p.testCasesPassing - p.testCasesFlaky - p.testCasesFailing)
    if (notRun) bits.push({ t: notRun + ' not run', tone: 'idle' })
    return bits.length ? bits : [{ t: 'No test cases yet', tone: 'idle' }]
  }
  /** The AUTOSIMS caption. The design shows "last run / average duration"; neither is loaded here,
   *  so this reports what is: the pass rate over finished Walks and how many ran in the last day. */
  function mdRunCaption(p) {
    if (!p.trailCount) return [{ t: 'None yet', tone: 'idle' }]
    var bits = []
    if (p.runsFinished) bits.push({ t: pct(p.runsPassed, p.runsFinished) + '% pass', tone: pct(p.runsPassed, p.runsFinished) >= 95 ? 'ok' : 'warn' })
    if (p.runsActive) bits.push({ t: p.runsActive + ' in flight', tone: 'warn' })
    bits.push({ t: p.runsToday + ' in last 24 hrs', tone: 'idle' })
    return bits
  }
  function mdKpis(c) {
    var p = c.project
    return [
      { k: 'Test case groups', v: p.groupCount, unit: p.groupCount === 1 ? 'Group' : 'Groups', ic: IC.folder, tone: 'ind',
        sub: [{ t: mdNames(c.groups, 'name') || 'No groups yet', tone: 'idle' }] },
      { k: 'Test cases', v: p.testCaseCount, unit: p.testCaseCount === 1 ? 'Spec' : 'Specs', ic: IC.specs, tone: 'ind',
        sub: mdCaseBreakdown(p) },
      { k: 'AutoSims', v: p.trailCount, unit: p.trailCount === 1 ? 'AutoSim' : 'AutoSims', ic: IC.sims, tone: 'amb',
        sub: mdRunCaption(p) },
      { k: 'Credentials', v: c.accounts.length, unit: c.accounts.length === 1 ? 'Vaulted' : 'Vaulted', ic: IC.lock, tone: 'grn',
        sub: [{ t: mdNames(c.accounts, 'displayName') || 'No credentials yet', tone: 'idle' }] },
    ]
  }
  function mdKpisHtml(c) {
    return '<div class="md-kpis">' + mdKpis(c).map(function (s) {
      return '<div class="md-kpi"><div class="md-kpi-head"><span class="md-kpi-k">' + esc(s.k) + '</span>' +
        '<span class="md-kpi-ic i-' + s.tone + '">' + mbSvg(s.ic, 16) + '</span></div>' +
        '<div class="md-kpi-v">' + esc(s.v) + '<span>' + esc(s.unit) + '</span></div>' +
        '<div class="md-kpi-s">' + s.sub.map(function (b) { return '<span class="tn-' + b.tone + '">' + esc(b.t) + '</span>' }).join('<i>\u00b7</i>') + '</div></div>'
    }).join('') + '</div>'
  }

  /** Test cases per group: one bar per group, plus the ungrouped ones gathered at the end.
   *  Counts come from the loaded module, so the chart follows the data with nothing hardcoded. */
  // ── Test Cases Pass Percentage: one bar per group, the pass rate across every run in it ─────
  /** Every real group, Ungrouped last, each carrying the pass rate across every run any of its
   *  test cases has finished — the same sum/sum arithmetic the module's own Total Health figure
   *  uses (moduleKpis), just scoped to one group. Sorted by test case count, most first; a group
   *  with none is still listed, at zero, so making a new group does not make it vanish here. */
  function mdPassRows(c) {
    var sum = function (own) {
      var finished = 0, passed = 0
      own.forEach(function (t) { finished += t.runsFinished || 0; passed += t.runsPassed || 0 })
      return { n: own.length, finished: finished, passed: passed }
    }
    var rows = c.groups.map(function (g) {
      var s = sum(c.testCases.filter(function (t) { return t.groupId === g.id }))
      return { id: g.id, label: g.name, n: s.n, finished: s.finished, passed: s.passed }
    })
    var loose = c.testCases.filter(function (t) { return !t.groupId })
    if (loose.length) {
      var s = sum(loose)
      rows.push({ id: null, label: 'Ungrouped', n: s.n, finished: s.finished, passed: s.passed })
    }
    // On a tie a real group sorts ahead of the ungrouped pile, same as the old chart did.
    rows.sort(function (a, b) { return b.n - a.n || (!!a.id === !!b.id ? a.label.localeCompare(b.label) : a.id ? -1 : 1) })
    return rows.map(function (r, i) {
      return { id: r.id, label: r.label, n: r.n, rate: r.finished ? Math.round((r.passed / r.finished) * 100) : null, c: 'p' + (i % 4) }
    })
  }
  function mdPassRowHtml(r) {
    var label = r.id
      ? '<button type="button" class="md-prow-l is-go" data-md-group="' + esc(r.id) + '">' + esc(r.label) + mbSvg(IC.arrow, 13) + '</button>'
      : '<span class="md-prow-l">' + esc(r.label) + '</span>'
    var pct = r.rate == null
      ? '<span class="md-prow-pct muted">Not run yet</span>'
      : '<span class="md-prow-pct"><b>' + r.rate + '%</b> passed</span>'
    return '<li class="md-prow"><div class="md-prow-top">' + label +
      '<span class="md-prow-meta"><span class="md-prow-n">' + esc(r.n) + '</span>' + pct + '</span></div>' +
      '<div class="md-prow-bar"><i class="' + r.c + '" style="width:' + (r.rate || 0) + '%"></i></div></li>'
  }
  function mdPassHtml(c) {
    var total = c.testCases.length
    if (!total) {
      return '<div class="md-panel"><h3>' + mbSvg(IC.chart, 16) + 'Test Cases Pass Percentage' +
        '<span class="md-tag">0 test cases</span></h3>' +
        '<div class="empty">No test cases yet. Add some to see their pass percentage by group.</div></div>'
    }
    return '<div class="md-panel"><h3>' + mbSvg(IC.chart, 16) + 'Test Cases Pass Percentage' +
      '<span class="md-tag">' + esc(total) + (total === 1 ? ' test case' : ' test cases') + '</span></h3>' +
      '<div class="md-prows-mid"><ul class="md-prows">' + mdPassRows(c).map(mdPassRowHtml).join('') + '</ul></div></div>'
  }
  /** The description as the author wrote it. A run of lines that start with -, *, • or a
   *  number becomes a real list; everything else stays a plain paragraph with its own line
   *  breaks kept — prose someone pasted in should not be forced into bullets it never had,
   *  and bullets someone did write should not be flattened into one run-on line. */
  function mdDescHtml(desc) {
    var raw = String(desc == null ? '' : desc)
    if (!raw.trim()) return '<span class="muted">None</span>'
    var blocks = [], cur = null
    raw.split(/\r?\n/).forEach(function (line) {
      var bullet = /^\s*(?:[-*\u2022]|\d+[.)])\s+(.*)$/.exec(line)
      if (bullet) {
        if (!cur || cur.type !== 'ul') { cur = { type: 'ul', items: [] }; blocks.push(cur) }
        cur.items.push(bullet[1])
      } else if (!line.trim()) {
        cur = null   // a blank line ends the block in progress; the next line starts a fresh one
      } else {
        if (!cur || cur.type !== 'p') { cur = { type: 'p', lines: [] }; blocks.push(cur) }
        cur.lines.push(line)
      }
    })
    return blocks.map(function (b) {
      return b.type === 'ul'
        ? '<ul class="md-desc-list">' + b.items.map(function (i) { return '<li>' + esc(i) + '</li>' }).join('') + '</ul>'
        : '<p class="md-desc-p">' + b.lines.map(esc).join('<br>') + '</p>'
    }).join('')
  }
  function mdDetailsHtml(p) {
    var row = function (ic, label, value) {
      return '<dt>' + mbSvg(ic, 14) + esc(label) + '</dt><dd>' + value + '</dd>'
    }
    return '<div class="md-panel"><h3>' + mbSvg(IC.info, 16) + 'Module Details</h3>' +
      '<dl class="kv md-kv">' +
      row(IC.tag, 'Name', esc(p.name)) +
      row(IC.doc, 'Description', mdDescHtml(p.description)) +
      row(IC.calendar, 'Created', esc(fmtDate(p.createdAt)) + (p.createdBy ? ' <span class="md-who">' + esc(p.createdBy) + '</span>' : '')) +
      row(IC.clock, 'Last Updated', esc(fmtDate(p.updatedAt))) +
      '</dl></div>'
  }
  function drawOverview() {
    $('aspTab').innerHTML = mdKpisHtml(cur) +
      '<div class="md-split">' + mdDetailsHtml(cur.project) + mdPassHtml(cur) + '</div>'
    // A bar opens the merged tab filtered to that group — the same jump its row in the group list makes.
    $('aspTab').querySelectorAll('[data-md-group]').forEach(function (b) {
      b.onclick = function () { tcState.group = b.dataset.mdGroup; tcState.page = 1; switchTab(WORK_TAB) }
    })
  }
  // ── Credentials (existing Test Accounts API; secrets are write-only) ─────────
  // ── Credentials: one panel of configured logins, filterable by scope ──
  var credState = { scope: 'all' }
  var CRED_TYPES = { password: 'Password', otp: 'One-time code', token: 'API token' }
  function credTypeLabel(shape) { return CRED_TYPES[shape] || shape }
  var CRED_SCOPES = [{ value: 'all', label: 'All' }, { value: 'mine', label: 'This Module' }, { value: 'shared', label: 'Shared' }]
  /** The rows the scope filter leaves visible. Scope is derived, not stored: a credential belongs
   *  to this module when it carries its id, and is shared otherwise. */
  function credVisible(rows, apId, st) {
    return rows.filter(function (a) {
      if (st.scope === 'mine') return a.autosimProjectId === apId
      if (st.scope === 'shared') return a.autosimProjectId !== apId
      return true
    })
  }
  function credRowHtml(a, apId, isAdmin) {
    var mine = a.autosimProjectId === apId, otp = a.authShape === 'otp'
    return '<tr><td><b>' + esc(a.displayName) + '</b></td>' +
      '<td class="cr-mono">' + esc(a.loginEmail) + '</td>' +
      '<td><div class="cr-type"><span class="cr-dot"></span>' + esc(credTypeLabel(a.authShape)) + '</div>' +
      (otp ? '<div class="cr-secret muted">n/a</div>' : '<div class="cr-secret" aria-label="hidden">\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022</div>') + '</td>' +
      '<td>' + (mine ? 'This Module' : 'Shared') + '</td>' +
      '<td class="cr-when">' + esc(fmtDate(a.updatedAt)) + '</td>' +
      '<td class="cr-acts">' + (isAdmin ? '<div class="actions">' +
        '<button class="btn btn-ghost btn-sm" data-cedit="' + esc(a.id) + '">Edit</button>' +
        (otp ? '' : '<button class="btn btn-ghost btn-sm" data-cpw="' + esc(a.id) + '">Update password</button>') +
        '<button class="btn btn-ghost btn-sm" data-cscope="' + esc(a.id) + '">' + (mine ? 'Make shared' : 'Use only here') + '</button>' +
        '<button class="btn btn-ghost btn-sm btn-danger" data-cdel="' + esc(a.id) + '">Delete</button></div>' : '') + '</td></tr>'
  }
  function drawCreds() {
    var isAdmin = role === 'admin', apId = cur.project.id, rows = cur.accounts
    var base = '/api/projects/' + encodeURIComponent(cur.projectId) + '/test-accounts'
    var shown = credVisible(rows, apId, credState)
    $('aspTab').innerHTML =
      // Three unrelated facts and a call to action used to run together in one wrapping
      // paragraph, which read as an accident. They are now three things of three kinds: a
      // titled count, one short line of policy, and the action as a button beside the filters.
      '<div class="md-panel cr-panel"><div class="cr-head"><div class="cr-head-l">' +
      '<h3>' + mbSvg(IC.key, 16) + 'Configured Keys &amp; Logins' +
      (rows.length ? '<span class="cr-n">' + rows.length + '</span>' : '') + '</h3>' +
      '<p class="cr-note">Encrypted on save, never shown again' +
      '<span class="cr-sep" aria-hidden="true"></span><b>Shared</b> credentials work in every module</p></div>' +
      '<div class="cr-filters">' +
      '<a class="cr-verify" href="/autosims/auth?project=' + esc(encodeURIComponent(cur.projectId)) + '">' +
      mbSvg(IC.check, 15) + 'Verify a login</a>' +
      mbDropdownHtml('crscope', 'Filter by scope', CRED_SCOPES, credState.scope, { prefix: 'Status: ', search: false }) +
      '</div></div>' +
      // A permission state is not part of the policy sentence; it gets its own strip.
      (isAdmin ? '' : '<div class="cr-locked">' + mbSvg(IC.lock, 14) + 'Only project admins can add or change credentials.</div>') +
      (!rows.length ? '<div class="empty">No credentials yet. Add the login an AutoSim should use for this module.</div>'
        : !shown.length ? '<div class="empty">No credentials match this filter.</div>'
          : '<div class="table-wrap cr-table"><table><thead><tr><th>Reference name</th><th>Email / username</th><th>Type</th><th>Scope</th><th>Updated</th><th></th></tr></thead><tbody>' +
            shown.map(function (a) { return credRowHtml(a, apId, isAdmin) }).join('') + '</tbody></table></div>') +
      '</div>'
    bindDropdown('crscope', function (v) { credState.scope = v; drawCreds() })
    var acc = function (id) { return rows.find(function (a) { return a.id === id }) }
    if ($('aspCredAdd')) $('aspCredAdd').onclick = function () {   // the button lives in the page header
      openForm({
        title: 'Add credentials', okLabel: 'Save credentials',
        fields: [
          { key: 'name', label: 'Reference name', required: true, max: 80, placeholder: 'e.g. admin', hint: 'Test cases pick credentials by this name.' },
          { key: 'login_email', label: 'Email ID / username', required: true, type: 'email', max: 200 },
          { key: 'auth_shape', label: 'Login type', type: 'select', value: 'password', options: [{ value: 'password', label: 'Email + password' }, { value: 'otp', label: 'Email + one-time code' }, { value: 'token', label: 'API token' }] },
          { key: 'password', label: 'Password / token', type: 'password', max: 2000, hint: 'Leave empty for one-time-code logins.' },
        ],
        submit: async function (v) {
          if (v.auth_shape !== 'otp' && !v.password) throw new Error('Password is required for this login type.')
          var body = { name: v.name, login_email: v.login_email, auth_shape: v.auth_shape, autosim_project_id: apId }
          if (v.auth_shape !== 'otp') body.password = v.password
          await api('POST', base, body); toast('Credentials saved'); refreshTab('credentials')
        },
      })
    }
    $('aspTab').querySelectorAll('[data-cedit]').forEach(function (b) {
      b.onclick = function () {
        var a = acc(b.dataset.cedit)
        openForm({ title: 'Edit "' + a.displayName + '"', fields: [{ key: 'login_email', label: 'Email ID / username', required: true, type: 'email', max: 200, value: a.loginEmail }],
          submit: async function (v) { await api('PATCH', base + '/' + encodeURIComponent(a.id), v); toast('Credentials updated'); refreshTab('credentials') } })
      }
    })
    $('aspTab').querySelectorAll('[data-cpw]').forEach(function (b) {
      b.onclick = function () {
        var a = acc(b.dataset.cpw)
        openForm({ title: 'Update password for "' + a.displayName + '"', okLabel: 'Update password', fields: [{ key: 'password', label: 'New password / token', type: 'password', required: true, max: 2000 }],
          submit: async function (v) { await api('PATCH', base + '/' + encodeURIComponent(a.id), { password: v.password }); toast('Password updated') } })
      }
    })
    $('aspTab').querySelectorAll('[data-cscope]').forEach(function (b) {
      b.onclick = async function () {
        var a = acc(b.dataset.cscope); b.disabled = true
        try { await api('PATCH', base + '/' + encodeURIComponent(a.id), { autosim_project_id: a.autosimProjectId === apId ? null : apId }); toast('Scope updated'); refreshTab('credentials') }
        catch (e) { toast(e.message, true); b.disabled = false }
      }
    })
    $('aspTab').querySelectorAll('[data-cdel]').forEach(function (b) {
      b.onclick = function () {
        var a = acc(b.dataset.cdel)
        confirmDanger('Delete "' + a.displayName + '"?', 'Test cases and AutoSims that log in with these credentials will stop working. Deletion is blocked while any of them still uses them.', 'Delete credentials',
          async function () { await api('DELETE', base + '/' + encodeURIComponent(a.id)); toast('Credentials deleted'); refreshTab('credentials') })
      }
    })
  }

  // ── Groups ────────────────────────────────────────────────────────────────────
  // ── Test case groups ──────────────────────────────────────────────────────────
  // The grid of group cards is gone: the grouped view already lists every group with its count.
  // What the cards owned lives on: creating a group is a header action, and editing or deleting
  // one is on that group's own section head.
  function groupCount(gid) { return cur.testCases.filter(function (t) { return t.groupId === gid }).length }
  function groupOf(id) { return cur.groups.find(function (g) { return g.id === id }) }
  function groupForm(g) {
    var apBase = '/api/autosim-projects/' + encodeURIComponent(cur.project.id)
    openForm({
      title: g ? 'Edit group' : 'New group', okLabel: g ? 'Save' : 'Create group',
      fields: [{ key: 'name', label: 'Group name', required: true, max: 80, value: g && g.name }, { key: 'description', label: 'Description', type: 'textarea', max: 2000, value: g && g.description }],
      submit: async function (v) {
        if (g) await api('PATCH', apBase + '/groups/' + encodeURIComponent(g.id), v); else await api('POST', apBase + '/groups', v)
        toast(g ? 'Group updated' : 'Group created'); refreshTab(WORK_TAB)
      }
    })
  }
  function groupDelete(g) {
    var apBase = '/api/autosim-projects/' + encodeURIComponent(cur.project.id)
    confirmDanger('Delete group "' + g.name + '"?', 'Its ' + plural(groupCount(g.id), 'test case') + ' will become ungrouped. No test cases or AutoSims are deleted.', 'Delete group',
      async function () { await api('DELETE', apBase + '/groups/' + encodeURIComponent(g.id)); toast('Group deleted'); refreshTab(WORK_TAB) })
  }

  // ── Test cases ────────────────────────────────────────────────────────────────
  function credLabel(a) { return a.displayName + ' (' + a.loginEmail + ')' + (a.autosimProjectId ? '' : ' · shared') }
  function credOf(tc) { return tc && tc.testAccountId ? cur.accounts.find(function (a) { return a.id === tc.testAccountId }) || null : null }
  function testCaseForm(tc) {
    var apBase = '/api/autosim-projects/' + encodeURIComponent(cur.project.id)
    var accs = cur.accounts, curCred = credOf(tc)
    openForm({
      title: tc ? 'Edit test case' : 'New test case', okLabel: tc ? 'Save' : 'Create test case', busyLabel: tc ? 'Saving…' : 'Creating test case…',
      fields: [
        { key: 'name', label: 'Test case name', required: true, max: 120, value: tc && tc.name, placeholder: 'e.g. Valid login' },
        {
          key: 'start_url', label: 'Start URL', required: true, type: 'url', max: 500, value: tc && tc.startUrl, placeholder: 'https://app.example.com/login',
          pattern: /^https?:\/\/\S+$/, patternMsg: 'Start URL must start with http:// or https://', hint: 'Where the AutoSim opens the browser.'
        },
        {
          key: 'description', label: 'Execution steps', type: 'textarea', max: 4000, value: tc && tc.description,
          placeholder: '1. Log in\n2. Choose the "PX4 Softwares" company\n3. Open Reports and check the totals load',
          hint: 'What the AutoSim should do and check, in plain words. Used as the AutoSim objective. Use {{name}} to insert a parameter.'
        },
        {
          key: 'params', label: 'Parameters', type: 'params', value: tc && tc.params,
          hint: 'Values the steps use as {{name}}. A constant, or generated fresh on every run from a description (e.g. random email id, random 10 digit phone number, random 5 digit number) so each run creates a unique record.'
        },
        {
          key: 'preconditions', label: 'Preconditions', type: 'textarea', max: 1000, value: tc && tc.preconditions,
          placeholder: 'e.g. The user account exists and has at least one project', hint: 'State that must hold before the steps run (optional).'
        },
        {
          key: 'expected_result', label: 'Expected result', type: 'textarea', max: 1000, value: tc && tc.expectedResult,
          placeholder: 'e.g. The dashboard opens and shows "Welcome back"', hint: 'What must be true at the end for this test case to pass. Runs are validated against it.'
        },
        {
          key: 'exec', label: 'How should this test case run?', type: 'radio', value: curCred ? 'creds' : 'none', options: [
            { value: 'none', label: 'Execute without credentials', hint: 'Public pages only. No login step.' },
            {
              value: 'creds', label: 'Execute with credentials', disabled: !accs.length,
              hint: accs.length ? 'For flows with a login form: the AutoSim types this email/username and password.' : 'Add credentials in the Credentials tab first.'
            },
          ]
        },
        {
          key: 'test_account_id', label: 'Credentials (reference name)', type: 'select', showIf: { key: 'exec', value: 'creds' },
          value: curCred ? curCred.id : (accs[0] && accs[0].id), options: accs.map(function (a) { return { value: a.id, label: credLabel(a) } })
        },
        { key: 'group_id', label: 'Group', type: 'select', value: tc ? (tc.groupId || '') : (tcState.group !== 'all' && tcState.group !== 'none' ? tcState.group : ''), options: [{ value: '', label: 'No group' }].concat(cur.groups.map(function (g) { return { value: g.id, label: g.name } }), [{ value: WIZ_NEW_GROUP, label: '+ Add group' }]) },
        { key: 'new_group', label: 'New group name', required: true, max: 80, placeholder: 'e.g. Checkout', showIf: { key: 'group_id', value: WIZ_NEW_GROUP } },
        { key: 'category', label: 'Category', type: 'select', value: tc ? (tc.category || 'functional') : 'functional', options: Object.keys(CATEGORY).map(function (k) { return { value: k, label: CATEGORY[k] } }) },
        { key: 'status', label: 'Status', type: 'select', value: tc ? tc.status : 'active', options: [{ value: 'active', label: 'Active' }, { value: 'draft', label: 'Draft' }, { value: 'archived', label: 'Archived' }] },
      ],
      submit: async function (v) {
        v.group_id = v.group_id === WIZ_NEW_GROUP ? await groupIdByName(v.new_group) : v.group_id || null
        delete v.new_group
        v.test_account_id = v.exec === 'creds' ? v.test_account_id : null
        delete v.exec
        if (tc) await api('PATCH', apBase + '/test-cases/' + encodeURIComponent(tc.id), v); else await api('POST', apBase + '/test-cases', v)
        await sync()   // keep the spinner until the list shows the new/updated test case
        toast(tc ? 'Test case updated' : 'Test case created')
      }
    })
  }
  function deleteTestCaseConfirm(tc, after) {
    confirmDanger('Delete test case "' + tc.name + '"?', 'Its ' + plural(tc.trailCount, 'AutoSim') + ' stay in this module, unassigned to a test case. No AutoSims are deleted.', 'Delete test case',
      async function () { await api('DELETE', '/api/autosim-projects/' + encodeURIComponent(cur.project.id) + '/test-cases/' + encodeURIComponent(tc.id)); toast('Test case deleted'); after() })
  }
  async function moveTestCase(tc, groupId) {
    await api('PATCH', '/api/autosim-projects/' + encodeURIComponent(cur.project.id) + '/test-cases/' + encodeURIComponent(tc.id), { group_id: groupId || null })
    toast(groupId ? 'Moved to ' + groupName(groupId) : 'Moved to Ungrouped')
  }

  // ── Drafts ────────────────────────────────────────────────────────────────────
  // A document uploaded via "Upload & Extract" saves its requirements + scenarios the moment extraction
  // finishes — closing the wizard before all of them become test cases never actually loses that work.
  // This tab lists every such document and lets the user jump back in exactly where they left off.
  function drawDrafts() {
    var drafts = draftDocs()
    $('aspTab').innerHTML = drafts.length
      ? '<p class="note">Documents you uploaded and extracted, not yet fully turned into test cases. Nothing here is lost — pick any of them up right where you left off.</p>' +
      '<div class="asp-drafts">' + drafts.map(function (d) {
        var pending = d.scenarioCount - d.testCaseCount
        return '<div class="asp-draft"><div class="asp-draft-info"><div class="asp-draft-name">' + esc(d.title || d.filename) + '</div>' +
          '<div class="asp-draft-sub"><span class="asp-pill draft">Draft</span> ' + d.testCaseCount + ' of ' + d.scenarioCount + ' test case' + (d.scenarioCount === 1 ? '' : 's') + ' added · ' + pending + ' left to add</div></div>' +
          '<div class="asp-draft-acts"><button type="button" class="btn btn-ghost btn-sm" data-draftdel="' + esc(d.id) + '">Discard</button>' +
          '<button type="button" class="btn btn-indigo btn-sm" data-draftgo="' + esc(d.id) + '">Continue</button></div></div>'
      }).join('') + '</div>'
      : '<div class="empty">No drafts. Closing "Upload &amp; Extract" before every extracted test case has been added will leave the document here, resumable anytime.</div>'
    $('aspTab').querySelectorAll('[data-draftgo]').forEach(function (b) { b.onclick = function () { uxResumeDraft(b.getAttribute('data-draftgo')) } })
    $('aspTab').querySelectorAll('[data-draftdel]').forEach(function (b) { b.onclick = function () { discardDraft(b.getAttribute('data-draftdel')) } })
  }
  function discardDraft(docId) {
    var d = (cur.reqDocs || []).find(function (x) { return x.id === docId }); if (!d) return
    confirmDanger('Discard this draft?', 'The ' + plural(d.scenarioCount - d.testCaseCount, 'test case') + ' not yet added from "' + esc(d.title || d.filename) + '" will be permanently removed. This cannot be undone.', 'Discard draft',
      async function () { await api('DELETE', reqBase() + '/requirement-docs/' + encodeURIComponent(docId)); toast('Draft discarded'); await renderProject(cur.project.id, 'drafts') })
  }
  // Reopens the wizard on whichever screen this document's review last reached (falling back to Review
  // Extracted Requirements, the first screen after extraction, for documents from before this existed) —
  // no re-upload, no re-extraction, nothing re-typed. Only scenarios not yet turned into test cases are
  // offered again.
  async function uxResumeDraft(docId) {
    // Reopening a draft starts with this fetch. It used to be unguarded, and the click handler below
    // calls this without a .catch — so losing the connection here rejected into nothing: the dialog
    // simply never opened and the user was left clicking Resume with no explanation at all.
    var detail
    try {
      detail = await api('GET', reqBase() + '/requirement-docs/' + encodeURIComponent(docId))
    } catch (e) {
      return uxShowNetLost(e, function () { uxResumeDraft(docId) }, 'Your draft is safe — nothing has been lost. Try opening it again.')
    }
    var doc = detail.doc, pending = (detail.scenarios || []).filter(function (s) { return !s.testCaseId })
    if (!pending.length) { toast('All test cases from this document have already been added.'); return renderProject(cur.project.id, 'drafts') }
    // requirementIds (DB ids) → their human-readable refs (REQ-001…), for the "Verifies …" line.
    var reqRefById = {}; (detail.requirements || []).forEach(function (q) { reqRefById[q.id] = q.ref })
    ensureUx()
    ux = {
      step: doc.lastStep || 'review', files: [], docs: [{
        docId: doc.id, fileName: doc.filename, fileSize: doc.sizeBytes, srcFile: null, srcUrl: null,
        result: {
          docId: doc.id, documentTitle: doc.title, startUrl: doc.startUrl, documentIssues: doc.issues,
          requirements: detail.requirements || [],
          scenarios: pending.map(function (s) {
            return {
              id: s.ref, dbId: s.id, title: s.title, requirementRefs: (s.requirementIds || []).map(function (rid) { return reqRefById[rid] || rid }),
              preconditions: s.preconditions, steps: s.steps, expectedResult: s.expectedResult, startUrl: s.startUrl, needsLogin: s.needsLogin, missing: s.missing, status: s.status,
            }
          }),
        },
      }], err: '', selected: {}, open: {}, edits: {}, shared: null, progress: 100, resumed: true,
    }
    pending.forEach(function (s) { ux.selected[s.ref] = true })
    $('aspUxBg').classList.add('show')
    document.body.style.overflow = 'hidden'   // #539: lock background scroll behind the backdrop
    uxDraw()
  }
  // Persists which screen this document's review last reached, so a draft closed here and reopened via
  // uxResumeDraft() picks the SAME screen back up instead of always restarting from one fixed step.
  function uxSaveStep(step) {
    if (['review', 'scenarios', 'details'].indexOf(step) < 0) return
    ux.docs.forEach(function (d) {
      api('PATCH', reqBase() + '/requirement-docs/' + encodeURIComponent(d.docId), { last_step: step }).catch(function () { })
    })
  }
  var TC_STATUS_OPTS = [{ value: 'all', label: 'All statuses' }, { value: 'active', label: 'Active' },
    { value: 'draft', label: 'Draft' }, { value: 'archived', label: 'Archived' }]
  function tcCategoryOpts() {
    return [{ value: 'all', label: 'All categories' }]
      .concat(Object.keys(CATEGORY).map(function (k) { return { value: k, label: CATEGORY[k] } }))
  }

  // ── Date filter ───────────────────────────────────────────────────────────────
  // A month grid of our own. <input type="date"> opens the operating system's picker, which no
  // stylesheet can reach, so it would always look like a different product than the page it is on.
  var tcCal = { year: 0, month: 0 }   // the month the grid is showing, not either chosen day
  var tcCalField = 'from'   // which end of the range the next day clicked in the grid sets
  var TC_DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  var TC_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  function tcIso(y, m, d) { return y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + d).slice(-2) }
  function tcDateShort(iso) {
    var p = String(iso).split('-')
    return p.length === 3 ? Number(p[2]) + ' ' + TC_MONTHS[Number(p[1]) - 1].slice(0, 3) + ' ' + p[0] : iso
  }
  function tcDateLabel(from, to) {
    if (!from && !to) return 'Any date'
    if (from && !to) return 'From ' + tcDateShort(from)
    if (!from && to) return 'Until ' + tcDateShort(to)
    return from === to ? tcDateShort(from) : tcDateShort(from) + ' – ' + tcDateShort(to)
  }
  function tcDateFieldHtml() {
    // title: a 2-Dec range easily outgrows the field's shared toolbar width (the same cap every
    // other filter respects) — the label ellipsizes there, so the full range still reads on hover.
    var label = tcDateLabel(tcState.dateFrom, tcState.dateTo)
    return '<div class="tc-date" data-tc-menu><button type="button" class="tc-date-btn tc-menu-btn" aria-haspopup="dialog" aria-expanded="false" title="' + esc(label) + '">' +
      mbSvg(IC.calendar, 15) + '<span class="tc-date-l">' + esc(label) + '</span></button>' +
      '<div class="tc-menu-pop tc-cal" role="dialog" aria-label="Filter by created date" hidden></div></div>'
  }
  /** A From/To chip for the range header: its own value, a click to make it the active end, and
   *  (once set) an \u00d7 to clear just that one end without touching the other. */
  function tcCalChipHtml(field, label, value) {
    return '<div class="tc-cal-chip' + (tcCalField === field ? ' is-active' : '') + '">' +
      '<button type="button" class="tc-cal-chip-b" data-cal-field="' + field + '" aria-label="Set the ' + label.toLowerCase() + ' date">' +
      '<span class="tc-cal-chip-l">' + label + '</span><span class="tc-cal-chip-v">' + (value ? esc(tcDateShort(value)) : '—') + '</span></button>' +
      (value ? '<button type="button" class="tc-cal-chip-x" data-cal-field-clear="' + field + '" aria-label="Clear ' + label.toLowerCase() + ' date">' +
        mbSvg('<path d="M18 6 6 18M6 6l12 12"/>', 11) + '</button>' : '') + '</div>'
  }
  /** The visible month, as a grid. Days outside it are shown faint so the weeks stay whole. */
  function tcCalHtml() {
    var y = tcCal.year, m = tcCal.month
    var first = new Date(y, m, 1), lead = first.getDay()
    var days = new Date(y, m + 1, 0).getDate(), prevDays = new Date(y, m, 0).getDate()
    var today = new Date(), todayIso = tcIso(today.getFullYear(), today.getMonth(), today.getDate())
    var from = tcState.dateFrom, to = tcState.dateTo
    var cells = []
    for (var i = 0; i < lead; i++) cells.push({ d: prevDays - lead + 1 + i, out: true })
    for (var d = 1; d <= days; d++) cells.push({ d: d, iso: tcIso(y, m, d) })
    while (cells.length % 7) cells.push({ d: cells.length - lead - days + 1, out: true })
    return '<div class="tc-cal-range">' + tcCalChipHtml('from', 'From', from) + tcCalChipHtml('to', 'To', to) + '</div>' +
      '<div class="tc-cal-head"><b>' + TC_MONTHS[m] + ' ' + y + '</b>' +
      '<button type="button" class="asp-ibtn" data-cal-step="-1" aria-label="Previous month">' + mbSvg('<path d="m15 18-6-6 6-6"/>', 15) + '</button>' +
      '<button type="button" class="asp-ibtn" data-cal-step="1" aria-label="Next month">' + mbSvg('<path d="m9 18 6-6-6-6"/>', 15) + '</button></div>' +
      '<div class="tc-cal-grid">' + TC_DOW.map(function (w) { return '<span class="tc-cal-dow">' + w + '</span>' }).join('') +
      cells.map(function (c) {
        if (c.out) return '<span class="tc-cal-out">' + c.d + '</span>'
        var inRange = !!(from && to && c.iso > from && c.iso < to)
        var cls = 'tc-cal-d' + (c.iso === from ? ' is-from' : '') + (c.iso === to ? ' is-to' : '') +
          (inRange ? ' is-in-range' : '') + (c.iso === todayIso ? ' is-today' : '')
        var future = c.iso > todayIso
        return '<button type="button" class="' + cls + '" data-cal-pick="' + c.iso + '"' + (future ? ' disabled' : '') + '>' + c.d + '</button>'
      }).join('') + '</div>' +
      '<div class="tc-cal-foot"><button type="button" data-cal-clear>Clear</button><button type="button" data-cal-today>Today</button></div>'
  }
  function tcDateRefresh() {
    var root = document.querySelector('#aspRoot .tc-date'); if (!root) return
    var label = tcDateLabel(tcState.dateFrom, tcState.dateTo)
    root.querySelector('.tc-date-l').textContent = label
    root.querySelector('.tc-date-btn').setAttribute('title', label)
    root.classList.toggle('is-set', !!(tcState.dateFrom || tcState.dateTo))
  }
  function bindTcDateField(onPick) {
    var root = document.querySelector('#aspRoot .tc-date'); if (!root) return
    var pop = root.querySelector('.tc-cal')
    var seed = (tcState.dateFrom || tcState.dateTo || '').split('-')
    var now = new Date()
    tcCal = seed.length === 3 ? { year: Number(seed[0]), month: Number(seed[1]) - 1 } : { year: now.getFullYear(), month: now.getMonth() }
    tcCalField = 'from'
    var paint = function () {
      pop.innerHTML = tcCalHtml()
      pop.querySelectorAll('[data-cal-step]').forEach(function (b) {
        b.onclick = function (e) {
          e.stopPropagation()
          var m = tcCal.month + Number(b.getAttribute('data-cal-step'))
          tcCal = { year: tcCal.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 }
          paint()
        }
      })
      // Picking From or To never closes the popover — a range needs two picks, and the second
      // one has nowhere to come from once the first click already tore the dialog down.
      pop.querySelectorAll('[data-cal-field]').forEach(function (b) {
        b.onclick = function (e) { e.stopPropagation(); tcCalField = b.getAttribute('data-cal-field'); paint() }
      })
      pop.querySelectorAll('[data-cal-field-clear]').forEach(function (b) {
        b.onclick = function (e) {
          e.stopPropagation()
          if (b.getAttribute('data-cal-field-clear') === 'from') tcState.dateFrom = ''; else tcState.dateTo = ''
          tcDateRefresh(); onPick(); paint()
        }
      })
      pop.querySelectorAll('[data-cal-pick]').forEach(function (b) {
        b.onclick = function (e) {
          // paint() below replaces this very button's DOM node before the click finishes
          // bubbling. Without stopPropagation, the document-level click-away listener sees a
          // detached e.target, fails its #aspRoot [data-tc-menu] .closest() check, and closes
          // the popover right back up — on every single day picked, before the repaint is seen.
          e.stopPropagation()
          var iso = b.getAttribute('data-cal-pick')
          if (tcCalField === 'to') {
            tcState.dateTo = iso
            if (tcState.dateFrom && tcState.dateFrom > iso) tcState.dateFrom = iso   // keep From <= To
          } else {
            tcState.dateFrom = iso
            if (tcState.dateTo && tcState.dateTo < iso) tcState.dateTo = iso         // keep From <= To
            if (!tcState.dateTo) tcCalField = 'to'   // a fresh range: line up the other end next
          }
          tcDateRefresh(); onPick(); paint()
        }
      })
      pop.querySelector('[data-cal-clear]').onclick = function () {
        tcState.dateFrom = ''; tcState.dateTo = ''; tcCalField = 'from'
        tcMenuCloseAll(null); tcDateRefresh(); onPick()
      }
      pop.querySelector('[data-cal-today]').onclick = function () {
        var t = new Date(), iso = tcIso(t.getFullYear(), t.getMonth(), t.getDate())
        tcState.dateFrom = iso; tcState.dateTo = iso; tcCalField = 'from'
        tcMenuCloseAll(null); tcDateRefresh(); onPick()
      }
    }
    paint()
    root.querySelector('.tc-date-btn').addEventListener('click', function () { if (!pop.hidden) paint() })
    tcDateRefresh()
  }
  /** Keep the \u22ee badge honest after a filter changes without the toolbar being rebuilt. */
  function tcNavHtml() {
    return '<div class="tc-more-menu">' +
      '<button type="button" class="btn btn-ghost tc-menu-btn" id="aspTcMore" aria-expanded="false"' +
      ' aria-label="More filters">' + mbSvg(IC.dots, 16) + '</button></div>'
  }
  function drawTestCases(host) {
    var tHost = tcHost = host || 'aspTab'   // the merged Groups & Test Cases tab renders both into their own halves
    var groupOpts = [{ value: 'all', label: 'All groups' }, { value: 'none', label: 'Ungrouped' }]
      .concat(cur.groups.map(function (g) { return { value: g.id, label: g.name } }))
    $(tHost).innerHTML = '<div class="md-panel tc-panel"><div class="toolbar tc-bar"><input type="search" id="aspTq" placeholder="Search test cases or groups…" aria-label="Search test cases" value="' + esc(tcState.q) + '">' +
      '<div class="mb-seg tc-seg" role="tablist" aria-label="Test case layout">' +
      [['grouped', 'Grouped', IC.grouped], ['flat', 'Flat Table', IC.flat]].map(function (v) {
        return '<button type="button" role="tab" data-tc-view="' + v[0] + '" aria-selected="' + (tcState.view === v[0]) + '">' + mbSvg(v[2], 14) + v[1] + '</button>'
      }).join('') + '</div>' +
      // The group filter reads as a refinement of the layout you just chose, so it follows it.
      mbDropdownHtml('tcgroup', 'Filter by group', groupOpts, tcState.group, { searchPlaceholder: 'Search groups' }) +
      // The design's sixth slot ("Authenticated & Public") is the date filter here: a calendar is
      // what people actually reach for on this list.
      mbDropdownHtml('tcstatus', 'Filter by status', TC_STATUS_OPTS, tcState.status, { search: false }) +
      mbDropdownHtml('tccat', 'Filter by category', tcCategoryOpts(), tcState.category, { search: false }) +
      tcDateFieldHtml() +
      (tcState.view === 'grouped' ? '<button class="btn btn-ghost" id="aspTcCollapse">Collapse all</button>' : '') +
      // Last on the bar. Below ~1440 the row wraps and the ⋮ is what drops to line two.
      tcNavHtml() +
      '</div><div id="aspTcList"></div></div>'
    try { var v = localStorage.getItem(TC_VIEW_KEY); if (v === 'grouped' || v === 'flat') tcState.view = v } catch (e) { }
    if (tcState.group !== 'all' && tcState.group !== 'none' && !cur.groups.some(function (g) { return g.id === tcState.group })) tcState.group = 'all'
    $('aspTq').oninput = function () { tcState.q = this.value; tcState.page = 1; drawTcRows() }
    bindDropdown('tcgroup', function (v) { tcState.group = v; tcState.page = 1; ddSetValue('tcgroup', groupOpts, v); drawTcRows() })
    bindDropdown('tcstatus', function (v) { tcState.status = v; tcState.page = 1; ddSetValue('tcstatus', TC_STATUS_OPTS, v); drawTcRows() })
    bindDropdown('tccat', function (v) { tcState.category = v; tcState.page = 1; ddSetValue('tccat', tcCategoryOpts(), v); drawTcRows() })
    bindTcDateField(function () { tcState.page = 1; drawTcRows() })
    $('aspTcMore').onclick = function () {
      tcState.navOpen = !tcState.navOpen
      this.setAttribute('aria-expanded', String(tcState.navOpen))
      this.parentNode.classList.toggle('open', tcState.navOpen)
      drawTcRows()
    }
    if ($('aspTcAdd')) $('aspTcAdd').onclick = function () { openTestCaseWizard() }   // now lives in the page header
    bindTcMenus()   // the ⋮ filter menu uses the same open/close behaviour as a row's
    $(tHost).querySelectorAll('[data-tc-view]').forEach(function (b) {
      b.onclick = function () {
        tcState.view = b.getAttribute('data-tc-view'); tcState.page = 1
        try { localStorage.setItem(TC_VIEW_KEY, tcState.view) } catch (e) { }
        drawTestCases(host)   // the toolbar itself changes with the view
      }
    })
    if ($('aspTcCollapse')) $('aspTcCollapse').onclick = function () {
      // "Collapse all" becomes "Expand all" once everything is shut — one button, both ways.
      var anyOpen = tcGroupsOf(tcFiltered()).some(function (g) { return !tcState.collapsed[g.key] })
      tcGroupsOf(tcFiltered()).forEach(function (g) { tcState.collapsed[g.key] = anyOpen })
      drawTcRows()
    }
    drawTcRows()
  }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
  // From/To ("YYYY-MM-DD" each, either may be blank) → [start, end) spanning every local calendar
  // day the range covers. A blank end leaves that side open, so "From" alone still filters and
  // "To" alone still filters, just as picking only one end on the grid always has.
  function tcCustomDateRange(from, to) {
    if (!from && !to) return null
    var start = -Infinity, end = Infinity
    if (from) {
      var df = new Date(from + 'T00:00:00')
      if (isNaN(df.getTime())) return null
      start = df.getTime()
    }
    if (to) {
      var dt = new Date(to + 'T00:00:00')
      if (isNaN(dt.getTime())) return null
      end = dt.getTime() + 86400000
    }
    return [start, end]
  }
  var TC_PAGE = 20
  /** The test cases the toolbar's filters leave visible. Both views read from this one list, so
   *  switching view never changes which test cases you are looking at. */
  /** The keys of the groups whose NAME matches the query — real group ids, plus '_none' for the
   *  Ungrouped section, which is labelled in the UI and so has to be searchable too.
   *  Null-prototype: a group called "constructor" must not match every query. */
  function tcGroupMatches(q) {
    var hit = Object.create(null)
    cur.groups.forEach(function (g) { if (String(g.name || '').toLowerCase().indexOf(q) >= 0) hit[g.id] = true })
    if ('ungrouped'.indexOf(q) >= 0) hit._none = true
    return hit
  }
  function tcFiltered() {
    var q = tcState.q.trim().toLowerCase()
    var customRange = tcCustomDateRange(tcState.dateFrom, tcState.dateTo)
    // "Search test cases or groups" is what the box promises, so a group name has to match its
    // whole section. Without this, typing a group's name returned nothing at all.
    var groupHit = q ? tcGroupMatches(q) : null
    return cur.testCases.filter(function (t) {
      // `|| ''`: a null description used to stringify to "undefined", so searching that word
      // matched every test case that had no description.
      if (q && !groupHit[t.groupId || '_none'] &&
        (t.name + ' ' + (t.description || '')).toLowerCase().indexOf(q) < 0) return false
      if (tcState.group === 'none' && t.groupId) return false
      if (tcState.group !== 'all' && tcState.group !== 'none' && t.groupId !== tcState.group) return false
      if (tcState.status !== 'all' && t.status !== tcState.status) return false
      if (tcState.category !== 'all' && (t.category || 'functional') !== tcState.category) return false
      return !customRange || (t.createdAt >= customRange[0] && t.createdAt < customRange[1])
    })
  }
  /** Those test cases split into their groups, in group order, with the ungrouped ones last.
   *  A group the filters emptied is left out — an empty section says nothing. */
  function tcGroupsOf(rows) {
    var out = cur.groups.map(function (g) {
      return { key: g.id, id: g.id, name: g.name, rows: rows.filter(function (t) { return t.groupId === g.id }) }
    })
    var loose = rows.filter(function (t) { return !t.groupId })
    if (loose.length) out.push({ key: '_none', id: null, name: 'Ungrouped', rows: loose })
    return out.filter(function (g) { return g.rows.length })
  }
  function tcGroupSummary(g) {
    var sims = g.rows.reduce(function (n, t) { return n + t.trailCount }, 0)
    return g.rows.length + (g.rows.length === 1 ? ' test case' : ' test cases') + ' \u00b7 ' + sims + (sims === 1 ? ' AutoSim' : ' AutoSims')
  }
  /** The selected test cases that the filters still show. Selecting rows, then filtering them away,
   *  must not leave an action pointed at something off screen. */
  function tcSelected(rows) { return rows.filter(function (t) { return tcSel[t.id] }) }
  /** The bar that appears once something is selected.
   *  Run Selected starts ONE run: the box reserves a single walk slot, so a second trigger is a
   *  409. With several selected it starts the first and says so, rather than firing N requests
   *  that would all fail but one. */
  /** One bar, one shape: the ⋮ and a tick in a row both open this. With nothing ticked it says
   *  so and its actions are disabled — the same bar, not a second one with different contents. */
  function tcSelBarHtml(n, first) {
    if (!n && !tcState.navOpen) return ''
    var off = n ? '' : ' disabled'
    return '<div class="tc-selbar" role="region" aria-label="Selection actions">' +
      '<span class="tc-selbar-n">' + n + '</span>' +
      '<span class="tc-selbar-t">' + (n === 1 ? 'test case selected' : 'test cases selected') +
      (n ? '' : ' \u2014 tick a row to act on it') + '</span>' +
      (n ? '<button type="button" class="tc-selbar-x" data-sel-none>Deselect all</button>' : '') +
      '<span class="tc-selbar-sep"></span>' +
      '<button type="button" class="tc-selbar-go" data-sel-run' + off +
      (n > 1 && first ? ' title="Runs happen one at a time \u2014 this starts \u201c' + esc(first.name) + '\u201d"' : '') +
      '>' + mbSvg(IC.play, 12) + 'Run Selected (' + n + ')</button>' +
      '<button type="button" data-sel-move' + off + '>' + mbSvg(IC.grid, 14) + 'Move to Group</button>' +
      '<button type="button" data-sel-status' + off + '>' + mbSvg(IC.sliders, 14) + 'Change Status</button>' +
      '<button type="button" data-sel-cat' + off + '>' + mbSvg(IC.tag, 14) + 'Change Category</button>' +
      '<button type="button" data-sel-csv' + off + '>' + mbSvg(IC.download, 14) + 'Export (CSV)</button>' +
      '<button type="button" class="is-bad" data-sel-del' + off + '>' + mbSvg(IC.trash, 14) + 'Delete</button>' +
      '</div>'
  }
  function drawTcRows() {
    var rows = tcFiltered()
    if (!cur.testCases.length) { $('aspTcList').innerHTML = '<div class="empty">No test cases yet. Create one, then add AutoSims to it.</div>'; return }
    if (!rows.length) { $('aspTcList').innerHTML = '<div class="empty">No test cases match these filters.</div>'; return }
    var picked = tcSelected(rows)
    $('aspTcList').innerHTML = (tcState.view === 'grouped' ? tcGroupedHtml(rows) : tcFlatHtml(rows)) + tcSelBarHtml(picked.length, picked[0])
    bindTcRows()
    bindTcSelection(rows, picked)
  }
  function bindTcSelection(rows, picked) {
    var host = $('aspTcList')
    host.querySelectorAll('[data-tc-pick]').forEach(function (b) {
      b.onchange = function () { tcSel[b.getAttribute('data-tc-pick')] = b.checked || undefined; drawTcRows() }
    })
    host.querySelectorAll('[data-tc-pickall]').forEach(function (b) {
      b.onchange = function () {
        var ids = b.getAttribute('data-tc-pickall').split(',').filter(Boolean)
        ids.forEach(function (id) { tcSel[id] = b.checked || undefined })
        drawTcRows()
      }
    })
    host.querySelectorAll('[data-tc-play]').forEach(function (b) {
      // STATIC, same as Run group: no run-one-test-case endpoint exists yet.
      b.onclick = function () { toast('Running a test case from the list is not available yet.') }
    })
    host.querySelectorAll('[data-tc-run]').forEach(function (b) {
      // STATIC placeholder. A button that silently does nothing reads as broken, so it is
      // honest about not being wired up yet.
      b.onclick = function () { toast('Running a whole group is not available yet.') }
    })
    host.querySelectorAll('[data-tc-add]').forEach(function (b) {
      // Both flows prefill their group from tcState.group, so point that at this section first.
      b.onclick = function () { tcState.group = b.getAttribute('data-tc-add') || 'none'; openTestCaseWizard() }
    })
    host.querySelectorAll('[data-tc-extract]').forEach(function (b) {
      b.onclick = function () { tcState.group = b.getAttribute('data-tc-extract') || 'none'; uxOpen() }
    })
    if (!picked.length) return
    var ids = picked.map(function (t) { return t.id })
    var bulk = async function (label, fn) {
      var done = 0, failed = []
      for (var i = 0; i < picked.length; i++) {
        try { await fn(picked[i]); done++ } catch (e) { failed.push(picked[i].name + ': ' + e.message) }
      }
      // Every failure is named: a bulk action that half-worked must say which half.
      toast(failed.length ? done + ' of ' + picked.length + ' ' + label + '. Failed — ' + failed.slice(0, 3).join('; ') : done + ' ' + label, !!failed.length)
      ids.forEach(function (id) { delete tcSel[id] })
      await refreshTab(WORK_TAB)
    }
    host.querySelector('[data-sel-none]').onclick = function () { ids.forEach(function (id) { delete tcSel[id] }); drawTcRows() }
    // Run Selected: start the first selection's AutoSim, then open its test case, where the run
    // history is live. No AutoSim recorded yet → still open it, because recording starts there.
    host.querySelector('[data-sel-run]').onclick = async function () {
      var b = this, was = b.innerHTML, t = picked[0]
      var auto = (cur.trails || []).filter(function (r) { return r.testCaseId === t.id })[0] || null
      if (!auto) {
        toast('No AutoSim recorded for \u201c' + t.name + '\u201d yet \u2014 record one here.')
        go({ asp: cur.project.id, tc: t.id }); return
      }
      b.disabled = true; b.textContent = 'Starting\u2026'
      try {
        await api('POST', '/api/trails/' + encodeURIComponent(auto.id) + '/walk')
        toast(picked.length > 1 ? 'Runs happen one at a time \u2014 started \u201c' + t.name + '\u201d.' : 'Run started')
        go({ asp: cur.project.id, tc: t.id })
      } catch (e) {
        // Stay put on a failure: navigating away would hide the reason and lose the selection.
        toast(e.status === 409 ? 'Another AutoSim run is in progress. Try again when it finishes.' : e.message, true)
        b.disabled = false; b.innerHTML = was
      }
    }
    /** The value every picked row already shares, or `fallback` when they do not all agree —
     *  a bulk modal opens on what is ALREADY true (here, “tttt” when both selected test cases
     *  are already in it) rather than defaulting blind, but still gives up cleanly on a mixed
     *  selection rather than guessing which one to show. */
    var tcCommonValue = function (get, fallback) {
      var first = get(picked[0])
      return picked.every(function (t) { return get(t) === first }) ? first : fallback
    }
    host.querySelector('[data-sel-move]').onclick = function () {
      openForm({
        title: 'Move ' + plural(picked.length, 'test case') + ' to a group', okLabel: 'Move',
        fields: [{ key: 'group_id', label: 'Group', type: 'dd', value: tcCommonValue(function (t) { return t.groupId || '' }, ''),
          options: [{ value: '', label: 'Ungrouped' }].concat(cur.groups.map(function (g) { return { value: g.id, label: g.name } })) }],
        submit: function (v) { return bulk('moved', function (t) { return moveTestCase(t, v.group_id) }) },
      })
    }
    host.querySelector('[data-sel-status]').onclick = function () {
      openForm({
        title: 'Change status of ' + plural(picked.length, 'test case'), okLabel: 'Change status',
        fields: [{ key: 'status', label: 'Status', type: 'dd', value: tcCommonValue(function (t) { return t.status }, 'active'),
          options: [{ value: 'active', label: 'Active' }, { value: 'draft', label: 'Draft' }, { value: 'archived', label: 'Archived' }] }],
        submit: function (v) {
          return bulk('updated', function (t) { return api('PATCH', '/api/autosim-projects/' + encodeURIComponent(cur.project.id) + '/test-cases/' + encodeURIComponent(t.id), { status: v.status }) })
        },
      })
    }
    host.querySelector('[data-sel-cat]').onclick = function () {
      openForm({
        title: 'Change category of ' + plural(picked.length, 'test case'), okLabel: 'Change category',
        // Built from CATEGORY, the same source the chips and the filter read, so the three
        // cannot offer different sets. 'All categories' is a filter, never a value to set.
        fields: [{ key: 'category', label: 'Category', type: 'dd', value: tcCommonValue(function (t) { return t.category || 'functional' }, 'functional'),
          options: Object.keys(CATEGORY).map(function (k) { return { value: k, label: CATEGORY[k] } }) }],
        submit: function (v) {
          return bulk('updated', function (t) { return api('PATCH', '/api/autosim-projects/' + encodeURIComponent(cur.project.id) + '/test-cases/' + encodeURIComponent(t.id), { category: v.category }) })
        },
      })
    }
    host.querySelector('[data-sel-csv]').onclick = function () { tcExportCsv(picked) }
    host.querySelector('[data-sel-del]').onclick = function () {
      confirmDanger('Delete ' + plural(picked.length, 'test case') + '?',
        'Their AutoSims stay in this module, unassigned to a test case. No AutoSims are deleted.', 'Delete test cases',
        function () {
          return bulk('deleted', function (t) { return api('DELETE', '/api/autosim-projects/' + encodeURIComponent(cur.project.id) + '/test-cases/' + encodeURIComponent(t.id)) })
        })
    }
  }
  /** CSV of exactly what is selected. Built here: the rows are already loaded, so this costs no
   *  request, and every value is quoted so a comma or a quote in a name cannot shift the columns. */
  function tcCsv(rows) {
    var cell = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"' }
    var head = ['Name', 'Group', 'Status', 'Category', 'Start URL', 'AutoSims', 'Created', 'Updated']
    return [head.map(cell).join(',')].concat(rows.map(function (t) {
      return [t.name, t.groupId ? groupName(t.groupId) : 'Ungrouped', t.status, categoryLabel(t.category),
        t.startUrl || '', t.trailCount, fmtDate(t.createdAt), fmtDate(t.updatedAt)].map(cell).join(',')
    })).join('\r\n')
  }
  function tcExportCsv(rows) {
    var blob = new Blob([tcCsv(rows)], { type: 'text/csv;charset=utf-8' })
    var a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'test-cases-' + (cur.project.name || 'module').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.csv'
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(function () { URL.revokeObjectURL(a.href) }, 1000)
    toast(plural(rows.length, 'test case') + ' exported')
  }
  /** Every group as its own collapsible section. Long groups are capped so one huge group cannot
   *  render thousands of rows; the link hands off to the flat view filtered to that group. */
  function tcGroupedHtml(rows) {
    return tcGroupsOf(rows).map(function (g) {
      var open = !tcState.collapsed[g.key]
      var shown = g.rows.slice(0, TC_PAGE)
      return '<section class="tc-group' + (open ? '' : ' is-shut') + '">' +
        '<div class="tc-group-bar">' +
        '<button type="button" class="tc-group-head" data-tc-fold="' + esc(g.key) + '" aria-expanded="' + open + '">' +
        mbSvg(IC.chev, 15) + '<span class="tc-group-n">' + esc(g.name) + '</span>' +
        // The count belongs beside the name it counts, not adrift at the far edge.
        '<span class="tc-group-s">' + esc(tcGroupSummary(g)) + '</span></button>' +
        '<div class="tc-group-acts">' +
        // Figma order: Add Test case, then Run Group. Both are plain bordered buttons of the
        // same weight; only the play glyph carries the accent colour.
        // Both ways in, same as the page header's New Test case. The chosen group is set on
        // tcState first, which is where BOTH flows read their default group from — so a
        // document extracted from this section's button lands in this section.
        '<div class="tc-menu tc-addmenu" data-tc-menu>' +
        '<button type="button" class="tc-gbtn tc-menu-btn" aria-haspopup="menu" aria-expanded="false"' +
        ' aria-label="Add a test case to ' + esc(g.name) + '">' +
        mbSvg(IC.plus, 14) + 'Add Test case' + mbSvg(IC.chev, 14) + '</button>' +
        '<div class="tc-menu-pop" role="menu" hidden>' +
        '<button type="button" role="menuitem" data-tc-add="' + esc(g.id || '') + '">' + mbSvg(IC.pencil, 15) + 'Create manually</button>' +
        '<button type="button" role="menuitem" data-tc-extract="' + esc(g.id || '') + '">' + ui('upload', 15) + 'Upload &amp; Extract</button>' +
        '</div></div>' +
        // STATIC for now: there is no run-a-whole-group endpoint yet, so the handler says so
        // rather than pretending. Wire it to that endpoint when it lands; the markup need not change.
        '<button type="button" class="tc-gbtn tc-run" data-tc-run="' + esc(g.key) + '"' +
        ' title="Run every test case in ' + esc(g.name) + '">' + mbSvg(IC.play, 12) + 'Run Group</button>' +
        // Rename and delete move into the overflow menu rather than disappearing: Ungrouped is not
        // a real group, so it gets no menu at all. A section WITHOUT one still reserves its exact
        // width, though: this bar is right-aligned as one cluster, so a missing ⋮ does not just
        // leave a gap — it shifts Add Test case and Run Group to a different x than every section
        // that has one, and the row of sections stops lining up with itself.
        (g.id
          ? '<div class="tc-menu" data-tc-menu><button type="button" class="asp-ibtn tc-menu-btn" aria-haspopup="menu" aria-expanded="false" title="More" aria-label="More actions for group ' + esc(g.name) + '">' + mbSvg(IC.dots, 16) + '</button>' +
            '<div class="tc-menu-pop" role="menu" hidden>' +
            '<button type="button" role="menuitem" data-gedit="' + esc(g.id) + '">' + mbSvg(IC.pencil, 14) + 'Rename group</button>' +
            '<button type="button" role="menuitem" class="is-bad" data-gdel="' + esc(g.id) + '">' + mbSvg(IC.trash, 14) + 'Delete group</button>' +
            '</div></div>'
          : '<span class="tc-group-spacer" aria-hidden="true"></span>') +
        '</div></div>' +
        (open ? tcTableHtml(shown, false) +
          (g.rows.length > shown.length
            ? '<div class="tc-more">Showing ' + shown.length + ' of ' + g.rows.length +
              ' \u00b7 <button type="button" class="tc-more-go" data-tc-all="' + esc(g.id || 'none') + '">View all in this group</button></div>'
            : '')
          : '') + '</section>'
    }).join('')
  }
  function tcFlatHtml(rows) {
    var pages = Math.max(1, Math.ceil(rows.length / TC_PAGE)); tcState.page = Math.min(tcState.page, pages)
    var start = (tcState.page - 1) * TC_PAGE
    return tcTableHtml(rows.slice(start, start + TC_PAGE), true) + pager(tcState.page, pages, rows.length, 't')
  }
  /** The shared table. `showGroup` adds the Group column — redundant inside a group section. */
  // ── the list's cells, one helper each ──────────────────────────────────────────────────────
  /** "#TC-001" — the test case's stored per-module number. '' until applySchema has numbered it. */
  function tcCode(t) {
    var n = Number(t && t.seq) || 0
    return n > 0 ? '#TC-' + (n < 1000 ? ('00' + n).slice(-3) : String(n)) : ''
  }
  /** The category's class suffix. Whitelisted, so the value can only ever name a rule we ship —
   *  an unknown category falls back to functional rather than emitting a dead class. */
  var TC_CATS = ['functional', 'smoke', 'regression', 'api']
  function tcCatKey(c) { return TC_CATS.indexOf(c) >= 0 ? c : 'functional' }
  function tcHostOf(t) {
    try { return t.startUrl ? new URL(t.startUrl).hostname.toLowerCase() : '' } catch (e) { return '' }
  }
  /** The environment a host names, when it names one. Unknown hosts get NO label rather than a
   *  guess — calling someone's unrecognised host "Production" would be a claim we cannot make. */
  function tcEnvLabel(host) {
    if (!host) return ''
    if (/(^|\.)localhost$|^127\.0\.0\.1$|^0\.0\.0\.0$/.test(host)) return 'Local'
    if (/(^|[.\-])(qa\d*)([.\-]|$)/.test(host)) return 'QA'
    if (/(^|[.\-])(staging|stage|stg)([.\-]|$)/.test(host)) return 'Staging'
    if (/(^|[.\-])(uat)([.\-]|$)/.test(host)) return 'UAT'
    if (/(^|[.\-])(dev|develop)([.\-]|$)/.test(host)) return 'Dev'
    if (/(^|[.\-])(test|tst)([.\-]|$)/.test(host)) return 'Test'
    return ''
  }
  function tcEnvLine(t) {
    var host = tcHostOf(t); if (!host) return ''
    var label = tcEnvLabel(host)
    return label ? label + ' \u00b7 ' + host : host
  }
  /** { pct, runs, tone } for the pass-rate cell. finished === 0 is "never run", which is NOT 0%:
   *  a test case nobody has run has not failed. */
  function tcPassRate(t) {
    var fin = Number(t.runsFinished) || 0, ok = Number(t.runsPassed) || 0
    if (!fin) return null
    var p = Math.round((ok / fin) * 100)
    return { pct: p, passed: ok, finished: fin, tone: p >= 90 ? 'good' : p >= 70 ? 'warn' : 'bad' }
  }
  function tcRateCellHtml(t) {
    var r = tcPassRate(t)
    if (!r) return '<div class="tc-rate tc-rate-none">' + (t.trailCount ? 'Not run yet' : 'No AutoSims') + '</div>'
    // Percentage and run count share the top line, the bar sits under both, as the design has it.
    return '<div class="tc-rate tcr-' + r.tone + '">' +
      '<div class="tc-rate-top"><span class="tc-rate-n">' + r.pct + '% pass</span>' +
      '<span class="tc-rate-runs">' + r.passed + '/' + r.finished + ' runs</span></div>' +
      '<div class="tc-rate-bar"><i style="width:' + r.pct + '%"></i></div></div>'
  }
  /** Credentials, with the glyph saying what kind: a lock for a stored secret, a person for a
   *  one-time-code login, a globe for none at all. */
  function tcCredCellHtml(t) {
    var c = credOf(t)
    if (!c) return '<div class="tc-cred tc-cred-none">' + mbSvg(IC.globe, 13) + 'None (Public)</div>'
    var otp = c.authShape === 'otp'
    return '<div class="tc-cred">' + mbSvg(otp ? IC.user : IC.lock, 13) +
      '<span>' + esc(c.displayName || c.name || '') + (otp ? '' : ' <i>(Encrypted)</i>') + '</span></div>'
  }
  /** The group a test case is in, as a chip. It used to be a native <select> in every row of a
   *  read-only column — a control the OS drew, repeated down the page. Moving a single test case
   *  now lives in that row's ⋮, beside Edit and Delete. */
  function tcGroupChipHtml(t) {
    var name = t.groupId ? groupName(t.groupId) : ''
    if (!name) return '<span class="tc-gchip tc-gchip-none">Ungrouped</span>'
    return '<span class="tc-gchip" title="' + esc(name) + '">' + mbSvg(IC.folder, 13) + '<span>' + esc(name) + '</span></span>'
  }
  function tcTableHtml(rows, showGroup) {
    var allOn = rows.length > 0 && rows.every(function (t) { return tcSel[t.id] })
    // Percentage of the table's own width, not of its content: a group with a one-word test
    // case name must size its "Test case & ID" column the same as a group with a long one, or
    // the columns stop lining up the moment two group tables disagree on what their widest cell is.
    var W = showGroup
      ? { name: 22, url: 18, group: 9, cred: 13, status: 8, rate: 14, act: 13 }
      : { name: 25, url: 21, group: 0, cred: 15, status: 9, rate: 15, act: 12 }
    return '<div class="table-wrap"><table class="tc-table"><thead><tr>' +
      '<th class="tc-ck"><input type="checkbox" aria-label="Select all shown"' + (allOn ? ' checked' : '') +
      ' data-tc-pickall="' + esc(rows.map(function (t) { return t.id }).join(',')) + '"></th>' +
      '<th style="width:' + W.name + '%">Test case &amp; ID</th><th style="width:' + W.url + '%">Start URL &amp; environment</th>' +
      (showGroup ? '<th style="width:' + W.group + '%">Group</th>' : '') +
      '<th style="width:' + W.cred + '%">Login credentials</th><th style="width:' + W.status + '%">Status</th><th style="width:' + W.rate + '%">AutoSims pass rate</th>' +
      '<th class="tc-actions-h" style="width:' + W.act + '%">Actions / Run</th></tr></thead><tbody>' +
      rows.map(function (t) {
        // Created from an uploaded requirements document (Upload & Extract) → AI badge.
        var ai = t.requirementId ? '<span class="asp-ai" title="Created by AI from an uploaded requirements document">' + ui('spark', 11) + 'AI</span>' : ''
        var on = !!tcSel[t.id], code = tcCode(t), env = tcEnvLine(t)
        return '<tr' + (on ? ' class="is-sel"' : '') + '>' +
          '<td class="tc-ck"><input type="checkbox" aria-label="Select ' + esc(t.name) + '"' + (on ? ' checked' : '') + ' data-tc-pick="' + esc(t.id) + '"></td>' +
          // The name owns the first line and nothing else, so a long one wraps without pushing
          // chips around. Everything that labels it — id, category, AI — is one quiet meta line
          // underneath. Three stacked lines of mixed weight read as clutter; two do not.
          '<td class="tc-c-name"><div class="tc-name-row">' + navLink({ asp: cur.project.id, tc: t.id }, t.name) + '</div>' +
          // The design has no Created/Updated columns. Both dates stay reachable here rather than
          // being dropped outright — the list filters on created date, so it must remain findable.
          '<div class="tc-meta" title="Created ' + esc(fmtDate(t.createdAt)) + ' \u00b7 Updated ' + esc(fmtDate(t.updatedAt)) + '">' +
          (code ? '<span class="tc-code">' + esc(code) + '</span>' : '') +
          '<span class="tc-cat tc-cat-' + esc(tcCatKey(t.category)) + '">' + esc(categoryLabel(t.category)) + '</span>' +
          ai + '</div></td>' +
          '<td class="tc-c-url">' + (t.startUrl
            ? '<div class="asp-url" title="' + esc(t.startUrl) + '">' + esc(t.startUrl) + '</div>' +
              (env ? '<div class="tc-env">' + esc(env) + '</div>' : '')
            : '<span style="color:var(--amber)">Not set</span>') + '</td>' +
          (showGroup ? '<td>' + tcGroupChipHtml(t) + '</td>' : '') +
          '<td>' + tcCredCellHtml(t) + '</td>' +
          '<td><span class="asp-pill ' + esc(t.status) + '">' + esc(t.status) + '</span></td>' +
          '<td>' + tcRateCellHtml(t) + '</td>' +
          '<td><div class="asp-tc-acts tc-run-acts">' +
          '<span class="tc-lastrun" title="Last run">' + esc(t.lastRunAt ? ago(t.lastRunAt) : '\u2014') + '</span>' +
          // STATIC, like Run group: there is no run-one-test-case endpoint yet.
          '<button type="button" class="tc-play" data-tc-play="' + esc(t.id) + '" title="Run ' + esc(t.name) + '" aria-label="Run ' + esc(t.name) + '">' + mbSvg(IC.play, 12) + '</button>' +
          tcRowMenuHtml(t) + '</div></td></tr>'
      }).join('') + '</tbody></table></div>'
  }
  /** The row's overflow menu. Every action the row used to show as its own icon is in here, so
   *  nothing is lost — the row just stops carrying a button bar. */
  function tcRowMenuHtml(t) {
    return '<div class="tc-menu" data-tc-menu>' +
      '<button type="button" class="asp-ibtn tc-menu-btn" aria-haspopup="menu" aria-expanded="false" ' +
      'title="More actions" aria-label="More actions for ' + esc(t.name) + '">' + mbSvg(IC.dots, 16) + '</button>' +
      '<div class="tc-menu-pop" role="menu" hidden>' +
      '<button type="button" role="menuitem" data-topen="' + esc(t.id) + '">' + mbSvg(IC.arrow, 14) + 'Open test case</button>' +
      '<button type="button" role="menuitem" data-tedit="' + esc(t.id) + '">' + mbSvg(IC.pencil, 14) + 'Edit</button>' +
      '<button type="button" role="menuitem" data-tmove="' + esc(t.id) + '">' + mbSvg(IC.grid, 14) + 'Move to group</button>' +
      '<button type="button" role="menuitem" class="is-bad" data-tdel="' + esc(t.id) + '">' + mbSvg(IC.trash, 14) + 'Delete</button>' +
      '</div></div>'
  }
  function tcMenuCloseAll(except) {
    document.querySelectorAll('#aspRoot [data-tc-menu]').forEach(function (m) {
      if (m === except) return
      m.classList.remove('open')
      var pop = m.querySelector('.tc-menu-pop'); if (pop) pop.hidden = true
      var b = m.querySelector('.tc-menu-btn'); if (b) b.setAttribute('aria-expanded', 'false')
    })
    document.querySelectorAll('#aspRoot .tc-group.menu-open').forEach(function (sec) {
      if (!sec.querySelector('[data-tc-menu].open')) sec.classList.remove('menu-open')
    })
    document.querySelectorAll('#aspRoot .table-wrap.menu-open').forEach(function (tw) {
      if (!tw.querySelector('[data-tc-menu].open')) tw.classList.remove('menu-open')
    })
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#aspRoot [data-tc-menu]')) tcMenuCloseAll(null)
  })
  /** Wires every overflow menu on the page — the toolbar's and each row's. Binding is marked on
   *  the element, so calling this again after a row redraw cannot double-bind the toolbar's. */
  function bindTcMenus() {
    document.querySelectorAll('#aspRoot [data-tc-menu]').forEach(function (m) {
      if (m.getAttribute('data-tc-bound')) return
      m.setAttribute('data-tc-bound', '1')
      var btn = m.querySelector('.tc-menu-btn'), pop = m.querySelector('.tc-menu-pop')
      btn.onclick = function (e) {
        e.stopPropagation()
        var open = pop.hidden
        tcMenuCloseAll(m)
        m.classList.toggle('open', open); pop.hidden = !open; btn.setAttribute('aria-expanded', String(open))
        // .tc-group clips to its rounded corners, so a popup that reaches past the section is
        // cut off — the whole menu on a collapsed group, the lower half on the last row.
        // Let the section overflow only while one of its menus is open.
        var sec = m.closest && m.closest('.tc-group'); if (sec) sec.classList.toggle('menu-open', open)
        // A row's menu also sits inside .table-wrap itself, which clips independently of the
        // section around it (its own box ends right at the table's edge, not the section's) —
        // give it the same temporary escape.
        var tw = m.closest && m.closest('.table-wrap'); if (tw) tw.classList.toggle('menu-open', open)
        // Both of those only stop the ANCESTORS from clipping; the popup can still run past the
        // browser viewport itself (table-wrap/tc-group can grow as tall as the content needs —
        // the viewport cannot). Flip it upward when there is nowhere to go down: measured against
        // the viewport, at open time, not guessed from the row's position on the page.
        if (open) {
          var r = btn.getBoundingClientRect(), fits = window.innerHeight - r.bottom >= pop.offsetHeight + 8
          pop.classList.toggle('drop-up', !fits)
        }
      }
      m.onkeydown = function (e) { if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); tcMenuCloseAll(null); btn.focus() } }
      pop.querySelectorAll('[role=menuitem]').forEach(function (i) { i.addEventListener('click', function () { tcMenuCloseAll(null) }) })
    })
  }
  function bindTcRows() {
    var tcOf = function (id) { return cur.testCases.find(function (t) { return t.id === id }) }
    $('aspTcList').querySelectorAll('[data-gedit]').forEach(function (b) { b.onclick = function () { groupForm(groupOf(b.dataset.gedit)) } })
    $('aspTcList').querySelectorAll('[data-gdel]').forEach(function (b) { b.onclick = function () { groupDelete(groupOf(b.dataset.gdel)) } })
    $('aspTcList').querySelectorAll('[data-tc-fold]').forEach(function (b) {
      b.onclick = function () { var k = b.getAttribute('data-tc-fold'); tcState.collapsed[k] = !tcState.collapsed[k]; drawTcRows() }
    })
    // The markup emits data-tc-all; this bound [data-tc-more], which nothing renders, so
    // "View all in this group" was a dead button from the day the two were renamed apart.
    $('aspTcList').querySelectorAll('[data-tc-all]').forEach(function (b) {
      b.onclick = function () {
        tcState.group = b.getAttribute('data-tc-all'); tcState.view = 'flat'; tcState.page = 1
        try { localStorage.setItem(TC_VIEW_KEY, 'flat') } catch (e) { }
        drawTestCases(tcHostId())
      }
    })
    $('aspTcList').querySelectorAll('[data-tmove]').forEach(function (b) {
      b.onclick = function () {
        var t = tcOf(b.dataset.tmove)
        openForm({
          title: 'Move “' + t.name + '” to a group', okLabel: 'Move',
          fields: [{ key: 'group_id', label: 'Group', type: 'dd', value: t.groupId || '',
            options: [{ value: '', label: 'Ungrouped' }].concat(cur.groups.map(function (g) { return { value: g.id, label: g.name } })) }],
          submit: async function (v) { await moveTestCase(t, v.group_id); await refreshTab('test-cases') },
        })
      }
    })
    bindTcMenus()
    $('aspTcList').querySelectorAll('[data-topen]').forEach(function (b) { b.onclick = function () { go({ asp: cur.project.id, tc: b.dataset.topen }) } })
    $('aspTcList').querySelectorAll('[data-tedit]').forEach(function (b) { b.onclick = function () { testCaseForm(tcOf(b.dataset.tedit)) } })
    $('aspTcList').querySelectorAll('[data-tdel]').forEach(function (b) { b.onclick = function () { deleteTestCaseConfirm(tcOf(b.dataset.tdel), function () { refreshTab('test-cases') }) } })
    bindPager('t', function (n) { tcState.page = n; drawTcRows() })
  }

  // ── Test case detail ──────────────────────────────────────────────────────────
  // One AutoSim per test case: recorded ONCE (AI drives the steps and saves a script), then every Run
  // replays that saved script without AI. If the app changed and runs fail, Re-record replaces it.
  var RESULT = {
    green: ['Passed', 'green'], amber: ['Passed with fixes', 'draft'], red: ['Failed', 'red'],
    running: ['Running', 'draft'], paused: ['Waiting for input', 'draft'], needs_auth: ['Needs login', 'red'], skip: ['Skipped', ''],
  }
  // KD-3107: who/what started the run — readable label + tooltip instead of the raw enum.
  var TRIGGER = {
    manual: ['You', 'Started from the dashboard'],
    scheduled: ['Schedule', 'Started automatically by this AutoSim’s schedule'],
    ci: ['CI pipeline', 'Started automatically by your CI pipeline'],
    api: ['API', 'Started through the Klavity API'],
  }
  function triggerCell(t) {
    var v = TRIGGER[t] || [t || '–', '']
    return '<td class="muted"' + (v[1] ? ' title="' + esc(v[1]) + '"' : '') + '>' + esc(v[0]) + '</td>'
  }
  function fmtDur(ms) { if (ms == null) return '…'; var s = Math.round(ms / 1000); return s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's' }
  function fmtWhen(ms) { try { return new Date(ms).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch (e) { return '' } }
  var pollTimer = null
  var openRuns = {}   // runId → true while its step list is expanded (kept across live refreshes)
  var openVideos = {} // runId → true while its inline recording player is open (kept across refreshes)
  var stepsHtml = {}  // runId → last rendered step list, re-used on live refreshes so the panel never blanks to "Loading steps…"
  var STEP_RESULT = { green: ['Passed', 'green'], amber: ['Fixed', 'draft'], red: ['Failed', 'red'], skip: ['Skipped', ''] }
  function credRef(v) {   // {{cred:karthik:password}} → "karthik's password" (references only, never secrets)
    return String(v || '').replace(/\{\{cred:([^:}]+):([^}]+)\}\}/g, function (_, n, f) { return '[' + n + "'s " + f + ']' })
  }
  function stepText(st) {
    var t = st.target ? '"' + st.target + '"' : 'the element', v = credRef(st.value)
    switch (st.action) {
      case 'navigate': return 'Open ' + v
      case 'click': return 'Click ' + t
      case 'type': return 'Type ' + (v ? '"' + v + '"' : '') + ' into ' + t
      case 'select': return 'Select "' + v + '" in ' + t
      case 'assert': return 'Check: ' + (st.checkpoint || v || t)
      case 'wait': return 'Wait ' + (v ? v + ' ms' : '')
      case 'waitForSelector': return 'Wait for ' + t
      case 'hover': return 'Hover ' + t
      case 'keyPress': return 'Press ' + v
      case 'clearField': return 'Clear ' + t
      case 'upload': return 'Upload ' + v + ' to ' + t
      case 'pauseForSecret': return 'Ask for ' + (v || 'a code')
      case 'callModule': return 'Run module ' + v
      default: return st.action + (v ? ' ' + v : '')
    }
  }
  async function drawRunSteps(tcBase, run) {
    var el = $('aspSteps_' + run.runId); if (!el) return
    var d
    try { d = await api('GET', tcBase + '/runs/' + encodeURIComponent(run.runId) + '/steps') } catch (e) { el.innerHTML = '<span class="muted">' + esc(e.message) + '</span>'; return }
    var done = run.status !== 'running' && run.status !== 'paused'
    // While the run is live, the first browser action without a verdict is the one being executed now.
    // (curIdx, not cur: `cur` is this module's current-project state.)
    var curIdx = -1
    if (!done) for (var i = 0; i < d.steps.length; i++) { if (!d.steps[i].verdict) { curIdx = i; break } }
    function pillFor(verdict, healed, current) {
      if (current) return run.status === 'paused' ? '<span class="asp-pill draft">Waiting for input</span>'
        : '<span class="asp-pill draft"><span class="asp-spin" aria-hidden="true"></span>Running</span>'
      var r = verdict ? (STEP_RESULT[verdict] || [verdict, '']) : (done ? ['Not reached', ''] : ['Pending', ''])
      if (verdict === 'green' && healed) r = ['Fixed', 'draft']
      return '<span class="asp-pill ' + r[1] + '">' + esc(r[0]) + '</span>'
    }
    function liClass(verdict, current) { return current ? ' class="is-current" aria-current="step"' : (!done && !verdict ? ' class="is-pending"' : '') }
    function actionLi(i) {
      var st = d.steps[i], current = i === curIdx
      return '<li' + liClass(st.verdict, current) + '>' + pillFor(st.verdict, st.healed, current) + ' <span>' + esc(stepText(st)) + '</span>' +
        (st.verdict === 'red' && st.diagnosis ? ' <span class="muted">(' + esc(String(st.diagnosis).replace(/_/g, ' ')) + ')</span>' : '') +
        // KD-3262: the recorded reason for the failure, so a failed step says why.
        (st.verdict === 'red' ? (st.message ? '<div class="asp-fail-msg" style="font-size:12px;color:var(--rose);margin-top:2px" title="' + esc(st.message) + '">' + esc(st.message) + '</div>' : '<div class="muted" style="font-size:12px;margin-top:2px">No reason was recorded for this failure.</div>') : '') + '</li>'
    }
    if (!d.steps.length) return putSteps(run, '<span class="muted">This AutoSim has no recorded steps.</span>')
    // KD-3155: recordings that know the test case's own steps list each of THOSE steps (as the user wrote them, judged by
    // its last browser action) with the browser actions that carried it out nested under it. Older recordings: flat list.
    var groups = d.userSteps && d.userSteps.length ? d.userSteps : null
    if (!groups) return putSteps(run, '<ol class="asp-steps">' + d.steps.map(function (_, i) { return actionLi(i) }).join('') + '</ol>')
    putSteps(run, '<ol class="asp-steps asp-usteps">' + groups.map(function (g) {
      var idx = g.actionIdx || []
      var current = idx.indexOf(curIdx) >= 0
      var note = g.failedActions > 0 && g.verdict && g.verdict !== 'red'
        ? ' <span class="muted" title="' + esc(g.failedActions + ' of this step\'s ' + g.actions + ' browser actions failed, but its final action passed, so the step reached its goal.') + '">(recovered)</span>'
        : (!idx.length && g.verdict ? ' <span class="muted" title="Nothing to replay for this step: it was done together with another step, or needs no browser action (the browser is closed automatically when the run ends).">(no browser action needed)</span>' : '')
      return '<li' + liClass(g.verdict, current) + '><div class="asp-ustep-head">' + pillFor(g.verdict, g.healed, current) +
        ' <span>' + esc(g.text || ('Step ' + g.n)) + '</span>' + note + '</div>' +
        // KD-3262: a failed step shows why it failed, from its first failed action.
        (g.verdict === 'red' ? (function () { var f = idx.map(function (i) { return d.steps[i] }).filter(function (a) { return a && a.verdict === 'red' && a.message })[0]; return f ? '<div class="asp-fail-msg" style="font-size:12px;color:var(--rose);margin:2px 0 0 26px">' + esc(f.message) + '</div>' : '' })() : '') +
        (idx.length ? '<ol class="asp-substeps">' + idx.map(actionLi).join('') + '</ol>' : '') + '</li>'
    }).join('') + '</ol>')
  }
  // Live refreshes re-render every few seconds: keep the last list so a redraw shows it instead of "Loading steps…",
  // and only touch the DOM when something actually changed (no flicker, spinner animation not restarted).
  function putSteps(run, html) {
    stepsHtml[run.runId] = html
    var el = $('aspSteps_' + run.runId); if (!el) return   // the row may have been redrawn while the request was in flight
    if (el._aspHtml !== html) { el.innerHTML = html; el._aspHtml = html }
  }

  async function renderTestCase(apId, tcId) {
    clearTimeout(pollTimer)
    await loadProject(apId)
    var tc = cur.testCases.find(function (t) { return t.id === tcId })
    if (!tc) { var e = new Error('This test case no longer exists.'); e.status = 404; throw e }
    var p = cur.project, P = encodeURIComponent(cur.projectId)
    crumbs([navLink({ asp: 'list' }, 'Modules'), navLink({ asp: p.id }, p.name), navLink({ asp: p.id, tab: 'test-cases' }, 'Test Cases'), '<span>' + esc(tc.name) + '</span>'])
    var auto = cur.trails.filter(function (t) { return t.testCaseId === tc.id })[0] || null
    var cred = credOf(tc)
    var tcBase = '/api/autosim-projects/' + encodeURIComponent(p.id) + '/test-cases/' + encodeURIComponent(tc.id)

    // ── the page, as the Figma lays it out ────────────────────────────────────────────────
    // Header, five measures, run history, then steps beside configuration.
    var runnerHtml = auto
      ? '<div class="md-panel td-card"><div class="td-card-h"><h3>AutoSim runner</h3>' +
        '<span class="asp-pill ' + esc(auto.status) + '">' + esc(auto.status) + '</span></div>' +
        '<p class="td-runner-p">Replays the recorded script without AI. Re-record if your app changes.</p>' +
        '<a class="td-btn td-btn-wide" href="' + esc(tcBase + '/script?project=' + P) + '" download' +
        ' title="Playwright script; also importable on another Klavity server">' + mbSvg(IC.download, 14) + 'Export script</a>' +
        (auto.status === 'draft' ? '<p class="td-runner-note">A draft runs on demand; activate it to run on a schedule and file findings.</p>' : '') +
        (auto.status === 'paused' ? '<p class="td-runner-note td-warn">Paused in AutoSims. Resume it there to run it.</p>' : '') +
        '</div>'
      : '<div class="md-panel td-card"><div class="td-card-h"><h3>AutoSim runner</h3>' +
        '<span class="asp-pill">None yet</span></div>' +
        '<p class="td-runner-p">Create AutoSim records these steps once and saves them as a script. Every run after that replays the script without AI.</p>' +
        '<button class="td-btn td-btn-wide td-btn-go" id="aspTcCreate">+ Create AutoSim</button>' +
        '<button class="td-btn td-btn-wide" id="aspImport" title="Use a script exported from Klavity (this or another server)">Import script</button></div>'

    $('aspMain').innerHTML =
      '<div class="head td-head"><div><h1>' + esc(tc.name) +
      ' <span class="asp-pill ' + esc(tc.status) + '">' + esc(tc.status) + '</span>' +
      (tc.requirementId ? ' <span class="asp-ai" style="vertical-align:middle" title="Created by AI from an uploaded requirements document">' + ui('spark', 11) + 'AI</span>' : '') + '</h1></div>' +
      '<div class="actions td-acts">' +
      (auto ? '<button class="td-btn td-btn-go" id="aspRun">' + mbSvg(IC.play, 12) + 'Run</button>' +
        '<button class="td-btn" id="aspRerecord">' + mbSvg(IC.rerun, 14) + 'Re-record</button>' +
        '<a class="td-btn" href="' + esc(tcBase + '/script?project=' + P) + '" download>' + mbSvg(IC.download, 14) + 'Export Script</a>' : '') +
      '<button class="td-btn" id="aspTcEdit">Edit</button>' +
      // The design shows four buttons. Everything else this page can do still has to be
      // reachable, so the rest goes behind one overflow rather than off the page.
      '<div class="tc-menu td-menu" data-tc-menu><button type="button" class="asp-ibtn tc-menu-btn" aria-haspopup="menu" aria-expanded="false" aria-label="More actions">' + mbSvg(IC.dots, 16) + '</button>' +
      '<div class="tc-menu-pop" role="menu" hidden>' +
      (auto && auto.status === 'draft' ? '<button type="button" role="menuitem" id="aspActivate">' + mbSvg(IC.check, 14) + 'Activate AutoSim</button>' : '') +
      (auto ? '<button type="button" role="menuitem" id="aspUnlink">' + mbSvg(IC.arrow, 14) + 'Remove AutoSim</button>' : '') +
      '<button type="button" role="menuitem" class="is-bad" id="aspTcDel">' + mbSvg(IC.trash, 14) + 'Delete test case</button>' +
      '</div></div></div></div>' +
      '<div class="td-well">' +
      '<div id="aspRuns"><div class="loading">Loading results…</div></div>' +
      '<div class="td-split">' +
      '<div class="md-panel td-card td-steps">' +
      '<div class="td-card-h"><h3>Execution steps</h3>' +
      '<span class="td-chip">' + plural(tcSteps(tc).length, 'step') + '</span>' +
      '<button type="button" class="td-btn td-btn-sm" id="aspCopySteps">' + mbSvg(IC.doc, 13) + 'Copy steps</button></div>' +
      tcStepsHtml(tc) + '</div>' +
      '<div class="td-side">' +
      '<div class="md-panel td-card"><div class="td-card-h"><h3>Test configuration</h3></div>' +
      tcConfigHtml(tc, cred) + '</div>' +
      runnerHtml + '</div></div>' +
      '<div id="aspVal"></div></div>'
    bindTcMenus()
    if ($('aspCopySteps')) $('aspCopySteps').onclick = function () {
      var b = this
      var text = tcSteps(tc).map(function (st, i) { return (i + 1) + '. ' + st }).join('\n')
      // Numbered on the way out: the list shows numbers, so a copy without them would not be
      // the same thing the user is looking at.
      navigator.clipboard.writeText(text).then(function () {
        b.classList.add('is-ok'); toast(plural(tcSteps(tc).length, 'step') + ' copied')
        setTimeout(function () { b.classList.remove('is-ok') }, 1200)
      }, function () { toast('Could not copy to the clipboard.', true) })
    }
    if ($('aspAddExpected')) $('aspAddExpected').onclick = function () { testCaseForm(tc) }
    $('aspTcEdit').onclick = function () { testCaseForm(tc) }
    $('aspTcDel').onclick = function () { deleteTestCaseConfirm(tc, function () { go({ asp: p.id, tab: 'test-cases' }) }) }
    $('aspTcGroup').onchange = async function () {
      var s = this; s.disabled = true
      try { await moveTestCase(tc, s.value); await renderTestCase(apId, tcId) } catch (e) { toast(e.message, true); s.disabled = false }
    }

    // F-01: the requirement this test case verifies + its validation history (actual vs expected).
    var tcReq = null
    api('GET', tcBase + '/validation').then(function (d) {
      tcReq = d.requirement
      if ($('aspTcReq')) $('aspTcReq').innerHTML = tcReq ? '<b>' + esc(tcReq.ref) + '</b> ' + esc(tcReq.title) + ' <span class="muted">· ' + esc(tcReq.docFilename) + (tcReq.section ? ' · ' + esc(tcReq.section) : '') + '</span>' : '<span class="muted">The requirements document was removed.</span>'
      if ($('aspVal') && d.validations.length) $('aspVal').innerHTML = '<h2 style="font:500 20px var(--display);margin-bottom:10px">Requirement validation</h2><div class="asp-card" style="margin-bottom:18px;padding:6px 18px">' + d.validations.map(valRow).join('') + '</div>'
    }).catch(function () { if ($('aspTcReq')) $('aspTcReq').innerHTML = '<span class="muted">Could not load.</span>' })

    // Record (first time) / re-record (replace) from this test case's own details — no wizard.
    async function record(btn, replace) {
      if (!tc.startUrl) { toast('Add a Start URL to this test case first.', true); testCaseForm(tc); return }
      if ((tc.description || '').trim().length < 10) { toast('Describe the execution steps (at least 10 characters) first.', true); testCaseForm(tc); return }
      if (tc.testAccountId && !cred) { toast('This test case\'s credentials no longer exist. Pick another login first.', true); testCaseForm(tc); return }
      var label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Starting…'
      try { openAutosimWizard(tc, objectiveFor(tc, tcReq)) }
      catch (e) { toast(e.message, true) }
      finally { btn.disabled = false; btn.innerHTML = label }
    }
    if ($('aspTcCreate')) $('aspTcCreate').onclick = function () { record(this, false) }

    // Import a script exported by Export script (this or another Klavity server). Only offered while the
    // test case has no AutoSim; to replace an existing one, Remove it first.
    if ($('aspImport')) $('aspImport').onclick = function () {
      var btn = this, input = document.createElement('input')
      input.type = 'file'; input.accept = '.ts,.js,text/plain'
      input.onchange = async function () {
        var f = input.files && input.files[0]; if (!f) return
        btn.disabled = true; btn.textContent = 'Importing…'
        try { await api('POST', tcBase + '/script', { script: await f.text() }); toast('Script imported'); renderTestCase(apId, tcId) }
        catch (e) { toast(e.message, true); btn.disabled = false; btn.textContent = 'Import script' }
      }
      input.click()
    }

    if (auto) {
      $('aspRun').onclick = async function () {
        // innerHTML, not textContent: the button holds a glyph, and setting its text would
        // drop the glyph and never bring it back.
        var b = this, was = b.innerHTML; b.disabled = true; b.textContent = 'Starting…'
        try {
          await api('POST', '/api/trails/' + encodeURIComponent(auto.id) + '/walk'); toast('Run started')
          // KD-3104: the run has started; don't hold the button on "Starting…" for the runs-list refetch (a 2nd round trip).
          drawRuns(tc, tcBase).catch(function () { /* drawRuns shows its own error in the list */ })
        }
        catch (e) { toast(e.status === 409 ? (e.message.indexOf('paused') >= 0 ? e.message : 'Another AutoSim run is in progress. Try again when it finishes.') : e.message, true) }
        finally { b.disabled = false; b.innerHTML = was }
      }
      $('aspRerecord').onclick = function () {
        var b = this
        confirmDanger('Re-record "' + tc.name + '"?',
          'The AI walks the current execution steps again and saves a new script. The current AutoSim is replaced only if the new recording succeeds. Past results are kept.',
          'Re-record', function () { return record(b, true) }, null, 'refresh-cw')   // KD-3275: a re-record is not a delete: refresh icon, not the trash can
      }
      if ($('aspActivate')) $('aspActivate').onclick = async function () {
        this.disabled = true
        try { await api('POST', '/api/trails/' + encodeURIComponent(auto.id) + '/approve'); toast('AutoSim activated'); renderTestCase(apId, tcId) }
        catch (e) { toast(e.message, true); this.disabled = false }
      }
      $('aspUnlink').onclick = function () {
        confirmDanger('Remove "' + auto.name + '" from this test case?', 'The AutoSim itself is not deleted. It stays in AutoSims, and this test case can record a new one.', 'Remove',
          async function () { await api('DELETE', tcBase + '/trails/' + encodeURIComponent(auto.id)); toast('AutoSim removed from test case'); renderTestCase(apId, tcId) })
      }
    }
    drawRuns(tc, tcBase)
  }

  // ── the test case detail page's own pieces ───────────────────────────────────────────────
  /** The execution steps as a list. The description is free text that people write numbered
   *  ("1. Log in…"), so the leading marker is stripped and the list supplies the number —
   *  otherwise every row would read "1. 1. Log in". Blank lines are not steps. */
  function tcSteps(tc) {
    return String((tc && tc.description) || '').split(/\r?\n/)
      .map(function (l) { return l.replace(/^\s*(?:\d+[.)]|[-*\u2022])\s*/, '').trim() })
      .filter(function (l) { return l.length > 0 })
  }
  function tcStepsHtml(tc) {
    var steps = tcSteps(tc)
    if (!steps.length) return '<div class="empty">No steps yet. Edit the test case to describe what the AutoSim should do.</div>'
    return '<ol class="td-steps-l">' + steps.map(function (st, i) {
      return '<li><span class="td-step-n">' + (i + 1) + '</span><span class="td-step-t">' + esc(st) + '</span></li>'
    }).join('') + '</ol>'
  }
  /** One label/value row of the configuration card. */
  function tcRow(label, value, cls) {
    return '<div class="td-row' + (cls ? ' ' + cls : '') + '"><span class="td-k">' + esc(label) + '</span>' +
      '<span class="td-v">' + value + '</span></div>'
  }
  function tcConfigHtml(tc, cred) {
    var out = tcRow('Start URL', tc.startUrl
      ? '<a href="' + esc(tc.startUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(tc.startUrl) + mbSvg(IC.ext, 12) + '</a>'
      : '<span class="td-warn">Not set</span>')
    out += tcRow('Credentials', cred
      ? '<b>' + esc(cred.name) + '</b><span class="td-sub">' + esc(cred.loginEmail) + '</span>'
      : (tc.testAccountId ? '<span class="td-bad">No longer available</span>' : '<span class="td-muted">None (runs without login)</span>'))
    out += tcRow('Group', '<select id="aspTcGroup" aria-label="Group"><option value="">Ungrouped</option>' +
      cur.groups.map(function (g) { return '<option value="' + esc(g.id) + '"' + (g.id === tc.groupId ? ' selected' : '') + '>' + esc(g.name) + '</option>' }).join('') + '</select>')
    out += tcRow('Parameters', tc.params && tc.params.length
      ? tc.params.map(function (pm) {
        return '<span class="td-param"><code>{{' + esc(pm.name) + '}}</code>' +
          '<span class="td-sub">' + esc(pm.type === 'constant' ? '= ' + pm.value : pm.value + ' (new each run)') + '</span></span>'
      }).join('')
      : '<span class="td-muted">None</span>')
    // Preconditions and the requirement are not in the Figma's card, but they hold real content
    // on this page today; dropping their columns must not drop the data with them.
    if (tc.preconditions) out += tcRow('Preconditions', '<span class="td-wrap">' + esc(tc.preconditions) + '</span>')
    out += tcRow('Expected result', tc.expectedResult
      ? '<span class="td-wrap">' + esc(tc.expectedResult) + '</span>'
      : '<button type="button" class="td-link" id="aspAddExpected">+ Add expected result</button>')
    if (tc.requirementId) out += tcRow('Requirement', '<span class="td-wrap" id="aspTcReq"><span class="td-muted">Loading…</span></span>')
    out += tcRow('Last updated', esc(fmtDate(tc.updatedAt)))
    return '<div class="td-rows">' + out + '</div>'
  }

  // Execution results: summary strip + one row per run. Polls while a run is in progress.
  // "12/12 executed" + "9 passed · 3 fixed · 3 failed · 1 needs review · 1 not run" (parts with 0 are left out).
  function runStepsSummary(r) {
    var executed = r.executed != null ? r.executed : (r.passed + r.healed + (r.review || 0) + r.failed)
    var notRun = r.notRun != null ? r.notRun : Math.max(0, r.steps - executed)
    var parts = []
    if (r.passed) parts.push(r.passed + ' passed')
    if (r.healed) parts.push(r.healed + ' fixed')
    if (r.failed) parts.push('<span style="color:var(--rose)">' + r.failed + ' failed</span>')
    if (r.review) parts.push(r.review + ' needs review')
    if (notRun) parts.push('<span class="muted">' + notRun + ' not run</span>')
    var tip = 'Executed ' + executed + ' of ' + r.steps + ' steps. Fixed = ran and passed after Klavity repaired a changed selector (counts as executed).'
    return '<span title="' + esc(tip) + '"><b>' + executed + '/' + r.steps + ' executed</b>' + (parts.length ? '<div class="muted" style="font-size:12px">' + parts.join(' · ') + '</div>' : '') + '</span>'
  }
  async function drawRuns(tc, tcBase) {
    clearTimeout(pollTimer)
    var self = function () { return drawRuns(tc, tcBase) }
    var box = $('aspRuns'); if (!box) return
    var runs
    try { runs = (await api('GET', tcBase + '/runs')).runs } catch (e) { box._aspTable = null; box.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return }
    if (!$('aspRuns') || box !== $('aspRuns')) return   // navigated away meanwhile
    if (!runs.length) { box._aspTable = null; box.innerHTML = '<div class="empty">No runs yet. Results of every run appear here.</div>'; return }
    runs.forEach(function (r) { if ((r.status === 'running' || r.status === 'paused') && openRuns[r.runId] === undefined) openRuns[r.runId] = true })
    var done = runs.filter(function (r) { return r.status === 'green' || r.status === 'amber' || r.status === 'red' })
    var passed = done.filter(function (r) { return r.status !== 'red' }).length
    var last = runs[0]
    var P = encodeURIComponent(cur.projectId)
    var STEPS_SLOT = '\u0000steps\u0000'   // stands in for each open step list; filled from stepsHtml below
    var tableHtml =
      // Five measures, one card each, as the design has them — not five figures in one box.
      '<div class="td-kpis">' +
      tdKpi(runs.length, 'Runs') + tdKpi(passed, 'Passed') + tdKpi(done.length - passed, 'Failed') +
      tdKpi(done.length ? Math.round(passed * 100 / done.length) + '%' : '–', 'Pass rate') +
      tdKpi((RESULT[last.status] || [last.status])[0], 'Last result') + '</div>' +
      '<div class="md-panel td-card td-hist"><div class="table-wrap"><table><thead><tr><th>When</th><th>Result</th><th>Steps</th><th>Duration</th><th>Mode</th><th title="How the run started: by you, its schedule, your CI pipeline or the API">Started by</th><th class="tc-actions-h">Actions</th></tr></thead><tbody>' +
      runs.map(function (r) {
        var res = RESULT[r.status] || [r.status, '']
        // Agreed formula: executed / total steps. Every executed step is in exactly one bucket — passed, fixed
        // (self-healed, then passed), needs review, failed — so the breakdown always adds up to "executed".
        var steps = r.steps ? runStepsSummary(r) : '<span class="muted">–</span>'
        var mode = r.aiCalls === 0 ? 'Script replay' : 'Replay + AI fixes (' + r.aiCalls + ')'
        // from= lets the report page offer "Back to test case" (it only accepts a /dashboard path).
        var reportHref = '/autosims/walk/' + esc(encodeURIComponent(r.runId)) + '?project=' + P + '&from=' + encodeURIComponent(urlFor({ asp: cur.project.id, tc: tc.id }))
        return '<tr><td>' + esc(fmtWhen(r.startedAt)) + (r.current ? '' : '<div class="muted">previous recording</div>') + '</td>' +
          '<td><span class="asp-pill ' + res[1] + '">' + esc(res[0]) + '</span>' + (r.findings ? '<div class="muted">' + plural(r.findings, 'finding') + '</div>' : '') +
          // Why it failed (e.g. the browser never connected, so every step is "Not reached").
          (r.status === 'red' && r.reason ? '<div class="muted" style="font-size:12px;max-width:320px;white-space:normal" title="' + esc(r.reason) + '">' + esc(r.reason.length > 160 ? r.reason.slice(0, 160) + '…' : r.reason) + '</div>' : '') + '</td>' +
          '<td>' + steps + '</td><td>' + esc(fmtDur(r.durationMs)) + '</td><td class="muted">' + esc(mode) + '</td>' + triggerCell(r.trigger) +
          '<td><div class="actions"><button class="btn btn-ghost btn-sm" data-steps="' + esc(r.runId) + '" aria-expanded="' + !!openRuns[r.runId] + '">' + (openRuns[r.runId] ? 'Hide steps' : 'Steps') + '</button>' +
          // KD-3155: the "Report" link is hidden on the test case page (Steps + PDF cover a run here).
          // Replay = watch what the run did. A saved video plays INLINE under the row (toggle). While the video is still being encoded (it is saved after the run finishes) the row
          // says so and the table keeps refreshing; one that could not be saved says so. A run with only a session replay (no video) links to the report's replay section.
          (r.recordingStatus === 'ready' ? '<button class="btn btn-ghost btn-sm" data-replay-toggle="' + esc(r.runId) + '" aria-expanded="' + !!openVideos[r.runId] + '">' + (openVideos[r.runId] ? 'Hide replay' : 'Replay') + '</button>' : '') +
          (r.recordingStatus === 'processing' ? '<span class="asp-pill draft" data-recording-processing="' + esc(r.runId) + '" title="The run is finished; its video is still being prepared. This updates by itself.">Processing recording…</span>' : '') +
          (r.recordingStatus === 'failed' ? '<span class="muted" data-recording-failed="' + esc(r.runId) + '" title="The run finished but its video could not be saved.">Recording unavailable</span>' : '') +
          ((r.hasReplay && r.recordingStatus !== 'ready' && r.recordingStatus !== 'processing') ? '<a class="btn btn-ghost btn-sm" data-replay-link="' + esc(r.runId) + '" href="' + reportHref + '#replaySection">Replay</a>' : '') +
          (r.durationMs != null ? '<a class="btn btn-ghost btn-sm" href="/api/trails/walks/' + esc(encodeURIComponent(r.runId)) + '/report.pdf?project=' + P + '" target="_blank" rel="noopener">PDF</a>' : '') +
          '</div></td></tr>' +
          (openRuns[r.runId] ? '<tr class="asp-steps-row"><td colspan="7"><div id="aspSteps_' + esc(r.runId) + '" class="muted">' + STEPS_SLOT + '</div></td></tr>' : '') +
          (r.recordingStatus === 'ready' && openVideos[r.runId] ? recordingRow(r, P) : '')
      }).join('') + '</tbody></table></div></div>'
    // Live polling: rebuild the table only when its content changed (the step lists are compared separately in
    // drawRunSteps). Replacing identical markup every 3s made the whole results area flicker during a run.
    if (box._aspTable !== tableHtml) {
      var i = 0, openIds = runs.filter(function (r) { return openRuns[r.runId] }).map(function (r) { return r.runId })
      box.innerHTML = tableHtml.split(STEPS_SLOT).map(function (part, k) {
        if (k === 0) return part
        var id = openIds[i++]
        return (stepsHtml[id] || 'Loading steps…') + part
      }).join('')
      box._aspTable = tableHtml
      openIds.forEach(function (id) { var el = $('aspSteps_' + id); if (el && stepsHtml[id]) el._aspHtml = stepsHtml[id] })
      box.querySelectorAll('[data-steps]').forEach(function (b) {
        b.onclick = function () { var id = b.getAttribute('data-steps'); openRuns[id] = !openRuns[id]; self() }
      })
      box.querySelectorAll('[data-replay-toggle]').forEach(function (b) {
        b.onclick = function () { var id = b.getAttribute('data-replay-toggle'); openVideos[id] = !openVideos[id]; self() }
      })
      // a recording that cannot be decoded inline is never a dead frame: say so, the Download link stays
      box.querySelectorAll('video[data-run-video]').forEach(function (v) {
        v.addEventListener('error', function () { var m = v.parentNode.querySelector('[data-video-error]'); if (m) m.style.display = '' })
      })
    }
    runs.forEach(function (r) { if (openRuns[r.runId]) drawRunSteps(tcBase, r) })
    // keep refreshing while a run is live OR a finished run's video is still being prepared
    if (runs.some(function (r) { return r.status === 'running' || r.status === 'paused' || r.recordingStatus === 'processing' })) {
      pollTimer = setTimeout(function tick() {
        if ($('aspRuns') !== box) return
        // a redraw would rebuild the table and restart a video that is being watched: wait until it stops
        var playing = [].some.call(box.querySelectorAll('video[data-run-video]'), function (v) { return !v.paused && !v.ended })
        if (playing) { pollTimer = setTimeout(tick, 3000); return }
        drawRuns(tc, tcBase)
      }, 3000)
    }
  }
  // KD-3277: a readable download name, e.g. "PX4 TEST-14122026 1420.webm". Characters Windows forbids are replaced; falls back to the run id.
  function recordingFileName(name, whenMs, runId) {
    var base = String(name || '').replace(/[\\\/:*?"<>|\x00-\x1f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || ('walk-' + runId)
    if (!whenMs) return base + '.webm'
    var d = new Date(whenMs), p = function (n) { return (n < 10 ? '0' : '') + n }
    return base + '-' + p(d.getDate()) + p(d.getMonth() + 1) + d.getFullYear() + p(d.getHours()) + p(d.getMinutes()) + '.webm'
  }
  // The inline recording player shown under a run row (the same endpoint the report page plays).
  function recordingRow(r, P) {
    var src = '/api/trails/walks/' + encodeURIComponent(r.runId) + '/recording/video?project=' + P
    return '<tr class="asp-video-row"><td colspan="7"><div class="asp-video" style="padding:6px 0">' +
      '<video data-run-video="' + esc(r.runId) + '" controls preload="metadata" playsinline src="' + esc(src) + '" style="width:100%;max-width:880px;max-height:70vh;border-radius:12px;background:#111;display:block"></video>' +
      '<div class="muted" data-video-error style="display:none;color:var(--rose);margin-top:6px">This recording couldn’t play here. Download it to view.</div>' +
      '<div style="margin-top:6px"><a class="btn btn-ghost btn-sm" href="' + esc(src) + '" download>Download recording</a></div>' +
      '</div></td></tr>'
  }

  // ── Requirement validation helpers (F-01) ─────────────────────────────────────
  // Extracted test cases keep their requirement link + validation history (actual vs expected, evidence),
  // shown on the test case page. There is no separate Requirements tab: everything lives under Test Cases.
  var VAL = {
    passed: ['Passed', 'green'], failed: ['Failed', 'red'], blocked: ['Blocked', 'paused'], error: ['Error', 'paused'],
    partial: ['Partly passed', 'paused'], not_run: ['Not run', ''], no_tests: ['No test cases', ''],
    queued: ['Queued', ''], running: ['Running…', 'draft'], cancelled: ['Cancelled', ''],
  }
  function valPill(st) { var v = VAL[st] || [st, '']; return '<span class="asp-pill ' + v[1] + '">' + esc(v[0]) + '</span>' }
  function withProj(url) { var p = pid(); return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'project=' + encodeURIComponent(p) }
  function fmtWhenShort(ms) { try { return ms ? new Date(Number(ms)).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '' } catch (e) { return '' } }
  // Evidence links stored on a validation (screenshots, verification report, PDF).
  function evidenceLinks(ev) {
    if (!ev) return ''
    var out = []
      ; (ev.screenshots || []).forEach(function (s, i) { out.push('<a href="' + esc(withProj(s.url)) + '" target="_blank" rel="noopener">Screenshot ' + (i + 1) + '</a>') })
    if (ev.reportUrl) out.push('<a href="' + esc(withProj(ev.reportUrl)) + '" target="_blank" rel="noopener">Run report</a>')
    if (ev.pdfUrl) out.push('<a href="' + esc(withProj(ev.pdfUrl)) + '" target="_blank" rel="noopener">PDF</a>')
    return out.length ? '<div class="asp-ev">Evidence: ' + out.join(' · ') + '</div>' : ''
  }
  // One validation result (a requirement-run item).
  function valRow(v) {
    return '<div class="asp-val">' + valPill(v.status) +
      ' <span class="muted">' + esc(fmtWhenShort(v.finishedAt || v.startedAt)) + (v.mode ? ' · ' + (v.mode === 'record' ? 'recorded' : 'replayed') : '') + '</span>' +
      (v.expectedResult ? '<div><b>Expected:</b> ' + esc(v.expectedResult) + '</div>' : '') +
      (v.observed ? '<div><b>Observed:</b> ' + esc(v.observed) + '</div>' : '') +
      (v.reason ? '<div class="muted">' + esc(v.reason) + '</div>' : '') + evidenceLinks(v.evidence) + '</div>'
  }
  // Objective handed to the AutoSim when recording (mirrors lib/requirement-runs.ts buildObjective).
  function objectiveFor(tc, req) {
    var parts = [String(tc.description || '').trim()]
    if ((tc.preconditions || '').trim()) parts.push('Preconditions (make sure these hold before you start): ' + tc.preconditions.trim())
    if ((tc.expectedResult || '').trim()) parts.push('Expected result (before finishing, confirm this is actually shown/true in the application): ' + tc.expectedResult.trim())
    if (req) parts.push('This checks requirement ' + req.ref + ': ' + req.title)
    return parts.filter(Boolean).join('\n\n')
  }
  function reqBase() { return '/api/autosim-projects/' + encodeURIComponent(cur.project.id) }

  // Project "Common setup steps" (e.g. PX4: log in → security code → choose company → wait for dashboard) go in
  // FRONT of a test case's own steps, renumbered as one list. Idempotent: never added twice.
  function stepLines(s) { return String(s || '').split(/\r?\n/).map(function (l) { return l.trim().replace(/^\d+\s*[.)]\s*/, '') }).filter(Boolean) }
  function hasSetupSteps(setup, steps) {
    var a = stepLines(setup), b = stepLines(steps)
    if (!a.length || b.length < a.length) return false
    var norm = function (l) { return l.toLowerCase().replace(/\s+/g, ' ') }
    return a.every(function (l, i) { return norm(l) === norm(b[i]) })
  }
  function withSetupSteps(setup, steps) {
    if (!stepLines(setup).length || hasSetupSteps(setup, steps)) return String(steps || '').trim()
    return stepLines(setup).concat(stepLines(steps)).map(function (l, i) { return (i + 1) + '. ' + l }).join('\n')
  }


  // ── Upload & Extract ──────────────────────────────────────────────────────────
  // Test Cases tab → "Upload & Extract": upload a requirements document → the server extracts test
  // scenarios (POST …/extract, saves nothing) → review/select them → "Run Tests" opens "Complete details"
  // where each scenario is shown PRE-FILLED (name, execution steps, start URL) and the user fills only what
  // the document lacked (start URL, credentials, group) → the test cases are created via the normal API.
  // Like New AutoSim, the dialog never closes on a backdrop click — only via ✕ / Cancel (with a warning
  // once extracted work would be lost).
  var UX_MAX = 25 * 1024 * 1024
  var UX_EXT = /\.(pdf|docx|txt|md)$/i
  var ux = null
  function uxOpen() {
    ensureUx()
    ux = { step: 'upload', files: [], docs: [], err: '', selected: {}, open: {}, edits: {}, shared: null, progress: 0 }
    $('aspUxBg').classList.add('show')
    document.body.style.overflow = 'hidden'   // #539: lock background scroll behind the backdrop
    uxDraw()
  }
  function ensureUx() {
    if ($('aspUxBg')) return
    var bg = document.createElement('div')
    bg.className = 'modal-bg'; bg.id = 'aspUxBg'
    bg.innerHTML = '<div class="modal asp-ux" role="dialog" aria-modal="true" aria-labelledby="aspUxTitle"><div id="aspUxBody"></div></div>'
    document.body.appendChild(bg)
    var body = $('aspUxBody')
    body.addEventListener('click', function (e) {
      var t = e.target.closest('[data-ux]'); if (!t || t.disabled) return
      uxAction(t.getAttribute('data-ux'), t)
    })
    body.addEventListener('change', function (e) {
      var t = e.target
      if (t.id === 'uxFile') { uxPick(t.files); t.value = ''; return }
      if (t.hasAttribute('data-ux-sel')) { ux.selected[t.getAttribute('data-ux-sel')] = t.checked; uxSyncSel(); return }
      if (t.id === 'uxAllReady') {
        uxScenarios().forEach(function (s) { ux.selected[s.id] = t.checked })
        body.querySelectorAll('[data-ux-sel]').forEach(function (cb) { cb.checked = !!ux.selected[cb.getAttribute('data-ux-sel')] })
        uxSyncSel(); return
      }
      if (t.name === 'uxExec' || t.name === 'uxApp' || t.id === 'uxCred' || t.id === 'uxGroup' || t.id === 'uxStatus') uxReadShared()
      if (t.id === 'uxGroup') {
        var adding = t.value === WIZ_NEW_GROUP; $('uxNewGroupWrap').style.display = adding ? '' : 'none'
        if (adding) $('uxNewGroup').focus()
      }
      if (t.name === 'uxExec' || t.name === 'uxApp') uxDraw()
    })
    body.addEventListener('input', function (e) {
      var t = e.target, id = t.getAttribute('data-ux-id')
      if (id) {
        ux.edits[id] = ux.edits[id] || {}; ux.edits[id][t.getAttribute('data-ux-f')] = t.value
        uxSyncRow(id)
      }
      else if (t.id === 'uxUrl' || t.id === 'uxNewGroup') uxReadShared()
    })
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && bg.classList.contains('show')) uxRequestClose() })
  }
  async function uxRequestClose() {
    if (!ux || ux.step === 'creating') return   // creation finishes on its own in a few seconds
    // KD: Cancel/X during 'extracting' closed (and aborted the in-flight request) immediately, no
    // confirmation — easy to hit by accident mid-analysis and lose the wait with no warning. Mirrors the
    // 'review'/… confirm below (same confirmDanger, same "stop or keep going" shape), just worded for a
    // request that's still running rather than a result that's already back.
    if (ux.step === 'extracting') {
      var mineEx = ux
      return confirmDanger('Stop extracting requirements?', 'The document is still being analysed. Closing now cancels the extraction — you would need to upload and extract again.', 'Stop extracting',
        function () { if (ux === mineEx) uxClose() }, 'Keep waiting')
    }
    // Extraction already saved this document's requirements + scenarios to the DB — closing here loses
    // nothing, it just parks the document under Drafts, resumable via uxResumeDraft() on this same screen.
    if (ux.docs.length && ['review', 'scenarios', 'details'].indexOf(ux.step) >= 0) {
      uxClose()
      toast('Saved as a draft — continue it anytime from Drafts.')
      if (cur) renderProject(cur.project.id, currentTab())
      return
    }
    uxClose()
  }
  function uxClose() {
    if (ux) { if (ux.ctrl) try { ux.ctrl.abort() } catch (e) { } clearInterval(ux.timer); ux.docs.forEach(function (d) { if (d.srcUrl) URL.revokeObjectURL(d.srcUrl) }) }
    var touched = ux && ux.created && ux.created.length
    ux = null
    var bg = $('aspUxBg'); if (bg) bg.classList.remove('show')
    document.body.style.overflow = ''   // #539: restore background scroll
    if (!touched || !cur) return
    // The new test cases (and their run results) are listed under Test Cases.
    if (normTab(currentTab()) === WORK_TAB) refreshTab(WORK_TAB); else go({ asp: cur.project.id, tab: WORK_TAB })
  }
  function currentTab() { var t = document.querySelector('#aspMain .asp-tab[aria-selected="true"]'); return t ? t.dataset.tab : 'test-cases' }
  // Selection changed on "Review Test Scenarios": update the Run button + "Run N ready" box in place
  // (a full redraw would jump the scenario list back to the top).
  function uxSyncSel() {
    var n = uxSel().length, run = document.querySelector('#aspUxBody [data-ux="run"]'), all = $('uxAllReady')
    if (run) { run.disabled = !n; run.textContent = n ? uxAddLabel(n) : 'Select test cases' }
    var total = uxScenarios().length
    if (all) { all.checked = total > 0 && n === total; all.indeterminate = n > 0 && n < total }
  }
  // Editing a test case on the review step: update its title + "Needs Info" pill in place (no redraw,
  // so the textarea keeps focus and the list keeps its scroll position).
  function uxSyncRow(id) {
    var s = uxScenarios().filter(function (x) { return x.id === id })[0]; if (!s) return
    var row = document.querySelector('#aspUxBody [data-ux-row="' + id + '"]'); if (!row) return
    var rt = row.querySelector('.ux-rt'); if (rt) rt.textContent = uxVal(s, 'title')
    var pill = row.querySelector('.ux-pill'); if (pill) pill.outerHTML = uxPill(s)
    var miss = row.querySelector('.ux-miss'), m = uxMissing(s)
    if (miss) { miss.style.display = m.length ? '' : 'none'; var sp = miss.querySelector('span'); if (sp) sp.textContent = 'Still missing: ' + m.join(', ') + '. Add it to the steps or the expected result below.' }
    var allLbl = $('uxAllCount'); if (allLbl) allLbl.textContent = uxAllLabel()
  }
  // PX4 apps need the same first steps in every test case (log in, security code, choose the company,
  // wait for the dashboard). Added only when the user says the application is PX4.
  var PX4_SETUP = '1. Log in to the application with the attached credentials\n2. Security code: 147852\n3. Choose "PX4 Softwaress" company\n4. Wait until the dashboard page is visible.'
  // What the document left out that the Start URL step already asks for (start URL, login/credentials,
  // PX4 security code/company) is NOT "needs info" — only what the user must still write in.
  var UX_COVERED = /(url|link|web ?address|website|credential|log ?in|sign ?in|user ?name|email|password|account|security code|otp|one[- ]time|company|environment)/i
  // KD: status is frozen to what the model extracted — editing a test case (even filling in the exact
  // missing value) does NOT flip "Needs Info" to "Ready" here, because there is no real check that the
  // edit actually supplies valid data. We don't want one character in the steps/preconditions box
  // silently clearing the whole missing list (which is what blindly trusting any edit used to do). The
  // real check happens when the test case is actually run in AutoSim; this pill is only a heads-up to
  // open and review it before adding, not a verdict on the edit's correctness.
  function uxMissing(s) {
    var m = (s.missing || []).filter(function (x) { return !UX_COVERED.test(x) && !/expected/i.test(x) })
    if (!(s.expectedResult || '').trim()) m.push('expected result')
    return m
  }
  function uxReady(s) { return !uxMissing(s).length }
  function uxPill(s) {
    var m = uxMissing(s)
    return m.length ? '<span class="ux-pill warn" title="Missing: ' + esc(m.join(', ')) + '">Needs Info</span>' : '<span class="ux-pill ok">Ready</span>'
  }
  function uxAllLabel() {
    var sc = uxScenarios(), need = sc.filter(function (s) { return !uxReady(s) }).length
    return 'Select all ' + plural(sc.length, 'test case') + (need ? ' (' + need + ' need info: open one to fill it in)' : '')
  }
  // Button label for adding the selected test cases: 'Add 22 Test Cases' / 'Add 1 Test Case'.
  function uxAddLabel(n) { return 'Add ' + n + ' Test Case' + (n === 1 ? '' : 's') }
  // Flattens every extracted document's scenarios into one list, tagging each with the doc it came
  // from (_docId) so uxCreate() can later group the selection back by document for the create calls.
  function uxScenarios() {
    return ux.docs.reduce(function (acc, d) {
      (d.result.scenarios || []).forEach(function (s) { s._docId = d.docId })
      return acc.concat(d.result.scenarios || [])
    }, [])
  }
  // First non-empty Start URL found among the extracted documents (used to pre-fill the details step).
  function uxStartUrl() {
    for (var i = 0; i < ux.docs.length; i++) { if (ux.docs[i].result.startUrl) return ux.docs[i].result.startUrl }
    return ''
  }
  // "a.docx", "a.docx and b.docx", "a.docx, b.docx, and c.docx", or "N uploaded documents" beyond that.
  function uxFileNamesLabel() {
    var names = ux.docs.map(function (d) { return d.fileName })
    if (names.length <= 1) return names[0] || ''
    if (names.length === 2) return names.join(' and ')
    if (names.length === 3) return names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1]
    return names.length + ' uploaded documents'
  }
  function uxSel() { return uxScenarios().filter(function (s) { return ux.selected[s.id] }) }
  function uxVal(s, f) {
    var e = ux.edits[s.id]
    if (e && f in e) return e[f]
    return ({ title: s.title, steps: s.steps, pre: s.preconditions || '', exp: s.expectedResult || '', url: s.startUrl || '' })[f] || ''
  }
  // Accepts a FileList/array from the input's change event or a drop — one or many files at once —
  // and queues every valid one (skipping dupes already queued). Invalid files are reported but don't
  // block the valid ones from being added.
  function uxPick(list) {
    ux.err = ''
    var files = list ? Array.prototype.slice.call(list) : []
    if (!files.length) return uxDraw()
    var bad = []
    files.forEach(function (f) {
      if (!UX_EXT.test(f.name)) bad.push(f.name + ': upload a PDF, DOCX, TXT or MD file')
      else if (f.size > UX_MAX) bad.push(f.name + ': larger than 25 MB')
      else if (!f.size) bad.push(f.name + ': empty file')
      else if (ux.files.some(function (x) { return x.name === f.name && x.size === f.size })) bad.push(f.name + ': already added')
      else ux.files.push(f)
    })
    if (bad.length) ux.err = bad.join('; ')
    uxDraw()
  }
  function uxReadShared() {
    var exec = document.querySelector('input[name="uxExec"]:checked'), app = document.querySelector('input[name="uxApp"]:checked')
    // Not on the details step (e.g. "Try Again" after a lost connection): keep the choices already made there.
    if (ux.shared && !$('uxGroup')) return
    ux.shared = {
      app: app ? app.value : (ux.shared && ux.shared.app) || '',   // required: no default
      url: $('uxUrl') ? $('uxUrl').value.trim() : (ux.shared && ux.shared.url) || '',
      exec: exec ? exec.value : 'none',
      cred: $('uxCred') ? $('uxCred').value : '',
      group: $('uxGroup') ? $('uxGroup').value : '',
      newGroup: $('uxNewGroup') ? $('uxNewGroup').value.trim() : '',
      status: $('uxStatus') ? $('uxStatus').value : 'active',
      setup: cur.project.setupSteps || PX4_SETUP,   // PX4 steps (not shown to the user)
    }
  }
  // The progress bar deliberately eases to 90% and waits there for the server's answer, so a request
  // that never comes back looks exactly like a frozen UI. The server now gives up on a stalled analysis
  // on its own; this is the belt-and-braces bound for the case where the answer never reaches us at all
  // (dropped connection, sleeping laptop, a proxy quietly closing the socket). Kept above the server's
  // own limit so its clearer, more specific message wins whenever it is the one that fires.
  var UX_EXTRACT_TIMEOUT_MS = 330000
  // Share of a file's band given to its upload — the one stretch whose progress is really measurable.
  // PROPORTIONAL to how much there is to send: a 1 KB text file goes out in a single packet, so handing it
  // a flat quarter of the bar made the bar jump 0 → 25% the instant the request left and then sit there.
  // A document big enough for the upload to actually take time still earns the full share.
  var UX_UPLOAD_PCT = 25, UX_UPLOAD_FULL_BYTES = 4 * 1024 * 1024
  function uxUploadShare(bytes) { return Math.min(UX_UPLOAD_PCT, UX_UPLOAD_PCT * (Number(bytes) || 0) / UX_UPLOAD_FULL_BYTES) }
  // The analysis stretch. It used to ease to 90 in ~32s and STOP there, which with a single document is
  // the whole bar frozen on 90 for the rest of the wait — reported over and over as "stuck at 90%".
  // Now: ease to 90 over ~59s, then keep creeping a point every 3s up to 99. The bar is never still
  // while work is outstanding, and 99 is never passed — reaching 100 means the answer actually arrived.
  var UX_EASE_TO = 90, UX_CREEP_CAP = 99, UX_CREEP_MS = 3000
  // Which phase the bar is in, for the line above it. Read by both the initial render and uxPaint().
  function uxPhaseLabel() {
    if (!ux) return 'Analyzing document…'
    var total = (ux.files && ux.files.length) || 1
    var which = total > 1 ? ' ' + Math.min((ux.fileIdx || 0) + 1, total) + ' of ' + total : ''
    return (ux.uploaded ? 'Analyzing' : 'Uploading') + ' document' + which + '…'
  }
  var UX_SLOW_MSG = 'This document is taking longer than expected to analyse. Try again, or split it into smaller documents.'
  function uxExtractSignal(cancelSignal) {
    try {
      if (AbortSignal.any && AbortSignal.timeout) return AbortSignal.any([cancelSignal, AbortSignal.timeout(UX_EXTRACT_TIMEOUT_MS)])
    } catch (e) { /* older browser: fall back to cancel-only, exactly as before */ }
    return cancelSignal
  }
  // POSTs the file over XHR rather than fetch(), for one reason: fetch cannot report how many bytes have
  // actually gone out, and the upload is the one part of this wait whose progress is genuinely knowable.
  // onProgress receives a real 0..1 fraction of bytes sent. Rejects with the abort signal's own reason, so
  // the caller still tells a user cancel (AbortError) from the timeout backstop (TimeoutError) exactly as
  // it did with fetch. Resolves with the response either way — HTTP errors are the caller's to read.
  function uxUpload(url, fd, signal, onProgress) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest(), done = false
      function fail(e) { if (!done) { done = true; reject(e) } }
      if (signal && signal.aborted) return fail(signal.reason || new Error('aborted'))
      xhr.open('POST', url)
      xhr.withCredentials = true   // same as fetch's credentials: 'include'
      if (xhr.upload) {
        xhr.upload.onprogress = function (e) { if (e && e.lengthComputable && e.total) onProgress(e.loaded / e.total) }
        // Every byte is out; from here the wait is the server's analysis, which reports nothing.
        xhr.upload.onload = function () { onProgress(1) }
      } else { onProgress(1) }   // no upload events to be had: treat the send as done so the bar moves on
      xhr.onload = function () {
        if (done) return
        done = true
        var d = {}
        try { d = JSON.parse(xhr.responseText || '{}') } catch (e) { /* non-JSON body: leave it empty */ }
        resolve({ status: xhr.status, ok: xhr.status >= 200 && xhr.status < 300, data: d })
      }
      xhr.onerror = function () { fail(new Error('Network error')) }
      xhr.onabort = function () { fail((signal && signal.reason) || new Error('aborted')) }
      if (signal) signal.addEventListener('abort', function () { try { xhr.abort() } catch (e) { } })
      // No Content-Type header: the browser must set it, so the multipart boundary is correct.
      xhr.send(fd)
    })
  }
  // Extracts every queued file in turn (one /extract call per file — the server's extraction and the
  // test-case-creation endpoint are both scoped to a single document). A file that fails doesn't stop
  // the rest; its error is collected and shown once review is reached (or, if every file failed, the
  // user stays on "Document Uploaded" to retry). Scenario/requirement ids get a "N." prefix per source
  // file whenever more than one document is involved, so two documents' "TS-001" never collide once
  // their scenarios are merged into one selection/edit list below.
  async function uxExtract() {
    ux.step = 'extracting'; ux.err = ''; ux.progress = 0; ux.docs = []
    var mine = ux, p = pid(), total = ux.files.length, failed = []
    // Two of the three things this bar could show are genuinely knowable, and both are now used:
    // every file owns an equal band of the bar (finishing one is REAL progress — bytes of the job done),
    // and inside a band the upload share is the REAL fraction of bytes sent. Only the middle part — the
    // server's analysis, which reports nothing at all until it answers — is still eased, and it is the
    // only part that is. ux.filePct is position within the current file, 0..100.
    ux.fileIdx = 0; ux.filePct = 0; ux.creepAt = 0; ux.upShare = 0; ux.uploaded = false; ux.ana = 0
    function uxPaint() {
      if (!ux || ux !== mine) return
      var band = 100 / total
      ux.progress = Math.min(100, ux.fileIdx * band + (ux.filePct / 100) * band)
      var bar = $('uxBar'), pct = $('uxPct'), ph = $('uxPhase')
      if (bar) bar.style.width = ux.progress + '%'
      if (pct) pct.textContent = Math.round(ux.progress) + '%'
      if (ph) ph.textContent = uxPhaseLabel()
    }
    uxDraw()
    // Only the analysis stretch is animated, over the CURRENT file's band — normalized per file, so the
    // pace is the same whether one document was queued or five. Two phases, and the second is the point:
    //   ease   25 → 90 over ~59s (same 6:1 curve as before, retuned from 0.031/0.186, which got there in 32s)
    //   creep  90 → 99, one point every 3s, so the bar KEEPS MOVING while the server is still thinking
    // It is still a timer, not a measurement — the analysis is one model call that reports nothing until it
    // answers. 99 is the hard stop: only the answer arriving takes it to 100.
    ux.timer = setInterval(function () {
      if (!ux || ux !== mine || ux.step !== 'extracting') return
      if (!ux.uploaded) return   // still uploading — that stretch is a real measurement
      if (ux.ana < 1) {
        // Eased on a NORMALIZED 0..1 track and then mapped onto whatever is left between the upload share
        // and 90, so the analysis stretch always takes ~59s whether the upload claimed 0% or the full 25%.
        ux.ana = Math.min(1, ux.ana + (1 - ux.ana) * 0.0241 + 0.001446)
        ux.filePct = Math.max(ux.filePct, ux.upShare + ux.ana * (UX_EASE_TO - ux.upShare))
      } else if (ux.filePct < UX_CREEP_CAP) {
        var now = Date.now()
        if (!ux.creepAt) ux.creepAt = now
        if (now - ux.creepAt < UX_CREEP_MS) return          // not due yet; nothing to repaint
        ux.filePct = Math.min(UX_CREEP_CAP, ux.filePct + 1)
        // Advance by exactly one interval rather than to `now`, so the steps cannot drift later and later.
        ux.creepAt += UX_CREEP_MS
      } else return                                          // parked at 99 until the answer lands
      uxPaint()
      // 500ms, so UX_CREEP_MS (3000) divides the tick exactly and a creep step lands on the 3s mark.
    }, 500)
    ux.ctrl = new AbortController()
    for (var i = 0; i < total; i++) {
      var f = ux.files[i]
      ux.upShare = uxUploadShare(f.size); ux.uploaded = false; ux.ana = 0; ux.creepAt = 0
      try {
        var fd = new FormData()
        fd.append('file', f, f.name)
        var r = await uxUpload('/api/autosim-projects/' + encodeURIComponent(cur.project.id) + '/extract' + (p ? '?project=' + encodeURIComponent(p) : ''),
          fd, uxExtractSignal(ux.ctrl.signal), function (frac) {
            // Real bytes-sent fraction, mapped into this file's upload share. Monotonic: never walks back.
            if (ux !== mine) return
            ux.filePct = Math.max(ux.filePct, frac * ux.upShare)
            if (frac >= 1) ux.uploaded = true   // every byte is out; the analysis ease takes over
            uxPaint()
          })
        if (ux !== mine) return
        if (r.status === 401) { location.href = '/login'; return }
        var d = r.data
        if (!r.ok) { failed.push(f.name + ': ' + (d.error || ('Extraction failed (' + r.status + ')'))); continue }
        if (total > 1) {
          var tag = (i + 1) + '.'
          d.scenarios.forEach(function (s) { s.id = tag + s.id })
            ; (d.requirements || []).forEach(function (q) { q.ref = tag + q.ref })
        }
        d.scenarios.forEach(function (s) { ux.selected[s.id] = true })   // all extracted test cases are created by default
        ux.docs.push({ docId: d.docId, fileName: f.name, fileSize: f.size, srcFile: f, srcUrl: null, result: d })
      } catch (e) {
        // AbortError is the user's own Cancel/X — the dialog is already closing, nothing to report.
        // TimeoutError is uxExtractSignal's backstop: the answer never came, so say that plainly
        // instead of leaving the bar parked at its 90% ceiling.
        if (ux !== mine || e.name === 'AbortError') return
        // Two different failures land here, and they want different words. The backstop firing means the
        // analysis was still running and we gave up waiting; anything else that reaches this raw fetch()
        // is the connection itself (it arrives as the browser's own "Failed to fetch"). Most specific
        // first, so a timeout is never mislabelled as a lost connection.
        failed.push(f.name + ': ' + (
          e.name === 'TimeoutError' ? UX_SLOW_MSG
            : (e.network || uxIsNetworkFail(e.message)) ? UX_NET_TEXT
              : e.message))
      } finally {
        // Worked or failed, this file is finished with — snap to the end of its band. Unlike the easing
        // above, this step is real: that much of the queue is genuinely done.
        if (ux === mine) { ux.fileIdx = i + 1; ux.filePct = 0; ux.creepAt = 0; ux.uploaded = false; ux.ana = 0; uxPaint() }
      }
    }
    if (ux !== mine) return
    clearInterval(ux.timer)
    if (!ux.docs.length) { ux.step = 'uploaded'; ux.err = failed.join('; '); return uxDraw() }
    ux.progress = 100
    ux.err = failed.length ? plural(failed.length, 'file') + ' failed to extract: ' + failed.join('; ') : ''
    uxDraw()
    setTimeout(function () { if (ux === mine) { ux.step = 'review'; uxSaveStep('review'); uxDraw() } }, 350)
  }
  async function uxCreate() {
    uxReadShared()
    var sh = ux.shared, sel = uxSel(), urlRe = /^https?:\/\/\S+$/
    if (sh.url && !urlRe.test(sh.url)) { ux.err = 'Start URL must start with http:// or https://'; return uxDraw() }
    for (var i = 0; i < sel.length; i++) {
      // A problem with one test case opens its row (listed on this step) so it can be fixed in place.
      var s = sel[i], u = uxVal(s, 'url').trim() || sh.url
      if (!uxVal(s, 'title').trim()) { ux.err = s.id + ': add a test case name.'; ux.open[s.id] = true; return uxDraw() }
      if (!u) { ux.err = 'Add a Start URL (or one for ' + s.id + ').'; return uxDraw() }
      if (!urlRe.test(u)) { ux.err = s.id + ': Start URL must start with http:// or https://'; ux.open[s.id] = true; return uxDraw() }
    }
    if (sh.exec === 'creds' && !sh.cred) { ux.err = 'Pick the credentials to use.'; return uxDraw() }
    if (sh.app !== 'px4' && sh.app !== 'other') { ux.err = 'Choose which application this is: PX4 or Other.'; return uxDraw() }
    if (sh.group === WIZ_NEW_GROUP && !sh.newGroup) { ux.err = 'Enter a name for the new group.'; uxDraw(); $('uxNewGroup').focus(); return }
    ux.err = ''; ux.step = 'creating'; ux.created = []; ux.failed = []; uxDraw()
    // "+ Add group": make the group first. If that fails nothing has been added yet, so go back to the form with the reason.
    if (sh.group === WIZ_NEW_GROUP) {
      var opened = ux
      try { sh.group = await groupIdByName(sh.newGroup); sh.newGroup = '' }
      catch (e) { if (ux === opened) { ux.step = 'details'; ux.err = 'The new group was not created: ' + e.message; uxDraw() } return }
      if (ux !== opened) return
    }
    // PX4 → its setup steps go in front of every test case; any other application → none.
    // Remembered on the project so the next upload pre-selects the same choice.
    var setup = sh.app === 'px4' ? String(sh.setup || '').trim() : ''
    if (setup !== String(cur.project.setupSteps || '').trim()) {
      try { await api('PATCH', reqBase(), { setup_steps: setup }); cur.project.setupSteps = setup } catch (e) { /* steps still prepended below */ }
    }
    var mine = ux, byDb = {}; sel.forEach(function (sc) { byDb[sc.dbId] = sc })
    // The creation endpoint is scoped to one requirement doc per call — group the selected scenarios
    // by the document they were extracted from and make one call per document (a single-document
    // upload still makes exactly one call, same as before).
    var byDoc = {}, docOrder = []
    sel.forEach(function (sc) {
      if (!byDoc[sc._docId]) { byDoc[sc._docId] = []; docOrder.push(sc._docId) }
      byDoc[sc._docId].push(sc)
    })
    var created = [], failed = [], netLost = false
    for (var di = 0; di < docOrder.length; di++) {
      var docId = docOrder[di], items = byDoc[docId]
      try {
        // One call per document: the server creates each test case and links it to its scenario + requirement.
        var out = await api('POST', reqBase() + '/requirement-docs/' + encodeURIComponent(docId) + '/test-cases', {
          items: items.map(function (sc) {
            return {
              scenario_id: sc.dbId, name: uxVal(sc, 'title').trim().slice(0, 120), start_url: uxVal(sc, 'url').trim() || sh.url,
              steps: withSetupSteps(setup, uxVal(sc, 'steps')).slice(0, 4000), preconditions: uxVal(sc, 'pre').trim().slice(0, 1000), expected_result: uxVal(sc, 'exp').trim().slice(0, 1000)
            }
          }),
          test_account_id: sh.exec === 'creds' ? sh.cred : null, group_id: sh.group || null, status: sh.status,
        })
        if (ux !== mine) return
        created = created.concat(out.created.map(function (c) { return Object.assign({ testCaseId: c.testCaseId }, byDb[c.scenarioId]) }))
        failed = failed.concat(out.failed.map(function (f) {
          // The SERVER lost its connection mid-create, so this is its side, not the user's.
          if (uxIsNetworkFail(f.error)) netLost = true
          return { s: byDb[f.scenarioId] || { id: '?', title: '' }, msg: f.error }
        }))
      } catch (e) {
        if (ux !== mine) return
        // Covers both ends: the request never leaving (e.network), and the server answering 502/503/504
        // because it could not complete — a database blip mid-create arrives as the latter.
        if (uxIsRetryable(e)) netLost = true
        failed = failed.concat(items.map(function (sc) { return { s: sc, msg: e.message } }))
      }
    }
    if (ux !== mine) return
    ux.created = created; ux.failed = failed
    // A connection problem is ONE problem with one answer — try again — not N separate per-test-case
    // failures. Answer it once, instead of repeating the driver's wording against every row.
    if (netLost) { ux.step = 'netlost'; return uxDraw() }
    if (ux.failed.length) { ux.step = 'done'; return uxDraw() }
    var n = ux.created.length
    uxClose()   // → Test Cases tab, refreshed with the new test cases
    toast(plural(n, 'test case') + ' added to Test Cases')
  }
  function uxAction(a, el) {
    if (a === 'close' || a === 'cancel') return uxRequestClose()
    if (a === 'browse') return $('uxFile').click()
    if (a === 'removefile') { ux.files.splice(Number(el.getAttribute('data-idx')), 1); return uxDraw() }
    if (a === 'upload') { ux.step = 'uploaded'; ux.err = ''; return uxDraw() }
    if (a === 'extract') return uxExtract()
    if (a === 'retryadd') {
      // Opened by uxShowNetLost (e.g. a draft that would not reopen): retry means re-run THAT, not the
      // add step — there are no test cases in flight to re-add.
      if (typeof ux.netRetry === 'function') { var again = ux.netRetry; ux.netRetry = null; uxClose(); return again() }
      // Drop whatever DID get created before the connection went, so a retry adds only what is missing
      // (the server would refuse a second one with "already created from this scenario" anyway — this
      // just keeps that out of the user's face). If the drop happened after everything was created,
      // there is nothing left to retry: close out as a normal success.
      var done = ux.created || []
      done.forEach(function (s) { if (s && s.id) delete ux.selected[s.id] })
      ux.failed = []
      if (!uxSel().length) {
        var added = done.length
        uxClose()
        return toast(plural(added, 'test case') + ' added to Test Cases')
      }
      ux.created = []
      return uxCreate()
    }
    if (a === 'source') {
      var doc = ux.docs[Number(el.getAttribute('data-idx'))]
      if (!doc) return
      if (!doc.srcUrl) doc.srcUrl = URL.createObjectURL(doc.srcFile)
      // KD: window.open(blobUrl) navigated a new tab straight to the blob: URL — for a type the
      // browser can't render inline (.docx, .txt, .md) that falls back to a download, and the
      // suggested filename comes from the blob URL's own random id, not File.name, so it saved as
      // e.g. "36847a6a-....docx" instead of the original name. A temporary <a download> keeps the
      // original File.name as the save name no matter which of the accepted types it is.
      var link = document.createElement('a')
      link.href = doc.srcUrl; link.download = doc.fileName; link.rel = 'noopener'
      document.body.appendChild(link); link.click(); link.remove()
      return
    }
    if (a === 'toggle') { var id = el.getAttribute('data-id'); ux.open[id] = !ux.open[id]; return uxDraw() }
    if (a === 'filter') { ux.filter = el.getAttribute('data-filter'); return uxDraw() }
    if (a === 'runone') return uxRunOne(el.getAttribute('data-id'))
    if (a === 'run') { ux.step = 'details'; ux.err = ''; uxSaveStep('details'); return uxDraw() }
    if (a === 'create') return uxCreate()
    if (a === 'finish') return uxClose()
    var NEXT = { generate: 'scenarios' }
    if (NEXT[a]) { ux.step = NEXT[a]; ux.err = ''; uxSaveStep(NEXT[a]); return uxDraw() }
    if (a === 'back') {
      if (ux.step === 'details') uxReadShared()
      // A resumed draft has no upload/review history behind it (no files queued) — Back from its first
      // screen (Review Extracted Requirements) just leaves it parked instead of walking into that.
      if (ux.resumed && ux.step === 'review') return uxRequestClose()
      ux.step = { uploaded: 'upload', review: 'uploaded', scenarios: 'review', details: 'scenarios' }[ux.step] || 'upload'
      ux.err = ''; uxSaveStep(ux.step); return uxDraw()
    }
  }

  var UX_ICONS = {
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    cloud: '<polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    flow: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M6 9v3a3 3 0 0 0 3 3h6"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    chevron: '<polyline points="6 9 12 15 18 9"/>',
    back: '<polyline points="15 18 9 12 15 6"/>',
    spark: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  }
  function ui(name, size) {
    return '<svg width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + UX_ICONS[name] + '</svg>'
  }
  function uxSize(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB' }
  function uxStepper(active) {   // 1..3 = that step is current; 4 = all three done
    var h = '<div class="ux-stepper">'
    for (var i = 1; i <= 3; i++) {
      h += '<span class="ux-dot' + (i < active ? ' done' : i === active ? ' on' : '') + '">' + (i < active ? ui('check', 13) : i) + '</span>'
      if (i < 3) h += '<span class="ux-line' + (i < active ? ' done' : '') + '"></span>'
    }
    return h + '</div>' + (active <= 3 ? '<div class="ux-steplbl">Step ' + active + ' of 3</div>' : '')
  }
  // A dropped/flaky connection reaches this wizard as whatever raw string the failing layer produced —
  // the browser's own "Failed to fetch" / "Load failed" when OUR request never left, or the server
  // handing back its database driver's wording ("fetch failed", ECONNRESET…) once per test case when
  // ITS connection went instead. Both are the same thing to the person waiting, and both used to be
  // listed verbatim against every row. Recognised here so they can be answered once, with a retry.
  // "Temporary connection problem…" is the SERVER's own catch-all wording (lib/error-response.ts) when a
  // request dies mid-flight — typically its database connection dropping. It reads fine once, but it was
  // being repeated against all 16 test cases, which is the thing being complained about.
  var UX_NET_RE = /failed to fetch|fetch failed|networkerror|load failed|unable to connect|econnreset|econnrefused|enotfound|etimedout|socket connection was closed|network ?error|connection (?:problem|lost)/i
  function uxIsNetworkFail(msg) { return UX_NET_RE.test(String(msg == null ? '' : msg)) }
  // Whether a whole-request failure is the "nothing is wrong with your data, try again" kind. Status beats
  // wording: api() stamps e.status from the response, and 502/503/504 all mean the server could not answer
  // (its own catch-all answers 503), so they get the retry screen without depending on any message text.
  // Shows the connection warning on its own, for the places that fail BEFORE the wizard has any state —
  // reopening a draft fetches the document before anything is on screen. `retry` re-runs whatever failed,
  // so Try Again means "open my draft again" there, not "re-add test cases". A failure that is NOT a
  // connection problem keeps its own message as a toast: a popup offering a pointless retry would be worse.
  function uxShowNetLost(e, retry, note) {
    if (!uxIsRetryable(e)) { toast((e && e.message) || 'Something went wrong. Please try again.', true); return }
    ensureUx()
    ux = {
      step: 'netlost', files: [], docs: [], err: '', selected: {}, open: {}, edits: {}, shared: null,
      created: [], failed: [], progress: 0,
      netNote: note || '', netRetry: retry,
    }
    $('aspUxBg').classList.add('show')
    document.body.style.overflow = 'hidden'   // #539: lock background scroll behind the backdrop
    uxDraw()
  }
  function uxIsRetryable(e) {
    if (!e) return false
    if (e.network) return true
    if (e.status === 502 || e.status === 503 || e.status === 504) return true
    return uxIsNetworkFail(e.message)
  }
  // One wording for every connection failure in this wizard, whichever side dropped — this is the exact
  // sentence the bug report specifies, so what the user is told matches what was asked for. (NET_MSG
  // above belongs to AutoSim run polling, "…this run could not be followed", and reads as a non-sequitur
  // here.)
  var UX_NET_TEXT = 'Network connection lost. Please check your internet connection and try again.'
  function uxBtn(act, label, primary, opts) {
    opts = opts || {}
    return '<button type="button" class="btn ' + (primary ? 'btn-indigo' : 'btn-ghost') + '" data-ux="' + act + '"' + (opts.disabled ? ' disabled' : '') + '>' +
      (opts.back ? ui('back', 14) + ' ' : '') + esc(label) + '</button>'
  }
  // `file` is a { name, size } shape — either a real File (queued/uploaded) or a doc's { fileName,
  // fileSize } normalized at the call site. opts: remove (queued, pre-extract) / source (extracted,
  // view the original) / done (uploaded checkmark) — each needs its own data-idx for its action.
  function uxFileCard(file, opts) {
    opts = opts || {}
    return '<div class="ux-file"><span class="ux-fic">' + ui('doc', 22) + '</span><div class="ux-fmeta"><b>' + esc(file.name) + '</b><span>' + esc(uxSize(file.size)) + '</span></div>' +
      (opts.source ? '<button type="button" class="ux-link" data-ux="source" data-idx="' + opts.idx + '">View source ' + ui('ext', 12) + '</button>' : '') +
      (opts.remove ? '<button type="button" class="ux-link" data-ux="removefile" data-idx="' + opts.idx + '" aria-label="Remove ' + esc(file.name) + '">' + ui('x', 14) + '</button>' : '') +
      (opts.done ? '<span class="ux-fok" aria-label="Uploaded">' + ui('check', 12) + '</span>' : '') + '</div>'
  }
  // Plain summary tile (icon + number + label). Pass filterKey/activeFilter to make it a toggle button
  // that filters the test case list below instead (used on the combined "Review Test Cases" screen).
  function uxTile(icon, n, label, cls, filterKey, activeFilter) {
    var inner = '<span class="ux-tic">' + ui(icon, 17) + '</span><div class="ux-tn">' + esc(n) + '</div><div class="ux-tk">' + esc(label) + '</div>'
    if (filterKey == null) return '<div class="ux-tile ' + (cls || '') + '">' + inner + '</div>'
    var active = (activeFilter || 'all') === filterKey
    return '<button type="button" class="ux-tile ux-tile-btn' + (active ? ' active' : '') + ' ' + (cls || '') +
      '" data-ux="filter" data-filter="' + filterKey + '" aria-pressed="' + active + '">' + inner + '</button>'
  }
  function uxNote(text) { return '<div class="ux-note">' + ui('info', 18) + '<span>' + text + '</span></div>' }
  function uxErr() { return ux.err ? '<div class="ux-err" role="alert">' + esc(ux.err) + '</div>' : '' }
  function uxFrame(title, inner, left, right) {
    // KLAVITYKLA: only the body scrolls (see .ux-body/.asp-ux) — the title and the action row (with the
    // primary button) stay outside it so they're never pushed out of view by a long requirements/test-case list.
    return '<div class="ux-head"><div><div class="ux-eyebrow">Upload &amp; Extract</div><h2 id="aspUxTitle">' + esc(title) + '</h2></div>' +
      '<button type="button" class="ux-x" data-ux="close" aria-label="Close"' + (ux.step === 'creating' ? ' disabled' : '') + '>' + ui('x', 18) + '</button></div>' +
      '<div class="ux-body' + (ux.step === 'review' ? ' ux-body-flow' : '') + '">' + inner + '</div>' + uxErr() + '<div class="ux-acts"><div>' + (left || '') + '</div><div>' + (right || '') + '</div></div>'
  }

  // One extracted test case: header (name + Needs Info/Ready pill) and, when opened, its edit form.
  // Used on "Review Test Cases" (pickable: with its checkbox) and on "Complete Test Case Details".
  function uxRow(s, pickable) {
    var open = !!ux.open[s.id], m = uxMissing(s), sid = esc(s.id)
    // KD: the visible id was just the raw TS-00N sequence number — once Upload & Extract has been run
    // more than once there was no way to tell, at a glance, which document a row came from without
    // opening it. Shows "<first letter of word 1><first letter of word 2>_<n>", capitalized (e.g. "CS_1"
    // for "Convert static …"), or the first 4 letters of the name + "_<n>" when it's a single word — n is
    // the same number TS-00N already carries, just without the leading zeros. sid/s.id itself is
    // UNCHANGED and stays the key every data-ux-row, data-id, selection-state and field-id below is built
    // from. requirementRefs ("Verifies REQ-00x", in the expanded body further down) is untouched too —
    // this only changes the collapsed-row label.
    // uxScenarios() tags every scenario with s._docId (the doc it was extracted from); ux.file (singular)
    // never existed on the ux state (only the plural ux.files queue + ux.docs results), so this always
    // read undefined and silently fell back to sid below — the tag never actually appeared. Look the
    // scenario's OWN doc up in ux.docs instead, so multi-upload rows each get their real source's tag.
    var srcDoc = (ux.docs || []).filter(function (d) { return d.docId === s._docId })[0]
    // Filenames often lead with punctuation ("_Scope for…", "- Project Report") or carry punctuation/digit-only
    // tokens ("__", "-", "2026") from how they were saved — split on whitespace, underscore AND hyphen (a
    // name like "cenetr_document" or "QA-Test-Suite" is meant to read as separate words, same as if it had
    // spaces), then drop any token with no LETTER in it at all (so it never counts as "word 1"/"word 2"),
    // and take each kept word's first LETTER rather than its literal first character (so "_Scope" contributes
    // "S", not "_", and a word is never represented by a digit).
    var docWords = ((srcDoc && srcDoc.fileName) || '').replace(/\.[^./\\]+$/, '').trim().split(/[\s_-]+/).filter(function (w) { return /[a-z]/i.test(w) })
    var firstLetter = function (w) { return (w.match(/[a-z]/i) || [''])[0] }
    var docTag = docWords.length === 1 ? docWords[0].replace(/^[^a-z]+/i, '').slice(0, 4)
      : docWords.length > 1 ? (firstLetter(docWords[0]) + firstLetter(docWords[1])).toUpperCase() : ''
    // Multi-upload ids get a "<doc index>." prefix (see uxExtract's `tag = (i + 1) + '.'`), e.g. "2.TS-001"
    // — the FIRST digit run there is that doc-index, not the TS sequence number. Take the LAST digit run
    // instead so both "TS-001" and "2.TS-001" end up with the real sequence number ("001"), not the prefix.
    var num = (String(s.id).match(/\d+/g) || []).pop()
    var label = docTag && num ? (docTag + '_' + num.replace(/^0+(?=\d)/, '')) : sid
    return '<div class="ux-row' + (open ? ' open' : '') + '" data-ux-row="' + sid + '"><div class="ux-rhead">' +
      (pickable ? '<input type="checkbox" data-ux-sel="' + sid + '" aria-label="Select ' + sid + '"' + (ux.selected[s.id] ? ' checked' : '') + '>' : '') +
      '<span class="ux-id" title="' + sid + '">' + esc(label) + '</span><span class="ux-rt">' + esc(uxVal(s, 'title')) + '</span>' + uxPill(s) +
      '<button type="button" class="ux-chev" data-ux="toggle" data-id="' + sid + '" aria-expanded="' + open + '" aria-label="Edit ' + sid + '">' + ui('chevron', 15) + '</button></div>' +
      // Expanded = an edit form: everything the test case will be created with.
      (open ? '<div class="ux-rbody">' +
        (s.requirementRefs.length ? '<div class="muted">Verifies ' + esc(s.requirementRefs.join(', ')) + (s.needsLogin ? ' · needs a signed-in user' : '') + '</div>' : (s.needsLogin ? '<div class="muted">Needs a signed-in user.</div>' : '')) +
        '<div class="ux-miss"' + (m.length ? '' : ' style="display:none"') + '>' + ui('alert', 13) + '<span>Still missing: ' + esc(m.join(', ')) + '. Add it to the steps or the expected result below.</span></div>' +
        '<label class="ux-fl" for="uxT_' + sid + '">Test case name</label><input class="ux-name" id="uxT_' + sid + '" data-ux-id="' + sid + '" data-ux-f="title" maxlength="120" value="' + esc(uxVal(s, 'title')) + '">' +
        '<label class="ux-fl" for="uxP_' + sid + '">Preconditions</label><textarea id="uxP_' + sid + '" data-ux-id="' + sid + '" data-ux-f="pre" maxlength="1000" rows="2" placeholder="State that must hold first (optional)">' + esc(uxVal(s, 'pre')) + '</textarea>' +
        '<label class="ux-fl" for="uxS_' + sid + '">Execution steps</label><textarea id="uxS_' + sid + '" data-ux-id="' + sid + '" data-ux-f="steps" maxlength="4000" rows="6">' + esc(uxVal(s, 'steps')) + '</textarea>' +
        '<label class="ux-fl" for="uxE_' + sid + '">Expected result</label><textarea id="uxE_' + sid + '" data-ux-id="' + sid + '" data-ux-f="exp" maxlength="1000" rows="2" placeholder="What must be true at the end for this to pass">' + esc(uxVal(s, 'exp')) + '</textarea>' +
        '<label class="ux-fl" for="uxU_' + sid + '">Start URL <span class="muted">(optional, only if this one starts somewhere else)</span></label><input id="uxU_' + sid + '" type="url" data-ux-id="' + sid + '" data-ux-f="url" maxlength="500" placeholder="' + (pickable ? 'Uses the Start URL from the next step' : 'Uses the Start URL above') + '" value="' + esc(uxVal(s, 'url')) + '">' +
        (pickable ? '<div class="ux-runone"><button type="button" class="btn btn-indigo" data-ux="runone" data-id="' + sid + '">&#9655; Run test case</button><span class="muted">Records it now with the AI and shows the steps live.</span></div>' : '') +
        '</div>' : '') + '</div>'
  }
  function uxDraw() {
    if (!ux) return
    var box = $('aspUxBody'), sc = uxScenarios()
    var ready = sc.filter(uxReady), sel = uxSel()
    var h
    switch (ux.step) {
      case 'upload':
        h = uxFrame('Upload Requirements', uxStepper(1) +
          '<p class="ux-lead">Upload the functional requirement document(s) to generate test scenarios.</p>' +
          (ux.files.length ? ux.files.map(function (f, i) { return uxFileCard(f, { remove: true, idx: i }) }).join('') +
            '<button type="button" class="ux-link" data-ux="browse">+ Add more files</button>'
            : '<div class="ux-drop" id="uxDrop" data-ux="browse" role="button" tabindex="0">' + ui('cloud', 44) +
            '<div><b>Drag &amp; drop files here</b>, or <span class="ux-linktxt">browse</span></div><div class="ux-hint">PDF, DOCX, TXT, MD · Max 25 MB each</div></div>') +
          '<input type="file" id="uxFile" accept=".pdf,.docx,.txt,.md" multiple hidden>',
          '', uxBtn('cancel', 'Cancel') + uxBtn('upload', 'Upload', true, { disabled: !ux.files.length }))
        break
      case 'uploaded':
        h = uxFrame('Document Uploaded', uxStepper(2) +
          ux.files.map(function (f) { return uxFileCard(f, { done: true }) }).join('') +
          uxNote('We\'ll extract requirements, features, and expected results from your document' + (ux.files.length > 1 ? 's' : '') + '.'),
          uxBtn('back', 'Back', false, { back: true }), uxBtn('extract', ux.err ? 'Try again' : 'Extract Requirements', true))
        break
      case 'extracting':
        h = uxFrame('Extracting Requirements', uxStepper(3) +
          '<div class="ux-center"><div class="ux-hero">' + ui('doc', 34) + '<span class="ux-spark">' + ui('spark', 14) + '</span></div>' +
          // Named so uxPaint() can keep it in step with the bar: "Uploading" while bytes are still going
          // out (a real measurement), then "Analyzing", and which document when several were queued.
          '<p id="uxPhase">' + esc(uxPhaseLabel()) + '</p>' +
          '<div class="ux-progress"><div class="ux-bar"><span id="uxBar" style="width:' + ux.progress + '%"></span></div><span id="uxPct">' + Math.round(ux.progress) + '%</span></div>' +
          // The bar holds at 90% until the server answers; without this the wait reads as a freeze.
          '<p class="ux-hint">A long document can take a few minutes. You can cancel and try a smaller one.</p></div>',
          '', uxBtn('cancel', 'Cancel'))
        break
      case 'review':
        // KD-3175: the Requirements/Features/Workflows/Need Clarification summary tiles were asked to be
        // removed from this review step — they duplicated what the Requirements list right below already
        // shows per-item. uxTile()/.ux-tiles stay in place (the later Test Scenarios + Added/Not-added
        // steps still use them, unchanged).
        // One section per extracted document (its file card + requirements), so a multi-upload review
        // still shows which requirements came from which file; a single-doc upload looks just like before.
        h = uxFrame('Review Extracted Requirements', uxStepper(4) +
          ux.docs.map(function (d, di) {
            var dr = d.result, reqs = dr.requirements || []
            return (ux.docs.length > 1 ? '<div class="ux-fl"' + (di ? ' style="margin-top:16px"' : '') + '>' + esc(d.fileName) + '</div>' : '') +
              uxFileCard({ name: d.fileName, size: d.fileSize }, { source: true, idx: di }) +
              ((dr.documentIssues || []).length ? '<div class="ux-miss" style="margin-bottom:8px">' + ui('alert', 13) + ' Document issues: ' + esc(dr.documentIssues.join(' · ')) + '</div>' : '') +
              (reqs.length ? '<div class="ux-fl">Requirements</div><div class="ux-list">' + reqs.map(function (q) {
                var key = 'q:' + d.docId + ':' + q.ref, open = !!ux.open[key]
                // KD-3176: data-ux="toggle" used to live ONLY on the small chevron button — the click delegation
                // (body.addEventListener('click', ...) above) resolves a click via closest('[data-ux]'), so
                // clicking the id/title/pill text (plain spans with no data-ux) did nothing; only a precise click
                // on the ~15px chevron icon opened the row. Putting the SAME data-ux/data-id on the header div
                // too makes the whole row clickable (closest() still resolves to one action either way — no
                // double-toggle) while leaving the chevron button exactly as it was for keyboard users (Tab +
                // Enter/Space still works on it natively).
                return '<div class="ux-row' + (open ? ' open' : '') + '"><div class="ux-rhead" data-ux="toggle" data-id="' + esc(key) + '"><span class="ux-id">' + esc(q.ref) + '</span><span class="ux-rt">' + esc(q.title) + '</span>' +
                  (q.ambiguous ? '<span class="ux-pill warn">Unclear</span>' : '<span class="ux-pill ok">' + (q.type === 'business_rule' ? 'Rule' : 'Functional') + '</span>') +
                  '<button type="button" class="ux-chev" data-ux="toggle" data-id="' + esc(key) + '" aria-expanded="' + open + '" aria-label="Show requirement">' + ui('chevron', 15) + '</button></div>' +
                  (open ? '<div class="ux-rbody">' + (q.description ? '<div>' + esc(q.description) + '</div>' : '') +
                    (q.quote ? '<div class="ux-steps">“' + esc(q.quote) + '”' + (q.section ? ' — ' + esc(q.section) : '') + '</div>' : (q.section ? '<div class="muted">Section: ' + esc(q.section) + '</div>' : '')) +
                    (q.expectedResult ? '<div><b>Expected:</b> ' + esc(q.expectedResult) + '</div>' : '') +
                    (q.ambiguous ? '<div class="ux-miss">' + ui('alert', 13) + ' ' + esc(q.clarification) + '</div>' : '') + '</div>' : '') + '</div>'
              }).join('') + '</div>' : '')
          }).join(''),
          uxBtn('back', 'Back', false, { back: true }), uxBtn('generate', 'Generate Test Scenarios', true))
        break
      case 'scenarios':
        // KD-3249: "Test Scenarios Generated" (summary only) and "Review Test Cases" (the actual edit/
        // select list) used to be two separate popups, forcing an extra click just to get to the list.
        // One combined screen now: the summary tiles double as filters over the same list below, so the
        // whole review happens without leaving this screen. Filter is remembered in ux.filter ('all' by
        // default) and only affects which rows are SHOWN — selection/edits still cover every test case.
        var allSel = sc.length > 0 && sel.length === sc.length, filt = ux.filter || 'all'
        var shown = sc.filter(function (s) { return filt === 'ready' ? uxReady(s) : filt === 'incomplete' ? !uxReady(s) : true })
        h = uxFrame('Review Test Cases',
          '<div class="ux-tiles three">' + uxTile('list', sc.length, 'Test Scenarios', 'blue', 'all', filt) + uxTile('check', ready.length, 'Ready', 'green', 'ready', filt) +
          uxTile('alert', sc.length - ready.length, 'Incomplete', sc.length - ready.length ? 'warn' : '', 'incomplete', filt) + '</div>' +
          uxNote('All of them will be added to Test Cases. Each one is linked to the requirement it verifies.' + (sc.length - ready.length ? ' Incomplete ones are missing details you can fill in before adding them.' : '')) +
          '<p class="ux-lead">Every test case extracted from <b>' + esc(uxFileNamesLabel()) + '</b> is selected and will be added to Test Cases. Open one to edit its steps; untick any you don&#39;t want. Start URL and login are set on the next step.</p>' +
          (sc.length ? '<div class="ux-list">' + (shown.length ? shown.map(function (s) { return uxRow(s, true) }).join('') : '<div class="empty">No test cases match this filter.</div>') + '</div>' +
            '<label class="ux-allready"><input type="checkbox" id="uxAllReady"' + (allSel ? ' checked' : '') + '> <span id="uxAllCount">' + esc(uxAllLabel()) + '</span></label>'
            : '<div class="empty">No test cases were found in this document.</div>'),
          uxBtn('back', 'Back', false, { back: true }), uxBtn('run', sel.length ? uxAddLabel(sel.length) : 'Select test cases', true, { disabled: !sel.length }))
        break
      case 'details':
        // KD: defaulted to "No group" even when the user opened Upload & Extract from a specific group's
        // filtered Test Cases list — same fix as openTestCaseWizard()'s "+ New test case" (which already
        // gets this right): default to the group currently filtered on, not always blank.
        var sh = ux.shared || { url: uxStartUrl() || '', exec: '', cred: '', group: (tcState.group !== 'all' && tcState.group !== 'none' ? tcState.group : ''), status: 'active' }
        var accs = cur.accounts || [], needLogin = sel.filter(function (s) { return s.needsLogin }).length
        // KD: hidden per request — "{n} need a login" read as a confusing dangling fragment once
        // uppercased by .ux-tag (e.g. "25 NEED A LOGIN"). Logic kept (commented), not deleted, in case
        // it's reinstated with clearer copy later.
        // var needLoginTag = needLogin ? ' <span class="ux-tag">' + needLogin + ' need a login</span>' : ''
        var needLoginTag = ''
        if (!sh.exec) sh.exec = needLogin && accs.length ? 'creds' : 'none'
        if (!sh.cred && accs[0]) sh.cred = accs[0].id
        if (sh.setup == null) sh.setup = cur.project.setupSteps || PX4_SETUP
        ux.shared = sh
        h = uxFrame('Complete Test Case Details',
          '<p class="ux-lead">' + plural(sel.length, 'test case') + ' will be added to Test Cases from <b>' + esc(uxFileNamesLabel()) + '</b>, each linked to its requirement. Nothing runs now; run them from Test Cases whenever you want.</p>' +
          '<div class="ux-form">' +
          '<label class="ux-fl" for="uxUrl">Start URL' + (uxStartUrl() ? ' <span class="ux-tag">from document</span>' : ' <span class="ux-tag warn">needed</span>') + '</label>' +
          '<input id="uxUrl" type="url" maxlength="500" placeholder="https://app.example.com/login" value="' + esc(sh.url) + '">' +
          '<div class="muted">Used by every test case that has no start URL of its own.</div>' +
          // Required. PX4 → the PX4 setup steps are added (behind the scenes) in front of every test case;
          // Other → none. The steps themselves are not shown.
          '<div class="ux-fl" id="uxAppLbl">Which application is this? *</div>' +
          '<div class="ux-radios ux-app" role="radiogroup" aria-labelledby="uxAppLbl" aria-required="true">' +
          '<label class="ux-radio"><input type="radio" name="uxApp" value="px4"' + (sh.app === 'px4' ? ' checked' : '') + '><span><b>PX4 application</b></span></label>' +
          '<label class="ux-radio"><input type="radio" name="uxApp" value="other"' + (sh.app === 'other' ? ' checked' : '') + '><span><b>Other application</b></span></label></div>' +
          '<div class="ux-fl">How should these test cases run?' + needLoginTag + '</div>' +
          '<div class="ux-radios"><label class="ux-radio"><input type="radio" name="uxExec" value="none"' + (sh.exec !== 'creds' ? ' checked' : '') + '><span><b>Without credentials</b><span class="muted">Public pages only. No login step.</span></span></label>' +
          '<label class="ux-radio"><input type="radio" name="uxExec" value="creds"' + (sh.exec === 'creds' ? ' checked' : '') + (accs.length ? '' : ' disabled') + '><span><b>With credentials</b><span class="muted">' + (accs.length ? 'The AutoSim logs in with the credentials below.' : 'Add credentials in the Credentials tab first.') + '</span></span></label></div>' +
          (sh.exec === 'creds' && accs.length ? '<select id="uxCred" aria-label="Credentials">' + accs.map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === sh.cred ? ' selected' : '') + '>' + esc(credLabel(a)) + '</option>' }).join('') + '</select>' : '') +
          '<div class="ux-two"><div><label class="ux-fl" for="uxGroup">Group</label><select id="uxGroup"><option value="">No group</option>' + cur.groups.map(function (g) { return '<option value="' + esc(g.id) + '"' + (g.id === sh.group ? ' selected' : '') + '>' + esc(g.name) + '</option>' }).join('') + '<option value="' + WIZ_NEW_GROUP + '"' + (sh.group === WIZ_NEW_GROUP ? ' selected' : '') + '>+ Add group</option></select></div>' +
          '<div><label class="ux-fl" for="uxStatus">Status</label><select id="uxStatus">' + [['active', 'Active'], ['draft', 'Draft']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sh.status ? ' selected' : '') + '>' + o[1] + '</option>' }).join('') + '</select></div></div>' +
          // KD-3112: "+ Add group" reveals this input; the group is created when the test cases are added.
          '<div id="uxNewGroupWrap"' + (sh.group === WIZ_NEW_GROUP ? '' : ' style="display:none"') + '><label class="ux-fl" for="uxNewGroup">New group name *</label><input id="uxNewGroup" maxlength="80" autocomplete="off" placeholder="e.g. Checkout" value="' + esc(sh.newGroup || '') + '"></div>' +
          '<div class="ux-fl">Test cases to add <span class="ux-tag">' + sel.length + '</span></div>' +
          '<div class="ux-list">' + sel.map(function (s) { return uxRow(s, false) }).join('') + '</div>' +
          '</div>',
          uxBtn('back', 'Back', false, { back: true }), uxBtn('create', uxAddLabel(sel.length), true))
        break
      case 'creating':
        h = uxFrame('Adding Test Cases',
          '<div class="ux-center"><div class="ux-hero">' + ui('list', 32) + '</div><p>Adding ' + plural(sel.length, 'test case') + ' and linking them to their requirements…</p>' +
          '<div class="ux-progress"><div class="ux-bar ux-indet"><span></span></div></div></div>',
          '', '')
        break
      case 'netlost':
        // The connection dropped while adding. One plain message and a retry, rather than the driver's
        // "Failed to fetch" repeated against every test case. Nothing is lost: the extraction is already
        // saved server-side, and anything that DID get created is skipped on retry (see 'retryadd').
        h = uxFrame('Connection Problem',
          '<div class="ux-center"><div class="ux-hero">' + ui('alert', 32) + '</div>' +
          '<p>' + esc(UX_NET_TEXT) + '</p>' +
          uxNote(ux.netNote || (ux.created.length
            ? plural(ux.created.length, 'test case') + ' ' + (ux.created.length === 1 ? 'was' : 'were') + ' added before the connection dropped. Trying again adds only the rest.'
            : 'No test cases were added. Nothing is lost — your extracted test cases are saved as a draft.')) +
          '</div>',
          uxBtn('finish', 'Close'), uxBtn('retryadd', 'Try Again', true))
        break
      case 'done':   // only shown when some test cases could not be added
        h = uxFrame('Some Test Cases Were Not Added',
          '<div class="ux-tiles two">' + uxTile('check', ux.created.length, 'Added', 'green') + uxTile('alert', ux.failed.length, 'Not added', 'warn') + '</div>' +
          '<ul class="ux-fails">' + ux.failed.map(function (f) { return '<li><b>' + esc(f.s.id) + ' ' + esc(f.s.title) + '</b>: ' + esc(f.msg) + '</li>' }).join('') + '</ul>' +
          (ux.created.length ? uxNote('The added ones are listed under Test Cases.') : ''),
          '', uxBtn('finish', 'Close', true))
        break
    }
    // Keep scroll positions across redraws on the same step (expanding a scenario redraws the dialog).
    // .ux-body is kept too: on "Review Extracted Requirements" IT is the scroller, so without this,
    // opening a requirement half way down the list threw the view back to the top of the dialog.
    var modal = box.parentNode, oldList = box.querySelector('.ux-list'), oldBody = box.querySelector('.ux-body')
    // "Complete Test Case Details" is a plain form (no big list to use the extra width) — keep it at its
    // original, narrower width while every other step uses the wider shared card.
    modal.classList.toggle('ux-narrow', ux.step === 'details')
    var keep = ux.lastStep === ux.step ? { m: modal.scrollTop, l: oldList ? oldList.scrollTop : 0, b: oldBody ? oldBody.scrollTop : 0 } : null
    ux.lastStep = ux.step
    box.innerHTML = h
    if (keep) {
      modal.scrollTop = keep.m
      var nl = box.querySelector('.ux-list'); if (nl) nl.scrollTop = keep.l
      var nb = box.querySelector('.ux-body'); if (nb) nb.scrollTop = keep.b
    }
    if (ux.step === 'upload') {
      var drop = $('uxDrop')
      if (drop) {
        drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('uxFile').click() } })
          ;['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over') }) })
        drop.addEventListener('dragleave', function () { drop.classList.remove('over') })
        drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); uxPick(e.dataTransfer.files) })
      }
    }
  }

  // Sub-tab switch (markup lives in dashboard.html's AutoSims card).
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-asp-switch]')
    if (!b) return
    e.preventDefault()
    go(b.getAttribute('data-asp-switch') === 'projects' ? { asp: 'list' } : null)
  })

  // KD-3272: the sidebar's AutoSims link, clicked while a module / test case is open, goes back to the list.
  // Returns true when it navigated; false when the list is already showing (nothing to do).
  function home() { var s = state(); if (!s.asp || s.asp === 'list') return false; go({ asp: 'list' }); return true }
  window.klavAsp = { sync: sync, refresh: refresh, home: home, params: PARAMS }
  wizRestore()   // a run that was open in this tab before a refresh
  if (document.body && document.body.getAttribute('data-view') === 'autosims') sync()
})()

// KLA-764 / KLA-777 / KLA-779 — dashboard data-integrity guards.
// String-assertion style (matches the other dashboard-*.test.ts guards): the behaviours live in the
// live dashboard DOM / poll wiring that jsdom can't drive, so we assert the shipped source is wired
// the required way. Server-side (KLA-779) is a source-limit assertion on server.ts.

import { test, expect } from "bun:test"

const HTML = await Bun.file(import.meta.dir + "/public/dashboard.html").text()
const SERVER = await Bun.file(import.meta.dir + "/server.ts").text()

function extractFn(src: string, marker: string): string {
  const i = src.indexOf(marker)
  if (i < 0) throw new Error("marker not found: " + marker)
  let j = i
  while (src[j] !== "{") j++
  let depth = 0
  for (; j < src.length; j++) {
    if (src[j] === "{") depth++
    else if (src[j] === "}") { depth--; if (depth === 0) return src.slice(i, j + 1) }
  }
  throw new Error("unbalanced braces from: " + marker)
}

// ── KLA-764: project switcher must survive a transient empty/failed revalidation ───────────────
test("KLA-764: load() never overwrites good state with a transient EMPTY payload", () => {
  const fn = extractFn(HTML, "async function load()")
  // The empty-payload guard mirrors refreshAll's KLA-717 shape: bail if fresh data has no projects/
  // active but we already hold projects.
  expect(fn).toContain("data.projects.length === 0 && !data.active")
  expect(fn).toContain("state.projects.length > 0) return")
  // NEGATIVE CONTROL: the guard must sit BEFORE the `state = data` overwrite, or it can't protect it.
  const guardIdx = fn.indexOf("state.projects.length > 0) return")
  const assignIdx = fn.indexOf("state = data")
  expect(guardIdx).toBeGreaterThan(-1)
  expect(assignIdx).toBeGreaterThan(-1)
  expect(guardIdx).toBeLessThan(assignIdx)
})

test("KLA-764: a REJECTED fetch/timeout retries (fetch is inside the loop's try) — codex round-2", () => {
  const fn = extractFn(HTML, "async function load()")
  const forIdx = fn.indexOf("for (let attempt = 0; attempt < 3; attempt++)")
  const region = fn.slice(forIdx, forIdx + 1600)
  // The per-attempt fetch must be inside a try whose catch nulls data and falls through to the backoff,
  // so a rejected request retries rather than escaping to the outer catch and failing on the first blip.
  const tryIdx = region.indexOf("try {")
  const fetchIdx = region.indexOf("await fetchWithTimeout(dashUrl)")
  const catchIdx = region.indexOf("catch (e) { data = null }")
  expect(tryIdx).toBeGreaterThan(-1)
  expect(fetchIdx).toBeGreaterThan(tryIdx)      // fetch is INSIDE the try
  expect(catchIdx).toBeGreaterThan(fetchIdx)    // and a catch follows it, inside the loop
})

test("KLA-764: load() retries a hard failure instead of blanking the switcher on the first blip", () => {
  const fn = extractFn(HTML, "async function load()")
  // A bounded retry loop (not a single fetch) so one flaky response can't wipe the switcher.
  expect(fn).toMatch(/for\s*\(let attempt = 0; attempt < 3; attempt\+\+\)/)
  // It must only retry true failures, not spin forever on a valid empty (new-user) payload.
  expect(fn).toContain("if (data && !data.error) break")
})

// ── KLA-777: priority change must patch the board's warm cache, mirroring the status handler ───
test("KLA-777: priority-change handler patches _tktBoardTickets (not just state.tickets)", () => {
  // The priority picker's change handler lives just after the KLA-199 marker.
  const i = HTML.indexOf("const priSelEl = detailEl.querySelector(\".tkt-pri-sel\")")
  expect(i).toBeGreaterThan(-1)
  const region = HTML.slice(i, i + 1600)
  // Mirrors the status handler: find the board ticket and set its priority.
  expect(region).toContain("const bt = (_tktBoardTickets || []).find(x => String(x.id) === String(ticketId))")
  expect(region).toContain("if (bt) bt.priority = newPri")
  // And it should compare ids with String() coercion (matches the status handler; avoids type drift).
  expect(region).toContain("(state.tickets || []).find(x => String(x.id) === String(ticketId))")
})

// ── KLA-779: dashboard ticket feed must not cap below the "20+" the board can show ─────────────
test("KLA-779: /api/dashboard ticket feed is raised from 12 so assignee filters see 20+", () => {
  // The overview feed → state.tickets. It used to be limit:12 which starved "My items".
  expect(SERVER).not.toContain("listFeedback(projectId, { limit: 12 })")
  expect(SERVER).not.toContain("listFeedbackWithMeta(projectId, { limit: 12 })")
  // The dashboard now reads the 50 rows via listFeedbackWithMeta (same rows + meta, no second SELECT);
  // the cap itself is unchanged.
  expect(SERVER).toContain("listFeedbackWithMeta(projectId, { limit: 50, boardOnly: true })")
})

// ── Sim reports stay in Sim Reports until accepted: /api/dashboard's `tickets` (kanban cold-cache fallback +
// overview "Recent tickets") must drop un-accepted Sim reports, same rule as the paginated board query. ──
test("dashboard ticket feed excludes un-accepted Sim reports (status 'new' + sim_id)", async () => {
  const DB = await Bun.file(new URL("./lib/db.ts", import.meta.url)).text()
  const fn = DB.slice(DB.indexOf("export async function listFeedbackWithMeta"), DB.indexOf("// ── Sim Profile"))
  expect(fn).toContain("boardOnly")
  expect(fn).toContain("NOT (status = 'new' AND sim_id IS NOT NULL)")
})

// ── KLA-779 (structural): a cold board must load the FULL 200-row set before "My items"/assignee
// filters render, instead of filtering the tiny state.tickets fallback (opencode round-1 finding). ──
test("KLA-779: renderTicketsKanban triggers the full board fetch when the board cache is cold", () => {
  const fn = extractFn(HTML, "function renderTicketsKanban(")
  // When called with no boardTickets arg AND the board cache is empty AND a project is selected AND no
  // fetch is in flight, it kicks off fetchAndRenderTktBoard() so filters run over the 200-row set.
  expect(fn).toContain("_tktBoardTickets.length === 0 && projId && !_tktBoardState.loading")
  expect(fn).toContain("fetchAndRenderTktBoard()")
  // codex round-2: the trigger MUST be gated so it doesn't fire on the overview (#ticketsKanban exists in
  // the DOM globally) and doesn't spin on a genuinely-empty project (loaded-flag set on fetch completion).
  expect(fn).toContain("_tktBoardLoadedPid !== projId")
  expect(fn).toContain('document.body.getAttribute("data-view") === "tickets"')
  // And the guard must sit BEFORE the sourceTickets fallback so the fetch is kicked off on the cold render.
  const trigIdx = fn.indexOf("fetchAndRenderTktBoard()")
  const srcIdx = fn.indexOf("const sourceTickets =")
  expect(trigIdx).toBeGreaterThan(-1)
  expect(srcIdx).toBeGreaterThan(trigIdx)
})

test("KLA-777: a board-card priority edit re-renders the kanban so an active filter evicts it — codex round-2", () => {
  // KD-3279: cards no longer build a hidden detail of their own. Priority is edited in the single-ticket view (side panel or page),
  // whose onChange must re-render the board behind it.
  const i = HTML.indexOf("const detailEl = buildTktDetail(t, admin, (field, val) => {")
  expect(i).toBeGreaterThan(-1)
  expect(HTML.slice(i, i + 250)).toContain("renderTicketsKanban()")
})

// ── KLA-779 (round-3): an EMPTY project's board must not re-fetch on every render — the warm-cache
// checks key off a loaded-for-project flag, not _tktBoardTickets.length (codex round-2 spin). ──
test("KLA-779: loaded-empty board counts as cached (no re-fetch spin on an empty project)", () => {
  // A dedicated flag is set on fetch completion (even when tickets is []).
  expect(HTML).toContain("let _tktBoardLoadedPid = null")
  expect(HTML).toContain("_tktBoardLoadedPid = projId")
  // renderTicketsView + fetchAndRenderTktBoard warm-cache checks must NOT require _tktBoardTickets.length.
  const rtv = extractFn(HTML, "function renderTicketsView(")
  expect(rtv).toContain("_tktBoardLoadedPid === projId && Array.isArray(_tktBoardTickets)")
  const far = extractFn(HTML, "async function fetchAndRenderTktBoard(")
  expect(far).toContain("const warmCache = projId && _tktBoardLoadedPid === projId && Array.isArray(_tktBoardTickets)")
})

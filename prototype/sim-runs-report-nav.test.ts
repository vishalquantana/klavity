// Clicking "Open report" on a Sim run must land on Sim Reports with that report's preview open.
//
// Four defects stacked on that one click. Each is pinned below. They were found by driving the real flow
// against a live server in a browser (dashboard + seeded Sim report), not by reading the code — the first
// three attempts at this looked right in source and still did nothing on screen.

import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const simRuns = readFileSync(join(import.meta.dir, "public/sim-runs.html"), "utf8")
const dashboard = readFileSync(join(import.meta.dir, "public/dashboard.html"), "utf8")

// The page's own link builder, executed rather than matched as text.
const feedbackLink = (fid: string, runId?: string) => {
  const fn = simRuns.match(/function feedbackLink\(fid, runId\)\{[\s\S]*?\n\}/)![0]
  return new Function("state", "projParam", `${fn}; return feedbackLink`)({ active: { id: "proj_1" } }, () => null)(fid, runId)
}

// (1) A run produces a Sim REPORT, which is deliberately kept off the Tickets board until accepted.
// ?ticket= is the TICKETS deep link: it opens the ticket page and calls setView("tickets") on the way,
// so the reader landed on a board that by definition cannot contain the report they clicked.
test("the run's report link targets Sim Reports, not the Tickets board", () => {
  const url = feedbackLink("fb_abc", "run_9")
  expect(url).toContain("#triage/fb_abc")
  expect(url).not.toContain("ticket=")
  expect(url).not.toContain("#tickets/")
  expect(url).toContain("project=proj_1")
  expect(url).toContain("fromRun=run_9")   // so the report can offer a way back to the run
})

test("both report links on the run page carry the run id", () => {
  const calls = [...simRuns.matchAll(/feedbackLink\(([^)]*)\)/g)].map((m) => m[1]).filter((a) => !a.startsWith("fid"))
  expect(calls.length).toBeGreaterThanOrEqual(2)
  for (const args of calls) expect(args).toContain("run.id")
})

// (2) This page renders inside the dashboard shell's #simDetailFrame, so a plain link navigated THE
// FRAME: a whole nested dashboard, which the shell then promoted via window.location.href — the
// destination was fetched and booted twice.
test("inside the dashboard frame, a report link navigates the top window", () => {
  expect(simRuns).toContain("if (window.top !== window.self) document.addEventListener('click'")
  expect(simRuns).toContain("window.top.location.href = h")
  // Modified clicks, in-page anchors and the in-place Sim/Studio frame swap must all be preserved.
  expect(simRuns).toContain("if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return")
  expect(simRuns).toContain("a.target === '_blank'")
  expect(simRuns).toContain("h.charAt(0) === '#'")
  expect(simRuns).toContain("window.parent.klavOpenSimDetail(h)")
  // The shell really does frame this page, and really does promote a stray frame navigation.
  expect(dashboard).toContain('#simDetailFrame[src^="/sim-runs"]')
  expect(dashboard).toContain("} else { window.location.href = l.pathname + l.search + l.hash; }")
})

// (3) THE one that actually kept the preview shut. The inbox's fallback sent EVERY report to Tickets,
// including ones still awaiting triage — and that fallback runs whenever the queue has not rendered yet,
// which on a cold load is always. Where the report lives has to decide where it opens.
test("a report still awaiting triage opens in Sim Reports, not Tickets", () => {
  expect(dashboard).toContain("const stillInInbox = !st || st === \"new\"")
  expect(dashboard).toContain('setView(stillInInbox ? "triage" : "tickets")')
  expect(dashboard).toContain('openSingleTicket(String(fid), "panel", stillInInbox ? "triage" : "tickets")')
  // A report that genuinely moved on still opens where it now lives, and still says so.
  expect(dashboard).toContain("That report is already ")
})

// (4) On a COLD load setView('triage') runs during boot, before the payload lands, so renderTriage()
// bailed on a not-yet-known project id — the queue stayed empty and the deep link was never claimed.
// Nothing retried it until the ~25s liveness poll. That is why it "worked sometimes".
test("Sim Reports repaints once the project is known, so a cold deep link is not stranded", () => {
  expect(dashboard).toContain('if (_view === "triage" && _triagePaintedPid !== (state.active && state.active.id) && typeof renderTriage === "function")')
  expect(dashboard).toContain('safeRender("triage", renderTriage)')
})

// The deep-linked report must be found even when a filter from an earlier visit would hide it.
test("the deep link searches the whole queue, not the filtered view", () => {
  expect(dashboard).toContain("const t = ((_triageItems && _triageItems.length) ? _triageItems : items).find(x => String(x.id) === String(fid))")
})

// Both consumers of the flag must still exist: whichever runs first nulls it, and both now open the
// report in the same place, so the race that produced "Opened in Tickets." is harmless.
test("the deep-link flag is always claimed by exactly one consumer", () => {
  expect(dashboard).toContain("window._pendingTriageFocus = decodeURIComponent(deepTriage[1]); setView('triage');")
  const consumers = [...dashboard.matchAll(/window\._pendingTriageFocus = null/g)]
  expect(consumers.length).toBe(2)
  expect(dashboard).toContain('if (t && typeof openSingleTicket === "function") openReportCockpit(String(fid), t)')
})

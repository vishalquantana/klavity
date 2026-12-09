// Session replay is reachable from where tests are run: the test case's execution-results table plays a run's recording inline (Replay button), says
// "Processing recording…" while it is still being encoded, and links to the report's session replay for runs that only have that.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const asp = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")
const walk = readFileSync(join(import.meta.dir, "public/autosims-walk.html"), "utf8")

test("[REGRESSION replay-link] a run with only a session replay (no video) still links to the report's replay section — but not while its video is being prepared or already playable inline", () => {
  // two "Replay" things side by side (the inline player and the session-replay link) is confusing: the link shows only when no video is ready or coming
  expect(asp).toContain("(r.hasReplay && r.recordingStatus !== 'ready' && r.recordingStatus !== 'processing') ? '<a class=\"btn btn-ghost btn-sm\" data-replay-link=\"'")
  expect(asp).toContain("'#replaySection")
  expect(asp).toContain("var reportHref = '/autosims/walk/'")          // same project/from params as the Report link
  expect(asp).not.toContain("'\">Report</a>'")                          // KD-3155 (Dev): the run table has no Report link; Replay/Steps/PDF cover a run here
})

// Inline player (new Modules & Test Cases view): a run with a saved video plays it right under its row; a run whose video is still being encoded says so and keeps refreshing until
// it is ready; one that could not be saved says so. Source-contract checks (the live behaviour is verified in the browser against a real run).
test("[REGRESSION replay-inline] a run with a ready recording toggles an inline <video> row under it, loading the recording endpoint only when opened", () => {
  expect(asp).toContain("r.recordingStatus === 'ready'")
  expect(asp).toContain('data-replay-toggle="')                                         // the Replay button toggles the inline player
  expect(asp).toContain("var openVideos = {}")                                          // open/closed state survives the table redraws (like openRuns)
  expect(asp).toContain('class="asp-video-row"')
  expect(asp).toMatch(/<video[^>]*data-run-video=/)                                      // the player itself
  expect(asp).toContain("/recording/video?project=")                                    // same endpoint the report page uses
  expect(asp).toContain("couldn’t play here")                                            // honest error + download fallback, not a dead frame
  expect(asp).toContain("Download recording")
})

test("[REGRESSION replay-processing] a run whose recording is still being encoded shows 'Processing recording…' and the table keeps refreshing until it resolves; a failed one says unavailable", () => {
  expect(asp).toContain("r.recordingStatus === 'processing'")
  expect(asp).toContain('data-recording-processing="')
  expect(asp).toContain("Processing recording")
  expect(asp).toContain("r.recordingStatus === 'failed'")
  expect(asp).toContain("Recording unavailable")
  // the refresh loop also runs for a finished run whose recording is pending (before: only while the run itself was running)
  expect(asp).toMatch(/runs\.some\(function \(r\) \{ return r\.status === 'running' \|\| r\.status === 'paused' \|\| r\.recordingStatus === 'processing' \}\)/)
})

test("[REGRESSION replay-link] the screen shown right after recording a test case offers Replay next to View report / Share / PDF, opening the report at the video (it falls back to the session replay)", () => {
  expect(asp).toContain('data-recorded-replay="')
  expect(asp).toContain("reportHref + '#recordingSection'")
  expect(asp.indexOf('data-recorded-replay="')).toBeLessThan(asp.indexOf('id="mwRunShare"'))   // in the same action row as View report
})

test("[REGRESSION replay-link] the older 'Walk recorded' panel (New AutoSim dialog) also offers Replay beside the PDF link, opening the report at the video", () => {
  const dash = readFileSync(join(import.meta.dir, "public/dashboard.html"), "utf8")
  expect(dash).toContain('data-recorded-replay="')
  expect(dash).toContain('+ "#recordingSection"')
  expect(dash.split('data-recorded-replay="').length - 1).toBe(2)                       // both panels (authoring progress + wizard)
  expect(dash).toContain("+ replayLink + pdfLink")
})

test("[REGRESSION replay-link] the report page scrolls to the section named by the link once both sections have loaded, and only for those two ids", () => {
  expect(walk).toContain("/^#(recordingSection|replaySection)$/.test(location.hash)")   // no arbitrary-id lookup from the URL
  expect(walk).toContain("Promise.all([_recLoaded,_replayLoaded])")
  expect(walk).toContain('want.style.display==="none") want=$("replaySection")')        // no video for this run -> fall back to the session replay
  for (const id of ["recordingSection", "replaySection"]) expect(walk).toContain(`id="${id}"`)
})

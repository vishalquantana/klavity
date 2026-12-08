// KLAVITYKLA: the Tickets board is rebuilt from scratch (board.innerHTML = "", then a fresh .kanban element is
// appended) on every renderTicketsKanban() call — including the silent ~15s boardRevTick poll and the ~25s
// dashboard poll, which fire while the user is idle and have nothing to do with anything the user did. A
// brand-new .kanban element always starts scrolled to 0, so a board scrolled right snapped back to the left a
// few seconds after the cursor went idle. renderTicketsKanban() is too large and too entangled with page state
// to extract and execute in isolation (it reaches dozens of other render/filter helpers + globals), so this
// guards the fix structurally: the scroll position of the OLD .kanban must be captured before board.innerHTML
// is cleared, and reapplied to the NEW .kanban before the mirror scrollbar (wireKanbanHScroll) re-syncs from it.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const HTML = readFileSync(join(import.meta.dir, "public", "dashboard.html"), "utf8").replace(/\r\n/g, "\n")

function extractFn(src: string, sig: string): string {
  const i = src.indexOf(sig); if (i < 0) throw new Error("not found: " + sig)
  let j = src.indexOf("{", i), d = 0
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}") { d--; if (d === 0) return src.slice(i, j + 1) } }
  throw new Error("unbalanced")
}

test("renderTicketsKanban captures the old board's scrollLeft before wiping it, and restores it on the new one", () => {
  const fn = extractFn(HTML, "function renderTicketsKanban(boardTickets)")
  const iCapture = fn.indexOf("_prevScrollLeft")
  const iWipe = fn.indexOf('board.innerHTML = ""')
  const iAppend = fn.indexOf("board.appendChild(boardEl)")
  const iRestore = fn.indexOf("boardEl.scrollLeft = _prevScrollLeft")
  const iHScroll = fn.indexOf("wireKanbanHScroll(board, boardEl)")
  expect(iCapture).toBeGreaterThan(-1)
  expect(iWipe).toBeGreaterThan(-1)
  expect(iAppend).toBeGreaterThan(-1)
  expect(iRestore).toBeGreaterThan(-1)
  expect(iHScroll).toBeGreaterThan(-1)
  // Capture must read the OLD .kanban (still in the DOM) before board.innerHTML clears it.
  expect(iCapture).toBeLessThan(iWipe)
  // Restore must apply to the NEW boardEl after it replaces the old one, before the mirror scrollbar
  // (wireKanbanHScroll's measure()) syncs itself from boardEl.scrollLeft — otherwise the mirror bar would
  // sync to 0 first and the board's own restored position would look right while the bottom bar lagged.
  expect(iRestore).toBeGreaterThan(iAppend)
  expect(iRestore).toBeLessThan(iHScroll)
})

test("the captured scrollLeft is read from board's CURRENT .kanban child, not a stale/global reference", () => {
  const fn = extractFn(HTML, "function renderTicketsKanban(boardTickets)")
  expect(fn).toContain('board.querySelector(".kanban")')
})

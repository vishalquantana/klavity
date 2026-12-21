// KD-3262: the readable reason for a failed run step. A red step's evidence records what went wrong, in different fields by failure kind:
//   error        the full message (a Playwright timeout, a sign-in rejection ...)
//   blockReason  why an action was blocked
//   reason       a short code (checkpoint_failed, checkpoint_gone, element_gone, vision_regression, action_failed ...)
//   checkpoint   the text of the check that failed ("Contact name ... is displayed under Contact Details")
//   rationale    the AI's plain-language explanation of what it saw instead
// The test case page shows ONE sentence per failed step, in that order of usefulness, cut to a readable length.

const MAX_CHARS = 300

const clean = (v: unknown): string =>
  typeof v === "string"
    // Playwright messages carry a call log with terminal colour codes; keep the first lines of readable text.
    ? v.replace(/\u001b\[[0-9;]*m/g, "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 3).join(" ")
    : ""

const cap = (s: string) => (s.length > MAX_CHARS ? s.slice(0, MAX_CHARS - 1) + "…" : s)
const humanize = (code: string) => { const t = code.replace(/_/g, " ").trim(); return t.charAt(0).toUpperCase() + t.slice(1) }
const stop = (s: string) => (/[.!?]$/.test(s) ? s : s + ".")

/** The message to show for a step, or null when its evidence records none. Pure: safe to call from any route. */
export function stepFailureMessage(evidenceJson: unknown): string | null {
  let e: Record<string, unknown> = {}
  try {
    const parsed = typeof evidenceJson === "string" ? JSON.parse(evidenceJson || "{}") : evidenceJson
    if (parsed && typeof parsed === "object") e = parsed as Record<string, unknown>
  } catch {
    return null
  }
  const error = clean(e.error), block = clean(e.blockReason), check = clean(e.checkpoint), why = clean(e.rationale)
  const code = typeof e.reason === "string" ? e.reason.trim() : ""
  // 1. A recorded error / block reason says exactly what happened.
  if (error) return cap(error)
  if (block) return cap(block)
  // 2. A failed check: say WHICH check, and why when the AI explained it.
  if (check && (code === "checkpoint_failed" || code === "vision_regression" || code === "checkpoint_gone" || code === "vision_low_confidence" || !code)) {
    const head = `Check failed: ${check}`
    if (code === "checkpoint_gone") return cap(`${head} — the element to check was not found on the page.`)
    if (why) return cap(`${head} — ${why}`)
    if (code === "checkpoint_failed") return cap(`${head} — the page did not match what was expected.`)
    return cap(stop(head))
  }
  // 3. Other known codes, in words.
  if (code === "element_gone") return cap(why ? `The element for this step was not found on the page — ${why}` : "The element for this step was not found on the page.")
  if (code === "ambiguous_selector") return "More than one element matched this step, so it could not tell which one to use."
  if (code === "vision_low_confidence") return cap(why ? `Could not confirm this step on the page — ${why}` : "Could not confirm this step on the page (low confidence).")
  if (why) return cap(stop(why))
  if (code) return cap(humanize(code))
  return null
}

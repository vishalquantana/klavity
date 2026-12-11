// KD-3263: while recording, an application that rejects a submit must not be sent the same data again.
// Pure apart from the page probe - unit-tested in trails-app-error.test.ts.

/** Runs in the browser; self-contained. Text of the VISIBLE error messages on the page. */
export function visibleErrorTextsInPage(): string[] {
  const out: string[] = []
  const nodes = document.querySelectorAll('[role="alert"],[class*="error" i],[class*="alert" i],[class*="danger" i],[class*="invalid" i],[class*="toast" i],[class*="snackbar" i]')
  for (const el of Array.from(nodes)) {
    const r = (el as HTMLElement).getBoundingClientRect()
    const cs = getComputedStyle(el as HTMLElement)
    if (!(r.width > 0 && r.height > 0) || cs.visibility === "hidden" || cs.display === "none") continue
    const text = ((el as HTMLElement).innerText || "").replace(/\s+/g, " ").trim()
    // Long text is a layout container that merely has "error" or "alert" in its class, not a message.
    if (!text || text.length > 200 || out.includes(text)) continue
    if (/invalid|incorrect|wrong|fail(ed|ure)?\b|error|expired|try again|does not match|not recogni[sz]ed|unable to|denied|locked/i.test(text)) out.push(text)
  }
  return out.slice(0, 5)
}

/**
 * Remembers which submit the application answered with an error. The error is forgotten once the data changes,
 * so correcting a field and submitting again is still allowed.
 */
export function appErrorGuard() {
  const values = new Map<string, string>()
  let failed: { key: string; error: string } | null = null
  return {
    /** A field was filled / an option picked. */
    input(selector: string, value: string) {
      if (values.get(selector) !== value) failed = null
      values.set(selector, value)
    },
    /** A submit ran: `before` / `after` are the visible errors around it. Only a NEW message counts. */
    submitted(key: string, before: string[], after: string[]) {
      const error = after.find((t) => !before.includes(t))
      if (error) failed = { key, error }
    },
    /** The error the application already gave for this submit with the same data, or null. */
    rejected(key: string): string | null {
      return failed?.key === key ? failed.error : null
    },
  }
}

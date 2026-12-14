// KD-3263: while recording, an application that rejects a submit must not be sent the same data again.
// Pure apart from the page probe - unit-tested in trails-app-error.test.ts.

/**
 * Runs in the browser; self-contained. The VISIBLE error messages on the page, found by what they say and how they
 * look, not by CSS class: PX4 shows "Username/Password is Incorrect. You have -5 attempt(s) left" as plain red text
 * in an element with a generated class name. A short text is an error when it uses error wording OR is red.
 */
export function visibleErrorTextsInPage(): string[] {
  const WORDS = /incorrect|invalid|wrong|fail(ed|ure)?\b|error|expired|try again|does not match|not recogni[sz]ed|unable to|denied|locked|attempt\(?s?\)? left|not allowed|is required|already exists|not found/i
  const out: string[] = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let visited = 0
  for (let n = walker.nextNode(); n && visited < 5000; n = walker.nextNode()) {
    visited++
    const text = (n.nodeValue || "").replace(/\s+/g, " ").trim()
    if (text.length < 4 || text.length > 160 || out.includes(text)) continue
    const el = n.parentElement
    if (!el || el.closest('script,style,noscript,option,button,[role="button"],[hidden],[aria-hidden="true"]')) continue
    const r = el.getBoundingClientRect()
    if (!(r.width > 0 && r.height > 0)) continue
    const cs = getComputedStyle(el)
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) continue
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(cs.color)
    const red = !!m && Number(m[1]) >= 170 && Number(m[2]) <= 90 && Number(m[3]) <= 90
    if (red || WORDS.test(text)) out.push(text)
  }
  return out.slice(0, 5)
}

/**
 * Remembers which submit the application answered with an error. The error is forgotten once the data changes
 * (a value that has not been entered before), so correcting a field and submitting again is still allowed.
 */
export function appErrorGuard() {
  const seen = new Set<string>()
  let failed: { key: string; error: string } | null = null
  return {
    /** A field was filled / an option picked. Compared by value, not field: the same box can change id between steps. */
    input(value: string) {
      if (value && !seen.has(value)) failed = null
      seen.add(value)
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

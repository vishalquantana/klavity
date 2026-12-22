// Replay sign-in waiting (lib/trails-runner.ts). Pure apart from the injected page probe - unit-tested in trails-auth-wait.test.ts.
//
// Problem (session auth_ad118728, verification replay): the replay clicked Login and immediately went on to the next step, which types the
// security code. The code page had not appeared yet (the app takes several seconds), so that step failed, and every later step - including
// the business actions - was attempted against a half-signed-in page. Fix: after an authentication submit, wait for a MEANINGFUL
// transition (code page, signed-in app, redirect, or an explicit rejection); on timeout or rejection stop the walk instead of going on.

export type AuthState = "email" | "password" | "otp" | "app" | "error" | "unknown"

/** The minimal page surface needed (Playwright's Page satisfies it). */
export interface AuthProbePage { url(): string; evaluate<T>(fn: () => T): Promise<T> }

/** Runs in the browser. Looks only at VISIBLE controls. Returns the sign-in state of the current document. */
export function probeAuthStateInPage(): AuthState {
  const vis = (el: Element): boolean => {
    const r = (el as HTMLElement).getBoundingClientRect()
    const cs = getComputedStyle(el as HTMLElement)
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"
  }
  const inputs = Array.from(document.querySelectorAll("input,textarea")).filter(vis) as HTMLInputElement[]
  const OTP = /otp|one[-_\s]?time|verification|verify[-_\s]?code|security[-_\s]?code|auth(entication)?[-_\s]?code|passcode|2fa|mfa|totp/i
  const meta = (i: HTMLInputElement) => [i.id, i.name, i.placeholder, i.getAttribute("aria-label"), i.getAttribute("autocomplete")].join(" ")
  const alertText = Array.from(document.querySelectorAll('[role="alert"],.error,.alert-danger,.invalid-feedback,.text-danger'))
    .filter(vis).map((e) => (e.textContent || "").toLowerCase()).join(" ")
  if (/invalid|incorrect|wrong|failed|expired|try again|does not match|not recogni[sz]ed/.test(alertText)) return "error"
  if (inputs.some((i) => OTP.test(meta(i)) || i.getAttribute("autocomplete") === "one-time-code")) return "otp"
  if (inputs.some((i) => i.type === "password")) return "password"
  if (inputs.some((i) => i.type === "email" || /e-?mail|user(name)?|identity|login/i.test(meta(i)))) return "email"
  return "app"
}

export async function detectAuthState(page: AuthProbePage): Promise<AuthState> {
  try { return await page.evaluate(probeAuthStateInPage) } catch { return "unknown" }
}

/** Click on a control that submits an authentication step (matched by its accessible name). */
export function isAuthSubmitLabel(name: string | null | undefined): boolean {
  return /^\s*(log\s*in|login|sign\s*in|submit|verify|continue|next|confirm|send( me a)? code)\b/i.test(String(name ?? ""))
}

export type AuthWaitResult =
  | { ok: true; state: AuthState; reason: "otp-page" | "signed-in" | "redirect" | "page-changed" | "not-an-auth-page" }
  | { ok: false; state: AuthState; reason: "rejected" | "timeout"; message: string }

/**
 * Wait after an authentication submit. `before` is the state (and URL) captured BEFORE the click.
 *   - before is not an auth state (an ordinary page)      -> nothing to wait for
 *   - the page reaches the code page / the signed-in app / a new URL / any different auth state -> ok
 *   - the page shows an explicit rejection                 -> not ok ("rejected")
 *   - nothing changes within `timeoutMs`                   -> not ok ("timeout")
 * `sleep` is injectable for tests. Never throws.
 */
export async function waitForAuthTransition(
  page: AuthProbePage, before: { state: AuthState; url: string }, opts: { timeoutMs: number; pollMs?: number; sleep?: (ms: number) => Promise<void>; now?: () => number },
): Promise<AuthWaitResult> {
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  const now = opts.now ?? Date.now
  const poll = opts.pollMs ?? 250
  if (before.state !== "email" && before.state !== "password" && before.state !== "otp") return { ok: true, state: before.state, reason: "not-an-auth-page" }
  const start = now()
  let last: AuthState = before.state
  let appSeen = 0   // a document that is mid-navigation briefly has no form at all: "signed in" must be seen on two consecutive polls
  for (;;) {
    last = await detectAuthState(page)
    appSeen = last === "app" ? appSeen + 1 : 0
    if (last === "error") return { ok: false, state: last, reason: "rejected", message: "sign-in was rejected by the site (an error message is showing). The run stopped before any business step." }
    if (last === "otp" && before.state !== "otp") return { ok: true, state: last, reason: "otp-page" }
    if (appSeen >= 2) return { ok: true, state: last, reason: "signed-in" }
    if (page.url() !== before.url) return { ok: true, state: last, reason: "redirect" }
    if (last !== before.state && last !== "unknown" && last !== "app") return { ok: true, state: last, reason: "page-changed" }   // "app" needs two polls (above)
    if (now() - start >= opts.timeoutMs) {
      return { ok: false, state: last, reason: "timeout", message: `sign-in did not complete within ${Math.round(opts.timeoutMs / 1000)}s: the page is still showing the ${last} sign-in screen. The run stopped before any business step.` }
    }
    await sleep(poll)
  }
}

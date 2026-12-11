// Pure guards used by the AutoSim authoring loop (lib/trails-author.ts). No I/O, no browser - unit-tested in trails-author-guards.test.ts.
//
// Demo-stability fixes from the investigation of session auth_ad118728 (a run that navigated to a different site, signed in a second time,
// clicked the same control twice and stored a typed security code in its saved steps):
//   1. Cross-origin navigation protection  (checkNavigationOrigin)
//   2. Repeated-click protection           (clickRepeatKey / isRepeatedClick)
//   4. Secret redaction for persisted data (classifySecretField / redactedValueFor / scrubLiterals)
import { sha256hex } from "./crypto"

// ── 1. Cross-origin navigation ───────────────────────────────────────────────────────────────────────────────────────────────────

/** `scheme://host[:port]` of a URL, or null when it is not a usable http(s) URL. Relative URLs resolve against `base`. */
export function originOf(url: string, base?: string): string | null {
  try {
    const u = new URL(url, base)
    return u.protocol === "http:" || u.protocol === "https:" ? u.origin : null
  } catch { return null }
}

/** Trusted extra origins: AUTOSIM_TRUSTED_ORIGINS = comma/space separated full origins (scheme required). Invalid entries are ignored. */
export function trustedOriginsFromEnv(env: Record<string, string | undefined> = process.env): string[] {
  const out: string[] = []
  for (const part of String(env.AUTOSIM_TRUSTED_ORIGINS ?? "").split(/[\s,]+/)) {
    if (!part) continue
    const o = originOf(part)
    if (o && !out.includes(o)) out.push(o)
  }
  return out
}

export type NavigationCheck = { allowed: true } | { allowed: false; reason: string }

/**
 * May the drive navigate to `target`? Allowed: the same origin as the AutoSim's configured base URL (a relative target is same-origin by
 * construction), or an explicitly trusted origin. Anything else (another site, or a non-http(s) scheme such as javascript:/data:/file:)
 * is rejected with a plain-language reason. The target is never rewritten.
 */
export function checkNavigationOrigin(target: string, baseUrl: string, trusted: string[] = []): NavigationCheck {
  const baseOrigin = originOf(baseUrl)
  const targetOrigin = originOf(target, baseUrl)
  if (!targetOrigin) {
    return { allowed: false, reason: `navigation blocked: "${shorten(target)}" is not a web address this AutoSim may open (only http/https pages of the application are allowed).` }
  }
  if (!baseOrigin) return { allowed: true }          // no usable base URL to compare with: nothing to enforce
  if (targetOrigin === baseOrigin) return { allowed: true }
  if (trusted.includes(targetOrigin)) return { allowed: true }
  return {
    allowed: false,
    reason:
      `navigation blocked: the objective asked to open ${targetOrigin}, which is a different site than this AutoSim's application (${baseOrigin}). ` +
      `The sign-in for ${baseOrigin} does not carry over to another site, so the run would have to sign in again. ` +
      `Open a page on ${baseOrigin} instead, or have an admin add ${targetOrigin} to AUTOSIM_TRUSTED_ORIGINS if the other site is intended.`,
  }
}

function shorten(s: string): string { const t = String(s ?? ""); return t.length > 80 ? t.slice(0, 77) + "..." : t }

// ── 2. Repeated clicks ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A DOM snapshot reduced to a stable state key: kref numbers are renumbered on every capture, so they are masked before hashing. */
export function domStateKey(dom: string): string {
  return sha256hex(String(dom ?? "").replace(/data-kref="e\d+"/g, 'data-kref="??"'))
}

/** Identity of a click: which control, on which page. */
export function clickRepeatKey(selector: string | null | undefined, url: string): string {
  return `${selector ?? ""}|${url}`
}

export interface ExecutedClick { key: string; domKey: string; url: string }

/**
 * Is this click request a repeat of the click that was just executed? Yes only when it is the same control on the same page AND the page
 * state has not changed since that click was issued (same DOM state): the model asked again merely because it saw nothing happen yet.
 * Any change of page state makes it a distinct action (a reloaded list, a new row, a dialog), which is allowed.
 */
export function isRepeatedClick(last: ExecutedClick | null, key: string, domKeyNow: string): boolean {
  return !!last && last.key === key && last.domKey === domKeyNow
}

// ── 4. Secret redaction ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export type SecretKind = "password" | "otp"

const OTP_NAME = /otp|one[-_\s]?time|verification|verify[-_\s]?code|security[-_\s]?code|auth(entication)?[-_\s]?code|passcode|2fa|mfa|totp|authenticator/i

/** What a typed field is, as far as secrecy goes. Looks at the field's type, autocomplete, id/name/placeholder/label and the selector. */
export function classifySecretField(f: { inputType?: unknown; accessibleName?: unknown; ariaLabel?: unknown; id?: unknown; name?: unknown; placeholder?: unknown; autocomplete?: unknown; selector?: unknown } | null | undefined): SecretKind | null {
  if (!f) return null
  const type = String(f.inputType ?? "").toLowerCase()
  if (type === "password") return "password"
  const ac = String(f.autocomplete ?? "").toLowerCase()
  if (ac === "one-time-code") return "otp"
  const hay = [f.accessibleName, f.ariaLabel, f.id, f.name, f.placeholder, f.selector].map((x) => String(x ?? "")).join(" ")
  if (OTP_NAME.test(hay)) return "otp"
  if (/pass(word|wd)\b|\bpwd\b/i.test(hay)) return "password"
  return null
}

const CRED_REF = /\{\{\s*cred:/i

/** True when a value is already a credential placeholder (or an earlier redaction marker) rather than a literal. */
export function isPlaceholderValue(v: unknown): boolean {
  const s = String(v ?? "")
  return CRED_REF.test(s) || /^\{\{redacted:/i.test(s)
}

/** The text stored INSTEAD of a literal secret: the account's credential placeholder when there is one, else an inert marker. */
export function redactedValueFor(kind: SecretKind, testAccountName: string | null | undefined): string {
  return testAccountName ? `{{cred:${testAccountName}:${kind}}}` : `{{redacted:${kind}}}`
}

/** Replace every occurrence of each literal secret in `text` with `[redacted]`. Literals shorter than 4 characters are ignored (too ambiguous). */
export function scrubLiterals(text: string | null | undefined, literals: Iterable<string>): string {
  let out = String(text ?? "")
  for (const lit of literals) {
    if (typeof lit === "string" && lit.length >= 4) out = out.split(lit).join("[redacted]")
  }
  return out
}

// ── Business-changing control classification (shared by authoring + replay; pure) ─────────────────────────
/**
 * Business-changing actions that must not run twice by accident. Deliberately narrow: NOT "submit" / "send" / "next" / "log in" -
 * those are auth and navigation controls the authoring loop legitimately re-clicks (resend a code, retry a login).
 */
export const COMMIT_VERB_RE = /\b(complete|save|confirm|delete|remove|approve|reject|finali[sz]e|archive)\b/i
/** Broader set used by REPLAY to decide a click must never be auto-retried (a retry may repeat a mutation that already applied). */
export const REPLAY_NO_RETRY_RE = /\b(complete|save|confirm|delete|remove|approve|reject|finali[sz]e|archive|submit|send|pay|purchase|place order|transfer|publish|create|add|cancel|update)\b/i

type Labelled = { accessibleName?: unknown; text?: unknown; innerText?: unknown; ariaLabel?: unknown; resolvedSelector?: unknown; id?: unknown; inputType?: unknown } | null | undefined
function matchVerb(t: Labelled, re: RegExp): string | null {
  if (!t) return null
  const it = String(t.inputType ?? "").toLowerCase()
  if (it === "checkbox" || it === "radio") return null
  const norm = (v: unknown) => String(v ?? "").replace(/[_\-./#:\[\]()"'=]+/g, " ").trim()
  const labels = [t.accessibleName, t.text, t.innerText, t.ariaLabel].map(norm).filter(Boolean)
  const candidates = labels.length ? labels : [norm(t.id), norm(t.resolvedSelector)].filter(Boolean)
  for (const c of candidates) { const m = c.match(re); if (m) return m[1].toLowerCase() }
  return null
}
export function commitVerbOf(t: Labelled): string | null { return matchVerb(t, COMMIT_VERB_RE) }
/** The business-changing verb of a control for REPLAY purposes (broader than commitVerbOf), or null. */
export function replayMutationVerbOf(t: Labelled): string | null { return matchVerb(t, REPLAY_NO_RETRY_RE) }

/** A click on this only focuses a text field (typing comes next) - it submits nothing, so it is never a commit. */
const TEXT_INPUT_TYPES = new Set(["text", "email", "tel", "number", "password", "search", "url", "date", "datetime-local", "month", "time", "week"])
export function isTextEntryField(fp: { inputType?: unknown; domPath?: unknown } | null | undefined): boolean {
  if (!fp) return false
  if (typeof fp.inputType === "string") return TEXT_INPUT_TYPES.has(fp.inputType.toLowerCase())
  return /(^|>)textarea:nth-of-type\(\d+\)$/.test(String(fp.domPath ?? ""))
}

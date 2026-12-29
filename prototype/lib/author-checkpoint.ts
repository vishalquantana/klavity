// R1: the ONE definition of a usable AuthorCheckpoint, plus the user-facing wording for stall reasons.
//
// Pure module (no imports at runtime) so lib/db.ts (boot sweep, stale reaper) and lib/trails-author.ts (resumable list,
// resume gate, runAuthorNow's final checkpoint verdict) share exactly the same rule instead of each carrying a slightly
// different one.
//
// "Usable" = the original KLA-57 format: the six REQUIRED fields below. Fields added later (autoAdvanceClicks,
// unconfirmedCommitPending, commitNudgeCount, proactiveVerifyFails) are optional for back-compat and are NOT checked, so
// every legacy checkpoint stays valid.
import type { AuthorCheckpoint } from "./trails-author"

/** A URL Resume can navigate to: parseable, and not a blank/error placeholder page. */
export function isUsableCheckpointUrl(u: unknown): u is string {
  if (typeof u !== "string" || !u.trim()) return false
  if (/^(about:blank|chrome-error:)/i.test(u)) return false
  try { new URL(u); return true } catch { return false }
}

const isCount = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0

/** Is this parsed value a checkpoint Resume can actually use? */
export function isUsableCheckpoint(cp: unknown): cp is AuthorCheckpoint {
  const c = cp as any
  if (!c || typeof c !== "object" || Array.isArray(c)) return false
  if (!Array.isArray(c.traj) || c.traj.length === 0) return false
  if (!c.traj.every((s: any) => s && typeof s === "object" && typeof s.action === "string" && s.action.length > 0)) return false
  if (!Array.isArray(c.history) || !c.history.every((h: unknown) => typeof h === "string")) return false
  if (!Number.isInteger(c.stepIdx) || c.stepIdx < 0) return false
  if (!isCount(c.llmCalls) || !isCount(c.costUsd)) return false
  return isUsableCheckpointUrl(c.lastUrl)
}

/** Parse a stored `checkpoint_json` value; returns the checkpoint only if it is valid JSON AND usable, else null. */
export function usableCheckpointFromJson(raw: unknown): AuthorCheckpoint | null {
  if (raw == null || raw === "") return null
  try {
    const parsed = JSON.parse(String(raw))
    return isUsableCheckpoint(parsed) ? parsed : null
  } catch { return null }
}

/**
 * R2: does a failed resume child hold progress the prior does not have? True only if the child's checkpoint is usable (the shared
 * rule above) AND strictly further along: more trajectory steps, or the same steps with more model calls. A child starts from its
 * prior's trajectory, so its checkpoint extends the prior's; an unusable or not-newer checkpoint never replaces the prior's.
 */
export function isNewerUsableCheckpoint(child: unknown, prior: unknown): boolean {
  if (!isUsableCheckpoint(child)) return false
  if (!isUsableCheckpoint(prior)) return true
  return child.traj.length > prior.traj.length || (child.traj.length === prior.traj.length && child.llmCalls > prior.llmCalls)
}

/**
 * KD-3334: what the run was waiting for, per watchdog stage (the names passed to bounded() / named() in trails-author.ts).
 * First match wins, so the specific names come before the broad ones. `during` completes "AutoSim waited N seconds, but ...";
 * `after` completes "AutoSim got stuck for N seconds right after ..." (the stage had finished, so it is not itself the cause).
 */
const WATCHDOG_STAGES: Array<{ match: RegExp; during: string; after: string; tip: string }> = [
  { match: /author model call|objective verification call/, during: "the AI service did not respond", after: "getting an answer from the AI service", tip: "This is usually temporary." },
  { match: /save step|save checkpoint|screenshot upload/, during: "the run's progress could not be saved because Klavity's storage did not respond", after: "saving the run's progress", tip: "This is usually temporary." },
  { match: /credential lookup/, during: "the saved login details could not be loaded", after: "loading the saved login details", tip: "Check the test account for this AutoSim." },
  { match: /file lookup/, during: "the attached file could not be loaded", after: "loading the attached file", tip: "Check the file attached to this AutoSim." },
  { match: /file upload/, during: "the page did not finish accepting the file upload", after: "uploading a file to the page", tip: "Check that the upload works on the site and the file is not too large." },
  { match: /sign[- ]in/, during: "signing in to the app did not finish", after: "signing in to the app", tip: "Check that the site's login is working." },
  { match: /\bopen page|page load/, during: "the page did not finish loading", after: "opening a page", tip: "Check that the site is up and opens normally." },
  { match: /snapshot|screenshot|live-frame|settle|wait before/, during: "the page did not respond while AutoSim was reading it", after: "reading the page", tip: "The page may be very slow or frozen." },
  { match: /wait for element/, during: "the page did not respond while AutoSim was waiting for an element to appear", after: "waiting for an element to appear", tip: "Check that the element shows up on the page." },
  { match: /^wait$/, during: "the page did not respond during a wait step", after: "a wait step", tip: "The page may be very slow or frozen." },
  { match: /fingerprint|selector|locator|target check|select check|count$/, during: "the page did not respond while AutoSim was looking for an element", after: "looking for an element on the page", tip: "The page may be very slow or frozen." },
  { match: /error messages|checkbox state|field value|selected option/, during: "the page did not respond while AutoSim was reading it", after: "reading the page", tip: "The page may be very slow or frozen." },
  { match: /click/, during: "the page did not respond to a click", after: "clicking on the page", tip: "The page may be very slow or frozen." },
  { match: /^(type|clear field)$/, during: "the page did not respond while AutoSim was filling in a field", after: "filling in a field", tip: "The page may be very slow or frozen." },
  { match: /^select$/, during: "the page did not respond while AutoSim was choosing a dropdown option", after: "choosing a dropdown option", tip: "The page may be very slow or frozen." },
  { match: /^(key press|hover)$/, during: "the page did not respond to a key press or mouse move", after: "a key press or mouse move", tip: "The page may be very slow or frozen." },
  { match: /^assert/, during: "the page did not respond while AutoSim was checking the result", after: "checking the result on the page", tip: "The page may be very slow or frozen." },
  { match: /browser|reopen page|recording|^starting$/, during: "the test browser did not respond", after: "opening the test browser", tip: "This is usually temporary." },
]

/** KD-3334: the plain-language cause of a step-watchdog stop. An unknown stage keeps the generic sentence; its internal name is never shown. */
function watchdogCause(reason: string): string {
  const m = /no progress for (\d+)s at "([^"]*)"/i.exec(reason)
  if (!m) return "AutoSim stopped making progress, so the run was ended."
  const secs = `${m[1]} second${m[1] === "1" ? "" : "s"}`
  const finished = m[2].startsWith("after ")
  const name = finished ? m[2].slice("after ".length) : m[2]
  const stage = WATCHDOG_STAGES.find((s) => s.match.test(name))
  if (!stage) return `AutoSim stopped making progress for ${secs}, so the run was ended.`
  return finished
    ? `AutoSim got stuck for ${secs} right after ${stage.after}, so the run was ended.`
    : `AutoSim waited ${secs}, but ${stage.during}, so the run was ended. ${stage.tip}`
}

/**
 * Wording the dashboard may show for an author session's stall reason. The persisted `stall_reason` keeps the technical
 * detail (raw browser/database error text, internal persistence notes) for diagnostics; this strips those notes and
 * replaces internal wording with plain language. It never invents a different cause: unknown reasons pass through
 * (minus the persistence notes).
 *
 * Resume wording depends on the ACTUAL session state, never on the stored text alone. The caller must pass the session:
 *   - resumable  = status is stalled/needs_auth AND its checkpoint passes the shared rule (isUsableCheckpoint).
 *   - resumable  -> may say "You can resume it." / "Resume will continue from the last saved progress."
 *   - failed, or stalled/needs_auth with a missing or unusable checkpoint -> NEVER any resume wording; says to start a new run.
 *   - running / crystallized etc. -> reason is only cleaned of internals, no advice is added.
 */
export function userFacingStallReason(
  reason: string | null | undefined,
  session: { status: string; checkpoint?: unknown },
): string | null {
  if (!reason) return null
  let r = String(reason)
  const latestNotSaved = /\[latest checkpoint not saved[^\]]*\]/i.test(r)
  const notSaved = /\[checkpoint not saved[^\]]*\]/i.test(r)
  r = r.replace(/\s*\[[^\]]*checkpoint not saved[^\]]*\]/gi, "").trim()
  if (/checkpoint not saved/i.test(r)) r = "AutoSim stopped."   // malformed note: never leak it
  // KD-3266: the machine lost its internet connection (DNS / refused / reset / browser net errors). Matched on the error CODES, not
  // on the "network error:" prefix every model failure carries, so a plain model timeout is not mislabelled as a lost connection.
  const offline = /\b(enotfound|eai_again|enetunreach|enetdown|ehostunreach|econnrefused|econnreset)\b|getaddrinfo|fetch failed|err_internet_disconnected|err_name_not_resolved|err_network_changed|err_connection_(refused|reset|closed|timed_out)/i.test(r)
  const recoverableBase =
    /^browser\/page problem/i.test(r) ? "The browser closed unexpectedly while AutoSim was working."
    : /^network error/i.test(r) ? "The connection dropped while AutoSim was working."
    : /step watchdog/i.test(r) ? watchdogCause(r)
    : /^interrupted by a server restart/i.test(r) ? "The server restarted while AutoSim was working."
    : /^stale heartbeat/i.test(r) ? "AutoSim stopped responding."
    : offline ? "The internet connection was lost while AutoSim was working, so it could not reach the AI service or the app. Check your connection."
    : null

  const pausedStatus = session.status === "stalled" || session.status === "needs_auth"
  const resumable = pausedStatus && isUsableCheckpoint(session.checkpoint)
  const needsAdvice = pausedStatus || session.status === "failed"

  if (resumable) {
    if (latestNotSaved) return `${recoverableBase ?? stripResumeBoilerplate(r) ?? "AutoSim stopped."} Resume will continue from the last saved progress.`.trim()
    return recoverableBase ? `${recoverableBase} You can resume it.` : (r || null)
  }
  if (!needsAdvice) return recoverableBase ?? (r || null)

  // Not resumable (failed, or paused with no usable checkpoint): no resume wording of any kind - start a new run.
  const base = (recoverableBase ?? stripResumeBoilerplate(r) ?? "AutoSim stopped.").replace(/[\s,.\u2014-]*please retry\.?$/i, "").trim()
  const sentence = /[.!?]$/.test(base) ? base : `${base}.`
  return notSaved
    ? `${sentence} Its progress could not be saved, so it can't be resumed. Please start a new run.`
    : `${sentence} Please start a new run.`
}

/**
 * What the user sees when a resume is refused (HTTP 409). The engine's refusal reasons are short internal sentences
 * ("resume session is not paused"); this turns each into plain language with the next step, and replaces anything it does not
 * recognise (raw database errors, stack traces, paths) with a generic sentence - internals never reach the dashboard.
 */
export function userFacingResumeError(message: unknown): string {
  const m = String(message ?? "")
  if (/^resume session is not paused$/i.test(m)) return "This AutoSim is not paused, so it can't be resumed. Please start a new run."
  if (/^resume session is too old$/i.test(m)) return "This paused AutoSim is too old to resume (paused for more than 7 days). Please start a new run."
  if (/^resume session has no usable checkpoint$/i.test(m)) return "This AutoSim has no usable checkpoint to resume from. Please start a new run."
  if (/^resume session is already being resumed$/i.test(m)) return "This AutoSim is already being resumed by another attempt."
  if (/^resume session is already claimed$/i.test(m)) return "Another resume of this AutoSim just started. Please wait for it instead of resuming again."
  return "This AutoSim can't be resumed right now. Please start a new run."
}

/** Drops the engine's own "Resume to continue from the last checkpoint." tail; returns null if nothing is left. */
function stripResumeBoilerplate(r: string): string | null {
  const s = r.replace(/\s*Resume to continue from the last checkpoint\.?/i, "").trim()
  return s || null
}

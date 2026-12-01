// The "journey" of a Trail = what the authoring run ACTUALLY did (executed / skipped / failed steps + evidence), as opposed to the
// Trail's replayable steps (which only hold what should be repeated). Read-only view over existing data (author_sessions.steps_json
// + the Trail); no schema change. Pure: callers pass the rows in.
import type { AuthorStepLog } from "./trails-author"
import { stepOutcomeOf } from "./trails-author"

export type JourneyStatus = "success" | "partial" | "failed"
export interface JourneyStep {
  idx: number
  op: string
  outcome: "executed" | "skipped" | "failed"
  rationale: string
  selector: string | null
  value: string | null
  url: string
  error?: string
  skipNote?: string
  screenshotUrl?: string
}
export interface Journey {
  sessionId: string
  /** the Trail's stored intent: literal secrets are already scrubbed from it (the raw session objective is not exposed here) */
  objective: string
  authoringStatus: string
  verificationVerdict: "green" | "amber" | "red" | null
  objectiveVerified: boolean | null
  status: JourneyStatus
  statusReason: string
  counts: { executed: number; skipped: number; failed: number; /** steps performed by the earlier session of a resumed run (not executed by this one, and not a problem) */ carriedOver?: number }
  steps: JourneyStep[]
}

export function buildJourney(
  session: { id: string; status: string; steps: AuthorStepLog[]; verificationVerdict?: "green" | "amber" | "red" | null; objectiveVerified?: boolean | null; stallReason?: string | null },
  trail: { intent?: string | null; name?: string | null },
  shotUrl: (stepIdx: number) => string,
): Journey {
  const steps: JourneyStep[] = (session.steps ?? []).map((s) => {
    const outcome = stepOutcomeOf(s)
    return {
      idx: s.idx, op: s.op, outcome, rationale: s.rationale ?? "", selector: s.selector ?? null, value: s.value ?? null, url: s.url ?? "",
      ...(s.error ? { error: s.error } : {}), ...(s.skipNote ? { skipNote: s.skipNote } : {}),
      ...(s.screenshotKey ? { screenshotUrl: shotUrl(s.idx) } : {}),
    }
  })
  const counts = { executed: 0, skipped: 0, failed: 0 }
  let carried = 0
  for (const s of steps) { if (s.op === "resumed") carried++; else counts[s.outcome]++ }
  if (carried) (counts as any).carriedOver = carried
  const verdict = session.verificationVerdict ?? null
  const verified = session.objectiveVerified ?? null

  let status: JourneyStatus, statusReason: string
  if (session.status !== "crystallized") {
    status = "failed"; statusReason = session.stallReason || `Authoring ended ${session.status}; no replayable Trail was completed.`
  } else if (verdict === "red") {
    status = "failed"; statusReason = "The Trail was recorded but its verification replay failed."
  } else if (verified === false) {
    status = "partial"; statusReason = "The steps ran, but the objective's outcome was not confirmed."
  } else if (counts.failed || counts.skipped || verdict === "amber") {
    status = "partial"
    statusReason = [counts.failed ? `${counts.failed} step(s) failed` : "", counts.skipped ? `${counts.skipped} step(s) skipped` : "", verdict === "amber" ? "replay needed adapting" : ""].filter(Boolean).join(", ") + "."
  } else {
    status = "success"; statusReason = verified === true ? "All steps executed and the objective's outcome was confirmed." : "All steps executed."
  }
  return { sessionId: session.id, objective: String(trail.intent || trail.name || ""), authoringStatus: session.status, verificationVerdict: verdict, objectiveVerified: verified, status, statusReason, counts, steps }
}

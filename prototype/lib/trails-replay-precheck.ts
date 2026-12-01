// Replay pre-mutation state check. A recorded business-changing click (Complete / Save / Submit / ...) must not be executed again when the
// outcome it produces is ALREADY in place - and must not be "healed" onto a different element when its own control has vanished.
//
// Read-only: locator count / visibility / enabled state / text only. No clicks, no heal, no writes.
//
// A Trail may hold SEVERAL independent mutation chains (e.g. complete invoice A, verify A, complete invoice B, verify B, update customer C).
// Each chain is planned and decided on its own, just before its own first step, against the page as it is at that moment.
//
// Decision (per chain, evaluated just before the first step of that chain):
//   skip    - every RECORD-LEVEL outcome assertion of this chain already holds AND the chain's first control is no longer actionable
//             (gone / hidden / disabled). Both signals are required: an assertion that is true on every load ("Pending Actions" heading)
//             can never cause a skip on its own.
//   stop    - the chain's first control is no longer actionable but the expected outcome is NOT present (or the only evidence is an
//             aggregate such as "Completed: 1 - Pending: 2"). We cannot tell whether the action was never done, done differently, or the page
//             changed. Stop and report instead of guessing / healing onto another record.
//   proceed - the control is still actionable (or the flow has no usable outcome assertion): run the step normally, exactly as before.
import { replayMutationVerbOf } from "./trails-author-guards"
import { isAuthSubmitLabel } from "./trails-auth-wait"

export interface PcStep {
  id: string
  idx: number
  action: string
  target?: any
  checkpoint?: { kind?: string; value?: string; count?: number; description?: string; record?: { id: string; field?: string } } | null
}
export interface PrecheckPlan {
  /** the selection steps + the business-changing click, in order (these are what gets skipped when the outcome already holds) */
  chainStepIds: string[]
  firstChainStepId: string
  /** content-bearing assertions that belong to THIS mutation (between it and the next chain): textEquals / textContains / elementCount */
  outcomeStepIds: string[]
  /** the business-changing click itself */
  mutationStepId?: string
  /** 0-based position of this chain among the Trail's chains */
  chainIndex?: number
}
export type PrecheckDecision = { decision: "skip" | "stop" | "proceed"; reason: string }

const label = (s: PcStep) => s.target?.accessibleName ?? s.target?.text
const isSelection = (s: PcStep) => {
  const t = s.target ?? {}
  const it = String(t.inputType ?? "").toLowerCase(), role = String(t.role ?? "").toLowerCase()
  return s.action === "click" && (it === "checkbox" || it === "radio" || role === "checkbox" || role === "radio" || role === "option" || /^\s*(select|choose|tick|check)\b/i.test(String(label(s) ?? "")))
}
const isMutation = (s: PcStep) => s.action === "click" && !isAuthSubmitLabel(label(s)) && !!replayMutationVerbOf(s.target)
const isContentAssert = (s: PcStep) => s.action === "assert" && !!s.checkpoint && ["textEquals", "textContains", "elementCount"].includes(String(s.checkpoint.kind))

/**
 * Is this assertion only AGGREGATE evidence (a summary line, a status banner, a count) rather than proof about one business record?
 * Aggregates ("Completed: 1 - Pending: 2") stay true when a different record changes, so they can never prove THIS record is done.
 * An explicit `checkpoint.record` always makes it record-level. elementCount is record-level only when it asserts absence (count 0).
 */
export function isAggregateOutcome(s: PcStep): boolean {
  const c = s.checkpoint
  if (!c) return true
  if (c.record && String(c.record.id ?? "").trim()) return false
  const role = String(s.target?.role ?? "").toLowerCase()
  if (["status", "alert", "log", "progressbar", "meter", "banner", "region"].includes(role)) return true
  if (c.kind === "elementCount") return (c.count ?? 0) !== 0
  const v = String(c.value ?? "")
  if (/\b\d+\s*(of|\/)\s*\d+\b/i.test(v)) return true
  if (/\b(total|count|completed|pending|remaining|open|closed)\b\s*[:=-]?\s*\d+/i.test(v)) return true
  if (/\b\d+\s+(items?|records?|rows?|results?|completed|pending|remaining)\b/i.test(v)) return true
  return false
}

/** Every mutation chain of the Trail, in order. Chains with no content assertion of their own are kept (outcomeStepIds empty). */
function segment(steps: PcStep[]): PrecheckPlan[] {
  const muts: number[] = []
  steps.forEach((s, i) => { if (isMutation(s)) muts.push(i) })
  const firsts = muts.map((m, k) => {
    let first = m
    const floor = k > 0 ? muts[k - 1] + 1 : 0
    for (let i = m - 1; i >= floor && isSelection(steps[i]); i--) first = i
    return first
  })
  return muts.map((m, k) => {
    const end = k + 1 < muts.length ? firsts[k + 1] : steps.length   // this chain's outcome window ends where the next chain begins
    const outcome = steps.slice(m + 1, end).filter(isContentAssert)
    return { chainStepIds: steps.slice(firsts[k], m + 1).map((s) => s.id), firstChainStepId: steps[firsts[k]].id, outcomeStepIds: outcome.map((s) => s.id), mutationStepId: steps[m].id, chainIndex: k }
  })
}

/** All independent mutation chains that have outcome evidence to check. Empty = nothing to pre-check (existing Trails unchanged). */
export function planReplayPrechecks(steps: PcStep[]): PrecheckPlan[] {
  return segment(steps).filter((c) => c.outcomeStepIds.length > 0)
}

/** Legacy single-chain view: the LAST business-changing click and its outcome assertions. Null = nothing to pre-check. */
export function planReplayPrecheck(steps: PcStep[]): PrecheckPlan | null {
  const all = segment(steps)
  const last = all[all.length - 1]
  return last && last.outcomeStepIds.length ? last : null
}

const QUICK = 1500

async function outcomeHolds(page: any, step: PcStep, selector: string | null): Promise<boolean> {
  if (!selector || !step.checkpoint) return false
  try {
    const loc = page.locator(selector)
    const n = await loc.count()
    const k = step.checkpoint.kind
    if (k === "elementCount") return n === step.checkpoint.count
    if (n !== 1) return false
    const texts: string[] = await loc.allInnerTexts()
    const actual = texts.join(" ").trim()
    let textOk = false
    if (k === "textEquals") textOk = actual === step.checkpoint.value
    else if (k === "textContains") textOk = actual.includes(String(step.checkpoint.value ?? ""))
    if (!textOk) return false
    // Record identity: the matched element must sit in the row / item of the expected record (a "Completed" cell of another record is not proof).
    const rec = step.checkpoint.record
    if (rec && String(rec.id ?? "").trim()) {
      const rowText: string | null = await loc.first().evaluate((el: Element) => {
        const row = el.closest("tr,li,[role=row],[role=listitem],[data-record-id],article")
        return row ? (((row as HTMLElement).innerText || row.textContent || "") + " " + (row.getAttribute("data-record-id") ?? "")) : null
      }).catch(() => null)
      if (rowText == null || !rowText.includes(String(rec.id))) return false
    }
    return true
  } catch { return false }
}

/** true = the control can still be used; false = gone / hidden / disabled; null = cannot tell (ambiguous selector, error). */
async function controlActionable(page: any, selector: string | null): Promise<boolean | null> {
  if (!selector) return null
  try {
    const loc = page.locator(selector)
    const n = await loc.count()
    if (n === 0) return false
    if (n > 1) return null
    const first = loc.first()
    const visible = await first.isVisible({ timeout: QUICK }).catch(() => false)
    if (!visible) return false
    const enabled = await first.isEnabled({ timeout: QUICK }).catch(() => true)
    return enabled
  } catch { return null }
}

/** Decide ONE chain. Only record-level assertions can prove completion; aggregate-only evidence can never cause a skip. */
export async function decideReplayPrecheck(
  page: any, plan: PrecheckPlan, steps: PcStep[], getSelector: (step: PcStep) => Promise<string | null>,
): Promise<PrecheckDecision> {
  const byId = new Map(steps.map((s) => [s.id, s]))
  const first = byId.get(plan.firstChainStepId)!
  const actionable = await controlActionable(page, await getSelector(first))
  if (actionable !== false) return { decision: "proceed", reason: actionable === null ? "could not inspect the control; running the step normally" : "the control is still available" }
  const what = String(label(first) ?? "the recorded control")
  const outcomes = plan.outcomeStepIds.map((id) => byId.get(id)!)
  const recordLevel = outcomes.filter((s) => !isAggregateOutcome(s))
  if (!recordLevel.length) {
    return { decision: "stop", reason: `outcome uncertain: "${what}" is no longer available, but the only recorded evidence is an aggregate (a count or summary line), which cannot prove this record was changed, so the recorded change was not repeated` }
  }
  let allHold = true
  for (const s of recordLevel) {
    if (!(await outcomeHolds(page, s, await getSelector(s)))) { allHold = false; break }
  }
  if (allHold) return { decision: "skip", reason: `already complete: "${what}" is no longer available and the expected outcome is already present, so the recorded change was not repeated` }
  return { decision: "stop", reason: `outcome uncertain: "${what}" is no longer available but the expected outcome is not present, so the recorded change was not repeated (it may already have been applied differently)` }
}

// ── Step outcome classification (one place, used by the runner summary, /progress and the UI) ──────────────────────────
export type ReplayStepOutcome = "executed" | "skipped_already_done" | "failed" | "blocked_uncertain"
export const REPLAY_OUTCOMES: ReplayStepOutcome[] = ["executed", "skipped_already_done", "failed", "blocked_uncertain"]

/** From a stored run step (diagnosis marker + verdict) or a walk step summary. A refused / not-performed step is NEVER "executed". */
export function replayStepOutcomeOf(s: { diagnosis?: string | null; verdict?: string | null; skipped?: boolean; outcome?: string | null }): ReplayStepOutcome {
  if (s.outcome && (REPLAY_OUTCOMES as string[]).includes(s.outcome)) return s.outcome as ReplayStepOutcome
  if (s.diagnosis === "blocked_uncertain") return "blocked_uncertain"
  if (s.diagnosis === "skipped_already_done" || s.skipped) return "skipped_already_done"
  return s.verdict === "red" ? "failed" : "executed"
}
export function countReplayOutcomes(steps: Array<Parameters<typeof replayStepOutcomeOf>[0]>): Record<ReplayStepOutcome, number> {
  const out: Record<ReplayStepOutcome, number> = { executed: 0, skipped_already_done: 0, failed: 0, blocked_uncertain: 0 }
  for (const s of steps) out[replayStepOutcomeOf(s)]++
  return out
}

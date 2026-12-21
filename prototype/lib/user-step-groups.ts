// KD-3155: report a test-case run by the test case's OWN numbered steps ("1. visit amazon" ... "4. open a dress"),
// not by every low-level browser action the recording produced (open page, type, click, wait ... often 10+).
// Each recorded action carries the user step it belongs to (trail_steps.user_step, from the model's "[Step N]" tag).
//
// Rule (agreed with product): a user step's result is the result of its LAST action - the step reached its goal even
// if an earlier sub-action failed or needed a retry. A step whose last action failed, or was never reached, fails.
// The run passes only when every user step passes. Pure + deterministic.

export type Verdict = "green" | "amber" | "red" | "skip"

export interface ActionResult {
  userStep: number | null
  verdict: string | null
  healed: boolean
}

export interface UserStepResult {
  /** 1-based number of the test case's step */
  n: number
  /** the step as the user wrote it (null when the recording's objective did not list it) */
  text: string | null
  /** null = not reached (yet) */
  verdict: Verdict | null
  /** the deciding (last) action passed only after Klavity repaired a changed selector */
  healed: boolean
  /** browser actions recorded for this step */
  actions: number
  /** of those, actions that failed before the step still reached its goal */
  failedActions: number
  /** positions (in the input order) of the browser actions of this step, so the UI can list them under it */
  actionIdx: number[]
}

const PROGRESS_HINT_RE = /\(Progress tagging:[\s\S]*$/
const NUMBERED_RE = /^\s*(?:step\s*)?(\d{1,3})\s*[.):-]\s*(.+?)\s*$/i

/** The numbered steps of a recording's objective ("1. visit amazon website" ...), in order. */
export function parseUserSteps(objective: string | null | undefined): string[] {
  const text = String(objective ?? "").replace(PROGRESS_HINT_RE, "")
  const out: string[] = []
  for (const line of text.split(/\r?\n/)) {
    const m = NUMBERED_RE.exec(line)
    if (m && Number(m[1]) === out.length + 1) out.push(m[2])
  }
  return out
}

const VERDICTS = new Set(["green", "amber", "red", "skip"])
const asVerdict = (v: string | null): Verdict | null => (v && VERDICTS.has(v) ? (v as Verdict) : null)

/**
 * Group a run's actions (in recorded order) by user step. Returns null when the recording has no step tags
 * (recorded before KD-3155, or not from a test case) so callers keep the per-action view.
 */
export function groupByUserStep(actions: ActionResult[], stepTexts: string[] = [], opts: { incomplete?: boolean; finished?: boolean } = {}): UserStepResult[] | null {
  if (!actions.some((a) => a.userStep != null)) return null
  // Untagged actions (e.g. the initial page load recorded before the first tagged action) belong to the step around them.
  const firstTag = actions.find((a) => a.userStep != null)!.userStep!
  let prev = firstTag
  const steps = actions.map((a) => { if (a.userStep != null) prev = a.userStep; return prev })

  const count = Math.max(stepTexts.length, ...steps)
  const groups: UserStepResult[] = []
  for (let n = 1; n <= count; n++) {
    const actionIdx = steps.map((s, i) => (s === n ? i : -1)).filter((i) => i >= 0)
    const mine = actionIdx.map((i) => actions[i])
    const last = mine[mine.length - 1]
    const lastVerdict = last ? asVerdict(last.verdict) : null
    groups.push({
      n, text: stepTexts[n - 1] ?? null,
      verdict: lastVerdict,
      healed: !!last && lastVerdict !== "red" && last.healed,
      actions: mine.length,
      failedActions: mine.filter((a) => a.verdict === "red").length - (lastVerdict === "red" ? 1 : 0),
      actionIdx,
    })
  }
  // A step with no recorded browser action of its own has nothing to replay: the model did it together with the next
  // step, or it needs no browser action at all ("close the browser" - the runner closes it when the run ends).
  // - done once a LATER step ran;
  // - otherwise (a trailing step) it takes the result of the nearest EARLIER step that has actions: passed once that
  //   step passed, not reached while it is pending or after it failed.
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i]
    if (g.actions !== 0) continue
    const later = groups.slice(i + 1).find((x) => x.actions > 0 && x.verdict != null)
    if (later) { g.verdict = later.verdict === "skip" ? "skip" : "green"; continue }
    // KD-3222: when the script is an unfinished recording (a stalled partial draft), the trailing steps have no actions because the
    // recording STOPPED before them - not because they need none. They were never run, so they must not inherit the earlier step's pass.
    // never run because the recording stopped before them: pending while the run is live (never an inherited pass), FAILED once it finishes
    if (opts.incomplete) { g.verdict = opts.finished === false ? null : "red"; continue }
    const earlier = groups.slice(0, i).reverse().find((x) => x.actions > 0)
    if (earlier && (earlier.verdict === "green" || earlier.verdict === "amber" || earlier.verdict === "skip")) g.verdict = "green"
  }
  return groups
}

/** Run result from the user steps: red if any step failed or was not reached, amber if any passed only after a repair. */
export function overallFromGroups(groups: UserStepResult[]): "green" | "amber" | "red" {
  if (groups.some((g) => g.verdict === "red" || g.verdict == null)) return "red"
  if (groups.some((g) => g.verdict === "amber" || g.healed)) return "amber"
  return "green"
}

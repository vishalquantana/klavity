// Shared pre-flight step for BOTH objective-submission routes (POST /api/trails/author and POST /api/v1/authored-runs),
// so they ask the same questions and apply the same answers. Pure apart from the injected account lookup; no browser, no session.
import { analyzeObjective, applyClarifications, type PreflightQuestion, type PlanStep } from "./objective-preflight"

export interface RoutePreflightInput {
  objective: string
  testAccount?: string | null
  hasAttachments?: boolean
  /** raw `clarifications` from the request body (untrusted) */
  clarifications?: unknown
  /**
   * KD-3155: the user explicitly chose "Execute without credentials" (Test Cases wizard). Their choice is the answer to
   * "which test account?" - do not block the run with the credential / sign-in-code questions. AutoSim still never
   * invents a login: if the app asks for one, the run pauses at the sign-in page (needs_auth) instead of guessing.
   */
  withoutCredentials?: boolean
}
const LOGIN_QUESTION_KEYS = new Set(["credentials", "otp"])
export interface RoutePreflightDeps {
  /** names of the project's saved test accounts (the only credential references that may be chosen) */
  listAccountNames: () => Promise<string[]>
}
export type RoutePreflightResult =
  | { ok: true; objective: string; testAccount?: string }
  | { ok: false; payload: { error: string; needsClarification: true; questions: PreflightQuestion[]; plan: string[]; planSteps: PlanStep[]; expectedOutcome: string | null; warnings: string[]; objective: string } }

/** Normalise untrusted clarifications into {key: short string}; at most 10 keys. */
export function sanitizeClarifications(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 10)) {
    const key = String(k).slice(0, 40)
    if (!/^[\w.-]+$/.test(key)) continue
    out[key] = String(v ?? "").slice(0, 500)
  }
  return Object.keys(out).length ? out : null
}

// The Test Cases run view (public/vendor/autosim-projects.js wizTagHint) appends a "(Progress tagging: ...)" paragraph that
// mentions "sign in" as an example. It is UI instructions for the agent, not the user's objective: analysing it made every
// test-case run demand a saved test account. Pre-flight reads only the user's text; the agent still gets the full objective.
const PROGRESS_TAG_HINT_RE = /\s*\(Progress tagging:[\s\S]*$/
export function userAuthoredObjective(objective: string): string {
  return objective.replace(PROGRESS_TAG_HINT_RE, "")
}

export async function runRoutePreflight(input: RoutePreflightInput, deps: RoutePreflightDeps): Promise<RoutePreflightResult> {
  if (process.env.AUTOSIM_PREFLIGHT === "0") return { ok: true, objective: input.objective, testAccount: input.testAccount ?? undefined }
  const clarRaw = sanitizeClarifications(input.clarifications)
  const accounts = await deps.listAccountNames().catch(() => [] as string[])
  // A "credentials" answer is only valid if it names an EXISTING saved test account; anything else is discarded (never free text).
  let clar = clarRaw
  if (clar && "credentials" in clar && !accounts.includes(clar.credentials)) { const { credentials: _drop, ...keep } = clar; clar = Object.keys(keep).length ? keep : null }
  // A "credentials" answer may only name an EXISTING saved test account - never free text, never a typed secret.
  let testAccount = input.testAccount || undefined
  if (!testAccount && clar?.credentials && accounts.includes(clar.credentials)) testAccount = clar.credentials
  const userText = userAuthoredObjective(input.objective)
  const pre = analyzeObjective(userText, { testAccountName: testAccount, hasAttachments: input.hasAttachments, clarifications: clar })
  const missing = input.withoutCredentials && !testAccount ? pre.missing.filter((q) => !LOGIN_QUESTION_KEYS.has(q.key)) : pre.missing
  if (missing.length) {
    const questions = missing.map((q) =>
      q.key === "credentials"
        ? { ...q, type: "select" as const, options: accounts.map((n) => ({ value: n, label: n })),
            ...(accounts.length ? {} : { why: q.why + " No saved test accounts exist for this project yet - add one under Credentials first." }) }
        : q)
    return { ok: false, payload: {
      error: "More information is needed before this AutoSim can start: " + questions.map((q) => q.question).join(" | "),
      needsClarification: true, questions, plan: pre.plan, planSteps: pre.planSteps, expectedOutcome: pre.expectedOutcome, warnings: pre.warnings, objective: input.objective,
    } }
  }
  // Fold only the answers that are not account selections (those became testAccount above).
  const { credentials: _c, ...rest } = clar ?? {}
  const folded = applyClarifications(input.objective, Object.keys(rest).length ? rest : null, analyzeObjective(userText, { testAccountName: input.testAccount }).missing)
  return { ok: true, objective: folded, testAccount }
}

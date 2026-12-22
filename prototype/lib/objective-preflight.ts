// Objective pre-flight: runs BEFORE an authoring session is created. Pure + deterministic (no LLM, no I/O).
//   1. extracts the intended business outcome and an ordered plan from the natural-language objective,
//   2. detects MANDATORY inputs that are missing (credentials, MFA source, which record/project to act on),
//   3. returns clarification questions instead of letting the agent guess/invent them,
//   4. folds the user's answers back into the objective (never storing a literal secret).
// Conservative on purpose: an objective that already says what it needs gets NO questions.

/** Control the UI renders for a question. Unknown types fall back to a text box, so new kinds can be added server-side first. */
export type QuestionType = "text" | "textarea" | "select" | "boolean" | "number"
export interface QuestionOption { value: string; label: string }
export interface PreflightQuestion {
  key: string
  question: string
  why: string
  type?: QuestionType            // default "text"
  options?: QuestionOption[]     // for type "select"
  required?: boolean             // default true
  placeholder?: string
}
/** One step of the execution plan derived from the objective. */
export interface PlanStep {
  n: number
  text: string
  /** "business-changing" when the step creates/changes/deletes business data; "read-only" otherwise (navigation, inspection, verification). */
  kind: "read-only" | "business-changing"
  /** true for the destructive / irreversible subset (delete, pay, send, approve, ...): the plan flags it, and AutoSim never repeats it blindly. */
  requiresConfirmation: boolean
  /** what must be true afterwards: the step itself when it is a verification, else the next verification sentence (if any). */
  expectedOutcome: string | null
}
export interface PreflightResult {
  expectedOutcome: string | null
  plan: string[]
  /** the same plan with per-step classification */
  planSteps: PlanStep[]
  missing: PreflightQuestion[]
  warnings: string[]
  /** true when the objective needs no (more) clarification and may start. */
  ready: boolean
}
export interface PreflightContext {
  /** a saved test account was picked for this run */
  testAccountName?: string | null
  hasAttachments?: boolean
  /** answers keyed by PreflightQuestion.key */
  clarifications?: Record<string, string> | null
}

const LOGIN_RE = /\b(log\s?in|sign\s?in|authenticate|login)\b/i
const OTP_RE = /\b(otp|one[- ]time (?:code|password)|verification code|security code|mfa|2fa|two[- ]factor|authenticator code)\b/i
const CRED_PLACEHOLDER_RE = /\{\{\s*cred:[^}]+\}\}/i
const OTP_PLACEHOLDER_RE = /\{\{\s*cred:[^:}]+:otp\s*\}\}/i
const MUTATING_RE = /\b(complete|save|submit|delete|remove|create|add|approve|reject|publish|pay|transfer|cancel|update|edit|send)\b/i
// A reference to "the project / a company / the record" that names nothing specific.
const VAGUE_TARGET_RE = /\b(?:the|a|an|my|our|that|this)\s+(?:(?:designated|disposable|test|sample|demo|existing|specific|pending)\s+)*(project|company|customer|client|record|order|invoice|ticket|task|action|user|account)\b/i
const CONCRETE_ID_RE = /["“'‘][^"”'’]{2,}["”'’]|\b(?:named|called|titled|labell?ed|id|number|no\.?|#)\s*[:=]?\s*[\w-]{2,}|#\w{2,}|\b[A-Z]{2,}-\d+\b|\{\{\s*(?:var|input|param):/i
// A literal one-time-code-looking value (4-8 digits) - never accepted/stored as an answer.
const LITERAL_CODE_RE = /(?<![\w.])\d{4,8}(?![\w.])/

export function outcomeOf(objective: string): string | null {
  const sentences = splitSentences(objective)
  const hit = [...sentences].reverse().find((s) => /\b(verify|confirm|ensure|check|should|must|until|so that|result)\b/i.test(s))
  return hit ? hit.slice(0, 300) : (sentences[sentences.length - 1]?.slice(0, 300) ?? null)
}

export function splitSentences(text: string): string[] {
  return text
    .split(/\r?\n|(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim())
    .filter((s) => s.length >= 4)
}

/** Ordered plan = the objective's own steps/sentences (numbered/bulleted lines or sentences), capped. */
export function planOf(objective: string): string[] {
  return splitSentences(objective).slice(0, 25)
}

const VERIFY_STEP_RE = /\b(verify|confirm|ensure|check|assert|validate)\b/i
const CHANGE_STEP_RE = /\b(complete|save|submit|delete|remove|create|add|approve|reject|publish|pay|transfer|cancel|update|edit|send|finali[sz]e|archive|mark|assign)\b/i
const CONFIRM_STEP_RE = /\b(delete|remove|pay|transfer|publish|send|approve|reject|cancel|archive|finali[sz]e)\b/i

/** Ordered plan with each step classified (read-only vs business-changing), confirmation-required flagged, expected outcome attached. */
export function planStepsOf(objective: string): PlanStep[] {
  const texts = planOf(objective)
  return texts.map((text, i) => {
    // A step is a pure verification only when it STARTS with a verification verb; a compound sentence ("click COMPLETE, then verify ...")
    // still changes data. Its expected outcome is its own "verify ..." clause when it has one.
    const startsWithVerify = /^\s*(verify|confirm|ensure|check|assert|validate)\b/i.test(text)
    const changes = !startsWithVerify && CHANGE_STEP_RE.test(text)
    const clause = text.match(/\b(?:then|and)\s+((?:verify|confirm|ensure|check|assert|validate)\b.*)$/i)?.[1] ?? null
    let expected: string | null = startsWithVerify ? text : clause
    if (!expected && changes) expected = texts.slice(i + 1).find((t) => VERIFY_STEP_RE.test(t)) ?? null
    return { n: i + 1, text, kind: changes ? "business-changing" : "read-only", requiresConfirmation: changes && CONFIRM_STEP_RE.test(text), expectedOutcome: expected }
  })
}

/** An answer that looks like a literal secret (a typed code or a "password: ..." pair). Never accepted or stored, for ANY question key. */
export function looksLikeSecret(v: string): boolean {
  return LITERAL_CODE_RE.test(v) || /\b(pass(word|wd)?|pwd|secret|token|api[-_ ]?key)\s*[:=]\s*\S+/i.test(v)
}
function answered(c: PreflightContext, key: string): boolean {
  const v = c.clarifications?.[key]
  return typeof v === "string" && v.trim().length > 0 && !(SECRET_SENSITIVE_KEY_RE.test(key) ? looksLikeSecret(v) : false)
}
const SECRET_SENSITIVE_KEY_RE = /^(otp|code|mfa|password|secret|token|credentials?)$/i

export function analyzeObjective(objective: string, ctx: PreflightContext = {}): PreflightResult {
  const missing: PreflightQuestion[] = []
  const warnings: string[] = []
  const hasAccount = !!ctx.testAccountName
  const hasCredPlaceholder = CRED_PLACEHOLDER_RE.test(objective)

  // Credentials: the objective needs a login but offers no saved test account and no credential placeholder.
  if (LOGIN_RE.test(objective) && !hasAccount && !hasCredPlaceholder && !answered(ctx, "credentials")) {
    missing.push({
      key: "credentials", question: "Which saved test account should AutoSim sign in with?", type: "select", required: true,
      why: "The objective needs a sign-in but no test account or {{cred:...}} placeholder was provided. AutoSim will not invent credentials.",
    })
  }

  // MFA / one-time code: needs an explicit source - never a typed code.
  if (OTP_RE.test(objective) && !OTP_PLACEHOLDER_RE.test(objective) && !LITERAL_CODE_RE.test(objective) && !hasAccount && !answered(ctx, "otp")) {
    missing.push({
      key: "otp", question: "How should the verification code be supplied?", type: "select", required: true,
      options: [
        { value: "Use the test account one-time-code placeholder {{cred:<account>:otp}} (test environments only)", label: "Use the test account's configured code (test environments only)" },
        { value: "Pause and ask me for the code when the code page appears", label: "Pause and ask me when the code page appears" },
      ],
      why: "The objective involves a verification/MFA code and no code source is configured. Do not type the code itself into the objective.",
    })
  }

  // Which record/project to act on: only when something is being CHANGED and nothing concrete identifies the target.
  if (MUTATING_RE.test(objective) && VAGUE_TARGET_RE.test(objective) && !CONCRETE_ID_RE.test(objective) && !answered(ctx, "target")) {
    const m = objective.match(VAGUE_TARGET_RE)
    missing.push({
      key: "target", question: `Which ${m ? m[1].toLowerCase() : "record"} exactly (its name or ID)?`, type: "text", required: true, placeholder: "Name or ID",
      why: "The objective changes data but only refers to the target generically. AutoSim will not guess which business record to act on.",
    })
  }

  if (LITERAL_CODE_RE.test(objective) && OTP_RE.test(objective)) {
    warnings.push("The objective appears to contain a literal verification code. Use a {{cred:<account>:otp}} placeholder; literal codes are redacted from stored steps but remain in the objective text.")
  }
  for (const [k, v] of Object.entries(ctx.clarifications ?? {})) {
    if (typeof v === "string" && SECRET_SENSITIVE_KEY_RE.test(k) && looksLikeSecret(v)) {
      warnings.push(`The '${k}' answer looked like a literal secret/code and was ignored. Choose a credential reference or describe where the value comes from instead.`)
    }
  }

  return { expectedOutcome: outcomeOf(objective), plan: planOf(objective), planSteps: planStepsOf(objective), missing, warnings, ready: missing.length === 0 }
}

/** Fold the user's answers into the objective text the agent reads. Returns the objective unchanged when there are none. */
export function applyClarifications(objective: string, c: Record<string, string> | null | undefined, questions: PreflightQuestion[] = []): string {
  const lines: string[] = []
  for (const [k, v] of Object.entries(c ?? {})) {
    const val = String(v ?? "").trim().slice(0, 500)
    if (!val) continue
    if (looksLikeSecret(val) && SECRET_SENSITIVE_KEY_RE.test(k)) continue   // never fold a literal secret/code in
    const q = questions.find((x) => x.key === k)?.question ?? k
    lines.push(`- ${q} ${val}`)
  }
  return lines.length ? `${objective}\n\nClarifications provided by the user:\n${lines.join("\n")}` : objective
}

// Test case parameters: named values a test case's steps use as {{name}}, so each run can create unique records.
// Each one is a constant, or generated fresh per run from a plain description ("random email id", "random 10 digit
// phone number", "random 5 digit number", "timestamp"). Values are generated once per run,
// so the same {{name}} gives the same value in every step of that run. {{cred:...}} placeholders are untouched
// (parameter names are plain words, no colon).

export const PARAM_TYPES = ["constant", "generate"] as const
export type ParamType = typeof PARAM_TYPES[number]
export interface TestParam { name: string; type: ParamType; value: string }

export const PARAM_NAME_RE = /^[A-Za-z_]\w{0,39}$/
export const MAX_PARAMS = 20
const REF = /\{\{\s*([A-Za-z_]\w*)\s*\}\}/g

const pad = (n: number, w = 2) => String(n).padStart(w, "0")
// YYYYMMDDHHmmss + 3-digit ms: readable and unique for runs at least 1 ms apart.
const timestamp = () => { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}${pad(d.getMilliseconds(), 3)}` }
const pick = (chars: string) => chars[Math.floor(Math.random() * chars.length)]
const digits = (n: number) => pick("123456789") + Array.from({ length: n - 1 }, () => pick("0123456789")).join("")   // no leading 0
// A numeric prefix is part of the requested length: "10 digit phone starting with 9" = 9 + 9 more digits.
const numberWithPrefix = (prefix: string, n: number) =>
  (/^\d+$/.test(prefix) && prefix.length < n ? prefix + Array.from({ length: n - prefix.length }, () => pick("0123456789")).join("") : prefix + digits(n))
// "today's date", "tomorrow", "date 7 days from now", "yesterday in dd/mm/yyyy". Default format yyyy-mm-dd.
const dateFrom = (d: string) => {
  const m = /(\d{1,4})\s*days?\s*(from now|later|ahead|after|ago|before|back)/.exec(d)
  const days = m ? Number(m[1]) * (/ago|before|back/.test(m[2]) ? -1 : 1)
    : /day\s+after\s+tomorrow/.test(d) ? 2 : /day\s+before\s+yesterday/.test(d) ? -2 : /tomorrow/.test(d) ? 1 : /yesterday/.test(d) ? -1 : 0
  const t = new Date(); t.setDate(t.getDate() + days)
  const fmt = /\b(?:dd|mm|yyyy)([\/.-])(?:dd|mm)\1(?:dd|yyyy)\b/.exec(d)?.[0] ?? "yyyy-mm-dd"
  return fmt.replace("yyyy", String(t.getFullYear())).replace("mm", pad(t.getMonth() + 1)).replace("dd", pad(t.getDate()))
}
const letters = (n: number) => Array.from({ length: n }, () => pick("abcdefghijklmnopqrstuvwxyz")).join("")

export const GENERATE_EXAMPLES = ["random email id", "random 10 digit phone number", "random 5 digit number", "random 8 letter text", "timestamp", "today's date", "uuid"]

/**
 * Turn a plain description into a fresh value, or null when it isn't understood.
 * ponytail: keyword rules, not an LLM — deterministic, free, and really new each run. Add a rule when a description is refused.
 * Understood: email (optional "@domain.com" / "domain x.com"), phone/mobile, "N digit" number, "N letter/character" text,
 * name, timestamp / date time, date (today / tomorrow / yesterday / N days from now|ago, optional dd/mm/yyyy-style format), uuid / guid. Optional "starting with X" / "prefix X" goes in front.
 */
export function generateFromDescription(desc: string): string | null {
  // "Task+time stamp" = the literal "Task" followed by a timestamp: each "+" part is generated when understood, else kept as text.
  // Not after "with"/"prefix", so "phone number starting with +91" keeps its plus.
  const plus = /^(.*?\S)\s*\+\s*(\S.*)$/.exec(desc)
  if (plus && !/(with|prefix(?:ed)?)\s*$/i.test(plus[1])) {
    const parts = [plus[1], plus[2]].map((p) => ({ p: p.trim(), v: generateFromDescription(p) }))
    return parts.some((x) => x.v != null) ? parts.map((x) => x.v ?? x.p).join("") : null
  }
  const d = desc.toLowerCase()
  const n = Number(/(\d{1,2})\s*-?\s*(digit|letter|char)/.exec(d)?.[1] ?? 0)
  const prefix = /(?:starting with|starts with|prefix(?:ed with)?)\s+["']?([+A-Za-z0-9_.-]+)/i.exec(desc)?.[1] ?? ""
  let v: string | null = null
  if (/e-?mail/.test(d)) {
    const domain = /@([a-z0-9.-]+\.[a-z]{2,})/.exec(d)?.[1] ?? /domain\s+([a-z0-9.-]+\.[a-z]{2,})/.exec(d)?.[1] ?? "example.com"
    v = `${prefix ? "" : "test"}${timestamp()}${digits(3)}@${domain}`
  }
  else if (/uuid|guid/.test(d)) v = crypto.randomUUID()
  else if (/time\s*stamp|date\s*time/.test(d)) v = timestamp()
  else if (/\bdates?\b|today|tomorrow|yesterday/.test(d)) v = dateFrom(d)
  else if (/(letter|char|text|string|word)/.test(d)) v = letters(n > 0 && n <= 40 ? n : 8)
  else if (/name/.test(d)) { const l = letters(n > 0 && n <= 40 ? n : 6); v = l[0].toUpperCase() + l.slice(1) }
  else if (/phone|mobile/.test(d)) return numberWithPrefix(prefix, n >= 4 && n <= 15 ? n : 10)
  else if (/digit|number|numeric/.test(d)) return numberWithPrefix(prefix, n > 0 && n <= 18 ? n : 6)
  return v == null ? null : prefix + v
}

/** Validate untrusted input (API body / stored JSON) into a clean list, or an error message. */
export function parseParams(input: unknown): TestParam[] | { error: string } {
  if (input == null || input === "") return []
  if (!Array.isArray(input)) return { error: "params must be a list" }
  if (input.length > MAX_PARAMS) return { error: `at most ${MAX_PARAMS} parameters` }
  const out: TestParam[] = [], seen = new Set<string>()
  for (const p of input) {
    const name = String(p?.name ?? "").trim()
    let type = String(p?.type ?? "") as ParamType, value = String(p?.value ?? "").trim()
    // Earlier fixed types (saved before descriptions existed) read as the equivalent description.
    if ((type as string) === "timestamp") { type = "generate"; value = "timestamp" }
    if ((type as string) === "random") { type = "generate"; value = "random 6 digit number" }
    if (!PARAM_NAME_RE.test(name)) return { error: `parameter name "${name}" must start with a letter or _ and use only letters, digits and _ (max 40)` }
    if (seen.has(name.toLowerCase())) return { error: `parameter "${name}" is defined twice` }
    if (!PARAM_TYPES.includes(type)) return { error: `parameter "${name}": type must be one of ${PARAM_TYPES.join(", ")}` }
    if (!value) return { error: type === "constant" ? `parameter "${name}": a constant needs a value` : `parameter "${name}": describe what to generate, e.g. ${GENERATE_EXAMPLES.slice(0, 3).join(", ")}` }
    if (value.length > 200) return { error: `parameter "${name}": value is longer than 200 characters` }
    if (type === "generate" && generateFromDescription(value) == null) return { error: `parameter "${name}": couldn't understand "${value}". Try e.g. ${GENERATE_EXAMPLES.join(", ")}` }
    seen.add(name.toLowerCase())
    out.push({ name, type, value })
  }
  return out
}

/** Stored params_json → list. Bad/legacy data reads as no parameters rather than failing the test case. */
export function paramsFromJson(json: unknown): TestParam[] {
  if (!json) return []
  try { const r = parseParams(JSON.parse(String(json))); return Array.isArray(r) ? r : [] } catch { return [] }
}

/** Fresh values for one run. */
export function generateValues(params: TestParam[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const p of params) out[p.name] = p.type === "constant" ? p.value : (generateFromDescription(p.value) ?? p.value)
  return out
}

/** Replace {{name}} with its value. Unknown names stay as written so they show up in the run evidence. */
export function applyValues(text: string, values: Record<string, string>): string {
  return text.replace(REF, (m, k) => (k in values ? values[k] : m))
}

/** Resolve a test case for one run: fill {{name}} in steps, preconditions and expected result with this run's values (returned too). */
export function resolveTestCaseParams<T extends { description: string; preconditions: string; expectedResult: string; params?: TestParam[] }>(tc: T): { tc: T; values: Record<string, string> | null } {
  if (!tc.params?.length) return { tc, values: null }
  const v = generateValues(tc.params)
  return { tc: { ...tc, description: applyValues(tc.description, v), preconditions: applyValues(tc.preconditions, v), expectedResult: applyValues(tc.expectedResult, v) }, values: v }
}

/** A run's saved swap {recorded value: value this run typed} (trail_runs.param_swap_json), or null. */
export function runSwapFromJson(json: unknown): Record<string, string> | null {
  if (!json) return null
  try { const m = JSON.parse(String(json)); return m && typeof m === "object" && !Array.isArray(m) ? m : null } catch { return null }
}

/**
 * Swap a recording's parameter values for this run's (fwd) and back (rev). Used when a recorded AutoSim script is
 * replayed: its steps, checks and element fingerprints hold the values typed when it was recorded. Values that did
 * not change (constants) or are too short to replace safely (< 4 chars) are left alone.
 */
export interface ParamSwap { fwd: Record<string, string>; rev: Record<string, string> }
export function makeParamSwap(recorded: Record<string, string>, fresh: Record<string, string>): ParamSwap | null {
  const fwd: Record<string, string> = {}, rev: Record<string, string> = {}
  for (const [k, old] of Object.entries(recorded)) {
    const nu = fresh[k]
    if (typeof old !== "string" || typeof nu !== "string" || old === nu || old.length < 4) continue
    fwd[old] = nu; rev[nu] = old
  }
  return Object.keys(fwd).length ? { fwd, rev } : null
}
/** Replace every occurrence of each map key anywhere inside `v` (strings, nested objects/arrays). One pass, longest key first. */
export function swapValues<T>(v: T, map: Record<string, string> | null | undefined): T {
  if (v == null || !map) return v
  const keys = Object.keys(map).sort((a, b) => b.length - a.length)
  if (!keys.length) return v
  const enc = (x: string) => JSON.stringify(x).slice(1, -1)
  const re = new RegExp(keys.map((k) => enc(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g")
  const byEnc: Record<string, string> = {}
  for (const k of keys) byEnc[enc(k)] = enc(map[k])
  return JSON.parse(JSON.stringify(v).replace(re, (m) => byEnc[m]))
}

// Test case parameters: named values a test case's steps use as {{name}}, so each run can create unique records.
// Each one is a constant, or generated fresh per run (timestamp / random number). Values are generated once per run,
// so the same {{name}} gives the same value in every step of that run. {{cred:...}} placeholders are untouched
// (parameter names are plain words, no colon).

export const PARAM_TYPES = ["constant", "timestamp", "random"] as const
export type ParamType = typeof PARAM_TYPES[number]
export interface TestParam { name: string; type: ParamType; value: string }

export const PARAM_NAME_RE = /^[A-Za-z_]\w{0,39}$/
export const MAX_PARAMS = 20
const REF = /\{\{\s*([A-Za-z_]\w*)\s*\}\}/g

const pad = (n: number, w = 2) => String(n).padStart(w, "0")
const GENERATORS: Record<Exclude<ParamType, "constant">, () => string> = {
  // YYYYMMDDHHmmss + 3-digit ms: readable and unique for runs at least 1 ms apart.
  timestamp: () => { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}${pad(d.getMilliseconds(), 3)}` },
  random: () => String(100000 + Math.floor(Math.random() * 900000)),
}

/** Validate untrusted input (API body / stored JSON) into a clean list, or an error message. */
export function parseParams(input: unknown): TestParam[] | { error: string } {
  if (input == null || input === "") return []
  if (!Array.isArray(input)) return { error: "params must be a list" }
  if (input.length > MAX_PARAMS) return { error: `at most ${MAX_PARAMS} parameters` }
  const out: TestParam[] = [], seen = new Set<string>()
  for (const p of input) {
    const name = String(p?.name ?? "").trim(), type = String(p?.type ?? "") as ParamType, value = String(p?.value ?? "").trim()
    if (!PARAM_NAME_RE.test(name)) return { error: `parameter name "${name}" must start with a letter or _ and use only letters, digits and _ (max 40)` }
    if (seen.has(name.toLowerCase())) return { error: `parameter "${name}" is defined twice` }
    if (!PARAM_TYPES.includes(type)) return { error: `parameter "${name}": type must be one of ${PARAM_TYPES.join(", ")}` }
    if (type === "constant" && !value) return { error: `parameter "${name}": a constant needs a value` }
    if (value.length > 200) return { error: `parameter "${name}": value is longer than 200 characters` }
    seen.add(name.toLowerCase())
    out.push({ name, type, value: type === "constant" ? value : "" })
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
  for (const p of params) out[p.name] = p.type === "constant" ? p.value : GENERATORS[p.type]()
  return out
}

/** Replace {{name}} with its value. Unknown names stay as written so they show up in the run evidence. */
export function applyValues(text: string, values: Record<string, string>): string {
  return text.replace(REF, (m, k) => (k in values ? values[k] : m))
}

/** Resolve a test case for one run: fill {{name}} in steps, preconditions and expected result with this run's values. */
export function resolveTestCaseParams<T extends { description: string; preconditions: string; expectedResult: string; params?: TestParam[] }>(tc: T): { tc: T; parameterized: boolean } {
  if (!tc.params?.length) return { tc, parameterized: false }
  const v = generateValues(tc.params)
  return { tc: { ...tc, description: applyValues(tc.description, v), preconditions: applyValues(tc.preconditions, v), expectedResult: applyValues(tc.expectedResult, v) }, parameterized: true }
}

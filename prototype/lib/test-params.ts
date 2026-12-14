// Test case parameters: an optional "Parameters:" block at the top of a test case's steps, so each run can
// create unique records. Each line is key=value, where value is {{generate_time_stamp}},
// {{generate_random_value}} or a constant. Steps (and preconditions / expected result) use {{key}}.
//
//   Parameters:
//   time_stamp={{generate_time_stamp}}
//   phone_number=1234567890
//
//   Execution Steps:
//   1. First Name: Test{{time_stamp}}
//
// Values are generated once per run, so the same {{key}} gives the same value in every step of that run.
// {{cred:...}} placeholders are untouched (keys are plain words, no colon).

const HEADER = /^\s*parameters\s*:?\s*$/i
const STEPS_HEADER = /^\s*execution\s+steps\s*:?\s*$/i
const LINE = /^\s*([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/
const REF = /\{\{\s*([A-Za-z_]\w*)\s*\}\}/g

const pad = (n: number, w = 2) => String(n).padStart(w, "0")

/** Built-in generators: the {{...}} values a parameter line may use. */
const GENERATORS: Record<string, () => string> = {
  // YYYYMMDDHHmmss + 3-digit ms: readable and unique for runs at least 1 ms apart.
  generate_time_stamp: () => { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}${pad(d.getMilliseconds(), 3)}` },
  generate_random_value: () => String(100000 + Math.floor(Math.random() * 900000)),
}

/** Split a test case description into its parameter definitions and the steps. No "Parameters:" block → no params. */
export function parseParams(description: string): { params: Record<string, string>; steps: string } {
  const lines = description.split(/\r?\n/)
  const start = lines.findIndex((l) => l.trim() !== "")
  if (start < 0 || !HEADER.test(lines[start])) return { params: {}, steps: description }
  const params: Record<string, string> = {}
  let i = start + 1
  for (; i < lines.length; i++) {
    if (STEPS_HEADER.test(lines[i])) { i++; break }
    const m = LINE.exec(lines[i])
    if (m) params[m[1]] = m[2]
    else if (lines[i].trim()) break // first non key=value line: the steps start here (no "Execution Steps:" header)
  }
  return { params, steps: lines.slice(i).join("\n").trim() }
}

/** Fresh values for one run. A value that names a generator is generated; anything else is a constant. */
export function generateValues(params: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(params)) {
    const gen = /^\{\{\s*(\w+)\s*\}\}$/.exec(v)?.[1]
    out[k] = gen && GENERATORS[gen] ? GENERATORS[gen]() : v
  }
  return out
}

/** Replace {{key}} with its value. Unknown keys stay as written so they show up in the run evidence. */
export function applyValues(text: string, values: Record<string, string>): string {
  return text.replace(REF, (m, k) => (k in values ? values[k] : m))
}

/** Resolve an AutoSim objective's Parameters block (if any) to this run's values. No block → returned unchanged. */
export function resolveObjectiveParams(objective: string): string {
  const { params, steps } = parseParams(objective)
  return Object.keys(params).length ? applyValues(steps, generateValues(params)) : objective
}

/**
 * Resolve a test case for one run: strip the Parameters block and fill {{key}} in steps, preconditions and
 * expected result with this run's values. `parameterized` is true when the test case declared parameters.
 */
export function resolveTestCaseParams<T extends { description: string; preconditions: string; expectedResult: string }>(tc: T): { tc: T; parameterized: boolean } {
  const { params, steps } = parseParams(tc.description)
  if (!Object.keys(params).length) return { tc, parameterized: false }
  const v = generateValues(params)
  return { tc: { ...tc, description: applyValues(steps, v), preconditions: applyValues(tc.preconditions, v), expectedResult: applyValues(tc.expectedResult, v) }, parameterized: true }
}

// AutoSims → Projects & Test Cases → "Upload & Extract".
// Reads a requirements document (PDF / DOCX / TXT / MD) and asks an LLM for the requirement counts plus
// a list of test scenarios (title + plain-language steps + start URL + login need + missing details),
// which the UI pre-fills into new test cases. Nothing is saved here: the user reviews, completes the
// missing details and the UI creates the test cases through the normal test-case API.
//
// DOCX/TXT are turned into text on the server (DOCX = zip → word/document.xml, read with node:zlib, no
// extra dependency). PDFs are passed to the model as a file part (OpenRouter parses them).
import { inflateRawSync } from "node:zlib"
import { recordAiCall } from "./db"

export const EXTRACT_MAX_BYTES = 25 * 1024 * 1024
// KD: was 120_000 — a real multi-MB .docx (DOCX = zip; its uncompressed word/document.xml text easily
// runs well past that) got silently truncated mid-paragraph before ever reaching the model. 400,000
// chars is ~100K tokens, comfortably inside every model this file has used (all 200K+ context).
const MAX_TEXT_CHARS = 400_000
const MAX_SCENARIOS = 60
const MAX_REQUIREMENTS = 100
const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions"
// google/gemini-2.5-flash was retired on OpenRouter ("no provider serves this model anymore") — every
// extraction call 404'd upstream. First switched to google/gemini-3.1-flash-lite (a cheap default used
// elsewhere in the codebase), but the "lite" tier under-delivers on this specific exhaustive-extraction
// task: scenario counts on the same real documents dropped from ~14-15 to ~4-5/6, even after tightening
// the prompt to explicitly demand full coverage (see SYSTEM below) — it's a model capability gap, not a
// prompt-wording one. Verified live against the project's actual OpenRouter key before switching (don't
// guess at model IDs/availability — see docs/… or ask before changing this again): google/gemini-3.8-flash
// and openai/gpt-5-mini both work, but both default to spending part of their token budget on invisible
// "reasoning" tokens before the real answer, cutting into the visible output a long document's JSON needs.
// anthropic/claude-haiku-4.5 answered directly (finish_reason "stop", no reasoning overhead) and is
// already proven live in production elsewhere in this codebase (MODEL_CHOICES in lib/models.ts, used for
// Sim reactions) — not a "lite"/mini-tier model, same bracket as the original gemini-2.5-flash.
const MODEL = process.env.KLAV_REQ_EXTRACT_MODEL || "anthropic/claude-haiku-4.5"

// The OpenRouter call had no time bound of its own — only the caller's AbortSignal, which fires solely
// when the USER cancels. An upstream that accepted the connection and then stalled left the request
// hanging forever, and with it the wizard's progress bar parked at its 90% ceiling with no way forward.
// Generous on purpose: a long document legitimately spends minutes producing max_tokens worth of JSON,
// so this is a backstop against a stall, not a cap on normal work.
export const EXTRACT_TIMEOUT_MS = Number(process.env.KLAV_REQ_EXTRACT_TIMEOUT_MS) || 300_000

export class ExtractError extends Error {
  constructor(msg: string, public status = 400) { super(msg); this.name = "ExtractError" }
}

export type DocKind = "pdf" | "docx" | "text"

/** One functional requirement / business rule found in the document (DEV-01/02). */
export type ExtractedRequirement = {
  ref: string                 // REQ-001… (unique within the document)
  title: string
  description: string
  type: "functional" | "business_rule"
  feature: string             // feature / module it belongs to ("" = unknown)
  section: string             // where in the document it comes from (heading / section number / page)
  quote: string               // short verbatim excerpt from the document (source reference)
  preconditions: string
  expectedResult: string
  ambiguous: boolean
  clarification: string       // what is unclear (when ambiguous)
}

export type ExtractedScenario = {
  id: string                  // TS-001…
  title: string
  requirementRefs: string[]   // REQ-… this scenario verifies (DEV-03 link)
  preconditions: string       // state that must hold before the steps (DEV-03)
  steps: string               // numbered, plain language — becomes the test case's Execution steps
  expectedResult: string      // what must be observed for the scenario to pass (DEV-03/05)
  startUrl: string | null
  needsLogin: boolean
  missing: string[]           // details the document did not give (shown to the user to fill)
  status: "ready" | "needs_info"
}

export type ExtractResult = {
  documentTitle: string
  startUrl: string | null
  counts: { requirements: number; features: number; workflows: number; clarifications: number }
  features: string[]
  workflows: string[]
  /** Problems with the document itself (unreadable parts, missing sections, not a requirements doc). */
  documentIssues: string[]
  clarifications: string[]
  requirements: ExtractedRequirement[]
  scenarios: ExtractedScenario[]
}

export function docKind(filename: string, contentType = ""): DocKind | null {
  const n = filename.toLowerCase()
  if (n.endsWith(".pdf") || contentType === "application/pdf") return "pdf"
  if (n.endsWith(".docx") || contentType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "docx"
  if (/\.(txt|md|markdown)$/.test(n) || contentType.startsWith("text/")) return "text"
  return null
}

// ── DOCX → text ────────────────────────────────────────────────────────────────────────────────────
/** Read one entry out of a zip archive (stored or deflated). Returns null when absent/unsupported. */
export function readZipEntry(buf: Uint8Array, wanted: string): Uint8Array | null {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  // End of central directory: last occurrence of PK\x05\x06 (comment can follow it, max 64 KB).
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) return null
  const count = dv.getUint16(eocd + 10, true)
  let p = dv.getUint32(eocd + 16, true)
  const dec = new TextDecoder()
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) return null
    const method = dv.getUint16(p + 10, true)
    const csize = dv.getUint32(p + 20, true)
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true)
    const local = dv.getUint32(p + 42, true)
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen))
    if (name === wanted) {
      if (dv.getUint32(local, true) !== 0x04034b50) return null
      const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true)
      const data = buf.subarray(start, start + csize)
      if (method === 0) return data
      if (method === 8) return new Uint8Array(inflateRawSync(data))
      return null
    }
    p += 46 + nameLen + extraLen + commentLen
  }
  return null
}

function decodeXmlEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) => {
    const k = e.toLowerCase()
    if (k === "amp") return "&"; if (k === "lt") return "<"; if (k === "gt") return ">"
    if (k === "quot") return '"'; if (k === "apos") return "'"
    const cp = k.startsWith("#x") ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)
    return Number.isFinite(cp) ? String.fromCodePoint(cp) : ""
  })
}

/** Plain text of a .docx (paragraphs → lines, tabs/breaks kept). */
export function docxText(buf: Uint8Array): string {
  const xml = readZipEntry(buf, "word/document.xml")
  if (!xml) throw new ExtractError("This .docx file could not be read. Save it again as .docx or PDF and retry.")
  const s = new TextDecoder().decode(xml)
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<w:(br|cr)\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
  return decodeXmlEntities(s).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim()
}

// ── LLM call ───────────────────────────────────────────────────────────────────────────────────────
const SYSTEM = `You analyse a software functional-requirements document and turn it into end-to-end UI test scenarios for a browser automation agent.
Return ONLY a JSON object with this shape:
{
  "documentTitle": string,
  "startUrl": string | null,          // the application's URL if the document gives one (http/https), else null
  "documentIssues": string[],         // AT MOST 4 short, high-level issues with the document itself (one plain sentence each, under ~40 words) — unreadable/garbled parts, missing sections, not a requirements document. Name the general problem once; do NOT enumerate every place it occurs. [] if none
  "features": string[],               // distinct features / modules
  "workflows": string[],              // distinct end-to-end user workflows
  "clarifications": string[],         // general questions about things the document leaves ambiguous or missing
  "requirements": [
    {
      "ref": string,                  // your own short id, e.g. "R1", "R2" (used to link scenarios)
      "title": string,                // short name of the requirement (max 100 chars)
      "description": string,          // what the system must do, in plain words
      "type": "functional" | "business_rule",
      "feature": string,              // which feature/module it belongs to
      "section": string,              // where it is in the document: section number / heading / page
      "quote": string,                // a short VERBATIM excerpt (max 200 chars) from the document that states it
      "preconditions": string,        // state that must hold first ("" if none)
      "expectedResult": string,       // the observable outcome the document requires ("" if the document does not say)
      "ambiguous": boolean,           // true if it is unclear, contradictory or untestable as written
      "clarification": string         // when ambiguous: what needs clarifying
    }
  ],
  "scenarios": [
    {
      "title": string,                // short, e.g. "User login with valid credentials" (max 100 chars)
      "requirementRefs": string[],    // refs of the requirement(s) above that this scenario verifies
      "preconditions": string,        // state that must hold before the steps ("" if none)
      "steps": string,                // numbered steps, one per line, plain language a tester can follow
      "expectedResult": string,       // what must be observed at the end for this scenario to PASS (concrete and checkable)
      "startUrl": string | null,      // page this scenario starts on, if the document says; else null
      "needsLogin": boolean,          // true if the user must be signed in
      "missing": string[]             // concrete details needed to run it that the document does not give (e.g. "valid username", "file to upload"); [] if none
    }
  ]
}
Rules: every scenario must link to at least one requirement. Cover the main positive flows first, then important negative/validation cases.
When several requirements are minor variations of the same interaction on the same screen (e.g. several filter fields, several similar buttons, several list columns), do NOT write one scenario per requirement — write ONE scenario that exercises them together (its steps touch each field/button in turn) and list all of their refs in "requirementRefs". Only give requirements separate scenarios when they test meaningfully different behavior, flows, or screens.
Do not invent URLs, credentials, data values or expected results; list what is missing in "missing" instead. At most ${MAX_REQUIREMENTS} requirements and ${MAX_SCENARIOS} scenarios.`

/** Finds the first balanced {...} object in free-form text (tolerates any prose/code-fence around it,
 *  unlike a strip-the-fence regex) — returns null if none closes (typically a response cut off mid-JSON
 *  by the completion-token limit). Brace/bracket counting is string- and escape-aware so braces inside
 *  JSON string values (quoted text, code samples, etc.) don't throw off the match. */
export function extractJsonObject(text: string): string | null {
  const start = text.indexOf("{")
  if (start < 0) return null
  let depth = 0, inStr = false, esc = false
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (inStr) {
      if (esc) esc = false
      else if (c === "\\") esc = true
      else if (c === '"') inStr = false
      continue
    }
    if (c === '"') { inStr = true; continue }
    if (c === "{") depth++
    else if (c === "}") { depth--; if (depth === 0) return text.slice(start, i + 1) }
  }
  return null
}
function httpUrl(v: unknown): string | null {
  const s = typeof v === "string" ? v.trim() : ""
  return /^https?:\/\/\S+$/.test(s) && s.length <= 500 ? s : null
}
function str(v: unknown, max: number): string { return typeof v === "string" ? v.trim().slice(0, max) : "" }
function strList(v: unknown, max: number, n: number): string[] {
  return (Array.isArray(v) ? v : []).map((x: unknown) => str(typeof x === "object" && x ? (x as any).name : x, max)).filter(Boolean).slice(0, n)
}
const pad3 = (n: number) => String(n).padStart(3, "0")

/** Validate/clamp the model's JSON into an ExtractResult (exported for tests). Our own REQ-/TS- ids are
 *  assigned here; the model's refs are only used to map scenario → requirement links. */
export function normalizeExtract(raw: any, filename: string): ExtractResult {
  const requirements: ExtractedRequirement[] = []
  const refMap = new Map<string, string>()   // model ref (lower-cased) → REQ-xxx
  for (const r of (Array.isArray(raw?.requirements) ? raw.requirements : []).slice(0, MAX_REQUIREMENTS)) {
    const title = str(r?.title, 120) || str(r?.description, 120)
    if (!title) continue
    const ref = "REQ-" + pad3(requirements.length + 1)
    const theirs = str(r?.ref, 40).toLowerCase()
    if (theirs) refMap.set(theirs, ref)
    refMap.set(ref.toLowerCase(), ref)
    const ambiguous = !!r?.ambiguous
    requirements.push({
      ref, title,
      description: str(r?.description, 2000),
      type: r?.type === "business_rule" ? "business_rule" : "functional",
      feature: str(r?.feature, 120),
      section: str(r?.section, 200),
      quote: str(r?.quote, 400),
      preconditions: str(r?.preconditions, 1000),
      expectedResult: str(r?.expectedResult, 1000),
      ambiguous,
      clarification: ambiguous ? (str(r?.clarification, 400) || "This requirement is unclear as written.") : "",
    })
  }

  const scenarios: ExtractedScenario[] = []
  for (const s of (Array.isArray(raw?.scenarios) ? raw.scenarios : []).slice(0, MAX_SCENARIOS)) {
    const title = str(s?.title, 120)
    const steps = str(Array.isArray(s?.steps) ? s.steps.join("\n") : s?.steps, 4000)
    if (!title || !steps) continue
    const missing = strList(s?.missing, 200, 10)
    const expectedResult = str(s?.expectedResult, 1000)
    if (!expectedResult && !missing.some(m => /expected/i.test(m))) missing.push("expected result")
    const requirementRefs = [...new Set(strList(s?.requirementRefs, 40, 10).map(x => refMap.get(x.toLowerCase())).filter((x): x is string => !!x))]
    scenarios.push({
      id: "TS-" + pad3(scenarios.length + 1),
      title, requirementRefs,
      preconditions: str(s?.preconditions, 1000),
      steps, expectedResult,
      startUrl: httpUrl(s?.startUrl),
      needsLogin: !!s?.needsLogin,
      missing,
      // Runnable once it has real steps, a checkable expected result and nothing the document left out.
      status: missing.length === 0 && steps.length >= 10 && !!expectedResult ? "ready" : "needs_info",
    })
  }

  const general = strList(raw?.clarifications, 300, 30)
  const clarifications = [...general, ...requirements.filter(r => r.ambiguous).map(r => `${r.ref}: ${r.clarification}`)]
  const features = strList(raw?.features, 120, 100)
  const workflows = strList(raw?.workflows, 160, 100)

  // Make a thin extraction VISIBLE instead of silently handing back a short list. The model is asked to
  // write at least one scenario per requirement (see SYSTEM), but a weaker/lite-tier model can still
  // under-deliver on that instruction for a long document — this surfaces exactly which requirements it
  // found but never turned into a scenario, so the gap shows up in the review UI (documentIssues) rather
  // than just looking like "the document only had a few requirements".
  const coveredRefs = new Set(scenarios.flatMap(s => s.requirementRefs))
  const uncovered = requirements.filter(r => !coveredRefs.has(r.ref))
  // KD-3248: this used to allow up to 20 issues at 300 chars each, PLUS an uncovered-requirements note
  // that named every single uncovered requirement with no cap — on a real document that added up to a
  // wall of text in the review UI. Keeps it to a few short lines (roughly 4-5, under ~200 words) instead:
  // at most 4 issues from the model, each capped well below its stated "~40 words" ask as a backstop in
  // case it ignores the prompt; the uncovered-requirements note below names only the first few refs.
  const documentIssues = strList(raw?.documentIssues, 220, 4)
  if (uncovered.length) {
    const shown = uncovered.slice(0, 4).map(r => r.ref)
    const rest = uncovered.length - shown.length
    documentIssues.push(
      `${uncovered.length} requirement${uncovered.length === 1 ? "" : "s"} found but no test scenario was generated for ` +
      (uncovered.length === 1 ? "it" : "them") + ": " + shown.join(", ") + (rest > 0 ? `, +${rest} more` : ""),
    )
  }

  return {
    documentTitle: str(raw?.documentTitle, 200) || filename,
    startUrl: httpUrl(raw?.startUrl),
    counts: {
      requirements: requirements.length,
      features: features.length || new Set(requirements.map(r => r.feature).filter(Boolean)).size,
      workflows: workflows.length,
      clarifications: clarifications.length,
    },
    features, workflows,
    documentIssues,
    clarifications,
    requirements,
    scenarios,
  }
}

export async function extractRequirements(opts: {
  bytes: Uint8Array; filename: string; contentType?: string
  projectId: string; actorEmail: string
  fetchImpl?: typeof fetch
  // KD: the UI's Cancel/X only ever aborted the BROWSER's own fetch — this request kept running
  // server-side to completion regardless (OpenRouter call, S3 upload, DB save), still billing the AI
  // call and still saving a result the user explicitly said to stop. Passing the original request's
  // AbortSignal through here and into the OpenRouter call means a client cancel now actually cancels
  // the work, not just the UI's wait for it.
  signal?: AbortSignal
  /** Overrides EXTRACT_TIMEOUT_MS for this call. */
  timeoutMs?: number
}): Promise<ExtractResult> {
  const { bytes, filename } = opts
  if (!bytes.length) throw new ExtractError("The file is empty.")
  if (bytes.length > EXTRACT_MAX_BYTES) throw new ExtractError("The file is larger than 25 MB.", 413)
  const kind = docKind(filename, opts.contentType || "")
  if (!kind) throw new ExtractError("Upload a PDF, DOCX or TXT file.")
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) throw new ExtractError("Document extraction is not configured on this server.", 503)

  let userContent: any
  if (kind === "pdf") {
    const b64 = Buffer.from(bytes).toString("base64")
    userContent = [
      { type: "text", text: `Requirements document "${filename}" is attached. Extract the test scenarios.` },
      { type: "file", file: { filename, file_data: `data:application/pdf;base64,${b64}` } },
    ]
  } else {
    const text = (kind === "docx" ? docxText(bytes) : new TextDecoder().decode(bytes)).slice(0, MAX_TEXT_CHARS)
    if (text.trim().length < 20) throw new ExtractError("No readable text was found in this document.")
    userContent = `Requirements document "${filename}":\n\n${text}`
  }

  let ok = true, inputTokens: number | null = null, outputTokens: number | null = null
  // Whichever comes first: the user cancelling, or the call outliving its time budget.
  const timeoutMs = opts.timeoutMs ?? EXTRACT_TIMEOUT_MS
  const timeout = AbortSignal.timeout(timeoutMs)
  const signal = opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout
  try {
    const resp = await (opts.fetchImpl ?? fetch)(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}`, "HTTP-Referer": "https://klavity.in" },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: SYSTEM }, { role: "user", content: userContent }],
        response_format: { type: "json_object" },
        // KD: was 16000. A big/detailed document (more requirements, longer "steps" fields, up to
        // MAX_SCENARIOS × 4000 chars each) can legitimately need more than that to finish its JSON —
        // the model gets cut off mid-object, which is invalid JSON, surfacing as the generic "Couldn't
        // read the extraction result" error with no indication it was actually a length cutoff. Raised
        // with a wide margin under this model's own completion-token ceiling (65,536).
        max_tokens: 32000,
      }),
      signal,
    })
    if (!resp.ok) {
      ok = false
      console.warn(`[requirements-extract] OpenRouter ${resp.status}: ${(await resp.text().catch(() => "?")).slice(0, 300)}`)
      throw new ExtractError("Couldn't analyse the document right now. Please try again.", 502)
    }
    const data: any = await resp.json()
    inputTokens = data.usage?.prompt_tokens ?? null
    outputTokens = data.usage?.completion_tokens ?? null
    let raw: any
    try {
      // KD: the stripper used to assume the ENTIRE message was one clean ```json … ``` fence (or no
      // fence at all) — any leading/trailing commentary the model adds (more likely on a large/edge-case
      // document) left that prose in place and broke JSON.parse outright. extractJsonObject() instead
      // finds the actual {...} object anywhere in the text, tolerating surrounding prose either way.
      const content = String(data.choices?.[0]?.message?.content || "")
      const jsonText = extractJsonObject(content)
      if (jsonText == null) {
        // No balanced {...} at all — almost always the completion was cut off mid-object (hit max_tokens).
        if (data.choices?.[0]?.finish_reason === "length") {
          throw new ExtractError("The document produced more content than could be extracted in one pass. Try a shorter document, or split it into parts.", 422)
        }
        throw new Error("no JSON object found in model output")
      }
      raw = JSON.parse(jsonText)
    } catch (e) {
      if (e instanceof ExtractError) throw e
      ok = false
      throw new ExtractError("Couldn't read the extraction result. Please try again.", 502)
    }
    const out = normalizeExtract(raw, filename)
    if (!out.scenarios.length) throw new ExtractError("No test scenarios could be found in this document. Check it describes the application's behaviour.", 422)
    return out
  } catch (e) {
    if (e instanceof ExtractError) throw e
    ok = false   // network failure etc.
    // KD: the caller (the /extract route) already stops on an aborted signal without reading this
    // message — the client disconnected, so nothing is listening. Skip the scary-looking warn log for
    // what's actually just the user clicking Cancel.
    const cancelled = !!opts.signal?.aborted || ((e as any)?.name === "AbortError" && !timeout.aborted)
    // Said plainly rather than as the generic failure: the analysis was still running when the backstop
    // fired, so "try again" alone would send the user straight back into the same long wait.
    const timedOut = !cancelled && timeout.aborted
    if (!cancelled && !timedOut) console.warn(`[requirements-extract] ${String((e as any)?.message || e).slice(0, 300)}`)
    if (timedOut) {
      console.warn(`[requirements-extract] gave up after ${timeoutMs}ms: ${filename}`)
      throw new ExtractError("The document took too long to analyse. Try a shorter document, or split it into parts.", 504)
    }
    throw new ExtractError(cancelled ? "Extraction cancelled." : "Couldn't analyse the document right now. Please try again.", cancelled ? 499 : 502)
  } finally {
    recordAiCall({
      type: "requirements-extract", feature: "requirements-extract", model: MODEL,
      projectId: opts.projectId, actorEmail: opts.actorEmail, inputTokens, outputTokens, ok,
    }).catch(() => {})
  }
}

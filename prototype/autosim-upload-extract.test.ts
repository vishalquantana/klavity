// AutoSims → Projects & Test Cases: "Upload & Extract" flow (upload → extract → review → add test cases,
// no run step) + test case F-01 fields (client wiring). Server behaviour: lib/requirements-extract.test.ts,
// lib/requirement-runs.test.ts and server.autosim-projects.route.test.ts.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

test("Upload & Extract button sits beside + New test case and opens the flow", () => {
  expect(js).toMatch(/id="aspTcExtract"[^']*'\s*\+\s*ui\('upload', 15\) \+ ' Upload &amp; Extract<\/button>'\s*\+\s*'<button class="btn btn-indigo" id="aspTcAdd">\+ New test case/)
  expect(js).toContain("$('aspTcExtract').onclick = function () { uxOpen() }")
})

test("the flow has every step up to adding the test cases, with the pre-filled details step", () => {
  for (const title of ["Upload Requirements", "Document Uploaded", "Extracting Requirements", "Review Extracted Requirements",
    "Test Scenarios Generated", "Review Test Cases", "Complete Test Case Details", "Adding Test Cases"]) {
    expect(js).toContain(`'${title}'`)
  }
  expect(js).toContain("if (a === 'run') { ux.step = 'details'")
  expect(js).toContain("uxBtn('create', uxAddLabel(sel.length), true)")
  expect(js).toContain("uxBtn('run', sel.length ? uxAddLabel(sel.length) : 'Select test cases'")
  expect(js).not.toContain('Next: add')
  expect(js).toContain("function uxAddLabel(n) { return 'Add ' + n + ' Test Case' + (n === 1 ? '' : 's') }")
  expect(js).toContain('#aspUxBg .ux-app{grid-template-columns:1fr 1fr')
  // Pre-fill incl. preconditions + expected result, editable per scenario.
  expect(js).toContain("({ title: s.title, steps: s.steps, pre: s.preconditions || '', exp: s.expectedResult || '', url: s.startUrl || '' })[f]")
  expect(js).toContain('data-ux-f="pre"')
  expect(js).toContain('data-ux-f="exp"')
  expect(js).toContain("url: uxStartUrl() || ''")
})

test("no run step after generating: adding closes the popup and shows them on the Test Cases board", () => {
  expect(js).not.toContain("'Running Tests in AutoSims'")
  expect(js).not.toContain("data-ux=\"stoprun\"")
  expect(js).not.toContain("uxBtn('startrun'")
  expect(js).not.toContain("function uxStartRun(")
  expect(js).not.toContain("'/requirement-runs'")
  expect(js).toContain("toast(plural(n, 'test case') + ' added to Test Cases')")
  // only a partial failure keeps the popup open, listing what was not added
  expect(js).toContain("if (ux.failed.length) { ux.step = 'done'; return uxDraw() }")
  expect(js).toContain("'Some Test Cases Were Not Added'")
})

test("extract → add (linked to scenarios) endpoints", () => {
  expect(js).toContain("'/extract' + (p ? '?project=' + encodeURIComponent(p) : '')")
  expect(js).toContain("fd.append('file', f, f.name)")
  expect(js).toContain("'/requirement-docs/' + encodeURIComponent(docId) + '/test-cases'")
  expect(js).toContain("scenario_id: sc.dbId")
})

test("client-side file checks match the server (PDF/DOCX/TXT/MD, ≤25 MB)", () => {
  expect(js).toContain("var UX_MAX = 25 * 1024 * 1024")
  expect(js).toContain("var UX_EXT = /\\.(pdf|docx|txt|md)$/i")
})

test("multi-file upload: the picker accepts several files, and extraction + creation are per-document", () => {
  // the native dialog (and drag/drop) allow selecting/dropping more than one file at once
  expect(js).toContain('<input type="file" id="uxFile" accept=".pdf,.docx,.txt,.md" multiple hidden>')
  expect(js).toContain("if (t.id === 'uxFile') { uxPick(t.files); t.value = ''; return }")
  expect(js).toContain("uxPick(e.dataTransfer.files)")
  // one /extract call per queued file; a failure on one doesn't stop the rest
  expect(js).toContain("for (var i = 0; i < total; i++) {")
  expect(js).toContain("failed.push(f.name + ': ' + (d.error || ('Extraction failed (' + r.status + ')')))")
  // ids are namespaced per document only when more than one is involved, so merged scenarios/requirements
  // from different documents never collide in the selected/open/edits maps
  expect(js).toContain("if (total > 1) {")
  expect(js).toContain("d.scenarios.forEach(function (s) { s.id = tag + s.id })")
  // the create step groups the selection back by source document (the API is scoped to one doc per call)
  expect(js).toContain("if (!byDoc[sc._docId]) { byDoc[sc._docId] = []; docOrder.push(sc._docId) }")
  expect(js).toContain("byDoc[sc._docId].push(sc)")
})

test("no backdrop close; closing after extraction parks it as a draft instead of discarding it", () => {
  expect(js).not.toMatch(/aspUxBg[^\n]*addEventListener\('click'/)
  // Extraction already saved the document's requirements/scenarios to the DB — closing here doesn't
  // lose them, it just leaves the document resumable under the Drafts tab (see autosim-testcase-drafts.test.ts).
  expect(js).not.toContain("confirmDanger('Discard the extracted test cases?'")
  expect(js).toContain("toast('Saved as a draft — continue it anytime from Drafts.')")
  expect(js).not.toContain("Saved under Requirements")
})

test("no Requirements tab: extracted test cases all land in the Test Cases tab", () => {
  expect(js).toContain("['test-cases', 'Test Cases']")
  expect(js).not.toContain("['requirements', 'Requirements']")
  expect(js).not.toContain("function drawRequirements(")
  expect(js).not.toContain("function drawReqDoc(")
  expect(js).not.toContain("function uxOpenFromDoc(")
  // old ?asp_tab=requirements links open Test Cases instead
  expect(js).toContain("if (tab === 'requirements') tab = 'test-cases'")
  // every extracted scenario is selected by default, not just the "ready" ones
  expect(js).toContain("d.scenarios.forEach(function (s) { ux.selected[s.id] = true })")
  // closing/finishing after adding goes to the Test Cases tab
  expect(js).toContain("go({ asp: cur.project.id, tab: 'test-cases' })")
  expect(js).not.toContain("tab: 'requirements'")
  // the requirement link + validation history stay on the test case page
  expect(js).toContain("function evidenceLinks(ev)")
})

test("test case page + form: preconditions, expected result, requirement, validation history; recording carries the expected result", () => {
  expect(js).toContain("{ key: 'preconditions', label: 'Preconditions'")
  expect(js).toContain("{ key: 'expected_result', label: 'Expected result'")
  expect(js).toContain("api('GET', tcBase + '/validation')")
  expect(js).toContain("openAutosimWizard(tc, objectiveFor(tc, tcReq))")
  expect(js).toContain("'Expected result (before finishing, confirm this is actually shown/true in the application): '")
})

// Pull the page's own helpers out of the IIFE to test them directly.
const helper = (name: string) => {
  const s = js.indexOf(`function ${name}(`); let i = js.indexOf("{", s), depth = 0
  for (; i < js.length; i++) { if (js[i] === "{") depth++; else if (js[i] === "}" && --depth === 0) break }
  return js.slice(s, i + 1)
}
const setupFns = new Function(`${helper("stepLines")}\n${helper("hasSetupSteps")}\n${helper("withSetupSteps")}\nreturn { hasSetupSteps, withSetupSteps }`)() as any
const PX4 = '1. Log in to the application with the attached credentials\n2. Security code: 147852\n3. Choose "PX4 Softwaress" company\n4. Wait until the dashboard page is visible.'

test("common setup steps go in front of a test case's steps, renumbered, and are never added twice", () => {
  const out = setupFns.withSetupSteps(PX4, "1. Open the Project Details page\n2. Toggle 'Archive' on")
  expect(out).toBe('1. Log in to the application with the attached credentials\n2. Security code: 147852\n3. Choose "PX4 Softwaress" company\n4. Wait until the dashboard page is visible.\n5. Open the Project Details page\n6. Toggle \'Archive\' on')
  expect(setupFns.hasSetupSteps(PX4, out)).toBe(true)
  expect(setupFns.withSetupSteps(PX4, out)).toBe(out)                       // idempotent
  expect(setupFns.withSetupSteps("", "1. Only this")).toBe("1. Only this")  // no setup → unchanged
})

test("setup steps are not on the project form; the details step asks PX4 vs other application", () => {
  expect(js).not.toContain("{ key: 'setup_steps'")
  expect(js).toContain('name="uxApp" value="px4"')
  expect(js).toContain('name="uxApp" value="other"')
  // required, just two plain options, no default, and the steps are never shown
  expect(js).toContain("Which application is this? *")
  expect(js).toContain("app ? app.value : (ux.shared && ux.shared.app) || '',")
  expect(js).toContain("if (sh.app !== 'px4' && sh.app !== 'other') { ux.err = 'Choose which application this is: PX4 or Other.'")
  expect(js).not.toContain('id="uxSetup"')
  expect(js).not.toContain("PX4 setup steps <span")   // no visible steps label
  // only PX4 prepends the (hidden) steps
  expect(js).toContain("var setup = sh.app === 'px4' ? String(sh.setup || '').trim() : ''")
  expect(js).toContain("api('PATCH', reqBase(), { setup_steps: setup })")
  expect(js).toContain("steps: withSetupSteps(setup, uxVal(sc, 'steps')).slice(0, 4000)")
})

test("each test case opens as an edit form (name, preconditions, steps, expected result, start URL) on review and details", () => {
  const row = helper("uxRow")
  for (const f of ['data-ux-f="title"', 'data-ux-f="pre"', 'data-ux-f="steps"', 'data-ux-f="exp"', 'data-ux-f="url"']) expect(row).toContain(f)
  // review: with a checkbox to untick; details: the selected test cases are listed (no checkbox)
  const review = js.slice(js.indexOf("case 'scenarios':"), js.indexOf("case 'details':"))
  const details = js.slice(js.indexOf("case 'details':"), js.indexOf("case 'creating':"))
  expect(review).toContain("sc.map(function (s) { return uxRow(s, true) })")
  expect(details).toContain("sel.map(function (s) { return uxRow(s, false) })")
  expect(details).toContain("Test cases to add")
  expect(row).toContain("(pickable ? '<input type=\"checkbox\" data-ux-sel=")
  // editing updates the row's name + pill in place
  expect(js).toContain("uxSyncRow(id)")
})

// KD-3178 (PR #262): the collapsed row shows "<doc initials>_<n>" instead of the raw TS-00N id, so a
// multi-upload review can tell at a glance which document a row came from. The fix resolves the doc via
// the scenario's OWN s._docId against ux.docs — not the nonexistent singular ux.file, which always read
// undefined and silently fell back to the plain id (the bug that shipped in #262).
const uxRowFn = (docs: any[]) => new Function("docs",
  `var ux = { open: {}, edits: {}, selected: {}, docs: docs }
   function ui() { return '' }
   ${helper("esc")}
   var UX_COVERED = ${js.match(/var UX_COVERED = (\/.*\/i)/)![1]}
   ${helper("uxMissing")}
   ${helper("uxPill")}
   ${helper("uxVal")}
   ${helper("uxRow")}
   return uxRow`)(docs) as (s: any, pickable: boolean) => string

function idSpan(html: string): string {
  return (html.match(/<span class="ux-id"[^>]*>([^<]*)<\/span>/) || [, ""])[1]
}

test("KD-3178: row label is the doc's initials + number, resolved from the scenario's OWN source doc (not a nonexistent single ux.file)", () => {
  const scenario = { id: "TS-003", title: "t", steps: "1. a", preconditions: "", startUrl: "", expectedResult: "ok", missing: [], requirementRefs: [] }
  // Single doc, multi-word name → first letter of each of the first two words, uppercased.
  const uxRow = uxRowFn([{ docId: "d1", fileName: "Convert static html.docx" }])
  expect(idSpan(uxRow({ ...scenario, _docId: "d1" }, true))).toBe("CS_3")
  // Single-word doc name → first 4 letters.
  const uxRowOneWord = uxRowFn([{ docId: "d1", fileName: "Signup.docx" }])
  expect(idSpan(uxRowOneWord({ ...scenario, _docId: "d1" }, true))).toBe("Sign_3")
})

test("KD-3178: leading/standalone punctuation in the filename is never picked as a word's \"letter\"", () => {
  const scenario = { id: "TS-001", title: "t", steps: "1. a", preconditions: "", startUrl: "", expectedResult: "ok", missing: [], requirementRefs: [] }
  // "_Scope for PM - Quantana __ Ascenra.docx": a leading "_" stuck to "Scope", plus punctuation-only
  // tokens ("-", "__") that must not count as "word 1"/"word 2" on their own.
  const uxRow = uxRowFn([{ docId: "d1", fileName: "_Scope for PM - Quantana __ Ascenra.docx" }])
  expect(idSpan(uxRow({ ...scenario, _docId: "d1" }, true))).toBe("SF_1")
  // A word that's all digits (e.g. a year) isn't a "letter" either — skip straight to the next real word.
  const uxRowYear = uxRowFn([{ docId: "d1", fileName: "2026 Release Notes.docx" }])
  expect(idSpan(uxRowYear({ ...scenario, _docId: "d1" }, true))).toBe("RN_1")
})

test("KD-3178: a multi-upload review tags each scenario with ITS OWN document, not whichever was uploaded first/last", () => {
  const scenario = { id: "TS-001", title: "t", steps: "1. a", preconditions: "", startUrl: "", expectedResult: "ok", missing: [], requirementRefs: [] }
  const docs = [{ docId: "d1", fileName: "Alpha onboarding.docx" }, { docId: "d2", fileName: "Beta checkout.docx" }]
  const uxRow = uxRowFn(docs)
  expect(idSpan(uxRow({ ...scenario, id: "1.TS-001", _docId: "d1" }, true))).toBe("AO_1")
  expect(idSpan(uxRow({ ...scenario, id: "2.TS-001", _docId: "d2" }, true))).toBe("BC_1")
})

test("KD-3178: an unresolvable _docId (or no docs at all) falls back to the plain id, same as before the tag existed", () => {
  const scenario = { id: "TS-004", title: "t", steps: "1. a", preconditions: "", startUrl: "", expectedResult: "ok", missing: [], requirementRefs: [] }
  expect(idSpan(uxRowFn([])({ ...scenario, _docId: "missing" }, true))).toBe("TS-004")
  expect(idSpan(uxRowFn([{ docId: "d1", fileName: "Doc.docx" }])({ ...scenario, _docId: "other" }, true))).toBe("TS-004")
})

test("KD-3178: underscores and hyphens split words too, same as spaces (\"cenetr_document\" -> CD, not \"cene\")", () => {
  const scenario = { id: "TS-001", title: "t", steps: "1. a", preconditions: "", startUrl: "", expectedResult: "ok", missing: [], requirementRefs: [] }
  const uxRow = uxRowFn([{ docId: "d1", fileName: "cenetr_document.docx" }])
  expect(idSpan(uxRow({ ...scenario, _docId: "d1" }, true))).toBe("CD_1")
  const uxRowHyphen = uxRowFn([{ docId: "d1", fileName: "QA-Test-Suite.docx" }])
  expect(idSpan(uxRowHyphen({ ...scenario, _docId: "d1" }, true))).toBe("QT_1")
})

// "Needs Info" only for what the user must still write in — not for start URL / login / PX4 codes,
// which the details step already asks for.
const missingFns = (edits: Record<string, any> = {}) => new Function("edits",
  `var ux = { edits: edits }\n${helper("uxVal")}\nvar UX_COVERED = ${js.match(/var UX_COVERED = (\/.*\/i)/)![1]}\n${helper("uxMissing")}\nreturn uxMissing`)(edits) as (s: any) => string[]

test("Needs Info ignores what the next step covers (URL, credentials, security code, company)", () => {
  const uxMissing = missingFns()
  const base = { id: "TS-001", title: "t", steps: "1. a", preconditions: "", startUrl: "", expectedResult: "Saved" }
  expect(uxMissing({ ...base, missing: ["start URL", "login credentials", "valid username and password", "security code", "company to choose"] })).toEqual([])
  expect(uxMissing({ ...base, missing: ["start URL", "a valid project name"] })).toEqual(["a valid project name"])
  expect(uxMissing({ ...base, expectedResult: "", missing: ["expected result"] })).toEqual(["expected result"])
})

// KD: status is frozen to what the model extracted — there is no real check that an edit actually
// supplies valid data, so one keystroke in the steps/preconditions box must not silently clear gaps
// the model flagged. The pill is a heads-up to review before adding, not a verdict on the edit.
test("editing a test case's steps/expected result does NOT clear the document's gaps", () => {
  const s = { id: "TS-002", title: "t", steps: "1. a", preconditions: "", startUrl: "", expectedResult: "", missing: ["a valid date"] }
  expect(missingFns()(s)).toEqual(["a valid date", "expected result"])
  expect(missingFns({ "TS-002": { steps: "1. a\n2. type 01/01/2026" } })(s)).toEqual(["a valid date", "expected result"])
  expect(missingFns({ "TS-002": { steps: "1. a", exp: "Date saved" } })(s)).toEqual(["a valid date", "expected result"])
})

test("test case list: AI badge for document-created test cases; Edit/Delete as side-by-side icon buttons", () => {
  const rows = helper("drawTcRows")
  expect(rows).toContain("var ai = t.requirementId ? ' <span class=\"asp-ai\"")
  expect(rows).toContain('class="asp-tc-acts"')
  expect(rows).toContain("class=\"asp-ibtn\" data-tedit=")
  expect(rows).toContain("class=\"asp-ibtn danger\" data-tdel=")
  expect(rows).toContain("ui('pencil', 15)")
  expect(rows).toContain("ui('trash', 15)")
  expect(js).toContain("'#aspRoot .asp-tc-acts{display:flex;gap:6px;justify-content:flex-end}'")
  // long URLs stay on one line (full URL on hover)
  expect(rows).toContain('class="asp-url"')
})

// Group field defaulted to "No group" on the "Complete Test Case Details" step even when Upload &
// Extract was opened from a Test Cases list already filtered to one group — forcing a manual re-select
// every time. "+ New test case" (openTestCaseWizard) already got this right; same fix here.
test("Complete Test Case Details: Group defaults to the group the Test Cases list is currently filtered on", () => {
  expect(js).toContain("group: (tcState.group !== 'all' && tcState.group !== 'none' ? tcState.group : ''), status: 'active' }")
})

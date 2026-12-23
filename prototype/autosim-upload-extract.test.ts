// AutoSims → Projects & Test Cases: "Upload & Extract" flow (upload → extract → review → add test cases,
// no run step) + test case F-01 fields (client wiring). Server behaviour: lib/requirements-extract.test.ts,
// lib/requirement-runs.test.ts and server.autosim-projects.route.test.ts.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

test("Upload & Extract is in the test case toolbar's overflow menu and opens the flow", () => {
  // "+ New test case" moved to the page header; Upload & Extract moved into the toolbar's menu,
  // where the filters that did not fit the bar also live. It still opens the same flow.
  expect(js).toMatch(/role="menuitem" id="aspTcExtract"[^']*'\s*\+\s*ui\('upload', 15\) \+ 'Upload &amp; Extract<\/button>'/)
  expect(js).toContain("$('aspTcExtract').onclick = function () { uxOpen() }")
  expect(js).toContain("aspTcAddHead")   // the create action, now in the header
})

test("the flow has every step up to adding the test cases, with the pre-filled details step", () => {
  for (const title of ["Upload Requirements", "Document Uploaded", "Extracting Requirements", "Review Extracted Requirements",
    "Review Test Cases", "Complete Test Case Details", "Adding Test Cases"]) {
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

// "Review Extracted Requirements" stacks a file card, an issues block and a requirements list PER
// document. The body it sits in was overflow:hidden with justify-content:center — so with more than one
// document nothing could be scrolled to: each list grew its own cramped scrollbar, and once the cards
// and issue text alone outgrew the body, centering pushed the content out of BOTH ends with the top end
// unreachable (scrollTop cannot go negative). That is why the first file card was sliced along its top.
test("the review body scrolls as one region instead of clipping its top", () => {
  const body = js.match(/#aspUxBg \.ux-body\{[^}]*\}/)![0]
  expect(body).toContain("overflow-y:auto")          // the body itself can scroll
  expect(body).not.toContain("overflow:hidden")      // ...which it could not before
  // Centering overflowing flex content is what made the top unreachable; `safe` falls back to flush-top.
  expect(body).toContain("justify-content:safe center")
  expect(body).not.toMatch(/justify-content:center/)
  // Review stacks several sections, so its lists sit at natural height and the body is the only scroller.
  expect(js).toContain("#aspUxBg .ux-body-flow{justify-content:flex-start}")
  expect(js).toContain("#aspUxBg .ux-body-flow>.ux-list{flex:0 0 auto;overflow:visible}")
  // Applied to the review step only — every other step keeps KD-3249's single inner scroller.
  expect(js).toContain(`'<div class="ux-body' + (ux.step === 'review' ? ' ux-body-flow' : '') + '">'`)
  // The bar is hidden by request; wheel/trackpad/keyboard still scroll, and the content is visibly cut
  // mid-row, which is the cue that there is more.
  expect(body).toContain("scrollbar-width:none")
  expect(js).toContain("#aspUxBg .ux-body::-webkit-scrollbar{width:0;height:0}")
})

// Opening a requirement re-renders the whole dialog (box.innerHTML = h), which resets scrollTop to 0.
// .ux-list was already preserved across that; .ux-body was not — and on review the BODY is the scroller,
// so expanding a row half way down threw the view back to the top of the dialog.
test("expanding a row keeps the review list where it was, rather than jumping to the top", () => {
  expect(js).toContain("var modal = box.parentNode, oldList = box.querySelector('.ux-list'), oldBody = box.querySelector('.ux-body')")
  expect(js).toContain("{ m: modal.scrollTop, l: oldList ? oldList.scrollTop : 0, b: oldBody ? oldBody.scrollTop : 0 }")
  expect(js).toContain("var nb = box.querySelector('.ux-body'); if (nb) nb.scrollTop = keep.b")
  // Only across redraws of the SAME step — moving to another step should still start at the top.
  expect(js).toContain("var keep = ux.lastStep === ux.step ?")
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
  // Test cases now live in the merged "Groups & Test Cases" tab; the guarantee is unchanged.
  expect(js).toContain("[WORK_TAB, 'Groups & Test cases'")
  expect(js).not.toContain("['requirements', 'Requirements']")
  expect(js).not.toContain("function drawRequirements(")
  expect(js).not.toContain("function drawReqDoc(")
  expect(js).not.toContain("function uxOpenFromDoc(")
  // old ?asp_tab=requirements links open Test Cases instead
  expect(js).toContain("tab === 'requirements') ? WORK_TAB")
  // every extracted scenario is selected by default, not just the "ready" ones
  expect(js).toContain("d.scenarios.forEach(function (s) { ux.selected[s.id] = true })")
  // closing/finishing after adding goes to the Test Cases tab
  expect(js).toContain("go({ asp: cur.project.id, tab: WORK_TAB })")
  expect(js).not.toContain("tab: 'requirements'")
  // the requirement link + validation history stay on the test case page
  expect(js).toContain("function evidenceLinks(ev)")
})

test("test case page + form: preconditions, expected result, requirement, validation history; recording carries the expected result", () => {
  // Matched across a line break: both definitions wrap in the source, so a single-line toContain() could
  // never match them and this assertion failed whatever the code said.
  expect(js).toMatch(/\{\s*key: 'preconditions', label: 'Preconditions'/)
  expect(js).toMatch(/\{\s*key: 'expected_result', label: 'Expected result'/)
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

// The extracting bar used to be pure animation: it eased to 90% in a fixed ~21s and waited there, so a
// long analysis read as a freeze and a finished file showed nothing. Two of the three things it could
// show ARE knowable, and both are now used — bytes actually sent (per file, the upload share) and files
// actually finished (each owns an equal band). Only the server's analysis, which reports nothing until
// it answers, is still eased.
const UX_UPLOAD_PCT = Number(js.match(/var UX_UPLOAD_PCT = (\d+)/)![1])

test("the extract bar's real signals: bytes sent and files finished", () => {
  // Upload is sent over XHR precisely because fetch() cannot report bytes sent.
  expect(js).toContain("xhr.upload.onprogress = function (e) { if (e && e.lengthComputable && e.total) onProgress(e.loaded / e.total) }")
  // Real bytes-sent fraction, monotonic, mapped into a share PROPORTIONAL to the file's size — a flat
  // quarter of the bar for a 1 KB file made the bar jump 0 → 25% the moment the request left.
  expect(js).toContain("ux.filePct = Math.max(ux.filePct, frac * ux.upShare)")
  expect(js).toContain("function uxUploadShare(bytes) { return Math.min(UX_UPLOAD_PCT, UX_UPLOAD_PCT * (Number(bytes) || 0) / UX_UPLOAD_FULL_BYTES) }")
  // Each file owns an equal band; finishing one snaps to that band's end, pass or fail.
  expect(js).toContain("ux.progress = Math.min(100, ux.fileIdx * band + (ux.filePct / 100) * band)")
  expect(js).toContain("if (ux === mine) { ux.fileIdx = i + 1; ux.filePct = 0; ux.creepAt = 0; ux.uploaded = false; ux.ana = 0; uxPaint() }")
  // Easing is confined to the analysis stretch — it does not start until every byte is out.
  expect(js).toContain("if (!ux.uploaded) return")
  expect(js).toContain("if (frac >= 1) ux.uploaded = true")
  // The multipart boundary must come from the browser, so no Content-Type is set by hand.
  expect(js).not.toMatch(/setRequestHeader\(\s*['"]Content-Type/i)
})

// Position within a file maps into that file's band, so the overall number only ever moves forward.
test("band arithmetic: real upload fraction and real file completions, no overshoot", () => {
  const overall = (total: number, fileIdx: number, filePct: number) => {
    const band = 100 / total
    return Math.min(100, fileIdx * band + (filePct / 100) * band)
  }
  // One file: the upload owns the first quarter, a finished file is 100%.
  expect(overall(1, 0, UX_UPLOAD_PCT)).toBeCloseTo(25, 5)       // bytes all sent
  expect(overall(1, 1, 0)).toBe(100)                            // done
  // Three files: each band is a third, and finishing file 2 really is two thirds.
  expect(overall(3, 1, 0)).toBeCloseTo(33.33, 1)
  expect(overall(3, 2, 0)).toBeCloseTo(66.67, 1)
  expect(overall(3, 3, 0)).toBe(100)
  // Mid-file never spills past its own band, and the last file never exceeds 100.
  expect(overall(3, 0, 99)).toBeLessThan(33.34)
  expect(overall(3, 2, 99)).toBeLessThan(100)
})

const phaseLabel = (state: any) => new Function("ux",
  `var UX_UPLOAD_PCT = ${UX_UPLOAD_PCT}
   ${helper("uxPhaseLabel")}
   return uxPhaseLabel()`)(state) as string

test("the line above the bar names the real phase, and which document when several were queued", () => {
  expect(phaseLabel({ files: [1], fileIdx: 0, uploaded: false })).toBe("Uploading document…")
  expect(phaseLabel({ files: [1], fileIdx: 0, uploaded: true })).toBe("Analyzing document…")
  expect(phaseLabel({ files: [1, 2, 3], fileIdx: 1, uploaded: true })).toBe("Analyzing document 2 of 3…")
  expect(phaseLabel({ files: [1, 2, 3], fileIdx: 0, uploaded: false })).toBe("Uploading document 1 of 3…")
  // Between the last file finishing and the step changing, fileIdx is already past the end — don't say "4 of 3".
  expect(phaseLabel({ files: [1, 2, 3], fileIdx: 3, uploaded: false })).toBe("Uploading document 3 of 3…")
  expect(phaseLabel(null)).toBe("Analyzing document…")   // never throws mid-teardown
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
  expect(review).toContain("shown.map(function (s) { return uxRow(s, true) })")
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

test("test case list: AI badge for document-created test cases; Edit/Delete in the row menu", () => {
  // The row markup moved into tcTableHtml (shared by the grouped and flat views) and its two icon
  // buttons became one overflow menu. Both actions are still on every row.
  const rows = helper("tcTableHtml")
  // The badge lost its leading space when the name cell became a flex row with a gap; it is
  // still conditional on requirementId and still an .asp-ai chip.
  expect(rows).toContain('var ai = t.requirementId ? \'<span class="asp-ai"')
  expect(rows).toContain("asp-tc-acts")
  const menu = helper("tcRowMenuHtml")
  expect(menu).toContain("data-tedit=")
  expect(menu).toContain("data-tdel=")
  expect(menu).toContain("IC.pencil")
  expect(menu).toContain("IC.trash")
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

// KD-3249: "Test Scenarios Generated" (summary tiles only) and "Review Test Cases" (the actual edit/
// select list) used to be two separate popups — closing the gap between generating scenarios and
// actually reviewing/picking them. They're now one "Review Test Cases" screen: the tiles sit on top of
// the same list, and double as filters over it, in a wider modal.
test("KD-3249: scenario review is a single combined screen (tiles + list + Back/Add), not two popups", () => {
  const review = helper("uxDraw").slice(helper("uxDraw").indexOf("case 'scenarios':"), helper("uxDraw").indexOf("case 'details':"))
  // no more separate "generated" step / "Review Test Cases" hop-to button between the two halves
  expect(js).not.toContain("case 'generated':")
  expect(js).not.toContain("uxBtn('scenarios', 'Review Test Cases', true)")
  // one frame, titled "Review Test Cases", carrying both the tiles and the list
  expect(review).toContain("uxFrame('Review Test Cases',")
  expect(review).toContain('<div class="ux-tiles three">')
  expect(review).toContain('<div class="ux-list">')
  expect(review).toContain("uxBtn('back', 'Back', false, { back: true })")
  expect(review).toContain("uxBtn('run', sel.length ? uxAddLabel(sel.length) : 'Select test cases'")
  // generating now lands directly on the combined screen
  expect(js).toContain("var NEXT = { generate: 'scenarios' }")
})

test("KD-3249: the summary tiles are clickable filters over the same list (Total/Ready/Incomplete)", () => {
  const tileFn = helper("uxTile")
  expect(tileFn).toContain("data-ux=\"filter\" data-filter=\"")
  const review = helper("uxDraw").slice(helper("uxDraw").indexOf("case 'scenarios':"), helper("uxDraw").indexOf("case 'details':"))
  expect(review).toContain("uxTile('list', sc.length, 'Test Scenarios', 'blue', 'all', filt)")
  expect(review).toContain("uxTile('check', ready.length, 'Ready', 'green', 'ready', filt)")
  expect(review).toContain("uxTile('alert', sc.length - ready.length, 'Incomplete'")
  // clicking a tile just sets the filter and redraws — it never touches selection/edits
  expect(helper("uxAction")).toContain("if (a === 'filter') { ux.filter = el.getAttribute('data-filter'); return uxDraw() }")
  expect(review).toContain("filt === 'ready' ? uxReady(s) : filt === 'incomplete' ? !uxReady(s) : true")
})

test("KD-3249: every Upload & Extract step shares one fixed, larger modal size (no per-step resize)", () => {
  expect(js).toContain("'#aspUxBg .asp-ux{max-width:920px;width:100%;height:85vh;overflow:hidden;padding:22px 24px;display:flex;flex-direction:column}'")
  expect(js).not.toContain("ux-wide")
})

// KD-3249 follow-up: "Complete Test Case Details" is a plain form (no big list to use the extra width),
// so it keeps its original, narrower width while every other step uses the new wider shared card.
test("KD-3249 follow-up: \"Complete Test Case Details\" keeps its original (narrower) width, every other step stays wide", () => {
  expect(js).toContain("modal.classList.toggle('ux-narrow', ux.step === 'details')")
  expect(js).toContain("'#aspUxBg .asp-ux.ux-narrow{max-width:520px}'")
})

// KD-3249 follow-up: a real `height` (not just max-height) makes every step the same size — but that
// only works cleanly with ONE scrollbar per screen. The row list (.ux-list/.ux-form) flex-grows to fill
// whatever's left under the fixed head/tiles/lead text, instead of also carrying its own max-height —
// so it's the only thing that scrolls, not a second ux-body scrollbar nested around it.
test("KD-3249: a single scroll region per screen — the row list flex-grows to fill the body, not a nested pair of scrollbars", () => {
  // KD-3249 achieved this by stopping the body from scrolling AT ALL (overflow:hidden), which held only
  // while a screen contained exactly one list to absorb the height. "Review Extracted Requirements"
  // stacks a card, an issues block and a list PER document, and there that rule left its content
  // unreachable. The body now scrolls when it genuinely overflows, and on review the lists sit at natural
  // height so the body is the single scroller — still one region per screen, never a nested pair.
  expect(js).toContain("#aspUxBg .ux-body{flex:1 1 auto;min-height:0;overflow-y:auto")
  expect(js).toContain("#aspUxBg .ux-body-flow>.ux-list{flex:0 0 auto;overflow:visible}")
  // On every other step the list still flex-grows to fill the body, so no body scrollbar appears there.
  expect(js).toContain("'#aspUxBg .ux-list{border:1px solid var(--line);border-radius:12px;flex:1 1 auto;min-height:0;overflow-y:auto")
  expect(js).not.toContain("max-height:480px")
  expect(js).not.toContain("max-height:340px")
  // "Complete Test Case Details" nests its list inside .ux-form — that has to flex-grow too, so its own
  // list still fills the remaining space rather than the form just overflowing .ux-body again.
  expect(js).toContain("'#aspUxBg .ux-form{display:flex;flex-direction:column;gap:6px;flex:1 1 auto;min-height:0}'")
})

// KD-3249 follow-up: with every step at the same fixed height, a short step (no big list to grow into,
// e.g. "Upload Requirements"/"Document Uploaded") left a LOT of visibly empty card below its small
// content. The stepper and the dropzone/file-card/note it contains are sized up to match the bigger
// card instead — bigger dots and a thicker connecting line, a roomier dropzone, a bigger file row.
test("KD-3249 follow-up: stepper, dropzone, file card and note are sized for the bigger card, not the old small one", () => {
  expect(js).toContain("'#aspUxBg .ux-stepper{display:flex;align-items:center;justify-content:center;gap:0;width:100%;max-width:320px;margin:16px auto 16px}'")
  expect(js).toContain("'#aspUxBg .ux-dot{width:32px;height:32px;border-radius:50%")
  expect(js).toContain("'#aspUxBg .ux-line{flex:1;height:2.5px;background:var(--line);margin:0 8px}#aspUxBg .ux-line.done{background:var(--green)}'")
  expect(js).not.toContain("max-width:260px")
  expect(js).toContain("'#aspUxBg .ux-drop{border:1.5px dashed var(--line);border-radius:14px;padding:56px 24px")
  expect(js).toContain("'#aspUxBg .ux-file{display:flex;align-items:center;gap:16px;border:1px solid var(--line);border-radius:12px;padding:18px 20px")
  expect(js).toContain("ui('cloud', 44)")
  expect(js).toContain("ui('doc', 22)")
  expect(js).toContain("ui('info', 18)")
})

// KD-3249 follow-up: .ux-body became a flex column (single-scrollbar fix above) — a flex item with auto
// side margins but no definite width shrinks to fit its content instead of stretching, which starved
// .ux-stepper's connecting lines (flex:1) of any room to grow, making them invisible. width:100% (still
// capped by max-width) keeps the stepper a definite size so the lines render again.
test("KD-3249 follow-up: the stepper has a definite width, so its connecting lines render (not starved by flex auto-margin shrink-to-fit)", () => {
  expect(js).toContain("'#aspUxBg .ux-stepper{display:flex;align-items:center;justify-content:center;gap:0;width:100%;max-width:320px;margin:16px auto 16px}'")
})

// #539 (same fix already used for other dashboard modals, e.g. New Ticket): the page behind the backdrop
// shouldn't still be scrollable while Upload & Extract is open.
test("KD-3249 follow-up: opening Upload & Extract locks background scroll; closing it restores scroll (#539)", () => {
  expect(helper("uxOpen")).toContain("document.body.style.overflow = 'hidden'   // #539: lock background scroll behind the backdrop")
  expect(helper("uxResumeDraft")).toContain("document.body.style.overflow = 'hidden'   // #539: lock background scroll behind the backdrop")
  expect(helper("uxClose")).toContain("document.body.style.overflow = ''   // #539: restore background scroll")
})

// Reported over and over as "stuck at 90%": the climb used to ease to a hard 90 in ~32s and STOP, which
// with a single document is the whole bar frozen on 90 for the rest of the analysis. Now it eases to 90
// over ~59s and then creeps a point every 3s to 99, so the bar is never still while work is outstanding.
// 99 is the hard stop — only the answer arriving takes it to 100. Runs the REAL tick body from the shipped
// file on a fake clock, so the numbers asserted are the ones users actually get.
test("the analysis bar reaches 90% at ~59s, then creeps 1% every 3s to 99%", () => {
  const EASE = Number(js.match(/var UX_EASE_TO = (\d+)/)![1])
  const CAP = Number(js.match(/UX_CREEP_CAP = (\d+)/)![1])   // same `var` statement as UX_EASE_TO
  const MS = Number(js.match(/UX_CREEP_MS = (\d+)/)![1])
  const TICK = Number(js.match(/\}, (\d+)\)\s*\n\s*ux\.ctrl = new AbortController/)![1])
  expect([EASE, CAP, MS]).toEqual([90, 99, 3000])
  expect(MS % TICK).toBe(0)        // the creep interval must divide the tick, or steps land late

  const body = js.match(/      if \(!ux\.uploaded\) return[\s\S]*?\n      \} else return /)![0]
  let clock = 0
  const step = new Function("ux", "UX_EASE_TO", "UX_CREEP_CAP", "UX_CREEP_MS", "Date",
    body.replace("uxPaint()", "") + "; return 0") as any
  const D = { now: () => clock }
  // A small document: the upload share rounds to ~0, so the bar starts at 0 and does NOT jump to 25.
  const ux: any = { filePct: 0, upShare: 0, uploaded: true, ana: 0, creepAt: 0 }
  let t = 0, prev = 0
  const at: Record<number, number> = {}
  for (let i = 0; i < 4000 && ux.filePct < CAP; i++) {
    step(ux, EASE, CAP, MS, D)
    t += TICK / 1000; clock += TICK
    const f = Math.floor(ux.filePct)
    if (f > Math.floor(prev) && at[f] === undefined) at[f] = t
    prev = ux.filePct
  }
  // ~59s to 90, not the old ~32s.
  expect(at[90]).toBeGreaterThan(56); expect(at[90]).toBeLessThan(62)
  // Then a point every 3s, all the way to the cap — the bar never stands still at 90.
  for (let pct = 92; pct <= 99; pct++) expect(at[pct] - at[pct - 1]).toBeCloseTo(3, 1)
  expect(at[99]).toBeGreaterThan(82)
  // And it stops at 99: 100% means the answer landed, never the timer.
  expect(ux.filePct).toBe(99)
})

// "At a single point it is jumping to 25" — the upload share used to be a flat 25% of the file's band.
// A 1 KB requirements document goes out in one packet, so xhr.upload.onload fired within ~100ms and
// completed a quarter of the bar in a single step, before anything had been analysed. The share is now
// proportional to the bytes actually being sent, so only a document big enough for the upload to take real
// time earns it — and the analysis ease is normalized, so 90% still lands at ~59s either way.
test("the upload share is proportional to file size, so a small document never jumps to 25%", () => {
  const FULL = 4 * 1024 * 1024
  const share = new Function("UX_UPLOAD_PCT", "UX_UPLOAD_FULL_BYTES",
    js.match(/function uxUploadShare\(bytes\) \{[^}]*\}/)![0] + "; return uxUploadShare")(UX_UPLOAD_PCT, FULL) as (b: number) => number

  expect(share(1024)).toBeLessThan(0.1)          // 1 KB text: effectively no jump at all
  expect(share(256_000)).toBeLessThan(2)         // 250 KB docx: a sliver
  expect(share(FULL / 2)).toBeCloseTo(12.5, 1)   // 2 MB: half the share
  expect(share(FULL)).toBe(UX_UPLOAD_PCT)        // 4 MB: the full share, earned
  expect(share(99 * FULL)).toBe(UX_UPLOAD_PCT)   // never more than the share
  expect(share(0)).toBe(0)
  expect(share(undefined as any)).toBe(0)        // a File with no size must not produce NaN

  // The ease runs on a normalized 0..1 track mapped onto what is left, so where the upload ended cannot
  // change how long the analysis stretch takes.
  expect(js).toContain("ux.filePct = Math.max(ux.filePct, ux.upShare + ux.ana * (UX_EASE_TO - ux.upShare))")
})

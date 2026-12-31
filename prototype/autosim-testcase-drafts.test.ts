// KD: closing "Upload & Extract" mid-review (e.g. on "Complete Test Case Details") looked like it
// discarded everything — even though extraction already saves a document's requirements + scenarios to
// the DB the moment it finishes. Fix: a dedicated "Drafts" tab beside Test Cases lists every document
// that isn't fully converted yet; clicking one reopens the wizard on the EXACT screen it was left on
// (tracked server-side via last_step), with nothing re-typed or re-extracted.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")

const helper = (name: string) => {
  const s = js.indexOf(`function ${name}(`); let i = js.indexOf("{", s), depth = 0
  for (; i < js.length; i++) { if (js[i] === "{") depth++; else if (js[i] === "}" && --depth === 0) break }
  return js.slice(s, i + 1)
}

// ── loadProject: fetches the requirement docs alongside the project, so drafts are known up front ──
test("loadProject: fetches this module's requirement docs and stores them on cur.reqDocs", () => {
  expect(helper("loadProject")).toContain("d.reqDocs = (await api('GET', '/api/autosim-projects/' + encodeURIComponent(apId) + '/requirement-docs')).docs || []")
})

// ── draftDocs(): pure filter, a document is a draft while some of its scenarios aren't test cases yet ──
const draftDocsFn = new Function("cur", helper("draftDocs") + "; return draftDocs()") as (cur: any) => any[]

test("draftDocs: in progress (some scenarios still pending) counts as a draft", () => {
  expect(draftDocsFn({ reqDocs: [{ id: "d1", scenarioCount: 5, testCaseCount: 2 }] }).map((d: any) => d.id)).toEqual(["d1"])
})
test("draftDocs: fully converted (every scenario is now a test case) is not a draft", () => {
  expect(draftDocsFn({ reqDocs: [{ id: "d2", scenarioCount: 3, testCaseCount: 3 }] })).toEqual([])
})
test("draftDocs: a document with no scenarios extracted is not a draft", () => {
  expect(draftDocsFn({ reqDocs: [{ id: "d3", scenarioCount: 0, testCaseCount: 0 }] })).toEqual([])
})
test("draftDocs: no reqDocs loaded yet is just an empty list, not a crash", () => {
  expect(draftDocsFn({})).toEqual([])
})

// ── Drafts lives as its own tab beside Test Cases, with a live count badge ──────────────────────────
test("Drafts is a tab beside Test Cases, badged with how many drafts there are", () => {
  const fn = helper("renderProject")
  expect(fn).toContain("var nDrafts = draftDocs().length")
  // The tab was renamed to "Drafted Test Cases" on request; it is the same tab with the same body,
  // and the draft count still rides in its own badge.
  expect(fn).toContain("['drafts', 'Drafted Test Cases', nDrafts || null, IC.history]")
})

test("drawTab: 'drafts' routes to drawDrafts()", () => {
  expect(helper("drawTab")).toContain("if (tab === 'drafts') return drawDrafts()")
})

// ── drawDrafts(): one card per draft, with progress and Continue/Discard, or an empty state ─────────
test("drawDrafts: shows an empty state when there are no drafts", () => {
  expect(helper("drawDrafts")).toContain("<div class=\"empty\">No drafts.")
})

test("drawDrafts: each card shows the document name, progress, and Continue/Discard, wired to their handlers", () => {
  const fn = helper("drawDrafts")
  expect(fn).toContain("<div class=\"asp-draft-name\">' + esc(d.title || d.filename) + '</div>'")
  expect(fn).toContain("d.testCaseCount + ' of ' + d.scenarioCount + ' test case'")
  expect(fn).toContain("data-draftdel=\"' + esc(d.id) + '\">Discard</button>")
  expect(fn).toContain("data-draftgo=\"' + esc(d.id) + '\">Continue</button>")
  expect(fn).toContain("b.onclick = function () { uxResumeDraft(b.getAttribute('data-draftgo')) }")
  expect(fn).toContain("b.onclick = function () { discardDraft(b.getAttribute('data-draftdel')) }")
})

// ── Discarding a draft: deletes the requirement doc (test cases already created from it are kept) ──
test("discardDraft: deletes the requirement doc behind the draft after confirming, then refreshes Drafts", () => {
  const fn = helper("discardDraft")
  expect(fn).toContain("await api('DELETE', reqBase() + '/requirement-docs/' + encodeURIComponent(docId))")
  expect(fn).toContain("await renderProject(cur.project.id, 'drafts')")
})

// ── Resuming a draft: reconstructs the wizard on the EXACT screen it was left on ─────────────────────
test("uxResumeDraft: fetches the doc's detail and resumes on its last_step (falling back to 'review')", () => {
  const fn = helper("uxResumeDraft")
  expect(fn).toContain("var detail = await api('GET', reqBase() + '/requirement-docs/' + encodeURIComponent(docId))")
  expect(fn).toContain("step: doc.lastStep || 'review'")
  expect(fn).toContain("resumed: true")
})

test("uxResumeDraft: only scenarios not yet turned into test cases are offered again", () => {
  const fn = helper("uxResumeDraft")
  expect(fn).toContain("var doc = detail.doc, pending = (detail.scenarios || []).filter(function (s) { return !s.testCaseId })")
  expect(fn).toContain("if (!pending.length) { toast('All test cases from this document have already been added.'); return renderProject(cur.project.id, 'drafts') }")
})

test("uxResumeDraft: the full extracted requirements list is rebuilt too (needed if the user steps back to Review Extracted Requirements)", () => {
  const fn = helper("uxResumeDraft")
  expect(fn).toContain("documentIssues: doc.issues")
  expect(fn).toContain("requirements: detail.requirements || []")
})

test("uxResumeDraft: rebuilt scenarios carry dbId (for creation) and requirementRefs resolved from ids back to refs", () => {
  const fn = helper("uxResumeDraft")
  expect(fn).toContain("var reqRefById = {}; (detail.requirements || []).forEach(function (q) { reqRefById[q.id] = q.ref })")
  expect(fn).toContain("id: s.ref, dbId: s.id, title: s.title, requirementRefs: (s.requirementIds || []).map(function (rid) { return reqRefById[rid] || rid })")
})

test("uxResumeDraft: every pending scenario starts selected, same as a fresh extraction", () => {
  expect(helper("uxResumeDraft")).toContain("pending.forEach(function (s) { ux.selected[s.ref] = true })")
})

// ── uxSaveStep: persists the screen reached so a later resume lands on the SAME one ──────────────────
test("uxSaveStep: PATCHes last_step for every document in the current session, ignoring non-resumable steps", () => {
  const fn = helper("uxSaveStep")
  expect(fn).toContain("if (['review', 'scenarios', 'details'].indexOf(step) < 0) return")
  expect(fn).toContain("api('PATCH', reqBase() + '/requirement-docs/' + encodeURIComponent(d.docId), { last_step: step }).catch(function () { })")
})

test("uxSaveStep is called on every forward/backward step transition that reaches a resumable screen", () => {
  expect(js).toContain("ux.step = 'review'; uxSaveStep('review')")
  expect(js).toContain("ux.step = 'details'; ux.err = ''; uxSaveStep('details')")
  expect(js).toContain("if (NEXT[a]) { ux.step = NEXT[a]; ux.err = ''; uxSaveStep(NEXT[a]); return uxDraw() }")
  const backFn = helper("uxAction")
  expect(backFn).toContain("ux.err = ''; uxSaveStep(ux.step); return uxDraw()")
})

// ── Closing mid-review no longer claims work is lost: it's already saved, so just park it as a draft ──
test("uxRequestClose: closing after extraction no longer warns about discarding — it's already saved as a draft", () => {
  const fn = helper("uxRequestClose")
  expect(fn).not.toContain("Discard the extracted test cases?")
  expect(fn).toContain("if (ux.docs.length && ['review', 'scenarios', 'details'].indexOf(ux.step) >= 0) {")
  expect(fn).toContain("toast('Saved as a draft — continue it anytime from Drafts.')")
  expect(fn).toContain("if (cur) renderProject(cur.project.id, currentTab())")
})

test("uxRequestClose: cancelling mid-extraction (nothing saved yet) still warns, since that really would be lost", () => {
  expect(helper("uxRequestClose")).toContain("Stop extracting requirements?")
})

// ── A resumed draft has no upload history behind it — Back from its first screen (Review Extracted
// Requirements) must not walk into the empty 'uploaded' step (zero queued files) instead of just closing.
test("uxAction 'back': from a resumed draft's first screen (review), Back closes/parks it instead of going to the empty 'uploaded' step", () => {
  expect(helper("uxAction")).toContain("if (ux.resumed && ux.step === 'review') return uxRequestClose()")
})

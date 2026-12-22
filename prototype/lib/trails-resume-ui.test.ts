// Demo-stability Task 2 (B): the dashboard's Resume buttons follow the SERVER's verdict.
//   - Resume is shown only when the session payload says `resumable: true` (never merely because a checkpoint exists);
//   - Resume posts to `resumeTargetId` (a failed resume child targets its restored parent), falling back to the session id;
//   - a refusal (409 / network) shows the server's plain-language message and re-enables the button - it is never swallowed.
// The shipped pages are inline JS and the repo has no DOM runner, so: (1) behaviourally exercise the real startResume source
// extracted from each page with stubbed fetch/document, (2) contract-assert the dialogs no longer gate on the checkpoint.
import { test, expect, describe } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const pub = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public")
const DASH = fs.readFileSync(path.join(pub, "dashboard.html"), "utf8")
const TRAILS = fs.readFileSync(path.join(pub, "trails.html"), "utf8")

function extractFn(src: string, name: string): string {
  const start = src.indexOf("function " + name + "(")
  if (start < 0) throw new Error("function not found: " + name)
  let depth = 0
  let i = src.indexOf("{", start)
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++
    else if (src[i] === "}") { depth--; if (depth === 0) return src.slice(start, i + 1) }
  }
  throw new Error("unbalanced braces: " + name)
}

type Harness = { calls: string[]; started: string[]; startResume: (s: any, b: any, e: any, cb?: () => void) => Promise<void>; opened: () => boolean }
function harness(src: string, respond: (url: string) => { ok: boolean; status: number; json: () => Promise<any> } | Error): Harness {
  const calls: string[] = []; const started: string[] = []
  let ntBgOpen = false
  const els: Record<string, any> = {}
  const el = (id: string) => (els[id] ??= { value: "", disabled: false, innerHTML: "", classList: { add: () => { if (id === "ntBg") ntBgOpen = true } } })
  const document = { getElementById: el }
  const fetchStub = async (url: string) => { calls.push(url); const r = respond(url); if (r instanceof Error) throw r; return r }
  const code = "return async " + extractFn(src, "startResume")
  const startResume = new Function("fetch", "document", "projQ", "loadResumableDrafts", "pollAuthor", "openModal", code)(
    fetchStub, document, () => "?project=p1", () => {}, (id: string) => { started.push(id) }, (id: string) => { if (id === "ntBg") ntBgOpen = true },
  )
  return { calls, started, startResume, opened: () => ntBgOpen }
}
const okResp = (body: any) => ({ ok: true, status: 202, json: async () => body })
const errResp = (status: number, body: any) => ({ ok: false, status, json: async () => body })

describe.each([["dashboard.html", DASH], ["trails.html", TRAILS]] as const)("startResume in %s", (_name, src) => {
  test("posts to resumeTargetId when the server supplies it (a failed child resumes its restored parent)", async () => {
    const h = harness(src, () => okResp({ sessionId: "auth_new" }))
    const btn = { disabled: false, textContent: "Resume from checkpoint" }; const err = { textContent: "" }
    await h.startResume({ id: "auth_failed_child", resumeTargetId: "auth_parent", name: "n", baseUrl: "u", objective: "o" }, btn, err)
    expect(h.calls).toHaveLength(1)
    expect(h.calls[0]).toContain("/api/trails/author/auth_parent/resume")
    expect(h.calls[0]).not.toContain("auth_failed_child")
    expect(h.started).toEqual(["auth_new"])
  })
  test("falls back to the session's own id when there is no separate target (banner rows)", async () => {
    const h = harness(src, () => okResp({ sessionId: "auth_new" }))
    await h.startResume({ id: "auth_self", name: "n", baseUrl: "u", objective: "o" }, null, null)
    expect(h.calls[0]).toContain("/api/trails/author/auth_self/resume")
  })
  test("a 409 shows the server's message, re-enables the button with its original label, and starts nothing", async () => {
    const msg = "This AutoSim is not paused, so it can't be resumed. Please start a new run."
    const h = harness(src, () => errResp(409, { error: msg }))
    const btn = { disabled: false, textContent: "Resume from checkpoint" }; const err = { textContent: "" }
    await h.startResume({ id: "auth_x", name: "n", baseUrl: "u", objective: "o" }, btn, err)
    expect(err.textContent).toBe(msg)
    expect(btn.disabled).toBe(false)
    expect(btn.textContent).toBe("Resume from checkpoint")
    expect(h.started).toEqual([])
  })
  test("a refusal without a body still shows an understandable message (not blank), and a network error says so", async () => {
    const h1 = harness(src, () => ({ ok: false, status: 500, json: async () => { throw new Error("no json") } }))
    const e1 = { textContent: "" }
    await h1.startResume({ id: "a" }, { disabled: false, textContent: "Resume" }, e1)
    expect(e1.textContent.length).toBeGreaterThan(5)
    expect(e1.textContent).not.toMatch(/Error:|SQLITE|stack/)
    const h2 = harness(src, () => new Error("fetch failed"))
    const e2 = { textContent: "" }
    await h2.startResume({ id: "a" }, { disabled: false, textContent: "Resume" }, e2)
    expect(e2.textContent).toMatch(/network error/i)
  })
})

describe("dashboard.html dialogs follow the server verdict", () => {
  test("no Resume button is gated on the mere presence of a checkpoint", () => {
    expect(DASH).not.toMatch(/if \(s\.checkpoint\) (stalBtns|wizStalBtns)/)
  })
  test("both stopped-run dialogs offer Resume only when s.resumable is true and use the shared startResume (no inline handler)", () => {
    expect(DASH).toMatch(/s\.resumable === true && s\.resumeTargetId/)
    expect(DASH).not.toMatch(/fetch\("\/api\/trails\/author\/" \+ encodeURIComponent\(sessionId\) \+ "\/resume"/)
    expect(DASH).toMatch(/startResume\(s, ntR,/)
    expect(DASH).toMatch(/startResume\(s, wizR,/)
  })
  test("each dialog has a place to show the refusal message", () => {
    expect(DASH).toContain('id="ntResumeErr"')
    expect(DASH).toContain('id="wizResumeErr"')
  })
})

describe("trails.html create dialog follows the server verdict", () => {
  test("canResume comes from the server, not from `status === stalled && checkpoint`", () => {
    expect(TRAILS).not.toMatch(/canResume = s\.status === "stalled" && s\.checkpoint/)
    expect(TRAILS).toMatch(/canResume = s\.resumable === true && !!s\.resumeTargetId/)
  })
})

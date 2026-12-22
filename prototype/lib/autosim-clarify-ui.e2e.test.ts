// Real-Chromium test of public/autosim-clarify.js (dynamic clarification UI) with a stubbed fetch. No server, no network.
// Run: bun test ./lib/autosim-clarify-ui.e2e.test.ts   (skipped in the full suite, like the other e2e files)
import { test as bunTest, expect, beforeAll, afterAll } from "bun:test"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

const RUN = Bun.argv.some((a) => a.includes("autosim-clarify-ui.e2e.test.ts"))
const test = RUN ? bunTest : ((name: string, ...rest: any[]) => (bunTest.skip as any)(`${name} (skipped in full suite)`, ...rest)) as typeof bunTest

const SRC = readFileSync(resolve(import.meta.dir, "..", "public", "autosim-clarify.js"), "utf8")
let browser: any, page: any

const QUESTIONS = [
  { key: "credentials", question: "Which saved test account?", type: "select", required: true, options: [{ value: "qa-admin", label: "qa-admin" }, { value: "qa-viewer", label: "qa-viewer" }] },
  { key: "target", question: "Which project exactly?", type: "text", required: true, placeholder: "Name or ID" },
  { key: "notes", question: "Anything else?", type: "textarea", required: false },
  { key: "dry", question: "Dry run first?", type: "boolean", required: true },
  { key: "count", question: "How many rows?", type: "number", required: false },
  { key: "future", question: "A kind we have not built yet", type: "calendar-widget", required: true },   // unknown type => text box
]

beforeAll(async () => {
  if (!RUN) return
  const puppeteer = (await import("puppeteer-core")).default
  const { chromium } = await import("playwright")
  browser = await puppeteer.launch({ executablePath: chromium.executablePath(), headless: true, args: ["--no-sandbox"] })
  page = await browser.newPage()
  await page.goto("data:text/html,<html><body><div id=box></div></body></html>")
  await page.evaluate(`
    window.__posts = []
    window.fetch = async function (url, init) {
      var body = JSON.parse(init.body); window.__posts.push(body)
      if (!body.clarifications) return new Response(JSON.stringify({ error: "More information is needed", needsClarification: true, questions: ${JSON.stringify(QUESTIONS)}, expectedOutcome: "Verify it is Approved", warnings: [] }), { status: 422, headers: { "content-type": "application/json" } })
      return new Response(JSON.stringify({ sessionId: "auth_test" }), { status: 202, headers: { "content-type": "application/json" } })
    }`)
  await page.addScriptTag({ content: SRC })
}, 60_000)
afterAll(async () => { try { await browser?.close() } catch {} })

test("questions render as dynamic controls by type; required + secret-looking answers are blocked; answers resubmit as clarifications and execution continues", async () => {
  await page.evaluate(`window.__result = null; void window.klavAuthorSubmit("/api/trails/author", { name: "n", objective: "Log in and complete the first pending action" }, document.getElementById("box")).then(function (r) { return r.json().then(function (j) { window.__result = { status: r.status, j: j } }) })`)
  await page.waitForSelector('[data-testid="klav-clarify"]', { timeout: 5000 })

  const kinds = await page.evaluate(`Array.from(document.querySelectorAll("[data-key]")).map(function (e) { return e.dataset.key + ":" + e.tagName.toLowerCase() + (e.type ? "/" + e.type : "") })`)
  expect(kinds).toEqual(["credentials:select/select-one", "target:input/text", "notes:textarea/textarea", "dry:select/select-one", "count:input/number", "future:input/text"])
  expect(await page.evaluate(`document.querySelector(".klav-clar-objective").textContent`)).toContain("complete the first pending action")
  expect(await page.evaluate(`Array.from(document.querySelectorAll('[data-key="credentials"] option')).map(function (o) { return o.value }).filter(Boolean)`)).toEqual(["qa-admin", "qa-viewer"])

  // 1) nothing filled: required validation blocks submit, nothing is posted a 2nd time
  await page.click('[data-testid="klav-clarify-go"]')
  expect(await page.evaluate(`Array.from(document.querySelectorAll(".klav-clar-err")).map(function (e) { return e.textContent })`)).toEqual(["This answer is required.", "This answer is required.", "", "This answer is required.", "", "This answer is required."])
  expect(await page.evaluate(`window.__posts.length`)).toBe(1)

  // 2) a literal code in a free-text answer is refused client-side
  await page.select('[data-key="credentials"]', "qa-admin")
  await page.type('[data-key="target"]', "147852")
  await page.select('[data-key="dry"]', "No")
  await page.type('[data-key="future"]', "tomorrow")
  await page.click('[data-testid="klav-clarify-go"]')
  expect(await page.evaluate(`document.querySelectorAll(".klav-clar-err")[1].textContent`)).toContain("Do not enter passwords or codes")
  expect(await page.evaluate(`window.__posts.length`)).toBe(1)

  // 3) valid answers: resubmitted with the SAME body + clarifications {key: answer}
  await page.$eval('[data-key="target"]', (e: any) => { e.value = "" })
  await page.type('[data-key="target"]', "Disposable Demo 7")
  await page.click('[data-testid="klav-clarify-go"]')
  await page.waitForFunction("window.__result !== null", { timeout: 5000 })
  const posts = await page.evaluate(`window.__posts`)
  expect(posts.length).toBe(2)
  expect(posts[1].objective).toBe(posts[0].objective)
  expect(posts[1].clarifications).toEqual({ credentials: "qa-admin", target: "Disposable Demo 7", dry: "No", future: "tomorrow" })
  expect(await page.evaluate(`window.__result`)).toEqual({ status: 202, j: { sessionId: "auth_test" } })
}, 30_000)

test("Cancel starts nothing and reports it", async () => {
  await page.evaluate(`window.__posts = []; window.__result = null; void window.klavAuthorSubmit("/api/trails/author", { name: "n", objective: "Log in and complete the first pending action" }, document.getElementById("box")).then(function (r) { return r.json().then(function (j) { window.__result = { status: r.status, j: j } }) })`)
  await page.waitForSelector('[data-testid="klav-clarify-cancel"]', { timeout: 5000 })
  await page.click('[data-testid="klav-clarify-cancel"]')
  await page.waitForFunction("window.__result !== null", { timeout: 5000 })
  const res = await page.evaluate(`window.__result`)
  expect(res.status).toBe(400)
  expect(res.j.error).toContain("no AutoSim was started")
  expect(await page.evaluate(`window.__posts.length`)).toBe(1)     // only the first (rejected) attempt; nothing resubmitted
}, 30_000)

test("a select question with no choices shows a clear message instead of an empty dropdown", async () => {
  await page.evaluate(`window.__r2 = null; void window.klavAskClarifications({ questions: [{ key: "credentials", question: "Which saved test account?", type: "select", options: [] }] }, "obj", document.getElementById("box"))`)
  await page.waitForSelector(".klav-clar-empty", { timeout: 5000 })
  expect(await page.evaluate(`document.querySelector(".klav-clar-empty").textContent`)).toContain("No choices")
}, 15_000)

test("the recorded-journey renderer is defined by the same script (executed / skipped / failed shown distinctly)", async () => {
  const have = await page.evaluate(`typeof window.klavLoadJourney + "/" + typeof window.klavRenderJourney`)
  expect(have).toBe("function/function")
  await page.evaluate(`klavRenderJourney(document.getElementById("box"), { status: "partial", statusReason: "1 step(s) skipped.", objective: "o", counts: { executed: 1, skipped: 1, failed: 1 }, verificationVerdict: "green", objectiveVerified: true, steps: [
    { idx: 0, op: "click", outcome: "executed", rationale: "a" }, { idx: 1, op: "click", outcome: "skipped", rationale: "b", skipNote: "already clicked" }, { idx: 2, op: "click", outcome: "failed", rationale: "c", error: "boom", screenshotUrl: "/x/shot" } ] }, "?project=p")`)
  expect(await page.evaluate(`Array.from(document.querySelectorAll(".jr-step")).map(function (e) { return e.dataset.outcome })`)).toEqual(["executed", "skipped", "failed"])
  expect(await page.evaluate(`document.querySelector('[data-testid="journey-status"]').textContent`)).toContain("Partially succeeded")
  expect(await page.evaluate(`document.querySelector(".jr-step a").getAttribute("href")`)).toBe("/x/shot?project=p")
}, 15_000)

// KD-3201: Create a module, step 1 -> step 2 lagged because "Next" first fetched the whole module list
// (duplicate-name check) and only then opened step 2, which started a SECOND request for the first module's
// test cases. The wizard now prefetches both while step 1 is being filled in, and Next reuses that data.
import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"

const src = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8")
const fn = (name: string) => {
  const i = src.indexOf("function " + name + "(")
  expect(i).toBeGreaterThan(-1)
  const open = src.indexOf("{", i)
  let depth = 0
  for (let j = open; j < src.length; j++) {
    if (src[j] === "{") depth++
    else if (src[j] === "}" && --depth === 0) return src.slice(i, j + 1)
  }
  throw new Error("unbalanced " + name)
}

test("opening the module wizard prefetches the module list", () => {
  expect(fn("openModuleWizard")).toContain("wizLoadProjects()")
})

test("step 1 Next does not start its own module-list request", () => {
  const next = fn("wizNext")
  const step1 = next.slice(0, next.indexOf("if (wiz.step === 2)"))
  expect(step1).not.toContain("api('GET', '/api/autosim-projects')")
  expect(step1).toContain("await wizLoadProjects()")   // waits on the SAME in-flight prefetch when not back yet
  expect(step1).toContain("already exists.")           // duplicate-name check still happens at step 1
})

test("the list prefetch is shared, records projectId and chains the test-case prefetch", () => {
  const load = fn("wizLoadProjects")
  expect(load).toContain("if (w.projPromise) return w.projPromise")
  expect(load).toContain("w.projectId = d.projectId")
  expect(load).toContain("wizLoadCases()")
  expect(load).toContain("if (wiz !== w) return")      // a closed wizard's late response is ignored
})

test("test cases are cached per module, failures included (no re-fetch loop on render)", () => {
  const cases = fn("wizLoadCases")
  expect(cases).toContain("w.caseCache[w.srcId]")
  expect(cases).toContain("err: e.message")
  expect(cases).not.toContain("delete w.caseCache")
})

// Behavioural check: run the real loader functions against a fake api() and count requests.
test("one list request + one test-case request total, and step 2 has its data before Next", async () => {
  const calls: string[] = []
  const pending: Array<() => void> = []
  const api = (_m: string, url: string) => {
    calls.push(url)
    return new Promise<any>((res) => pending.push(() => res(url === "/api/autosim-projects"
      ? { projectId: "proj_1", projects: [{ id: "asp_a", name: "Login" }, { id: "asp_b", name: "Billing" }] }
      : { testCases: [{ id: "tc_1", name: "Sign in", description: "Open app\nSign in" }] })))
  }
  const flush = async () => { while (pending.length) { pending.shift()!(); await new Promise((r) => setTimeout(r, 0)) } }
  let renders = 0
  const ctx: any = { api, wizRender: () => { renders++ }, wiz: { step: 1, mode: "existing" } }
  const body = [fn("wizStep2Live"), fn("wizLoadProjects"), fn("wizLoadCases")].join("\n")
  const run = new Function("ctx", `with (ctx) { ${body}; return { wizLoadProjects, wizLoadCases } }`)(ctx)

  const p1 = run.wizLoadProjects(), p2 = run.wizLoadProjects()  // open + Next racing: still one request
  expect(p1).toBe(p2)
  await flush()
  expect(calls).toEqual(["/api/autosim-projects", "/api/autosim-projects/asp_a"])
  expect(ctx.wiz.projectId).toBe("proj_1")
  expect(ctx.wiz.cases.list[0].id).toBe("tc_1")
  expect(renders).toBe(0)                                      // nothing re-renders step 1 under the user's typing

  ctx.wiz.srcId = "asp_b"; run.wizLoadCases(); await flush()
  ctx.wiz.srcId = "asp_a"; run.wizLoadCases()                  // back to a seen module: served from cache
  expect(calls.length).toBe(3)
  expect(ctx.wiz.cases.id).toBe("asp_a")
})

test("a response for a wizard that was closed and reopened does not leak into the new one", async () => {
  const pending: Array<() => void> = []
  const api = () => new Promise<any>((res) => pending.push(() => res({ projectId: "p", projects: [{ id: "asp_old", name: "Old" }] })))
  const ctx: any = { api, wizRender: () => { }, wiz: { step: 1, mode: "existing" } }
  const body = [fn("wizStep2Live"), fn("wizLoadProjects"), fn("wizLoadCases")].join("\n")
  const run = new Function("ctx", `with (ctx) { ${body}; return { wizLoadProjects } }`)(ctx)
  run.wizLoadProjects()
  ctx.wiz = { step: 1, mode: "existing" }                      // reopened
  while (pending.length) { pending.shift()!(); await new Promise((r) => setTimeout(r, 0)) }
  expect(ctx.wiz.projects).toBeUndefined()
  expect(ctx.wiz.srcId).toBeUndefined()
})

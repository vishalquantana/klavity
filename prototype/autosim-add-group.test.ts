// KD-3112: every form with a Group dropdown for a test case offers "+ Add group". The New test case popup had it (KD-3212);
// Upload & Extract's "Complete Test Case Details" and Edit test case offered only the existing groups, so a module without any
// showed just "No group".
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const js = readFileSync(join(import.meta.dir, "public/vendor/autosim-projects.js"), "utf8").replace(/\r\n/g, "\n")
function fn(sig: string): string {
  const i = js.indexOf(sig); if (i < 0) throw new Error("not found: " + sig)
  const end = js.indexOf("\n  }\n", i); return js.slice(i, end + 4)
}

test("all three forms offer + Add group", () => {
  expect(fn("function wizGroupOptions(tc)")).toContain("[[WIZ_NEW_GROUP, '+ Add group']]")
  expect(fn("function testCaseForm(tc)")).toContain("{ value: WIZ_NEW_GROUP, label: '+ Add group' }")
  expect(fn("function testCaseForm(tc)")).toContain("showIf: { key: 'group_id', value: WIZ_NEW_GROUP }")
  expect(js).toMatch(/id="uxGroup">.*>\+ Add group<\/option><\/select>/)
  expect(js).toContain('<input id="uxNewGroup" maxlength="80"')
})

function makeGroupIdByName(groups: any[]) {
  const calls: any[] = []
  const api = async (...a: any[]) => { calls.push(a); return { group: { id: "atg_new", name: a[2].name } } }
  const f = new Function("cur", "api", fn("async function groupIdByName(name)") + "; return groupIdByName")({ project: { id: "asp 1" }, groups }, api)
  return { f, calls, groups }
}
test("a new name creates one group, and asking again (a retry) reuses it", async () => {
  const h = makeGroupIdByName([])
  expect(await h.f("Checkout")).toBe("atg_new")
  expect(await h.f("Checkout")).toBe("atg_new")
  expect(h.calls).toEqual([["POST", "/api/autosim-projects/asp%201/groups", { name: "Checkout" }]])
})
test("an existing name in another letter case is reused, not duplicated", async () => {
  const h = makeGroupIdByName([{ id: "atg_1", name: "Checkout" }])
  expect(await h.f("CHECKOUT")).toBe("atg_1")
  expect(h.calls).toEqual([])
})

// uxCreate up to the point where test cases are sent.
function runCreate(shared: any, groupIdByName: (n: string) => Promise<string>) {
  const ux: any = { shared, open: {}, step: "details" }, els: any = { uxNewGroup: { focus() { ux.focused = true } } }, posts: any[] = []
  const f = new Function("ux", "uxReadShared", "uxSel", "uxVal", "uxDraw", "$", "groupIdByName", "WIZ_NEW_GROUP", "api", "cur", "reqBase", "withSetupSteps", "uxIsNetworkFail", "uxIsRetryable", "uxClose", "toast", "plural",
    fn("async function uxCreate()") + "; return uxCreate")(
    ux, () => {}, () => [{ id: "TS-1", dbId: "s1", _docId: "d1" }], (_s: any, k: string) => (k === "url" ? "" : "x"), () => {}, (id: string) => els[id], groupIdByName, "__new_group__",
    async (...a: any[]) => { posts.push(a); return { created: [{ scenarioId: "s1", testCaseId: "t1" }], failed: [] } },
    { project: { setupSteps: "" } }, () => "/b", (_: string, s: string) => s, () => false, () => false, () => {}, () => {}, () => "")
  return { ux, posts, run: f as () => Promise<void> }
}
const SHARED = { url: "https://a.test/", app: "other", exec: "none", status: "active", group: "__new_group__" }

test("Upload & Extract: the group is created first and every test case is sent with its id", async () => {
  const h = runCreate({ ...SHARED, newGroup: "Checkout" }, async (n) => (expect(n).toBe("Checkout"), "atg_new"))
  await h.run()
  expect(h.posts[0][2].group_id).toBe("atg_new")
  expect(h.ux.shared.group).toBe("atg_new")
})
test("Upload & Extract: an empty name is asked for and nothing is sent", async () => {
  const h = runCreate({ ...SHARED, newGroup: "" }, async () => { throw new Error("must not be called") })
  await h.run()
  expect(h.ux.err).toBe("Enter a name for the new group.")
  expect(h.ux.focused).toBe(true)
  expect(h.posts).toEqual([])
})
test("Upload & Extract: if the group cannot be created, the form comes back with the reason and no test case is added", async () => {
  const h = runCreate({ ...SHARED, newGroup: "Checkout" }, async () => { throw new Error("offline") })
  await h.run()
  expect(h.ux.step).toBe("details")
  expect(h.ux.err).toContain("offline")
  expect(h.ux.shared.newGroup).toBe("Checkout")
  expect(h.posts).toEqual([])
})
test("Upload & Extract: Try Again keeps the choices made on the details step, which is no longer on screen", () => {
  const shared = { group: "atg_1", cred: "acc_1", exec: "creds", status: "draft" }, ux: any = { shared }
  new Function("ux", "document", "$", "cur", "PX4_SETUP", fn("function uxReadShared()") + "; uxReadShared()")(ux, { querySelector: () => null }, () => null, { project: {} }, "")
  expect(ux.shared).toBe(shared)
})

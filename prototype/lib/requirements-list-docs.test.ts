// listDocs used to call docDetail() once per document — ~5 round-trips each, nearly all of the work
// discarded to count statuses. With 87 drafts that was ~435 sequential queries and over ten seconds
// against a remote database. These tests pin the two things that matter: the tally is UNCHANGED,
// and the number of queries no longer grows with the number of documents.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

const file = join(tmpdir(), `klav-reqlist-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN
process.env.KLAV_SECRET = Buffer.alloc(32, 7).toString("base64")

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
let db: any
beforeAll(async () => { db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })

const store = await import("./requirements-store")
const P = "proj_reqlist", AP = "asp_reqlist"
const x = (sql: string, args: any[]) => db.execute({ sql, args })

/** The tally the OLD code produced: docDetail per document, counting its requirement statuses. */
async function tallyTheOldWay(docId: string) {
  const detail = await store.docDetail(P, AP, docId)
  const t: Record<string, number> = {}
  for (const q of detail?.requirements ?? []) t[q.status] = (t[q.status] || 0) + 1
  return t
}

beforeAll(async () => {
  await x(`INSERT INTO autosim_projects (id,project_id,name,description,created_by,created_at,updated_at) VALUES (?,?,?,'',NULL,?,?)`, [AP, P, "M", 1, 1])
  // Four documents covering every rollup branch: no tests, not run, passed, failed, partial.
  const docs = ["d_none", "d_notrun", "d_passed", "d_failed", "d_partial"]
  for (const [i, d] of docs.entries()) {
    await x(`INSERT INTO autosim_requirement_docs (id,project_id,autosim_project_id,filename,size_bytes,title,created_at) VALUES (?,?,?,?,0,?,?)`, [d, P, AP, d + ".pdf", d, i])
  }
  let n = 0
  const req = async (doc: string, id: string) => {
    await x(`INSERT INTO autosim_requirements (id,project_id,autosim_project_id,doc_id,ref,position,title,created_at) VALUES (?,?,?,?,?,?,?,?)`, [id, P, AP, doc, "R" + (++n), n, "req " + n, n])
  }
  const tcFor = async (id: string, reqId: string | null) => {
    await x(`INSERT INTO autosim_test_cases (id,project_id,autosim_project_id,name,description,status,requirement_id,created_at,updated_at) VALUES (?,?,?,?,'','active',?,?,?)`, [id, P, AP, id, reqId, 1, 1])
  }
  const runItem = async (tcId: string, status: string, at: number) => {
    await x(`INSERT INTO autosim_requirement_run_items (id,run_id,project_id,position,test_case_id,status,finished_at) VALUES (?,?,?,0,?,?,?)`, ["ri_" + tcId + "_" + at, "run1", P, tcId, status, at])
  }
  await req("d_none", "q_none")                                   // a requirement with no test case
  await req("d_notrun", "q_notrun"); await tcFor("tc_notrun", "q_notrun")   // linked, never validated
  await req("d_passed", "q_passed"); await tcFor("tc_passed", "q_passed"); await runItem("tc_passed", "passed", 10)
  await req("d_failed", "q_failed"); await tcFor("tc_failed", "q_failed"); await runItem("tc_failed", "failed", 10)
  // partial: two test cases on one requirement, one passed, one never run
  await req("d_partial", "q_partial")
  await tcFor("tc_p1", "q_partial"); await runItem("tc_p1", "passed", 10)
  await tcFor("tc_p2", "q_partial")
  // and a scenario-linked test case, the other way a test case reaches a requirement
  await x(`INSERT INTO autosim_req_scenarios (id,project_id,doc_id,ref,position,title,requirement_ids_json,test_case_id,created_at) VALUES (?,?,?,?,1,?,?,?,?)`,
    ["sc1", P, "d_partial", "S1", "sc", JSON.stringify(["q_partial"]), "tc_sc", 1])
  await tcFor("tc_sc", null); await runItem("tc_sc", "failed", 20)
})

test("the batched tally matches what docDetail produced, document by document", async () => {
  const docs = await store.listDocs(P, AP)
  expect(docs.length).toBe(5)
  for (const d of docs) {
    expect({ doc: d.id, tally: d.statusCounts }).toEqual({ doc: d.id, tally: await tallyTheOldWay(d.id) })
  }
})

test("every rollup branch is actually exercised, so the match above means something", async () => {
  const byId = Object.fromEntries((await store.listDocs(P, AP)).map((d: any) => [d.id, d.statusCounts]))
  expect(byId["d_none"]).toEqual({ no_tests: 1 })
  expect(byId["d_notrun"]).toEqual({ not_run: 1 })
  expect(byId["d_passed"]).toEqual({ passed: 1 })
  expect(byId["d_failed"]).toEqual({ failed: 1 })
  // tc_sc reaches q_partial through its scenario and failed, so the requirement is failed
  expect(byId["d_partial"]).toEqual({ failed: 1 })
})

test("a scenario-linked test case still counts toward its requirement", async () => {
  // Drop the direct requirement_id links and leave only the scenario link.
  await x(`UPDATE autosim_test_cases SET requirement_id=NULL WHERE id IN ('tc_p1','tc_p2')`, [])
  const byId = Object.fromEntries((await store.listDocs(P, AP)).map((d: any) => [d.id, d.statusCounts]))
  expect(byId["d_partial"]).toEqual(await tallyTheOldWay("d_partial"))
  expect(byId["d_partial"]).toEqual({ failed: 1 })   // only tc_sc remains, and it failed
})

test("the query count no longer grows with the number of documents", async () => {
  const count = async () => {
    let n = 0
    const realExec = db.execute.bind(db), realBatch = db.batch.bind(db)
    db.execute = (...a: any[]) => { n++; return realExec(...a) }
    db.batch = (...a: any[]) => { n++; return realBatch(...a) }
    try { await store.listDocs(P, AP) } finally { db.execute = realExec; db.batch = realBatch }
    return n
  }
  const five = await count()
  // add fifteen more documents, each with a requirement
  for (let i = 0; i < 15; i++) {
    await x(`INSERT INTO autosim_requirement_docs (id,project_id,autosim_project_id,filename,size_bytes,title,created_at) VALUES (?,?,?,?,0,?,?)`, ["bulk" + i, P, AP, "b.pdf", "b", 100 + i])
    await x(`INSERT INTO autosim_requirements (id,project_id,autosim_project_id,doc_id,ref,position,title,created_at) VALUES (?,?,?,?,?,?,?,?)`, ["bq" + i, P, AP, "bulk" + i, "B" + i, i, "r", i])
  }
  const twenty = await count()
  expect((await store.listDocs(P, AP)).length).toBe(20)
  expect(twenty).toBe(five)            // flat, not 4x
  expect(twenty).toBeLessThanOrEqual(6)
})

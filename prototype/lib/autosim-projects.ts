// KD-2255: AutoSim Projects — an organisational hierarchy INSIDE a Klavity project:
//   autosim_project → test_case_group (optional) → test_case → trails (each Trail = one AutoSim).
// Every function takes the Klavity projectId first and scopes every statement by it, so a caller
// that passed resolveProject() can never touch another tenant's rows.
// Deletion rules (no SQL FKs — libsql runs with foreign_keys off):
//   delete group        → its test cases become ungrouped
//   delete test case    → its Trails are unlinked (kept in the AutoSim project, no test case)
//   delete project      → its groups + test cases are deleted; Trails and Test Accounts are UNLINKED
// Nothing here ever deletes a Trail, a walk, or a credential.
import { db } from "./db"
import { stepFailureMessage } from "./step-failure-message"
import { RECORDING_PENDING_TTL_MS } from "./trails-recording"
import { groupByUserStep, overallFromGroups, parseUserSteps, type UserStepResult } from "./user-step-groups"
import { paramsFromJson, runSwapFromJson, swapValues, type TestParam } from "./test-params"

export type TestCaseStatus = "active" | "draft" | "archived"
export const TEST_CASE_STATUSES: TestCaseStatus[] = ["active", "draft", "archived"]

// Categorization labels (distinct from TestCaseGroup, which is a user-named folder): a fixed QA taxonomy
// so every test case is organized the same way across modules, with no setup required.
export type TestCaseCategory = "functional" | "smoke" | "regression" | "api"
export const TEST_CASE_CATEGORIES: TestCaseCategory[] = ["functional", "smoke", "regression", "api"]
export const TEST_CASE_CATEGORY_LABELS: Record<TestCaseCategory, string> = {
  functional: "Functional", smoke: "Smoke", regression: "Regression", api: "API Testing",
}

/** Best-guess category for a test case from its own text — no extra AI call. Checked most-specific
 *  signal (api) down to the catch-all default (functional), so a test case always lands somewhere useful. */
export function inferTestCaseCategory(name: string, steps: string, preconditions = "", expectedResult = ""): TestCaseCategory {
  const t = `${name} ${steps} ${preconditions} ${expectedResult}`.toLowerCase()
  if (/\bapi\b|\bendpoints?\b|\brest(ful)?\b|\bgraphql\b|\bcurl\b|\brequest body\b|\bresponse body\b|\bstatus code\b/.test(t)) return "api"
  if (/\bsmoke\b|\bsanity check\b/.test(t)) return "smoke"
  if (/\bregression\b/.test(t)) return "regression"
  return "functional"
}

export interface AutosimProject {
  id: string; name: string; description: string
  createdBy: string | null; createdAt: number; updatedAt: number
  groupCount: number; testCaseCount: number; trailCount: number
  /** F-01: steps every test case in this project starts with (e.g. log in, security code, choose company). "" = none. */
  setupSteps: string
  /** Per-workspace module number in creation order, shown as MOD-001. Never reused: deleting a
   *  module leaves every other number unchanged. 0 only if the seq migration has not run yet. */
  seq: number
  /** Modules board: Test Accounts (credentials) this module's AutoSims log in with. */
  credentialCount: number
  /** Finished Walks (green/amber/red) of this module's AutoSims, and how many of those were green. */
  runsFinished: number; runsPassed: number
  /** Walks in flight right now: queued, running, paused or resuming. */
  runsActive: number
  /** Walks started in the last 24 hours (finished or not). */
  runsToday: number
  /** Test cases bucketed by the verdict of their most recent FINISHED Walk. A test case that has
   *  never finished a Walk is in none of these three, so they need not add up to testCaseCount. */
  testCasesPassing: number; testCasesFailing: number; testCasesFlaky: number
  /** Distinct hosts this module's test cases start on, for the Env filter. Only
   *  {@link listAutosimProjects} fills this; every other reader gets []. */
  envs: string[]
}
export interface TestCaseGroup { id: string; autosimProjectId: string; name: string; description: string; createdAt: number; updatedAt: number }
export interface TestCase {
  id: string; autosimProjectId: string; groupId: string | null; name: string; description: string
  status: TestCaseStatus; createdBy: string | null; createdAt: number; updatedAt: number; trailCount: number
  /** null = execute without credentials; else the Test Account (by id) its AutoSims log in with. */
  testAccountId: string | null
  /** Where this test case's AutoSims start (http/https). Description holds the execution steps. */
  startUrl: string | null
  /** F-01: state that must hold before the steps run ("" = none). */
  preconditions: string
  /** F-01: the observable outcome that makes this test case PASS ("" = not specified). */
  expectedResult: string
  /** F-01: requirement (autosim_requirements.id) this test case verifies, if it came from a requirements document. */
  requirementId: string | null
  category: TestCaseCategory
  /** Named values the steps use as {{name}} (constant, or generated per run). */
  params: TestParam[]
  /** Stable per-module number behind the "#TC-001" the list shows. 0 = not numbered yet.
   *  Assigned on insert as MAX+1: an existing test case's number never changes, and a deleted
   *  number stays retired while a higher one exists. Deleting the NEWEST frees its number for
   *  the next create — the one case where a number can be seen twice over time. */
  seq: number
  /** Finished AutoSim runs of this test case (green/amber/red), and how many of those passed.
   *  Together they are the list's pass rate; finished = 0 means "never run", not "0% pass". */
  runsFinished: number
  runsPassed: number
  /** When this test case last started a run, for the list's "16m ago". null = never run. */
  lastRunAt: number | null
}
export interface LinkedTrail { id: string; name: string; status: string; baseUrl: string; testCaseId: string | null; updatedAt: number }

const s = (v: any) => (v == null ? "" : String(v))
const now = () => Date.now()

// Walks of every AutoSim in the module, filtered by `cond`. 'green' | 'amber' | 'red' are the
// finished verdicts; 'queued' | 'running' | 'paused' | 'resuming' are still in flight.
const RUNS_WHERE = (cond: string) => `(SELECT COUNT(*) FROM trail_runs tr
    JOIN trails r ON r.id=tr.trail_id AND r.project_id=tr.project_id
    WHERE tr.project_id=p.project_id AND r.autosim_project_id=p.id AND ${cond})`
// Test cases whose MOST RECENT finished Walk ended on `verdict`. A test case that has never finished
// one matches no verdict, so these three counts can total less than the module's test case count.
const TC_VERDICT = (verdict: string) => `(SELECT COUNT(*) FROM autosim_test_cases t
    WHERE t.project_id=p.project_id AND t.autosim_project_id=p.id
      AND (SELECT tr.status FROM trail_runs tr
             JOIN trails r ON r.id=tr.trail_id AND r.project_id=tr.project_id
             WHERE tr.project_id=t.project_id AND r.test_case_id=t.id AND tr.status IN ('green','amber','red')
             ORDER BY tr.started_at DESC LIMIT 1)='${verdict}')`

const PROJECT_SELECT = `SELECT p.*,
  (SELECT COUNT(*) FROM autosim_test_case_groups g WHERE g.project_id=p.project_id AND g.autosim_project_id=p.id) AS group_count,
  (SELECT COUNT(*) FROM autosim_test_cases t WHERE t.project_id=p.project_id AND t.autosim_project_id=p.id) AS tc_count,
  (SELECT COUNT(*) FROM trails r WHERE r.project_id=p.project_id AND r.autosim_project_id=p.id AND r.status!='archived') AS trail_count,
  (SELECT COUNT(*) FROM test_accounts a WHERE a.project_id=p.project_id AND a.autosim_project_id=p.id) AS cred_count,
  ${RUNS_WHERE("tr.status IN ('green','amber','red')")} AS runs_finished,
  ${RUNS_WHERE("tr.status='green'")} AS runs_passed,
  ${RUNS_WHERE("tr.status IN ('queued','running','paused','resuming')")} AS runs_active,
  ${RUNS_WHERE("tr.started_at > (CAST(strftime('%s','now') AS INTEGER)*1000 - 86400000)")} AS runs_today,
  ${TC_VERDICT("green")} AS tc_passing,
  ${TC_VERDICT("red")} AS tc_failing,
  ${TC_VERDICT("amber")} AS tc_flaky
  FROM autosim_projects p`

const rowToProject = (r: any): AutosimProject => ({
  id: s(r.id), name: s(r.name), description: s(r.description),
  createdBy: r.created_by ? s(r.created_by) : null, createdAt: Number(r.created_at), updatedAt: Number(r.updated_at),
  groupCount: Number(r.group_count || 0), testCaseCount: Number(r.tc_count || 0), trailCount: Number(r.trail_count || 0),
  setupSteps: s(r.setup_steps), seq: Number(r.seq || 0),
  credentialCount: Number(r.cred_count || 0),
  runsFinished: Number(r.runs_finished || 0), runsPassed: Number(r.runs_passed || 0),
  runsActive: Number(r.runs_active || 0), runsToday: Number(r.runs_today || 0),
  testCasesPassing: Number(r.tc_passing || 0), testCasesFailing: Number(r.tc_failing || 0), testCasesFlaky: Number(r.tc_flaky || 0),
  envs: [],
})
const rowToGroup = (r: any): TestCaseGroup => ({
  id: s(r.id), autosimProjectId: s(r.autosim_project_id), name: s(r.name), description: s(r.description),
  createdAt: Number(r.created_at), updatedAt: Number(r.updated_at),
})
const rowToTestCase = (r: any): TestCase => ({
  id: s(r.id), autosimProjectId: s(r.autosim_project_id), groupId: r.group_id ? s(r.group_id) : null,
  name: s(r.name), description: s(r.description), status: (TEST_CASE_STATUSES.includes(r.status) ? r.status : "active") as TestCaseStatus,
  createdBy: r.created_by ? s(r.created_by) : null, createdAt: Number(r.created_at), updatedAt: Number(r.updated_at),
  trailCount: Number(r.trail_count || 0),
  testAccountId: r.test_account_id ? s(r.test_account_id) : null,
  startUrl: r.start_url ? s(r.start_url) : null,
  preconditions: s(r.preconditions), expectedResult: s(r.expected_result),
  requirementId: r.requirement_id ? s(r.requirement_id) : null,
  category: (TEST_CASE_CATEGORIES.includes(r.category) ? r.category : "functional") as TestCaseCategory,
  params: paramsFromJson(r.params_json),
  seq: Number(r.seq || 0),
  runsFinished: Number(r.runs_finished || 0), runsPassed: Number(r.runs_passed || 0),
  lastRunAt: r.last_run_at == null ? null : Number(r.last_run_at),
})
const rowToTrail = (r: any): LinkedTrail => ({
  id: s(r.id), name: s(r.name), status: s(r.status), baseUrl: s(r.base_url),
  testCaseId: r.test_case_id ? s(r.test_case_id) : null, updatedAt: Number(r.updated_at),
})

// ── Projects ────────────────────────────────────────────────────────────────────────────────────

// ponytail: returns all rows; the UI searches/paginates client-side. Add LIMIT/OFFSET + q here if a
// single Klavity project ever holds thousands of AutoSim projects.
/** Host of a test case's start URL, for the Modules board's Env filter. "" when there is no usable
 *  host — a blank, a relative path, or anything URL() will not parse. Never throws. */
export function startUrlHost(url: string | null | undefined): string {
  const raw = String(url ?? "").trim()
  if (!raw) return ""
  try { return new URL(raw).hostname.toLowerCase() } catch { return "" }
}

export async function listAutosimProjects(projectId: string): Promise<AutosimProject[]> {
  const [r, u] = await db!.batch([
    { sql: `${PROJECT_SELECT} WHERE p.project_id=? ORDER BY p.updated_at DESC`, args: [projectId] },
    // One pass over the project's test cases, so the Env filter costs a single extra read rather than
    // a correlated subquery per module. Hosts are grouped in TS: SQLite has no URL parser.
    { sql: `SELECT autosim_project_id, start_url FROM autosim_test_cases WHERE project_id=? AND start_url IS NOT NULL AND start_url<>''`, args: [projectId] },
  ], "read")
  const byProject = new Map<string, Set<string>>()
  for (const row of u.rows as any[]) {
    const host = startUrlHost(row.start_url)
    if (!host) continue
    const key = s(row.autosim_project_id)
    if (!byProject.has(key)) byProject.set(key, new Set())
    byProject.get(key)!.add(host)
  }
  return r.rows.map((row) => {
    const p = rowToProject(row)
    p.envs = [...(byProject.get(p.id) ?? [])].sort()
    return p
  })
}

export async function getAutosimProject(projectId: string, id: string): Promise<AutosimProject | null> {
  const r = await db!.execute({ sql: `${PROJECT_SELECT} WHERE p.project_id=? AND p.id=?`, args: [projectId, id] })
  return r.rows.length ? rowToProject(r.rows[0]) : null
}

export async function createAutosimProject(projectId: string, input: { name: string; description?: string; createdBy?: string }): Promise<string> {
  const id = "asp_" + crypto.randomUUID(); const t = now()
  await db!.execute({
    sql: `INSERT INTO autosim_projects (id,project_id,name,description,created_by,created_at,updated_at,seq)
          VALUES (?,?,?,?,?,?,?,(SELECT COALESCE(MAX(seq),0)+1 FROM autosim_projects WHERE project_id=?))`,
    args: [id, projectId, input.name, input.description ?? "", input.createdBy ?? null, t, t, projectId],
  })
  return id
}

export async function updateAutosimProject(projectId: string, id: string, patch: { name?: string; description?: string; setupSteps?: string }): Promise<boolean> {
  const sets = ["updated_at=?"]; const args: any[] = [now()]
  if (patch.name !== undefined) { sets.push("name=?"); args.push(patch.name) }
  if (patch.description !== undefined) { sets.push("description=?"); args.push(patch.description) }
  if (patch.setupSteps !== undefined) { sets.push("setup_steps=?"); args.push(patch.setupSteps) }
  const r = await db!.execute({ sql: `UPDATE autosim_projects SET ${sets.join(",")} WHERE project_id=? AND id=?`, args: [...args, projectId, id] })
  return r.rowsAffected > 0
}

export async function deleteAutosimProject(projectId: string, id: string): Promise<boolean> {
  const a = [projectId, id]
  const rs = await db!.batch([
    { sql: `UPDATE trails SET autosim_project_id=NULL, test_case_id=NULL WHERE project_id=? AND autosim_project_id=?`, args: a },
    { sql: `UPDATE test_accounts SET autosim_project_id=NULL WHERE project_id=? AND autosim_project_id=?`, args: a },
    { sql: `DELETE FROM autosim_test_cases WHERE project_id=? AND autosim_project_id=?`, args: a },
    { sql: `DELETE FROM autosim_test_case_groups WHERE project_id=? AND autosim_project_id=?`, args: a },
    // F-01: requirements documents and their requirements / scenarios / runs go with the project.
    { sql: `DELETE FROM autosim_requirement_run_items WHERE project_id=? AND run_id IN (SELECT id FROM autosim_requirement_runs WHERE project_id=? AND autosim_project_id=?)`, args: [projectId, projectId, id] },
    { sql: `DELETE FROM autosim_requirement_runs WHERE project_id=? AND autosim_project_id=?`, args: a },
    { sql: `DELETE FROM autosim_req_scenarios WHERE project_id=? AND doc_id IN (SELECT id FROM autosim_requirement_docs WHERE project_id=? AND autosim_project_id=?)`, args: [projectId, projectId, id] },
    { sql: `DELETE FROM autosim_requirements WHERE project_id=? AND autosim_project_id=?`, args: a },
    { sql: `DELETE FROM autosim_requirement_docs WHERE project_id=? AND autosim_project_id=?`, args: a },
    { sql: `DELETE FROM autosim_projects WHERE project_id=? AND id=?`, args: a },
  ], "write")
  return rs[rs.length - 1].rowsAffected > 0
}

const touchProject = (projectId: string, id: string) =>
  db!.execute({ sql: `UPDATE autosim_projects SET updated_at=? WHERE project_id=? AND id=?`, args: [now(), projectId, id] })

// ── Groups ──────────────────────────────────────────────────────────────────────────────────────

export async function getGroup(projectId: string, apId: string, id: string): Promise<TestCaseGroup | null> {
  const r = await db!.execute({ sql: `SELECT * FROM autosim_test_case_groups WHERE project_id=? AND autosim_project_id=? AND id=?`, args: [projectId, apId, id] })
  return r.rows.length ? rowToGroup(r.rows[0]) : null
}

export async function createGroup(projectId: string, apId: string, input: { name: string; description?: string }): Promise<string> {
  const id = "atg_" + crypto.randomUUID(); const t = now()
  await db!.execute({
    sql: `INSERT INTO autosim_test_case_groups (id,project_id,autosim_project_id,name,description,created_at,updated_at) VALUES (?,?,?,?,?,?,?)`,
    args: [id, projectId, apId, input.name, input.description ?? "", t, t],
  })
  await touchProject(projectId, apId)
  return id
}

export async function updateGroup(projectId: string, apId: string, id: string, patch: { name?: string; description?: string }): Promise<boolean> {
  const sets = ["updated_at=?"]; const args: any[] = [now()]
  if (patch.name !== undefined) { sets.push("name=?"); args.push(patch.name) }
  if (patch.description !== undefined) { sets.push("description=?"); args.push(patch.description) }
  const r = await db!.execute({ sql: `UPDATE autosim_test_case_groups SET ${sets.join(",")} WHERE project_id=? AND autosim_project_id=? AND id=?`, args: [...args, projectId, apId, id] })
  if (r.rowsAffected) await touchProject(projectId, apId)
  return r.rowsAffected > 0
}

/** Deleting a group never deletes its test cases — they become ungrouped. */
export async function deleteGroup(projectId: string, apId: string, id: string): Promise<boolean> {
  const rs = await db!.batch([
    { sql: `UPDATE autosim_test_cases SET group_id=NULL, updated_at=? WHERE project_id=? AND autosim_project_id=? AND group_id=?`, args: [now(), projectId, apId, id] },
    { sql: `DELETE FROM autosim_test_case_groups WHERE project_id=? AND autosim_project_id=? AND id=?`, args: [projectId, apId, id] },
  ], "write")
  if (rs[1].rowsAffected) await touchProject(projectId, apId)
  return rs[1].rowsAffected > 0
}

// ── Test cases ──────────────────────────────────────────────────────────────────────────────────

/** The runs of one test case, as a correlated subquery over `t`. Verdicts live on trail_runs;
 *  the trail is only the join back to the test case. */
const TC_RUNS = (cols: string, cond: string) => `(SELECT ${cols} FROM trail_runs tr
    JOIN trails r2 ON r2.id=tr.trail_id AND r2.project_id=tr.project_id
    WHERE tr.project_id=t.project_id AND r2.test_case_id=t.id${cond ? ` AND ${cond}` : ""})`

const TC_SELECT = `SELECT t.*,
  (SELECT COUNT(*) FROM trails r WHERE r.project_id=t.project_id AND r.test_case_id=t.id AND r.status!='archived') AS trail_count,
  ${TC_RUNS("COUNT(*)", "tr.status IN ('green','amber','red')")} AS runs_finished,
  ${TC_RUNS("COUNT(*)", "tr.status='green'")} AS runs_passed,
  ${TC_RUNS("MAX(tr.started_at)", "")} AS last_run_at
  FROM autosim_test_cases t`

export async function getTestCase(projectId: string, id: string): Promise<TestCase | null> {
  const r = await db!.execute({ sql: `${TC_SELECT} WHERE t.project_id=? AND t.id=?`, args: [projectId, id] })
  return r.rows.length ? rowToTestCase(r.rows[0]) : null
}

export async function createTestCase(projectId: string, apId: string, input: { name: string; description?: string; groupId?: string | null; status?: TestCaseStatus; testAccountId?: string | null; startUrl?: string | null; preconditions?: string; expectedResult?: string; requirementId?: string | null; category?: TestCaseCategory; params?: TestParam[]; createdBy?: string }): Promise<string> {
  const id = "atc_" + crypto.randomUUID(); const t = now()
  await db!.execute({
    // seq is MAX+1 inside the INSERT, so two concurrent creates cannot be handed the same number.
    sql: `INSERT INTO autosim_test_cases (id,project_id,autosim_project_id,group_id,name,description,status,test_account_id,start_url,preconditions,expected_result,requirement_id,category,params_json,created_by,created_at,updated_at,seq)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,(SELECT COALESCE(MAX(seq),0)+1 FROM autosim_test_cases WHERE project_id=? AND autosim_project_id=?))`,
    args: [id, projectId, apId, input.groupId ?? null, input.name, input.description ?? "", input.status ?? "active", input.testAccountId ?? null, input.startUrl ?? null, input.preconditions ?? "", input.expectedResult ?? "", input.requirementId ?? null, input.category ?? "functional", input.params?.length ? JSON.stringify(input.params) : null, input.createdBy ?? null, t, t, projectId, apId],
  })
  await touchProject(projectId, apId)
  return id
}

/** groupId: undefined = leave as-is, null = ungroup. Moving groups never touches linked Trails. */
export async function updateTestCase(projectId: string, apId: string, id: string, patch: { name?: string; description?: string; status?: TestCaseStatus; groupId?: string | null; testAccountId?: string | null; startUrl?: string | null; preconditions?: string; expectedResult?: string; category?: TestCaseCategory; params?: TestParam[] }): Promise<boolean> {
  const sets = ["updated_at=?"]; const args: any[] = [now()]
  if (patch.name !== undefined) { sets.push("name=?"); args.push(patch.name) }
  if (patch.description !== undefined) { sets.push("description=?"); args.push(patch.description) }
  if (patch.status !== undefined) { sets.push("status=?"); args.push(patch.status) }
  if (patch.category !== undefined) { sets.push("category=?"); args.push(patch.category) }
  if (patch.groupId !== undefined) { sets.push("group_id=?"); args.push(patch.groupId) }
  if (patch.testAccountId !== undefined) { sets.push("test_account_id=?"); args.push(patch.testAccountId) }
  if (patch.startUrl !== undefined) { sets.push("start_url=?"); args.push(patch.startUrl) }
  if (patch.preconditions !== undefined) { sets.push("preconditions=?"); args.push(patch.preconditions) }
  if (patch.expectedResult !== undefined) { sets.push("expected_result=?"); args.push(patch.expectedResult) }
  if (patch.params !== undefined) { sets.push("params_json=?"); args.push(patch.params.length ? JSON.stringify(patch.params) : null) }
  const r = await db!.execute({ sql: `UPDATE autosim_test_cases SET ${sets.join(",")} WHERE project_id=? AND autosim_project_id=? AND id=?`, args: [...args, projectId, apId, id] })
  if (r.rowsAffected) await touchProject(projectId, apId)
  return r.rowsAffected > 0
}

/** Deleting a test case unlinks its Trails (they stay in the AutoSim project, without a test case). */
export async function deleteTestCase(projectId: string, apId: string, id: string): Promise<boolean> {
  const rs = await db!.batch([
    { sql: `UPDATE trails SET test_case_id=NULL WHERE project_id=? AND test_case_id=?`, args: [projectId, id] },
    // F-01: the scenario it was generated from becomes "not created" again (its validation history stays).
    { sql: `UPDATE autosim_req_scenarios SET test_case_id=NULL WHERE project_id=? AND test_case_id=?`, args: [projectId, id] },
    { sql: `DELETE FROM autosim_test_cases WHERE project_id=? AND autosim_project_id=? AND id=?`, args: [projectId, apId, id] },
  ], "write")
  const del = rs[rs.length - 1].rowsAffected
  if (del) await touchProject(projectId, apId)
  return del > 0
}

// ── Detail + Trail links ────────────────────────────────────────────────────────────────────────

export async function autosimProjectDetail(projectId: string, apId: string) {
  const project = await getAutosimProject(projectId, apId)
  if (!project) return null
  const [g, t, tr, un] = await db!.batch([
    { sql: `SELECT * FROM autosim_test_case_groups WHERE project_id=? AND autosim_project_id=? ORDER BY name`, args: [projectId, apId] },
    { sql: `${TC_SELECT} WHERE t.project_id=? AND t.autosim_project_id=? ORDER BY t.updated_at DESC`, args: [projectId, apId] },
    { sql: `SELECT id,name,status,base_url,test_case_id,updated_at FROM trails WHERE project_id=? AND autosim_project_id=? AND status!='archived' ORDER BY updated_at DESC`, args: [projectId, apId] },
    // Pre-existing / unassigned AutoSims in this Klavity project — offered in the "add existing" picker.
    { sql: `SELECT id,name,status,base_url,test_case_id,updated_at FROM trails WHERE project_id=? AND autosim_project_id IS NULL AND status!='archived' ORDER BY updated_at DESC LIMIT 200`, args: [projectId] },
  ], "read")
  return {
    project,
    groups: g.rows.map(rowToGroup),
    testCases: t.rows.map(rowToTestCase),
    trails: tr.rows.map(rowToTrail),
    unassignedTrails: un.rows.map(rowToTrail),
  }
}

/** Link (testCase given) or unlink (null) a Trail. The AutoSim project is DERIVED from the test case,
 *  so a Trail can never point at a test case belonging to another AutoSim project. */
export async function setTrailTestCase(projectId: string, trailId: string, tc: TestCase | null): Promise<boolean> {
  const r = await db!.execute({
    sql: `UPDATE trails SET test_case_id=?, autosim_project_id=COALESCE(?, autosim_project_id) WHERE project_id=? AND id=?`,
    args: [tc?.id ?? null, tc?.autosimProjectId ?? null, projectId, trailId],
  })
  return r.rowsAffected > 0
}

/** Unlink a Trail from a specific test case (no-op → false if it isn't linked to that test case). */
export async function unlinkTrail(projectId: string, trailId: string, testCaseId: string): Promise<boolean> {
  const r = await db!.execute({ sql: `UPDATE trails SET test_case_id=NULL WHERE project_id=? AND id=? AND test_case_id=?`, args: [projectId, trailId, testCaseId] })
  return r.rowsAffected > 0
}

/** Called once an author session SUCCESSFULLY crystallizes its Trail: stamp the session's test case
 *  (if any) onto it. A test case holds ONE AutoSim, so a re-recording archives the previous one —
 *  only now, after the new script exists (a failed re-record leaves the old AutoSim untouched).
 *  Archived Trails keep test_case_id, so the test case's execution history spans re-recordings. */
export async function stampTrailFromAuthorSession(projectId: string, sessionId: string, trailId: string, replaced: "archived" | "draft" = "archived"): Promise<void> {
  const r = await db!.execute({
    sql: `SELECT t.id, t.autosim_project_id FROM author_sessions a JOIN autosim_test_cases t ON t.id=a.test_case_id AND t.project_id=a.project_id WHERE a.project_id=? AND a.id=?`,
    args: [projectId, sessionId],
  })
  if (!r.rows.length) return
  await fileTrailUnderTestCase(projectId, s(r.rows[0].id), s(r.rows[0].autosim_project_id), trailId, replaced)
  // The parameter values the recording typed: replays swap them for fresh ones (trails-runner walkTrail).
  await db!.execute({
    sql: `UPDATE trails SET param_values_json=(SELECT param_values_json FROM author_sessions WHERE project_id=? AND id=?) WHERE project_id=? AND id=?`,
    args: [projectId, sessionId, projectId, trailId],
  })
}

/** KD-3222: a stalled recording leaves a PARTIAL DRAFT trail that is deliberately not filed under the test case (KD-2255: a failed
 *  re-record must not replace the working AutoSim). When the user explicitly activates that draft ("Review partial draft" -> Activate)
 *  it must become the test case's AutoSim (the AutoSim it replaces becomes a DRAFT, not archived), otherwise the trail goes active but the test case still shows no AutoSim. Called by the
 *  approve route. No-op (false) for a trail with no author session / no test case, one already linked, or another project's session. */
export async function stampPartialDraftOnApprove(projectId: string, trailId: string): Promise<boolean> {
  const t = await db!.execute({ sql: `SELECT test_case_id FROM trails WHERE project_id=? AND id=?`, args: [projectId, trailId] })
  if (!t.rows.length || t.rows[0].test_case_id) return false
  const r = await db!.execute({
    sql: `SELECT a.id FROM author_sessions a JOIN autosim_test_cases c ON c.id=a.test_case_id AND c.project_id=a.project_id
          WHERE a.project_id=? AND a.trail_id=? AND a.test_case_id IS NOT NULL ORDER BY a.created_at DESC LIMIT 1`,
    args: [projectId, trailId],
  })
  if (!r.rows.length) return false
  await stampTrailFromAuthorSession(projectId, s(r.rows[0].id), trailId, "draft")
  // KD-3222: the security code written in the test case's steps becomes the account's saved code, so the activated script's
  // {{cred:<account>:otp}} step replays with the code the user wrote (never logged; skipped in production, for non-password accounts and
  // when the steps carry no labelled code - see adoptObjectiveOtpCode).
  try {
    const sess = await db!.execute({ sql: `SELECT objective, test_account FROM author_sessions WHERE project_id=? AND id=?`, args: [projectId, s(r.rows[0].id)] })
    const acct = s(sess.rows[0]?.test_account), objective = s(sess.rows[0]?.objective)
    if (acct && objective) await (await import("./trails-creds")).adoptObjectiveOtpCode(projectId, acct, objective, { overwrite: true })
  } catch (e) { console.warn("[approve] security-code update skipped:", String((e as any)?.message ?? e)) }
  return true
}

/** Make `trailId` the test case's one AutoSim, archiving the previous one (history is kept). */
async function fileTrailUnderTestCase(projectId: string, tcId: string, apId: string, trailId: string, replaced: "archived" | "draft" = "archived"): Promise<void> {
  // KD-3222: activating a partial draft demotes the AutoSim it replaces to DRAFT (still reviewable / re-activatable) instead of archiving it.
  const retire = replaced === "draft"
    ? { sql: `UPDATE trails SET status='draft', updated_at=? WHERE project_id=? AND test_case_id=? AND id!=? AND status='active'`, args: [now(), projectId, tcId, trailId] }
    : { sql: `UPDATE trails SET status='archived', updated_at=? WHERE project_id=? AND test_case_id=? AND id!=? AND status!='archived'`, args: [now(), projectId, tcId, trailId] }
  await db!.batch([
    retire,
    { sql: `UPDATE trails SET test_case_id=?, autosim_project_id=? WHERE project_id=? AND id=?`, args: [tcId, apId, projectId, trailId] },
  ], "write")
}

/** The test case's current (non-archived) AutoSim, if any. */
export async function currentTrailId(projectId: string, testCaseId: string): Promise<string | null> {
  const r = await db!.execute({
    sql: `SELECT id FROM trails WHERE project_id=? AND test_case_id=? AND status!='archived' ORDER BY CASE WHEN status='active' THEN 0 ELSE 1 END, updated_at DESC LIMIT 1`,
    args: [projectId, testCaseId],
  })
  return r.rows.length ? s(r.rows[0].id) : null
}

export interface TestCaseRun {
  runId: string; trailId: string; trailName: string; current: boolean
  trigger: string; status: string; startedAt: number; durationMs: number | null
  /** 0 = pure deterministic replay of the recorded script; >0 = AI self-heal/vision was needed. */
  aiCalls: number
  /** steps = total steps in the AutoSim (denominator); executed = steps that ran (numerator) =
   *  passed + healed ("fixed") + review + failed. notRun = steps - executed (skipped or not reached). */
  steps: number; executed: number; passed: number; failed: number; healed: number; review: number
  skipped: number; notRun: number; findings: number
  /** A session replay (rrweb) was saved for this run. */
  hasReplay: boolean
  /** A run recording (video) was saved for this run. */
  hasRecording: boolean
  /** ready = video saved | processing = still being encoded/uploaded (run already finished) | failed = could not be saved | none = nothing was recorded. */
  recordingStatus: "ready" | "processing" | "failed" | "none"
  /** Why the run failed (first summary reason, e.g. the browser never connected), or null. */
  reason: string | null
}

/** Execution history of a test case — every Walk of every AutoSim it has had (re-recordings included). */
export async function testCaseRuns(projectId: string, testCaseId: string, limit = 50): Promise<TestCaseRun[]> {
  const r = await db!.execute({
    sql: `SELECT tr.id, tr.trail_id, t.name AS trail_name, t.status AS trail_status, tr.trigger, tr.status, tr.llm_calls,
                 tr.started_at, tr.finished_at, json_extract(tr.summary_json, '$.reasons[0]') AS reason,
                 COUNT(rs.id) AS step_rows,
                 (SELECT COUNT(*) FROM trail_steps ts WHERE ts.project_id=tr.project_id AND ts.trail_id=tr.trail_id) AS trail_steps,
                 -- Every executed step lands in exactly ONE bucket: passed (clean) | fixed (self-healed, then passed) |
                 -- review (inconclusive amber) | failed. skip = not executed.
                 COALESCE(SUM(rs.verdict IN ('green','amber','red')),0) AS executed,
                 COALESCE(SUM(rs.verdict='green' AND COALESCE(rs.healed,0)!=1),0) AS passed,
                 COALESCE(SUM(rs.verdict IN ('green','amber') AND rs.healed=1),0) AS healed,
                 COALESCE(SUM(rs.verdict='amber' AND COALESCE(rs.healed,0)!=1),0) AS review,
                 COALESCE(SUM(rs.verdict='red'),0) AS failed,
                 COALESCE(SUM(rs.verdict='skip'),0) AS skipped,
                 (SELECT COUNT(*) FROM findings f WHERE f.project_id=tr.project_id AND f.run_id=tr.id) AS findings,
                 EXISTS(SELECT 1 FROM walk_replays wr WHERE wr.project_id=tr.project_id AND wr.run_id=tr.id) AS has_replay,
                 EXISTS(SELECT 1 FROM walk_artifacts wa WHERE wa.project_id=tr.project_id AND wa.run_id=tr.id AND wa.kind='recording') AS has_recording,
                 -- "recording is on its way": a pending marker younger than the TTL (an older one means the process died mid-encode: read as failed)
                 EXISTS(SELECT 1 FROM walk_artifacts wp WHERE wp.project_id=tr.project_id AND wp.run_id=tr.id AND wp.kind='recording_pending' AND wp.created_at>?) AS rec_pending,
                 EXISTS(SELECT 1 FROM walk_artifacts wp WHERE wp.project_id=tr.project_id AND wp.run_id=tr.id AND wp.kind='recording_pending' AND wp.created_at<=?) AS rec_stale,
                 EXISTS(SELECT 1 FROM walk_artifacts wf WHERE wf.project_id=tr.project_id AND wf.run_id=tr.id AND wf.kind='recording_failed') AS rec_failed
          FROM trail_runs tr
          JOIN trails t ON t.id=tr.trail_id AND t.project_id=tr.project_id
          LEFT JOIN run_steps rs ON rs.run_id=tr.id AND rs.project_id=tr.project_id
          WHERE tr.project_id=? AND t.test_case_id=?
          GROUP BY tr.id ORDER BY tr.started_at DESC LIMIT ?`,
    args: [Date.now() - RECORDING_PENDING_TTL_MS, Date.now() - RECORDING_PENDING_TTL_MS, projectId, testCaseId, limit],
  })
  const runs: TestCaseRun[] = r.rows.map((x: any) => ({
    runId: s(x.id), trailId: s(x.trail_id), trailName: s(x.trail_name), current: x.trail_status !== "archived",
    trigger: s(x.trigger), status: s(x.status), startedAt: Number(x.started_at),
    durationMs: x.finished_at != null ? Number(x.finished_at) - Number(x.started_at) : null,
    aiCalls: Number(x.llm_calls || 0),
    // Agreed formula: denominator = the AutoSim's total steps; numerator = executed steps (passed + fixed +
    // needs-review + failed). If the AutoSim changed since this run, never report fewer total than recorded rows.
    steps: Math.max(Number(x.trail_steps || 0), Number(x.step_rows || 0)),
    executed: Number(x.executed), passed: Number(x.passed), failed: Number(x.failed),
    healed: Number(x.healed), review: Number(x.review), skipped: Number(x.skipped),
    notRun: Math.max(0, Math.max(Number(x.trail_steps || 0), Number(x.step_rows || 0)) - Number(x.executed)),
    findings: Number(x.findings),
    hasReplay: Number(x.has_replay) === 1, hasRecording: Number(x.has_recording) === 1,
    // a saved recording always wins over any leftover marker
    recordingStatus: Number(x.has_recording) === 1 ? "ready"
      : Number(x.rec_pending) === 1 ? "processing"
        : (Number(x.rec_failed) === 1 || Number(x.rec_stale) === 1) ? "failed"
          : "none",
    reason: x.reason == null ? null : s(x.reason),
  }))
  await applyUserStepResults(projectId, runs)
  return runs
}

/** KD-3222: trails whose script is an UNFINISHED recording - the author session that produced them stalled / needed login / was
 *  cancelled instead of crystallizing. Their trailing numbered steps were never recorded, so they are "not run", not "passed". */
export async function incompleteTrailIds(projectId: string, trailIds: string[]): Promise<Set<string>> {
  const ids = Array.from(new Set(trailIds.filter(Boolean)))
  if (!ids.length) return new Set()
  const r = await db!.execute({
    sql: `SELECT DISTINCT trail_id FROM author_sessions WHERE project_id=? AND status IN ('stalled','needs_auth','failed') AND trail_id IN (${ids.map(() => "?").join(",")})`,
    args: [projectId, ...ids],
  }).catch(() => ({ rows: [] as any[] }))
  return new Set(r.rows.map((x: any) => s(x.trail_id)))
}

/**
 * KD-3155: for runs whose recording knows the test case's own steps, count and judge by THOSE steps (e.g. 4) instead
 * of every browser action (e.g. 10): a step's result is its last action's (see lib/user-step-groups.ts), and a
 * finished run passes when every step passed. Runs recorded before step tags keep the per-action numbers.
 */
async function applyUserStepResults(projectId: string, runs: TestCaseRun[]): Promise<void> {
  if (!runs.length) return
  const rows = await db!.execute({
    sql: `SELECT tr.id AS run_id, t.intent, ts.user_step, rs.verdict, rs.healed
          FROM trail_runs tr
          JOIN trails t ON t.id=tr.trail_id AND t.project_id=tr.project_id
          JOIN trail_steps ts ON ts.trail_id=tr.trail_id AND ts.project_id=tr.project_id
          LEFT JOIN run_steps rs ON rs.run_id=tr.id AND rs.step_id=ts.id AND rs.project_id=tr.project_id
          WHERE tr.project_id=? AND tr.id IN (${runs.map(() => "?").join(",")})
          ORDER BY tr.id, ts.idx`,
    args: [projectId, ...runs.map((x) => x.runId)],
  })
  const byRun = new Map<string, { intent: string; actions: { userStep: number | null; verdict: string | null; healed: boolean }[] }>()
  for (const x of rows.rows as any[]) {
    const id = s(x.run_id)
    if (!byRun.has(id)) byRun.set(id, { intent: s(x.intent), actions: [] })
    byRun.get(id)!.actions.push({ userStep: x.user_step == null ? null : Number(x.user_step), verdict: x.verdict == null ? null : s(x.verdict), healed: Number(x.healed) === 1 })
  }
  const incomplete = await incompleteTrailIds(projectId, runs.map((x) => x.trailId))
  for (const run of runs) {
    const d = byRun.get(run.runId)
    const groups = d ? groupByUserStep(d.actions, parseUserSteps(d.intent), { incomplete: incomplete.has(run.trailId), finished: run.status === "green" || run.status === "amber" || run.status === "red" }) : null
    if (!groups) continue
    const executed = groups.filter((g) => g.verdict === "green" || g.verdict === "amber" || g.verdict === "red")
    run.steps = groups.length
    run.executed = executed.length
    run.passed = groups.filter((g) => g.verdict === "green" && !g.healed).length
    run.healed = groups.filter((g) => (g.verdict === "green" || g.verdict === "amber") && g.healed).length
    run.review = groups.filter((g) => g.verdict === "amber" && !g.healed).length
    run.failed = groups.filter((g) => g.verdict === "red").length
    run.skipped = groups.filter((g) => g.verdict === "skip").length
    run.notRun = groups.length - executed.length
    // Only a FINISHED run is re-judged; running / paused / needs-login keep their live status.
    if (run.status === "green" || run.status === "amber" || run.status === "red") run.status = overallFromGroups(groups)
  }
}

export interface RunStepRow {
  idx: number; action: string; value: string | null; target: string | null; checkpoint: string | null
  /** null = not reached yet (run still going, or it stopped before this step). */
  verdict: string | null; healed: boolean; diagnosis: string | null
  /** KD-3262: why a red step failed, in plain words (null when its evidence records none). */
  message: string | null
  /** KD-3155: the test case's own numbered step this action belongs to (null = recorded before step tags). */
  userStep: number | null
}

/** A run's step-by-step outcome: every recorded step of the AutoSim it ran, with that run's verdict
 *  per step. Scoped by project AND test case, so a run id from elsewhere returns null. Values are the
 *  recorded ones — credentials are stored as {{cred:<name>:<field>}} references, never secrets. */
export async function testCaseRunSteps(projectId: string, testCaseId: string, runId: string): Promise<RunStepRow[] | null> {
  const own = await db!.execute({
    sql: `SELECT 1 FROM trail_runs tr JOIN trails t ON t.id=tr.trail_id AND t.project_id=tr.project_id WHERE tr.project_id=? AND tr.id=? AND t.test_case_id=?`,
    args: [projectId, runId, testCaseId],
  })
  if (!own.rows.length) return null
  const r = await db!.execute({
    sql: `SELECT ts.idx, ts.action, ts.action_value, ts.target_json, ts.checkpoint_json, ts.user_step, rs.verdict, rs.healed, rs.diagnosis, rs.evidence_json, tr.param_swap_json
          FROM trail_runs tr
          JOIN trail_steps ts ON ts.trail_id=tr.trail_id AND ts.project_id=tr.project_id
          LEFT JOIN run_steps rs ON rs.run_id=tr.id AND rs.step_id=ts.id AND rs.project_id=tr.project_id
          WHERE tr.project_id=? AND tr.id=? ORDER BY ts.idx`,
    args: [projectId, runId],
  })
  const parse = (j: any) => { try { return j ? JSON.parse(String(j)) : null } catch { return null } }
  // A replay typed fresh parameter values: show those, not the ones the script was recorded with.
  const swap = runSwapFromJson((r.rows[0] as any)?.param_swap_json)
  return swapValues(r.rows.map((x: any) => {
    const t = parse(x.target_json), c = parse(x.checkpoint_json)
    return {
      idx: Number(x.idx), action: s(x.action), value: x.action_value == null ? null : s(x.action_value),
      target: t ? (t.accessibleName || t.text || t.testId || (t.inputType ? t.inputType + " field" : null) || t.role || null) : null,
      checkpoint: c ? (c.description || null) : null,
      verdict: x.verdict == null ? null : s(x.verdict), healed: Number(x.healed) === 1, diagnosis: x.diagnosis == null ? null : s(x.diagnosis),
      message: x.verdict == null || s(x.verdict) !== "red" ? null : stepFailureMessage(x.evidence_json),
      userStep: x.user_step == null ? null : Number(x.user_step),
    }
  }), swap)
}

/** KD-3155: a run's results by the test case's own numbered steps (null when the recording has no step tags). */
export async function testCaseRunUserSteps(projectId: string, runId: string, actions: RunStepRow[]): Promise<UserStepResult[] | null> {
  if (!actions.some((a) => a.userStep != null)) return null
  const t = await db!.execute({
    sql: `SELECT t.intent, tr.param_swap_json, tr.trail_id, tr.status AS run_status FROM trail_runs tr JOIN trails t ON t.id=tr.trail_id AND t.project_id=tr.project_id WHERE tr.project_id=? AND tr.id=?`,
    args: [projectId, runId],
  })
  const row: any = t.rows[0]
  const incomplete = row ? (await incompleteTrailIds(projectId, [s(row.trail_id)])).has(s(row.trail_id)) : false
  const finished = row ? ["green", "amber", "red"].includes(s(row.run_status)) : true
  return groupByUserStep(actions, parseUserSteps(row ? swapValues(s(row.intent), runSwapFromJson(row.param_swap_json)) : ""), { incomplete, finished })
}

/** The Playwright script a Trail replays (from its steps + cached selectors). Credentials appear as
 *  env-var references (KLAV_CRED_…), never as values. */
export async function trailPlaywrightScript(projectId: string, trailId: string): Promise<string | null> {
  const { getTrail, listTrailSteps } = await import("./trails")
  const { generatePlaywright } = await import("./trails-codegen")
  const trail = await getTrail(projectId, trailId)
  if (!trail) return null
  const steps = await listTrailSteps(projectId, trailId)
  const lc = await db!.execute({ sql: `SELECT step_id, resolved_selector FROM locator_cache WHERE project_id=? AND trail_id=?`, args: [projectId, trailId] })
  const selectors: Record<string, string> = {}
  for (const row of lc.rows as any[]) selectors[s(row.step_id)] = s(row.resolved_selector)
  // Portable copy of the recorded steps (exact selectors + fingerprints), so this same file can be
  // imported on another Klavity server. A comment, so the script still runs as plain Playwright.
  const bundle: ScriptBundle = {
    name: trail.name, intent: trail.intent, baseUrl: trail.baseUrl, viewport: trail.viewport,
    steps: steps.map((st) => ({
      action: st.action, actionValue: st.actionValue ?? undefined,
      target: st.target || selectors[st.id] ? { ...(st.target ?? {}), resolvedSelector: selectors[st.id] } as any : undefined,
      checkpoint: st.checkpoint ?? undefined, timeoutMs: st.timeoutMs,
    })),
  }
  return generatePlaywright(trail, steps, selectors) +
    `\n// Klavity AutoSim data: keep the next line to import this script on another Klavity server.\n` +
    `${BUNDLE_TAG}${Buffer.from(JSON.stringify(bundle)).toString("base64")}\n`
}

const BUNDLE_TAG = "// klavity-autosim-v1:"
interface ScriptBundle {
  name: string; intent: string; baseUrl: string; viewport: unknown
  steps: { action: string; actionValue?: string; target?: Record<string, unknown>; checkpoint?: { description: string }; timeoutMs?: number }[]
}
export class ScriptImportError extends Error { }

/**
 * Import a script exported by trailPlaywrightScript (on this or another Klavity server) as the test
 * case's AutoSim. Same outcome as a successful recording: a draft Trail that replaces the previous one.
 * Navigations to the exporting server's origin are pointed at this test case's start URL origin.
 */
export async function importTrailScript(projectId: string, tc: TestCase, script: string, createdBy: string | null): Promise<string> {
  const line = script.split(/\r?\n/).find((l) => l.startsWith(BUNDLE_TAG))
  if (!line) throw new ScriptImportError("This file has no Klavity AutoSim data. Export it with Export script from a test case.")
  let b: ScriptBundle
  try { b = JSON.parse(Buffer.from(line.slice(BUNDLE_TAG.length).trim(), "base64").toString("utf8")) }
  catch { throw new ScriptImportError("The AutoSim data in this file is damaged.") }
  const { STEP_ACTIONS } = await import("./trails-types")
  if (!Array.isArray(b?.steps) || !b.steps.length || b.steps.length > 500 || b.steps.some((x) => !STEP_ACTIONS.includes(x?.action as any))) {
    throw new ScriptImportError("The AutoSim data in this file has no valid steps.")
  }
  const baseUrl = tc.startUrl || b.baseUrl
  if (!/^https?:\/\//.test(String(baseUrl))) throw new ScriptImportError("Set a start URL on this test case first.")
  let fromOrigin = "", toOrigin = ""
  try { fromOrigin = new URL(b.baseUrl).origin; toOrigin = new URL(baseUrl).origin } catch { }
  const { crystallize } = await import("./trails-crystallize")
  const { setTrailStatus } = await import("./trails")
  const { trailId } = await crystallize(projectId, {
    name: String(b.name || tc.name).slice(0, 200), intent: String(b.intent || ""), baseUrl,
    viewport: (b.viewport as any) ?? null, authorKind: "human", createdBy: createdBy ?? undefined,
    steps: b.steps.map((x) => ({
      action: x.action as any,
      actionValue: x.action === "navigate" && fromOrigin && x.actionValue?.startsWith(fromOrigin) ? toOrigin + x.actionValue.slice(fromOrigin.length) : x.actionValue,
      target: x.target as any, checkpoint: x.checkpoint, timeoutMs: x.timeoutMs, url: "", domHash: "",
    })),
  })
  await setTrailStatus(projectId, trailId, "draft")
  await fileTrailUnderTestCase(projectId, tc.id, tc.autosimProjectId, trailId)
  return trailId
}

/** Names of test cases that execute with this credential (blocks deleting it out from under them). */
export async function testCasesUsingAccount(projectId: string, testAccountId: string): Promise<string[]> {
  const r = await db!.execute({ sql: `SELECT name FROM autosim_test_cases WHERE project_id=? AND test_account_id=? ORDER BY name`, args: [projectId, testAccountId] })
  return r.rows.map((x: any) => s(x.name))
}

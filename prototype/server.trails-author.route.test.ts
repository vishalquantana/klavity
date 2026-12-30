// AutoSims F1: Route tests for POST /api/trails/author, GET /api/trails/author/:id,
// and POST /api/trails/:id/approve.
// Hermetic subprocess-server pattern matching server.test-accounts.route.test.ts.

import { test, expect, beforeAll, afterAll } from "bun:test"
import * as __netKLA719 from "node:net"
// KLA-719: OS-assigned free port (replaces a crowded random base that let co-scheduled
// server suites collide and answer each other's requests → spurious 401/404/no-such-table).
function __freePortKLA719(): Promise<number> {
  return new Promise((res, rej) => {
    const s = __netKLA719.createServer()
    s.on("error", rej)
    s.listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => res(p)) })
  })
}

import { createClient } from "@libsql/client"
import { tmpdir } from "node:os"
import { join } from "node:path"

// ── Dedicated temp DB ─────────────────────────────────────────────────────────
const ts = `${Date.now()}-${Math.random().toString(36).slice(2)}`
const srvDbFile = join(tmpdir(), `klav-author-route-${ts}.db`)

const TEST_SECRET = Buffer.alloc(32, 7).toString("base64")

const rawClient = createClient({ url: "file:" + srvDbFile })
await rawClient.execute("PRAGMA journal_mode=WAL")
await rawClient.execute("PRAGMA busy_timeout=5000")

async function rawExec(sql: string, args: any[] = []) {
  await rawClient.execute({ sql, args })
}

// ── Schema (minimal, mirrors applySchema from db.ts) ─────────────────────────
await rawExec(`CREATE TABLE IF NOT EXISTS users (email TEXT PRIMARY KEY, name TEXT, created_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, email TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT)`)
await rawExec(`CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner_email TEXT, domain TEXT, plan TEXT NOT NULL DEFAULT 'free', created_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS account_members (id TEXT PRIMARY KEY, account_id TEXT NOT NULL, email TEXT NOT NULL, account_role TEXT NOT NULL DEFAULT 'member', created_at INTEGER NOT NULL, UNIQUE(account_id, email))`)
await rawExec(`CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, account_id TEXT NOT NULL, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', review_mode TEXT NOT NULL DEFAULT 'auto', review_budget_daily INTEGER, observability_mode TEXT NOT NULL DEFAULT 'named', modal_config_json TEXT DEFAULT '{}', widget_mode TEXT NOT NULL DEFAULT 'support', widget_cta_url TEXT, widget_notify_email TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS project_members (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, email TEXT NOT NULL, project_role TEXT NOT NULL DEFAULT 'member', invited_by TEXT, created_at INTEGER NOT NULL, UNIQUE(project_id, email))`)
await rawExec(`CREATE TABLE IF NOT EXISTS feedback (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, sim_id TEXT, actor_email TEXT, url_host TEXT, url_path TEXT, observation TEXT, sentiment TEXT, severity TEXT, priority TEXT, screenshot_id TEXT, suggested_bug_json TEXT, cited_trait_ids_json TEXT, source_quote TEXT, source_transcript_id TEXT, source_date INTEGER, plane_issue_key TEXT, plane_issue_url TEXT, status TEXT NOT NULL DEFAULT 'open', assignee TEXT, notes TEXT, updated_at INTEGER, contact_email TEXT, created_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS connectors (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, type TEXT NOT NULL, name TEXT NOT NULL, config TEXT NOT NULL DEFAULT '{}', auto_copy INTEGER NOT NULL DEFAULT 0, enabled INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, created_by TEXT)`)
await rawExec(`CREATE TABLE IF NOT EXISTS ticket_exports (id TEXT PRIMARY KEY, feedback_id TEXT NOT NULL, project_id TEXT NOT NULL, connector_id TEXT NOT NULL, type TEXT NOT NULL, external_key TEXT, external_url TEXT, status TEXT NOT NULL, error TEXT, created_at INTEGER NOT NULL, created_by TEXT)`)
await rawExec(`CREATE TABLE IF NOT EXISTS activity_events (id TEXT PRIMARY KEY, project_id TEXT, type TEXT NOT NULL, actor_email TEXT, sim_id TEXT, url_host TEXT, url_path TEXT, feedback_id TEXT, screenshot_id TEXT, meta_json TEXT, created_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS personas (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL, role TEXT, type TEXT NOT NULL DEFAULT 'client', initials TEXT, accent TEXT, summary TEXT, insights_json TEXT, avatar TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS monitored_urls (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, url_pattern TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, UNIQUE(project_id, url_pattern))`)
await rawExec(`CREATE TABLE IF NOT EXISTS monitoring_consent (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, email TEXT NOT NULL, status TEXT NOT NULL, granted_at INTEGER, updated_at INTEGER NOT NULL, UNIQUE(project_id, email))`)
await rawExec(`CREATE TABLE IF NOT EXISTS extension_tokens (token TEXT PRIMARY KEY, email TEXT NOT NULL, project_id TEXT, created_at INTEGER NOT NULL, expires_at INTEGER, revoked INTEGER NOT NULL DEFAULT 0)`)
await rawExec(`CREATE TABLE IF NOT EXISTS test_accounts (
  id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL,
  login_email TEXT NOT NULL, password_enc TEXT NOT NULL,
  created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
  UNIQUE(project_id, name))`)
await rawExec(`CREATE INDEX IF NOT EXISTS test_acc_proj_idx ON test_accounts (project_id)`)
// Trails + author_sessions tables
await rawExec(`CREATE TABLE IF NOT EXISTS trails (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL, intent TEXT NOT NULL DEFAULT '', base_url TEXT NOT NULL, baseline_ref TEXT, author_kind TEXT NOT NULL DEFAULT 'human', status TEXT NOT NULL DEFAULT 'draft', created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS trail_steps (id TEXT PRIMARY KEY, trail_id TEXT NOT NULL, project_id TEXT NOT NULL, idx INTEGER NOT NULL, action TEXT NOT NULL, action_value TEXT, target_json TEXT, checkpoint_json TEXT, created_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS trail_runs (id TEXT PRIMARY KEY, trail_id TEXT NOT NULL, project_id TEXT NOT NULL, trigger TEXT NOT NULL DEFAULT 'manual', status TEXT NOT NULL DEFAULT 'running', llm_calls INTEGER NOT NULL DEFAULT 0, summary_json TEXT, started_at INTEGER NOT NULL, finished_at INTEGER)`)
await rawExec(`CREATE TABLE IF NOT EXISTS run_steps (id TEXT PRIMARY KEY, run_id TEXT NOT NULL, trail_id TEXT NOT NULL, step_id TEXT NOT NULL, project_id TEXT NOT NULL, idx INTEGER NOT NULL, tier TEXT NOT NULL DEFAULT 'none', verdict TEXT NOT NULL DEFAULT 'skip', confidence REAL NOT NULL DEFAULT 0, diagnosis TEXT, healed INTEGER NOT NULL DEFAULT 0, evidence_json TEXT, created_at INTEGER NOT NULL)`)
await rawExec(`CREATE TABLE IF NOT EXISTS locator_cache (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, trail_id TEXT NOT NULL, step_id TEXT NOT NULL, cache_key TEXT NOT NULL, resolved_selector TEXT NOT NULL, fingerprint_json TEXT, confidence REAL NOT NULL DEFAULT 1.0, source TEXT NOT NULL DEFAULT 'crystallize', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`)
await rawExec(`CREATE UNIQUE INDEX IF NOT EXISTS lc_key_uq ON locator_cache(project_id, step_id)`)
await rawExec(`CREATE TABLE IF NOT EXISTS author_sessions (
  id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL, objective TEXT NOT NULL,
  base_url TEXT NOT NULL, test_account TEXT, status TEXT NOT NULL DEFAULT 'running',
  steps_json TEXT NOT NULL DEFAULT '[]', stall_reason TEXT, trail_id TEXT,
  verification_run_id TEXT, verification_verdict TEXT,
  llm_calls INTEGER NOT NULL DEFAULT 0, cost_usd REAL NOT NULL DEFAULT 0,
  created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`)
await rawExec(`CREATE INDEX IF NOT EXISTS author_sess_proj_idx ON author_sessions (project_id, created_at)`)
await rawExec(`CREATE INDEX IF NOT EXISTS idx_fb_proj ON feedback(project_id)`)
await rawExec(`CREATE INDEX IF NOT EXISTS idx_connectors_project ON connectors(project_id)`)
await rawExec(`CREATE INDEX IF NOT EXISTS mon_url_proj_idx ON monitored_urls(project_id)`)
await rawExec(`CREATE INDEX IF NOT EXISTS ext_tok_email_idx ON extension_tokens(email)`)

// ── Seed fixtures ─────────────────────────────────────────────────────────────
const ADMIN_EMAIL = `admin-au-${ts}@test.local`
const ADMIN_SID = `sess_au_admin_${ts}`

const ACCOUNT_ID = `acct_au_${ts}`
const PROJECT_ID = `proj_au_${ts}`
const OTHER_PROJECT_ID = `proj_au_other_${ts}`
const OTHER_ACCOUNT_ID = `acct_au_other_${ts}`
const OTHER_EMAIL = `other-au-${ts}@test.local`
const OTHER_SID = `sess_au_other_${ts}`
const NOW = Date.now()

await rawExec(`INSERT INTO users (email, created_at) VALUES (?, ?)`, [ADMIN_EMAIL, NOW])
await rawExec(`INSERT INTO accounts (id, name, owner_email, plan, created_at) VALUES (?, ?, ?, ?, ?)`, [ACCOUNT_ID, "AU Test Workspace", ADMIN_EMAIL, "free", NOW])
await rawExec(`INSERT INTO account_members (id, account_id, email, account_role, created_at) VALUES (?, ?, ?, ?, ?)`, [`am_au_${ts}`, ACCOUNT_ID, ADMIN_EMAIL, "owner", NOW])
await rawExec(`INSERT INTO projects (id, account_id, name, status, review_mode, review_budget_daily, observability_mode, modal_config_json, widget_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [PROJECT_ID, ACCOUNT_ID, "Author Route Project", "active", "auto", 200, "named", '{}', "support", NOW, NOW])
await rawExec(`INSERT INTO project_members (id, project_id, email, project_role, invited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [`pm_au_admin_${ts}`, PROJECT_ID, ADMIN_EMAIL, "admin", null, NOW])

// Other project (for IDOR tests)
await rawExec(`INSERT INTO users (email, created_at) VALUES (?, ?)`, [OTHER_EMAIL, NOW])
await rawExec(`INSERT INTO accounts (id, name, owner_email, plan, created_at) VALUES (?, ?, ?, ?, ?)`, [OTHER_ACCOUNT_ID, "Other AU Workspace", OTHER_EMAIL, "free", NOW])
await rawExec(`INSERT INTO account_members (id, account_id, email, account_role, created_at) VALUES (?, ?, ?, ?, ?)`, [`am_au_other_${ts}`, OTHER_ACCOUNT_ID, OTHER_EMAIL, "owner", NOW])
await rawExec(`INSERT INTO projects (id, account_id, name, status, review_mode, review_budget_daily, observability_mode, modal_config_json, widget_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [OTHER_PROJECT_ID, OTHER_ACCOUNT_ID, "Other AU Project", "active", "auto", 200, "named", '{}', "support", NOW, NOW])
await rawExec(`INSERT INTO project_members (id, project_id, email, project_role, invited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [`pm_au_other_${ts}`, OTHER_PROJECT_ID, OTHER_EMAIL, "admin", null, NOW])

// Sessions
await rawExec(`INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)`, [ADMIN_SID, ADMIN_EMAIL, NOW, NOW + 86400_000])
await rawExec(`INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)`, [OTHER_SID, OTHER_EMAIL, NOW, NOW + 86400_000])

// ── Lib imports for approve test (must use env vars set before server boot) ───
// We import the lib functions directly to seed data (crystallize → trail → approve via route).
// Env is set before any import so the db singleton uses the test DB.
process.env.KLAV_SECRET = TEST_SECRET
process.env.TURSO_DATABASE_URL = "file:" + srvDbFile
process.env.TURSO_AUTH_TOKEN = ""

const { reconnectDb, applySchema } = await import("./lib/db")
const { crystallize } = await import("./lib/trails-crystallize")
const { setTrailStatus, getTrail } = await import("./lib/trails")
const { createAuthorSession, getAuthorSession } = await import("./lib/trails-author")

// Initialize the shared db singleton to point at the test DB.
const _db = reconnectDb("file:" + srvDbFile)
await applySchema(_db)

// Minimal 2-step trajectory for crystallize (from trails-creds.test.ts pattern).
function tinyTrajectory() {
  return {
    name: "Login smoke",
    intent: "log in and reach the dashboard",
    baseUrl: "https://example.com",
    authorKind: "llm" as const,
    steps: [
      {
        action: "navigate" as const,
        actionValue: "https://example.com",
        url: "https://example.com",
        domHash: "abc",
      },
      {
        action: "click" as const,
        target: { role: "button", accessibleName: "Sign in", resolvedSelector: "#sign-in" },
        url: "https://example.com",
        domHash: "def",
      },
    ],
  }
}

// ── Spawn the server on a random port ─────────────────────────────────────────
let serverPort: number
let serverProc: ReturnType<typeof Bun.spawn>
let base: string

beforeAll(async () => {
  serverPort = await __freePortKLA719()
  base = `http://localhost:${serverPort}`

  // NOTE: OPENROUTER_API_KEY is intentionally ABSENT so the poll test can see
  // a fast "failed" status with stallReason containing "OPENROUTER".
  serverProc = Bun.spawn(["bun", "run", "server.ts"], {
    cwd: import.meta.dir,
    env: {
      ...process.env,
      PORT: String(serverPort),
      TURSO_DATABASE_URL: "file:" + srvDbFile,
      TURSO_AUTH_TOKEN: "",
      KLAV_SECRET: TEST_SECRET,
      KLAV_BASE_URL: base,
      KLAV_ALLOWED_DOMAINS: "test.local",
      KLAV_DEV_SHOW_OTP: "1",
      SENDGRID_API_KEY: "",
      KLAV_MAIL_FROM: "",
      OPENROUTER_API_KEY: undefined as any, // ensure absent
    },
    stdout: "pipe",
    stderr: "pipe",
  })

  // Wait until the server is ready (max 10s)
  const deadline = Date.now() + 10_000
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${base}/favicon.svg`).catch(() => null)
      if (r && r.status < 500) break
    } catch { /* not ready yet */ }
    await Bun.sleep(150)
  }
})

afterAll(() => {
  serverProc?.kill()
  rawClient.close()
})

// ── Helpers ───────────────────────────────────────────────────────────────────
const pid = PROJECT_ID
const otherPid = OTHER_PROJECT_ID
const adminCookie = `klav_session=${ADMIN_SID}`
const otherCookie = `klav_session=${OTHER_SID}`

// ── Tests ─────────────────────────────────────────────────────────────────────

const RUN_BROWSER = !!process.env.KLAV_E2E

test.if(RUN_BROWSER)("POST /api/trails/author validates and returns a pollable session", async () => {
  const r = await fetch(`${base}/api/trails/author?project=${pid}`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "Login", objective: "log in and reach the dashboard", base_url: "https://example.com" }),
  })
  expect(r.status).toBe(202)
  const { sessionId } = await r.json()
  expect(typeof sessionId).toBe("string")
  // poll: with no OPENROUTER key the session lands on failed/stalled with a clear reason — proves plumbing
  for (let i = 0; i < 40; i++) {
    const s = await (await fetch(`${base}/api/trails/author/${sessionId}?project=${pid}`, { headers: { cookie: adminCookie } })).json()
    if (s.status !== "running") {
      expect(["failed", "stalled"]).toContain(s.status)
      expect(s.stallReason).toContain("OPENROUTER")
      return
    }
    await new Promise((res) => setTimeout(res, 250))
  }
  throw new Error("never finished")
}, 15_000)

test("validation: objective 10-2000 chars, base_url http(s), unknown test_account 400", async () => {
  const bad1 = await fetch(`${base}/api/trails/author?project=${pid}`, { method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ name: "x", objective: "short", base_url: "https://a.b" }) })
  expect(bad1.status).toBe(400)
  const bad2 = await fetch(`${base}/api/trails/author?project=${pid}`, { method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ name: "x", objective: "a".repeat(20), base_url: "ftp://a.b" }) })
  expect(bad2.status).toBe(400)
  const bad3 = await fetch(`${base}/api/trails/author?project=${pid}`, { method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ name: "x", objective: "a".repeat(20), base_url: "https://a.b", test_account: "ghost" }) })
  expect(bad3.status).toBe(400)
})

// KLAVITYKLA-149: the wizard's "Who reviews it?" step (`sim_name`) must NOT be silently dropped.
// An unknown reviewer Sim is rejected with 400 — proving the field is read server-side. (A valid one
// is exercised at the lib layer below, since a browserless POST cannot run the crystallize drive.)
test("sim_name: unknown reviewer Sim → 400 (field is honored, not dropped)", async () => {
  const bad = await fetch(`${base}/api/trails/author?project=${pid}`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "x", objective: "a".repeat(20), base_url: "https://a.b", sim_name: "Nonexistent Reviewer" }),
  })
  expect(bad.status).toBe(400)
  expect((await bad.json()).error).toContain("Nonexistent Reviewer")
})

// KLAVITYKLA-149: a picked reviewer Sim rides the trajectory into the crystallized Trail as its
// judge persona (reused by the Judge-voice selector + run judge), so the wizard step is no longer theater.
test("crystallize persists judgePersonaId from the trajectory onto the Trail", async () => {
  const personaId = `persona_jp_${ts}`
  await rawExec(`INSERT INTO personas (id, project_id, name, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`, [personaId, pid, "Picky Reviewer", "client", NOW, NOW])
  const { trailId } = await crystallize(pid, { ...tinyTrajectory(), judgePersonaId: personaId })
  const trail = await getTrail(pid, trailId)
  expect(trail!.judgePersonaId).toBe(personaId)
})

// KLAVITYKLA-149: the reviewer survives a resume — createAuthorSession stores judge_persona_id so a
// resumed drive re-crystallizes with the same judge persona instead of dropping it.
test("createAuthorSession round-trips judgePersonaId (survives resume)", async () => {
  const personaId = `persona_sess_${ts}`
  await rawExec(`INSERT INTO personas (id, project_id, name, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`, [personaId, pid, "Session Reviewer", "client", NOW, NOW])
  const sid = await createAuthorSession(pid, { name: "s", objective: "log in and reach dashboard", baseUrl: "https://example.com", judgePersonaId: personaId })
  const s = await getAuthorSession(pid, sid)
  expect(s!.judgePersonaId).toBe(personaId)
})

test("approve: draft→active once; second approve 409; cross-project 404; unauth 401", async () => {
  // seed a draft trail directly via lib
  const { trailId } = await crystallize(pid, tinyTrajectory())
  await setTrailStatus(pid, trailId, "draft")
  const ok = await fetch(`${base}/api/trails/${trailId}/approve?project=${pid}`, { method: "POST", headers: { cookie: adminCookie } })
  expect(ok.status).toBe(200)
  expect((await ok.json()).ok).toBe(true)
  expect((await getTrail(pid, trailId))!.status).toBe("active")
  // second approve → 409 (no longer draft)
  expect((await fetch(`${base}/api/trails/${trailId}/approve?project=${pid}`, { method: "POST", headers: { cookie: adminCookie } })).status).toBe(409)
  // cross-project → 404
  expect((await fetch(`${base}/api/trails/${trailId}/approve?project=${otherPid}`, { method: "POST", headers: { cookie: otherCookie } })).status).toBe(404)
  // unauth → 401
  expect((await fetch(`${base}/api/trails/${trailId}/approve?project=${pid}`, { method: "POST" })).status).toBe(401)
})

// R2: an actual resume claim conflict is a 409 (not a 500). The pre-check passes (the prior is `stalled` with a usable checkpoint),
// but another attempt already owns it -> the engine refuses the claim -> the route must answer 409.
// NOTE: kept BEFORE the "GET session is project-scoped (IDOR)" test: that test starts a real author drive in the server and holds
// the in-memory author slot, which would answer 409 "already running" before the claim is ever attempted.
test("POST /api/trails/author/:id/resume returns 409 when another resume attempt already owns the prior (claim conflict)", async () => {
  const now = Date.now()
  const URL1 = "https://example.com/start"
  const cp = JSON.stringify({ traj: [{ action: "navigate", actionValue: URL1, url: URL1, domHash: "h" }], history: ["navigate"], stepIdx: 0, llmCalls: 1, costUsd: 0, lastUrl: URL1 })
  const priorId = `auth_r2_conflict_prior_${ts}`
  await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,stall_reason,checkpoint_json,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [priorId, PROJECT_ID, priorId, "some long enough objective", URL1, "stalled", "paused", cp, ADMIN_EMAIL, now, now])
  // another resume attempt is already live for this prior
  await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,created_by,resumed_from,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [`auth_r2_conflict_child_${ts}`, PROJECT_ID, "child", "some long enough objective", URL1, "running", ADMIN_EMAIL, priorId, now, now])
  const r = await fetch(`${base}/api/trails/author/${priorId}/resume?project=${pid}`, { method: "POST", headers: { cookie: adminCookie } })
  expect(r.status).toBe(409)
  expect((await r.json()).error).toMatch(/another resume/i)   // Demo-stability (B): plain-language refusal (was the engine's "already claimed")
})

// Demo-stability Task 1: the REST resume route uses the ENGINE's eligibility rule (resumeEligibilityError), so a `needs_auth` session
// (paused at a sign-in wall) resumes exactly like a `stalled` one, and everything the engine refuses is refused here too.
// Kept BEFORE the IDOR test for the same reason as the claim-conflict test above (that test holds the server's author slot).
const resumeCp = () => {
  const U = "https://example.com/start"
  return JSON.stringify({ traj: [{ action: "navigate", actionValue: U, url: U, domHash: "h" }], history: ["navigate"], stepIdx: 0, llmCalls: 1, costUsd: 0, lastUrl: U })
}
async function seedResumable(tag: string, o: { status?: string; checkpoint?: string | null; updatedAt?: number; resumedBy?: string | null; reason?: string; project?: string } = {}) {
  const now = Date.now()
  const id = `auth_dsr_${tag}_${ts}`
  await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,stall_reason,checkpoint_json,resumed_by,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, o.project ?? PROJECT_ID, id, "some long enough objective", "https://example.com/start", o.status ?? "stalled", o.reason ?? "paused", o.checkpoint === undefined ? resumeCp() : o.checkpoint, o.resumedBy ?? null, ADMIN_EMAIL, o.updatedAt ?? now, o.updatedAt ?? now])
  return id
}
const postResume = (id: string, project = pid, cookie: string | null = adminCookie) =>
  fetch(`${base}/api/trails/author/${id}/resume?project=${project}`, { method: "POST", headers: cookie ? { cookie } : {} })
// Same request, but retried while the server answers "An AutoSim is already running" (the single author slot is still held by an
// earlier test's drive). ONLY that busy answer is retried - every other status is returned as is.
async function postResumeWhenIdle(id: string) {
  for (let i = 0; i < 40; i++) {
    const r = await postResume(id)
    if (r.status !== 409) return r
    const msg = String((await r.clone().json().catch(() => ({}))).error || "")
    if (!/already running/i.test(msg)) return r
    await Bun.sleep(500)
  }
  return postResume(id)
}
const childCount = async (priorId: string) =>
  Number((await rawClient.execute({ sql: "SELECT COUNT(*) AS n FROM author_sessions WHERE resumed_from=?", args: [priorId] })).rows[0].n)
// The drive a successful resume starts in this keyless test server ends quickly; wait until the server's single author slot is free again.
async function waitSlotFree() {
  for (let i = 0; i < 60; i++) {
    const a = await (await fetch(`${base}/api/trails/author/active?project=${pid}`, { headers: { cookie: adminCookie } })).json()
    const open = await rawClient.execute({ sql: "SELECT COUNT(*) AS n FROM author_sessions WHERE project_id=? AND status IN ('running','resuming') AND created_at > ?", args: [PROJECT_ID, NOW] })
    if (!a?.id && Number(open.rows[0].n) === 0) break
    await Bun.sleep(150)
  }
  await Bun.sleep(2500)   // the drive's cleanup (browser close, slot release) follows the final status write
}

test("POST /api/trails/author/:id/resume accepts a needs_auth session with a usable checkpoint (202, one child linked to it)", async () => {
  const id = await seedResumable("na_ok", { status: "needs_auth", reason: "stopped at auth gate" })
  const r = await postResumeWhenIdle(id)
  expect(r.status).toBe(202)
  const { sessionId } = await r.json()
  expect(typeof sessionId).toBe("string")
  const child = (await rawClient.execute({ sql: "SELECT resumed_from FROM author_sessions WHERE id=?", args: [sessionId] })).rows[0]
  expect(String(child.resumed_from)).toBe(id)
  expect(await childCount(id)).toBe(1)
  await waitSlotFree()
}, 20_000)

test("POST /api/trails/author/:id/resume still accepts a stalled session (existing behaviour)", async () => {
  const id = await seedResumable("st_ok", { status: "stalled" })
  const r = await postResumeWhenIdle(id)
  expect(r.status).toBe(202)
  expect(await childCount(id)).toBe(1)
  await waitSlotFree()
}, 20_000)

test("POST /api/trails/author/:id/resume: two concurrent requests for one needs_auth session create exactly ONE child", async () => {
  const id = await seedResumable("na_race", { status: "needs_auth" })
  const [a, b] = await Promise.all([postResume(id), postResume(id)])
  expect([a.status, b.status].sort()).toEqual([202, 409])
  expect(await childCount(id)).toBe(1)
  await waitSlotFree()
}, 20_000)

test("POST /api/trails/author/:id/resume refuses every session the engine refuses (409), and creates no child", async () => {
  const old = Date.now() - 8 * 24 * 3600_000
  const cases: Array<[string, Parameters<typeof seedResumable>[1], RegExp]> = [
    ["failed_with_checkpoint", { status: "failed" }, /not paused/],
    ["running", { status: "running" }, /not paused/],
    ["resuming", { status: "resuming", resumedBy: "auth_someone" }, /not paused/],
    ["crystallized", { status: "crystallized" }, /not paused/],
    ["cancelled_by_user", { status: "failed", reason: "resume cancelled by user" }, /not paused/],
    ["stalled_too_old", { status: "stalled", updatedAt: old }, /too old/],
    ["needs_auth_too_old", { status: "needs_auth", updatedAt: old }, /too old/],
    ["stalled_bad_cp", { status: "stalled", checkpoint: JSON.stringify({ v: 1 }) }, /no usable checkpoint/],
    ["needs_auth_bad_cp", { status: "needs_auth", checkpoint: JSON.stringify({ v: 1 }) }, /no usable checkpoint/],
    ["needs_auth_corrupt_cp", { status: "needs_auth", checkpoint: "{not json" }, /no usable checkpoint/],
    ["needs_auth_no_cp", { status: "needs_auth", checkpoint: null }, /no usable checkpoint/],
    ["needs_auth_claimed", { status: "needs_auth", resumedBy: "auth_other_attempt" }, /already being resumed/],
  ]
  for (const [tag, o, msg] of cases) {
    const id = await seedResumable(`rej_${tag}`, o)
    const r = await postResume(id)
    expect(r.status).toBe(409)
    expect((await r.json()).error).toMatch(msg)
    expect(await childCount(id)).toBe(0)
  }
})

// Demo-stability Task 2 (B): GET /api/trails/author/:id carries the server's resumable verdict and the resume TARGET.
const getAuthor = async (id: string) => (await fetch(`${base}/api/trails/author/${id}?project=${pid}`, { headers: { cookie: adminCookie } })).json()
test("GET /api/trails/author/:id: a stalled / needs_auth session with a usable checkpoint is resumable and targets itself", async () => {
  for (const status of ["stalled", "needs_auth"]) {
    const id = await seedResumable(`get_${status}`, { status })
    const b = await getAuthor(id)
    expect(b.resumable).toBe(true)
    expect(b.resumeTargetId).toBe(id)
  }
})

test("GET /api/trails/author/:id: a FAILED resume child is not resumable itself - Resume targets the restored parent, with matching wording", async () => {
  const parent = await seedResumable("get_parent", { status: "stalled" })
  const childId = `auth_dsr_get_child_${ts}`
  const now = Date.now()
  await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,stall_reason,resumed_from,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [childId, PROJECT_ID, childId, "some long enough objective", "https://example.com/start", "failed", "stale heartbeat — process may have crashed, please retry", parent, ADMIN_EMAIL, now, now])
  const b = await getAuthor(childId)
  expect(b.status).toBe("failed")
  expect(b.resumable).toBe(true)
  expect(b.resumeTargetId).toBe(parent)          // never the failed child
  expect(b.resumeTargetId).not.toBe(childId)
  expect(b.stallReason).toMatch(/you can resume/i)
  expect(b.stallReason).not.toMatch(/start a new run|please retry/i)
})

test("GET /api/trails/author/:id: failed with no recoverable parent, user-cancelled resume, running and finished sessions are NOT resumable", async () => {
  const cancelledParent = await seedResumable("get_cancelled_parent", { status: "failed", reason: "resume cancelled by user" })
  const mkChild = async (tag: string, status: string, parent: string | null) => {
    const id = `auth_dsr_get_${tag}_${ts}`; const now = Date.now()
    await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,stall_reason,resumed_from,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [id, PROJECT_ID, id, "some long enough objective", "https://example.com/start", status, "stopped", parent, ADMIN_EMAIL, now, now])
    return id
  }
  const ids = [await mkChild("plain_failed", "failed", null), await mkChild("cancelled_child", "failed", cancelledParent), await mkChild("running", "running", null), await mkChild("done", "crystallized", null)]
  for (const id of ids) {
    const b = await getAuthor(id)
    expect(b.resumable).toBe(false)
    expect(b.resumeTargetId).toBeNull()
  }
})

test("POST /api/trails/author/:id/resume refusals are plain language (no engine/database text) and 404/401 stay as they were", async () => {
  const failed = await seedResumable("friendly_failed", { status: "failed" })
  const body = await (await postResume(failed)).json()
  expect(body.error).toMatch(/new run/i)
  expect(body.error).not.toMatch(/resume session|SQLITE|constraint|stack|Error:/)
})

test("POST /api/trails/author/:id/resume ownership: another project's session is 404, unauthenticated is 401, unknown id is 404", async () => {
  const id = await seedResumable("own", { status: "needs_auth" })
  expect((await postResume(id, otherPid, otherCookie)).status).toBe(404)   // project-scoped: not visible from another project
  expect((await postResume(id, pid, null)).status).toBe(401)
  expect((await postResume(`auth_does_not_exist_${ts}`)).status).toBe(404)
  expect(await childCount(id)).toBe(0)
})

test("KD-3099 POST /api/trails/author/:id/pause and /continue: project-scoped, and 409 when this server is not driving the run", async () => {
  const id = await seedResumable("pause_done", { status: "stalled" })
  const live = `auth_pause_orphan_${ts}`; const now = Date.now()
  await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)`,
    [live, PROJECT_ID, live, "some long enough objective", "https://example.com/start", "running", ADMIN_EMAIL, now, now])
  const post = (sid: string, act: string, p = pid, cookie: string | null = adminCookie) =>
    fetch(`${base}/api/trails/author/${sid}/${act}?project=${p}`, { method: "POST", headers: cookie ? { cookie } : {} })
  for (const act of ["pause", "continue"]) {
    expect((await post(id, act)).status).toBe(409)
    expect((await post(live, act)).status).toBe(409)
    expect((await post(live, act, otherPid, otherCookie)).status).toBe(404)
    expect((await post(live, act, pid, null)).status).toBe(401)
  }
  await rawExec(`UPDATE author_sessions SET status='failed' WHERE id=?`, [live])
})

test("GET session is project-scoped (IDOR)", async () => {
  const r = await fetch(`${base}/api/trails/author?project=${pid}`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "x", objective: "a".repeat(20), base_url: "https://a.b" }),
  })
  expect(r.status).toBe(202)
  const { sessionId } = await r.json()
  const foreign = await fetch(`${base}/api/trails/author/${sessionId}?project=${otherPid}`, { headers: { cookie: otherCookie } })
  expect(foreign.status).toBe(404)
})

test("GET /api/trails/author/active: 200 { active:null } when none running; 200 with running session; project-scoped", async () => {
  // Seed a running author_session row directly (no OPENROUTER key — any POST would fail quickly)
  const sessionTs = Date.now()
  const activeSid = `auth_active_test_${ts}`
  await rawExec(
    `INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,created_by,created_at,updated_at) VALUES (?,?,?,?,?,'running',?,?,?)`,
    [activeSid, PROJECT_ID, "Active Session", "some long enough objective", "https://example.com", ADMIN_EMAIL, sessionTs, sessionTs],
  )

  // Our project sees it
  const r1 = await fetch(`${base}/api/trails/author/active?project=${pid}`, { headers: { cookie: adminCookie } })
  expect(r1.status).toBe(200)
  const body = await r1.json()
  expect(body.id).toBe(activeSid)
  expect(body.status).toBe("running")
  expect(body.name).toBe("Active Session")
  expect(body.active).toBe(true)

  // Other project does NOT see it → 200 with active:null (NOT a 404, which spammed the console).
  const r2 = await fetch(`${base}/api/trails/author/active?project=${otherPid}`, { headers: { cookie: otherCookie } })
  expect(r2.status).toBe(200)
  expect((await r2.json()).active).toBeNull()

  // Unauth → 401
  const r3 = await fetch(`${base}/api/trails/author/active?project=${pid}`)
  expect(r3.status).toBe(401)

  // Mark ALL running sessions for this project non-running → still 200, active:null.
  await rawExec(`UPDATE author_sessions SET status='stalled' WHERE project_id=? AND status='running'`, [PROJECT_ID])
  const r4 = await fetch(`${base}/api/trails/author/active?project=${pid}`, { headers: { cookie: adminCookie } })
  expect(r4.status).toBe(200)
  expect((await r4.json()).active).toBeNull()
})

// R1: the Resume banner API. Only sessions with a USABLE checkpoint are listed, and the technical persistence detail kept in
// the persisted stall_reason is never sent to the dashboard.
test("GET /api/trails/author/stalled lists only usable checkpoints, with user-friendly reasons (no raw DB/persistence text)", async () => {
  const now = Date.now()
  const URL1 = "https://example.com/start"
  const cp = JSON.stringify({ traj: [{ action: "navigate", actionValue: URL1, url: URL1, domHash: "h" }], history: ["navigate"], stepIdx: 0, llmCalls: 1, costUsd: 0, lastUrl: URL1 })
  const mk = async (id: string, status: string, checkpoint: string | null, reason: string, trailId: string | null = null) =>
    rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,stall_reason,checkpoint_json,trail_id,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, PROJECT_ID, id, "some long enough objective", URL1, status, reason, checkpoint, trailId, ADMIN_EMAIL, now, now])
  await mk(`auth_banner_older_${ts}`, "stalled", cp, "browser/page problem, run paused: page.evaluate: Target page, context or browser has been closed. Resume to continue from the last checkpoint. [latest checkpoint not saved (save error: SQLITE_BUSY: database is locked); Resume continues from an earlier step]")
  await mk(`auth_banner_corrupt_${ts}`, "stalled", "{not json", "stopped")
  await mk(`auth_banner_wrongshape_${ts}`, "stalled", JSON.stringify({ v: 1, lastUrl: URL1 }), "stopped")
  await mk(`auth_banner_draftonly_${ts}`, "stalled", null, "stopped early", "trail_partial_banner")

  const r = await fetch(`${base}/api/trails/author/stalled?project=${pid}`, { headers: { cookie: adminCookie } })
  expect(r.status).toBe(200)
  const ids = ((await r.json()).sessions as any[]).map((s) => s.id)
  expect(ids).toContain(`auth_banner_older_${ts}`)
  for (const hidden of ["corrupt", "wrongshape", "draftonly"]) expect(ids).not.toContain(`auth_banner_${hidden}_${ts}`)

  const listed = ((await (await fetch(`${base}/api/trails/author/stalled?project=${pid}`, { headers: { cookie: adminCookie } })).json()).sessions as any[]).find((s) => s.id === `auth_banner_older_${ts}`)
  expect(listed.stallReason).toContain("Resume will continue from the last saved progress")
  for (const leak of [/SQLITE/i, /database/i, /save error/i, /\[/, /page\.evaluate/, /Target page/]) expect(listed.stallReason).not.toMatch(leak)
})

test("GET /api/trails/author/:id (dashboard polling) shows a friendly reason for a session whose checkpoint could not be saved", async () => {
  const now = Date.now()
  const id = `auth_banner_failed_${ts}`
  await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,stall_reason,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, PROJECT_ID, id, "some long enough objective", "https://example.com", "failed", "stopped at auth gate [checkpoint not saved (save error: disk full); Resume is unavailable]", ADMIN_EMAIL, now, now])
  const r = await fetch(`${base}/api/trails/author/${id}?project=${pid}`, { headers: { cookie: adminCookie } })
  const body = await r.json()
  expect(body.status).toBe("failed")
  expect(body.stallReason).toMatch(/can't be resumed/)
  expect(body.stallReason).not.toMatch(/disk full|save error|\[/)
})

test("POST /api/trails/author/:id/resume refuses a stalled session whose checkpoint is not usable (409)", async () => {
  const now = Date.now()
  const id = `auth_banner_noresume_${ts}`
  await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,stall_reason,checkpoint_json,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [id, PROJECT_ID, id, "some long enough objective", "https://example.com", "stalled", "stopped", JSON.stringify({ v: 1 }), ADMIN_EMAIL, now, now])
  const r = await fetch(`${base}/api/trails/author/${id}/resume?project=${pid}`, { method: "POST", headers: { cookie: adminCookie } })
  expect(r.status).toBe(409)
  expect((await r.json()).error).toMatch(/no usable checkpoint/)
})

test("GET /api/trails/author/:id never shows resume wording for a FAILED session (restart / stale-heartbeat, no checkpoint)", async () => {
  const now = Date.now()
  for (const [tag, reason] of [["restart", "interrupted by a server restart - please retry"], ["stale", "stale heartbeat \u2014 process may have crashed, please retry"]] as const) {
    const id = `auth_banner_failed_${tag}_${ts}`
    await rawExec(`INSERT INTO author_sessions (id,project_id,name,objective,base_url,status,stall_reason,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, PROJECT_ID, id, "some long enough objective", "https://example.com", "failed", reason, ADMIN_EMAIL, now, now])
    const body = await (await fetch(`${base}/api/trails/author/${id}?project=${pid}`, { headers: { cookie: adminCookie } })).json()
    expect(body.status).toBe("failed")
    expect(body.stallReason).toMatch(/start a new run/i)
    expect(body.stallReason).not.toMatch(/you can resume|resume will continue|resume to continue/i)
    expect(body.stallReason).not.toMatch(/please retry/i)
  }
})

// ── Objective pre-flight (clarification) on BOTH submission routes ───────────────────────────────────────────────────────────
// Every case here stops BEFORE a session exists: 422 = questions returned, nothing created; "passed" is proven by reaching a LATER
// validation (unknown test_case_id -> 400) so no author session (and no browser) is ever started by these tests.
const PF_OBJ = "Log in to PX4, open Projects, select a project and complete the first pending action."
const pfPost = (body: any) => fetch(`${base}/api/trails/author?project=${pid}`, { method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ name: "pf", base_url: "https://example.com", ...body }) })
const sessionCount = async () => Number((await rawClient.execute("SELECT COUNT(*) AS n FROM author_sessions")).rows[0].n)

test("preflight (author route): missing inputs -> 422 with dynamic questions, plan and outcome; NO session is created", async () => {
  const before = await sessionCount()
  const r = await pfPost({ objective: PF_OBJ })
  expect(r.status).toBe(422)
  const d = await r.json()
  expect(d.needsClarification).toBe(true)
  expect(d.questions.map((q: any) => q.key).sort()).toEqual(["credentials", "target"])
  expect(d.questions.find((q: any) => q.key === "credentials").type).toBe("select")
  expect(Array.isArray(d.plan) && d.plan.length > 0).toBe(true)
  expect(d.error).toContain("More information is needed")        // older UI builds still show the questions
  expect(await sessionCount()).toBe(before)
})

test("preflight (author route): credentials options come from THIS project's saved test accounts only", async () => {
  await rawExec(`INSERT INTO test_accounts (id, project_id, name, login_email, password_enc, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`, [`ta_pf_${ts}`, pid, "qa-pf", "qa@test.local", "enc", NOW, NOW])
  await rawExec(`INSERT INTO test_accounts (id, project_id, name, login_email, password_enc, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`, [`ta_pf_o_${ts}`, otherPid, "other-secret-account", "o@test.local", "enc", NOW, NOW])
  const d = await (await pfPost({ objective: PF_OBJ })).json()
  const opts = d.questions.find((q: any) => q.key === "credentials").options.map((o: any) => o.value)
  expect(opts).toEqual(["qa-pf"])
})

test("preflight (author route): answers resubmit as clarifications -> passes pre-flight (reaches a later 400, still no session)", async () => {
  const before = await sessionCount()
  const r = await pfPost({ objective: PF_OBJ, clarifications: { credentials: "qa-pf", target: "Disposable Demo 7" }, test_case_id: "tc_does_not_exist" })
  expect(r.status).toBe(400)
  expect((await r.json()).error).toBe("unknown test case")
  expect(await sessionCount()).toBe(before)
})

test("preflight (author route): a typed secret / non-existent account as the credentials answer does NOT satisfy the question", async () => {
  for (const bad of ["hunter2", "password: abc12345", "123456"]) {
    const r = await pfPost({ objective: PF_OBJ, clarifications: { credentials: bad, target: "Demo 7" }, test_case_id: "tc_does_not_exist" })
    expect(r.status).toBe(422)
  }
})

test("preflight (author route): an objective that already has everything is not questioned", async () => {
  const r = await pfPost({ objective: "Open the invoice named \"INV-1042\" and approve it, then verify the status shows Approved.", test_account: "qa-pf", test_case_id: "tc_does_not_exist" })
  expect(r.status).toBe(400)                                   // went straight past pre-flight to the later check
})

const V1_TOKEN = `kci_pf_${ts}`
const v1Post = (body: any) => fetch(`${base}/api/v1/authored-runs`, { method: "POST", headers: { authorization: `Bearer ${V1_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ project_id: pid, target_url: "https://example.com", ...body }) })

test("preflight (v1 route): same questions, v1 error envelope, 422, no session; answers then pass", async () => {
  await rawExec(`INSERT OR REPLACE INTO extension_tokens (token, email, project_id, created_at, expires_at, revoked) VALUES (?, ?, ?, ?, ?, 0)`, [V1_TOKEN, ADMIN_EMAIL, pid, NOW, NOW + 86400_000])
  const before = await sessionCount()
  const r = await v1Post({ objective: PF_OBJ })
  expect(r.status).toBe(422)
  const d = await r.json()
  expect(d.error.code).toBe("clarification_required")
  expect(d.needs_clarification).toBe(true)
  expect(d.questions.map((q: any) => q.key).sort()).toEqual(["credentials", "target"])
  expect(d.questions.find((q: any) => q.key === "credentials").options.map((o: any) => o.value)).toEqual(["qa-pf"])
  expect(await sessionCount()).toBe(before)
})

test("the clarification UI script and the pages that load it are actually served (a 404 here silently disables the clarification form)", async () => {
  const js = await fetch(`${base}/autosim-clarify.js`)
  expect(js.status).toBe(200)
  expect(js.headers.get("content-type")).toContain("javascript")
  expect(await js.text()).toContain("klavAuthorSubmit")
})

test("GET /api/trails/:id/journey: the recorded journey (executed / skipped / failed + status), project-scoped, 404 without a session", async () => {
  const { trailId } = await crystallize(pid, tinyTrajectory())
  const steps = [
    { idx: 0, op: "navigate", selector: null, value: "https://example.com", url: "https://example.com", rationale: "open", ok: true, outcome: "executed" },
    { idx: 1, op: "click", selector: "#c1", value: null, url: "https://example.com", rationale: "again", ok: false, outcome: "skipped", skipNote: "skipped: already clicked" },
    { idx: 2, op: "click", selector: "#go", value: null, url: "https://example.com", rationale: "go", ok: true },   // legacy step: no `outcome`
  ]
  await rawExec(`INSERT INTO author_sessions (id, project_id, name, objective, base_url, status, steps_json, trail_id, verification_verdict, objective_verified, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [`auth_j_${ts}`, pid, "j", "raw objective", "https://example.com", "crystallized", JSON.stringify(steps), trailId, "green", 1, NOW, NOW])
  const r = await fetch(`${base}/api/trails/${trailId}/journey?project=${pid}`, { headers: { cookie: adminCookie } })
  expect(r.status).toBe(200)
  const j = await r.json()
  expect(j.counts).toEqual({ executed: 2, skipped: 1, failed: 0 })
  expect(j.status).toBe("partial")
  expect(j.steps.map((s: any) => s.outcome)).toEqual(["executed", "skipped", "executed"])
  expect(j.objective).toBe("log in and reach the dashboard")          // the Trail's (scrubbed) intent, not the raw session objective
  expect(j.objective).not.toContain("raw objective")
  // another project cannot read it; unauthenticated is 401; a Trail with no authoring session is 404
  expect((await fetch(`${base}/api/trails/${trailId}/journey?project=${otherPid}`, { headers: { cookie: otherCookie } })).status).toBe(404)
  expect((await fetch(`${base}/api/trails/${trailId}/journey?project=${pid}`)).status).toBe(401)
  const { trailId: bare } = await crystallize(pid, tinyTrajectory())
  expect((await fetch(`${base}/api/trails/${bare}/journey?project=${pid}`, { headers: { cookie: adminCookie } })).status).toBe(404)
})

test("GET /api/trails/walks/:id/progress reports skipped steps (already complete, not repeated) and an uncertain-outcome stop", async () => {
  const { trailId } = await crystallize(pid, tinyTrajectory())
  const mk = async (id: string, summary: any) => rawExec(`INSERT INTO trail_runs (id, trail_id, project_id, trigger, status, started_at, finished_at, summary_json) VALUES (?,?,?,?,?,?,?,?)`, [id, trailId, pid, "manual", "green", NOW, NOW + 1, JSON.stringify(summary)])
  await mk(`walk_sk_${ts}`, { skippedSteps: [{ idx: 1, reason: "already complete" }, { idx: 2, reason: "already complete" }] })
  await mk(`walk_un_${ts}`, { error: "outcome_uncertain", outcomeUncertain: "outcome uncertain: control gone" })
  const get = async (id: string) => (await fetch(`${base}/api/trails/walks/${id}/progress?project=${pid}`, { headers: { cookie: adminCookie } })).json()
  const a = await get(`walk_sk_${ts}`)
  expect(a.skipped).toBe(2)
  expect(a.outcomeUncertain).toBeUndefined()
  const b = await get(`walk_un_${ts}`)
  expect(b.skipped).toBe(0)
  expect(b.outcomeUncertain).toContain("outcome uncertain")
})

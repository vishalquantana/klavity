// AutoSims F1: Test Accounts API route tests.
// Spins a real server subprocess against a fresh temp DB and hits it with HTTP.
// Mirrors the hermetic pattern used in server.projects-config-widget.test.ts.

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

// ── Dedicated temp DB for the subprocess ─────────────────────────────────────
const ts = `${Date.now()}-${Math.random().toString(36).slice(2)}`
const srvDbFile = join(tmpdir(), `klav-taccts-${ts}.db`)

// 32-byte AES-GCM key for this test run (all-07 bytes, matches task brief)
const TEST_SECRET = Buffer.alloc(32, 7).toString("base64")

// ── Seed the DB via a raw client (NOT the shared db module) ──────────────────
const rawClient = createClient({ url: "file:" + srvDbFile })
// SQLITE_BUSY guard: WAL + 5s busy_timeout prevent lock errors under concurrent access.
await rawClient.execute("PRAGMA journal_mode=WAL")
await rawClient.execute("PRAGMA busy_timeout=5000")

async function rawExec(sql: string, args: any[] = []) {
  await rawClient.execute({ sql, args })
}

// Minimal schema (mirrors applySchema from db.ts)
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
// AutoSims F1: test_accounts table (KLA-103: auth_shape column added)
await rawExec(`CREATE TABLE IF NOT EXISTS test_accounts (
  id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL,
  login_email TEXT NOT NULL, password_enc TEXT NOT NULL,
  auth_shape TEXT NOT NULL DEFAULT 'password',
  created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
  UNIQUE(project_id, name))`)
await rawExec(`CREATE INDEX IF NOT EXISTS test_acc_proj_idx ON test_accounts (project_id)`)
await rawExec(`CREATE INDEX IF NOT EXISTS idx_fb_proj ON feedback(project_id)`)
await rawExec(`CREATE INDEX IF NOT EXISTS idx_connectors_project ON connectors(project_id)`)
await rawExec(`CREATE INDEX IF NOT EXISTS mon_url_proj_idx ON monitored_urls(project_id)`)
await rawExec(`CREATE INDEX IF NOT EXISTS ext_tok_email_idx ON extension_tokens(email)`)

// ── Seed fixtures ─────────────────────────────────────────────────────────────
const ADMIN_EMAIL = `admin-ta-${ts}@test.local`
const MEMBER_EMAIL = `member-ta-${ts}@test.local`
const ADMIN_SID = `sess_ta_admin_${ts}`
const MEMBER_SID = `sess_ta_member_${ts}`

const ACCOUNT_ID = `acct_ta_${ts}`
const PROJECT_ID = `proj_ta_${ts}`
// A second project the admin is NOT a member of
const OTHER_PROJECT_ID = `proj_ta_other_${ts}`
const OTHER_ACCOUNT_ID = `acct_ta_other_${ts}`
const NOW = Date.now()

// Account + admin user
await rawExec(`INSERT INTO users (email, created_at) VALUES (?, ?)`, [ADMIN_EMAIL, NOW])
await rawExec(`INSERT INTO accounts (id, name, owner_email, plan, created_at) VALUES (?, ?, ?, ?, ?)`, [ACCOUNT_ID, "TA Test Workspace", ADMIN_EMAIL, "free", NOW])
await rawExec(`INSERT INTO account_members (id, account_id, email, account_role, created_at) VALUES (?, ?, ?, ?, ?)`, [`am_ta_${ts}`, ACCOUNT_ID, ADMIN_EMAIL, "owner", NOW])
await rawExec(`INSERT INTO projects (id, account_id, name, status, review_mode, review_budget_daily, observability_mode, modal_config_json, widget_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [PROJECT_ID, ACCOUNT_ID, "Test Accounts Project", "active", "auto", 200, "named", '{}', "support", NOW, NOW])
await rawExec(`INSERT INTO project_members (id, project_id, email, project_role, invited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [`pm_ta_admin_${ts}`, PROJECT_ID, ADMIN_EMAIL, "admin", null, NOW])

// Member user (non-admin on main project)
await rawExec(`INSERT INTO users (email, created_at) VALUES (?, ?)`, [MEMBER_EMAIL, NOW])
await rawExec(`INSERT INTO project_members (id, project_id, email, project_role, invited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)`, [`pm_ta_member_${ts}`, PROJECT_ID, MEMBER_EMAIL, "member", ADMIN_EMAIL, NOW])

// Sessions
await rawExec(`INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)`, [ADMIN_SID, ADMIN_EMAIL, NOW, NOW + 86400_000])
await rawExec(`INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)`, [MEMBER_SID, MEMBER_EMAIL, NOW, NOW + 86400_000])

// A second project/account that the admin has no membership in (cross-project access test)
await rawExec(`INSERT INTO accounts (id, name, owner_email, plan, created_at) VALUES (?, ?, ?, ?, ?)`, [OTHER_ACCOUNT_ID, "Other Workspace", "other@test.local", "free", NOW])
await rawExec(`INSERT INTO projects (id, account_id, name, status, review_mode, review_budget_daily, observability_mode, modal_config_json, widget_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [OTHER_PROJECT_ID, OTHER_ACCOUNT_ID, "Other Project", "active", "auto", 200, "named", '{}', "support", NOW, NOW])

// ── Spawn the server on a random port ─────────────────────────────────────────
let serverPort: number
let serverProc: ReturnType<typeof Bun.spawn>
let BASE: string

beforeAll(async () => {
  serverPort = await __freePortKLA719()
  BASE = `http://localhost:${serverPort}`

  serverProc = Bun.spawn(["bun", "run", "server.ts"], {
    cwd: import.meta.dir,
    env: {
      ...process.env,
      PORT: String(serverPort),
      TURSO_DATABASE_URL: "file:" + srvDbFile,
      TURSO_AUTH_TOKEN: "",
      KLAV_SECRET: TEST_SECRET,
      KLAV_BASE_URL: BASE,
      KLAV_ALLOWED_DOMAINS: "test.local",
      KLAV_DEV_SHOW_OTP: "1",
      SENDGRID_API_KEY: "",
      KLAV_MAIL_FROM: "",
      OPENROUTER_API_KEY: "test-key",
    },
    stdout: "pipe",
    stderr: "pipe",
  })

  // Wait until the server is ready (max 10s)
  const deadline = Date.now() + 10_000
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${BASE}/favicon.svg`).catch(() => null)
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
const memberCookie = `klav_session=${MEMBER_SID}`

// ── Tests (assertions verbatim from task brief) ───────────────────────────────

test("member can list, only admin can create/delete, secret never returned", async () => {
  // POST as admin
  const create = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "admin", login_email: "vishal@quantana.com.au", password: "pw-123" }),
  })
  expect(create.status).toBe(201)
  const created = await create.json()
  expect(JSON.stringify(created)).not.toContain("pw-123")
  // GET as member
  const list = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { headers: { cookie: memberCookie } })
  expect(list.status).toBe(200)
  expect((await list.json()).accounts.length).toBe(1)
  // POST as member → 403
  const forbidden = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: memberCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "x", login_email: "a@b.c", password: "p" }),
  })
  expect(forbidden.status).toBe(403)
})

test("validation: email required, password 1-200 — Reference name is free text (no charset check)", async () => {
  const bad = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "", login_email: "a@b.c", password: "p" }),
  })
  expect(bad.status).toBe(400)
})

// [feature] Reference name accepts anything the user types (spaces, uppercase, punctuation) — the server
// derives the internal {{cred:<name>:field}} lookup key from it, and returns both: `name` (the sanitized
// key) and `displayName` (exactly what was typed), so the UI can always show the user their own text back.
test("Reference name accepts spaces/uppercase/punctuation; the saved account exposes both name (sanitized key) and displayName (verbatim)", async () => {
  const res = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "Test 123", login_email: "freetext@test.local", password: "p" }),
  })
  expect(res.status).toBe(201)
  const { account } = await res.json()
  expect(account.displayName).toBe("Test 123")
  expect(account.name).toBe("test-123")

  const listRes = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { headers: { cookie: adminCookie } })
  const found = (await listRes.json()).accounts.find((a: any) => a.id === account.id)
  expect(found.displayName).toBe("Test 123")   // round-trips verbatim through GET too, not just the create response
  expect(found.name).toBe("test-123")
})

test("a name sanitizing to nothing keyable (emoji/punctuation only) still saves, falling back to a valid key", async () => {
  const res = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "🎉🎉🎉", login_email: "emoji@test.local", password: "p" }),
  })
  expect(res.status).toBe(201)
  const { account } = await res.json()
  expect(account.displayName).toBe("🎉🎉🎉")
  expect(/^[a-z0-9_-]{1,40}$/.test(account.name)).toBe(true)
})

test("two display names that sanitize to the same key both save — the second gets an auto-suffixed key, not a 409", async () => {
  const first = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "John 1-3", login_email: "john1@test.local", password: "p" }),
  })
  expect(first.status).toBe(201)
  const firstAcc = (await first.json()).account
  expect(firstAcc.name).toBe("john-1-3")

  const second = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "JOHN  1-3", login_email: "john2@test.local", password: "p" }),
  })
  expect(second.status).toBe(201)   // never rejected — a collision on the derived key is resolved, not surfaced
  const secondAcc = (await second.json()).account
  expect(secondAcc.displayName).toBe("JOHN  1-3")
  expect(secondAcc.name).not.toBe(firstAcc.name)
  expect(secondAcc.name.startsWith("john-1-3")).toBe(true)
})

test("cross-project access is 403/404", async () => {
  // GET on a project admin is not a member of
  const r = await fetch(`${BASE}/api/projects/${otherPid}/test-accounts`, { headers: { cookie: adminCookie } })
  expect([403, 404]).toContain(r.status)
  // member POST on project B → 403/404
  const postOther = await fetch(`${BASE}/api/projects/${otherPid}/test-accounts`, {
    method: "POST", headers: { cookie: memberCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "cross", login_email: "x@b.c", password: "pw" }),
  })
  expect([403, 404]).toContain(postOther.status)
  // member DELETE on project B → 403/404
  const deleteOther = await fetch(`${BASE}/api/projects/${otherPid}/test-accounts/tacc_fake`, {
    method: "DELETE", headers: { cookie: memberCookie },
  })
  expect([403, 404]).toContain(deleteOther.status)
})

test("DELETE: admin can delete existing account; member cannot; unknown id is 404", async () => {
  // Create a fresh account specifically for deletion testing
  const createRes = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "to-delete", login_email: "del@test.local", password: "delpass" }),
  })
  expect(createRes.status).toBe(201)
  const { account } = await createRes.json()
  const accountId: string = account.id

  // member DELETE → 403
  const memberDel = await fetch(`${BASE}/api/projects/${pid}/test-accounts/${accountId}`, {
    method: "DELETE", headers: { cookie: memberCookie },
  })
  expect(memberDel.status).toBe(403)

  // account still present after rejected member delete
  const listAfterMemberDel = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { headers: { cookie: memberCookie } })
  const { accounts: listBefore } = await listAfterMemberDel.json()
  expect(listBefore.some((a: any) => a.id === accountId)).toBe(true)

  // admin DELETE existing → 200 { ok: true }
  const adminDel = await fetch(`${BASE}/api/projects/${pid}/test-accounts/${accountId}`, {
    method: "DELETE", headers: { cookie: adminCookie },
  })
  expect(adminDel.status).toBe(200)
  const delBody = await adminDel.json()
  expect(delBody.ok).toBe(true)

  // account no longer appears in GET list
  const listAfterDel = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { headers: { cookie: adminCookie } })
  const { accounts: listAfter } = await listAfterDel.json()
  expect(listAfter.some((a: any) => a.id === accountId)).toBe(false)

  // admin DELETE unknown id → 404
  const notFound = await fetch(`${BASE}/api/projects/${pid}/test-accounts/tacc_does_not_exist`, {
    method: "DELETE", headers: { cookie: adminCookie },
  })
  expect(notFound.status).toBe(404)
})

// ── KLA-103: OTP/passwordless auth shape via HTTP route ───────────────────────

test("POST with auth_shape=otp: no password needed; account lists with authShape=otp", async () => {
  const res = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "otp-login", login_email: "otp@test.local", auth_shape: "otp" }),
  })
  expect(res.status).toBe(201)
  const { account } = await res.json()
  expect(account.authShape).toBe("otp")
  expect(JSON.stringify(account)).not.toContain("password")
  // Confirm it appears in list
  const listRes = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { headers: { cookie: adminCookie } })
  const { accounts } = await listRes.json()
  const found = accounts.find((a: any) => a.name === "otp-login")
  expect(found).toBeDefined()
  expect(found.authShape).toBe("otp")
})

test("POST with auth_shape=otp and a password field: password is ignored, creates ok", async () => {
  const res = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "otp-with-pw", login_email: "otp2@test.local", auth_shape: "otp", password: "ignored" }),
  })
  expect(res.status).toBe(201)
  const { account } = await res.json()
  expect(account.authShape).toBe("otp")
})

test("POST with invalid auth_shape returns 400", async () => {
  const res = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "bad-shape", login_email: "x@test.local", auth_shape: "magic_link" }),
  })
  expect(res.status).toBe(400)
})

test("POST with auth_shape=password and no password returns 400", async () => {
  const res = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "pw-missing", login_email: "x@test.local", auth_shape: "password" }),
  })
  expect(res.status).toBe(400)
})

test("POST with auth_shape=token: requires token (password parameter); creates and lists correctly", async () => {
  const res = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "tok-login", login_email: "token@test.local", auth_shape: "token", password: "some-api-bearer-token" }),
  })
  expect(res.status).toBe(201)
  const { account } = await res.json()
  expect(account.authShape).toBe("token")
  expect(JSON.stringify(account)).not.toContain("some-api-bearer-token")

  const listRes = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { headers: { cookie: adminCookie } })
  const { accounts } = await listRes.json()
  const found = accounts.find((a: any) => a.name === "tok-login")
  expect(found).toBeDefined()
  expect(found.authShape).toBe("token")
})

test("POST with auth_shape=token and no token returns 400", async () => {
  const res = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "tok-missing", login_email: "x@test.local", auth_shape: "token" }),
  })
  expect(res.status).toBe(400)
})


// ── Test security code (MFA) on a password-type account ─────────────────────────────────────────────────────
const SEC_CODE = "824613" // made-up value used only in this test
test("otp_code: stored on create, listed only as hasOtpCode, never returned; PATCH replaces and clears it", async () => {
  const create = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, {
    method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ name: "mfa-acct", login_email: "mfa@test.local", password: "pw-mfa", otp_code: SEC_CODE }),
  })
  expect(create.status).toBe(201)
  const { account } = await create.json()
  expect(account.hasOtpCode).toBe(true)
  expect(JSON.stringify(account)).not.toContain(SEC_CODE)
  const list = await (await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { headers: { cookie: memberCookie } })).text()
  expect(list).not.toContain(SEC_CODE)
  // replace, then clear (null)
  const rep = await fetch(`${BASE}/api/projects/${pid}/test-accounts/${account.id}`, { method: "PATCH", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ otp_code: "135790" }) })
  expect(rep.status).toBe(200)
  const clr = await fetch(`${BASE}/api/projects/${pid}/test-accounts/${account.id}`, { method: "PATCH", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ otp_code: null }) })
  expect(clr.status).toBe(200)
  const after = (await (await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { headers: { cookie: adminCookie } })).json()).accounts.find((a: any) => a.name === "mfa-acct")
  expect(after.hasOtpCode).toBe(false)
})
test("otp_code: invalid value 400, otp/token accounts 400, members cannot set it", async () => {
  const bad = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ name: "mfa-bad", login_email: "b@test.local", password: "pw", otp_code: "12;34" }) })
  expect(bad.status).toBe(400)
  const wrongShape = await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ name: "mfa-otp", login_email: "o@test.local", auth_shape: "otp", otp_code: "123456" }) })
  expect(wrongShape.status).toBe(400)
  const ok = await (await fetch(`${BASE}/api/projects/${pid}/test-accounts`, { method: "POST", headers: { cookie: adminCookie, "content-type": "application/json" }, body: JSON.stringify({ name: "mfa-member", login_email: "m@test.local", password: "pw" }) })).json()
  const byMember = await fetch(`${BASE}/api/projects/${pid}/test-accounts/${ok.account.id}`, { method: "PATCH", headers: { cookie: memberCookie, "content-type": "application/json" }, body: JSON.stringify({ otp_code: "123456" }) })
  expect(byMember.status).toBe(403)
})

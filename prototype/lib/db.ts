// Turso / libSQL access: users, email-OTP login, sessions, accounts, projects, memberships.
import { createClient, type Client } from "@libsql/client"
import { usableCheckpointFromJson, isNewerUsableCheckpoint } from "./author-checkpoint"
import { insightsFromTraits, type Trait, type TraitKind, type TraitStatus, type TraitEventRow } from "./provenance"
import { encryptSecret, sha256hex } from "./crypto"
import type { SanitizedAttr } from "./attr"
import type { ParsedLine } from "./transcript-parse"
import { sanitizeLabelRules, type LabelRule } from "./label-rules"
import { snapshotStatements } from "./deleted-tickets"
import { readCacheEnabled, withReadCache } from "./read-cache"
import { normalizeReferer, coarsenUa } from "./shortlinks"
import { BASELINE_QA_SIM, BASELINE_QA_SOURCE, baselineQaId } from "./baseline-qa"
import { normalizePersonaKind, parseValidations, canonicalValidations, VALIDATIONS_VERSION, QA_RULES, type PersonaKind, type PersonaValidations } from "./sim-validations"

const url = process.env.TURSO_DATABASE_URL
const authToken = process.env.TURSO_AUTH_TOKEN

// Slow-query instrumentation. Turso/SQLite has no slow-query log, so we wrap the libSQL client's
// execute() once — any query slower than KLAV_SLOW_QUERY_MS (default 200ms) is console.warn'd with the
// SQL + duration (surfaces in prod journalctl). Wall-clock captures network RTT to remote Turso, which is
// the cost that actually dominates hot paths. Args are deliberately NOT logged (avoid PII/emails/tokens).
const SLOW_QUERY_MS = Number(process.env.KLAV_SLOW_QUERY_MS) || 200

// KD-2878: a dropped connection to remote Turso ("The socket connection was closed unexpectedly", ECONNRESET,
// "fetch failed"…) is almost always a one-off network blip. It used to fail the whole request — on a page load
// that surfaced as Bun's raw error page. Retry ONCE, but only for READ statements: a write whose socket dropped
// may already have been applied, so repeating it could duplicate it.
const TRANSIENT_DB_ERROR = /socket connection was closed|ECONNRESET|ECONNREFUSED|EPIPE|ETIMEDOUT|fetch failed|network (?:error|connection was lost)|connection (?:reset|closed)|other side closed|UND_ERR_SOCKET/i
export function isTransientDbError(e: unknown): boolean {
  const err = e as any
  const parts = [err?.message, err?.code, err?.cause?.message, err?.cause?.code].filter(Boolean).map(String)
  return parts.some((p) => TRANSIENT_DB_ERROR.test(p))
}
export function isReadOnlySql(sql: unknown): boolean {
  const s = String(sql || "").replace(/^\s*(?:--[^\n]*\n|\/\*[\s\S]*?\*\/|\s)*/, "").toUpperCase()
  if (s.startsWith("SELECT") || s.startsWith("PRAGMA") || s.startsWith("EXPLAIN")) return true
  // WITH … SELECT (a CTE that ends in a read); a CTE feeding INSERT/UPDATE/DELETE is a write.
  return s.startsWith("WITH") && !/\b(INSERT|UPDATE|DELETE|REPLACE)\b/.test(s)
}
const DB_RETRY_DELAY_MS = 150

export function instrumentClient(c: Client): Client {
  const orig = c.execute.bind(c)
  ;(c as any).execute = async (stmt: any, ...rest: any[]) => {
    const t0 = performance.now()
    try {
      try {
        return await orig(stmt, ...rest)
      } catch (e) {
        const sql = typeof stmt === "string" ? stmt : stmt?.sql
        if (!isTransientDbError(e) || !isReadOnlySql(sql)) throw e
        console.warn(`[db-retry] ${String((e as any)?.message || e).slice(0, 120)} — retrying read once`)
        await new Promise((r) => setTimeout(r, DB_RETRY_DELAY_MS))
        return await orig(stmt, ...rest)
      }
    } finally {
      const ms = performance.now() - t0
      if (ms >= SLOW_QUERY_MS) {
        const sql = typeof stmt === "string" ? stmt : stmt?.sql
        console.warn(`[slow-query] ${ms.toFixed(0)}ms  ${String(sql || "").replace(/\s+/g, " ").trim().slice(0, 300)}`)
      }
    }
  }
  return c
}
// KD-3279: session/role/project lookups are answered from memory between writes (see lib/read-cache.ts).
const openClient = (u: string, token?: string): Client => {
  const c = instrumentClient(createClient({ url: u, authToken: token }))
  return readCacheEnabled(u) ? withReadCache(c) : c
}
export let db: Client | null = url ? openClient(url, authToken) : null

const accountAttributionColumns: Array<[string, string]> = [
  ["first_source", "TEXT"],
  ["first_medium", "TEXT"],
  ["first_campaign", "TEXT"],
  ["first_referrer", "TEXT"],
  ["anon_id", "TEXT"],
]

const accountBillingColumns: Array<[string, string]> = [
  ["stripe_customer_id", "TEXT"],
  ["stripe_subscription_id", "TEXT"],
  ["billing_status", "TEXT"],
  ["billing_interval", "TEXT"],
  ["billing_current_period_end", "INTEGER"],
  ["billing_cancel_at_period_end", "INTEGER NOT NULL DEFAULT 0"],
  ["billing_updated_at", "INTEGER"],
]

// Test-only: re-point the shared client at a specific DB file. All test files run in ONE
// Bun process with a shared module registry, so `db` is created exactly once at first import
// (capturing whichever file imported it first). Without this, every DB-backed test file would
// collide on that single DB. Each test file calls reconnectDb(its own file:) in a beforeAll so
// its tests run against an isolated database. Never called in production.
export function reconnectDb(dbUrl: string, token?: string): Client {
  db = openClient(dbUrl, token)
  void tuneFileDb(db, dbUrl)
  return db
}

// For file:-backed libSQL (tests, local), make concurrent writers WAIT on the write lock instead
// of throwing `SQLITE_BUSY: database is locked`, and use WAL so readers never block writers. The
// test harness has a spawned server AND the test's rawClient writing the SAME file concurrently;
// under CI contention SQLite returns BUSY without this. No-op on remote Turso (libsql:// / https://).
export async function tuneFileDb(c: Client, dbUrl?: string | null): Promise<void> {
  if (!dbUrl || !dbUrl.startsWith("file:")) return
  await c.execute("PRAGMA journal_mode=WAL").catch(() => {})
  await c.execute("PRAGMA busy_timeout=5000").catch(() => {})
}

export async function initDb() {
  if (!db) { console.warn("⚠  No TURSO_DATABASE_URL — login is disabled."); return }
  await tuneFileDb(db, url)
  await applySchema(db)
  await migrateV2(db)
  // submission_keys.attempt_token was added after the table first shipped in an earlier build; CREATE TABLE IF NOT EXISTS cannot add a column
  // to a table that already exists, so a database that ran that build is upgraded here (idempotent; fresh databases already have it).
  if (!(await columnExists(db, "submission_keys", "attempt_token")))
    await db.execute("ALTER TABLE submission_keys ADD COLUMN attempt_token TEXT").catch((e) => console.warn("submission_keys.attempt_token ALTER skipped:", e?.message || e))
  // additive (idempotent): accounts.domain — added after the P2 migration, so existing prod
  // accounts need it ALTERed in; fresh DBs already have it from the accounts CREATE above.
  if (!(await columnExists(db, "accounts", "domain"))) {
    await db.execute("ALTER TABLE accounts ADD COLUMN domain TEXT").catch((e) => console.warn("accounts.domain ALTER skipped:", e?.message || e))
  }
  // Batch-check these 3 additive columns before ALTERing (avoids 3 round-trips on established DBs).
  const _initCols = await loadTableColumns(db, ["projects", "accounts", "test_accounts"])
  if (!_initCols.get("projects")?.has("modal_config_json"))
    await db!.execute("ALTER TABLE projects ADD COLUMN modal_config_json TEXT DEFAULT '{}'").catch((e: any) => console.warn("projects.modal_config_json ALTER skipped:", e?.message || e))
  if (!_initCols.get("projects")?.has("autosim_auth_status"))
    await db!.execute("ALTER TABLE projects ADD COLUMN autosim_auth_status TEXT NOT NULL DEFAULT 'unregistered'").catch((e: any) => console.warn("projects.autosim_auth_status ALTER skipped:", e?.message || e))
  if (!_initCols.get("accounts")?.has("plan"))
    await db!.execute("ALTER TABLE accounts ADD COLUMN plan TEXT NOT NULL DEFAULT 'free'").catch((e: any) => console.warn("accounts.plan ALTER skipped:", e?.message || e))
  // KLA-297: explicit onboarding-completed flag (ms epoch). Replaces inferring "has been through
  // setup" from the OPTIONAL accounts.domain field.
  if (!_initCols.get("accounts")?.has("onboarded_at"))
    await db!.execute("ALTER TABLE accounts ADD COLUMN onboarded_at INTEGER").catch((e: any) => console.warn("accounts.onboarded_at ALTER skipped:", e?.message || e))
  for (const [col, def] of accountBillingColumns) {
    if (!_initCols.get("accounts")?.has(col))
      await db!.execute(`ALTER TABLE accounts ADD COLUMN ${col} ${def}`).catch((e: any) => console.warn(`accounts.${col} ALTER skipped:`, e?.message || e))
  }
  for (const [col, def] of accountAttributionColumns) {
    if (!_initCols.get("accounts")?.has(col))
      await db!.execute(`ALTER TABLE accounts ADD COLUMN ${col} ${def}`).catch((e: any) => console.warn(`accounts.${col} ALTER skipped:`, e?.message || e))
  }
  // KLA-103: add auth_shape to test_accounts for OTP/passwordless support (existing rows get default 'password').
  if (!_initCols.get("test_accounts")?.has("auth_shape"))
    await db!.execute("ALTER TABLE test_accounts ADD COLUMN auth_shape TEXT NOT NULL DEFAULT 'password'").catch((e: any) => console.warn("test_accounts.auth_shape ALTER skipped:", e?.message || e))
  // KLAVITYKLA-9 security fix: DNS-TXT domain-ownership proof for SSO. Columns are added NULL,
  // so every PRE-EXISTING config is treated as UNVERIFIED and cannot be used to log in until its
  // owner proves the domain. That is deliberate — those rows were accepted without any check.
  for (const [col, def] of [["domain_verify_token", "TEXT"], ["domain_verified_at", "INTEGER"]]) {
    if (!(await columnExists(db, "account_oidc_configs", col)))
      await db!.execute(`ALTER TABLE account_oidc_configs ADD COLUMN ${col} ${def}`).catch((e: any) => console.warn(`account_oidc_configs.${col} ALTER skipped:`, e?.message || e))
  }
  await migrateConnectorsPlane(db)
  await migrateConnectorsPlanePersonal(db)
  await backfillTriageV1(db)
  await backfillTrailStatus(db)
  await backfillOnboardedAt(db)
  await sweepOrphanedWalks(db)
  await sweepOrphanedAuthorSessions(db)
  // KLAVITY CREDITS: seed the action-cost config table from code defaults (idempotent; only fills
  // missing rows). Lazy fallback exists in reserveCredits, but seeding at boot keeps the table
  // browsable/editable centrally.
  await seedCreditActionCosts().catch(() => {})
  console.log("✓ Turso connected, schema ready")
}

// applySchema + migrateV2 take an explicit client so they can run against a LOCAL libsql
// file (file:…) or :memory: DB in tests — no production Turso needed for migration verification.
export async function applySchema(c: Client) {
  const stmts = [
    `CREATE TABLE IF NOT EXISTS users (email TEXT PRIMARY KEY, name TEXT, created_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS login_otps (email TEXT NOT NULL, code TEXT NOT NULL, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)`,
    `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, email TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS memberships (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, email TEXT NOT NULL, role TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(workspace_id, email))`,
    `CREATE TABLE IF NOT EXISTS integrations (
       scope TEXT NOT NULL,            -- 'workspace' | 'user'
       owner_id TEXT NOT NULL,         -- workspace_id or email
       integration TEXT NOT NULL,      -- 'plane' | 'jira' | ...
       config_json TEXT NOT NULL,      -- non-secret fields + encrypted token
       updated_at INTEGER NOT NULL,
       PRIMARY KEY (scope, owner_id)
     )`,
    // CANONICAL personas shape (§2.2, project-scoped). This is the single source of truth.
    // On a FRESH install this creates the project-scoped table directly (no workspace_id), so
    // migrateV2's rename guard (columnExists personas.workspace_id) is FALSE → no junk personas_v1.
    // On an EXISTING prod DB the live workspace_id-shaped `personas` already exists, so this
    // CREATE … IF NOT EXISTS no-ops and migrateV2 renames it to personas_v1, then re-creates this shape.
    `CREATE TABLE IF NOT EXISTS personas (
       id TEXT PRIMARY KEY,             -- sim_<uuid>
       project_id TEXT NOT NULL,
       source_transcript_id TEXT,
       name TEXT NOT NULL,
       role TEXT,
       type TEXT NOT NULL DEFAULT 'client',
       initials TEXT,
       accent TEXT,
       summary TEXT,
       insights_json TEXT,
       avatar TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
    // NOTE: persona_proj_idx is created in migrateV2 (after any v1→personas_v1 rename), not here:
    // on an EXISTING prod DB this CREATE TABLE no-ops over the live workspace_id-shaped `personas`,
    // so a project_id index here would fail until migrateV2 swaps in the canonical table.

    // ── Sims-dashboard P0 (additive): durable ledger for screenshots + feedback + activity feed ──
    // Rows carry a denormalized project_id string ('proj_'+workspaceId); no FK, projects table lands in P2.
    `CREATE TABLE IF NOT EXISTS screenshots (
       id TEXT PRIMARY KEY,
       project_id TEXT,
       s3_key TEXT NOT NULL,
       bucket TEXT NOT NULL,
       content_type TEXT NOT NULL,
       acl TEXT NOT NULL DEFAULT 'private',
       bytes INTEGER,
       owner_email TEXT,
       expires_at INTEGER,
       created_at INTEGER NOT NULL
     )`,
    `CREATE TABLE IF NOT EXISTS feedback (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       sim_id TEXT,
       actor_email TEXT,
       url_host TEXT,
       url_path TEXT,
       observation TEXT,
       sentiment TEXT,
       severity TEXT,
       screenshot_id TEXT,
       suggested_bug_json TEXT,
       cited_trait_ids_json TEXT,
       source_quote TEXT,
       source_transcript_id TEXT,
       source_date INTEGER,
       plane_issue_key TEXT,
       plane_issue_url TEXT,
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS fb_proj_idx ON feedback (project_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS fb_sim_idx ON feedback (sim_id, created_at)`,
    // Partial index for the "Tickets filed" count — only rows that reached the tracker, so the
    // dashboardCounts tickets COUNT is an index range-scan over a small subset, not the full table.
    `CREATE INDEX IF NOT EXISTS fb_proj_plane_idx ON feedback (project_id) WHERE plane_issue_key IS NOT NULL`,
    // #722 (P2.1): the status-filtered composite index fb_proj_status_idx is created in the MIGRATION path
    // (after the `status` column is added via ALTER) — the base feedback table has no `status` column, so
    // referencing it here in the initial schema batch would fail on a fresh DB. See ensureSchema below.
    `CREATE TABLE IF NOT EXISTS activity_events (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       type TEXT NOT NULL,
       actor_email TEXT,
       sim_id TEXT,
       url_host TEXT,
       url_path TEXT,
       feedback_id TEXT,
       screenshot_id TEXT,
       meta_json TEXT,
       created_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS evt_proj_idx ON activity_events (project_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS evt_actor_idx ON activity_events (project_id, actor_email, created_at)`,
    // KD-221: in-app notifications (top-bar bell) — one row per recipient per ticket update.
    `CREATE TABLE IF NOT EXISTS notifications (
       id TEXT PRIMARY KEY,
       recipient_email TEXT NOT NULL,
       project_id TEXT NOT NULL,
       feedback_id TEXT,
       type TEXT NOT NULL,
       actor_email TEXT,
       meta_json TEXT,
       created_at INTEGER NOT NULL,
       read_at INTEGER
    )`,
    `CREATE INDEX IF NOT EXISTS notif_recipient_idx ON notifications (recipient_email, created_at)`,
    // #722 (P1): per-ticket timeline — ticketActivityTimeline runs
    // `WHERE project_id=? AND feedback_id=? ORDER BY created_at ASC, id ASC`. No index covered feedback_id,
    // so every ticket-open scanned the whole (high-write) project event partition. This composite turns it
    // into an O(events-for-this-ticket) range-scan already ordered by created_at.
    `CREATE INDEX IF NOT EXISTS evt_proj_fb_idx ON activity_events (project_id, feedback_id, created_at)`,
    // GTM funnel — KLAVITYKLA-327: check_started → check_completed → lead_captured → app_connected → continuous_enabled
    `CREATE TABLE IF NOT EXISTS funnel_events (
       id TEXT PRIMARY KEY,
       event TEXT NOT NULL,
       anon_id TEXT,
       email TEXT,
       account_id TEXT,
       source TEXT,
       medium TEXT,
       campaign TEXT,
       referrer TEXT,
       url TEXT,
       props_json TEXT,
       created_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS fe_event_idx ON funnel_events (event, created_at)`,
    `CREATE INDEX IF NOT EXISTS fe_anon_idx ON funnel_events (anon_id)`,
    `CREATE INDEX IF NOT EXISTS fe_email_idx ON funnel_events (email)`,
    `CREATE TABLE IF NOT EXISTS ticket_comments (
       id TEXT PRIMARY KEY,
       feedback_id TEXT NOT NULL,
       author TEXT,
       body TEXT NOT NULL,
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS ticket_comments_feedback_idx ON ticket_comments (feedback_id, created_at)`,
    // ── A.8 occurrence receipts (additive): each deduped repeat-report keeps its OWN verbatim
    // description, screenshot, and date instead of being discarded on the dedup counter-bump.
    // Attached to the cluster head feedback row (feedback_id). Powers the per-ticket occurrence
    // timeline ("Jun 10: 'checkout button does nothing' · Jul 3: 'STILL can't check out'").
    `CREATE TABLE IF NOT EXISTS feedback_occurrences (
       id TEXT PRIMARY KEY,
       feedback_id TEXT NOT NULL,
       project_id TEXT NOT NULL,
       seen_at INTEGER NOT NULL,
       observation TEXT,
       screenshot_id TEXT,
       source_quote TEXT,
       reporter_email TEXT,
       created_at INTEGER NOT NULL,
       evidence_json TEXT
     )`,
    `CREATE INDEX IF NOT EXISTS feedback_occ_idx ON feedback_occurrences (feedback_id, seen_at)`,
    // ── A.10 dedup override memory (additive): records human merge/split decisions so intake
    // dedup honours the operator instead of re-collapsing (or re-splitting) a pair automatically.
    // A "split" row records that feedback a and feedback b are DISTINCT issues (never re-merge);
    // stored order-independently by consulting both (a,b) and (b,a) at intake. Best-effort — a
    // missing/failed row degrades to the pre-A.10 automatic behaviour, never blocks intake.
    `CREATE TABLE IF NOT EXISTS dedup_exclusions (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       feedback_a TEXT NOT NULL,
       feedback_b TEXT NOT NULL,
       reason TEXT,
       created_by TEXT,
       created_at INTEGER NOT NULL,
       UNIQUE(project_id, feedback_a, feedback_b)
     )`,
    `CREATE INDEX IF NOT EXISTS dedup_excl_idx ON dedup_exclusions (project_id)`,
    `CREATE TABLE IF NOT EXISTS ticket_assignment_invites (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       email TEXT NOT NULL,
       invited_by TEXT,
       feedback_id TEXT,
       status TEXT NOT NULL DEFAULT 'pending',
       created_at INTEGER NOT NULL,
       last_sent_at INTEGER,
       accepted_at INTEGER,
       UNIQUE(project_id, email)
     )`,
    `CREATE INDEX IF NOT EXISTS ticket_assignment_invites_email_idx ON ticket_assignment_invites (email, status)`,
    `CREATE INDEX IF NOT EXISTS ticket_assignment_invites_project_idx ON ticket_assignment_invites (project_id, status)`,

    // ── Sims-dashboard P2 (additive): company → projects → Sims model. ──
    // schema_meta gates the one-time, idempotent v2 migration (see migrateV2).
    `CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT)`,
    // COMPANY (was workspaces; accounts.id REUSES old workspace id — no re-login, no integrations rewrite).
    `CREATE TABLE IF NOT EXISTS accounts (
       id TEXT PRIMARY KEY, name TEXT NOT NULL, owner_email TEXT NOT NULL, domain TEXT,
       plan TEXT NOT NULL DEFAULT 'free',
       stripe_customer_id TEXT,
       stripe_subscription_id TEXT,
       billing_status TEXT,
       billing_interval TEXT,
       billing_current_period_end INTEGER,
       billing_cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
       billing_updated_at INTEGER,
       created_at INTEGER NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS account_members (
       id TEXT PRIMARY KEY, account_id TEXT NOT NULL, email TEXT NOT NULL,
       account_role TEXT NOT NULL,           -- 'owner' | 'admin' | 'member'
       created_at INTEGER NOT NULL, UNIQUE(account_id, email))`,
    `CREATE INDEX IF NOT EXISTS acct_mem_email_idx ON account_members (email)`,
    // PROJECTS — first project id is DETERMINISTIC: 'proj_'||account_id (no event backfill).
    `CREATE TABLE IF NOT EXISTS projects (
       id TEXT PRIMARY KEY, account_id TEXT NOT NULL, name TEXT NOT NULL,
       status TEXT NOT NULL DEFAULT 'active',
       url_patterns_json TEXT,
       review_mode TEXT NOT NULL DEFAULT 'auto',
       review_budget_daily INTEGER DEFAULT 200,
       observability_mode TEXT NOT NULL DEFAULT 'named',
       autosim_auth_status TEXT NOT NULL DEFAULT 'unregistered',
       billing_plan TEXT NOT NULL DEFAULT 'free',
       billing_status TEXT,
       billing_updated_at INTEGER,
       created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS project_acct_idx ON projects (account_id, created_at)`,
    `CREATE TABLE IF NOT EXISTS project_members (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, email TEXT NOT NULL,
       project_role TEXT NOT NULL,           -- 'admin' | 'member'
       invited_by TEXT, created_at INTEGER NOT NULL, UNIQUE(project_id, email))`,
    `CREATE INDEX IF NOT EXISTS proj_mem_email_idx ON project_members (email)`,
    // ── QPQ-31 project CONTACTS: people known to a project WITHOUT any access to it. A reporter who
    // types a new address in the Snap composer lands here, so the team can see who filed a ticket and
    // @mention/assign them — but a contact row grants NOTHING. Dashboard access still requires a
    // project_members (or account_members) row, which is deliberately NOT created here: the composer is
    // anonymous and cross-origin, so letting it mint members would let any visitor to the customer's
    // site read that project's ticket board. `source` records how we learned about them.
    `CREATE TABLE IF NOT EXISTS project_contacts (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, email TEXT NOT NULL,
       name TEXT,
       source TEXT NOT NULL DEFAULT 'report',  -- 'report' | 'manual'
       first_feedback_id TEXT,
       created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(project_id, email))`,
    `CREATE INDEX IF NOT EXISTS proj_contact_project_idx ON project_contacts (project_id)`,
    // ── Shared-ticket viewers (per-ticket, free & unlimited). A grant unlocks the full ticket +
    // commenting for `email`. status 'active' = unblurred now; 'pending_approval' = waiting for an
    // admin (share_mode='approval', Phase 2). UNIQUE(feedback_id,email) makes a grant idempotent.
    `CREATE TABLE IF NOT EXISTS ticket_viewers (
       id TEXT PRIMARY KEY, feedback_id TEXT NOT NULL, project_id TEXT NOT NULL,
       email TEXT NOT NULL,
       status TEXT NOT NULL DEFAULT 'active',   -- 'active' | 'pending_approval'
       granted_by TEXT, created_at INTEGER NOT NULL, UNIQUE(feedback_id, email))`,
    `CREATE INDEX IF NOT EXISTS ticket_viewers_feedback_idx ON ticket_viewers (feedback_id)`,
    `CREATE INDEX IF NOT EXISTS ticket_viewers_email_idx ON ticket_viewers (email)`,

    // ── Sims-dashboard P3a (additive): provenance — transcripts + normalized sim_traits + append-only audit. ──
    // No live/consent/extension surface here (that is P3b). project_id is the canonical 'proj_'+account id.
    // TRANSCRIPTS — now persisted; source_date drives "(Sarah, 2026-06-12)" citations.
    `CREATE TABLE IF NOT EXISTS transcripts (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, title TEXT, raw_text TEXT NOT NULL,
       source_date INTEGER NOT NULL, speakers_json TEXT, added_by TEXT NOT NULL, created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS transcript_proj_idx ON transcripts (project_id, source_date)`,
    // PENDING TRANSCRIPTS — short-lived preview stash between /api/transcripts/preview and /apply.
    `CREATE TABLE IF NOT EXISTS pending_transcripts (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, payload_json TEXT NOT NULL, created_at INTEGER NOT NULL)`,
    // SIM TRAITS — normalized insight w/ provenance (trait_id is the STABLE citation key).
    `CREATE TABLE IF NOT EXISTS sim_traits (
       id TEXT PRIMARY KEY, sim_id TEXT NOT NULL, project_id TEXT NOT NULL,
       kind TEXT NOT NULL,                    -- 'pain'|'want'|'love'
       text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', -- active|superseded|contradicted
       strength INTEGER NOT NULL DEFAULT 1,
       src_transcript_id TEXT NOT NULL, src_quote TEXT NOT NULL, src_quote_offset INTEGER,
       src_speaker TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS trait_sim_idx ON sim_traits (sim_id, status)`,
    // TRAIT EVENTS — append-only audit: which transcript changed which trait.
    `CREATE TABLE IF NOT EXISTS trait_events (
       id TEXT PRIMARY KEY, trait_id TEXT NOT NULL, sim_id TEXT NOT NULL, transcript_id TEXT NOT NULL,
       op TEXT NOT NULL,                      -- create|reinforce|refine|contradict|supersede
       before_text TEXT, after_text TEXT, quote TEXT NOT NULL, quote_offset INTEGER,
       speaker TEXT, source_date INTEGER NOT NULL, reason TEXT, created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS trait_evt_idx ON trait_events (trait_id, created_at)`,
    // RECONCILE RUNS — cost-guard cache: skip re-running reconcile for a (sim,transcript) pair (§5).
    `CREATE TABLE IF NOT EXISTS reconcile_runs (
       sim_id TEXT NOT NULL, transcript_id TEXT NOT NULL, created_at INTEGER NOT NULL,
       PRIMARY KEY (sim_id, transcript_id))`,

    // ── Sims-dashboard P3b (additive): live URL activation surface (§2.2). ──
    // MONITORED URLS — allowlist of url patterns (prefix/glob only, NO regex) where Sims may auto-comment.
    `CREATE TABLE IF NOT EXISTS monitored_urls (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, url_pattern TEXT NOT NULL,
       enabled INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL,
       UNIQUE(project_id, url_pattern))`,
    `CREATE INDEX IF NOT EXISTS mon_url_proj_idx ON monitored_urls (project_id)`,
    // MONITORING CONSENT — per-member-per-project consent before first capture (privacy, binding §5).
    `CREATE TABLE IF NOT EXISTS monitoring_consent (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, email TEXT NOT NULL,
       status TEXT NOT NULL,                  -- 'granted' | 'paused' | 'revoked'
       granted_at INTEGER, updated_at INTEGER NOT NULL, UNIQUE(project_id, email))`,
    // REVIEW COUNTS — per-project-per-day atomic budget counter (the cost-cap spine, §5).
    `CREATE TABLE IF NOT EXISTS review_counts (
       project_id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0,
       PRIMARY KEY (project_id, day))`,
    // EXTENSION TOKENS — dedicated narrow-scope Bearer (R5 security pre-req): bound to email (+optional
    // project), replaces reusing the raw session id. resolveBearer accepts these alongside sessions.
    `CREATE TABLE IF NOT EXISTS extension_tokens (
       token TEXT PRIMARY KEY, email TEXT NOT NULL, project_id TEXT,
       created_at INTEGER NOT NULL, expires_at INTEGER, revoked INTEGER NOT NULL DEFAULT 0)`,
    `CREATE INDEX IF NOT EXISTS ext_tok_email_idx ON extension_tokens (email)`,
    // AI-CALL LEDGER — one row per OpenRouter call for the /opsadmin credit dashboard. Additive,
    // idempotent. cost_usd comes from OpenRouter's usage.cost (real credit $); null if absent.
    `CREATE TABLE IF NOT EXISTS ai_calls (
       id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, type TEXT NOT NULL, model TEXT NOT NULL,
       account_id TEXT, feature TEXT,
       actor_email TEXT, project_id TEXT, input_tokens INTEGER, output_tokens INTEGER,
       cost_usd REAL, ok INTEGER NOT NULL DEFAULT 1)`,
    `CREATE INDEX IF NOT EXISTS ai_calls_created_idx ON ai_calls (created_at)`,
    `CREATE INDEX IF NOT EXISTS ai_calls_proj_idx ON ai_calls (project_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS ai_calls_type_idx ON ai_calls (type, created_at)`,
    // TEST-OTP AUDIT (KLAVITYKLA-304) — one row per accepted test-OTP bypass login, so the
    // /opsadmin Test-OTP panel can show recent bypass logins without grepping server logs. The
    // [TEST-OTP-USED] console.warn is kept alongside this table.
    `CREATE TABLE IF NOT EXISTS test_otp_uses (
       id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, email TEXT NOT NULL,
       via TEXT NOT NULL, ip TEXT)`,
    `CREATE INDEX IF NOT EXISTS test_otp_uses_created_idx ON test_otp_uses (created_at)`,
    // DAILY AI SPEND — ATOMIC global daily-spend reservation ledger (cost-cap race fix, FIX A). One row
    // per UTC day ('YYYY-MM-DD'). reserved_usd is incremented BEFORE each LLM call via an atomic
    // conditional upsert (tryReserveDailySpend) and reconciled to the real cost after (reconcileDailySpend).
    // Distinct from ai_calls (the after-the-fact audit ledger): this is the pre-flight cap gate.
    `CREATE TABLE IF NOT EXISTS daily_ai_spend (
       day TEXT PRIMARY KEY, reserved_usd REAL NOT NULL DEFAULT 0)`,
    // FREE-TOOL DAILY SUB-CAP (KLAVITYKLA-341) — a bounded slice of the global daily_ai_spend cap
    // reserved exclusively for the anonymous free-tool AI calls (CRO + bug-check). A viral Reddit
    // post hitting the free tool can never starve paid Sims/AutoSims of the shared OPS_DAILY_CAP_USD
    // budget: this sub-cap gates BEFORE the global reservation, using its own tiny slice of budget
    // (KLAV_FREETOOL_DAILY_CAP_USD). Same atomic reserve/reconcile shape as daily_ai_spend, just a
    // separate row keyed by day so the two caps never contend on the same UPDATE.
    `CREATE TABLE IF NOT EXISTS daily_freetool_spend (
       day TEXT PRIMARY KEY, reserved_usd REAL NOT NULL DEFAULT 0)`,
    // FREE-TOOL PER-BUCKET DAY COUNTER (KLAVITYKLA-487) — the DB-backed abuse counter for the
    // anonymous email-gated tools. One row per (bucket, UTC-day): bucket is "ip:<addr>" or
    // "email:<addr>". `runs` powers the per-IP + per-email daily run cap (KLAV_FREETOOL_DAILY_CAP);
    // `cost_usd` powers the per-session OpenRouter $ cap (KLAV_FREETOOL_COST_CAP_USD). DB-backed (not
    // in-memory) so the "3 free scans today" count survives a deploy/restart. Helpers live in
    // lib/freetool-guard.ts. Old days' rows are harmless dead weight; a periodic prune can GC them.
    `CREATE TABLE IF NOT EXISTS freetool_usage (
       bucket TEXT NOT NULL, day TEXT NOT NULL,
       runs INTEGER NOT NULL DEFAULT 0, cost_usd REAL NOT NULL DEFAULT 0,
       PRIMARY KEY (bucket, day))`,
    // KLAVITYKLA-486: unified non-LLM COGS ledger. `ai_calls` covers the LLM spend; this table covers
    // the rest of what a workspace actually costs us — S3 storage + egress, headless/Steel browser
    // compute (AutoSim runs), and SendGrid email sends — so the superadmin P&L can reach 100% of COGS.
    // Same shape/spirit as `ai_calls`: one row per billable event, tagged by project_id (+ run_id where
    // it applies). `kind` ∈ {'s3_storage','s3_egress','browser_min','email_send'}; `units` is the raw
    // measured quantity (GB, minutes, count) and `cost_usd` is units × the env rate constant applied at
    // record time (rates live in lib/cost-events.ts, NEVER hardcoded downstream). `meta` is a small
    // optional JSON string (e.g. {"bytes":12345,"browser":"steel:us"}). project_id is nullable only for
    // genuinely account-less events; per-workspace COGS joins project_id → projects.account_id.
    `CREATE TABLE IF NOT EXISTS cost_events (
       id TEXT PRIMARY KEY,
       created_at INTEGER NOT NULL,
       kind TEXT NOT NULL,
       project_id TEXT,
       run_id TEXT,
       units REAL NOT NULL DEFAULT 0,
       cost_usd REAL NOT NULL DEFAULT 0,
       meta TEXT,
       ok INTEGER NOT NULL DEFAULT 1)`,
    `CREATE INDEX IF NOT EXISTS cost_events_created_idx ON cost_events (created_at)`,
    `CREATE INDEX IF NOT EXISTS cost_events_proj_idx ON cost_events (project_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS cost_events_kind_idx ON cost_events (kind, created_at)`,
    `CREATE INDEX IF NOT EXISTS cost_events_run_idx ON cost_events (run_id) WHERE run_id IS NOT NULL`,
    // KLAVITY CREDITS (spec 2026-08-25) — config table of action → millicredit cost. Editable
    // centrally so per-action prices re-tune WITHOUT a code deploy. Seeded from DEFAULT_ACTION_COST_MC
    // (lib/credits.ts) on boot via seedCreditActionCosts(); only fills missing rows (never clobbers a
    // hand-edited price). Millicredits: 1 credit = 1000 mc.
    `CREATE TABLE IF NOT EXISTS credit_action_costs (
       action TEXT PRIMARY KEY, millicredits INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
    // KLAVITY CREDITS — per-workspace (=account) wallet. granted resets monthly (no rollover);
    // topup rolls over; spend is grant-first (see lib/credits.ts). grant_period = 'YYYY-MM' of the
    // active grant; last_grace_period = the period in which the one "last taste" grace was consumed
    // (spec §6/§12 decision 6). Millicredits (integer).
    `CREATE TABLE IF NOT EXISTS workspace_credits (
       workspace_id TEXT PRIMARY KEY,
       granted_millicredits INTEGER NOT NULL DEFAULT 0,
       topup_millicredits INTEGER NOT NULL DEFAULT 0,
       plan_grant_millicredits INTEGER NOT NULL DEFAULT 0,
       grant_period TEXT NOT NULL,
       last_grace_period TEXT,
       updated_at INTEGER NOT NULL)`,
    // KLAVITY CREDITS — append-only audit ledger. One row per credit movement: grants/top-ups/refunds
    // are POSITIVE, spends are NEGATIVE (millicredits). Links to the ai_calls row it paid for (ai_call_id)
    // for the /opsadmin credit-margin panel, and to the feedback/run + actor for the future admin nudge.
    `CREATE TABLE IF NOT EXISTS credit_ledger (
       id TEXT PRIMARY KEY,
       workspace_id TEXT NOT NULL,
       action TEXT NOT NULL,            -- enhance|transcript|keyframes|voice|sim|autosim|topup|grant|refund
       millicredits INTEGER NOT NULL,   -- signed: + credits in, − spends
       ref_feedback_id TEXT,
       ref_run_id TEXT,
       actor_email TEXT,
       is_guest INTEGER NOT NULL DEFAULT 0,
       ai_call_id TEXT,
       created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS credit_ledger_ws_idx ON credit_ledger (workspace_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS credit_ledger_action_idx ON credit_ledger (action, created_at)`,
    // PER-TENANT AI BUDGET OVERRIDES (KLAVITYKLA-314) — optional per-account override of the default
    // daily AI budget that lives UNDER the global OPS_DAILY_CAP_USD. One row per account that has a
    // custom budget; accounts WITHOUT a row fall back to the env default (KLAV_TENANT_DAILY_BUDGET_USD).
    // A tenant's spend-in-window is computed from ai_calls (SUM cost_usd for today), so no per-tenant
    // reservation ledger is needed here — this table only holds the (rare) explicit override.
    `CREATE TABLE IF NOT EXISTS tenant_ai_budgets (
       account_id TEXT PRIMARY KEY, daily_budget_usd REAL NOT NULL, updated_at INTEGER NOT NULL)`,
    // USAGE METERS (KLAVITYKLA-305) — billable value-metric counters. MEASUREMENT ONLY: this ledger
    // COUNTS the billable events (meter = Sims + guarded AutoSim flows) per account, per billing
    // period (UTC month 'YYYY-MM'), per metric type (e.g. 'sim_review', 'autosim_walk'). It never
    // enforces, blocks, or charges — quota checks / Stripe live in KLA-306/307. One row per
    // (account_id, project_id, period, metric); `count` is incremented atomically via upsert by the
    // fire-and-forget incrementUsageMeter helper so a meter write NEVER blocks the metered action.
    // project_id is stored ('' when unknown) so we can report per-project usage without a join.
    `CREATE TABLE IF NOT EXISTS usage_meters (
       account_id TEXT NOT NULL, project_id TEXT NOT NULL DEFAULT '',
       period TEXT NOT NULL, metric TEXT NOT NULL,
       count INTEGER NOT NULL DEFAULT 0,
       first_at INTEGER NOT NULL, last_at INTEGER NOT NULL,
       PRIMARY KEY (account_id, project_id, period, metric))`,
    `CREATE INDEX IF NOT EXISTS usage_meters_acct_period_idx ON usage_meters (account_id, period)`,
    `CREATE INDEX IF NOT EXISTS usage_meters_metric_idx ON usage_meters (metric, period)`,
    `CREATE TABLE IF NOT EXISTS error_tickets (
       signature TEXT PRIMARY KEY,
       ticket_key TEXT,
       ticket_url TEXT,
       count INTEGER NOT NULL DEFAULT 1,
       first_seen INTEGER NOT NULL,
       last_seen INTEGER NOT NULL
     )`,

    // ── Cloud tickets + connectors (Task 1, additive). ──
    // CONNECTORS — per-project external destinations (webhook/plane/github/jira/linear).
    // config stores secret fields encrypted (callers encrypt before create/update).
    `CREATE TABLE IF NOT EXISTS connectors (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, type TEXT NOT NULL, name TEXT NOT NULL,
       config TEXT NOT NULL DEFAULT '{}', auto_copy INTEGER NOT NULL DEFAULT 0,
       enabled INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, created_by TEXT )`,
    `CREATE INDEX IF NOT EXISTS idx_connectors_project ON connectors(project_id)`,
    // TICKET EXPORTS — one row per copy-to-external action.
    `CREATE TABLE IF NOT EXISTS ticket_exports (
       id TEXT PRIMARY KEY, feedback_id TEXT NOT NULL, project_id TEXT NOT NULL, connector_id TEXT NOT NULL,
       type TEXT NOT NULL, external_key TEXT, external_url TEXT, status TEXT NOT NULL,
       error TEXT, created_at INTEGER NOT NULL, created_by TEXT )`,
    `CREATE INDEX IF NOT EXISTS idx_texports_feedback ON ticket_exports(feedback_id)`,
    `CREATE INDEX IF NOT EXISTS idx_texports_project ON ticket_exports(project_id)`,
    // PERSONA EDITS — append-only audit of human persona identity edits (Sim Studio). One row per
    // changed field per PUT, tagged with the actor email.
    `CREATE TABLE IF NOT EXISTS persona_edits (
       id TEXT PRIMARY KEY, persona_id TEXT NOT NULL, project_id TEXT NOT NULL,
       field TEXT NOT NULL, before_val TEXT, after_val TEXT, actor TEXT NOT NULL, created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS persona_edits_idx ON persona_edits (persona_id, created_at)`,
    // KLA-820: append-only audit of edits to a project's AutoSim instructions (projects.instructions_md).
    // One row per save, tagged with the actor email — mirrors persona_edits.
    `CREATE TABLE IF NOT EXISTS project_instruction_edits (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL,
       before_val TEXT, after_val TEXT, actor TEXT NOT NULL, created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS project_instruction_edits_idx ON project_instruction_edits (project_id, created_at)`,
    // ── Klavity OS "Trails" (test automation): authored flows, steps, locator cache, walks, run-steps, findings ──
    `CREATE TABLE IF NOT EXISTS trails (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       name TEXT NOT NULL,
       intent TEXT NOT NULL DEFAULT '',
       base_url TEXT NOT NULL,
       viewport_json TEXT,
       baseline_ref TEXT,
       author_kind TEXT NOT NULL DEFAULT 'human',
       status TEXT NOT NULL DEFAULT 'draft',
       created_by TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL,
       objective_verified INTEGER
     )`,
    `CREATE INDEX IF NOT EXISTS trail_proj_idx ON trails(project_id, status)`,
    `CREATE TABLE IF NOT EXISTS trail_steps (
       id TEXT PRIMARY KEY,
       trail_id TEXT NOT NULL,
       project_id TEXT NOT NULL,
       idx INTEGER NOT NULL,
       action TEXT NOT NULL,
       action_value TEXT,
       target_json TEXT,
       checkpoint_json TEXT,
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS tstep_trail_idx ON trail_steps(trail_id, idx)`,
    // ── KLA-106: Trail Modules — named reusable step-groups ──
    `CREATE TABLE IF NOT EXISTS trail_modules (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       name TEXT NOT NULL,
       description TEXT NOT NULL DEFAULT '',
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS tmod_proj_idx ON trail_modules(project_id)`,
    `CREATE TABLE IF NOT EXISTS trail_module_steps (
       id TEXT PRIMARY KEY,
       module_id TEXT NOT NULL,
       project_id TEXT NOT NULL,
       idx INTEGER NOT NULL,
       action TEXT NOT NULL,
       action_value TEXT,
       target_json TEXT,
       checkpoint_json TEXT,
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS tmodstep_mod_idx ON trail_module_steps(module_id, idx)`,
    `CREATE TABLE IF NOT EXISTS locator_cache (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       trail_id TEXT NOT NULL,
       step_id TEXT NOT NULL,
       cache_key TEXT NOT NULL,
       resolved_selector TEXT NOT NULL,
       fingerprint_json TEXT,
       confidence REAL NOT NULL DEFAULT 1.0,
       source TEXT NOT NULL DEFAULT 'crystallize',
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
    // Per-step identity: one cache row per (project, step). cache_key is a stored page-state
    // fingerprint column but NOT the uniqueness key (removes Layer B's salt hack). Greenfield table,
    // no prod data — changing the CREATE INDEX is sufficient (additive/idempotent).
    `CREATE UNIQUE INDEX IF NOT EXISTS lc_key_uq ON locator_cache(project_id, step_id)`,
    `CREATE TABLE IF NOT EXISTS trail_runs (
       id TEXT PRIMARY KEY,
       trail_id TEXT NOT NULL,
       project_id TEXT NOT NULL,
       trigger TEXT NOT NULL DEFAULT 'manual',
       status TEXT NOT NULL DEFAULT 'running',
       llm_calls INTEGER NOT NULL DEFAULT 0,
       summary_json TEXT,
       started_at INTEGER NOT NULL,
       finished_at INTEGER,
       paused_secret_key TEXT
     )`,
    `CREATE INDEX IF NOT EXISTS walk_trail_idx ON trail_runs(trail_id, started_at)`,
    `CREATE TABLE IF NOT EXISTS run_steps (
       id TEXT PRIMARY KEY,
       run_id TEXT NOT NULL,
       trail_id TEXT NOT NULL,
       step_id TEXT NOT NULL,
       project_id TEXT NOT NULL,
       idx INTEGER NOT NULL,
       tier TEXT NOT NULL DEFAULT 'none',
       verdict TEXT NOT NULL DEFAULT 'skip',
       confidence REAL NOT NULL DEFAULT 0,
       diagnosis TEXT,
       healed INTEGER NOT NULL DEFAULT 0,
       evidence_json TEXT,
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS rstep_run_idx ON run_steps(run_id, idx)`,
    `CREATE TABLE IF NOT EXISTS findings (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       run_id TEXT NOT NULL,
       step_id TEXT,
       trail_id TEXT NOT NULL,
       kind TEXT NOT NULL,
       title TEXT NOT NULL,
       evidence_json TEXT,
       ground_quote TEXT,
       confidence REAL NOT NULL DEFAULT 0,
       dedup_key TEXT NOT NULL,
       recurrence INTEGER NOT NULL DEFAULT 1,
       status TEXT NOT NULL DEFAULT 'queued',
       connector_ref TEXT,
       connector_error TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
    // #722 (P2.4): finding_dedup_idx removed — it duplicated the UNIQUE finding_dedup_uq (created in the
    // migration path) on identical columns findings(project_id, dedup_key). Keeping the CREATE here would
    // flap against the migration DROP on every boot. The UNIQUE index serves every read + enforces dedup.
    // ── Klavity OS Trails (Plan E2): walk_replays — gzipped rrweb session-replay segments per Walk. ──
    // segments_gz is base64(gzip(JSON.stringify(ReplaySegment[]))); one row per saved replay (opt-in
    // capture). Project-scoped; the route reads the latest row for a (project_id, run_id).
    `CREATE TABLE IF NOT EXISTS walk_replays (
       id TEXT PRIMARY KEY,
       run_id TEXT NOT NULL,
       project_id TEXT NOT NULL,
       segments_gz TEXT NOT NULL,
       n_segments INTEGER,
       n_events INTEGER,
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS walk_replay_run_idx ON walk_replays(project_id, run_id)`,
    // ── AutoSims F1: named per-project Test Accounts. password_enc is AES-GCM via lib/crypto.ts
    //    (KLAV_SECRET envelope key). The plaintext secret is NEVER stored or returned by any API.
    //    KLA-103: auth_shape ('password'|'otp') allows OTP/passwordless accounts; password_enc is
    //    empty string for OTP accounts (no secret to store). ──
    `CREATE TABLE IF NOT EXISTS test_accounts (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL,
       login_email TEXT NOT NULL, password_enc TEXT NOT NULL,
       auth_shape TEXT NOT NULL DEFAULT 'password',
       created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
       UNIQUE(project_id, name))`,
    `CREATE INDEX IF NOT EXISTS test_acc_proj_idx ON test_accounts (project_id)`,
    // ── AutoSim Projects (KD-2255): organisational hierarchy INSIDE a Klavity project:
    //    autosim_project → test_case_group (optional) → test_case → trails (= AutoSims).
    //    Every row carries the Klavity project_id so all reads/writes stay tenant-scoped. No SQL FKs
    //    (libsql has foreign_keys off); deletion rules live in lib/autosim-projects.ts and never
    //    delete a Trail or a Test Account — they only unlink. ──
    `CREATE TABLE IF NOT EXISTS autosim_projects (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL,
       description TEXT NOT NULL DEFAULT '',
       created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
       UNIQUE(project_id, name))`,
    `CREATE TABLE IF NOT EXISTS autosim_test_case_groups (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, autosim_project_id TEXT NOT NULL,
       name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
       created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
       UNIQUE(autosim_project_id, name))`,
    `CREATE TABLE IF NOT EXISTS autosim_test_cases (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, autosim_project_id TEXT NOT NULL,
       group_id TEXT, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
       status TEXT NOT NULL DEFAULT 'active',
       test_account_id TEXT,                 -- NULL = run without credentials; else the login to use
       start_url TEXT,                       -- where its AutoSims start (prefills the wizard)
       created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS atc_group_ap_idx ON autosim_test_case_groups (project_id, autosim_project_id)`,
    `CREATE INDEX IF NOT EXISTS atc_case_ap_idx ON autosim_test_cases (project_id, autosim_project_id)`,
    // ── F-01 Requirements-driven validation: an uploaded requirements document → its requirements
    //    (REQ-001…) → generated test scenarios (TS-001…, each linked to requirement(s) and, once created,
    //    to a test case) → requirement runs (a queue of test cases executed one after another) whose
    //    items hold the validation result (actual vs expected) + evidence. Tenant-scoped by project_id. ──
    `CREATE TABLE IF NOT EXISTS autosim_requirement_docs (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, autosim_project_id TEXT NOT NULL,
       filename TEXT NOT NULL, content_type TEXT, size_bytes INTEGER NOT NULL DEFAULT 0,
       source_key TEXT,                      -- stored original document (object storage), NULL if not kept
       title TEXT NOT NULL DEFAULT '', start_url TEXT,
       features_json TEXT, workflows_json TEXT, issues_json TEXT, clarifications_json TEXT,
       created_by TEXT, created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS areqdoc_ap_idx ON autosim_requirement_docs (project_id, autosim_project_id)`,
    `CREATE TABLE IF NOT EXISTS autosim_requirements (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, doc_id TEXT NOT NULL, autosim_project_id TEXT NOT NULL,
       ref TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0,
       title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', type TEXT NOT NULL DEFAULT 'functional',
       feature TEXT NOT NULL DEFAULT '', section TEXT NOT NULL DEFAULT '', quote TEXT NOT NULL DEFAULT '',
       preconditions TEXT NOT NULL DEFAULT '', expected_result TEXT NOT NULL DEFAULT '',
       ambiguous INTEGER NOT NULL DEFAULT 0, clarification TEXT NOT NULL DEFAULT '',
       created_at INTEGER NOT NULL, UNIQUE(doc_id, ref))`,
    `CREATE INDEX IF NOT EXISTS areq_doc_idx ON autosim_requirements (project_id, doc_id)`,
    `CREATE TABLE IF NOT EXISTS autosim_req_scenarios (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, doc_id TEXT NOT NULL,
       ref TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, title TEXT NOT NULL,
       requirement_ids_json TEXT NOT NULL DEFAULT '[]',
       preconditions TEXT NOT NULL DEFAULT '', steps TEXT NOT NULL DEFAULT '', expected_result TEXT NOT NULL DEFAULT '',
       start_url TEXT, needs_login INTEGER NOT NULL DEFAULT 0, missing_json TEXT NOT NULL DEFAULT '[]',
       status TEXT NOT NULL DEFAULT 'ready',
       test_case_id TEXT,                    -- set once the user creates a test case from it
       created_at INTEGER NOT NULL, UNIQUE(doc_id, ref))`,
    `CREATE INDEX IF NOT EXISTS areqsc_doc_idx ON autosim_req_scenarios (project_id, doc_id)`,
    `CREATE TABLE IF NOT EXISTS autosim_requirement_runs (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, autosim_project_id TEXT NOT NULL, doc_id TEXT,
       status TEXT NOT NULL DEFAULT 'queued',  -- queued | running | cancelling | done | cancelled
       created_by TEXT, created_at INTEGER NOT NULL, started_at INTEGER, finished_at INTEGER)`,
    `CREATE INDEX IF NOT EXISTS areqrun_ap_idx ON autosim_requirement_runs (project_id, autosim_project_id)`,
    `CREATE TABLE IF NOT EXISTS autosim_requirement_run_items (
       id TEXT PRIMARY KEY, run_id TEXT NOT NULL, project_id TEXT NOT NULL, position INTEGER NOT NULL,
       test_case_id TEXT NOT NULL,
       status TEXT NOT NULL DEFAULT 'queued',  -- queued | running | passed | failed | blocked | error | cancelled
       mode TEXT,                              -- record (no AutoSim yet) | replay
       author_session_id TEXT, trail_id TEXT, walk_run_id TEXT,
       expected_result TEXT NOT NULL DEFAULT '', observed TEXT NOT NULL DEFAULT '', reason TEXT NOT NULL DEFAULT '',
       evidence_json TEXT, started_at INTEGER, finished_at INTEGER)`,
    `CREATE INDEX IF NOT EXISTS areqitem_run_idx ON autosim_requirement_run_items (run_id, position)`,
    `CREATE INDEX IF NOT EXISTS areqitem_tc_idx ON autosim_requirement_run_items (project_id, test_case_id)`,
    // ── AutoSim auth setup (AT3): short-lived write-only setup token + encrypted login config. ──
    `CREATE TABLE IF NOT EXISTS autosim_auth_setup_tokens (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       token_hash TEXT NOT NULL UNIQUE,
       created_by TEXT,
       created_at INTEGER NOT NULL,
       expires_at INTEGER NOT NULL,
       revoked_at INTEGER,
       used_at INTEGER
     )`,
    `CREATE INDEX IF NOT EXISTS autosim_auth_setup_token_hash_idx ON autosim_auth_setup_tokens (token_hash)`,
    `CREATE INDEX IF NOT EXISTS autosim_auth_setup_project_idx ON autosim_auth_setup_tokens (project_id, expires_at)`,
    `CREATE TABLE IF NOT EXISTS autosim_auth_configs (
       project_id TEXT PRIMARY KEY,
       method TEXT NOT NULL,
       email TEXT NOT NULL,
       secret_enc TEXT NOT NULL,
       notes TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
    `CREATE TABLE IF NOT EXISTS autosim_auth_probe_queue (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       method TEXT NOT NULL,
       email TEXT NOT NULL,
       status TEXT NOT NULL DEFAULT 'queued',
       error TEXT,
       resume_summary_json TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL,
       finished_at INTEGER
     )`,
    `CREATE INDEX IF NOT EXISTS autosim_auth_probe_project_idx ON autosim_auth_probe_queue (project_id, status, created_at)`,
    // ── G1 session replay: rrweb DOM-event recording attached to a bug report (free vs Marker's $149). ──
    // events_gz = base64(gzip(JSON.stringify(events))); trimmed=1 when the buffer was capped oldest-first.
    `CREATE TABLE IF NOT EXISTS feedback_replays (
       id TEXT PRIMARY KEY,
       feedback_id TEXT NOT NULL,
       project_id TEXT NOT NULL,
       events_gz TEXT NOT NULL,
       n_events INTEGER,
       bytes INTEGER,
       trimmed INTEGER NOT NULL DEFAULT 0,
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS feedback_replay_idx ON feedback_replays(project_id, feedback_id)`,
    // ── Idempotent report submissions (lib/submissions.ts). One row per (project, client-chosen submission key): a retry of a report the
    // server already handled returns the same ticket instead of creating another. state 'pending' = claimed, request in flight (or
    // crashed → taken over once stale); 'done' = ticket exists (feedback_id; deduped=1 when the report was merged into an older ticket).
    // evidence_json = per-slot upload state so a retry can re-upload ONLY what failed. Additive + unused by older code (safe to roll back).
    `CREATE TABLE IF NOT EXISTS submission_keys (
       project_id TEXT NOT NULL,
       submission_key TEXT NOT NULL,
       state TEXT NOT NULL DEFAULT 'pending',
       owner TEXT,
       actor_email TEXT,
       feedback_id TEXT,
       deduped INTEGER NOT NULL DEFAULT 0,
       evidence_json TEXT,
       attempt_token TEXT,
       created_at INTEGER NOT NULL,
       claimed_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL,
       PRIMARY KEY (project_id, submission_key)
     )`,
    `CREATE INDEX IF NOT EXISTS submission_keys_created_idx ON submission_keys(created_at)`,
    // ── Expectations spine (discover→enforce): unifies Snap/Sim/AutoSim findings into one issue identity. ──
    `CREATE TABLE IF NOT EXISTS expectations (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       title TEXT NOT NULL,
       area TEXT,
       url_path TEXT,
       status TEXT NOT NULL DEFAULT 'candidate',     -- candidate | validated | enforced | retired
       source_refs_json TEXT NOT NULL DEFAULT '[]',  -- [{kind:'snap'|'sim'|'finding', id}]
       corroboration_json TEXT NOT NULL DEFAULT '{}',-- {snap:bool, sim:bool, recurrence:int}
       dedup_key TEXT NOT NULL,
       enforced_step_id TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS exp_proj_status_idx ON expectations(project_id, status)`,
    `CREATE INDEX IF NOT EXISTS exp_proj_dedup_idx ON expectations(project_id, dedup_key)`,
    // ── KLA-251 (B.11): declined near-miss log — cross-source matching instrumentation. ──
    // Every candidate pair that scores in the near-miss BAND (below the 0.82 accept threshold but
    // above the noise floor) is recorded here so we can MEASURE how often the lexical threshold
    // under-matches Snap↔AutoSim pairs before deciding to build the embeddings upgrade. This is a
    // pure observability sink — no user-visible behavior depends on it and upsert never reads it back.
    `CREATE TABLE IF NOT EXISTS expectation_near_misses (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       cand_title TEXT NOT NULL,
       existing_id TEXT NOT NULL,
       existing_title TEXT NOT NULL,
       cand_kind TEXT,                 -- source kind of the incoming candidate ('snap'|'sim'|'autosim')
       existing_kinds_json TEXT,       -- source kinds already on the existing expectation, deduped
       score REAL NOT NULL,            -- lexical similarity of the declined pair (band.min..threshold)
       threshold REAL NOT NULL,        -- accept threshold in force when this pair was declined
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS exp_nearmiss_proj_idx ON expectation_near_misses(project_id, created_at)`,
    // ── widget heartbeat: one row per (project, host) recording the last time /widget.js loaded there.
    //    Powers the dashboard "Widget: active — last seen … on …" / "not detected yet" indicator. ──
    `CREATE TABLE IF NOT EXISTS widget_pings (
       project_id TEXT NOT NULL,
       host TEXT NOT NULL,
       first_seen INTEGER NOT NULL,
       last_seen INTEGER NOT NULL,
       hits INTEGER NOT NULL DEFAULT 1,
       PRIMARY KEY (project_id, host)
     )`,
    `CREATE INDEX IF NOT EXISTS widget_pings_proj_idx ON widget_pings(project_id, last_seen)`,
    // ── sim_runs: one row per on-demand Sim run (manual trigger from dashboard / extension).
    //    v1 runs are synchronous (screenshot comes from the browser, server runs and returns in one round-trip).
    //    status is always 'done' or 'error' by the time the HTTP response is returned.
    `CREATE TABLE IF NOT EXISTS sim_runs (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       url TEXT NOT NULL,
       status TEXT NOT NULL DEFAULT 'done',   -- done | error
       sim_ids_json TEXT,                      -- null = all project Sims at run time
       screenshot_id TEXT,
       reactions_json TEXT,                    -- full SimReview[] array as JSON
       label TEXT,
       error_msg TEXT,
       actor_email TEXT,
       created_at INTEGER NOT NULL,
       finished_at INTEGER,
       paused_secret_key TEXT
     )`,
    `CREATE INDEX IF NOT EXISTS sim_runs_proj_idx ON sim_runs(project_id, created_at DESC)`,
    // ── AutoSims F1: authoring sessions — one row per "New Trail" attempt; polled by the UI. ──
    `CREATE TABLE IF NOT EXISTS author_sessions (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL, objective TEXT NOT NULL,
       base_url TEXT NOT NULL, test_account TEXT, status TEXT NOT NULL DEFAULT 'running',
       steps_json TEXT NOT NULL DEFAULT '[]', stall_reason TEXT, trail_id TEXT,
       verification_run_id TEXT, verification_verdict TEXT,
       llm_calls INTEGER NOT NULL DEFAULT 0, cost_usd REAL NOT NULL DEFAULT 0,
       created_by TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
       objective_verified INTEGER, resumed_by TEXT, judge_persona_id TEXT)`,
    `CREATE INDEX IF NOT EXISTS author_sess_proj_idx ON author_sessions (project_id, created_at)`,
    // ── One-time guarded migrations (C1 etc.) use this table instead of schema_meta so the
    // migration namespace is separate from runtime KV. ──
    `CREATE TABLE IF NOT EXISTS schema_migrations (key TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)`,
    // ── Walk share tokens: unguessable expiring links that serve a walk PDF without login. ──
    // token_hash = sha256hex(rawToken); the raw 32-byte hex token is NEVER stored, only returned once.
    `CREATE TABLE IF NOT EXISTS walk_share_tokens (
       id TEXT PRIMARY KEY,
       token_hash TEXT NOT NULL UNIQUE,
       run_id TEXT NOT NULL,
       project_id TEXT NOT NULL,
       created_by TEXT,
       expires_at INTEGER NOT NULL,
       created_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS wst_token_hash_idx ON walk_share_tokens (token_hash)`,
    // ── KLA-174: Flat per-project ticket labels ──────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS labels (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       name TEXT NOT NULL,
       color TEXT NOT NULL DEFAULT '#6366f1',
       created_at INTEGER NOT NULL,
       UNIQUE(project_id, name)
     )`,
    `CREATE INDEX IF NOT EXISTS labels_proj_idx ON labels (project_id)`,
    `CREATE TABLE IF NOT EXISTS ticket_labels (
       label_id TEXT NOT NULL,
       feedback_id TEXT NOT NULL,
       created_at INTEGER NOT NULL,
       PRIMARY KEY (label_id, feedback_id)
     )`,
    `CREATE INDEX IF NOT EXISTS ticket_labels_feedback_idx ON ticket_labels (feedback_id)`,
    // ── KLA-255: needsConfirm queue — fuzzy/ambiguous persona→Sim match results that need human
    // confirmation before the transcript reconcile is applied. One row per persona extracted from
    // a transcript that matched fuzzily. status: 'pending' | 'confirmed' | 'rejected'.
    // candidates_json = JSON array of { simId, name, role }. On confirm, chosen_sim_id records
    // which candidate the human picked (used to trigger reconcile). No FK constraints (additive).
    `CREATE TABLE IF NOT EXISTS pending_sim_matches (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       transcript_id TEXT NOT NULL,
       persona_name TEXT NOT NULL,
       candidates_json TEXT NOT NULL,
       status TEXT NOT NULL DEFAULT 'pending',
       chosen_sim_id TEXT,
       resolved_by TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS psm_proj_status_idx ON pending_sim_matches (project_id, status, created_at)`,
    `CREATE INDEX IF NOT EXISTS psm_transcript_idx ON pending_sim_matches (transcript_id)`,
    // ── KLA-254: Scheduled Sim reviews — one row per per-project review schedule.
    // frequency: 'daily' | 'weekly' (v1 simple cadence — use cron for advanced scheduling).
    // target_url: the URL to screenshot + review on each tick.
    // sim_ids_json: JSON array of persona IDs to run, or NULL = all project Sims.
    // next_run_at: epoch ms of the next due tick; updated by the runner after each fire.
    // last_run_at: epoch ms of the last successful fire (NULL = never run).
    // enabled: 0 = paused, 1 = active.
    // created_by: email of the user who created the schedule.
    `CREATE TABLE IF NOT EXISTS sim_review_schedules (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       target_url TEXT NOT NULL,
       frequency TEXT NOT NULL DEFAULT 'daily',   -- daily | weekly
       sim_ids_json TEXT,                          -- NULL = all project Sims
       enabled INTEGER NOT NULL DEFAULT 1,
       next_run_at INTEGER NOT NULL,
       last_run_at INTEGER,
       created_by TEXT NOT NULL,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS srs_proj_idx ON sim_review_schedules (project_id, enabled, next_run_at)`,
    `CREATE INDEX IF NOT EXISTS srs_due_idx ON sim_review_schedules (enabled, next_run_at)`,
    // KLAVITYKLA-330: lead nurture sequences — one row per (email, sequence) enrollment.
    // step = next scheduled step to send (2 or 3); NULL = sequence complete.
    // next_at = when to fire the next step (ms); NULL = done or unsubscribed.
    `CREATE TABLE IF NOT EXISTS lead_nurture_sequences (
       id TEXT PRIMARY KEY,
       email TEXT NOT NULL,
       sequence TEXT NOT NULL DEFAULT 'cro',
       step INTEGER,
       source TEXT,
       url TEXT,
       next_at INTEGER,
       enrolled_at INTEGER NOT NULL,
       completed_at INTEGER,
       unsubscribed_at INTEGER,
       UNIQUE(email, sequence))`,
    `CREATE INDEX IF NOT EXISTS lns_next_idx ON lead_nurture_sequences (next_at)`,
    `CREATE INDEX IF NOT EXISTS lns_email_idx ON lead_nurture_sequences (email)`,
    // KLAVITYKLA-330: one row per nurture email sent; sg_message_id enables open/click webhook tracking.
    `CREATE TABLE IF NOT EXISTS lead_nurture_emails (
       id TEXT PRIMARY KEY,
       sequence_id TEXT NOT NULL,
       step INTEGER NOT NULL,
       sg_message_id TEXT,
       sent_at INTEGER NOT NULL,
       opened_at INTEGER,
       clicked_at INTEGER)`,
    `CREATE INDEX IF NOT EXISTS lne_seq_idx ON lead_nurture_emails (sequence_id, step)`,
    `CREATE INDEX IF NOT EXISTS lne_sg_idx ON lead_nurture_emails (sg_message_id)`,
    // ── KLAVITYKLA-315: partner-code redemption ledger [JTBD 8.11]. One durable row per successful
    // partner/discount code redemption so redemptions are auditable and per-code caps can be
    // enforced/reported. Additive only — no FK constraints, no existing table touched.
    //   code          = the normalized (UPPERCASE) partner code that was redeemed.
    //   account_id    = the workspace/account the entitlement was applied to.
    //   redeemed_by   = email of the user who redeemed (NULL for legacy/system redemptions).
    //   granted_plan  = the plan/entitlement the code granted (e.g. 'partner').
    //   source        = where the redemption came from (e.g. 'api', 'admin', 'test').
    //   redeemed_at   = epoch ms of the redemption.
    `CREATE TABLE IF NOT EXISTS partner_code_redemptions (
       id TEXT PRIMARY KEY,
       code TEXT NOT NULL,
       account_id TEXT NOT NULL,
       redeemed_by TEXT,
       granted_plan TEXT NOT NULL,
       source TEXT NOT NULL DEFAULT 'api',
       redeemed_at INTEGER NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS pcr_code_idx ON partner_code_redemptions (code, redeemed_at)`,
    `CREATE INDEX IF NOT EXISTS pcr_account_idx ON partner_code_redemptions (account_id, redeemed_at)`,
    // ── Enterprise SSO — OIDC (KLAVITYKLA-9, additive). ──
    // PER-ACCOUNT OIDC CONFIG — one row per account that has enabled SSO. client_secret_enc is
    // AES-GCM encrypted via lib/crypto.ts (KLAV_SECRET envelope key). allowed_domain restricts
    // which email domains may log in via this IdP (e.g. "acme.com").
    // domain_verify_token / domain_verified_at implement DNS-TXT domain-ownership proof
    // (KLAVITYKLA-9 security fix). allowed_domain is NOT trusted until domain_verified_at is
    // set; otherwise any account could claim victim.com and log in as its users.
    `CREATE TABLE IF NOT EXISTS account_oidc_configs (
       account_id TEXT PRIMARY KEY,
       issuer TEXT NOT NULL,
       client_id TEXT NOT NULL,
       client_secret_enc TEXT NOT NULL,
       allowed_domain TEXT NOT NULL,
       domain_verify_token TEXT,
       domain_verified_at INTEGER,
       created_by TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL)`,
    // PER-ACCOUNT SAML CONFIG (KLAVITYKLA-9 follow-up) — mirrors account_oidc_configs above, one
    // row per account that has enabled SAML SSO. x509_cert is the IdP's PUBLIC signing certificate
    // (not encrypted — unlike client_secret_enc it needs integrity, not confidentiality, which the
    // existing owner/admin-only write path already provides). allowed_domain / domain_verify_token /
    // domain_verified_at implement the SAME DNS-TXT domain-ownership proof as OIDC; allowed_domain
    // is NOT trusted until domain_verified_at is set — otherwise any account could claim victim.com.
    `CREATE TABLE IF NOT EXISTS account_saml_configs (
       account_id TEXT PRIMARY KEY,
       entity_id TEXT NOT NULL,
       sso_url TEXT NOT NULL,
       x509_cert TEXT NOT NULL,
       allowed_domain TEXT NOT NULL,
       domain_verify_token TEXT,
       domain_verified_at INTEGER,
       created_by TEXT,
       created_at INTEGER NOT NULL,
       updated_at INTEGER NOT NULL)`,
    // SSO STATES — short-lived anti-CSRF state+nonce pairs for the OIDC authorization-code flow.
    // One row per initiated login; consumed (deleted) on callback. Auto-expires in 10 minutes.
    `CREATE TABLE IF NOT EXISTS sso_states (
       state TEXT PRIMARY KEY,
       account_id TEXT NOT NULL,
       nonce TEXT NOT NULL,
       created_at INTEGER NOT NULL,
       expires_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS sso_state_expires_idx ON sso_states (expires_at)`,
    // AUDIT LOG (KLAVITYKLA-352) — durable record of security/admin-sensitive actions.
    // NOTE: re-added here after a theirs-wins merge silently dropped Dev1's original CREATE
    // (audit-log.ts INSERTs/SELECTs this table, so without it every audited action throws
    // "no such table: audit_log"). Schema is Dev1's exact original + indexes.
    `CREATE TABLE IF NOT EXISTS audit_log (
       id TEXT PRIMARY KEY,
       created_at INTEGER NOT NULL,
       action TEXT NOT NULL,
       actor_email TEXT NOT NULL,
       target_email TEXT,
       project_id TEXT,
       account_id TEXT,
       meta_json TEXT,
       ip TEXT)`,
    `CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log (created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS audit_log_actor_idx ON audit_log (actor_email, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS audit_log_project_idx ON audit_log (project_id, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS audit_log_action_idx ON audit_log (action, created_at DESC)`,
    // OUTBOUND EMAIL LOG — durable record of every transactional email send attempt (OTP, invites,
    // ticket assignment, report/lead alerts, install instructions). Motivation: after an OTP/DNS
    // outage there was no way to answer "did X's email actually go out?" — successful sends logged
    // nothing. Best-effort write (see logOutboundEmail) — a logging failure never blocks a send.
    `CREATE TABLE IF NOT EXISTS email_log (
       id TEXT PRIMARY KEY,
       type TEXT NOT NULL,
       to_email TEXT NOT NULL,
       subject TEXT,
       sendgrid_message_id TEXT,
       http_status INTEGER,
       status TEXT NOT NULL,
       error TEXT,
       created_at INTEGER NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS email_log_to_idx ON email_log (to_email, created_at)`,
  ]
  // Boot-time fix: run the whole static CREATE TABLE/INDEX block as ONE batched round-trip instead
  // of ~150 sequential `await c.execute(s)` calls. Against REMOTE Turso those 150 round-trips cost
  // ~25-30s of the ~34s boot (site 502s the whole time on every deploy). `stmts` is a pure static
  // array of `CREATE … IF NOT EXISTS` strings with NO bound args and NO runtime introspection, so
  // batching is order-preserving and side-effect-identical — the statements run in array order
  // inside one write transaction. Works on remote Turso AND file:/:memory: (tests) — sqlite3, http
  // and ws clients all implement Client.batch(stmts, mode). Conditional needCol/ALTER migrations
  // below are intentionally NOT batched (they depend on per-DB column introspection).
  await c.batch(stmts, "write")

  // Short-links + campaign tracker (Phase 1). Kept as its own migrate* so it can evolve
  // independently; called from THE schema-init path (here) so every boot AND every test that
  // calls applySchema() gets the tables — not just initDb (which also runs applySchema).
  await migrateShortLinks(c)

  // ── Load all table column sets in one parallel batch ──────────────────────────────────────────
  // An established DB has most/all columns already. By reading PRAGMA table_info for all tables
  // in parallel upfront, we replace ~50 serial ALTER-then-catch round-trips to remote Turso with
  // one parallel batch + O(1) in-memory Set lookups — cutting boot time from ~40s to <1s.
  const ALTERED_TABLES = [
    "sim_traits", "trait_events", "personas",
    "feedback", "projects", "accounts", "trails", "trail_runs",
    "trail_steps", "walk_share_tokens", "findings", "author_sessions",
    "ai_calls", "autosim_auth_probe_queue", "expectations", "users",
    "transcripts",
    // KLA-551 (connector export failsafe): connectors gains pending_mappings + needs_attention via
    // needCol below — preload its columns so an established DB issues zero ALTERs on reboot.
    "connectors",
    // Pre-existing gap: screenshots.thumb_key is needCol-gated below but the table wasn't preloaded,
    // so every established-DB reboot re-issued its ALTER. Preload it too (zero-ALTER boot invariant).
    "screenshots",
    // wip/ci-token-settings: extension_tokens gains id/name/token_prefix/last_used_at/kind via needCol
    // below — preload it so an established DB issues zero ALTERs on reboot (zero-ALTER boot invariant).
    "extension_tokens",
    // feedback_replays.s3_key (KLA-757/759 perf): replay gz blobs are offloaded to object storage so
    // reads never drag a 100s-of-KB BLOB out of remote Turso. Preload so an established DB issues zero
    // ALTERs on reboot.
    "feedback_replays",
    // Phase-1 QA evidence integrity: feedback_occurrences.evidence_json records whether each repeat sighting's screenshot was
    // actually captured. Preloaded so an established DB issues zero ALTERs on reboot.
    "feedback_occurrences",
    // KD-2255: test_accounts gains autosim_project_id; autosim_test_cases gains test_account_id/start_url.
    "test_accounts", "autosim_test_cases",
    // F-01: autosim_projects gains setup_steps (common steps run before every test case, e.g. PX4 login).
    "autosim_projects",
    // KD: autosim_requirement_docs gains last_step via needCol below — preload it so an established DB
    // issues zero ALTERs on reboot (zero-ALTER boot invariant).
    "autosim_requirement_docs",
  ]
  const _cols = await loadTableColumns(c, ALTERED_TABLES)
  const needCol = (table: string, col: string) => !(_cols.get(table)?.has(col) ?? false)

  // ── additive (idempotent) columns — added after the P3a tables were deployed, so existing prod
  // DBs need these ALTERed in on every boot (migrateV2 early-returns when migrated_v2 is already
  // set, so these MUST live here, mirroring the accounts.domain pattern in initDb). ──
  const newTraitCols: Array<[string, string]> = [
    ["sim_traits", "area"],
    ["sim_traits", "issue_type"],
    ["sim_traits", "severity"],
    ["trait_events", "area"],
    ["trait_events", "issue_type"],
    ["trait_events", "severity"],
    ["trait_events", "actor"],
    ["sim_traits", "src_verified"],
    ["trait_events", "verified"],
    // v3 persona wiring: finding altitude + durability on each trait row.
    ["sim_traits", "scope"],
    ["sim_traits", "portability"],
    // v3 persona core (portable persona identity) + two-axis classification. goals_json /
    // watchfor_json store JSON string arrays; the rest are plain TEXT. All null-default so
    // pre-v3 personas keep working (legacy `type` shim stays authoritative until backfilled).
    ["personas", "sim_class"],
    ["personas", "side"],
    ["personas", "goals_json"],
    ["personas", "expertise"],
    ["personas", "temperament"],
    ["personas", "voice"],
    ["personas", "watchfor_json"],
  ]
  for (const [table, col] of newTraitCols) {
    if (needCol(table, col)) {
      await c.execute(`ALTER TABLE ${table} ADD COLUMN ${col} TEXT`).catch((e) =>
        console.warn(`${table}.${col} ALTER skipped:`, e?.message || e),
      )
    }
  }
  // Weekly-transcript stacking: timestamped quotes + raw parsed lines. INTEGER/TEXT ALTERed
  // standalone (not via the TEXT-only newTraitCols loop above) for type clarity.
  if (needCol("sim_traits", "src_quote_ts")) await c.execute("ALTER TABLE sim_traits ADD COLUMN src_quote_ts INTEGER").catch((e: any) => console.warn("sim_traits.src_quote_ts ALTER skipped:", e?.message || e))
  if (needCol("trait_events", "quote_ts")) await c.execute("ALTER TABLE trait_events ADD COLUMN quote_ts INTEGER").catch((e: any) => console.warn("trait_events.quote_ts ALTER skipped:", e?.message || e))
  if (needCol("transcripts", "lines_json")) await c.execute("ALTER TABLE transcripts ADD COLUMN lines_json TEXT").catch((e: any) => console.warn("transcripts.lines_json ALTER skipped:", e?.message || e))
  // Global Sims v1 (KLA-global): is_global=1 marks a Sim as available across all sibling projects
  // in the same account. INTEGER NOT NULL DEFAULT 0 so existing rows default to project-scoped
  // without any data migration. Must be done outside the TEXT-only newTraitCols loop.
  if (needCol("personas", "is_global")) {
    await c.execute("ALTER TABLE personas ADD COLUMN is_global INTEGER NOT NULL DEFAULT 0")
      .catch((e: any) => console.warn("personas.is_global ALTER skipped:", e?.message || e))
  }
  // WP-S2 (Sim Active/Deactivate): active=0 keeps the Sim, its history and its row, but every path that RUNS or OFFERS Sims skips it
  // (callers opt in with { activeOnly: true }). DEFAULT 1 so every existing Sim stays active with no data migration.
  if (needCol("personas", "active")) {
    await c.execute("ALTER TABLE personas ADD COLUMN active INTEGER NOT NULL DEFAULT 1")
      .catch((e: any) => console.warn("personas.active ALTER skipped:", e?.message || e))
  }
  // Additive idempotent ALTERs for new feedback management columns.
  const feedbackAlters: [string, string][] = [
    ["status",     "TEXT NOT NULL DEFAULT 'open'"],
    ["assignee",   "TEXT"],
    ["notes",      "TEXT"],
    ["updated_at", "INTEGER"],
    ["issue_key",             "TEXT"],
    ["recurrence_count",      "INTEGER NOT NULL DEFAULT 1"],
    // BugHerd sub-project A: stable client-error fingerprint (message+stack hash) so the
    // error-ingest endpoint (Task 3) can dedupe repeat client errors into one feedback row
    // instead of filing a new ticket per occurrence.
    ["signature",             "TEXT"],
    ["recurrence_dates_json", "TEXT"],
    ["last_seen_at",          "INTEGER"],
    ["resolved_at",           "INTEGER"],
    // G2/G3/G5: captured dev-tools context (console + network + UA/screen/viewport) and custom
    // identity/metadata, persisted as a JSON blob so every widget/SDK/extension report carries it.
    ["client_context_json",   "TEXT"],
    ["annotations_json",      "TEXT"],
    // KLA-173: explicit source tag so manual tickets are distinguishable from widget/sim reports.
    ["source",                "TEXT"],
    // KLA-175: AI-suggested label IDs (JSON array of label IDs), stored on capture for ghost-chip display.
    ["suggested_label_ids_json", "TEXT"],
    // Connector field mapping task 1: persist the report kind ("bug" | "feature" | "task" | "query") chosen
    // at submit so exports can pick a Jira issue type (or similar) per kind. Null on older rows — back-compat.
    ["report_type",            "TEXT"],
    // PX4 #411: explicit one-line issue Title (composer Title field). Preferred over the auto-title
    // (observation first line) by feedbackToTicketPayload. Null on older rows / when no Title was typed.
    ["title",                  "TEXT"],
    // PX4 #425: non-image file attachments (PDF, .log, .har, ...) as a JSON array of
    // { key, filename, contentType, size } S3 descriptors. Null/absent when the report had no files.
    ["attachments_json",       "TEXT"],
    // KLAVITYKLA-438 "Record me" (Phase 1): video recordings (screen+camera+mic) as a JSON array of
    // { id, key, contentType, bytes, durationMs, w, h, screenOnly } S3 descriptors. `id` is the stable
    // per-recording identity a Phase 2 transcript will reference. Null/absent when the report had none.
    // Additive-ALTER, mirrors attachments_json — older rows are simply null (full back-compat).
    ["recordings_json",        "TEXT"],
    // PX4 #439: resolved reporter identity (Identify API / config / data-attrs / safe fallback) as a JSON
    // object { id,email,name,org,orgId,role,product,env,server }. Null on older rows / anonymous reports.
    ["reporter_json",          "TEXT"],
    // PX4 #428: captured client/browser/app info as a JSON object { browser,browserVersion,os,viewport,
    // locale,timezone,... }. Null on older rows / when the client sent none.
    ["client_info_json",       "TEXT"],
    // KD (multi-capture tickets): the 2nd+ report screenshots (picked element, selected region, extra full-page
    // shots) as a JSON array of screenshot ids. screenshot_id keeps the FIRST shot exactly as before; the rest
    // used to be uploaded + ledgered but linked to nothing, so they never showed on the ticket. Null on older
    // rows / single-shot reports — additive, back-compat.
    ["extra_screenshots_json", "TEXT"],
    // KLAVITYKLA-453: count of report evidence items (screenshots + attachments + recordings) whose BYTES
    // failed to upload to object storage at ingest (S3 misconfigured / write error). The report is still
    // persisted, but this stamp makes the silent evidence loss visible (dashboard render is a follow-up).
    // Null/0 on healthy rows — additive, back-compat.
    ["evidence_dropped",       "INTEGER"],
    // KLA-603: server-side "AI summary from walkthrough" — when an uploaded/recorded video's transcript
    // completes and the reporter's own description was thin/empty, a post-transcription enrichment pass
    // (server.ts enrichReportFromTranscript) generates a structured summary/actual/expected/steps GROUNDED
    // in the transcript + captured screenshot and stores it here as JSON { text, draft, source, at }. It is
    // ADDITIVE (never overwrites the reporter's observation) and surfaces in the tracker body + report read.
    // Null on rows without a video walkthrough — additive, back-compat.
    ["ai_walkthrough_json",    "TEXT"],
    // KLA-780: non-destructive ticket merge. When one ticket is folded into another, the merged-away
    // row is NO LONGER deleted — its evidence/occurrences/comments are absorbed onto the survivor and
    // this pointer records which surviving ticket it now redirects to (status is also set to 'merged').
    // Board/dedup/count reads filter `merged_into IS NULL` so a merged row never shows as a phantom
    // duplicate, but the row (and thus the merge) stays reversible. Null on all normal rows — back-compat.
    ["merged_into",            "TEXT"],
  ]
  for (const [col, def] of feedbackAlters) {
    if (needCol("feedback", col)) {
      await c.execute(`ALTER TABLE feedback ADD COLUMN ${col} ${def}`).catch((e: any) =>
        console.warn(`feedback.${col} ALTER skipped:`, e?.message || e))
    }
  }
  if (needCol("feedback_occurrences", "evidence_json")) await c.execute("ALTER TABLE feedback_occurrences ADD COLUMN evidence_json TEXT").catch((e: any) => console.warn("feedback_occurrences.evidence_json ALTER skipped:", e?.message || e))
  await c.execute(`CREATE INDEX IF NOT EXISTS feedback_issue_idx ON feedback (project_id, issue_key)`)
    .catch((e: any) => console.warn("feedback_issue_idx skipped:", e?.message || e))
  await c.execute(`CREATE INDEX IF NOT EXISTS feedback_sig_idx ON feedback (project_id, signature)`)
    .catch((e: any) => console.warn("feedback_sig_idx skipped:", e?.message || e))
  // #722 (P2.1): status-filtered reads — triage inbox (listTriageFeedback WHERE project_id=? AND status='new')
  // and the dashboard-insights counts (computeDashboardInsights: status='new' / status IN ('open','in_progress','qa_review')
  // / status!='dismissed'). Only fb_proj_idx (project_id, created_at) existed, so those scanned the whole
  // project partition and filtered status in memory; this composite lets the planner range-scan by
  // (project_id, status) and stay ordered by created_at. Created here (not in the base batch) because the
  // `status` column is added by the feedbackAlters ALTER above and does not exist on the base table.
  await c.execute(`CREATE INDEX IF NOT EXISTS fb_proj_status_idx ON feedback (project_id, status, created_at)`)
    .catch((e: any) => console.warn("fb_proj_status_idx skipped:", e?.message || e))

  // KD-158: ticket_comments.edited_at — stamped when a user edits their own comment's body after
  // posting, so the timeline can show an "(edited)" marker. Null on comments never edited.
  if (needCol("ticket_comments", "edited_at")) {
    await c.execute("ALTER TABLE ticket_comments ADD COLUMN edited_at INTEGER")
      .catch((e: any) => console.warn("ticket_comments.edited_at ALTER skipped:", e?.message || e))
  }
  // KD-217: images / videos attached to a comment — JSON array of { key, filename, contentType, size } (same shape as a ticket's
  // attachments). NULL = none.
  if (needCol("ticket_comments", "attachments_json")) {
    await c.execute("ALTER TABLE ticket_comments ADD COLUMN attachments_json TEXT")
      .catch((e: any) => console.warn("ticket_comments.attachments_json ALTER skipped:", e?.message || e))
  }

  // ── feedback_replays.s3_key (KLA-757/759 perf): the gzipped rrweb event buffer is uploaded to object
  // storage at ingest and the object key stored here, so GET /api/feedback/:id/replay streams the blob
  // from S3 (fast) instead of SELECTing a 100s-of-KB events_gz BLOB out of remote Turso (pathologically
  // slow — the measured ~17s TTFB). Additive/nullable: rows written before this land keep events_gz and
  // are lazily backfilled to S3 on first read (getFeedbackReplayGz). ──
  if (needCol("feedback_replays", "s3_key")) {
    await c.execute("ALTER TABLE feedback_replays ADD COLUMN s3_key TEXT")
      .catch((e: any) => console.warn("feedback_replays.s3_key ALTER skipped:", e?.message || e))
  }

  // ── widget-config columns (leadgen integration task-1) ──
  if (needCol("projects", "widget_mode")) await c.execute("ALTER TABLE projects ADD COLUMN widget_mode TEXT NOT NULL DEFAULT 'support'").catch((e) => console.warn("projects.widget_mode ALTER skipped:", e?.message || e))
  if (needCol("projects", "widget_cta_url")) await c.execute("ALTER TABLE projects ADD COLUMN widget_cta_url TEXT").catch((e) => console.warn("projects.widget_cta_url ALTER skipped:", e?.message || e))
  if (needCol("projects", "widget_notify_email")) await c.execute("ALTER TABLE projects ADD COLUMN widget_notify_email TEXT").catch((e) => console.warn("projects.widget_notify_email ALTER skipped:", e?.message || e))
  // ── KLA-608: per-project "notify on EVERY new bug" channels (distinct from widget_notify_email,
  // which is the LEAD-only alert). slack_webhook_url is a secret capability URL — write-only, NEVER
  // returned to the client (same posture as widget_notify_email). bug_notify_emails is a JSON array /
  // comma-separated list of extra recipients (falls back to account owner/admins when empty).
  // notify_on_every_bug is the master on/off — DEFAULT 1 so existing projects keep the founder alert
  // (lib/report-alert.ts) that shipped before this column; a project turns it OFF as a kill switch. ──
  if (needCol("projects", "slack_webhook_url")) await c.execute("ALTER TABLE projects ADD COLUMN slack_webhook_url TEXT").catch((e) => console.warn("projects.slack_webhook_url ALTER skipped:", e?.message || e))
  if (needCol("projects", "bug_notify_emails")) await c.execute("ALTER TABLE projects ADD COLUMN bug_notify_emails TEXT").catch((e) => console.warn("projects.bug_notify_emails ALTER skipped:", e?.message || e))
  if (needCol("projects", "notify_on_every_bug")) await c.execute("ALTER TABLE projects ADD COLUMN notify_on_every_bug INTEGER NOT NULL DEFAULT 1").catch((e) => console.warn("projects.notify_on_every_bug ALTER skipped:", e?.message || e))
  // KLA dedup-smart: master switch for repeat-report merging. DEFAULT 1 (ON) so existing projects keep
  // dedup (repeats bump "Reported N×"); a project turns it OFF to make every submission its own ticket.
  if (needCol("projects", "dedup_enabled")) await c.execute("ALTER TABLE projects ADD COLUMN dedup_enabled INTEGER NOT NULL DEFAULT 1").catch((e) => console.warn("projects.dedup_enabled ALTER skipped:", e?.message || e))
  // Mobile SDK publishable key (pk_…): a Sentry-DSN-style token that authorizes filing reports to THIS
  // project from a non-browser client (the Flutter SDK — no Origin/Turnstile). NULL until an admin
  // generates one. Plaintext by design (it is publishable / shipped in an app binary and only authorizes
  // filing to one project — rate-limited + reportGate-honored), so Settings can re-display it.
  if (needCol("projects", "publishable_key")) await c.execute("ALTER TABLE projects ADD COLUMN publishable_key TEXT").catch((e) => console.warn("projects.publishable_key ALTER skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS projects_pubkey_idx ON projects (publishable_key)").catch((e) => console.warn("projects_pubkey_idx skipped:", e?.message || e))
  // report-identity gate: how an end-user is identified before a widget ticket is accepted.
  // 'anonymous' (default, JTBD 1.7) = open (identity asked post-submit); 'email' = logged-in OR a valid
  // email; 'login' = Klavity token required. New DBs get 'anonymous' by default; an existing prod column
  // (created earlier with DEFAULT 'email') is left untouched — createProject sets the value explicitly.
  if (needCol("projects", "widget_report_gate")) await c.execute("ALTER TABLE projects ADD COLUMN widget_report_gate TEXT NOT NULL DEFAULT 'anonymous'").catch((e) => console.warn("projects.widget_report_gate ALTER skipped:", e?.message || e))
  // ── CI-token management UI (wip/ci-token-settings) — additive metadata on extension_tokens so a
  // Settings "API tokens" card can LIST + REVOKE tokens WITHOUT ever touching the raw token/hash.
  // The token itself stays sha256hex-hashed (never recoverable → copy-once UI). All null-default so
  // pre-existing rows keep working (they simply won't appear in the management list). ──
  //   id           — stable opaque id ("cit_"+uuid); list/revoke key so the UI never needs the raw token.
  //   name         — user label.
  //   token_prefix — first ~10 chars of the plaintext ("kci_ab12cd") for display only (NOT the secret).
  //   last_used_at — best-effort epoch-ms of the last successful CI/MCP auth (fire-and-forget).
  //   kind         — 'ci' for kci_ tokens minted via the management UI (getExtensionTokenInfo still
  //                  derives kind from the prefix at auth time; this column just makes the list filter cheap).
  if (needCol("extension_tokens", "id")) await c.execute("ALTER TABLE extension_tokens ADD COLUMN id TEXT").catch((e) => console.warn("extension_tokens.id ALTER skipped:", e?.message || e))
  if (needCol("extension_tokens", "name")) await c.execute("ALTER TABLE extension_tokens ADD COLUMN name TEXT").catch((e) => console.warn("extension_tokens.name ALTER skipped:", e?.message || e))
  if (needCol("extension_tokens", "token_prefix")) await c.execute("ALTER TABLE extension_tokens ADD COLUMN token_prefix TEXT").catch((e) => console.warn("extension_tokens.token_prefix ALTER skipped:", e?.message || e))
  if (needCol("extension_tokens", "last_used_at")) await c.execute("ALTER TABLE extension_tokens ADD COLUMN last_used_at INTEGER").catch((e) => console.warn("extension_tokens.last_used_at ALTER skipped:", e?.message || e))
  if (needCol("extension_tokens", "kind")) await c.execute("ALTER TABLE extension_tokens ADD COLUMN kind TEXT").catch((e) => console.warn("extension_tokens.kind ALTER skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS ext_tok_id_idx ON extension_tokens (id)").catch((e) => console.warn("ext_tok_id_idx skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS ext_tok_proj_kind_idx ON extension_tokens (project_id, kind)").catch((e) => console.warn("ext_tok_proj_kind_idx skipped:", e?.message || e))
  // Management API tokens (kma_) — ACCOUNT-scoped Bearer for the management REST + mcp-admin surface.
  // Stored in extension_tokens like ci/ext tokens (same sha256hex hash + revoke/expiry guarantees) but
  // bound to an ACCOUNT (account_id) rather than a single project; project_id stays NULL. Additive column.
  if (needCol("extension_tokens", "account_id")) await c.execute("ALTER TABLE extension_tokens ADD COLUMN account_id TEXT").catch((e) => console.warn("extension_tokens.account_id ALTER skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS ext_tok_acct_kind_idx ON extension_tokens (account_id, kind)").catch((e) => console.warn("ext_tok_acct_kind_idx skipped:", e?.message || e))
  // BugHerd sub-project A: opt-in client-error auto-capture. When enabled, the widget/SDK
  // recorder (later task) reports uncaught client errors, deduped via feedback.signature.
  // Default OFF (back-compat) — projects must explicitly turn this on.
  if (needCol("projects", "widget_auto_capture_errors")) await c.execute("ALTER TABLE projects ADD COLUMN widget_auto_capture_errors INTEGER NOT NULL DEFAULT 0").catch((e) => console.warn("projects.widget_auto_capture_errors ALTER skipped:", e?.message || e))
  // KLA-102: per-project instructions.md — freeform guidance the author drops in to shape how
  // AutoSim trails are authored for that project (test conventions, environment quirks, etc.).
  if (needCol("projects", "instructions_md")) await c.execute("ALTER TABLE projects ADD COLUMN instructions_md TEXT").catch((e) => console.warn("projects.instructions_md ALTER skipped:", e?.message || e))
  if (needCol("feedback", "contact_email")) await c.execute("ALTER TABLE feedback ADD COLUMN contact_email TEXT").catch((e) => console.warn("feedback.contact_email ALTER skipped:", e?.message || e))
  // Source attribution: document.referrer of the embed page (where the visitor came FROM). The embed
  // page itself is already captured as url_host/url_path; this records the upstream traffic source so
  // we can see which external site each widget interaction/lead originated from.
  if (needCol("feedback", "source_referrer")) await c.execute("ALTER TABLE feedback ADD COLUMN source_referrer TEXT").catch((e) => console.warn("feedback.source_referrer ALTER skipped:", e?.message || e))
  // KLAVITYKLA-440: server-side ingest capture. Every report records, SERVER-SIDE at the ingest
  // endpoint, the client IP (report_ip — derived via the trusted-proxy X-Forwarded-For helper, never
  // blindly trusting a client-set header) and the top-level page URL it was filed from (report_url —
  // page_url payload field or the Referer header, query/fragment stripped). report_geo_json carries
  // best-effort geo/company enrichment derived from the IP (ip-api.com, the same path as the signup
  // Slack alert). Privacy: these are retained per the project's existing feedback retention policy; the
  // IP is used only for abuse triage + this enrichment and is NOT used for cross-site tracking.
  if (needCol("feedback", "report_ip")) await c.execute("ALTER TABLE feedback ADD COLUMN report_ip TEXT").catch((e) => console.warn("feedback.report_ip ALTER skipped:", e?.message || e))
  if (needCol("feedback", "report_url")) await c.execute("ALTER TABLE feedback ADD COLUMN report_url TEXT").catch((e) => console.warn("feedback.report_url ALTER skipped:", e?.message || e))
  if (needCol("feedback", "report_geo_json")) await c.execute("ALTER TABLE feedback ADD COLUMN report_geo_json TEXT").catch((e) => console.warn("feedback.report_geo_json ALTER skipped:", e?.message || e))
  // KLAVITYKLA-441: workspace auto-labeling. At ingest, the project's ordered rule list (projects.label_rules_json)
  // is evaluated against the report's URL host + client IP (#440) and the FIRST matching rule stamps env/org/server
  // here. Unmatched reports leave these NULL (no guesses). An explicit reporter env/org (#439 identify) still wins
  // over a rule — the rule only fills gaps. Additive, back-compat (older rows / no rules → NULL). See lib/label-rules.ts.
  if (needCol("feedback", "report_env")) await c.execute("ALTER TABLE feedback ADD COLUMN report_env TEXT").catch((e) => console.warn("feedback.report_env ALTER skipped:", e?.message || e))
  if (needCol("feedback", "report_org")) await c.execute("ALTER TABLE feedback ADD COLUMN report_org TEXT").catch((e) => console.warn("feedback.report_org ALTER skipped:", e?.message || e))
  if (needCol("feedback", "report_server")) await c.execute("ALTER TABLE feedback ADD COLUMN report_server TEXT").catch((e) => console.warn("feedback.report_server ALTER skipped:", e?.message || e))
  // KLAVITYKLA-441: the per-project ordered auto-labeling rule list, stored as a JSON array of
  // { match:{ urlHost?, cidr? }, label:{ env?, org?, server? } }. NULL/absent → no rules (back-compat).
  if (needCol("projects", "label_rules_json")) await c.execute("ALTER TABLE projects ADD COLUMN label_rules_json TEXT").catch((e) => console.warn("projects.label_rules_json ALTER skipped:", e?.message || e))
  // KLA-94: opt-in auto-file flag. When enabled AND a finding meets the confidence/severity threshold,
  // the walk executor automatically creates a ticket via the project's connector. Default OFF (back-compat).
  if (needCol("projects", "trails_autofile_enabled")) await c.execute("ALTER TABLE projects ADD COLUMN trails_autofile_enabled INTEGER NOT NULL DEFAULT 0").catch((e) => console.warn("projects.trails_autofile_enabled ALTER skipped:", e?.message || e))
  // KLA-800: run axe-core accessibility (WCAG) audit during walks. DEFAULT 0 (off) — zero behaviour
  // change until a project opts in; a11y findings are advisory (never redden a walk, never auto-file).
  if (needCol("projects", "a11y_audit_enabled")) await c.execute("ALTER TABLE projects ADD COLUMN a11y_audit_enabled INTEGER NOT NULL DEFAULT 0").catch((e) => console.warn("projects.a11y_audit_enabled ALTER skipped:", e?.message || e))
  // Report-clarity helper (the "password-strength, for bug reports" composer coach). DEFAULT 1 (ON) — the
  // dashboard settings UI to toggle it is a follow-up; for now every project gets the helper. Additive.
  if (needCol("projects", "report_clarity")) await c.execute("ALTER TABLE projects ADD COLUMN report_clarity INTEGER NOT NULL DEFAULT 1").catch((e) => console.warn("projects.report_clarity ALTER skipped:", e?.message || e))
  // ── Shared-ticket viewer onboarding: per-project share behavior. Default 'teaser' (blurred preview +
  // email-to-unblur). share_allowlist is an optional JSON email array (approval/allowlist, Phase 2).
  if (needCol("projects", "share_mode")) await c.execute("ALTER TABLE projects ADD COLUMN share_mode TEXT NOT NULL DEFAULT 'teaser'").catch((e: any) => console.warn("projects.share_mode ALTER skipped:", e?.message || e))
  if (needCol("projects", "share_allowlist")) await c.execute("ALTER TABLE projects ADD COLUMN share_allowlist TEXT").catch((e: any) => console.warn("projects.share_allowlist ALTER skipped:", e?.message || e))
  // Thumbnail variant key: a small (≤~320px) client-generated JPEG stored alongside the full screenshot
  // so the dashboard list loads a lightweight preview via /api/screenshots/:id?thumb=1 instead of the
  // full-resolution original. Nullable — older rows and Sim/AutoSim screenshots (no client canvas) fall
  // back to the full image, so absence degrades gracefully.
  if (needCol("screenshots", "thumb_key")) await c.execute("ALTER TABLE screenshots ADD COLUMN thumb_key TEXT").catch((e) => console.warn("screenshots.thumb_key ALTER skipped:", e?.message || e))

  // KLA-117: optional per-Trail viewport/device config for AutoSim walks.
  if (needCol("trails", "viewport_json"))
    await c.execute("ALTER TABLE trails ADD COLUMN viewport_json TEXT").catch((e) => console.warn("trails.viewport_json ALTER skipped:", e?.message || e))

  if (needCol("findings", "connector_error"))
    await c.execute("ALTER TABLE findings ADD COLUMN connector_error TEXT").catch((e: any) =>
      console.warn("findings.connector_error ALTER skipped:", e?.message || e))
  // KLA-92: Trail step versioning — step_version bumps whenever steps change; trail_version
  // pins the version a Walk ran against so past runs never drift from the steps they executed.
  if (needCol("trails", "step_version")) await c.execute("ALTER TABLE trails ADD COLUMN step_version INTEGER NOT NULL DEFAULT 1").catch((e) => console.warn("trails.step_version ALTER skipped:", e?.message || e))
  if (needCol("trail_runs", "trail_version")) await c.execute("ALTER TABLE trail_runs ADD COLUMN trail_version INTEGER NOT NULL DEFAULT 1").catch((e) => console.warn("trail_runs.trail_version ALTER skipped:", e?.message || e))
  // KLA-88: per-Trail cron schedule — schedule_cron stores a 5-field UTC cron expression;
  // scheduled_last_run_at guards against double-fire within the same minute window.
  if (needCol("trails", "schedule_cron")) await c.execute("ALTER TABLE trails ADD COLUMN schedule_cron TEXT").catch((e) => console.warn("trails.schedule_cron ALTER skipped:", e?.message || e))
  if (needCol("trails", "scheduled_last_run_at")) await c.execute("ALTER TABLE trails ADD COLUMN scheduled_last_run_at INTEGER").catch((e) => console.warn("trails.scheduled_last_run_at ALTER skipped:", e?.message || e))
  // KLA-277 (JTBD 4.13): DST-safe schedules — schedule_tz holds the IANA zone the cron is expressed
  // in. When set, schedule_cron is LOCAL wall-clock and the UTC fire instant is computed per tick so
  // a 9am-local guard survives DST. Null = legacy baked-UTC cron (unchanged behavior).
  if (needCol("trails", "schedule_tz")) await c.execute("ALTER TABLE trails ADD COLUMN schedule_tz TEXT").catch((e) => console.warn("trails.schedule_tz ALTER skipped:", e?.message || e))
  // KLA-70 / #722-fix2 (Codex QA, Finding 1): the app REQUIRES a UNIQUE index on
  // findings(project_id, dedup_key). trails.ts recordFinding relies on
  // `INSERT ... ON CONFLICT(project_id, dedup_key) DO UPDATE ...`, and SQLite ONLY accepts an ON CONFLICT
  // target that is backed by a UNIQUE index/constraint (a non-unique index throws
  // "ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint"). So a non-unique
  // finding_dedup_idx is NOT a usable fallback — we must GUARANTEE finding_dedup_uq exists rather than
  // silently swallow its create failure. A create almost always fails only because of pre-existing
  // duplicate (project_id, dedup_key) rows, so collapse duplicates (keep the oldest rowid) then create;
  // retry once more if rows slipped in between; finally verify before dropping the redundant index.
  const collapseFindingDupes = () => c.execute(
    "DELETE FROM findings WHERE rowid NOT IN (SELECT MIN(rowid) FROM findings GROUP BY project_id, dedup_key)",
  ).catch((e: any) => console.warn("findings dedup collapse skipped:", e?.message || e))
  const createFindingUq = () => c.execute("CREATE UNIQUE INDEX IF NOT EXISTS finding_dedup_uq ON findings(project_id, dedup_key)")
    .then(() => true).catch((e: any) => { console.warn("finding_dedup_uq create failed:", e?.message || e); return false })
  const findingUqExists = () => c.execute("SELECT 1 FROM sqlite_master WHERE type='index' AND name='finding_dedup_uq' LIMIT 1")
    .then((r: any) => (r.rows?.length ?? 0) > 0).catch(() => false)
  await collapseFindingDupes()
  if (!(await createFindingUq()) || !(await findingUqExists())) {
    // Second chance: collapse any duplicates inserted since the first pass, then retry the unique create.
    await collapseFindingDupes()
    await createFindingUq()
  }
  if (await findingUqExists()) {
    // uq is guaranteed present → the non-unique finding_dedup_idx is pure write amplification with zero
    // read benefit (uq serves every lookup). Drop it unconditionally now that uq is confirmed.
    await c.execute("DROP INDEX IF EXISTS finding_dedup_idx")
      .catch((e: any) => console.warn("finding_dedup_idx drop skipped:", e?.message || e))
  } else {
    // Must not happen after collapse+retry. Surface loudly — Trails dedup (ON CONFLICT) writes will FAIL
    // until this is resolved. Leave finding_dedup_idx in place (it can still back dedup LOOKUPS as a stopgap).
    console.error("CRITICAL: finding_dedup_uq could not be created — Trails dedup ON CONFLICT writes will fail until resolved")
  }
  // KLA-73: persona-judged walks — which persona judges this Trail's results.
  if (needCol("trails", "judge_persona_id")) await c.execute("ALTER TABLE trails ADD COLUMN judge_persona_id TEXT").catch((e: any) =>
    console.warn("trails.judge_persona_id ALTER skipped:", e?.message || e))
  // File-upload fixtures: name→storageKey manifest so scheduled/verification walks can replay uploads.
  if (needCol("trails", "attachments_json")) await c.execute("ALTER TABLE trails ADD COLUMN attachments_json TEXT").catch((e: any) =>
    console.warn("trails.attachments_json ALTER skipped:", e?.message || e))
  // KLAVITYKLA-461: link an AutoSim back to the source Sim it was converted from (Convert-to-AutoSim).
  // Additive, nullable — most trails are authored directly and never carry a source Sim.
  if (needCol("trails", "source_sim_id")) await c.execute("ALTER TABLE trails ADD COLUMN source_sim_id TEXT").catch((e: any) =>
    console.warn("trails.source_sim_id ALTER skipped:", e?.message || e))
  // KD-2255: AutoSim Projects hierarchy links. All nullable → existing Trails / Test Accounts /
  // author sessions are untouched ("Unassigned" / shared-across-projects) until a user assigns them.
  if (needCol("trails", "autosim_project_id")) await c.execute("ALTER TABLE trails ADD COLUMN autosim_project_id TEXT").catch((e: any) =>
    console.warn("trails.autosim_project_id ALTER skipped:", e?.message || e))
  if (needCol("trails", "test_case_id")) await c.execute("ALTER TABLE trails ADD COLUMN test_case_id TEXT").catch((e: any) =>
    console.warn("trails.test_case_id ALTER skipped:", e?.message || e))
  if (needCol("author_sessions", "test_case_id")) await c.execute("ALTER TABLE author_sessions ADD COLUMN test_case_id TEXT").catch((e: any) =>
    console.warn("author_sessions.test_case_id ALTER skipped:", e?.message || e))
  // autosim_test_cases shipped to local dev DBs before these two columns existed.
  if (needCol("autosim_test_cases", "test_account_id")) await c.execute("ALTER TABLE autosim_test_cases ADD COLUMN test_account_id TEXT").catch((e: any) =>
    console.warn("autosim_test_cases.test_account_id ALTER skipped:", e?.message || e))
  if (needCol("autosim_test_cases", "start_url")) await c.execute("ALTER TABLE autosim_test_cases ADD COLUMN start_url TEXT").catch((e: any) =>
    console.warn("autosim_test_cases.start_url ALTER skipped:", e?.message || e))
  // F-01: common setup steps per AutoSim project (login / security code / pick company …) prepended to test cases.
  if (needCol("autosim_projects", "setup_steps")) await c.execute("ALTER TABLE autosim_projects ADD COLUMN setup_steps TEXT").catch((e: any) =>
    console.warn("autosim_projects.setup_steps ALTER skipped:", e?.message || e))
  // F-01: test cases carry their own preconditions + expected result and the requirement they verify.
  for (const col of ["preconditions", "expected_result", "requirement_id", "params_json"]) {
    if (needCol("autosim_test_cases", col)) await c.execute(`ALTER TABLE autosim_test_cases ADD COLUMN ${col} TEXT`).catch((e: any) =>
      console.warn(`autosim_test_cases.${col} ALTER skipped:`, e?.message || e))
  }
  if (needCol("test_accounts", "autosim_project_id")) await c.execute("ALTER TABLE test_accounts ADD COLUMN autosim_project_id TEXT").catch((e: any) =>
    console.warn("test_accounts.autosim_project_id ALTER skipped:", e?.message || e))
  // Per-workspace module number, shown on the Modules board as MOD-001. Assigned in creation order
  // as MAX+1, so deleting a module leaves the others' numbers where they were — a number in a
  // ticket keeps pointing at the same module. (Deleting the highest-numbered module does free its
  // number for the next create; every other number stays retired.) Backfilled once, by created_at.
  if (needCol("autosim_projects", "seq")) {
    await c.execute("ALTER TABLE autosim_projects ADD COLUMN seq INTEGER").catch((e: any) =>
      console.warn("autosim_projects.seq ALTER skipped:", e?.message || e))
  }
  // New rows get their number at INSERT, so this only ever has work to do the first time the column
  // appears. Probe first: an established DB then does a single cheap read and no write on boot.
  const unnumbered = await c.execute("SELECT 1 FROM autosim_projects WHERE seq IS NULL LIMIT 1")
    .catch((e: any) => { console.warn("autosim_projects.seq probe skipped:", e?.message || e); return null })
  if (unnumbered?.rows.length) {
    await c.execute(`UPDATE autosim_projects SET seq = (
        SELECT COUNT(*) FROM autosim_projects b
         WHERE b.project_id = autosim_projects.project_id
           AND (b.created_at < autosim_projects.created_at
                OR (b.created_at = autosim_projects.created_at AND b.id <= autosim_projects.id)))
      WHERE seq IS NULL`).catch((e: any) => console.warn("autosim_projects.seq backfill skipped:", e?.message || e))
  }
  // Per-module test case number, shown in the list as #TC-001. Same contract as the module number
  // above: creation order, assigned at INSERT as MAX+1. Scoped to the autosim project, so each
  // module counts from 1 and a number is only ambiguous across modules.
  if (needCol("autosim_test_cases", "seq")) {
    await c.execute("ALTER TABLE autosim_test_cases ADD COLUMN seq INTEGER").catch((e: any) =>
      console.warn("autosim_test_cases.seq ALTER skipped:", e?.message || e))
  }
  const tcUnnumbered = await c.execute("SELECT 1 FROM autosim_test_cases WHERE seq IS NULL LIMIT 1")
    .catch((e: any) => { console.warn("autosim_test_cases.seq probe skipped:", e?.message || e); return null })
  if (tcUnnumbered?.rows.length) {
    await c.execute(`UPDATE autosim_test_cases SET seq = (
        SELECT COUNT(*) FROM autosim_test_cases b
         WHERE b.project_id = autosim_test_cases.project_id
           AND b.autosim_project_id IS autosim_test_cases.autosim_project_id
           AND (b.created_at < autosim_test_cases.created_at
                OR (b.created_at = autosim_test_cases.created_at AND b.id <= autosim_test_cases.id)))
      WHERE seq IS NULL`).catch((e: any) => console.warn("autosim_test_cases.seq backfill skipped:", e?.message || e))
  }
  // The user's own free-text "Reference name" (any charset). `name` stays the sanitized a-z0-9_- lookup
  // key {{cred:<name>:field}} placeholders are resolved by — existing rows' name already satisfies that
  // charset, so NULL here just falls back to name (see test-accounts.ts row2acc) with nothing to backfill.
  if (needCol("test_accounts", "display_name")) await c.execute("ALTER TABLE test_accounts ADD COLUMN display_name TEXT").catch((e: any) =>
    console.warn("test_accounts.display_name ALTER skipped:", e?.message || e))
  // Optional encrypted test security code (MFA) for password-type accounts. Nullable, no default/backfill: existing
  // rows stay NULL and keep resolving {{cred:<acct>:otp}} through the guarded env path.
  if (needCol("test_accounts", "otp_code_enc")) await c.execute("ALTER TABLE test_accounts ADD COLUMN otp_code_enc TEXT").catch((e: any) =>
    console.warn("test_accounts.otp_code_enc ALTER skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS trail_tc_idx ON trails(project_id, test_case_id)").catch((e: any) =>
    console.warn("trail_tc_idx skipped:", e?.message || e))
  // KLA-73: walk_judgments — one row per (run, persona) judgment session.
  await c.execute(`CREATE TABLE IF NOT EXISTS walk_judgments (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    run_id TEXT NOT NULL,
    persona_id TEXT NOT NULL,
    persona_name TEXT NOT NULL,
    verdicts_json TEXT NOT NULL,
    overall_note TEXT,
    created_at INTEGER NOT NULL
  )`).catch((e: any) => console.warn("walk_judgments CREATE skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS wj_run_idx ON walk_judgments (project_id, run_id, created_at)")
    .catch((e: any) => console.warn("wj_run_idx skipped:", e?.message || e))
  // KLA-55: crash-reaper heartbeat columns — updated by active walks/author drives so the reaper
  // can distinguish a stale-running row from a genuinely-running one even without a restart.
  if (needCol("trail_runs", "last_beat_at")) await c.execute("ALTER TABLE trail_runs ADD COLUMN last_beat_at INTEGER")
    .catch((e: any) => console.warn("trail_runs.last_beat_at ALTER skipped:", e?.message || e))
  if (needCol("author_sessions", "last_beat_at")) await c.execute("ALTER TABLE author_sessions ADD COLUMN last_beat_at INTEGER")
    .catch((e: any) => console.warn("author_sessions.last_beat_at ALTER skipped:", e?.message || e))
  // KLA-57: partial-trajectory checkpoint (traj+history+cost+url) persisted after each step so
  // a stalled drive is resumable without discarding accumulated progress.
  if (needCol("author_sessions", "checkpoint_json")) await c.execute("ALTER TABLE author_sessions ADD COLUMN checkpoint_json TEXT")
    .catch((e: any) => console.warn("author_sessions.checkpoint_json ALTER skipped:", e?.message || e))
  // KLA-57: back-link to the session this one was resumed from (null for fresh starts).
  if (needCol("author_sessions", "resumed_from")) await c.execute("ALTER TABLE author_sessions ADD COLUMN resumed_from TEXT")
    .catch((e: any) => console.warn("author_sessions.resumed_from ALTER skipped:", e?.message || e))
  if (needCol("author_sessions", "resumed_by")) await c.execute("ALTER TABLE author_sessions ADD COLUMN resumed_by TEXT")
    .catch((e: any) => console.warn("author_sessions.resumed_by ALTER skipped:", e?.message || e))
  if (needCol("trails", "objective_verified")) await c.execute("ALTER TABLE trails ADD COLUMN objective_verified INTEGER")
    .catch((e: any) => console.warn("trails.objective_verified ALTER skipped:", e?.message || e))
  if (needCol("author_sessions", "objective_verified")) await c.execute("ALTER TABLE author_sessions ADD COLUMN objective_verified INTEGER")
    .catch((e: any) => console.warn("author_sessions.objective_verified ALTER skipped:", e?.message || e))
  // KLA-77: cross-trail finding dedup — content signature column so the same broken element
  // surfaced from two different Trails collapses to ONE finding with a recurrence bump.
  if (needCol("findings", "content_sig")) await c.execute("ALTER TABLE findings ADD COLUMN content_sig TEXT")
    .catch((e: any) => console.warn("findings.content_sig ALTER skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS finding_content_sig_idx ON findings(project_id, content_sig) WHERE content_sig IS NOT NULL")
    .catch((e: any) => console.warn("finding_content_sig_idx skipped:", e?.message || e))
  // KLA-67: per-step action timeout override (ms). NULL = runner uses adaptive default (min 5s, max 15s).
  if (needCol("trail_steps", "timeout_ms")) await c.execute("ALTER TABLE trail_steps ADD COLUMN timeout_ms INTEGER")
    .catch((e: any) => console.warn("trail_steps.timeout_ms ALTER skipped:", e?.message || e))
  // KD-3155: the test case's own numbered step (1-based) this recorded action carries out. NULL = recorded before
  // this existed or without step tags; results then fall back to listing every action.
  if (needCol("trail_steps", "user_step")) await c.execute("ALTER TABLE trail_steps ADD COLUMN user_step INTEGER")
    .catch((e: any) => console.warn("trail_steps.user_step ALTER skipped:", e?.message || e))
  // KLA-93: per-trail named environments (staging/prod/etc.) stored as JSON array [{name,baseUrl}].
  if (needCol("trails", "environments_json")) await c.execute("ALTER TABLE trails ADD COLUMN environments_json TEXT")
    .catch((e: any) => console.warn("trails.environments_json ALTER skipped:", e?.message || e))
  // KLA-93: which named environment a run was executed against. NULL = default (trail.baseUrl).
  if (needCol("trail_runs", "environment_name")) await c.execute("ALTER TABLE trail_runs ADD COLUMN environment_name TEXT")
    .catch((e: any) => console.warn("trail_runs.environment_name ALTER skipped:", e?.message || e))
  // KLA-104: pause-for-secret — opaque key stored while a walk is paused; cleared on resume or expiry.
  if (needCol("trail_runs", "paused_secret_key")) await c.execute("ALTER TABLE trail_runs ADD COLUMN paused_secret_key TEXT")
    .catch((e: any) => console.warn("trail_runs.paused_secret_key ALTER skipped:", e?.message || e))
  // R8 Step B: per-execution ownership token. Nullable, no default, no backfill, no index: NULL = a legacy row (created before this column / by old code) and is
  // always treated as "owned by whoever runs it" - see walkOwnerPredicate. Purely additive and idempotent; old code ignores the column.
  if (needCol("trail_runs", "owner_id")) await c.execute("ALTER TABLE trail_runs ADD COLUMN owner_id TEXT")
    .catch((e: any) => console.warn("trail_runs.owner_id ALTER skipped:", e?.message || e))
  // KLA-121: share-token lifecycle — revocation timestamp (NULL = active).
  if (needCol("walk_share_tokens", "revoked_at")) await c.execute("ALTER TABLE walk_share_tokens ADD COLUMN revoked_at INTEGER")
    .catch((e: any) => console.warn("walk_share_tokens.revoked_at ALTER skipped:", e?.message || e))
  // KLA-210 (JTBD 7.5): Share-link manager — optional passcode gate + last-viewed / view-count signal.
  // passcode_hash = sha256hex(passcode) (NULL = open link). last_viewed_at / view_count bump each time
  // token-scoped data is served, surfacing "client opened the report" in the Share manager.
  if (needCol("walk_share_tokens", "passcode_hash")) await c.execute("ALTER TABLE walk_share_tokens ADD COLUMN passcode_hash TEXT")
    .catch((e: any) => console.warn("walk_share_tokens.passcode_hash ALTER skipped:", e?.message || e))
  if (needCol("walk_share_tokens", "last_viewed_at")) await c.execute("ALTER TABLE walk_share_tokens ADD COLUMN last_viewed_at INTEGER")
    .catch((e: any) => console.warn("walk_share_tokens.last_viewed_at ALTER skipped:", e?.message || e))
  if (needCol("walk_share_tokens", "view_count")) await c.execute("ALTER TABLE walk_share_tokens ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0")
    .catch((e: any) => console.warn("walk_share_tokens.view_count ALTER skipped:", e?.message || e))
  if (needCol("projects", "autosim_auth_status")) await c.execute("ALTER TABLE projects ADD COLUMN autosim_auth_status TEXT NOT NULL DEFAULT 'unregistered'")
    .catch((e: any) => console.warn("projects.autosim_auth_status ALTER skipped:", e?.message || e))
  if (needCol("autosim_auth_probe_queue", "error")) await c.execute("ALTER TABLE autosim_auth_probe_queue ADD COLUMN error TEXT")
    .catch((e: any) => console.warn("autosim_auth_probe_queue.error ALTER skipped:", e?.message || e))
  if (needCol("autosim_auth_probe_queue", "resume_summary_json")) await c.execute("ALTER TABLE autosim_auth_probe_queue ADD COLUMN resume_summary_json TEXT")
    .catch((e: any) => console.warn("autosim_auth_probe_queue.resume_summary_json ALTER skipped:", e?.message || e))
  if (needCol("autosim_auth_probe_queue", "finished_at")) await c.execute("ALTER TABLE autosim_auth_probe_queue ADD COLUMN finished_at INTEGER")
    .catch((e: any) => console.warn("autosim_auth_probe_queue.finished_at ALTER skipped:", e?.message || e))
  for (const [col, def] of accountBillingColumns) {
    if (needCol("accounts", col)) await c.execute(`ALTER TABLE accounts ADD COLUMN ${col} ${def}`)
      .catch((e: any) => console.warn(`accounts.${col} ALTER skipped:`, e?.message || e))
  }
  // KLA-297: explicit onboarding-completed flag (ms epoch, NULL = wizard not finished).
  if (needCol("accounts", "onboarded_at")) await c.execute("ALTER TABLE accounts ADD COLUMN onboarded_at INTEGER")
    .catch((e: any) => console.warn("accounts.onboarded_at ALTER skipped:", e?.message || e))
  if (needCol("projects", "billing_plan")) await c.execute("ALTER TABLE projects ADD COLUMN billing_plan TEXT NOT NULL DEFAULT 'free'")
    .catch((e: any) => console.warn("projects.billing_plan ALTER skipped:", e?.message || e))
  if (needCol("projects", "billing_status")) await c.execute("ALTER TABLE projects ADD COLUMN billing_status TEXT")
    .catch((e: any) => console.warn("projects.billing_status ALTER skipped:", e?.message || e))
  if (needCol("projects", "billing_updated_at")) await c.execute("ALTER TABLE projects ADD COLUMN billing_updated_at INTEGER")
    .catch((e: any) => console.warn("projects.billing_updated_at ALTER skipped:", e?.message || e))
  // KLA-292: client site URL — the primary URL of the client's product, set at project creation.
  if (needCol("projects", "site_url")) await c.execute("ALTER TABLE projects ADD COLUMN site_url TEXT")
    .catch((e: any) => console.warn("projects.site_url ALTER skipped:", e?.message || e))
  // Snap-only project gating: per-project plan override. NULL = inherit account plan (all features
  // open). "snap" = lock this project to Snap-only (no Sims/AutoSim/AI settings) regardless of the
  // account's billing plan — see lib/entitlement.ts::projectEntitlement.
  if (needCol("projects", "plan_override")) await c.execute("ALTER TABLE projects ADD COLUMN plan_override TEXT")
    .catch((e: any) => console.warn("projects.plan_override ALTER skipped:", e?.message || e))
  // KLA-81: computed severity stored at finding-creation time so ticket-filers + UIs don't have
  // to re-derive it. NULL on legacy rows → callers fall back to severityForKind(kind).
  if (needCol("findings", "severity")) await c.execute("ALTER TABLE findings ADD COLUMN severity TEXT")
    .catch((e: any) => console.warn("findings.severity ALTER skipped:", e?.message || e))
  // KLA-168: rename severity → priority. Add priority column + backfill from severity.
  if (needCol("feedback", "priority")) await c.execute("ALTER TABLE feedback ADD COLUMN priority TEXT").catch((e: any) => console.warn("feedback.priority ALTER skipped:", e?.message || e))
  await c.execute("UPDATE feedback SET priority = severity WHERE priority IS NULL").catch((e: any) => console.warn("feedback.priority backfill skipped:", e?.message || e))
  if (needCol("sim_traits", "priority")) await c.execute("ALTER TABLE sim_traits ADD COLUMN priority TEXT").catch((e: any) => console.warn("sim_traits.priority ALTER skipped:", e?.message || e))
  await c.execute("UPDATE sim_traits SET priority = severity WHERE priority IS NULL").catch((e: any) => console.warn("sim_traits.priority backfill skipped:", e?.message || e))
  if (needCol("trait_events", "priority")) await c.execute("ALTER TABLE trait_events ADD COLUMN priority TEXT").catch((e: any) => console.warn("trait_events.priority ALTER skipped:", e?.message || e))
  await c.execute("UPDATE trait_events SET priority = severity WHERE priority IS NULL").catch((e: any) => console.warn("trait_events.priority backfill skipped:", e?.message || e))
  if (needCol("findings", "priority")) await c.execute("ALTER TABLE findings ADD COLUMN priority TEXT").catch((e: any) => console.warn("findings.priority ALTER skipped:", e?.message || e))
  await c.execute("UPDATE findings SET priority = CASE severity WHEN 'critical' THEN 'urgent' ELSE severity END WHERE priority IS NULL").catch((e: any) => console.warn("findings.priority backfill skipped:", e?.message || e))
  // KLA-200: per-project sequential ticket numbers (human-readable #N).
  // Additive: add seq_num column (nullable initially), then backfill with a per-project rank
  // derived from created_at so older rows get lower numbers and the sequence is stable.
  if (needCol("feedback", "seq_num")) await c.execute("ALTER TABLE feedback ADD COLUMN seq_num INTEGER")
    .catch((e: any) => console.warn("feedback.seq_num ALTER skipped:", e?.message || e))
  await c.execute(`
    UPDATE feedback SET seq_num = (
      SELECT COUNT(*) FROM feedback f2
      WHERE f2.project_id = feedback.project_id
        AND (f2.created_at < feedback.created_at
          OR (f2.created_at = feedback.created_at AND f2.id <= feedback.id))
    ) WHERE seq_num IS NULL AND sim_id IS NULL   -- KD-3082: a Sim Report gets its ticket number only when accepted
  `).catch((e: any) => console.warn("feedback.seq_num backfill skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS feedback_seq_idx ON feedback (project_id, seq_num)")
    .catch((e: any) => console.warn("feedback_seq_idx skipped:", e?.message || e))
  // ── #728 Workspace-alias & ticket-permalink (Phase 1) — collision-safe pretty URLs
  //    klavity.in/<slug>/t/<KEY>-<n>. ADDITIVE, idempotent. The globally-unique namespace is
  //    accounts.slug; project keys are unique-within-account; <n> reuses the EXISTING clean
  //    per-project sequence feedback.seq_num (KLA-200) — no new feedback column is introduced.
  //    projects.ticket_seq is an ATOMIC per-project counter (bumped via UPDATE…RETURNING at insert)
  //    so concurrent inserts never collide; UNIQUE(project_id, seq_num) is the backstop. ──
  if (needCol("accounts", "slug")) await c.execute("ALTER TABLE accounts ADD COLUMN slug TEXT")
    .catch((e: any) => console.warn("accounts.slug ALTER skipped:", e?.message || e))
  if (needCol("accounts", "display_slug")) await c.execute("ALTER TABLE accounts ADD COLUMN display_slug TEXT")
    .catch((e: any) => console.warn("accounts.display_slug ALTER skipped:", e?.message || e))
  if (needCol("accounts", "slug_updated_at")) await c.execute("ALTER TABLE accounts ADD COLUMN slug_updated_at INTEGER")
    .catch((e: any) => console.warn("accounts.slug_updated_at ALTER skipped:", e?.message || e))
  if (needCol("projects", "ticket_key")) await c.execute("ALTER TABLE projects ADD COLUMN ticket_key TEXT")
    .catch((e: any) => console.warn("projects.ticket_key ALTER skipped:", e?.message || e))
  if (needCol("projects", "ticket_seq")) await c.execute("ALTER TABLE projects ADD COLUMN ticket_seq INTEGER NOT NULL DEFAULT 0")
    .catch((e: any) => console.warn("projects.ticket_seq ALTER skipped:", e?.message || e))
  // Global uniqueness of slug; NULLs are distinct in SQLite so un-slugged accounts coexist.
  await c.execute("CREATE UNIQUE INDEX IF NOT EXISTS accounts_slug_uidx ON accounts (slug)")
    .catch((e: any) => console.warn("accounts_slug_uidx skipped:", e?.message || e))
  // Ticket key unique WITHIN an account (not global — Acme's KLAV ≠ Globex's KLAV).
  await c.execute("CREATE UNIQUE INDEX IF NOT EXISTS projects_key_uidx ON projects (account_id, ticket_key)")
    .catch((e: any) => console.warn("projects_key_uidx skipped:", e?.message || e))
  // Backstop against a double-assigned <n> under concurrency (QA #728 finding 4). A silent
  // CREATE-UNIQUE-INDEX failure on legacy duplicate (project_id, seq_num) rows would leave the DB
  // with NO backstop and silently accept future duplicate pretty numbers. So: COLLAPSE any legacy
  // duplicates deterministically FIRST (renumber the affected projects by created_at,id), THEN
  // create the unique index and VERIFY it exists — an unrepairable failure is a loud CRITICAL.
  await dedupeAndIndexFeedbackSeq(c)
  // KD-3082: while a Sim Report waits in Sim Reports it has its OWN per-project count (sim_seq_num from projects.sim_ticket_seq,
  // shown <KEY>-SIM-<n>). When a person ACCEPTS it, it takes the next number of the Tickets sequence (seq_num from
  // projects.ticket_seq) and shows <KEY>-SIM-<ticket number> on the Tickets board. Additive, idempotent.
  if (needCol("feedback", "sim_seq_num")) await c.execute("ALTER TABLE feedback ADD COLUMN sim_seq_num INTEGER")
    .catch((e: any) => console.warn("feedback.sim_seq_num ALTER skipped:", e?.message || e))
  if (needCol("projects", "sim_ticket_seq")) await c.execute("ALTER TABLE projects ADD COLUMN sim_ticket_seq INTEGER NOT NULL DEFAULT 0")
    .catch((e: any) => console.warn("projects.sim_ticket_seq ALTER skipped:", e?.message || e))
  await backfillSimSeq(c)
  // Redirect map for renamed slugs/keys (never-404 contract). Populated by Phase-2 rename flows;
  // the resolver already consults it so an old handle 301s to the current pretty URL.
  await c.execute(`CREATE TABLE IF NOT EXISTS alias_redirects (
       id TEXT PRIMARY KEY,
       kind TEXT NOT NULL,             -- 'slug' | 'key'
       old_value TEXT NOT NULL,        -- lowercased slug OR uppercased key
       account_id TEXT NOT NULL,
       project_id TEXT,                -- null for slug redirects
       created_at INTEGER NOT NULL,
       UNIQUE(kind, old_value, account_id)
     )`).catch((e: any) => console.warn("alias_redirects table skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS alias_redirects_lookup ON alias_redirects (kind, old_value)")
    .catch((e: any) => console.warn("alias_redirects_lookup skipped:", e?.message || e))
  // QA #728 finding 3: slugs are a GLOBAL namespace, so a historical (freed) slug must map to at
  // most ONE account forever — the table's UNIQUE(kind,old_value,account_id) would wrongly permit
  // the same old slug under two accounts. This partial unique index enforces global uniqueness of
  // historical SLUG handles (keys stay account-scoped, handled by the checks in generateUniqueTicketKey).
  await c.execute("CREATE UNIQUE INDEX IF NOT EXISTS alias_redirects_slug_global_uidx ON alias_redirects (old_value) WHERE kind='slug'")
    .catch((e: any) => console.warn("alias_redirects_slug_global_uidx skipped:", e?.message || e))
  // One-time, gated backfill: slugs for existing accounts, keys for existing projects, and seed
  // the atomic per-project counter to the current MAX(seq_num). Idempotent + guarded (§8).
  await backfillWorkspaceAlias(c)
  // KLA-145: tenant COGS columns for the AI-call ledger. Keep these before any tenant summary
  // query/index can reference them, or established DBs boot with "no such column: account_id".
  if (needCol("ai_calls", "account_id")) await c.execute("ALTER TABLE ai_calls ADD COLUMN account_id TEXT")
    .catch((e: any) => console.warn("ai_calls.account_id ALTER skipped:", e?.message || e))
  if (needCol("ai_calls", "feature")) await c.execute("ALTER TABLE ai_calls ADD COLUMN feature TEXT")
    .catch((e: any) => console.warn("ai_calls.feature ALTER skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS ai_calls_acct_idx ON ai_calls (account_id, created_at)")
    .catch((e: any) => console.warn("ai_calls_acct_idx skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS ai_calls_feature_idx ON ai_calls (feature, created_at)")
    .catch((e: any) => console.warn("ai_calls_feature_idx skipped:", e?.message || e))
  // KLA-243: finding↔expectation linkage — which expectation a finding is associated with.
  // NULL on legacy rows (pre-linkage). Set by recordFinding when ingestFinding returns an exp id.
  if (needCol("findings", "expectation_id")) await c.execute("ALTER TABLE findings ADD COLUMN expectation_id TEXT")
    .catch((e: any) => console.warn("findings.expectation_id ALTER skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS finding_exp_idx ON findings(project_id, expectation_id) WHERE expectation_id IS NOT NULL")
    .catch((e: any) => console.warn("finding_exp_idx skipped:", e?.message || e))
  // KLA-243: saves_count — how many times this guard has caught a regression (an enforced
  // expectation that triggered a finding). Surfaces as the "saves" counter in the guards UI.
  if (needCol("expectations", "saves_count")) await c.execute("ALTER TABLE expectations ADD COLUMN saves_count INTEGER NOT NULL DEFAULT 0")
    .catch((e: any) => console.warn("expectations.saves_count ALTER skipped:", e?.message || e))
  // KLA-242: source_ticket_id — the resolved feedback ticket this expectation was created from
  // via "Guard this fix". NULL for expectations discovered by the normal spine ingest path.
  if (needCol("expectations", "source_ticket_id")) await c.execute("ALTER TABLE expectations ADD COLUMN source_ticket_id TEXT")
    .catch((e: any) => console.warn("expectations.source_ticket_id ALTER skipped:", e?.message || e))
  // KLA-245 (B.5): awaiting_trail — a validated expectation the user chose to "hold as
  // validated-awaiting-Trail" from the Enforce flow because the project had no Trail (or none
  // covering its path) to attach an assert step to. Status stays 'validated'; this flag only
  // suppresses the Enforce offer until a Trail covering the expectation's urlPath is created,
  // at which point the enforce list route clears the flag and the offer resurfaces. 0 = not held.
  if (needCol("expectations", "awaiting_trail")) await c.execute("ALTER TABLE expectations ADD COLUMN awaiting_trail INTEGER NOT NULL DEFAULT 0")
    .catch((e: any) => console.warn("expectations.awaiting_trail ALTER skipped:", e?.message || e))
  // KLAVITYKLA-301: sim_source — records which Add-a-Sim path created this Sim so the first-run
  // checklist can tick honestly. Values: 'describe' | 'from-site' | 'transcript'. NULL on legacy
  // rows = unknown origin; these are NOT treated as transcript Sims (step 4 stays unticked).
  if (needCol("personas", "sim_source")) await c.execute("ALTER TABLE personas ADD COLUMN sim_source TEXT")
    .catch((e: any) => console.warn("personas.sim_source ALTER skipped:", e?.message || e))
  // Visual-QA validations: persona_kind ('qa' | 'customer'; NULL = legacy = customer) is the explicit, persistent QA classification;
  // validations_json holds the structured mandatory rules for QA Sims (see lib/sim-validations.ts). Additive + idempotent.
  if (needCol("personas", "persona_kind")) await c.execute("ALTER TABLE personas ADD COLUMN persona_kind TEXT")
    .catch((e: any) => console.warn("personas.persona_kind ALTER skipped:", e?.message || e))
  if (needCol("personas", "validations_json")) await c.execute("ALTER TABLE personas ADD COLUMN validations_json TEXT")
    .catch((e: any) => console.warn("personas.validations_json ALTER skipped:", e?.message || e))
  await c.execute({ sql: "UPDATE personas SET persona_kind='qa' WHERE sim_source=? AND persona_kind IS NULL", args: [BASELINE_QA_SOURCE] })
    .catch((e: any) => console.warn("personas.persona_kind baseline backfill skipped:", e?.message || e))
  // Rules were reduced to the three mandatory QA rules (version 2): refresh any QA Sim still holding the retired 7-category set.
  await c.execute({ sql: "UPDATE personas SET validations_json=? WHERE persona_kind='qa' AND (validations_json IS NULL OR validations_json NOT LIKE '%\"version\":2%')", args: [JSON.stringify(canonicalValidations())] })
    .catch((e: any) => console.warn("personas.validations_json refresh skipped:", e?.message || e))
  // KLAVITYKLA-253 (JTBD B.13): carry the ORIGINATING grounded quote through graduation.
  // source_quote      — the verbatim complaint/evidence the expectation was born from (Snap/Sim/AutoSim).
  // source_quote_verified — 1 = verified against source text (trait provenance / page text), 0 = present but
  //                         not verified, NULL = never had a quote. Rendered on Guard cards + fed to draftAssertion.
  // source_quote_ref  — the source ref id (feedback/finding id) the quote came from, for auditability.
  // NULL on all legacy rows — every read tolerates null.
  if (needCol("expectations", "source_quote")) await c.execute("ALTER TABLE expectations ADD COLUMN source_quote TEXT")
    .catch((e: any) => console.warn("expectations.source_quote ALTER skipped:", e?.message || e))
  if (needCol("expectations", "source_quote_verified")) await c.execute("ALTER TABLE expectations ADD COLUMN source_quote_verified INTEGER")
    .catch((e: any) => console.warn("expectations.source_quote_verified ALTER skipped:", e?.message || e))
  if (needCol("expectations", "source_quote_ref")) await c.execute("ALTER TABLE expectations ADD COLUMN source_quote_ref TEXT")
    .catch((e: any) => console.warn("expectations.source_quote_ref ALTER skipped:", e?.message || e))
  // KLAVITYKLA-253 (JTBD B.13): findings ground_quote_verified — 1 = the ground_quote passed verification
  // against captured page text; 0/NULL = self-referential/synthesized rationale that must NOT be labeled
  // "Grounded:" in external tickets. Legacy rows are NULL → treated as unverified (relabeled "Reason:").
  if (needCol("findings", "ground_quote_verified")) await c.execute("ALTER TABLE findings ADD COLUMN ground_quote_verified INTEGER")
    .catch((e: any) => console.warn("findings.ground_quote_verified ALTER skipped:", e?.message || e))
  // KLAVITYKLA-324: first-touch UTM/referrer attribution — captured on signup (site/attr.js →
  // POST /api/auth/verify), persisted FIRST-TOUCH-WINS onto both the signup row (users) and the
  // subscription row (accounts, so "which channel produced paid customers" is one query, no joins).
  const userAttrCols: [string, string][] = [
    ["utm_source", "TEXT"], ["utm_medium", "TEXT"], ["utm_campaign", "TEXT"],
    ["utm_term", "TEXT"], ["utm_content", "TEXT"],
    ["attr_referrer", "TEXT"], ["attr_landing_page", "TEXT"],
    ["attr_first_seen_at", "INTEGER"],
  ]
  for (const [col, def] of userAttrCols) {
    if (needCol("users", col)) await c.execute(`ALTER TABLE users ADD COLUMN ${col} ${def}`)
      .catch((e: any) => console.warn(`users.${col} ALTER skipped:`, e?.message || e))
  }
  const accountAttrCols: [string, string][] = [["utm_source", "TEXT"], ["utm_medium", "TEXT"], ["utm_campaign", "TEXT"]]
  for (const [col, def] of accountAttrCols) {
    if (needCol("accounts", col)) await c.execute(`ALTER TABLE accounts ADD COLUMN ${col} ${def}`)
      .catch((e: any) => console.warn(`accounts.${col} ALTER skipped:`, e?.message || e))
  }
  // KLAVITYKLA-126 (AutoSim environment determinism + trace artifact): walk_artifacts — opt-in,
  // flag-gated HAR + Playwright-trace blobs, stored gzipped exactly like walk_replays
  // (artifact_gz = base64(gzip(raw file bytes))). kind='har' rows are keyed for reuse by TRAIL
  // (recorded on the first GREEN walk, then replayed via context.routeFromHAR on later walks so the
  // same trail can't green/red on live backend state alone); kind='trace' rows are per-RUN debug
  // artifacts (screenshots+snapshots) opened in `npx playwright show-trace`. Idempotent CREATE,
  // appended at the VERY END of applySchema per the additive-migration rule.
  await c.execute(`CREATE TABLE IF NOT EXISTS walk_artifacts (
       id TEXT PRIMARY KEY,
       project_id TEXT NOT NULL,
       trail_id TEXT,
       run_id TEXT,
       kind TEXT NOT NULL,
       artifact_gz TEXT NOT NULL,
       byte_size INTEGER,
       created_at INTEGER NOT NULL
     )`).catch((e: any) => console.warn("walk_artifacts CREATE skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS walk_artifact_trail_idx ON walk_artifacts(project_id, trail_id, kind, created_at)")
    .catch((e: any) => console.warn("walk_artifact_trail_idx skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS walk_artifact_run_idx ON walk_artifacts(project_id, run_id, kind)")
    .catch((e: any) => console.warn("walk_artifact_run_idx skipped:", e?.message || e))
  // KLAVITYKLA-364: per-AutoSim-replay COGS instrumentation. A replay is deterministic (Tier-0 cached
  // selector, ZERO LLM calls); the only billable calls in a walk are Tier-1 self-heals logged as
  // ai_calls type='reheal'. So true cost-per-replay = SUM(cost_usd) of that run's reheal rows.
  //   • ai_calls.run_id  — links a reheal call to the walk/trail_run that produced it (NULL on legacy
  //     rows and on non-walk calls). Indexed so the per-run SUM is cheap.
  //   • trail_runs.replay_cost_usd — the measured $/replay for that run, summed + stamped by finishWalk.
  if (needCol("ai_calls", "run_id")) await c.execute("ALTER TABLE ai_calls ADD COLUMN run_id TEXT")
    .catch((e: any) => console.warn("ai_calls.run_id ALTER skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS ai_calls_run_idx ON ai_calls (run_id) WHERE run_id IS NOT NULL")
    .catch((e: any) => console.warn("ai_calls_run_idx skipped:", e?.message || e))
  if (needCol("trail_runs", "replay_cost_usd")) await c.execute("ALTER TABLE trail_runs ADD COLUMN replay_cost_usd REAL")
    .catch((e: any) => console.warn("trail_runs.replay_cost_usd ALTER skipped:", e?.message || e))
  // KLAVITYKLA-287 (JTBD 5.8): per-project manual-export policy. 'admins_only' (default, current
  // behavior) | 'members_export' (members export directly) | 'members_request' (members raise an
  // export request an admin approves). Appended at the VERY END of applySchema (idempotent needCol);
  // "projects" is NOT in ALTERED_TABLES' introspection set, so query the column set directly here.
  {
    const cols = (await loadTableColumns(c, ["projects"])).get("projects") ?? new Set<string>()
    if (!cols.has("export_policy")) {
      await c.execute("ALTER TABLE projects ADD COLUMN export_policy TEXT NOT NULL DEFAULT 'admins_only'")
        .catch((e: any) => console.warn("projects.export_policy ALTER skipped:", e?.message || e))
    }
    // Snap routing: how a HUMAN Snap report is handled once a tracker connector is configured.
    // 'autofile' (default) → file straight into the tracker on submit via the existing auto-copy path;
    // 'review' → hold in New reports for manual "Send to Jira" transfer. Governs human Snaps only —
    // Sim/AutoSim reports keep their own triage/auto-copy behavior. Additive, idempotent needCol.
    if (!cols.has("snap_routing")) {
      await c.execute("ALTER TABLE projects ADD COLUMN snap_routing TEXT NOT NULL DEFAULT 'autofile'")
        .catch((e: any) => console.warn("projects.snap_routing ALTER skipped:", e?.message || e))
    }
  }
  // KLAVITYKLA-287: export_requests — a member's pending request to export a ticket to a connector,
  // surfaced to admins for one-click approval. status: 'pending' | 'approved' | 'rejected'.
  // export_id links to the ticket_exports row produced on approval (NULL until approved).
  await c.execute(`CREATE TABLE IF NOT EXISTS export_requests (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    feedback_id TEXT NOT NULL,
    connector_id TEXT NOT NULL,
    requested_by TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    resolved_by TEXT,
    export_id TEXT,
    created_at INTEGER NOT NULL,
    resolved_at INTEGER
  )`).catch((e: any) => console.warn("export_requests CREATE skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS export_req_proj_idx ON export_requests (project_id, status, created_at)")
    .catch((e: any) => console.warn("export_req_proj_idx skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS export_req_fb_idx ON export_requests (feedback_id, status)")
    .catch((e: any) => console.warn("export_req_fb_idx skipped:", e?.message || e))
  // KLA-551 (connector export failsafe): persistent "needs mapping" queue + attention flag on the
  // connector row. pending_mappings is a JSON list of {field,requested_name,first_seen,count,
  // sample_finding_id}; needs_attention is a 0/1 flag the dashboard surfaces so a defaulted export is
  // never silently lost. Both are additive/back-compat (null/0 on existing rows).
  if (needCol("connectors", "pending_mappings")) await c.execute("ALTER TABLE connectors ADD COLUMN pending_mappings TEXT")
    .catch((e: any) => console.warn("connectors.pending_mappings ALTER skipped:", e?.message || e))
  if (needCol("connectors", "needs_attention")) await c.execute("ALTER TABLE connectors ADD COLUMN needs_attention INTEGER NOT NULL DEFAULT 0")
    .catch((e: any) => console.warn("connectors.needs_attention ALTER skipped:", e?.message || e))
  // KLA-551: export_outbox — a VISIBLE, retryable queue for exports that FAILED TO CREATE ENTIRELY
  // (tracker 5xx / network). Instead of dropping the finding after recording a failed ticket_exports
  // row, we enqueue it here and a background sweep retries with backoff. status: 'pending' | 'done' |
  // 'dead' (gave up after max attempts — stays visible for a human).
  await c.execute(`CREATE TABLE IF NOT EXISTS export_outbox (
    id TEXT PRIMARY KEY,
    feedback_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    connector_id TEXT NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    next_attempt_at INTEGER NOT NULL,
    created_by TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`).catch((e: any) => console.warn("export_outbox CREATE skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS export_outbox_due_idx ON export_outbox (status, next_attempt_at)")
    .catch((e: any) => console.warn("export_outbox_due_idx skipped:", e?.message || e))
  await c.execute("CREATE INDEX IF NOT EXISTS export_outbox_proj_idx ON export_outbox (project_id, status)")
    .catch((e: any) => console.warn("export_outbox_proj_idx skipped:", e?.message || e))
  // P3 (QA): stop two concurrent enqueues from both SELECT-then-INSERTing a duplicate PENDING row for
  // the same (feedback,connector). A partial UNIQUE index makes "at most one pending row per pair" a DB
  // invariant so the loser of an INSERT race hits a constraint (enqueueExportOutbox catches it and re-
  // arms the winner instead). Additive + IF NOT EXISTS; if a prod DB already has duplicate pending rows
  // the CREATE just skips (caught below) — no double-FILING results anyway (the sweep's atomic claim +
  // findPriorSuccessfulExport precheck already dedupe at file time), this only tidies the queue forward.
  await c.execute("CREATE UNIQUE INDEX IF NOT EXISTS export_outbox_pending_uniq ON export_outbox (feedback_id, connector_id) WHERE status='pending'")
    .catch((e: any) => console.warn("export_outbox_pending_uniq skipped:", e?.message || e))
  // KLAVITYKLA-149: persist the wizard-picked judge/reviewer Sim so it survives a resume and lands on the
  // crystallized Trail. (Relocated to the end of applySchema per the append-only migration rule.)
  if (needCol("author_sessions", "judge_persona_id")) await c.execute("ALTER TABLE author_sessions ADD COLUMN judge_persona_id TEXT")
    .catch((e: any) => console.warn("author_sessions.judge_persona_id ALTER skipped:", e?.message || e))
  // Test case parameter values a recording typed ({name: value}); the crystallized Trail keeps them so a replay can swap in fresh ones.
  for (const t of ["author_sessions", "trails"]) {
    if (needCol(t, "param_values_json")) await c.execute(`ALTER TABLE ${t} ADD COLUMN param_values_json TEXT`)
      .catch((e: any) => console.warn(`${t}.param_values_json ALTER skipped:`, e?.message || e))
  }
  // A replay's swap {recorded value: this run's value}, so its results / PDF name steps with the values it really typed.
  if (needCol("trail_runs", "param_swap_json")) await c.execute("ALTER TABLE trail_runs ADD COLUMN param_swap_json TEXT")
    .catch((e: any) => console.warn("trail_runs.param_swap_json ALTER skipped:", e?.message || e))
  // KLAVITYKLA-116: plain-language diagnosis (cause + remedy) attached to a RED verification walk.
  if (needCol("author_sessions", "red_cause_json")) await c.execute("ALTER TABLE author_sessions ADD COLUMN red_cause_json TEXT")
    .catch((e: any) => console.warn("author_sessions.red_cause_json ALTER skipped:", e?.message || e))
  // KLA-550: /api/v1/runs — persist the caller's git metadata ({sha,pr,branch}) on the walk row so a
  // run's results attach to the commit/PR that triggered it. Additive, nullable JSON; legacy rows null.
  if (needCol("trail_runs", "git_json")) await c.execute("ALTER TABLE trail_runs ADD COLUMN git_json TEXT")
    .catch((e: any) => console.warn("trail_runs.git_json ALTER skipped:", e?.message || e))
  // KLA-550: idempotency ledger for POST /api/v1/runs. A retried create carrying the same
  // Idempotency-Key (scoped per project) returns the ORIGINAL run instead of launching a new walk.
  // PRIMARY KEY (project_id, idempotency_key) makes the mapping atomic + project-scoped.
  await c.execute(`CREATE TABLE IF NOT EXISTS api_idempotency (
    project_id TEXT NOT NULL,
    idempotency_key TEXT NOT NULL,
    run_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (project_id, idempotency_key)
  )`).catch((e: any) => console.warn("api_idempotency CREATE skipped:", e?.message || e))
  // KD: "Upload & Extract" closed mid-review lost all progress with no way back, even though the
  // document's requirements/scenarios were already saved. Tracks which wizard screen the user last
  // reached on this document ('review'|'scenarios'|'details'), so reopening it as a Draft
  // (lib/requirements-store.ts updateDocStep) resumes on the SAME screen instead of always one fixed step.
  if (needCol("autosim_requirement_docs", "last_step")) await c.execute("ALTER TABLE autosim_requirement_docs ADD COLUMN last_step TEXT")
    .catch((e: any) => console.warn("autosim_requirement_docs.last_step ALTER skipped:", e?.message || e))
  // Automated test-case categorization (Functional/Smoke/Regression/API Testing). Nullable + no backfill:
  // rowToTestCase() in lib/autosim-projects.ts already reads a missing/unrecognized value as "functional".
  if (needCol("autosim_test_cases", "category")) await c.execute("ALTER TABLE autosim_test_cases ADD COLUMN category TEXT").catch((e: any) =>
    console.warn("autosim_test_cases.category ALTER skipped:", e?.message || e))
}

// ── KLA-550: /api/v1/runs helpers (idempotency ledger + per-run git metadata) ──

/** Look up the run_id a prior create stored under (projectId, idempotencyKey). Null when unseen. */
export async function getIdempotentRunId(projectId: string, idempotencyKey: string): Promise<string | null> {
  const r = await db!.execute({
    sql: "SELECT run_id FROM api_idempotency WHERE project_id=? AND idempotency_key=?",
    args: [projectId, idempotencyKey],
  })
  return r.rows.length ? String((r.rows[0] as any).run_id) : null
}

/**
 * Record (projectId, idempotencyKey) -> runId. INSERT OR IGNORE so a race where two retries land at
 * once keeps whichever row won; the caller re-reads getIdempotentRunId to converge on the winner.
 */
export async function saveIdempotentRunId(projectId: string, idempotencyKey: string, runId: string): Promise<void> {
  await db!.execute({
    sql: "INSERT OR IGNORE INTO api_idempotency (project_id, idempotency_key, run_id, created_at) VALUES (?, ?, ?, ?)",
    args: [projectId, idempotencyKey, runId, Date.now()],
  })
}

/**
 * KLA-560: prune api_idempotency rows older than `olderThanMs` (default 48h). The ledger only needs to
 * outlive a client's retry window, but nothing pruned it, so it grew unbounded. Wired into the periodic
 * retention sweep (retention.ts). Returns the number of rows deleted; best-effort (never throws).
 */
export async function pruneIdempotency(olderThanMs = 48 * 60 * 60 * 1000, now = Date.now()): Promise<number> {
  if (!db) return 0
  const cutoff = now - Math.max(olderThanMs, 0)
  try {
    const r = await db.execute({
      sql: "DELETE FROM api_idempotency WHERE created_at < ?",
      args: [cutoff],
    })
    return Number((r as any).rowsAffected ?? 0)
  } catch (e: any) {
    console.warn("pruneIdempotency failed:", e?.message || e)
    return 0
  }
}

/** Persist git metadata (already JSON-stringified) on a walk row. Best-effort/no-op on empty. */
export async function saveWalkGit(projectId: string, runId: string, gitJson: string | null): Promise<void> {
  if (!gitJson) return
  await db!.execute({
    sql: "UPDATE trail_runs SET git_json=? WHERE project_id=? AND id=?",
    args: [gitJson, projectId, runId],
  })
}

/** Read the git metadata stored on a walk row. Returns the parsed object or null (missing/legacy/bad JSON). */
export async function getWalkGit(projectId: string, runId: string): Promise<Record<string, unknown> | null> {
  try {
    const r = await db!.execute({
      sql: "SELECT git_json FROM trail_runs WHERE project_id=? AND id=?",
      args: [projectId, runId],
    })
    if (!r.rows.length) return null
    const raw = (r.rows[0] as any).git_json
    if (raw == null) return null
    const parsed = JSON.parse(String(raw))
    return parsed && typeof parsed === "object" ? parsed : null
  } catch { return null }
}

// ── schema_meta helpers ──
async function metaGet(c: Client, key: string): Promise<string | null> {
  const r = await c.execute({ sql: "SELECT value FROM schema_meta WHERE key=?", args: [key] })
  return r.rows.length ? String((r.rows[0] as any).value) : null
}
async function metaSet(c: Client, key: string, value: string) {
  await c.execute({ sql: "INSERT INTO schema_meta (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", args: [key, value] })
}

// ── §2.4 migration: single-workspace → accounts/projects. ──
// SAFE: additive only, never drops in this release. IDEMPOTENT: guarded by the migrated_v2 flag,
// and every write is INSERT OR IGNORE / existence-checked so a partial run (flag unset) re-runs
// cleanly with no duplicates. Old personas_v1 / workspaces / memberships are preserved untouched.
export async function migrateV2(c: Client) {
  if (await metaGet(c, "migrated_v2")) return // already migrated — fast no-op on every boot

  // 1. Migrate EXISTING v1 personas only. applySchema owns the canonical project-scoped `personas`
  //    shape; here we only handle a live workspace_id-shaped table from an existing prod DB.
  //    FRESH install: applySchema already created the project-scoped `personas` (no workspace_id),
  //    so the guard below is FALSE → no rename, no junk personas_v1.
  //    EXISTING prod: the live `personas` has workspace_id → rename it to personas_v1, then the
  //    redundant-but-safe CREATE … IF NOT EXISTS re-creates the canonical project-scoped table.
  const hasV1 = await tableExists(c, "personas_v1")
  const hasPersonas = await tableExists(c, "personas")
  if (!hasV1 && hasPersonas && (await columnExists(c, "personas", "workspace_id"))) {
    await c.execute("ALTER TABLE personas RENAME TO personas_v1")
  }
  // Redundant on a fresh install (applySchema already made it); required after the rename above.
  await c.execute(`CREATE TABLE IF NOT EXISTS personas (
       id TEXT PRIMARY KEY, project_id TEXT NOT NULL, source_transcript_id TEXT,
       name TEXT NOT NULL, role TEXT, type TEXT NOT NULL DEFAULT 'client',
       initials TEXT, accent TEXT, summary TEXT, insights_json TEXT, avatar TEXT,
       created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`)
  await c.execute("CREATE INDEX IF NOT EXISTS persona_proj_idx ON personas (project_id, created_at)")

  // 2. workspaces → accounts + default project. owner_email = first admin (membership created_at ASC).
  const wsRows = (await c.execute("SELECT id, name, created_at FROM workspaces")).rows as any[]
  for (const w of wsRows) {
    const wid = String(w.id)
    const firstAdmin = (await c.execute({
      sql: "SELECT email FROM memberships WHERE workspace_id=? AND role='admin' ORDER BY created_at ASC LIMIT 1",
      args: [wid],
    })).rows[0] as any
    const ownerEmail = firstAdmin ? String(firstAdmin.email) : ""
    await c.execute({
      sql: "INSERT OR IGNORE INTO accounts (id,name,owner_email,created_at) VALUES (?,?,?,?)",
      args: [wid, String(w.name), ownerEmail, Number(w.created_at)],
    })
    await c.execute({
      sql: `INSERT OR IGNORE INTO projects (id,account_id,name,status,review_mode,review_budget_daily,observability_mode,created_at,updated_at)
            VALUES (?,?,?,?,?,?,?,?,?)`,
      args: ["proj_" + wid, wid, "Default Project", "active", "auto", 200, "named", Number(w.created_at), Number(w.created_at)],
    })
  }

  // 3. memberships → account_members (first admin→owner, other admins→admin, user→member)
  //    + project_members (admin→admin, else member).
  for (const w of wsRows) {
    const wid = String(w.id)
    const mems = (await c.execute({
      sql: "SELECT email, role, created_at FROM memberships WHERE workspace_id=? ORDER BY created_at ASC",
      args: [wid],
    })).rows as any[]
    let firstAdminSeen = false
    for (const m of mems) {
      const email = String(m.email), role = String(m.role), createdAt = Number(m.created_at)
      let acctRole: string
      if (role === "admin") {
        if (!firstAdminSeen) { acctRole = "owner"; firstAdminSeen = true } else acctRole = "admin"
      } else acctRole = "member"
      await c.execute({
        sql: "INSERT OR IGNORE INTO account_members (id,account_id,email,account_role,created_at) VALUES (?,?,?,?,?)",
        args: ["am_" + wid + "_" + email, wid, email, acctRole, createdAt],
      })
      await c.execute({
        sql: "INSERT OR IGNORE INTO project_members (id,project_id,email,project_role,invited_by,created_at) VALUES (?,?,?,?,?,?)",
        args: ["pm_" + wid + "_" + email, "proj_" + wid, email, role === "admin" ? "admin" : "member", null, createdAt],
      })
    }
  }

  // 4. personas_v1 → project-scoped personas (keep insights_json as-is; P3 normalizes to sim_traits).
  if (await tableExists(c, "personas_v1")) {
    const ps = (await c.execute("SELECT * FROM personas_v1")).rows as any[]
    for (const p of ps) {
      const wid = String(p.workspace_id)
      await c.execute({
        sql: `INSERT OR IGNORE INTO personas
              (id,project_id,source_transcript_id,name,role,type,initials,accent,summary,insights_json,avatar,created_at,updated_at)
              VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        args: [String(p.id), "proj_" + wid, null, String(p.name), p.role ?? null,
               String(p.type || "client"), p.initials ?? null, p.accent ?? null, p.summary ?? null,
               p.insights_json ?? null, p.avatar ?? null, Number(p.created_at), Number(p.updated_at)],
      })
    }
  }

  // 5. re-scope workspace integrations → project (owner_id reuses id: 'proj_'||workspace_id).
  //    Collision-safe + idempotent + non-lossy: copy each workspace row to a project row via
  //    INSERT OR IGNORE (a pre-existing 'proj_'+wid project row is PRESERVED — no PK throw on a
  //    half-migrated/retried state), then drop the now-redundant workspace rows. A second run finds
  //    no scope='workspace' rows → both statements are no-ops: zero duplicates, zero errors, no loss.
  await c.execute(
    `INSERT OR IGNORE INTO integrations (scope, owner_id, integration, config_json, updated_at)
     SELECT 'project', 'proj_'||owner_id, integration, config_json, updated_at
     FROM integrations WHERE scope='workspace'`,
  )
  await c.execute("DELETE FROM integrations WHERE scope='workspace'")

  // 6. flag LAST — only after every step above succeeded.
  await metaSet(c, "migrated_v2", String(Date.now()))
}

// ── Plane→connector one-time migration (guarded by schema_meta flag). ──
// For every integrations row with scope='project' and integration='plane', insert a connectors
// row (type='plane', auto_copy=1, enabled=1, config carries the existing encrypted token verbatim).
// Idempotent: guarded by the connectors_plane_migrated flag.
export async function migrateConnectorsPlane(c: Client) {
  if (await metaGet(c, "connectors_plane_migrated")) return // already done — fast no-op on every boot

  const rows = (await c.execute(
    "SELECT owner_id, config_json FROM integrations WHERE scope='project' AND integration='plane'"
  )).rows as any[]
  for (const row of rows) {
    const projectId = String(row.owner_id)
    const rawCfg = row.config_json ? JSON.parse(String(row.config_json)) : {}
    // carry token_enc across as key 'token' (encrypted — not decrypted here)
    const config: Record<string, string> = {}
    if (rawCfg.token_enc) config.token = String(rawCfg.token_enc)
    if (rawCfg.host) config.host = String(rawCfg.host)
    if (rawCfg.workspace) config.workspace = String(rawCfg.workspace)
    if (rawCfg.projectId) config.project_id = String(rawCfg.projectId)
    const id = "conn_" + crypto.randomUUID()
    await c.execute({
      sql: `INSERT OR IGNORE INTO connectors (id,project_id,type,name,config,auto_copy,enabled,created_at,created_by)
            VALUES (?,?,?,?,?,?,?,?,?)`,
      args: [id, projectId, "plane", "Plane (migrated)", JSON.stringify(config), 1, 1, Date.now(), null],
    })
  }
  await metaSet(c, "connectors_plane_migrated", String(Date.now()))
}

// ── KLAVITYKLA-288: retire the legacy PERSONAL (per-user) Plane connection. ──
// The extension options page used to store a Plane connection at scope='user', owner_id=<email>,
// and POST /api/feedback pushed inline with it. That inline path is gone — so any user who still
// has a personal connection would silently stop filing to Plane. This one-time migration folds
// each personal connection into the connector system so nothing is lost.
//
// Scoping rule (deliberate, security-relevant): a personal token is only ever copied into projects
// belonging to an account the user OWNS (accounts.owner_email = their email). We never push someone's
// personal API token into a project owned by a different account — that would leak the secret to
// teammates who could read it back through the connector surface.
//
// Double-file safety: a project that already has ANY type='plane' connector is skipped, so a project
// can never end up with two Plane connectors both auto-copying the same report.
// Idempotent: guarded by the connectors_plane_personal_migrated flag, and re-running after the flag
// is cleared is still safe because of the per-project "already has a plane connector" check.
export async function migrateConnectorsPlanePersonal(c: Client) {
  if (await metaGet(c, "connectors_plane_personal_migrated")) return // already done — fast no-op

  const rows = (await c.execute(
    "SELECT owner_id, config_json FROM integrations WHERE scope='user' AND integration='plane'"
  )).rows as any[]
  for (const row of rows) {
    const email = String(row.owner_id || "").toLowerCase()
    if (!email) continue
    const rawCfg = row.config_json ? JSON.parse(String(row.config_json)) : {}
    // An incomplete personal connection could never have filed anything — don't materialize it.
    if (!rawCfg.token_enc || !rawCfg.workspace || !rawCfg.projectId) continue
    const config: Record<string, string> = {
      token: String(rawCfg.token_enc), // stays ENCRYPTED — never decrypted here
      workspace: String(rawCfg.workspace),
      project_id: String(rawCfg.projectId),
    }
    if (rawCfg.host) config.host = String(rawCfg.host)

    const projects = (await c.execute({
      sql: `SELECT p.id AS id FROM projects p
              JOIN accounts a ON a.id = p.account_id
             WHERE LOWER(a.owner_email) = ?`,
      args: [email],
    })).rows as any[]
    for (const p of projects) {
      const projectId = String(p.id)
      const existing = (await c.execute({
        sql: "SELECT id FROM connectors WHERE project_id=? AND type='plane' LIMIT 1",
        args: [projectId],
      })).rows
      if (existing.length) continue // already covered — adding another would double-file
      await c.execute({
        sql: `INSERT INTO connectors (id,project_id,type,name,config,auto_copy,enabled,created_at,created_by)
              VALUES (?,?,?,?,?,?,?,?,?)`,
        args: ["conn_" + crypto.randomUUID(), projectId, "plane", "Plane (migrated from personal connection)",
               JSON.stringify(config), 1, 1, Date.now(), email],
      })
    }
  }
  await metaSet(c, "connectors_plane_personal_migrated", String(Date.now()))
}

// ── One-time retroactive triage backfill (guarded by schema_meta flag). ──
// Legacy rows were all 'open'. Re-apply the auto-accept rule so non-high, non-recurring items
// move into the triage queue. Idempotent via flag.
export async function backfillTriageV1(c: Client) {
  if (await metaGet(c, "triage_backfill_v1")) return
  await c.execute({
    sql: `UPDATE feedback SET status='new'
          WHERE status='open' AND COALESCE(priority, severity, '') NOT IN ('high', 'urgent') AND recurrence_count < 3`,
  })
  await metaSet(c, "triage_backfill_v1", String(Date.now()))
}

// ── C1 fix: one-time backfill of pre-existing 'draft' trails to 'active'. ──
// Context: trails.status defaulted 'draft' and nothing ever set 'active' before the AutoSims F1
// branch shipped the draft-gate. Every pre-existing trail was therefore silently 'draft', causing
// walkTrail to suppress ALL findings for ALL live trails. This one-time guarded backfill promotes
// every draft trail that was NOT intentionally created through the new LLM authoring flow (those
// are identified by a corresponding author_sessions row with trail_id set).
// Idempotent: guarded by schema_migrations key 'trails_status_backfill_2026_07_03'.
export async function backfillTrailStatus(c: Client): Promise<{ activated: number }> {
  const migKey = "trails_status_backfill_2026_07_03"
  const already = await c.execute({ sql: "SELECT key FROM schema_migrations WHERE key=?", args: [migKey] })
  if (already.rows.length) return { activated: 0 }
  const r = await c.execute({
    sql: `UPDATE trails SET status='active', updated_at=?
          WHERE status='draft'
            AND id NOT IN (SELECT trail_id FROM author_sessions WHERE trail_id IS NOT NULL)`,
    args: [Date.now()],
  })
  const activated = Number(r.rowsAffected ?? 0)
  await c.execute({ sql: "INSERT INTO schema_migrations (key, applied_at) VALUES (?, ?)", args: [migKey, Date.now()] })
  console.log(`[backfillTrailStatus] activated ${activated} pre-existing draft trail(s) → active`)
  return { activated }
}

// Authoring runs in-process holding the walk slot; a service restart (the merge-train restarts on
// every deploy) kills it mid-flight and leaves its author_sessions row 'running' forever — the UI
// polls a zombie. Boot sweep: every 'running' session that is not demonstrably alive is ended. Observed live 2026-07-04.
// R1 (A4): blue/green deploys run two processes against one DB, so a row with a FRESH heartbeat may belong to the other
// slot - leave it to the stale reaper. Rows with no heartbeat (pre-KLA-55) are swept.
// R1 (A1): a row with a USABLE checkpoint (the single shared rule in lib/author-checkpoint.ts) is resumable -> 'stalled';
// anything else has nothing to resume -> 'failed'.
async function endRunningAuthorSessions(
  c: Client, beatSql: string, beatArgs: any[],
  reasons: { resumable: string; failed: string },
): Promise<number> {
  const rows = await c.execute({ sql: `SELECT id, checkpoint_json FROM author_sessions WHERE status='running' AND ${beatSql}`, args: beatArgs })
  let swept = 0
  for (const row of rows.rows as any[]) {
    const resumable = usableCheckpointFromJson(row.checkpoint_json) !== null
    // Re-assert the 'running' + heartbeat predicate so a session that beats between the SELECT and this UPDATE is left alone.
    const r = await c.execute({
      sql: `UPDATE author_sessions SET status=?, stall_reason=?, updated_at=? WHERE id=? AND status='running' AND ${beatSql}`,
      args: [resumable ? "stalled" : "failed", resumable ? reasons.resumable : reasons.failed, Date.now(), row.id, ...beatArgs],
    })
    swept += Number(r.rowsAffected ?? 0)
  }
  return swept
}

// R2: a prior session sits in `resuming` while a resume child owns it. If that child is gone, or ended in failure, nothing else would
// ever move the prior again - its checkpoint would be unreachable. Runs after the child sweep, from BOTH the boot sweep and the
// stale reaper, so it also sees the children those sweeps just ended. Idempotent: a crash part-way is simply redone next tick.
//   - child row missing AND the claim older than the grace window   -> prior restored to 'stalled'
//   - child 'failed' (retryable failure / process died)             -> prior restored to 'stalled', carrying the child's latest USABLE
//                                                                      checkpoint if it is further along than the prior's (one transaction)
//   - child 'failed' because the USER cancelled                     -> prior terminal 'failed' (never made resumable again; no transfer)
//   - child running / crystallized / stalled / needs_auth           -> untouched (live, or the prior was consumed by progress)
// Every UPDATE re-asserts `status='resuming' AND resumed_by=<that child>` (and the child's state), so it can never act on a claim a
// newer attempt has since taken. Restoring never touches updated_at, so it cannot extend the seven-day retention window.
//
// BLUE/GREEN: an OLD (pre-R2) process claims with two statements (UPDATE prior, then INSERT child) and stamps updated_at=now when it
// claims. A claim with no child row is therefore only provably orphaned once it is older than RESUME_CLAIM_GHOST_GRACE_MS; inside the
// window the old process is (at most milliseconds) from inserting its child. New-code claims are one transaction and can never be
// ghosts, so the window never delays recovery of anything R2 itself created. Needs clocks of the two slots to agree to within seconds.
export const RESUME_CLAIM_GHOST_GRACE_MS = 5 * 60 * 1000
export async function recoverOrphanedResumeClaims(c: Client, ghostGraceMs = RESUME_CLAIM_GHOST_GRACE_MS): Promise<number> {
  const ghostCutoff = Date.now() - ghostGraceMs
  const rows = await c.execute(`SELECT p.id AS pid, p.project_id AS proj, p.resumed_by AS rby, p.updated_at AS pupd, p.checkpoint_json AS pcp,
                                       ch.id AS cid, ch.status AS cstatus, ch.stall_reason AS creason, ch.checkpoint_json AS ccp
                                FROM author_sessions p LEFT JOIN author_sessions ch ON ch.id = p.resumed_by AND ch.project_id = p.project_id
                                WHERE p.status='resuming'`)
  let recovered = 0
  for (const r of rows.rows as any[]) {
    if (r.cid == null) {                                                         // ghost: claim without a child row
      if (Number(r.pupd) >= ghostCutoff) continue                                // too fresh: an old process may be about to insert the child
      const res = await c.execute({
        sql: `UPDATE author_sessions SET status='stalled', resumed_by=NULL
              WHERE id=? AND project_id=? AND status='resuming' AND resumed_by IS ? AND updated_at < ?
                AND NOT EXISTS (SELECT 1 FROM author_sessions x WHERE x.id IS ?)`,
        args: [r.pid, r.proj, r.rby ?? null, ghostCutoff, r.rby ?? null],
      })
      recovered += Number(res.rowsAffected ?? 0)
      continue
    }
    if (String(r.cstatus) !== "failed") continue
    const cancelled = String(r.creason) === "cancelled by user"
    const stmts: Array<{ sql: string; args: any[] }> = []
    if (!cancelled && r.ccp != null && isNewerUsableCheckpoint(usableCheckpointFromJson(r.ccp), usableCheckpointFromJson(r.pcp))) {
      stmts.push({
        sql: `UPDATE author_sessions SET checkpoint_json=?
              WHERE id=? AND project_id=? AND status='resuming' AND resumed_by=?
                AND EXISTS (SELECT 1 FROM author_sessions x WHERE x.id=? AND x.status='failed' AND x.checkpoint_json=?)`,
        args: [String(r.ccp), r.pid, r.proj, r.rby, r.rby, String(r.ccp)],
      })
    }
    stmts.push({
      sql: `UPDATE author_sessions SET ${cancelled ? "status='failed', stall_reason='resume cancelled by user'" : "status='stalled', resumed_by=NULL"}
            WHERE id=? AND project_id=? AND status='resuming' AND resumed_by=? AND EXISTS (SELECT 1 FROM author_sessions x WHERE x.id=? AND x.status='failed')`,
      args: [r.pid, r.proj, r.rby, r.rby],
    })
    const rs = await c.batch(stmts, "write")
    recovered += Number(rs[rs.length - 1].rowsAffected ?? 0)
  }
  if (recovered) console.log(`[author-sessions] recovered ${recovered} orphaned resume claim(s)`)
  return recovered
}

export async function sweepOrphanedAuthorSessions(c: Client, freshMs = DEFAULT_STALE_MS): Promise<{ swept: number }> {
  const swept = await endRunningAuthorSessions(c, "(last_beat_at IS NULL OR last_beat_at < ?)", [Date.now() - freshMs], {
    resumable: "interrupted by a server restart - Resume to continue from the last checkpoint",
    failed: "interrupted by a server restart - please retry",
  })
  if (swept) console.log(`[author-sessions] swept ${swept} orphaned running session(s) → stalled/failed`)
  await recoverOrphanedResumeClaims(c)
  return { swept }
}

// KLA-55: Boot sweep for trail_runs — finalize any walk left 'running' from a previous process.
// At boot no walk can legitimately be in flight (single-process, walk slot model), so every
// 'running' row is from a crashed/OOM-killed process. Mark them red with a clear reason.
// R5 (A4, same rule as authoring): blue/green deploys run two processes against one DB, so a running walk with a FRESH heartbeat
// may belong to the OTHER slot - it is left alone (the stale reaper takes it if its beat stops). No beat at all -> swept.
export async function sweepOrphanedWalks(c: Client, freshMs = DEFAULT_STALE_MS): Promise<{ swept: number }> {
  const swept = await endRunningWalks(c, { kind: "server_restart", error: "interrupted by a server restart" },
    "(last_beat_at IS NULL OR last_beat_at < ?)", [Date.now() - freshMs])
  if (swept) console.log(`[trail-runs] swept ${swept} orphaned running walk(s) → red`)
  return { swept }
}

// ── R5: accurate, idempotent, race-safe ending of a walk whose worker is gone ─────────────────────────────────────────────
export type WalkInterruptKind = "worker_killed" | "worker_crashed" | "heartbeat_stale" | "server_restart" | "cancelled"
export interface WalkInterruption { kind: WalkInterruptKind; error: string; detail?: Record<string, unknown> }

/** What the interrupted walk had durably recorded. The step AFTER the last recorded one may have been mid-flight: if it was a
 *  business-changing action its result is UNKNOWN, so the summary says so instead of implying it did or did not happen. */
export async function interruptedWalkSummary(c: Client, runId: string, why: WalkInterruption): Promise<Record<string, unknown>> {
  const rs = await c.execute({ sql: `SELECT idx, verdict, diagnosis FROM run_steps WHERE run_id=? ORDER BY idx`, args: [runId] }).catch(() => ({ rows: [] as any[] }))
  const rows = rs.rows as any[]
  const outcomes: Record<string, number> = { executed: 0, skipped_already_done: 0, failed: 0, blocked_uncertain: 0 }
  for (const r of rows) {
    const o = r.diagnosis === "blocked_uncertain" ? "blocked_uncertain" : r.diagnosis === "skipped_already_done" ? "skipped_already_done" : String(r.verdict) === "red" ? "failed" : "executed"
    outcomes[o]++
  }
  const last = rows.length ? Number(rows[rows.length - 1].idx) : null
  return {
    failureKind: "crash", error: why.error, interruptedBy: why.kind, ...(why.detail ? { interruption: why.detail } : {}),
    stepOutcomes: outcomes, recordedSteps: rows.length, lastRecordedStepIdx: last,
    // honest about what is NOT known (R5): the in-flight step is neither "executed" nor "failed".
    inFlightStepUnknown: true,
    outcomeUncertain: `the run ended abnormally (${why.error}); the step after the last recorded one (${last == null ? "the first step" : "step index " + (last + 1)}) may have been in progress, so if it was a business-changing action it is unknown whether it was applied. Nothing was retried. Replaying is safe: the replay re-checks the live state before every business-changing action and will not repeat one that is already done.`,
  }
}

/** End ONE running walk as interrupted. Idempotent and race-safe: the UPDATE re-asserts status='running' and the caller's
 *  liveness predicate, so a walk that finished, was already ended, or beat again in the meantime is left alone. Returns true if THIS call ended it. */
export async function finalizeInterruptedWalk(c: Client, runId: string, why: WalkInterruption, beatSql = "1=1", beatArgs: any[] = []): Promise<boolean> {
  const summary = await interruptedWalkSummary(c, runId, why)
  const r = await c.execute({
    sql: `UPDATE trail_runs SET status='red', finished_at=?, summary_json=? WHERE id=? AND status='running' AND ${beatSql}`,
    args: [Date.now(), JSON.stringify(summary), runId, ...beatArgs],
  })
  return Number(r.rowsAffected ?? 0) > 0
}

async function endRunningWalks(c: Client, why: WalkInterruption, beatSql: string, beatArgs: any[]): Promise<number> {
  const rows = await c.execute({ sql: `SELECT id FROM trail_runs WHERE status='running' AND ${beatSql}`, args: beatArgs })
  let swept = 0
  for (const row of rows.rows as any[]) if (await finalizeInterruptedWalk(c, String(row.id), why, beatSql, beatArgs)) swept++
  return swept
}

// KLA-55: Heartbeat touches — updated at the start of each step/iteration so the stale-reaper
// can distinguish a live walk from a crashed one without needing a restart signal.
/** R8 Step B: is the ownership fence switched on? Read per call so a flag flip needs no restart. OFF by default. */
export function walkOwnerFenceFlag(env: NodeJS.ProcessEnv = process.env): boolean {
  const v = String(env.WALK_OWNER_FENCE ?? "").trim().toLowerCase()
  return v === "1" || v === "true" || v === "on"
}
let _ownerColKnown = false
/** Does trail_runs have owner_id yet? (migration not run => false => the whole feature behaves as legacy instead of erroring). Only a positive answer is cached. */
export async function walkOwnerColumnPresent(c?: Client): Promise<boolean> {
  if (_ownerColKnown) return true
  try {
    const r = await (c ?? db!).execute("PRAGMA table_info(trail_runs)")
    if (r.rows.some((x: any) => String(x.name) === "owner_id")) { _ownerColKnown = true; return true }
  } catch { /* unknown => legacy */ }
  return false
}
/** Test hook: forget the cached column probe (a test DB created without the column). */
export function _resetWalkOwnerColumnProbe(): void { _ownerColKnown = false }
/** The fence is only enforced when the flag is on AND the column exists. */
export async function walkOwnerFenceActive(c?: Client): Promise<boolean> {
  return walkOwnerFenceFlag() && await walkOwnerColumnPresent(c)
}
/** A fresh, unguessable token for ONE walk execution: "<slot>:<uuid>". The slot prefix is diagnostic only (never parsed). The token is a capability: never log it. */
export function mintWalkOwnerId(): string {
  const slot = String(process.env.WALK_SLOT_ID || process.env.DEPLOY_SLOT || `pid${process.pid}`).replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 32) || "slot"
  return `${slot}:${crypto.randomUUID()}`
}
/** Non-reversible short label for logs / errors (the raw token must never be printed). */
export function walkOwnerLabel(ownerId: string | null | undefined): string { return ownerId ? `owner#${sha256hex(ownerId).slice(0, 6)}` : "owner#none" }
/**
 * SQL fragment for the executor-side fence (heartbeat / finish / retry re-arm). Fence OFF => no extra condition (R8 Step A behaviour, byte for byte).
 * Fence ON  => the row must be legacy (owner_id IS NULL) or owned by THIS token. An old-style writer (no token) passes null, and "owner_id = NULL" is never true,
 * so it can only touch legacy rows - it can never corrupt a row that carries an owner.
 */
export function walkOwnerPredicate(active: boolean, ownerId: string | null | undefined): { sql: string; args: any[] } {
  return active ? { sql: " AND (owner_id IS NULL OR owner_id = ?)", args: [ownerId ?? null] } : { sql: "", args: [] }
}

export async function touchWalkHeartbeat(runId: string, c?: Client, ownerId?: string | null): Promise<void> {
  // R5 fence: only a still-running walk takes heartbeats (a reaped / finished row is never touched by its stale worker).
  // R8 (D3): a PAUSED walk (waiting for a secret) is alive too; only terminal rows are fenced out.
  // R8 Step B: with WALK_OWNER_FENCE on, only the row's owner (or anyone, for a legacy NULL-owner row) beats.
  const o = walkOwnerPredicate(await walkOwnerFenceActive(c), ownerId)
  await (c ?? db!).execute({ sql: `UPDATE trail_runs SET last_beat_at=? WHERE id=? AND status IN ('running','paused')${o.sql}`, args: [Date.now(), runId, ...o.args] })
}

export async function touchAuthorHeartbeat(sessionId: string, c?: Client): Promise<void> {
  // R2 fence: only a still-running session takes heartbeats (a recovered / ended row is never touched by its stale worker).
  await (c ?? db!).execute({ sql: `UPDATE author_sessions SET last_beat_at=? WHERE id=? AND status='running'`, args: [Date.now(), sessionId] })
}

// KLA-55: Stale-heartbeat reaper — sweeps rows whose heartbeat is older than thresholdMs.
// Only reaps rows that HAVE a heartbeat (last_beat_at IS NOT NULL) — pre-KLA-55 rows without
// a beat are left for the boot sweep to handle on next restart, not silently reaped here.
const DEFAULT_STALE_MS = Number(process.env.WALK_STALE_MS) || 3 * 60 * 1000

export async function sweepStaleWalks(c: Client, thresholdMs = DEFAULT_STALE_MS): Promise<{ swept: number }> {
  const cutoff = Date.now() - thresholdMs
  // R5: a walk whose worker died BEFORE its first beat has no heartbeat at all; a live walk beats at its first step, so once the
  // row is older than the stale window with still no beat it is dead (previously only a restart could ever clear it).
  const swept = await endRunningWalks(c, { kind: "heartbeat_stale", error: "the walk worker stopped reporting progress (no heartbeat), so the run was ended" },
    "((last_beat_at IS NOT NULL AND last_beat_at < ?) OR (last_beat_at IS NULL AND started_at < ?))", [cutoff, cutoff])
  if (swept) console.log(`[trail-runs] stale reaper swept ${swept} walk(s) → red`)
  return { swept }
}

export async function sweepStaleAuthorSessions(c: Client, thresholdMs = DEFAULT_STALE_MS): Promise<{ swept: number }> {
  // R1 (A1): usable checkpoint (shared rule) -> 'stalled' (resumable); otherwise 'failed'.
  const swept = await endRunningAuthorSessions(c, "(last_beat_at IS NOT NULL AND last_beat_at < ?)", [Date.now() - thresholdMs], {
    resumable: "stale heartbeat - process may have crashed. Resume to continue from the last checkpoint",
    failed: "stale heartbeat — process may have crashed, please retry",
  })
  if (swept) console.log(`[author-sessions] stale reaper swept ${swept} session(s) → stalled/failed`)
  await recoverOrphanedResumeClaims(c)
  return { swept }
}

async function tableExists(c: Client, name: string): Promise<boolean> {
  const r = await c.execute({ sql: "SELECT name FROM sqlite_master WHERE type='table' AND name=?", args: [name] })
  return r.rows.length > 0
}
async function columnExists(c: Client, table: string, col: string): Promise<boolean> {
  try {
    const r = await c.execute(`PRAGMA table_info(${table})`)
    return r.rows.some((x: any) => String(x.name) === col)
  } catch { return false }
}
/** Batch-fetch column sets for multiple tables in parallel (one PRAGMA per table, all concurrent).
 *  Returns a Map<tableName, Set<columnName>>. Unknown/nonexistent tables get an empty Set. */
export async function loadTableColumns(c: Client, tables: string[]): Promise<Map<string, Set<string>>> {
  const entries = await Promise.all(
    tables.map(async (table) => {
      try {
        const r = await c.execute(`PRAGMA table_info(${table})`)
        return [table, new Set(r.rows.map((x: any) => String(x.name)))] as const
      } catch {
        return [table, new Set<string>()] as const
      }
    }),
  )
  return new Map(entries)
}

// ── OTP ──
export async function createOtp(email: string, code: string, expiresAt: number) {
  // Single live code per email (M1): retire any prior unused codes so only the newest can verify.
  // Shrinks the brute-force surface and enforces clean single-use semantics.
  // E2: store sha256hex(code), never the raw 6-digit code — a DB read can't reveal a live login code.
  // OTPs are short-lived + single-live, so no dual-read fallback is needed.
  await db!.execute({ sql: "UPDATE login_otps SET used=1 WHERE email=? AND used=0", args: [email] })
  await db!.execute({ sql: "INSERT INTO login_otps (email,code,expires_at,used) VALUES (?,?,?,0)", args: [email, sha256hex(code), expiresAt] })
}
export async function verifyOtp(email: string, code: string): Promise<boolean> {
  // E2: hash the presented code and compare against the stored hash.
  const r = await db!.execute({ sql: "SELECT rowid FROM login_otps WHERE email=? AND code=? AND used=0 AND expires_at>? ORDER BY expires_at DESC LIMIT 1", args: [email, sha256hex(code), Date.now()] })
  if (!r.rows.length) return false
  await db!.execute({ sql: "UPDATE login_otps SET used=1 WHERE rowid=?", args: [(r.rows[0] as any).rowid] })
  return true
}

// ── users / sessions ──
export async function upsertUser(email: string) {
  await db!.execute({ sql: "INSERT INTO users (email,created_at) VALUES (?,?) ON CONFLICT(email) DO NOTHING", args: [email, Date.now()] })
}

// KLAVITYKLA-324: FIRST-TOUCH WINS. Every SET clause is COALESCE(col, ?) so this only ever fills
// in a currently-NULL column — a returning user who logs back in from a different campaign link
// never has their original acquisition source overwritten. No-op (not even a round-trip) when
// `attr` is null/empty, so a signup with no attribution at all is unaffected.
export async function setUserAttribution(email: string, attr: SanitizedAttr | null): Promise<void> {
  if (!attr) return
  await db!.execute({
    sql: `UPDATE users SET
            utm_source = COALESCE(utm_source, ?),
            utm_medium = COALESCE(utm_medium, ?),
            utm_campaign = COALESCE(utm_campaign, ?),
            utm_term = COALESCE(utm_term, ?),
            utm_content = COALESCE(utm_content, ?),
            attr_referrer = COALESCE(attr_referrer, ?),
            attr_landing_page = COALESCE(attr_landing_page, ?),
            attr_first_seen_at = COALESCE(attr_first_seen_at, ?)
          WHERE email = ?`,
    args: [
      attr.source ?? null, attr.medium ?? null, attr.campaign ?? null, attr.term ?? null, attr.content ?? null,
      attr.referrer ?? null, attr.landing_page ?? null, attr.first_seen_at ?? null,
      email,
    ],
  })
}
// E1: sessions.id stores sha256hex(raw token), never the raw bearer. The caller keeps the RAW `id`
// (it generated it) for the HttpOnly cookie; we only ever persist its hash, so a DB read can't be
// replayed as a session.
export async function createSession(id: string, email: string, expiresAt: number) {
  await db!.execute({ sql: "INSERT INTO sessions (id,email,created_at,expires_at) VALUES (?,?,?,?)", args: [sha256hex(id), email, Date.now(), expiresAt] })
}
export async function getSession(id: string): Promise<string | null> {
  // Primary: look up by hash. Dual-read migration fallback: if no hashed row matches, try the raw id
  // so legacy plaintext sessions minted before E1 keep working until they expire. REMOVE the raw
  // fallback once all pre-E1 sessions have aged out (≤ SESSION_DAYS after deploy).
  let r = await db!.execute({ sql: "SELECT email,expires_at FROM sessions WHERE id=?", args: [sha256hex(id)] })
  if (!r.rows.length) r = await db!.execute({ sql: "SELECT email,expires_at FROM sessions WHERE id=?", args: [id] })
  if (!r.rows.length) return null
  const row = r.rows[0] as any
  if (Number(row.expires_at) < Date.now()) return null
  return String(row.email)
}
export async function deleteSession(id: string) {
  // Delete both the hashed row (E1) and any legacy plaintext row so logout/revoke works during the
  // dual-read migration window.
  await db!.execute({ sql: "DELETE FROM sessions WHERE id=? OR id=?", args: [sha256hex(id), id] })
}

// ── data-retention / TTL sweep helpers (C1) ──
// Each returns the number of rows deleted (or, for screenshots, the s3 keys to delete) so the sweep
// can log a summary and remove the backing S3 objects.
export async function deleteExpiredOtps(now = Date.now()): Promise<number> {
  const r = await db!.execute({ sql: "DELETE FROM login_otps WHERE expires_at < ?", args: [now] })
  return Number(r.rowsAffected || 0)
}
export async function deleteExpiredSessions(now = Date.now()): Promise<number> {
  const r = await db!.execute({ sql: "DELETE FROM sessions WHERE expires_at < ?", args: [now] })
  return Number(r.rowsAffected || 0)
}
// Screenshots are deleted in two steps so the caller can purge the S3 object too: first collect the keys
// of rows past their (non-null) expires_at, then DELETE those rows. Rows with a NULL expires_at never expire.
export async function expiredScreenshotKeys(now = Date.now()): Promise<{ id: string; s3Key: string; thumbKey: string | null }[]> {
  const r = await db!.execute({ sql: "SELECT id, s3_key, thumb_key FROM screenshots WHERE expires_at IS NOT NULL AND expires_at < ?", args: [now] })
  // KD-3247: thumbKey too, so the retention sweep deletes the thumbnail object along with the full image.
  return r.rows.map((x: any) => ({ id: String(x.id), s3Key: String(x.s3_key), thumbKey: x.thumb_key != null ? String(x.thumb_key) : null }))
}
export async function deleteScreenshotRow(id: string): Promise<void> {
  await db!.execute({ sql: "DELETE FROM screenshots WHERE id=?", args: [id] })
}

// ── accounts / projects / two-tier roles (P2) ──
// Back-compat: `workspaceId` in Membership is the ACCOUNT id (== old workspace id), `role` is the
// effective account-level role mapped to the legacy admin|user vocabulary so old callers keep working.
export type Membership = { workspaceId: string; role: string; name: string }
export type ProjectRow = {
  id: string; accountId: string; name: string; status: string
  reviewMode: string; reviewBudgetDaily: number | null; observabilityMode: string
  autosimAuthStatus: string
  createdAt: number; updatedAt: number
  widgetMode: string; widgetCtaUrl: string | null; widgetNotifyEmail: string | null
  // KLA-608 per-project every-bug notifications. slackWebhookUrl is a SECRET (never serialize to the
  // client — the /config GET returns only a `slackConfigured` boolean). bugNotifyEmails = extra alert
  // recipients (empty → fall back to account owner/admins). notifyOnEveryBug = master on/off (default on).
  slackWebhookUrl: string | null
  bugNotifyEmails: string[]
  notifyOnEveryBug: boolean
  // KLA dedup-smart: master switch for merging repeat reports. DEFAULT true (column default 1); legacy rows
  // coerce NULL → true. When false, every submission becomes its own ticket (no "Reported N×" merge).
  dedupEnabled: boolean
  // Mobile SDK publishable key (pk_…), null until generated. Admin read-back only.
  publishableKey: string | null
  widgetReportGate: string
  widgetAutoCaptureErrors: boolean
  instructionsMd?: string | null
  trailsAutofileEnabled: boolean
  // KLA-800: run axe-core WCAG audit during walks (default false). Advisory findings only.
  a11yAuditEnabled: boolean
  // Report-clarity composer helper. DEFAULT true (column default 1). Legacy rows created before the column
  // existed read as true too (the mapper coerces NULL/undefined → true) so the helper is on everywhere.
  reportClarity: boolean
  siteUrl: string | null
  // KLAVITYKLA-287 (JTBD 5.8): who may manually export a ticket to an external tracker.
  // 'admins_only' (default) | 'members_export' | 'members_request'.
  exportPolicy: string
  // Human-Snap routing: 'autofile' (default) files human Snaps into the tracker on submit; 'review'
  // holds them in New reports for manual transfer. Governs HUMAN Snaps only (Sim/AutoSim unaffected).
  snapRouting: string
  // Snap-only project gating: NULL = inherit account plan, "snap" = locked to Snap-only.
  planOverride: string | null
  // KLAVITYKLA-441: ordered auto-labeling rules, applied at ingest (first match wins). [] when unset.
  labelRules: LabelRule[]
  /** projects.modal_config_json parsed (screenshot settings etc.) — {} when unset/garbled. Lets a hot path reuse the row it already holds. */
  modalConfig: Record<string, unknown>
  // Shared-ticket viewer onboarding: per-project share behavior + optional allowlist (JSON emails).
  shareMode: string
  shareAllowlist: string[] | null
}
export const EXPORT_POLICIES = ["admins_only", "members_export", "members_request"] as const
export type ExportPolicy = (typeof EXPORT_POLICIES)[number]
export function normalizeExportPolicy(v: unknown): ExportPolicy {
  const s = String(v ?? "")
  return (EXPORT_POLICIES as readonly string[]).includes(s) ? (s as ExportPolicy) : "admins_only"
}
// Human-Snap routing modes. 'autofile' = file to tracker on submit (default); 'review' = hold for
// manual transfer. Unknown/legacy values normalize to the safe default 'autofile'.
export const SNAP_ROUTINGS = ["autofile", "review"] as const
export type SnapRouting = (typeof SNAP_ROUTINGS)[number]
export function normalizeSnapRouting(v: unknown): SnapRouting {
  const s = String(v ?? "")
  return (SNAP_ROUTINGS as readonly string[]).includes(s) ? (s as SnapRouting) : "autofile"
}
// Per-project shared-ticket behavior. 'teaser' (default) = blurred preview + email-to-unblur;
// 'public' = full ticket to anyone with the link; 'approval'/'auto_join' = Phase 2; 'off' = members
// only. Unknown/legacy values normalize to the safe default 'teaser'.
export const SHARE_MODES = ["teaser", "public", "approval", "auto_join", "off"] as const
export type ShareMode = (typeof SHARE_MODES)[number]
export function normalizeShareMode(v: unknown): ShareMode {
  const s = String(v ?? "")
  return (SHARE_MODES as readonly string[]).includes(s) ? (s as ShareMode) : "teaser"
}
function rowToProject(x: any): ProjectRow {
  return {
    id: String(x.id), accountId: String(x.account_id), name: String(x.name),
    status: String(x.status || "active"), reviewMode: String(x.review_mode || "auto"),
    reviewBudgetDaily: x.review_budget_daily != null ? Number(x.review_budget_daily) : null,
    observabilityMode: String(x.observability_mode || "named"),
    autosimAuthStatus: String(x.autosim_auth_status || "unregistered"),
    createdAt: Number(x.created_at), updatedAt: Number(x.updated_at),
    widgetMode: String(x.widget_mode || "support"),
    widgetCtaUrl: x.widget_cta_url != null ? String(x.widget_cta_url) : null,
    widgetNotifyEmail: x.widget_notify_email != null ? String(x.widget_notify_email) : null,
    slackWebhookUrl: x.slack_webhook_url != null ? String(x.slack_webhook_url) : null,
    dedupEnabled: x.dedup_enabled == null ? true : Number(x.dedup_enabled) !== 0,
    publishableKey: x.publishable_key != null ? String(x.publishable_key) : null,
    bugNotifyEmails: parseEmailList(x.bug_notify_emails),
    // DEFAULT 1: NULL/undefined (pre-column rows) read as enabled; only an explicit 0 disables.
    notifyOnEveryBug: x.notify_on_every_bug == null ? true : Number(x.notify_on_every_bug) !== 0,
    widgetReportGate: ["anonymous", "email", "login"].includes(String(x.widget_report_gate)) ? String(x.widget_report_gate) : "anonymous",
    widgetAutoCaptureErrors: Number(x.widget_auto_capture_errors) === 1,
    instructionsMd: x.instructions_md != null ? String(x.instructions_md) : undefined,
    trailsAutofileEnabled: !!x.trails_autofile_enabled,
    a11yAuditEnabled: !!x.a11y_audit_enabled,
    // Default ON: treat NULL/undefined (pre-column rows) as enabled; only an explicit 0 turns it off.
    reportClarity: x.report_clarity == null ? true : Number(x.report_clarity) !== 0,
    siteUrl: x.site_url != null ? String(x.site_url) : null,
    exportPolicy: normalizeExportPolicy(x.export_policy),
    snapRouting: normalizeSnapRouting(x.snap_routing),
    planOverride: x.plan_override != null ? String(x.plan_override) : null,
    labelRules: sanitizeLabelRules(safeJsonParse(x.label_rules_json)),
    modalConfig: (() => { const m = safeJsonParse(x.modal_config_json); return m && typeof m === "object" && !Array.isArray(m) ? m : {} })(),
    shareMode: normalizeShareMode(x.share_mode),
    shareAllowlist: (() => { try { const a = JSON.parse(String(x.share_allowlist ?? "null")); return Array.isArray(a) ? a.map((e: any) => String(e)) : null } catch { return null } })(),
  }
}

// SHIM over the new model so legacy callsites (membershipsFor(me)[0]) keep working.
// Returns one row per ACCOUNT the user belongs to, role mapped owner|admin→'admin', member→'user'.
export async function membershipsFor(email: string): Promise<Membership[]> {
  const r = await db!.execute({
    sql: `SELECT am.account_id, am.account_role, a.name, am.created_at
          FROM account_members am JOIN accounts a ON a.id=am.account_id
          WHERE am.email=? ORDER BY am.created_at ASC`,
    args: [email],
  })
  return r.rows.map((x: any) => ({
    workspaceId: String(x.account_id),
    role: String(x.account_role) === "member" ? "user" : "admin",
    name: String(x.name),
  }))
}

// "Has any account_members/project_members row" — used for the OTP allowlist bypass.
export async function hasAnyMembership(email: string): Promise<boolean> {
  const r = await db!.execute({
    sql: `SELECT 1 FROM account_members WHERE email=? UNION SELECT 1 FROM project_members WHERE email=? LIMIT 1`,
    args: [email, email],
  })
  return r.rows.length > 0
}

// On first login: ensure account + owner account_member + default project + project-admin member. Idempotent.
// Persist the company domain on an account (used to tell clients from your own team).
export async function setAccountDomain(accountId: string, domain: string): Promise<void> {
  if (!db) return
  await db.execute({ sql: "UPDATE accounts SET domain=? WHERE id=?", args: [domain || null, accountId] })
}

// ── KLA-297: explicit onboarding-completed flag ──────────────────────────────────────────────
// Before this, "has this account been through setup?" was inferred from accounts.domain — but the
// wizard labels that field "Your website · optional", so the signal was wrong in BOTH directions:
// skip it and every /onboarding visit restarted the wizard; fill it and the wizard was unreachable
// forever. onboarded_at (ms epoch, NULL = not finished) is set once, at a wizard EXIT.
export async function markAccountOnboarded(accountId: string, at = Date.now()): Promise<void> {
  if (!db) return
  // COALESCE keeps the FIRST completion timestamp — deliberate re-entry (?again=1) must not
  // rewrite when this account originally finished setup.
  await db.execute({ sql: "UPDATE accounts SET onboarded_at=COALESCE(onboarded_at,?) WHERE id=?", args: [at, accountId] })
}

export async function isAccountOnboarded(accountId: string): Promise<boolean> {
  if (!db) return false
  const r = await db.execute({ sql: "SELECT onboarded_at FROM accounts WHERE id=?", args: [accountId] })
  return r.rows.length > 0 && (r.rows[0] as any).onboarded_at != null
}

// One-shot backfill so no CURRENTLY-onboarded account suddenly gets thrown back into the wizard
// on the deploy that introduces onboarded_at. "Already onboarded" = the old domain signal, OR
// demonstrable prior activity (any feedback in any of the account's projects) — which catches the
// users the domain heuristic was wrong about (they finished the wizard but skipped the optional
// website field). Stamped with created_at: an honest "we don't know exactly when, but before now".
export async function backfillOnboardedAt(c: Client): Promise<{ backfilled: number }> {
  const migKey = "accounts_onboarded_at_backfill_kla297"
  const already = await c.execute({ sql: "SELECT key FROM schema_migrations WHERE key=?", args: [migKey] })
  if (already.rows.length) return { backfilled: 0 }
  const r = await c.execute({
    sql: `UPDATE accounts SET onboarded_at = created_at
          WHERE onboarded_at IS NULL
            AND ( (domain IS NOT NULL AND TRIM(domain) <> '')
               OR id IN (SELECT p.account_id FROM projects p JOIN feedback f ON f.project_id = p.id) )`,
  })
  const backfilled = Number(r.rowsAffected ?? 0)
  await c.execute({ sql: "INSERT INTO schema_migrations (key, applied_at) VALUES (?, ?)", args: [migKey, Date.now()] })
  console.log(`[backfillOnboardedAt] marked ${backfilled} pre-existing account(s) onboarded`)
  return { backfilled }
}

// `attr` (optional): the signing-up user's sanitized first-touch attribution (KLAVITYKLA-324),
// stamped onto the brand-new account row so "which channel produced this paying account" is a
// single query against accounts, no joins. Only applied when THIS call actually creates the
// account (existing.length === 0) — a returning user hitting ensureAccount as a no-op never
// touches account attribution.
export async function ensureAccount(email: string, attr?: SanitizedAttr | null): Promise<Membership[]> {
  const existing = await membershipsFor(email)
  if (existing.length) return existing
  const aid = crypto.randomUUID()
  const local = email.split("@")[0]
  const now = Date.now()
  await db!.execute({ sql: "INSERT OR IGNORE INTO accounts (id,name,owner_email,created_at) VALUES (?,?,?,?)", args: [aid, `${local}'s Workspace`, email, now] })
  await db!.execute({ sql: "INSERT OR IGNORE INTO account_members (id,account_id,email,account_role,created_at) VALUES (?,?,?,?,?)", args: ["am_" + aid + "_" + email, aid, email, "owner", now] })
  await db!.execute({
    sql: `INSERT OR IGNORE INTO projects (id,account_id,name,status,review_mode,review_budget_daily,observability_mode,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?)`,
    args: ["proj_" + aid, aid, "Default Project", "active", "auto", 200, "named", now, now],
  })
  await db!.execute({ sql: "INSERT OR IGNORE INTO project_members (id,project_id,email,project_role,invited_by,created_at) VALUES (?,?,?,?,?,?)", args: ["pm_" + aid + "_" + email, "proj_" + aid, email, "admin", null, now] })
  // #728: mint the globally-unique workspace slug + the default project's ticket key at creation.
  // Race-safe claim (finding 9): retries on a UNIQUE conflict so a concurrent same-name signup never
  // leaves the row un-slugged. Best-effort — never blocks signup (opaque fb_ permalink always works).
  await claimAccountSlug(aid, `${local}'s Workspace`).catch((e: any) => { console.warn("ensureAccount slug mint skipped:", e?.message || e); return null })
  await claimProjectKey(aid, "proj_" + aid, "Default Project").catch((e: any) => { console.warn("ensureAccount key mint skipped:", e?.message || e); return null })
  // Baseline QA Sim: every new project starts with the system-provided QA persona. Best-effort + idempotent — never blocks signup.
  await ensureBaselineQaSim("proj_" + aid).catch((e: any) => { console.warn("ensureAccount baseline-qa provision skipped:", e?.message || e); return false })
  if (attr) await setAccountAttribution(aid, attr)
  return membershipsFor(email)
}

// KLAVITYKLA-324: FIRST-TOUCH WINS (same COALESCE contract as setUserAttribution) — a later login
// from a different campaign link never clobbers the account's original acquisition source.
export async function setAccountAttribution(accountId: string, attr: SanitizedAttr | null): Promise<void> {
  if (!attr) return
  await db!.execute({
    sql: `UPDATE accounts SET
            utm_source = COALESCE(utm_source, ?),
            utm_medium = COALESCE(utm_medium, ?),
            utm_campaign = COALESCE(utm_campaign, ?)
          WHERE id = ?`,
    args: [attr.source ?? null, attr.medium ?? null, attr.campaign ?? null, accountId],
  })
}

// Read helper: which channel produced this (paid or free) account. One query, no joins — the
// entire point of persisting the utm trio onto accounts rather than only onto users.
export async function attributionForAccount(accountId: string): Promise<{ utmSource: string | null; utmMedium: string | null; utmCampaign: string | null } | null> {
  const r = await db!.execute({ sql: "SELECT utm_source, utm_medium, utm_campaign FROM accounts WHERE id=?", args: [accountId] })
  if (!r.rows.length) return null
  const row = r.rows[0] as any
  return {
    utmSource: row.utm_source != null ? String(row.utm_source) : null,
    utmMedium: row.utm_medium != null ? String(row.utm_medium) : null,
    utmCampaign: row.utm_campaign != null ? String(row.utm_campaign) : null,
  }
}

export async function accountRole(accountId: string, email: string): Promise<string | null> {
  const r = await db!.execute({ sql: "SELECT account_role FROM account_members WHERE account_id=? AND email=?", args: [accountId, email] })
  return r.rows.length ? String((r.rows[0] as any).account_role) : null
}

export async function projectById(projectId: string): Promise<ProjectRow | null> {
  const r = await db!.execute({ sql: "SELECT * FROM projects WHERE id=?", args: [projectId] })
  return r.rows.length ? rowToProject(r.rows[0]) : null
}

// Snap-only project gating: set or clear a project's plan override. "snap" locks the project to
// Snap-only regardless of the account's billing plan; null clears the override (inherit account plan).
export async function setProjectPlanOverride(projectId: string, override: "snap" | null): Promise<void> {
  await db!.execute({
    sql: "UPDATE projects SET plan_override=?, updated_at=? WHERE id=?",
    args: [override === "snap" ? "snap" : null, Date.now(), projectId],
  })
}

// Projects the caller can see: every project in an account they belong to (owner/admin see all),
// plus any project with an explicit project_members row (plain members).
export async function listProjects(email: string): Promise<ProjectRow[]> {
  const r = await db!.execute({
    sql: `SELECT DISTINCT p.* FROM projects p
          WHERE p.account_id IN (SELECT account_id FROM account_members WHERE email=?)
             OR p.id IN (SELECT project_id FROM project_members WHERE email=?)
          ORDER BY p.created_at ASC`,
    args: [email, email],
  })
  return r.rows.map(rowToProject)
}

// KLA-829: projects the user can actually OPEN — mirrors projectAccess() exactly, unlike the broader
// listProjects() which returns every project in any account the user belongs to (even ones a plain
// account-member has no explicit project row for). The dashboard switcher is built from this so it can
// never list a project that would 403 on switch (the blank-page / dead-switcher bug). Access ==
//   • owner/admin of the owning account  → sees all that account's projects, OR
//   • an explicit project_members row with role admin|member (viewer is NOT access — read-only share).
export async function listAccessibleProjects(email: string): Promise<ProjectRow[]> {
  const r = await db!.execute({
    sql: `SELECT DISTINCT p.* FROM projects p
          WHERE p.account_id IN (
                  SELECT account_id FROM account_members
                  WHERE email=? AND account_role IN ('owner','admin'))
             OR p.id IN (
                  SELECT project_id FROM project_members
                  WHERE email=? AND project_role IN ('admin','member'))
          ORDER BY p.created_at ASC`,
    args: [email, email],
  })
  return r.rows.map(rowToProject)
}

export async function createProject(accountId: string, name: string, siteUrl?: string | null): Promise<ProjectRow> {
  const id = "proj_" + crypto.randomUUID()
  const now = Date.now()
  await db!.execute({
    // JTBD 1.7: new projects default to the 'anonymous' report gate (identity is asked post-submit, not
    // as a wall). Set explicitly rather than relying on the column DEFAULT — existing prod DBs created the
    // column with DEFAULT 'email', so an explicit value is the only way to flip the default for new rows
    // without a destructive column change. Owners who choose 'email'/'login' later keep their setting.
    sql: `INSERT INTO projects (id,account_id,name,status,review_mode,review_budget_daily,observability_mode,site_url,widget_report_gate,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, accountId, name, "active", "auto", 200, "named", siteUrl ?? null, "anonymous", now, now],
  })
  // #728: derive a ticket key unique within this account (KLAV, KLAV2, …), race-safe (finding 9).
  await claimProjectKey(accountId, id, name).catch((e: any) => { console.warn("createProject ticket_key mint skipped:", e?.message || e); return null })
  await ensureBaselineQaSim(id).catch((e: any) => { console.warn("createProject baseline-qa provision skipped:", e?.message || e); return false })
  const p = await projectById(id)
  return p!
}

export type AutosimAuthMethod = "fixed_otp" | "mint_link"
export type AutosimAuthSetupToken = { id: string; projectId: string; token: string; expiresAt: number }
export type AutosimAuthSetupTokenInfo = { id: string; projectId: string; expiresAt: number }
export type AutosimAuthConfigEncrypted = {
  projectId: string
  method: AutosimAuthMethod
  email: string
  secretEnc: string
  notes: string | null
  createdAt: number
  updatedAt: number
}
export type AutosimAuthProbeRow = {
  id: string
  projectId: string
  method: AutosimAuthMethod
  email: string
  status: string
  error: string | null
  resumeSummary: unknown | null
  createdAt: number
  updatedAt: number
  finishedAt: number | null
}

function randomHex(bytes = 32): string {
  const buf = crypto.getRandomValues(new Uint8Array(bytes))
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("")
}

export async function createAutosimAuthSetupToken(
  projectId: string,
  createdBy: string | null = null,
  ttlMs = 7 * 24 * 60 * 60 * 1000,
): Promise<AutosimAuthSetupToken> {
  const token = "aset_" + randomHex(32)
  const now = Date.now()
  const expiresAt = now + ttlMs
  const id = "aset_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO autosim_auth_setup_tokens
            (id, project_id, token_hash, created_by, created_at, expires_at, revoked_at, used_at)
          VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)`,
    args: [id, projectId, sha256hex(token), createdBy, now, expiresAt],
  })
  return { id, projectId, token, expiresAt }
}

export async function resolveAutosimAuthSetupToken(token: string): Promise<AutosimAuthSetupTokenInfo | null> {
  if (!token || !token.startsWith("aset_")) return null
  const r = await db!.execute({
    sql: `SELECT id, project_id, expires_at
          FROM autosim_auth_setup_tokens
          WHERE token_hash=? AND revoked_at IS NULL AND used_at IS NULL AND expires_at>?`,
    args: [sha256hex(token), Date.now()],
  })
  if (!r.rows.length) return null
  const row: any = r.rows[0]
  return { id: String(row.id), projectId: String(row.project_id), expiresAt: Number(row.expires_at) }
}

export async function revokeAutosimAuthSetupToken(projectId: string, tokenId: string): Promise<boolean> {
  const r = await db!.execute({
    sql: `UPDATE autosim_auth_setup_tokens SET revoked_at=?
          WHERE id=? AND project_id=? AND revoked_at IS NULL AND used_at IS NULL`,
    args: [Date.now(), tokenId, projectId],
  })
  return Number(r.rowsAffected || 0) > 0
}

export async function registerAutosimAuthConfig(
  projectId: string,
  tokenId: string,
  input: { method: AutosimAuthMethod; email: string; secret: string; notes?: string | null },
): Promise<{ probeId: string } | null> {
  if (input.method === "mint_link") {
    const s = input.secret.trim()
    if (/^https?:\/\//i.test(s)) throw new Error("mint_link secret must be an opaque token or same-origin /test-login path")
    if (s.startsWith("/")) {
      let pathname = ""
      try { pathname = new URL(s, "https://example.invalid").pathname } catch {}
      if (pathname !== "/test-login") throw new Error("mint_link path must be /test-login")
    }
  }
  const now = Date.now()
  const secretEnc = await encryptSecret(input.secret)
  const consumed = await db!.execute({
    sql: `UPDATE autosim_auth_setup_tokens SET used_at=?
          WHERE id=? AND project_id=? AND revoked_at IS NULL AND used_at IS NULL AND expires_at>?`,
    args: [now, tokenId, projectId, now],
  })
  if (Number(consumed.rowsAffected || 0) <= 0) return null
  await db!.execute({
    sql: `INSERT INTO autosim_auth_configs (project_id, method, email, secret_enc, notes, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(project_id) DO UPDATE SET
            method=excluded.method,
            email=excluded.email,
            secret_enc=excluded.secret_enc,
            notes=excluded.notes,
            updated_at=excluded.updated_at`,
    args: [projectId, input.method, input.email, secretEnc, input.notes ?? null, now, now],
  })
  await db!.execute({ sql: "UPDATE projects SET autosim_auth_status='registered', updated_at=? WHERE id=?", args: [now, projectId] })
  const probeId = "aatp_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO autosim_auth_probe_queue (id, project_id, method, email, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, 'queued', ?, ?)`,
    args: [probeId, projectId, input.method, input.email, now, now],
  })
  return { probeId }
}

/** Backward-compat alias — autosim-auth-exec.ts (AT6) uses this name; probe-verify uses AutosimAuthConfigEncrypted. */
export type AutosimAuthConfigRow = AutosimAuthConfigEncrypted

function rowToAutosimAuthConfig(row: any): AutosimAuthConfigEncrypted {
  return {
    projectId: String(row.project_id),
    method: String(row.method) as AutosimAuthMethod,
    email: String(row.email),
    secretEnc: String(row.secret_enc),
    notes: row.notes == null ? null : String(row.notes),
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  }
}

function rowToAutosimAuthProbe(row: any): AutosimAuthProbeRow {
  let resumeSummary: unknown | null = null
  try { if (row.resume_summary_json) resumeSummary = JSON.parse(String(row.resume_summary_json)) } catch {}
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    method: String(row.method) as AutosimAuthMethod,
    email: String(row.email),
    status: String(row.status),
    error: row.error == null ? null : String(row.error),
    resumeSummary,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    finishedAt: row.finished_at == null ? null : Number(row.finished_at),
  }
}

export async function getAutosimAuthConfigEncrypted(projectId: string): Promise<AutosimAuthConfigEncrypted | null> {
  const r = await db!.execute({
    sql: `SELECT project_id, method, email, secret_enc, notes, created_at, updated_at
          FROM autosim_auth_configs WHERE project_id=?`,
    args: [projectId],
  })
  if (!r.rows.length) return null
  return rowToAutosimAuthConfig(r.rows[0])
}

/** Alias — AT6 (autosim-auth-exec.ts) imports this name. */
export const getAutosimAuthConfigRaw = getAutosimAuthConfigEncrypted

export async function getAutosimAuthProbe(probeId: string): Promise<AutosimAuthProbeRow | null> {
  const r = await db!.execute({ sql: `SELECT * FROM autosim_auth_probe_queue WHERE id=?`, args: [probeId] })
  if (!r.rows.length) return null
  return rowToAutosimAuthProbe(r.rows[0])
}

export async function markAutosimAuthProbeRunning(probeId: string): Promise<AutosimAuthProbeRow | null> {
  const now = Date.now()
  const updated = await db!.execute({
    sql: `UPDATE autosim_auth_probe_queue
          SET status='running', updated_at=?, error=NULL, resume_summary_json=NULL, finished_at=NULL
          WHERE id=? AND status IN ('queued','red','failed')`,
    args: [now, probeId],
  })
  if (Number(updated.rowsAffected || 0) <= 0) return getAutosimAuthProbe(probeId)
  return getAutosimAuthProbe(probeId)
}

export async function finishAutosimAuthProbe(input: {
  probeId: string
  projectId: string
  ok: boolean
  error?: string | null
  /** ok=true but no real login was performed (fixed_otp format-check) — do NOT promote to verified. */
  unverifiedLogin?: boolean
  resumeSummary?: unknown
}): Promise<void> {
  const now = Date.now()
  const status = input.ok ? "green" : "red"
  await db!.execute({
    sql: `UPDATE autosim_auth_probe_queue
          SET status=?, error=?, resume_summary_json=?, updated_at=?, finished_at=?
          WHERE id=? AND project_id=?`,
    args: [
      status,
      input.error ?? null,
      input.resumeSummary === undefined ? null : JSON.stringify(input.resumeSummary),
      now,
      now,
      input.probeId,
      input.projectId,
    ],
  })
  if (input.ok && !input.unverifiedLogin) {
    await db!.execute({ sql: "UPDATE projects SET autosim_auth_status='verified', updated_at=? WHERE id=?", args: [now, input.projectId] })
  } else if (input.ok) {
    // Probe passed format checks only (fixed_otp): stay "registered" until a walk truly logs in.
    await db!.execute({ sql: "UPDATE projects SET autosim_auth_status='registered', updated_at=? WHERE id=? AND autosim_auth_status!='verified'", args: [now, input.projectId] })
  } else {
    await db!.execute({ sql: "UPDATE projects SET autosim_auth_status='registered', updated_at=? WHERE id=? AND autosim_auth_status!='verified'", args: [now, input.projectId] })
  }
}

// Rename a project (name only). Used by the signup onboarding to name the auto-created Default Project
// without spawning a duplicate. Caller must enforce projectAccess('admin'). Returns the updated row.
export async function renameProject(projectId: string, name: string): Promise<ProjectRow | null> {
  await db!.execute({ sql: "UPDATE projects SET name=?, updated_at=? WHERE id=?", args: [name, Date.now(), projectId] })
  return projectById(projectId)
}

// Rename a workspace (account). accounts.name is the workspace's display name (the old `workspaces`
// table migrated into accounts). Surfaced to the client via membershipsFor → /api/me active.name.
export async function renameAccount(accountId: string, name: string): Promise<void> {
  await db!.execute({ sql: "UPDATE accounts SET name=? WHERE id=?", args: [name, accountId] })
}

export async function getProjectModalConfig(projectId: string): Promise<Record<string, unknown>> {
  const r = await db!.execute({ sql: "SELECT modal_config_json FROM projects WHERE id=?", args: [projectId] })
  if (!r.rows.length) return {}
  try { return JSON.parse(String((r.rows[0] as any).modal_config_json || "{}")) || {} } catch { return {} }
}

export async function setProjectModalConfig(projectId: string, config: Record<string, unknown>): Promise<void> {
  await db!.execute({ sql: "UPDATE projects SET modal_config_json=?, updated_at=? WHERE id=?", args: [JSON.stringify(config || {}), Date.now(), projectId] })
}

// Paid/partner plans that unlock Pro-gated features. 'partner' = unlimited internal/partner access.
// 'founding' = Founding Team annual supporter tier (KLAVITYKLA-336) — treated as a paid plan.
const PRO_PLANS = new Set(["pro", "team", "agency", "founding", "scale", "partner"])

export function planIsPro(plan: string): boolean { return PRO_PLANS.has(plan) }
export function planIsUnlimited(plan: string): boolean { return plan === 'partner' || plan === 'scale' }

export async function accountPlan(accountId: string): Promise<string> {
  const r = await db!.execute({ sql: "SELECT plan FROM accounts WHERE id=?", args: [accountId] })
  return r.rows.length ? String((r.rows[0] as any).plan || "free") : "free"
}
export async function isAccountPro(accountId: string): Promise<boolean> {
  return planIsPro(await accountPlan(accountId))
}
// 'partner' is the unlimited tier — use for any usage/quota gate that should be fully bypassed.
export async function isAccountUnlimited(accountId: string): Promise<boolean> {
  return planIsUnlimited(await accountPlan(accountId))
}
export async function setAccountPlan(accountId: string, plan: string): Promise<void> {
  await db!.execute({ sql: "UPDATE accounts SET plan=? WHERE id=?", args: [String(plan || "free"), accountId] })
  await db!.execute({
    sql: "UPDATE projects SET billing_plan=?, billing_updated_at=? WHERE account_id=?",
    args: [String(plan || "free"), Date.now(), accountId],
  })
}

// ── KLAVITYKLA-315: partner-code redemption ledger [JTBD 8.11] ──────────────────
// A durable, auditable record of every successful partner/discount code redemption.
export type PartnerCodeRedemption = {
  id: string
  code: string
  accountId: string
  redeemedBy: string | null
  grantedPlan: string
  source: string
  redeemedAt: number
}

function rowToRedemption(row: any): PartnerCodeRedemption {
  return {
    id: String(row.id),
    code: String(row.code),
    accountId: String(row.account_id),
    redeemedBy: row.redeemed_by != null ? String(row.redeemed_by) : null,
    grantedPlan: String(row.granted_plan),
    source: String(row.source),
    redeemedAt: Number(row.redeemed_at),
  }
}

// Record one redemption row. Code is normalized (trim + UPPERCASE) so the ledger is
// consistent with how codes are matched at redemption time. Returns the stored row.
export async function recordPartnerCodeRedemption(input: {
  code: string
  accountId: string
  redeemedBy?: string | null
  grantedPlan: string
  source?: string
}): Promise<PartnerCodeRedemption> {
  const row: PartnerCodeRedemption = {
    id: "pcr_" + crypto.randomUUID(),
    code: String(input.code || "").trim().toUpperCase(),
    accountId: String(input.accountId),
    redeemedBy: input.redeemedBy != null ? String(input.redeemedBy) : null,
    grantedPlan: String(input.grantedPlan || "partner"),
    source: String(input.source || "api"),
    redeemedAt: Date.now(),
  }
  await db!.execute({
    sql: `INSERT INTO partner_code_redemptions (id, code, account_id, redeemed_by, granted_plan, source, redeemed_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [row.id, row.code, row.accountId, row.redeemedBy, row.grantedPlan, row.source, row.redeemedAt],
  })
  return row
}

// List redemptions, newest first. Filter by code and/or account when provided.
export async function listPartnerCodeRedemptions(opts: {
  code?: string
  accountId?: string
  limit?: number
} = {}): Promise<PartnerCodeRedemption[]> {
  const where: string[] = []
  const args: any[] = []
  if (opts.code != null) { where.push("code = ?"); args.push(String(opts.code).trim().toUpperCase()) }
  if (opts.accountId != null) { where.push("account_id = ?"); args.push(String(opts.accountId)) }
  const limit = Math.max(1, Math.min(1000, Number(opts.limit) || 500))
  const sql = `SELECT * FROM partner_code_redemptions${where.length ? " WHERE " + where.join(" AND ") : ""}
               ORDER BY redeemed_at DESC LIMIT ?`
  const r = await db!.execute({ sql, args: [...args, limit] })
  return r.rows.map(rowToRedemption)
}

// Total number of tool users (rows in `users`). Used to gate PostHog session replay
// to roughly the first ~50 users (KLAVITYKLA-329). Degrades to 0 when there's no DB.
export async function countUsers(): Promise<number> {
  if (!db) return 0
  const r = await db.execute({ sql: "SELECT COUNT(*) AS n FROM users" })
  return Number((r.rows[0] as any)?.n || 0)
}

/**
 * KLAVITYKLA-366 — how many of the ten Founding Ten spots are actually taken.
 *
 * `accounts.plan` is the ENTITLEMENT source of truth (it is what PLAN_QUOTAS is keyed off and what
 * the Stripe webhook writes), so it — not Stripe — is what we count. That keeps the public "spots
 * left" number free of a Stripe round trip per pageview.
 *
 * Churned founders free their spot: an account whose subscription ended is excluded. We match on
 * billing_status rather than deleting the plan because a `canceled` row keeps its plan slug until
 * the period end sweep runs, and we would otherwise keep the offer closed against a seat nobody
 * holds. NULL billing_status is COUNTED — the first founders are set up by hand by the founder and
 * may have no Stripe row at all.
 *
 * Throws on a DB error rather than returning 0 — callers (lib/founding.ts) must be able to tell
 * "zero spots taken" apart from "we don't know", and a silent 0 would advertise ten free spots
 * during an outage.
 */
export async function countFoundingAccounts(): Promise<number> {
  if (!db) throw new Error("countFoundingAccounts: no database connection")
  const r = await db.execute({
    sql: `SELECT COUNT(*) AS n FROM accounts
           WHERE plan = 'founding'
             AND (billing_status IS NULL
                  OR billing_status NOT IN ('canceled', 'cancelled', 'incomplete_expired', 'unpaid'))`,
  })
  const n = Number((r.rows[0] as any)?.n)
  if (!Number.isFinite(n) || n < 0) throw new Error("countFoundingAccounts: unusable count")
  return n
}

// How many times a given code has been redeemed (for per-code cap enforcement/reporting).
export async function countPartnerCodeRedemptions(code: string): Promise<number> {
  const r = await db!.execute({
    sql: "SELECT COUNT(*) AS n FROM partner_code_redemptions WHERE code = ?",
    args: [String(code || "").trim().toUpperCase()],
  })
  return Number((r.rows[0] as any)?.n || 0)
}

export type AccountBillingState = {
  accountId: string
  plan: string
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
  billingStatus: string | null
  billingInterval: string | null
  billingCurrentPeriodEnd: number | null
  billingCancelAtPeriodEnd: boolean
  billingUpdatedAt: number | null
}

function rowToAccountBilling(row: any, accountId: string): AccountBillingState {
  return {
    accountId,
    plan: String(row?.plan || "free"),
    stripeCustomerId: row?.stripe_customer_id != null ? String(row.stripe_customer_id) : null,
    stripeSubscriptionId: row?.stripe_subscription_id != null ? String(row.stripe_subscription_id) : null,
    billingStatus: row?.billing_status != null ? String(row.billing_status) : null,
    billingInterval: row?.billing_interval != null ? String(row.billing_interval) : null,
    billingCurrentPeriodEnd: row?.billing_current_period_end != null ? Number(row.billing_current_period_end) : null,
    billingCancelAtPeriodEnd: Number(row?.billing_cancel_at_period_end || 0) === 1,
    billingUpdatedAt: row?.billing_updated_at != null ? Number(row.billing_updated_at) : null,
  }
}

export async function accountBillingState(accountId: string): Promise<AccountBillingState> {
  const r = await db!.execute({
    sql: `SELECT plan, stripe_customer_id, stripe_subscription_id, billing_status, billing_interval,
                 billing_current_period_end, billing_cancel_at_period_end, billing_updated_at
          FROM accounts WHERE id=?`,
    args: [accountId],
  })
  return rowToAccountBilling(r.rows[0] as any, accountId)
}

export async function accountIdForStripeCustomer(customerId: string): Promise<string | null> {
  const r = await db!.execute({ sql: "SELECT id FROM accounts WHERE stripe_customer_id=? LIMIT 1", args: [customerId] })
  return r.rows.length ? String((r.rows[0] as any).id) : null
}

// KLAVITYKLA-336: resolve an account by its owner_email — used to entitle a cold hosted-Payment-Link
// purchase (no account_id metadata) via the buyer's checkout email. Oldest matching account wins if
// somehow more than one row shares an owner_email (shouldn't happen — owner_email is set once at
// ensureAccount time — but stay deterministic rather than picking an arbitrary row).
export async function accountIdForOwnerEmail(email: string): Promise<string | null> {
  const e = String(email || "").trim().toLowerCase()
  if (!e) return null
  const r = await db!.execute({ sql: "SELECT id FROM accounts WHERE lower(owner_email)=? ORDER BY created_at ASC LIMIT 1", args: [e] })
  return r.rows.length ? String((r.rows[0] as any).id) : null
}

export async function accountIdForStripeSubscription(subscriptionId: string): Promise<string | null> {
  const r = await db!.execute({ sql: "SELECT id FROM accounts WHERE stripe_subscription_id=? LIMIT 1", args: [subscriptionId] })
  return r.rows.length ? String((r.rows[0] as any).id) : null
}

export async function updateAccountBillingState(
  accountId: string,
  state: {
    plan: string
    stripeCustomerId?: string | null
    stripeSubscriptionId?: string | null
    billingStatus?: string | null
    billingInterval?: string | null
    billingCurrentPeriodEnd?: number | null
    billingCancelAtPeriodEnd?: boolean
  },
): Promise<void> {
  const now = Date.now()
  await db!.execute({
    sql: `UPDATE accounts SET
            plan=?,
            stripe_customer_id=COALESCE(?, stripe_customer_id),
            stripe_subscription_id=?,
            billing_status=?,
            billing_interval=?,
            billing_current_period_end=?,
            billing_cancel_at_period_end=?,
            billing_updated_at=CASE WHEN (billing_status IS NOT ?) THEN ? ELSE billing_updated_at END
          WHERE id=?`,
    args: [
      String(state.plan || "free"),
      state.stripeCustomerId ?? null,
      state.stripeSubscriptionId ?? null,
      state.billingStatus ?? null,
      state.billingInterval ?? null,
      state.billingCurrentPeriodEnd ?? null,
      state.billingCancelAtPeriodEnd ? 1 : 0,
      state.billingStatus ?? null,
      now,
      accountId,
    ],
  })
  await db!.execute({
    sql: "UPDATE projects SET billing_plan=?, billing_status=?, billing_updated_at=CASE WHEN (billing_status IS NOT ?) THEN ? ELSE billing_updated_at END WHERE account_id=?",
    args: [String(state.plan || "free"), state.billingStatus ?? null, state.billingStatus ?? null, now, accountId],
  })
}

// ── widget-config helpers (leadgen integration task-1) ──
const DEFAULT_WIDGET_CTA = "https://klavity.in/onboarding"

export type WidgetConfig = { mode: string; ctaUrl: string; reportGate: string; autoCaptureErrors: boolean }
/** The widget config of an already-loaded project row (no extra query). getWidgetConfig = projectById + this. */
export function widgetConfigFromProject(p: ProjectRow): WidgetConfig {
  const mode = ["support", "leadgen", "off"].includes(p.widgetMode) ? p.widgetMode : "support"
  const reportGate = ["anonymous", "email", "login"].includes(p.widgetReportGate) ? p.widgetReportGate : "anonymous"
  return { mode, ctaUrl: p.widgetCtaUrl || DEFAULT_WIDGET_CTA, reportGate, autoCaptureErrors: !!p.widgetAutoCaptureErrors }
}
export async function getWidgetConfig(projectId: string): Promise<WidgetConfig | null> {
  const p = await projectById(projectId)
  if (!p) return null
  const mode = ["support", "leadgen", "off"].includes(p.widgetMode) ? p.widgetMode : "support"
  const reportGate = ["anonymous", "email", "login"].includes(p.widgetReportGate) ? p.widgetReportGate : "anonymous"
  return { mode, ctaUrl: p.widgetCtaUrl || DEFAULT_WIDGET_CTA, reportGate, autoCaptureErrors: !!p.widgetAutoCaptureErrors }
}

export async function getWidgetNotifyEmail(projectId: string): Promise<string | null> {
  const p = await projectById(projectId)
  return p?.widgetNotifyEmail || null
}

// ── KLA-608 per-project every-bug notifications ──
// Parse a stored recipient list (JSON array OR comma/space/semicolon-separated) into a deduped,
// per-address-validated, lowercased list. Bad/oversized entries are dropped (never throws); the
// list is capped so a pathological value can't blow up a fan-out email.
const BUG_NOTIFY_EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export function parseEmailList(raw: unknown): string[] {
  if (raw == null) return []
  let parts: string[]
  if (Array.isArray(raw)) parts = raw.map((e) => String(e))
  else {
    const s = String(raw).trim()
    if (s.startsWith("[")) { try { const a = JSON.parse(s); parts = Array.isArray(a) ? a.map((e) => String(e)) : [s] } catch { parts = s.split(/[,\s;]+/) } }
    else parts = s.split(/[,\s;]+/)
  }
  const out: string[] = []
  const seen = new Set<string>()
  for (const p of parts) {
    const e = p.trim().toLowerCase()
    if (!e || e.length > 200 || !BUG_NOTIFY_EMAIL_RE.test(e) || seen.has(e)) continue
    seen.add(e); out.push(e)
    if (out.length >= 50) break
  }
  return out
}

// Read-side config for the settings UI + intake dispatch. Deliberately returns `slackConfigured`
// (a boolean) rather than the webhook URL: the secret is write-only and never leaves the server.
export interface BugNotifyConfig { notifyOnEveryBug: boolean; bugNotifyEmails: string[]; slackConfigured: boolean }
export async function getBugNotifyConfig(projectId: string): Promise<BugNotifyConfig | null> {
  const p = await projectById(projectId)
  if (!p) return null
  return { notifyOnEveryBug: p.notifyOnEveryBug, bugNotifyEmails: p.bugNotifyEmails, slackConfigured: !!p.slackWebhookUrl }
}

// The effective per-project Slack webhook, or null. Only https://hooks.slack.com/ URLs are honored
// (defense in depth; the write path validates too and safeFetch pins the host again at POST time).
export async function getProjectSlackWebhookUrl(projectId: string): Promise<string | null> {
  const p = await projectById(projectId)
  const raw = (p?.slackWebhookUrl || "").trim()
  return /^https:\/\/hooks\.slack\.com\//.test(raw) && raw.length <= 500 ? raw : null
}

// KLA dedup-smart: whether repeat-report merging is on for this project (default true / column default 1).
export async function getProjectDedupEnabled(projectId: string): Promise<boolean> {
  const p = await projectById(projectId)
  return p ? p.dedupEnabled : true
}
export async function setProjectDedupEnabled(projectId: string, enabled: boolean): Promise<void> {
  await db!.execute({ sql: "UPDATE projects SET dedup_enabled=?, updated_at=? WHERE id=?", args: [enabled ? 1 : 0, Date.now(), projectId] })
}
// KLA-800: project toggle for the axe-core WCAG audit during walks (default off).
export async function getProjectA11yEnabled(projectId: string): Promise<boolean> {
  const p = await projectById(projectId)
  return p ? p.a11yAuditEnabled : false
}
export async function setProjectA11yEnabled(projectId: string, enabled: boolean): Promise<void> {
  await db!.execute({ sql: "UPDATE projects SET a11y_audit_enabled=?, updated_at=? WHERE id=?", args: [enabled ? 1 : 0, Date.now(), projectId] })
}

// Mobile SDK publishable key (pk_…). Sentry-DSN-style: safe to ship in an app binary (authorizes filing
// reports to ONE project only, rate-limited + reportGate-honored). One re-viewable key per project.
export function newPublishableKey(): string {
  return "pk_" + crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "")
}
// Resolve a presented publishable key → its project id (or null). Blank / unknown → null.
export async function getProjectByPublishableKey(pk: string): Promise<{ id: string } | null> {
  const key = (pk || "").trim()
  if (!/^pk_[0-9a-f]{64}$/.test(key)) return null
  const r = await db!.execute({ sql: "SELECT id FROM projects WHERE publishable_key=? LIMIT 1", args: [key] })
  return r.rows.length ? { id: String((r.rows[0] as any).id) } : null
}
// Generate + store a fresh publishable key for the project (replaces any prior), returning the plaintext.
export async function rotateProjectPublishableKey(projectId: string): Promise<string> {
  const key = newPublishableKey()
  await db!.execute({ sql: "UPDATE projects SET publishable_key=?, updated_at=? WHERE id=?", args: [key, Date.now(), projectId] })
  return key
}

// Admin-gated write. slackWebhookUrl: pass a URL to set, "" to clear, undefined to keep as-is (the
// caller must validate the URL shape first — this stores verbatim). bugNotifyEmails is normalized
// through parseEmailList and stored as a JSON array. notifyOnEveryBug is the master on/off.
export async function setBugNotifyConfig(
  projectId: string,
  cfg: { slackWebhookUrl?: string | null; bugNotifyEmails?: string[] | string | null; notifyOnEveryBug?: boolean },
): Promise<void> {
  const sets: string[] = [], args: any[] = []
  if (cfg.slackWebhookUrl !== undefined) { sets.push("slack_webhook_url=?"); args.push(cfg.slackWebhookUrl ? String(cfg.slackWebhookUrl) : null) }
  if (cfg.bugNotifyEmails !== undefined) { const list = parseEmailList(cfg.bugNotifyEmails); sets.push("bug_notify_emails=?"); args.push(list.length ? JSON.stringify(list) : null) }
  if (cfg.notifyOnEveryBug !== undefined) { sets.push("notify_on_every_bug=?"); args.push(cfg.notifyOnEveryBug ? 1 : 0) }
  if (!sets.length) return
  sets.push("updated_at=?"); args.push(Date.now()); args.push(projectId)
  await db!.execute({ sql: `UPDATE projects SET ${sets.join(", ")} WHERE id=?`, args })
}

export async function setWidgetConfig(projectId: string, cfg: { mode?: string; ctaUrl?: string | null; notifyEmail?: string | null; reportGate?: string; autoCaptureErrors?: boolean }): Promise<void> {
  const sets: string[] = [], args: any[] = []
  if (cfg.mode !== undefined) { sets.push("widget_mode=?"); args.push(["support", "leadgen", "off"].includes(cfg.mode) ? cfg.mode : "support") }
  if (cfg.ctaUrl !== undefined) { sets.push("widget_cta_url=?"); args.push(cfg.ctaUrl || null) }
  if (cfg.notifyEmail !== undefined) { sets.push("widget_notify_email=?"); args.push(cfg.notifyEmail || null) }
  if (cfg.reportGate !== undefined) { sets.push("widget_report_gate=?"); args.push(["anonymous", "email", "login"].includes(cfg.reportGate) ? cfg.reportGate : "anonymous") }
  if (cfg.autoCaptureErrors !== undefined) { sets.push("widget_auto_capture_errors=?"); args.push(cfg.autoCaptureErrors ? 1 : 0) }
  if (!sets.length) return
  sets.push("updated_at=?"); args.push(Date.now()); args.push(projectId)
  await db!.execute({ sql: `UPDATE projects SET ${sets.join(", ")} WHERE id=?`, args })
}

export async function setProjectTrailsAutofile(projectId: string, enabled: boolean): Promise<void> {
  await db!.execute({ sql: "UPDATE projects SET trails_autofile_enabled=?, updated_at=? WHERE id=?", args: [enabled ? 1 : 0, Date.now(), projectId] })
}

// ── QPQ-31 project contacts ──────────────────────────────────────────────────────────────────────
// A contact is someone a project knows about but who has NO access to it (see the project_contacts
// schema note). Used so the team can see, @mention and assign the person who filed a report.
export type ProjectContact = { projectId: string; email: string; name: string | null; source: string; firstFeedbackId: string | null; createdAt: number }

function contactRow(x: any): ProjectContact {
  return {
    projectId: String(x.project_id), email: String(x.email),
    name: x.name != null ? String(x.name) : null,
    source: String(x.source || "report"),
    firstFeedbackId: x.first_feedback_id != null ? String(x.first_feedback_id) : null,
    createdAt: Number(x.created_at),
  }
}

// Idempotent: a repeat report from the same address updates the name (when we learn one) and the
// timestamp instead of erroring, so the composer never has to ask "does this person exist?" — which
// would hand an anonymous caller an email-enumeration oracle.
export async function upsertProjectContact(
  projectId: string, email: string, opts: { name?: string | null; source?: string; feedbackId?: string | null } = {},
): Promise<boolean> {
  const e = String(email || "").trim().toLowerCase()
  if (!e || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || e.length > 200) return false
  const now = Date.now()
  const name = opts.name ? String(opts.name).slice(0, 200) : null
  await db!.execute({
    sql: `INSERT INTO project_contacts (id, project_id, email, name, source, first_feedback_id, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?,?)
          ON CONFLICT(project_id, email) DO UPDATE SET
            name = COALESCE(excluded.name, project_contacts.name),
            updated_at = excluded.updated_at`,
    args: ["pc_" + projectId + "_" + e, projectId, e, name, opts.source || "report", opts.feedbackId ?? null, now, now],
  })
  return true
}

export async function listProjectContacts(projectId: string, limit = 200): Promise<ProjectContact[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM project_contacts WHERE project_id=? ORDER BY updated_at DESC LIMIT ?",
    args: [projectId, Math.max(1, Math.min(1000, limit))],
  })
  return r.rows.map(contactRow)
}

export async function setFeedbackContactEmail(feedbackId: string, projectId: string, email: string): Promise<boolean> {
  // KLA-780 round-3 (Muse C3-6, checklist L): redirect a contact-email write on a MERGED (hidden) row to
  // the live survivor so the reporter email attaches to the ticket that's actually shown.
  feedbackId = await resolveLiveRoot(projectId, feedbackId)
  const r = await db!.execute({ sql: "UPDATE feedback SET contact_email=? WHERE id=? AND project_id=?", args: [email, feedbackId, projectId] })
  return (r.rowsAffected ?? 0) > 0
}

// ── widget heartbeat helpers ──
// recordWidgetPing: upsert the (project, host) row, bumping last_seen + hits. Best-effort idempotent.
// The host is already validated/normalized by the caller; we store it verbatim (lowercased, ≤200 chars).
export async function recordWidgetPing(projectId: string, host: string): Promise<void> {
  const now = Date.now()
  await db!.execute({
    sql: `INSERT INTO widget_pings (project_id, host, first_seen, last_seen, hits)
          VALUES (?,?,?,?,1)
          ON CONFLICT(project_id, host) DO UPDATE SET last_seen=excluded.last_seen, hits=hits+1`,
    args: [projectId, host, now, now],
  })
}

// latestWidgetPing: the most-recently-seen host for a project (drives the dashboard indicator), or null
// if the widget has never phoned home for this project.
export async function latestWidgetPing(projectId: string): Promise<{ host: string; lastSeen: number; firstSeen: number; hits: number } | null> {
  const r = await db!.execute({
    sql: "SELECT host, last_seen, first_seen, hits FROM widget_pings WHERE project_id=? ORDER BY last_seen DESC LIMIT 1",
    args: [projectId],
  })
  if (!r.rows.length) return null
  const row = r.rows[0] as any
  return { host: String(row.host), lastSeen: Number(row.last_seen), firstSeen: Number(row.first_seen), hits: Number(row.hits) }
}

// countRecentFeedback: how many reports landed for a project since `sinceMs` (epoch ms). Powers the
// heartbeat diagnosis (KLA-295) — "widget loads but no reports arrived" is a distinct failure from
// "widget never loaded". Indexed COUNT(*) on fb_proj_idx; best-effort (throws bubble to the caller).
export async function countRecentFeedback(projectId: string, sinceMs: number): Promise<number> {
  const r = await db!.execute({
    sql: "SELECT COUNT(*) AS n FROM feedback WHERE project_id=? AND created_at>=? AND merged_into IS NULL", // KLA-780: don't count folded-away merged rows
    args: [projectId, sinceMs],
  })
  return Number((r.rows[0] as any).n)
}

// §2.3 effective role: max(account_role, project_role); account owner/admin ⇒ implicit project-admin.
export async function projectAccess(email: string, projectId: string): Promise<'admin' | 'member' | null> {
  // KD-3279: one round trip instead of three — this runs on almost every project-scoped request.
  return (await projectAccessWithRow(email, projectId)).access
}

// The decision behind projectAccess(), in ONE round trip instead of three: the project row, the caller's account role and
// the caller's project role come back from a single SELECT (scalar sub-selects on the same indexed keys projectAccess reads one by one),
// and the row is returned so a hot path (POST /api/feedback) can reuse it for the dedupe flag / screenshot settings instead of re-reading it.
export async function projectAccessWithRow(email: string, projectId: string): Promise<{ proj: ProjectRow | null; access: 'admin' | 'member' | null }> {
  const r = await db!.execute({
    sql: `SELECT p.*,
                 (SELECT account_role FROM account_members WHERE account_id = p.account_id AND email = ?) AS _acct_role,
                 (SELECT project_role FROM project_members WHERE project_id = p.id AND email = ?) AS _proj_role
          FROM projects p WHERE p.id = ?`,
    args: [email, email, projectId],
  })
  if (!r.rows.length) return { proj: null, access: null }
  const row = r.rows[0] as any
  const proj = rowToProject(row)
  const acctRole = row._acct_role == null ? null : String(row._acct_role)
  if (acctRole === "owner" || acctRole === "admin") return { proj, access: "admin" }
  if (row._proj_role != null) {
    const role = String(row._proj_role)
    if (role === "admin") return { proj, access: "admin" }
    if (role === "viewer") return { proj, access: null }   // a 'viewer' row (shared-ticket onboarding) is NOT member access
    return { proj, access: "member" }
  }
  return { proj, access: null }
}

// Same authorization as projectAccess(), but for a caller that ALREADY holds the project row from the same
// request (e.g. /api/dashboard, which got it from listAccessibleProjects). Skips only projectAccess's own
// projectById round-trip; the accountRole + project_members checks below are identical to projectAccess().
// Keep in lockstep with projectAccess().
export async function projectAccessForRow(email: string, proj: ProjectRow): Promise<'admin' | 'member' | null> {
  const [acctRole, r] = await Promise.all([
    accountRole(proj.accountId, email),
    db!.execute({ sql: "SELECT project_role FROM project_members WHERE project_id=? AND email=?", args: [proj.id, email] }),
  ])
  if (acctRole === "owner" || acctRole === "admin") return "admin"
  if (r.rows.length) {
    const role = String((r.rows[0] as any).project_role)
    if (role === "admin") return "admin"
    if (role === "viewer") return null
    return "member"
  }
  return null
}

// KLA-833 (perf): projectAccess + projectById in ONE pass. The hot /api/projects/:id/* block (tickets
// board load, the 15s /tickets/rev poll, triage, members, …) previously called projectAccess(me,pid)
// — which itself fetches projectById internally — and THEN called projectById(pid) a SECOND time for
// the row. That's a redundant round-trip to Turso on EVERY request through that block. This helper
// fetches the project row exactly once and reuses it for the role computation, returning both. Access
// semantics (and the 403-before-404 ordering the caller relies on: a non-existent project yields
// access:null so the caller 403s, never revealing existence) are identical to projectAccess().
export async function projectAccessAndRow(
  email: string,
  projectId: string,
): Promise<{ access: 'admin' | 'member' | null; proj: ProjectRow | null }> {
  return projectAccessWithRow(email, projectId)   // KD-3279: the same decision in one round trip (was three)
}

// Project roster (project_members). Returns email/role/createdAt for the dashboard team panel.
export async function membersOfProject(projectId: string) {
  const r = await db!.execute({ sql: "SELECT email, project_role, created_at FROM project_members WHERE project_id=? ORDER BY created_at ASC", args: [projectId] })
  return r.rows.map((x: any) => ({ email: String(x.email), role: String(x.project_role), createdAt: Number(x.created_at) }))
}

// Invite/add a member to a project. Also ensures an account_members(member) row for account visibility.
export async function addProjectMember(projectId: string, accountId: string, email: string, projectRole: string, invitedBy?: string | null) {
  await upsertUser(email)
  const now = Date.now()
  await db!.execute({ sql: "INSERT OR IGNORE INTO account_members (id,account_id,email,account_role,created_at) VALUES (?,?,?,?,?)", args: ["am_" + accountId + "_" + email, accountId, email, "member", now] })
  const role = projectRole === "admin" ? "admin" : projectRole === "viewer" ? "viewer" : "member"
  await db!.execute({ sql: "INSERT INTO project_members (id,project_id,email,project_role,invited_by,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(project_id,email) DO NOTHING", args: ["pm_" + projectId + "_" + email, projectId, email, role, invitedBy ?? null, now] })
}

// Remove an ACTIVE member from a project (distinct from revokeProjectInvite, which only clears a
// still-PENDING invite). Returns whether a row was actually deleted so the caller can 404 on a
// no-op (e.g. the email was never a member). Caller is responsible for all access-control checks
// (admin-only, can't remove self/owner/last-admin) — this helper is a plain delete.
export async function removeProjectMember(projectId: string, email: string): Promise<boolean> {
  const norm = String(email || "").trim().toLowerCase()
  const r = await db!.execute({ sql: "DELETE FROM project_members WHERE project_id=? AND email=?", args: [projectId, norm] })
  return Number(r.rowsAffected || 0) > 0
}

export type TicketAssignmentInvite = {
  id: string
  projectId: string
  email: string
  invitedBy: string | null
  feedbackId: string | null
  status: string
  createdAt: number
  lastSentAt: number | null
  acceptedAt: number | null
}

function rowToTicketAssignmentInvite(x: any): TicketAssignmentInvite {
  return {
    id: String(x.id),
    projectId: String(x.project_id),
    email: String(x.email),
    invitedBy: x.invited_by != null ? String(x.invited_by) : null,
    feedbackId: x.feedback_id != null ? String(x.feedback_id) : null,
    status: String(x.status),
    createdAt: Number(x.created_at),
    lastSentAt: x.last_sent_at != null ? Number(x.last_sent_at) : null,
    acceptedAt: x.accepted_at != null ? Number(x.accepted_at) : null,
  }
}

export async function upsertTicketAssignmentInvite(projectId: string, email: string, invitedBy: string | null, feedbackId: string | null): Promise<TicketAssignmentInvite> {
  const now = Date.now()
  const normalizedEmail = email.trim().toLowerCase()
  await db!.execute({
    sql: `INSERT INTO ticket_assignment_invites (id,project_id,email,invited_by,feedback_id,status,created_at,last_sent_at)
          VALUES (?,?,?,?,?,'pending',?,?)
          ON CONFLICT(project_id,email) DO UPDATE SET
            invited_by=excluded.invited_by,
            feedback_id=excluded.feedback_id,
            status='pending',
            last_sent_at=excluded.last_sent_at`,
    args: ["tai_" + crypto.randomUUID(), projectId, normalizedEmail, invitedBy, feedbackId, now, now],
  })
  const r = await db!.execute({
    sql: "SELECT * FROM ticket_assignment_invites WHERE project_id=? AND email=?",
    args: [projectId, normalizedEmail],
  })
  return rowToTicketAssignmentInvite(r.rows[0])
}

export async function hasPendingTicketAssignmentInvite(email: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "SELECT 1 FROM ticket_assignment_invites WHERE email=? AND status='pending' LIMIT 1",
    args: [email.trim().toLowerCase()],
  })
  return r.rows.length > 0
}

export async function acceptPendingTicketAssignmentInvites(email: string): Promise<Array<{ projectId: string; projectName: string; feedbackId: string | null }>> {
  const normalizedEmail = email.trim().toLowerCase()
  const r = await db!.execute({
    sql: `SELECT i.project_id, i.feedback_id, i.invited_by, p.account_id, p.name
          FROM ticket_assignment_invites i
          JOIN projects p ON p.id=i.project_id
          WHERE i.email=? AND i.status='pending'
          ORDER BY i.created_at ASC`,
    args: [normalizedEmail],
  })
  const accepted: Array<{ projectId: string; projectName: string; feedbackId: string | null }> = []
  const now = Date.now()
  for (const row of r.rows as any[]) {
    const projectId = String(row.project_id)
    await addProjectMember(projectId, String(row.account_id), normalizedEmail, "member", row.invited_by != null ? String(row.invited_by) : "assignment-invite")
    await db!.execute({
      sql: "UPDATE ticket_assignment_invites SET status='accepted', accepted_at=? WHERE project_id=? AND email=? AND status='pending'",
      args: [now, projectId, normalizedEmail],
    })
    accepted.push({ projectId, projectName: String(row.name), feedbackId: row.feedback_id != null ? String(row.feedback_id) : null })
  }
  return accepted
}

// ── legacy shims (kept so any un-migrated callsite still compiles/behaves) ──
export async function ensureWorkspace(email: string): Promise<Membership[]> { return ensureAccount(email) }
// Account roster mapped to legacy admin|user vocabulary (owner/admin → 'admin', member → 'user').
export async function membersOf(accountId: string) {
  const r = await db!.execute({ sql: "SELECT email, account_role, created_at FROM account_members WHERE account_id=? ORDER BY created_at ASC", args: [accountId] })
  return r.rows.map((x: any) => ({ email: String(x.email), role: String(x.account_role) === "member" ? "user" : "admin", createdAt: Number(x.created_at) }))
}
export async function roleIn(accountId: string, email: string): Promise<string | null> {
  const role = await accountRole(accountId, email)
  if (role == null) return null
  return role === "member" ? "user" : "admin"
}

// ── integrations (tracker connections) ──
export type IntegrationScope = 'account' | 'project' | 'user' | 'workspace'
export type StoredIntegration = { integration: string; config: any; updatedAt: number }
export async function getIntegration(scope: IntegrationScope, ownerId: string): Promise<StoredIntegration | null> {
  const r = await db!.execute({ sql: "SELECT integration, config_json, updated_at FROM integrations WHERE scope=? AND owner_id=?", args: [scope, ownerId] })
  if (!r.rows.length) return null
  const x = r.rows[0] as any
  return { integration: String(x.integration), config: JSON.parse(String(x.config_json)), updatedAt: Number(x.updated_at) }
}
export async function setIntegration(scope: IntegrationScope, ownerId: string, integration: string, config: any) {
  await db!.execute({
    sql: "INSERT INTO integrations (scope,owner_id,integration,config_json,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(scope,owner_id) DO UPDATE SET integration=excluded.integration, config_json=excluded.config_json, updated_at=excluded.updated_at",
    args: [scope, ownerId, integration, JSON.stringify(config), Date.now()],
  })
}
export async function deleteIntegration(scope: IntegrationScope, ownerId: string) {
  await db!.execute({ sql: "DELETE FROM integrations WHERE scope=? AND owner_id=?", args: [scope, ownerId] })
}

// ── personas (Sims) — project-scoped as of P2 (insights_json kept; P3 normalizes to sim_traits) ──
// v3 persona CORE — the portable persona identity that travels to any product/site. REACT grounds
// reactions in it (see REACT_SYS). goals / watchFor are string arrays; the rest are short strings.
export type PersonaCore = {
  goals: string[]; expertise: string; temperament: string; voice: string; watchFor: string[]
}
export type PersonaRow = {
  id: string; projectId: string; name: string; role: string; type: string
  initials: string; accent: string; summary: string; insights: any[]; avatar: string | null
  createdAt: number; updatedAt: number; traitCount?: number
  // v3 two-axis classification + portable core. Optional so pre-v3 rows/callers keep working.
  simClass?: string | null; side?: string | null; core?: PersonaCore | null
  // Global Sims v1: is_global=1 means this Sim is available across all projects in the same account.
  // isGlobal=true on a row returned for a sibling project means it came from another project.
  isGlobal?: boolean
  // KLAVITYKLA-301: which Add-a-Sim path created this Sim. NULL = legacy/unknown.
  simSource?: string | null
  // Visual-QA classification. 'qa' Sims carry `validations` (mandatory screenshot-inspection rules); everything else is 'customer'.
  personaKind?: PersonaKind
  validations?: PersonaValidations
  // WP-S2: false = deactivated (kept, but skipped by every review/run/offer path). Absent/undefined is treated as active.
  active?: boolean
}
// Parse a JSON string-array column defensively (bad/absent JSON → []).
function parseStrArray(raw: any): string[] {
  if (raw == null) return []
  try { const a = JSON.parse(String(raw)); return Array.isArray(a) ? a.map((x) => String(x)) : [] } catch { return [] }
}
function rowToPersona(x: any): PersonaRow {
  const simClass = x.sim_class != null ? String(x.sim_class) : null
  const side = x.side != null ? String(x.side) : null
  // Assemble the core only when at least one core field is populated; otherwise leave it null so
  // REACT can tell a v3 persona (has core) from a legacy one (no core) at runtime.
  const goals = parseStrArray(x.goals_json)
  const watchFor = parseStrArray(x.watchfor_json)
  const expertise = x.expertise != null ? String(x.expertise) : ""
  const temperament = x.temperament != null ? String(x.temperament) : ""
  const voice = x.voice != null ? String(x.voice) : ""
  const hasCore = goals.length || watchFor.length || expertise || temperament || voice
  // Baseline QA is always QA, whatever the stored kind says; a stored 'qa' is never downgraded on read.
  const personaKind = x.sim_source === BASELINE_QA_SOURCE ? "qa" : normalizePersonaKind(x.persona_kind)
  // The runtime reads the PERSISTED rules; a missing / malformed / outdated stored set (legacy rows) falls back to the canonical set.
  const stored = personaKind === "qa" ? parseValidations(x.validations_json) : null
  const validations = personaKind === "qa" ? (stored && stored.version === VALIDATIONS_VERSION && stored.rules.length === QA_RULES.length ? stored : canonicalValidations()) : undefined
  return {
    personaKind, ...(validations ? { validations } : {}),
    id: String(x.id), projectId: String(x.project_id), name: String(x.name),
    role: String(x.role || ""), type: String(x.type || "client"),
    initials: String(x.initials || ""), accent: String(x.accent || "#6366f1"),
    summary: String(x.summary || ""), insights: x.insights_json ? JSON.parse(String(x.insights_json)) : [],
    avatar: x.avatar ? String(x.avatar) : null, createdAt: Number(x.created_at), updatedAt: Number(x.updated_at),
    traitCount: x.trait_count != null ? Number(x.trait_count) : undefined,
    simClass, side,
    core: hasCore ? { goals, expertise, temperament, voice, watchFor } : null,
    isGlobal: !!x.is_global,
    simSource: x.sim_source != null ? String(x.sim_source) : null,
    active: x.active == null ? true : Number(x.active) !== 0,
  }
}
export type ListPersonasOpts = {
  /** Run/offer paths pass true to skip deactivated Sims. Default false: management views, id lookups and history keep every Sim. */
  activeOnly?: boolean
}
export async function listPersonas(projectId: string, opts: ListPersonasOpts = {}): Promise<PersonaRow[]> {
  const r = await db!.execute({
    sql: `SELECT p.*, (SELECT COUNT(*) FROM sim_traits t WHERE t.sim_id=p.id AND t.status='active') AS trait_count
          FROM personas p WHERE p.project_id=? ORDER BY p.created_at ASC`,
    args: [projectId],
  })
  const all = r.rows.map(rowToPersona)
  // Defensive read-side dedup: collapse exact name+role duplicates (case/space-insensitive),
  // keeping the earliest-created row. Fixes already-duplicated projects (e.g. Charantra) without
  // a data migration. Prevention happens at write time in POST /api/personas, but this is a
  // belt-and-suspenders guard that makes the list always clean regardless of DB state.
  const seen = new Map<string, boolean>()
  const deduped = all.filter(p => {
    const key = String(p.name || "").trim().toLowerCase().replace(/\s+/g, " ") +
                "\x00" +
                String(p.role || "").trim().toLowerCase().replace(/\s+/g, " ")
    if (seen.has(key)) return false
    seen.set(key, true)
    return true
  })
  // Filter AFTER the dedup so the active and full lists agree on which duplicate row represents a Sim.
  return opts.activeOnly ? deduped.filter(p => p.active !== false) : deduped
}

// Baseline QA Sim provisioning. ONE atomic INSERT OR IGNORE with a deterministic id (sim_baseline_<projectId>): a retried
// workspace/project creation, a concurrent request or a re-run of the backfill can never create a second one, and an existing
// row — including one the customer has since edited — is never overwritten. Returns true only when a row was actually created.
// A failure leaves nothing behind (single statement); callers treat it as best-effort so it never blocks workspace/project creation.
export async function ensureBaselineQaSim(projectId: string): Promise<boolean> {
  const q = BASELINE_QA_SIM
  const now = Date.now()
  const r = await db!.execute({
    sql: `INSERT OR IGNORE INTO personas (id,project_id,name,role,type,initials,accent,summary,insights_json,avatar,sim_class,side,goals_json,expertise,temperament,voice,watchfor_json,sim_source,persona_kind,validations_json,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [baselineQaId(projectId), projectId, q.name, q.role, q.type, q.initials, q.accent, q.summary,
           JSON.stringify(q.insights), null, q.simClass, q.side,
           JSON.stringify(q.core.goals), q.core.expertise, q.core.temperament, q.core.voice, JSON.stringify(q.core.watchFor),
           BASELINE_QA_SOURCE, "qa", JSON.stringify(canonicalValidations()), now, now],
  })
  return (r.rowsAffected ?? 0) > 0
}

// One-off, idempotent backfill for projects that existed before Baseline QA shipped. NOT run automatically (no startup hook,
// no migration) — it is invoked explicitly (see scripts/backfill-baseline-qa.ts), so deploying never mutates existing data.
export async function backfillBaselineQaSims(): Promise<{ projects: number; created: number }> {
  const r = await db!.execute({ sql: "SELECT id FROM projects", args: [] })
  let created = 0
  for (const row of r.rows) { if (await ensureBaselineQaSim(String((row as any).id))) created++ }
  return { projects: r.rows.length, created }
}

// KLA-838 (perf): count personas across an ACCOUNT in ONE aggregate query, for the Sim-creation quota
// (POST /api/personas). That path previously summed listPersonas(p.id).length over every project in the
// account — one SELECT per project (O(N-projects)) just to compute a single number. The account is the
// billing unit, so count directly over the account's projects. Pre-insert count (same call site), so
// this reflects the current DB state exactly like the old loop did. Counts raw persona rows; listPersonas
// applies a defensive read-side name+role dedup, so on the rare project with exact duplicate rows this
// can count 1 higher — which is the stricter (more correct) number for a creation quota.
export async function countPersonasForAccount(accountId: string): Promise<number> {
  const r = await db!.execute({
    // The system-provided Baseline QA Sim is not the customer's Sim: it must never consume their plan quota.
    sql: `SELECT COUNT(*) AS c FROM personas WHERE project_id IN (SELECT id FROM projects WHERE account_id=?) AND COALESCE(sim_source,'') <> '${BASELINE_QA_SOURCE}'`,
    args: [accountId],
  })
  return Number((r.rows[0] as any)?.c || 0)
}

// ── Global Sims v1: list personas for a project INCLUDING global Sims from sibling projects. ──
// Ownership / tenant safety: a global Sim is ONLY surfaced in projects that share the SAME account_id
// as the Sim's home project. The query joins via the projects table on account_id — so a global Sim
// can never leak to a different account even if the caller somehow knows another project's id.
//
// Dedup policy (explicit, to avoid ambiguity):
//   1. The home project sees the Sim as a normal row (isGlobal=true on the row, but it's "home").
//   2. Sibling projects see global Sims tagged isGlobal=true.
//   3. If a sibling already has its OWN Sim with the same normalized name+role, we prefer the
//      project's own Sim and SKIP the global — "local wins". This prevents a global "Power User"
//      from shadowing a project-specific "Power User" that has different traits.
//   4. In the home project itself the global Sim appears once (same as any own Sim; the read-side
//      dedup below handles any DB duplicates).
//
// The function resolves the account_id for `projectId` in one round-trip (projectById is cached-ish
// by the in-memory SQLite file), then does a UNION ALL query: own rows + sibling global rows.
export async function listPersonasForProject(projectId: string, opts: ListPersonasOpts = {}): Promise<PersonaRow[]> {
  // Step 1: resolve the account this project belongs to (needed for tenant-safe global lookup).
  const projRow = await db!.execute({ sql: "SELECT account_id FROM projects WHERE id=?", args: [projectId] })
  if (!projRow.rows.length) {
    // Unknown project → fall back to project-scoped list (safe: returns nothing if project is unknown).
    return listPersonas(projectId, opts)
  }
  const accountId = String((projRow.rows[0] as any).account_id)

  // Step 2: UNION own personas + global personas from sibling projects in the same account.
  // 'is_own' distinguishes them so we can apply the local-wins rule before returning.
  // Sibling globals: home project_id != this project, same account, is_global=1.
  // Trait count subquery is the same as listPersonas; NULLs on the sibling globals are fine
  // since they show trait_count=0 (traits stay project-scoped in v1).
  const r = await db!.execute({
    sql: `SELECT p.*, 1 AS is_own,
               (SELECT COUNT(*) FROM sim_traits t WHERE t.sim_id=p.id AND t.status='active') AS trait_count
          FROM personas p
          WHERE p.project_id=?
          UNION ALL
          SELECT p.*, 0 AS is_own,
               (SELECT COUNT(*) FROM sim_traits t WHERE t.sim_id=p.id AND t.status='active') AS trait_count
          FROM personas p
          JOIN projects pr ON pr.id = p.project_id
          WHERE p.is_global=1
            AND pr.account_id=?
            AND p.project_id != ?
          ORDER BY is_own DESC, created_at ASC`,
    args: [projectId, accountId, projectId],
  })

  // Step 3: Convert rows + apply local-wins dedup.
  // We process own rows first (is_own=1, ORDER BY is_own DESC), so the seen map gets populated
  // by own rows before any global rows are considered. This naturally implements "local wins":
  // a sibling global with the same normalized name+role is filtered out if the project already
  // has its own Sim with that identity.
  const seen = new Map<string, boolean>()
  const result: PersonaRow[] = []
  for (const x of r.rows) {
    const row = rowToPersona(x)
    // If this came from a sibling project (is_own=0), mark it as global in the response.
    // Own global Sims (is_global=1 AND is_own=1) also carry isGlobal=true — correct, since the
    // flag reflects the DB column, not whether it's "from elsewhere".
    const isOwn = !!(x as any).is_own
    if (!isOwn) row.isGlobal = true  // sibling global: surface the tag regardless of DB value

    // Dedup key: normalize name+role. Own rows win via insertion order (own rows come first).
    const key = String(row.name || "").trim().toLowerCase().replace(/\s+/g, " ") +
                "\x00" +
                String(row.role || "").trim().toLowerCase().replace(/\s+/g, " ")
    if (seen.has(key)) continue
    seen.set(key, true)
    result.push(row)
  }
  // Filter AFTER the dedup (same reason as listPersonas). A global Sim's flag is its home row's, so deactivating it at home
  // removes it from every sibling project's run lists too.
  return opts.activeOnly ? result.filter(p => p.active !== false) : result
}

// WP-S2: activate/deactivate a Sim. Scoped to its home project (a sibling project cannot toggle someone else's global Sim).
// Returns whether a row matched. Deliberately does not touch updated_at: it is not a content edit, so no OG card should bust.
export async function setPersonaActive(id: string, projectId: string, active: boolean): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE personas SET active=? WHERE id=? AND project_id=?",
    args: [active ? 1 : 0, id, projectId],
  })
  return Number(r.rowsAffected || 0) > 0
}

// Set or clear the is_global flag on a persona. Caller must verify ownership before calling.
export async function setPersonaGlobal(id: string, projectId: string, isGlobal: boolean): Promise<void> {
  await db!.execute({
    sql: "UPDATE personas SET is_global=?, updated_at=? WHERE id=? AND project_id=?",
    args: [isGlobal ? 1 : 0, Date.now(), id, projectId],
  })
}
export async function upsertPersona(id: string, projectId: string, data: Omit<PersonaRow, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>) {
  const now = Date.now()
  const core = data.core ?? null
  // Central enrichment: every write path (Describe / From site / From call / presets / custom / edit) lands here, so QA Sims always
  // persist the mandatory rules. `data.personaKind` is the caller's classification; the ON CONFLICT below never demotes a stored QA Sim.
  const kind: PersonaKind = data.simSource === BASELINE_QA_SOURCE ? "qa" : normalizePersonaKind(data.personaKind)
  const validationsJson = kind === "qa" ? JSON.stringify(canonicalValidations()) : null
  // A NEW Sim starts Deactivated (active=0): the user turns on only the Sims they want on the Sims tab. The ON CONFLICT update below
  // never touches `active`, so editing an existing Sim keeps its current Activated/Deactivated state.
  await db!.execute({
    sql: `INSERT INTO personas (id,project_id,name,role,type,initials,accent,summary,insights_json,avatar,sim_class,side,goals_json,expertise,temperament,voice,watchfor_json,sim_source,persona_kind,validations_json,created_at,updated_at,active)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)
          ON CONFLICT(id) DO UPDATE SET name=excluded.name,role=excluded.role,type=excluded.type,
          initials=excluded.initials,accent=excluded.accent,summary=excluded.summary,
          insights_json=excluded.insights_json,avatar=excluded.avatar,
          sim_class=excluded.sim_class,side=excluded.side,goals_json=excluded.goals_json,
          expertise=excluded.expertise,temperament=excluded.temperament,voice=excluded.voice,
          watchfor_json=excluded.watchfor_json,
          persona_kind=CASE WHEN personas.persona_kind='qa' OR excluded.persona_kind='qa' THEN 'qa' ELSE excluded.persona_kind END,
          validations_json=CASE WHEN excluded.persona_kind='qa' THEN excluded.validations_json WHEN personas.persona_kind='qa' THEN personas.validations_json ELSE NULL END,
          updated_at=excluded.updated_at`,
    args: [id, projectId, data.name, data.role, data.type, data.initials, data.accent, data.summary,
           JSON.stringify(data.insights), data.avatar ?? null,
           data.simClass ?? null, data.side ?? null,
           core ? JSON.stringify(core.goals ?? []) : null,
           core?.expertise ?? null, core?.temperament ?? null, core?.voice ?? null,
           core ? JSON.stringify(core.watchFor ?? []) : null,
           data.simSource ?? null,
           kind, validationsJson,
           now, now],
  })
  // KLA-739 (C2-5 residual a): a persona edit (name/role/initials/accent) changes the Sim OG card, but the
  // linked feedback row's own timestamps don't move — so its full-<version> card would stay cached stale.
  // Touch (monotonically) every feedback that cites this Sim so its OG version + key change → re-render.
  await touchFeedbackBySimId(id, projectId)
}
export async function deletePersona(id: string, projectId: string) {
  await db!.execute({ sql: "DELETE FROM personas WHERE id=? AND project_id=?", args: [id, projectId] })
  // KLA-739 (C2-5 residual a): a deleted persona would otherwise leave the stale card (with the now-gone
  // persona's identity) cached. Bust every citing feedback's OG cache so it re-renders as a generic Sim.
  await touchFeedbackBySimId(id, projectId)
}

// KLA-739 (C2-5): monotonically advance updated_at on every feedback row that cites `simId`, so any Sim
// OG card derived from that persona busts its immutable cache. Strictly beyond all key timestamps.
export async function touchFeedbackBySimId(simId: string, projectId: string): Promise<void> {
  await db!.execute({
    sql: `UPDATE feedback SET updated_at=${MONOTONIC_UPDATED_AT_SQL} WHERE sim_id=? AND project_id=?`,
    args: [Date.now(), simId, projectId],
  })
}

// ── screenshots / feedback / activity (Sims-dashboard ledger, P0) ──
// project_id is the denormalized 'proj_'+workspaceId string (no FK; projects table lands in P2).
export type ScreenshotInsert = {
  id?: string; projectId?: string | null; s3Key: string; bucket: string; contentType: string
  acl?: string; bytes?: number | null; ownerEmail?: string | null; expiresAt?: number | null
  thumbKey?: string | null
  /** Idempotent submissions use a deterministic id: re-inserting the same shot on a retry must be a no-op, not a primary-key error. */
  ignoreConflict?: boolean
}
export async function insertScreenshot(s: ScreenshotInsert): Promise<string> {
  // Caller may pre-supply the id (so it can mint the permanent /img signed link before insert).
  const id = s.id ?? "shot_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT ${s.ignoreConflict ? "OR IGNORE " : ""}INTO screenshots (id,project_id,s3_key,bucket,content_type,acl,bytes,owner_email,expires_at,created_at,thumb_key)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, s.projectId ?? null, s.s3Key, s.bucket, s.contentType, s.acl ?? "private",
           s.bytes ?? null, s.ownerEmail ?? null, s.expiresAt ?? null, Date.now(), s.thumbKey ?? null],
  })
  return id
}

export type ScreenshotRow = {
  id: string; projectId: string | null; s3Key: string; bucket: string
  contentType: string; acl: string; bytes: number | null; ownerEmail: string | null
  expiresAt: number | null; createdAt: number; thumbKey: string | null
}
// KD-3247: batch lookup (one query) so the Sim Reports list can attach every row's thumbnail link up front instead of
// the dashboard making one /api/screenshots/:id round-trip per row. Scoped to the project the caller already has access to.
export async function screenshotsByIds(projectId: string, ids: string[]): Promise<Map<string, ScreenshotRow>> {
  const out = new Map<string, ScreenshotRow>()
  const uniq = [...new Set(ids.filter(Boolean))]
  for (let i = 0; i < uniq.length; i += 200) {
    const part = uniq.slice(i, i + 200)
    const r = await db!.execute({
      sql: `SELECT * FROM screenshots WHERE project_id=? AND id IN (${part.map(() => "?").join(",")})`,
      args: [projectId, ...part],
    })
    for (const x of r.rows as any[]) {
      out.set(String(x.id), {
        id: String(x.id), projectId: x.project_id != null ? String(x.project_id) : null,
        s3Key: String(x.s3_key), bucket: String(x.bucket), contentType: String(x.content_type),
        acl: String(x.acl || "private"), bytes: x.bytes != null ? Number(x.bytes) : null,
        ownerEmail: x.owner_email != null ? String(x.owner_email) : null,
        expiresAt: x.expires_at != null ? Number(x.expires_at) : null, createdAt: Number(x.created_at),
        thumbKey: x.thumb_key != null ? String(x.thumb_key) : null,
      })
    }
  }
  return out
}

// KD-3247: attach a server-generated thumbnail to an existing screenshot row (Sim captures arrive without one).
// Only fills an EMPTY thumb_key so it never overwrites a client-supplied thumbnail.
export async function setScreenshotThumbKey(id: string, thumbKey: string): Promise<boolean> {
  const r = await db!.execute({ sql: "UPDATE screenshots SET thumb_key=? WHERE id=? AND thumb_key IS NULL", args: [thumbKey, id] })
  return (r.rowsAffected ?? 0) > 0
}

// Look up one screenshot ledger row by id (for the membership-checked signed-URL endpoint).
export async function screenshotById(id: string): Promise<ScreenshotRow | null> {
  const r = await db!.execute({ sql: "SELECT * FROM screenshots WHERE id=?", args: [id] })
  if (!r.rows.length) return null
  const x = r.rows[0] as any
  return {
    id: String(x.id), projectId: x.project_id != null ? String(x.project_id) : null,
    s3Key: String(x.s3_key), bucket: String(x.bucket), contentType: String(x.content_type),
    acl: String(x.acl || "private"), bytes: x.bytes != null ? Number(x.bytes) : null,
    ownerEmail: x.owner_email != null ? String(x.owner_email) : null,
    expiresAt: x.expires_at != null ? Number(x.expires_at) : null, createdAt: Number(x.created_at),
    thumbKey: x.thumb_key != null ? String(x.thumb_key) : null,
  }
}

export type FeedbackInsert = {
  projectId: string; simId?: string | null; actorEmail?: string | null
  urlHost?: string | null; urlPath?: string | null; sourceReferrer?: string | null
  observation?: string | null; sentiment?: string | null; priority?: string | null
  screenshotId?: string | null; suggestedBug?: any; citedTraitIds?: any
  sourceQuote?: string | null; sourceTranscriptId?: string | null; sourceDate?: number | null
  planeIssueKey?: string | null; planeIssueUrl?: string | null
  issueKey?: string | null
  clientContext?: any  // captured ReportContext (console/network/env + identity/metadata), G2/G3/G5
  annotations?: any    // structured markup: { w, h, shapes:Shape[], region?, selector? } — re-rendered as the ticket overlay
  source?: string | null  // KLA-173: 'manual' | 'widget' | null (null → derived from sim_id at read time)
  signature?: string | null  // BugHerd sub-project A: client-error fingerprint for dedup via findFeedbackBySignature
  reportType?: "bug" | "feature" | "task" | "query" | null  // connector field mapping / PX4 #411: kind chosen at submit
  // KLAVITYKLA-440: server-side ingest capture (always set at the ingest endpoint, never client-trusted).
  reportIp?: string | null       // client IP via the trusted-proxy XFF helper
  reportUrl?: string | null      // top-level page the report was filed from (query/fragment stripped)
  reportGeoJson?: string | null  // best-effort geo/company enrichment JSON (may be stamped async post-insert)
  title?: string | null      // PX4 #411: explicit one-line issue Title (preferred over auto-title on export)
  // PX4 #425: non-image files. KLAVITYKLA-480: video/* uploads are seeded transcript_status="pending" at
  // ingest (an async STT pass flips it to done/skipped/failed and stores the transcript in-place by key).
  attachments?: Array<{ key: string; filename: string; contentType: string; size: number; transcript_status?: string }> | null
  // KLAVITYKLA-438 "Record me": video recordings. `id` is the stable per-recording identity (Phase 2 transcript ref).
  recordings?: Array<{ id: string; key: string; contentType: string; bytes: number; durationMs: number; w: number; h: number; screenOnly: boolean }> | null
  reporter?: Record<string, string> | null   // PX4 #439: resolved reporter identity (id/email/name/org/...)
  clientInfo?: Record<string, any> | null     // PX4 #428: captured browser/app info (browser/os/viewport/...)
  // KLAVITYKLA-441: resolved auto-labels from the project's rules (first match wins). Null when unmatched.
  reportEnv?: string | null
  reportOrg?: string | null
  reportServer?: string | null
  // #544 follow-up (Codex re-review): the /api/feedback ingest sets this for UNTRUSTED (anonymous /
  // non-member cross-origin widget) OR QUARANTINED (studio-demo / sim / autosim / adhoc / trail / walk)
  // intake. When set, the initial status is FORCED to 'new' even if the client-supplied priority is
  // high/urgent — closing the priority-self-elevation board bypass. The priority VALUE is still persisted
  // for display/sorting; only its power to seed status='open' is removed. Authenticated-member intake
  // leaves this false and keeps the normal priority→status behavior.
  forceNewStatus?: boolean
}

// Triage gate: new feedback is "new" (needs triage) unless it's a high-priority
// signal, which is auto-accepted straight to an open bug. Recurrence ≥3 promotes
// a still-"new" item later (see bumpFeedbackRecurrence). #544 follow-up: high/urgent
// only seeds 'open' for TRUSTED intake — untrusted/quarantined callers pass
// forceNewStatus (see insertFeedback) so a client-claimed priority can't self-elevate onto the board.
export function initialFeedbackStatus(priority: string | null | undefined): "new" | "open" {
  return (priority === "urgent" || priority === "high") ? "open" : "new"
}

/** Column list of the feedback INSERT (one definition shared by the plain and the idempotent-submission variants). */
const FEEDBACK_INSERT_COLS = "id,project_id,sim_id,actor_email,url_host,url_path,source_referrer,observation,sentiment,priority, screenshot_id,suggested_bug_json,cited_trait_ids_json,source_quote,source_transcript_id,source_date, plane_issue_key,plane_issue_url,issue_key,recurrence_count,recurrence_dates_json,last_seen_at,client_context_json,annotations_json,source,signature,report_type,report_ip,report_url,report_geo_json,report_env,report_org,report_server,title,attachments_json,recordings_json,reporter_json,client_info_json,created_at,status"
function feedbackInsertArgs(f: FeedbackInsert, id: string, now: number, status: string): any[] {
  return [id, f.projectId, f.simId ?? null, f.actorEmail ?? null, f.urlHost ?? null, f.urlPath ?? null, f.sourceReferrer ?? null,
           f.observation ?? null, f.sentiment ?? null, f.priority ?? null, f.screenshotId ?? null,
           f.suggestedBug != null ? JSON.stringify(f.suggestedBug) : null,
           f.citedTraitIds != null ? JSON.stringify(f.citedTraitIds) : null,
           f.sourceQuote ?? null, f.sourceTranscriptId ?? null, f.sourceDate ?? null,
           f.planeIssueKey ?? null, f.planeIssueUrl ?? null,
           f.issueKey ?? null, 1, JSON.stringify([now]), now,
           f.clientContext != null ? JSON.stringify(f.clientContext) : null,
           f.annotations != null ? JSON.stringify(f.annotations) : null,
           f.source ?? null, f.signature ?? null, f.reportType ?? null,
           f.reportIp ?? null, f.reportUrl ?? null, f.reportGeoJson ?? null,
           f.reportEnv ?? null, f.reportOrg ?? null, f.reportServer ?? null,
           f.title ?? null, (f.attachments && f.attachments.length) ? JSON.stringify(f.attachments) : null,
           (f.recordings && f.recordings.length) ? JSON.stringify(f.recordings) : null,
           (f.reporter && Object.keys(f.reporter).length) ? JSON.stringify(f.reporter) : null,
           (f.clientInfo && Object.keys(f.clientInfo).length) ? JSON.stringify(f.clientInfo) : null,
           now, status]
}
const qmarks = (n: number) => Array(n).fill("?").join(",")

/**
 * Insert a report and give it its per-project number. The counter bump (projects.ticket_seq) and the INSERT — which reads the bumped
 * value as its seq_num — are ONE db.batch (a single transaction, one round trip) instead of INSERT → UPDATE…RETURNING → UPDATE (three
 * sequential round trips). Numbering stays atomic: the batch holds the write lock from its first statement, so two concurrent inserts
 * cannot read the same counter, and the unique (project_id, seq_num) index remains the backstop. With NO project row (some unit tests
 * insert for a bare project id) the bump matches nothing, and the MAX(seq_num)+1 fallback in allocTicketSeq numbers the row as before.
 * If the batch itself fails (e.g. an old schema without ticket_seq) the legacy insert + allocTicketSeq path runs; it reuses the SAME id,
 * so a "batch actually committed" outcome shows up as a primary-key conflict and is treated as success — never a duplicate row.
 */
export async function insertFeedback(f: FeedbackInsert): Promise<string> {
  const id = "fb_" + crypto.randomUUID()
  const now = Date.now()
  // #544 follow-up: untrusted/quarantined intake is pinned to 'new' regardless of the claimed priority
  // (priority-self-elevation guard). The priority column below still stores f.priority verbatim.
  const status = f.forceNewStatus || f.simId ? "new" : initialFeedbackStatus(f.priority)
  const args = feedbackInsertArgs(f, id, now, status)
  // KD-3082: a Sim Report numbers from its own Sim Reports count (sim_ticket_seq → sim_seq_num); every other report from the
  // Tickets sequence (ticket_seq → seq_num). A Sim Report gets its Tickets number later, when it is accepted.
  const sq = seqColsFor(f.simId)
  try {
    const rs = await db!.batch([
      { sql: `UPDATE projects SET ${sq.counter} = ${sq.counter} + 1 WHERE id=?`, args: [f.projectId] },
      { sql: `INSERT INTO feedback (${FEEDBACK_INSERT_COLS},${sq.col}) VALUES (${qmarks(args.length)},(SELECT ${sq.counter} FROM projects WHERE id=?))`, args: [...args, f.projectId] },
    ], "write")
    if (Number(rs[0]?.rowsAffected || 0) === 0) await allocFeedbackSeq(f.projectId, id, now, !!f.simId)
  } catch (e: any) {
    try {
      await db!.execute({ sql: `INSERT INTO feedback (${FEEDBACK_INSERT_COLS}) VALUES (${qmarks(args.length)})`, args })
      await allocFeedbackSeq(f.projectId, id, now, !!f.simId)
    } catch (e2: any) {
      if (!/UNIQUE constraint failed: feedback\.id|PRIMARY KEY/i.test(String(e2?.message || e2))) throw e2
      // the batch above had in fact committed (ambiguous failure) — the row exists with its number
    }
  }
  invalidateDashboardCache(f.projectId) // #722 (P2.2): new report changes counts/insights
  return id
}

/**
 * insertFeedback for an idempotent submission: the key is marked DONE in the SAME transaction as the ticket and its number, and the
 * ticket is created ONLY IF this attempt still owns the claim (the INSERT and the counter bump are guarded by "the key now points at
 * this feedback id"). So (a) a crash can never leave a ticket without its key or a key without its ticket, and (b) an attempt whose
 * claim was taken over cannot create a second ticket — it gets { lost: true } and must answer from the key's recorded outcome instead.
 */
export async function insertFeedbackForSubmission(
  f: FeedbackInsert,
  sub: { projectId: string; key: string; owner: string; evidenceJson: string | null },
): Promise<{ id: string } | { lost: true }> {
  const id = "fb_" + crypto.randomUUID()
  const now = Date.now()
  // #544 follow-up: untrusted/quarantined intake is pinned to 'new' regardless of the claimed priority
  // (priority-self-elevation guard). The priority column below still stores f.priority verbatim.
  const status = f.forceNewStatus || f.simId ? "new" : initialFeedbackStatus(f.priority)
  const args = feedbackInsertArgs(f, id, now, status)
  const guard = "EXISTS (SELECT 1 FROM submission_keys WHERE project_id=? AND submission_key=? AND feedback_id=? AND state='done')"
  const sq = seqColsFor(f.simId)   // KD-3082: Sim Reports use their own count until accepted
  const rs = await db!.batch([
    { sql: "UPDATE submission_keys SET state='done', feedback_id=?, deduped=0, evidence_json=?, updated_at=? WHERE project_id=? AND submission_key=? AND owner=? AND state='pending'",
      args: [id, sub.evidenceJson, now, sub.projectId, sub.key, sub.owner] },
    { sql: `UPDATE projects SET ${sq.counter} = ${sq.counter} + 1 WHERE id=? AND ${guard}`, args: [f.projectId, sub.projectId, sub.key, id] },
    { sql: `INSERT INTO feedback (${FEEDBACK_INSERT_COLS},${sq.col}) SELECT ${qmarks(args.length)},(SELECT ${sq.counter} FROM projects WHERE id=?) WHERE ${guard}`,
      args: [...args, f.projectId, sub.projectId, sub.key, id] },
  ], "write")
  if (Number(rs[0]?.rowsAffected || 0) !== 1 || Number(rs[2]?.rowsAffected || 0) !== 1) return { lost: true }
  if (Number(rs[1]?.rowsAffected || 0) === 0) await allocFeedbackSeq(f.projectId, id, now, !!f.simId)   // no projects row → MAX+1 fallback
  invalidateDashboardCache(f.projectId)
  return { id }
}

/** True when the project has at least one report other than `exceptId` — the cheap "is this the very first report?" check (was COUNT(*)). */
export async function projectHasOtherFeedback(projectId: string, exceptId: string): Promise<boolean> {
  const r = await db!.execute({ sql: "SELECT 1 AS x FROM feedback WHERE project_id=? AND id<>? LIMIT 1", args: [projectId, exceptId] })
  return r.rows.length > 0
}

// KLAVITYKLA-440: stamp the async geo/company enrichment onto a report row after insert. The IP is
// captured synchronously at ingest; the ip-api lookup can take up to a few seconds, so it runs
// fire-and-forget and back-fills report_geo_json here. Best-effort — a failed/empty enrichment leaves
// the column NULL and never affects the already-persisted report.
export async function updateFeedbackReportGeo(id: string, geoJson: string): Promise<void> {
  await db!.execute({ sql: "UPDATE feedback SET report_geo_json=? WHERE id=?", args: [geoJson, id] })
}

// KLAVITYKLA-453: stamp how many evidence items (screenshots + attachments + recordings) were DROPPED at
// ingest because their bytes failed to upload to object storage. Best-effort, additive — makes the
// otherwise-silent evidence loss visible on the row. The report itself is already persisted.
export async function updateFeedbackEvidenceDropped(id: string, count: number): Promise<void> {
  await db!.execute({ sql: "UPDATE feedback SET evidence_dropped=? WHERE id=?", args: [count, id] })
}

// Record the downstream tracker issue on a feedback row after it is filed (tracker is optional/best-effort).
export async function updateFeedbackTracker(id: string, planeIssueKey: string | null, planeIssueUrl: string | null) {
  // #722-fix (Codex QA, Finding 1): dashboardCounts.tickets counts `plane_issue_key IS NOT NULL`, so
  // writing plane_issue_key here changes that aggregate — but this row-only UPDATE (WHERE id=?) carried
  // no projectId and did not bust the cache, leaving the cached ticket count stale (0) after a real file.
  // RETURNING project_id gets the owning project in the same round-trip so we can invalidate it.
  const r = await db!.execute({
    sql: "UPDATE feedback SET plane_issue_key=?, plane_issue_url=? WHERE id=? RETURNING project_id",
    args: [planeIssueKey, planeIssueUrl, id],
  })
  const pid = r.rows?.[0] ? (r.rows[0] as any).project_id : null
  if (pid) invalidateDashboardCache(String(pid))
}

// KLAVITYKLA-524: advance an autofiled human Snap from 'new' → 'open' once its external ticket
// is SUCCESSFULLY created, so the report leaves "New Reports" and shows up in the Tickets list
// (listTicketsPaginated excludes status='new'). Guarded WHERE status='new':
//   • idempotent — a report already advanced (or later triage-accepted) is a no-op, so it never
//     fights the #470 export idempotency guard or double-advances;
//   • never downgrades — urgent/high reports that start life 'open', or anything already in_progress/
//     closed, are left exactly as-is.
// Returns true iff this call actually flipped the row (i.e. it was 'new').
export async function advanceFeedbackToOpenIfNew(feedbackId: string, projectId: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE feedback SET status='open' WHERE id=? AND project_id=? AND status='new'",
    args: [feedbackId, projectId],
  })
  if ((r.rowsAffected ?? 0) > 0) {
    // KD-3082: a Sim Report reaching the Tickets board takes the next Tickets number (no-op for everything else).
    await assignTicketSeqOnAccept(projectId, feedbackId).catch((e: any) => console.warn("accept ticket number skipped:", e?.message || e))
    invalidateDashboardCache(projectId) // #722 (P2.2): status new→open
  }
  return (r.rowsAffected ?? 0) > 0
}

export type ActivityInsert = {
  projectId: string; type: string; actorEmail?: string | null; simId?: string | null
  urlHost?: string | null; urlPath?: string | null
  feedbackId?: string | null; screenshotId?: string | null; meta?: any
}
export async function insertActivity(a: ActivityInsert): Promise<string> {
  const id = "evt_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO activity_events (id,project_id,type,actor_email,sim_id,url_host,url_path,feedback_id,screenshot_id,meta_json,created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, a.projectId, a.type, a.actorEmail ?? null, a.simId ?? null, a.urlHost ?? null, a.urlPath ?? null,
           a.feedbackId ?? null, a.screenshotId ?? null, a.meta != null ? JSON.stringify(a.meta) : null, Date.now()],
  })
  invalidateDashboardCache(a.projectId) // #722 (P2.2): new activity event changes the activity count
  // KD-221: ticket updates notify the ticket's assignee (top-bar bell). Fire-and-forget — never slows or
  // fails the write that logged the activity.
  void notifyAssigneeOfTicketUpdate(a).catch((e: any) => console.warn("notification skipped:", e?.message || e))
  return id
}

// ── KD-221: in-app notifications ─────────────────────────────────────────────────────────────────────
// Ticket-update activity types that notify the ticket's assignee. Comment/label/description updates aren't
// activity events, so their routes call notifyAssigneeOfTicketUpdate directly with these extra types.
export const NOTIFY_ASSIGNEE_TYPES = new Set([
  "ticket_created", // a new ticket created already assigned to someone else → "assigned you a new ticket"
  "ticket_status_changed", "ticket_priority_changed", "ticket_assignee_changed", "ticket_title_changed",
  "ticket_attachment_added", "ticket_attachment_removed", "ticket_screenshot_annotated", "ticket_qa_closed",
  "ticket_commented", "ticket_label_added", "ticket_label_removed", "ticket_description_changed",
  "ticket_comment_edited",  // someone edited a comment on a ticket assigned to you
  "ticket_comment_deleted", // someone deleted a comment on a ticket assigned to you
  "ticket_restored",        // a deleted ticket was put back (pairs with ticket_deleted, which already notifies)
])

// KD-3134: updates the ticket's reporter hears about too (besides the assignee).
export const REPORTER_NOTIFY_TYPES = new Set(["ticket_status_changed", "ticket_priority_changed", "ticket_restored"])

const _notifEmail = (v: unknown): string | null => {
  const e = v == null ? "" : String(v).trim().toLowerCase()
  return e && e.includes("@") ? e : null
}

export async function createNotification(n: {
  recipientEmail: string; projectId: string; feedbackId?: string | null; type: string; actorEmail?: string | null; meta?: any
}): Promise<string> {
  const id = "ntf_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO notifications (id,recipient_email,project_id,feedback_id,type,actor_email,meta_json,created_at,read_at)
          VALUES (?,?,?,?,?,?,?,?,NULL)`,
    args: [id, n.recipientEmail.toLowerCase(), n.projectId, n.feedbackId ?? null, n.type, n.actorEmail ?? null,
           n.meta != null ? JSON.stringify(n.meta) : null, Date.now()],
  })
  return id
}

// Who hears about a ticket update: the ticket's current assignee — never the person who made the change.
// For an assignment change, the NEW assignee ("assigned you") and the PREVIOUS one ("reassigned") hear it.
export async function notifyAssigneeOfTicketUpdate(a: ActivityInsert): Promise<number> {
  if (!db || !a.feedbackId || !NOTIFY_ASSIGNEE_TYPES.has(a.type)) return 0
  const actor = _notifEmail(a.actorEmail)
  const recipients: string[] = []
  if (a.type === "ticket_assignee_changed") {
    for (const e of [a.meta?.to, a.meta?.from]) { const r = _notifEmail(e); if (r) recipients.push(r) }
  } else {
    const r = await db.execute({ sql: "SELECT assignee, contact_email, actor_email FROM feedback WHERE id=? AND project_id=?", args: [a.feedbackId, a.projectId] })
    const row: any = r.rows[0] || {}
    const assignee = _notifEmail(row.assignee)
    if (assignee) recipients.push(assignee)
    // KD-3134: a status or priority change also notifies the ticket's REPORTER (the "Reporter" shown on the ticket:
    // the composer's contact email, else whoever filed it), matching who the status-change email goes to. Before,
    // only the assignee heard, so a change to an unassigned ticket, or by its assignee, put nothing in anyone's bell.
    if (REPORTER_NOTIFY_TYPES.has(a.type)) {
      const reporter = _notifEmail(row.contact_email) || _notifEmail(row.actor_email)
      if (reporter) recipients.push(reporter)
    }
  }
  const uniq = [...new Set(recipients)].filter(e => e !== actor)
  for (const to of uniq) {
    await createNotification({ recipientEmail: to, projectId: a.projectId, feedbackId: a.feedbackId, type: a.type, actorEmail: actor, meta: a.meta ?? null })
  }
  return uniq.length
}

// KD-3134: deleting a ticket (single or bulk — both go through deleteTicketsBulk) notifies its assignee and
// reporter, never the person who deleted it. The ticket row is already gone, so its title/number ride in meta.
export async function notifyTicketsDeleted(projectId: string, tickets: DeletedTicketInfo[], actorEmail: string | null): Promise<number> {
  if (!db) return 0
  const actor = _notifEmail(actorEmail)
  let sent = 0
  for (const t of tickets) {
    const uniq = [...new Set([t.assignee, t.reporter].filter((e): e is string => !!e))].filter(e => e !== actor)
    for (const to of uniq) {
      await createNotification({ recipientEmail: to, projectId, feedbackId: t.id, type: "ticket_deleted", actorEmail: actor,
        meta: { title: t.title, seqNum: t.seqNum } })
      sent++
    }
  }
  return sent
}

export type NotificationRow = {
  id: string; projectId: string; projectName: string | null; feedbackId: string | null; type: string
  actorEmail: string | null; meta: any; createdAt: number; readAt: number | null
  ticketTitle: string | null; ticketSeq: number | null
}

export async function listNotifications(recipientEmail: string, limit = 30): Promise<NotificationRow[]> {
  const r = await db!.execute({
    sql: `SELECT n.*, p.name AS project_name, f.title AS f_title, f.suggested_bug_json AS f_sb, f.observation AS f_obs, f.seq_num AS f_seq,
                 (f.id IS NOT NULL) AS f_exists
          FROM notifications n
          LEFT JOIN projects p ON p.id = n.project_id
          LEFT JOIN feedback f ON f.id = n.feedback_id
          WHERE n.recipient_email = ?
          ORDER BY n.created_at DESC LIMIT ?`,
    args: [recipientEmail.toLowerCase(), Math.max(1, Math.min(100, limit))],
  })
  return r.rows.map((x: any) => {
    let meta: any = null
    try { meta = x.meta_json ? JSON.parse(String(x.meta_json)) : null } catch { meta = null }
    return {
      id: String(x.id), projectId: String(x.project_id), projectName: x.project_name != null ? String(x.project_name) : null,
      feedbackId: x.feedback_id != null ? String(x.feedback_id) : null, type: String(x.type),
      actorEmail: x.actor_email != null ? String(x.actor_email) : null, meta,
      createdAt: Number(x.created_at), readAt: x.read_at != null ? Number(x.read_at) : null,
      // A deleted ticket's row is gone — fall back to the title/number captured in meta at delete time (KD-3134).
      ticketTitle: Number(x.f_exists) ? effectiveTicketTitle({ title: x.f_title, suggested_bug_json: x.f_sb, observation: x.f_obs })
        : (meta?.title != null ? String(meta.title) : null),
      ticketSeq: x.f_seq != null ? Number(x.f_seq) : (meta?.seqNum != null ? Number(meta.seqNum) : null),
    }
  })
}

export async function countUnreadNotifications(recipientEmail: string): Promise<number> {
  const r = await db!.execute({
    sql: "SELECT COUNT(*) AS n FROM notifications WHERE recipient_email=? AND read_at IS NULL",
    args: [recipientEmail.toLowerCase()],
  })
  return Number(r.rows[0]?.n ?? 0)
}

// Mark the recipient's notifications read — the given ids, or all of them when `ids` is null.
export async function markNotificationsRead(recipientEmail: string, ids: string[] | null): Promise<number> {
  const now = Date.now()
  if (ids === null) {
    const r = await db!.execute({ sql: "UPDATE notifications SET read_at=? WHERE recipient_email=? AND read_at IS NULL", args: [now, recipientEmail.toLowerCase()] })
    return r.rowsAffected ?? 0
  }
  const clean = ids.map(String).filter(Boolean).slice(0, 100)
  if (!clean.length) return 0
  const r = await db!.execute({
    sql: `UPDATE notifications SET read_at=? WHERE recipient_email=? AND read_at IS NULL AND id IN (${clean.map(() => "?").join(",")})`,
    args: [now, recipientEmail.toLowerCase(), ...clean],
  })
  return r.rowsAffected ?? 0
}

// ── dashboard reads (P1) — indexed, project-scoped, newest-first. Reads only. ──
export type ActivityRow = {
  id: string; projectId: string; type: string; actorEmail: string | null; simId: string | null
  urlHost: string | null; urlPath: string | null; feedbackId: string | null
  screenshotId: string | null; meta: any; createdAt: number
}
function rowToActivity(x: any): ActivityRow {
  return {
    id: String(x.id), projectId: String(x.project_id), type: String(x.type),
    actorEmail: x.actor_email != null ? String(x.actor_email) : null,
    simId: x.sim_id != null ? String(x.sim_id) : null,
    urlHost: x.url_host != null ? String(x.url_host) : null,
    urlPath: x.url_path != null ? String(x.url_path) : null,
    feedbackId: x.feedback_id != null ? String(x.feedback_id) : null,
    screenshotId: x.screenshot_id != null ? String(x.screenshot_id) : null,
    meta: x.meta_json ? JSON.parse(String(x.meta_json)) : null,
    createdAt: Number(x.created_at),
  }
}
// Recent activity for a project, newest-first. Non-admins pass actorEmail to see only their own rows
// (uses evt_actor_idx); admins omit it to see all (uses evt_proj_idx).
export async function listActivity(projectId: string, opts: { actorEmail?: string | null; types?: string[]; limit?: number } = {}): Promise<ActivityRow[]> {
  const limit = opts.limit ?? 20
  // Optional type filter (R6 named observability: e.g. types=['review_run']). Inlined IN-list — values are
  // server-controlled enum strings, never user input.
  const typeFilter = opts.types && opts.types.length
    ? ` AND type IN (${opts.types.map(() => "?").join(",")})`
    : ""
  const typeArgs = opts.types && opts.types.length ? opts.types : []
  const r = opts.actorEmail
    ? await db!.execute({ sql: `SELECT * FROM activity_events WHERE project_id=? AND actor_email=?${typeFilter} ORDER BY created_at DESC LIMIT ?`, args: [projectId, opts.actorEmail, ...typeArgs, limit] })
    : await db!.execute({ sql: `SELECT * FROM activity_events WHERE project_id=?${typeFilter} ORDER BY created_at DESC LIMIT ?`, args: [projectId, ...typeArgs, limit] })
  return r.rows.map(rowToActivity)
}

export type CommentAttachment = { key: string; filename: string; contentType: string; size?: number; url?: string | null }
export type TicketCommentRow = {
  id: string; feedbackId: string; author: string | null; body: string; createdAt: number; editedAt: number | null
  // KD-217: images / videos attached to the comment (storage entries; the server adds a presigned url when it returns them).
  attachments: CommentAttachment[]
}
function parseCommentAttachments(raw: any): CommentAttachment[] {
  if (raw == null || raw === "") return []
  try {
    const v = JSON.parse(String(raw))
    return Array.isArray(v) ? v.filter((a) => a && typeof a === "object" && a.key) : []
  } catch { return [] }
}
function rowToTicketComment(x: any): TicketCommentRow {
  return {
    id: String(x.id),
    feedbackId: String(x.feedback_id),
    author: x.author != null ? String(x.author) : null,
    body: String(x.body),
    createdAt: Number(x.created_at),
    editedAt: x.edited_at != null ? Number(x.edited_at) : null,
    attachments: parseCommentAttachments(x.attachments_json),
  }
}
export async function insertTicketComment(feedbackId: string, author: string | null, body: string, attachments: CommentAttachment[] = []): Promise<TicketCommentRow> {
  const trimmed = String(body || "").trim()
  // KD-217: a comment may be attachments only (no text) — but never completely empty.
  if (!trimmed && !attachments.length) throw new Error("comment body required")
  // KLA-780 round-3 (Muse C3-6, checklist L): a comment on a MERGED (hidden) row would be invisible on
  // the board. Redirect it to the live survivor so the comment lands on the ticket that's actually shown.
  {
    const fr = await db!.execute({ sql: "SELECT project_id, merged_into FROM feedback WHERE id=? LIMIT 1", args: [feedbackId] })
    const mi = fr.rows.length ? (fr.rows[0] as any).merged_into : null
    if (mi != null && String(mi).trim() !== "") {
      feedbackId = await resolveLiveRoot(String((fr.rows[0] as any).project_id), feedbackId)
    }
  }
  const id = "tc_" + crypto.randomUUID()
  const createdAt = Date.now()
  await db!.execute({
    sql: "INSERT INTO ticket_comments (id,feedback_id,author,body,created_at,attachments_json) VALUES (?,?,?,?,?,?)",
    args: [id, feedbackId, author ?? null, trimmed, createdAt, attachments.length ? JSON.stringify(attachments) : null],
  })
  return { id, feedbackId, author: author ?? null, body: trimmed, createdAt, editedAt: null, attachments }
}
export async function listTicketComments(feedbackId: string): Promise<TicketCommentRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM ticket_comments WHERE feedback_id=? ORDER BY created_at ASC, id ASC",
    args: [feedbackId],
  })
  return r.rows.map(rowToTicketComment)
}

// KD-158: edit an already-posted comment's body. Scoped by feedbackId so a comment id can't be
// used to edit a comment on an unrelated ticket. Returns the updated row, or null if not found.
export async function updateTicketComment(commentId: string, feedbackId: string, body: string, removeKeys: string[] = []): Promise<TicketCommentRow | null> {
  const trimmed = String(body || "").trim()
  const editedAt = Date.now()
  // KD-217: an edit may also drop some of the comment's attachments (removeKeys = their storage keys). The text may then be empty
  // only while at least one attachment is left — a comment is never completely empty.
  let attachmentsJson: string | null | undefined
  if (removeKeys.length) {
    const cur = await db!.execute({ sql: "SELECT attachments_json FROM ticket_comments WHERE id=? AND feedback_id=? LIMIT 1", args: [commentId, feedbackId] })
    if (!cur.rows.length) return null
    const keep = parseCommentAttachments((cur.rows[0] as any).attachments_json).filter((a) => !removeKeys.includes(String(a.key)))
    if (!trimmed && !keep.length) throw new Error("comment body required")
    attachmentsJson = keep.length ? JSON.stringify(keep) : null
  } else if (!trimmed) {
    const cur = await db!.execute({ sql: "SELECT attachments_json FROM ticket_comments WHERE id=? AND feedback_id=? LIMIT 1", args: [commentId, feedbackId] })
    if (!cur.rows.length) return null
    if (!parseCommentAttachments((cur.rows[0] as any).attachments_json).length) throw new Error("comment body required")
  }
  const r = attachmentsJson === undefined
    ? await db!.execute({ sql: "UPDATE ticket_comments SET body=?, edited_at=? WHERE id=? AND feedback_id=?", args: [trimmed, editedAt, commentId, feedbackId] })
    : await db!.execute({ sql: "UPDATE ticket_comments SET body=?, edited_at=?, attachments_json=? WHERE id=? AND feedback_id=?", args: [trimmed, editedAt, attachmentsJson, commentId, feedbackId] })
  if (Number(r.rowsAffected) === 0) return null
  const sel = await db!.execute({ sql: "SELECT * FROM ticket_comments WHERE id=? LIMIT 1", args: [commentId] })
  return sel.rows.length ? rowToTicketComment(sel.rows[0]) : null
}

// KD-158: permanently remove a posted comment. Scoped by feedbackId for the same reason as above.
export async function deleteTicketComment(commentId: string, feedbackId: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "DELETE FROM ticket_comments WHERE id=? AND feedback_id=?",
    args: [commentId, feedbackId],
  })
  return Number(r.rowsAffected) > 0
}

export type TicketTimelineItem =
  | { id: string; kind: "comment"; type: "comment"; author: string | null; body: string; createdAt: number; editedAt: number | null; attachments: CommentAttachment[] }
  | { id: string; kind: "activity"; type: string; actorEmail: string | null; meta: any; createdAt: number }
  | { id: string; kind: "ticket_export"; type: "connector_export"; actorEmail: string | null; meta: any; createdAt: number }

export async function ticketActivityTimeline(projectId: string, feedbackId: string): Promise<TicketTimelineItem[]> {
  const [comments, activity, exports] = await Promise.all([
    listTicketComments(feedbackId),
    db!.execute({
      sql: "SELECT * FROM activity_events WHERE project_id=? AND feedback_id=? ORDER BY created_at ASC, id ASC",
      args: [projectId, feedbackId],
    }),
    db!.execute({
      sql: "SELECT * FROM ticket_exports WHERE feedback_id=? ORDER BY created_at ASC, id ASC",
      args: [feedbackId],
    }),
  ])
  const items: TicketTimelineItem[] = [
    ...comments.map((c): TicketTimelineItem => ({
      id: c.id, kind: "comment", type: "comment", author: c.author, body: c.body, createdAt: c.createdAt, editedAt: c.editedAt, attachments: c.attachments,
    })),
    ...activity.rows.map((r: any): TicketTimelineItem => ({
      id: String(r.id),
      kind: "activity",
      type: String(r.type),
      actorEmail: r.actor_email != null ? String(r.actor_email) : null,
      meta: r.meta_json ? safeJsonParse(r.meta_json) : null,
      createdAt: Number(r.created_at),
    })),
    ...exports.rows.map((r: any): TicketTimelineItem => ({
      id: String(r.id),
      kind: "ticket_export",
      type: "connector_export",
      actorEmail: r.created_by != null ? String(r.created_by) : null,
      meta: {
        connectorId: String(r.connector_id),
        connectorType: String(r.type),
        externalKey: r.external_key != null ? String(r.external_key) : null,
        externalUrl: r.external_url != null ? String(r.external_url) : null,
        status: String(r.status),
        error: r.error != null ? String(r.error) : null,
      },
      createdAt: Number(r.created_at),
    })),
  ]
  return items.sort((a, b) => (a.createdAt - b.createdAt) || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id))
}

export type FeedbackRow = {
  id: string; projectId: string; simId: string | null; actorEmail: string | null
  // QPQ-31: the address the reporter typed into the composer's Email field (feedback.contact_email,
  // written by setFeedbackContactEmail). actorEmail is the signed-in filer; an anonymous widget report
  // has none, so the dashboard's Reporter falls back to this.
  contactEmail: string | null
  urlHost: string | null; urlPath: string | null; sourceReferrer: string | null; observation: string | null
  title: string | null
  sentiment: string | null; priority: string | null; screenshotId: string | null
  suggestedBug: any | null; sourceQuote: string | null; citedTraitIds: any | null; sourceDate: number | null
  planeIssueKey: string | null; planeIssueUrl: string | null; annotations: any | null
  reportIp: string | null; reportUrl: string | null; reportGeo: any | null
  reportEnv: string | null; reportOrg: string | null; reportServer: string | null
  seqNum: number | null; simSeqNum: number | null; createdAt: number
  // KLA-780: set to the surviving ticket id when this row was folded into another by a merge; null otherwise.
  mergedInto: string | null
}
function safeJsonParse(s: any): any { try { return s ? JSON.parse(String(s)) : null } catch { return null } }
function rowToFeedback(x: any): FeedbackRow {
  return {
    id: String(x.id), projectId: String(x.project_id),
    simId: x.sim_id != null ? String(x.sim_id) : null,
    actorEmail: x.actor_email != null ? String(x.actor_email) : null,
    contactEmail: x.contact_email != null ? String(x.contact_email) : null,
    urlHost: x.url_host != null ? String(x.url_host) : null,
    urlPath: x.url_path != null ? String(x.url_path) : null,
    sourceReferrer: x.source_referrer != null ? String(x.source_referrer) : null,
    observation: x.observation != null ? String(x.observation) : null,
    // PX4 #411: explicit composer Title (null on older/manual rows / when no Title was typed). Read
    // paths prefer it over the observation-derived auto-title so the reporter's Title is visible.
    title: x.title != null ? String(x.title) : null,
    sentiment: x.sentiment != null ? String(x.sentiment) : null,
    priority: (x.priority ?? x.severity) != null ? String(x.priority ?? x.severity) : null,
    screenshotId: x.screenshot_id != null ? String(x.screenshot_id) : null,
    suggestedBug: safeJsonParse(x.suggested_bug_json),
    sourceQuote: x.source_quote != null ? String(x.source_quote) : null,
    citedTraitIds: safeJsonParse(x.cited_trait_ids_json),
    sourceDate: x.source_date != null ? Number(x.source_date) : null,
    planeIssueKey: x.plane_issue_key != null ? String(x.plane_issue_key) : null,
    planeIssueUrl: x.plane_issue_url != null ? String(x.plane_issue_url) : null,
    annotations: safeJsonParse(x.annotations_json),
    // KLAVITYKLA-440: server-captured ingest provenance.
    reportIp: x.report_ip != null ? String(x.report_ip) : null,
    reportUrl: x.report_url != null ? String(x.report_url) : null,
    reportGeo: safeJsonParse(x.report_geo_json),
    // KLAVITYKLA-441: resolved auto-labels (null on older rows / unmatched reports).
    reportEnv: x.report_env != null ? String(x.report_env) : null,
    reportOrg: x.report_org != null ? String(x.report_org) : null,
    reportServer: x.report_server != null ? String(x.report_server) : null,
    // #745: per-project human sequence (KLA-200). Powers the pretty <KEY>-<n> permalink on the board.
    seqNum: x.seq_num != null ? Number(x.seq_num) : null,
    simSeqNum: x.sim_seq_num != null ? Number(x.sim_seq_num) : null, // KD-1074: Sim Report number (<KEY>-SIM-<n>)
    createdAt: Number(x.created_at),
    // KLA-780: null on normal rows; a survivor id when this ticket was merged away.
    mergedInto: x.merged_into != null ? String(x.merged_into) : null,
  }
}
// Recent feedback for a project, newest-first (uses fb_proj_idx). withTicketOnly → only rows that
// reached the tracker (plane_issue_key set) — i.e. filed tickets. simOnly → only Sim-generated rows.
export async function listFeedback(projectId: string, opts: { withTicketOnly?: boolean; limit?: number; simOnly?: boolean } = {}): Promise<FeedbackRow[]> {
  const limit = opts.limit ?? 20
  let sql: string
  // KLA-780: `merged_into IS NULL` hides tickets that were folded into a survivor by a merge — their
  // content lives on the survivor, so listing them again would show a phantom duplicate on the board.
  if (opts.withTicketOnly) {
    sql = "SELECT * FROM feedback WHERE project_id=? AND plane_issue_key IS NOT NULL AND merged_into IS NULL ORDER BY created_at DESC LIMIT ?"
  } else if (opts.simOnly) {
    sql = "SELECT * FROM feedback WHERE project_id=? AND sim_id IS NOT NULL AND merged_into IS NULL ORDER BY created_at DESC LIMIT ?"
  } else {
    sql = "SELECT * FROM feedback WHERE project_id=? AND merged_into IS NULL ORDER BY created_at DESC LIMIT ?"
  }
  const r = await db!.execute({ sql, args: [projectId, limit] })
  return r.rows.map(rowToFeedback)
}

// Mutable-state + recurrence-memory columns of a feedback row that rowToFeedback() drops. Used by
// /api/dashboard so it need not re-SELECT the same rows by id.
export type FeedbackMeta = {
  status: string; assignee: string | null; notes: string | null; recurrence: number
  recurrenceDatesJson: string | null; lastSeenAt: number | null; resolvedAt: number | null; createdAt: number
}
// Opt-in variant of listFeedback (identical SQL/rows/order): additionally returns, per row id, the meta
// columns already present on the SELECT * result. FeedbackRow itself is deliberately unchanged.
// `boardOnly` drops Sim reports still awaiting triage (status 'new', sim_id set) — the same rule as listTicketsPaginated. Those live in
// Sim Reports only and reach the Tickets board after a person accepts them; without it they leaked onto the board via /api/dashboard's
// `tickets` (the kanban's cold-cache fallback and the overview "Recent tickets").
// KD-2875: the Sims page shows each Sim's latest observation + a count. Those used to be derived from the project's newest 36
// Sim observations in total, so a Sim whose reports were older than that (or crowded out by one busy Sim) read "No feedback yet".
// This returns, PER SIM, its newest `perSim` observations plus its true total — same filters as listFeedback({simOnly}) (not merged,
// non-empty) — in one query, so the payload stays small (≤ perSim rows per Sim) while no Sim is starved.
export type SimObservationRow = { id: string; simId: string; observation: string; sentiment: string | null; urlPath: string | null; createdAt: number }
export async function listSimObservationsPerSim(projectId: string, perSim = 3): Promise<{ rows: SimObservationRow[]; counts: Record<string, number> }> {
  const r = await db!.execute({
    sql: `SELECT id, sim_id, observation, sentiment, url_path, created_at, total FROM (
            SELECT id, sim_id, observation, sentiment, url_path, created_at,
                   ROW_NUMBER() OVER (PARTITION BY sim_id ORDER BY created_at DESC) AS rn,
                   COUNT(*) OVER (PARTITION BY sim_id) AS total
            FROM feedback
            WHERE project_id=? AND sim_id IS NOT NULL AND merged_into IS NULL AND observation IS NOT NULL AND observation <> ''
          ) WHERE rn <= ? ORDER BY created_at DESC`,
    args: [projectId, Math.max(1, Math.floor(perSim))],
  })
  const rows: SimObservationRow[] = []
  const counts: Record<string, number> = {}
  for (const x of r.rows as any[]) {
    const simId = String(x.sim_id)
    counts[simId] = Number(x.total) || 0
    rows.push({ id: String(x.id), simId, observation: String(x.observation), sentiment: x.sentiment != null ? String(x.sentiment) : null, urlPath: x.url_path != null ? String(x.url_path) : null, createdAt: Number(x.created_at) })
  }
  return { rows, counts }
}

export async function listFeedbackWithMeta(projectId: string, opts: { limit?: number; simOnly?: boolean; boardOnly?: boolean } = {}): Promise<{ rows: FeedbackRow[]; meta: Record<string, FeedbackMeta> }> {
  const limit = opts.limit ?? 20
  const boardFilter = opts.boardOnly ? " AND NOT (status = 'new' AND sim_id IS NOT NULL)" : ""
  const sql = opts.simOnly
    ? "SELECT * FROM feedback WHERE project_id=? AND sim_id IS NOT NULL AND merged_into IS NULL" + boardFilter + " ORDER BY created_at DESC LIMIT ?"
    : "SELECT * FROM feedback WHERE project_id=? AND merged_into IS NULL" + boardFilter + " ORDER BY created_at DESC LIMIT ?"
  const r = await db!.execute({ sql, args: [projectId, limit] })
  const meta: Record<string, FeedbackMeta> = {}
  for (const x of r.rows as any[]) {
    meta[String(x.id)] = {
      status: x.status ? String(x.status) : "open",
      assignee: x.assignee != null ? String(x.assignee) : null,
      notes: x.notes != null ? String(x.notes) : null,
      recurrence: Number(x.recurrence_count ?? 1),
      recurrenceDatesJson: x.recurrence_dates_json != null ? String(x.recurrence_dates_json) : null,
      lastSeenAt: x.last_seen_at != null ? Number(x.last_seen_at) : null,
      resolvedAt: x.resolved_at != null ? Number(x.resolved_at) : null,
      createdAt: Number(x.created_at),
    }
  }
  return { rows: r.rows.map(rowToFeedback), meta }
}

// ── Sim Profile: a Sim's own feedback, annotated with its TRIAGE OUTCOME ──
// Maps the feedback lifecycle status onto a coarse triage verdict the profile page shows so the
// user can watch a Sim "get better": confirmed (a human accepted it as a real bug — a "yes"),
// dismissed (triaged as not-a-bug — a "no"), or pending (still in the triage queue).
export type SimTriageOutcome = "confirmed" | "dismissed" | "pending"
export function triageOutcome(status: string | null | undefined): SimTriageOutcome {
  const s = String(status || "new")
  if (s === "dismissed") return "dismissed"
  if (s === "new") return "pending"
  return "confirmed" // open | in_progress | done — accepted into the bug pipeline
}

export type SimFeedbackRow = {
  id: string; title: string; observation: string | null; sentiment: string | null
  priority: string | null; urlPath: string | null; sourceQuote: string | null
  status: string; outcome: SimTriageOutcome; createdAt: number
}
// All feedback a given Sim has filed, newest-first (uses fb_sim_idx), each tagged with its triage outcome.
export async function listFeedbackForSim(projectId: string, simId: string): Promise<SimFeedbackRow[]> {
  const r = await db!.execute({
    sql: `SELECT id, observation, sentiment, COALESCE(priority, severity) AS priority, url_path, suggested_bug_json, source_quote, status, created_at
          FROM feedback WHERE project_id=? AND sim_id=? AND merged_into IS NULL ORDER BY created_at DESC LIMIT 200`, // KLA-780: exclude folded-away merged rows
    args: [projectId, simId],
  })
  return r.rows.map((x: any) => {
    let title = ""
    try { title = String(JSON.parse(x.suggested_bug_json || "{}")?.title || "") } catch { title = "" }
    if (!title) title = x.observation != null ? String(x.observation).slice(0, 80) : "Observation"
    return {
      id: String(x.id), title,
      observation: x.observation != null ? String(x.observation) : null,
      sentiment: x.sentiment != null ? String(x.sentiment) : null,
      priority: x.priority != null ? String(x.priority) : null,
      urlPath: x.url_path != null ? String(x.url_path) : null,
      sourceQuote: x.source_quote != null ? String(x.source_quote) : null,
      status: String(x.status || "new"),
      outcome: triageOutcome(x.status),
      createdAt: Number(x.created_at),
    }
  })
}

// ── JTBD 3.13 (KLAVITYKLA-265): per-Sim precision from stored triage outcomes ──
// accept rate = accepted / (accepted + dismissed) of a Sim's findings. Pending (untriaged) rows are
// EXCLUDED from the denominator so an unreviewed backlog doesn't drag the score. accepted/dismissed
// mirror the triageOutcome() verdicts. Returns rate=null when there is nothing decided yet (0/0), so
// the UI can show "not enough signal yet" instead of a misleading 0%.
export type SimAcceptRate = { accepted: number; dismissed: number; pending: number; decided: number; rate: number | null }
export function simAcceptRate(rows: Pick<SimFeedbackRow, "outcome">[]): SimAcceptRate {
  let accepted = 0, dismissed = 0, pending = 0
  for (const r of rows) {
    if (r.outcome === "confirmed") accepted++
    else if (r.outcome === "dismissed") dismissed++
    else pending++
  }
  const decided = accepted + dismissed
  return { accepted, dismissed, pending, decided, rate: decided > 0 ? accepted / decided : null }
}

// ── JTBD 3.13: dismiss-with-reason teaches the Sim ──
// When a human dismisses a Sim-generated finding with a reason, append that reason as an append-only
// trait event on each trait the finding cited (op:"edit", reason:"dismiss: …"). This surfaces in the
// Sim's evolution history so repeated dismissals visibly accumulate — the signal that shapes future
// reviews. It does NOT mutate the trait text/state (no updateTrait): the trait stands, but its
// dismissal record grows. Only cited, in-Sim traits get an event; findings citing no trait are a
// graceful no-op (the accept-rate stat already reflects the dismissal). Returns the events written.
export async function recordSimDismissEvents(args: {
  simId: string; projectId: string; feedbackId: string; reason: string; citedTraitIds: string[]; actor: string; now: number
}): Promise<number> {
  const { simId, projectId, feedbackId, reason, citedTraitIds, actor, now } = args
  const cleanReason = String(reason || "").trim().slice(0, 500)
  if (!cleanReason || !citedTraitIds.length) return 0
  // Only write events for traits that actually belong to this Sim (guards a stale/foreign citedTraitId).
  const owned = new Set((await listTraits(simId)).map((t) => t.id))
  let written = 0
  for (const traitId of citedTraitIds) {
    if (!owned.has(traitId)) continue
    await insertTraitEvent({
      traitId, simId, transcriptId: "triage:" + feedbackId,
      op: "edit", beforeText: null, afterText: null,
      quote: cleanReason, quoteOffset: null, speaker: null,
      sourceDate: now, reason: "dismiss: " + cleanReason, actor, createdAt: now,
    })
    written++
  }
  return written
}

export async function findFeedbackByIssueKey(projectId: string, issueKey: string): Promise<{ id: string; title: string | null; observation: string | null } | null> {
  if (!issueKey) return null
  const r = await db!.execute({
    // title + observation come back so the caller can apply a similarity floor on a broad page-key match
    // (KLA dedup-smart) instead of merging unconditionally.
    // KLA-780: never resolve a dedup exact-key hit to a merged-away row — a repeat report must land on
    // the surviving cluster, not on a ticket that was folded into another.
    sql: "SELECT id, title, observation FROM feedback WHERE project_id=? AND issue_key=? AND merged_into IS NULL ORDER BY created_at DESC LIMIT 1",
    args: [projectId, issueKey],
  })
  if (!r.rows.length) return null
  const x = r.rows[0] as any
  return { id: String(x.id), title: x.title != null ? String(x.title) : null, observation: x.observation != null ? String(x.observation) : null }
}

// #543 completeness (Codex review): ONE shared resolver for a report's effective display/notification
// title. Consumers historically derived the title from `observation`, which is wrong for MANUAL tickets
// (title lives in its own `title` column, body in `observation`) — so they showed the body as the title
// and missed the real title in dedup/known-issue matching. Resolution order:
//   explicit `title` column → suggested-bug title → first line of `observation` → "Untitled report".
// Accepts either camelCase (mapped rows: fb.title / fb.suggestedBug / fb.observation) or snake_case /
// raw-row shapes (title / suggested_bug_json / observation). Pure + DB-free.
export function effectiveTicketTitle(fb: any): string {
  if (!fb) return "Untitled report"
  const explicit = typeof fb.title === "string" ? fb.title.trim() : ""
  if (explicit) return explicit
  let sb: any = fb.suggestedBug ?? fb.suggested_bug ?? null
  if (sb == null) {
    const raw = fb.suggestedBugJson ?? fb.suggested_bug_json
    if (typeof raw === "string" && raw) { try { sb = JSON.parse(raw) } catch { sb = null } }
  }
  const sbTitle = sb && typeof sb.title === "string" ? sb.title.trim() : ""
  if (sbTitle) return sbTitle
  const obs = fb.observation != null ? String(fb.observation) : ""
  const firstLine = (obs.split("\n")[0] || "").trim()
  if (firstLine) return firstLine
  return "Untitled report"
}

export async function listRecentFeedbackForDedup(projectId: string, limit = 50): Promise<Array<{ id: string; title: string; observation: string }>> {
  const r = await db!.execute({
    // #543 completeness: SELECT the `title` column so a MANUAL ticket (distinct title, unrelated body)
    // is matched on its real title, not the body — effectiveTicketTitle prefers the title column.
    sql: `SELECT id, title, observation, suggested_bug_json FROM feedback
          WHERE project_id=? AND merged_into IS NULL
          ORDER BY created_at DESC LIMIT ?`,
    args: [projectId, limit],
  })
  return r.rows.map((x: any) => {
    const observation = x.observation != null ? String(x.observation) : ""
    const title = effectiveTicketTitle({ title: x.title, suggested_bug_json: x.suggested_bug_json, observation })
    return { id: String(x.id), title, observation }
  })
}

/**
 * Phase-1 QA dedup: the live Sim findings already filed against one page, with the UI component each one was about (read from the
 * `simReview` block stored in client_context_json). Lets the Sim pipeline recognise "same defect on the same component, worded
 * differently" which a whole-text similarity alone can miss. Empty on error.
 */
export async function listSimFindingsOnPage(projectId: string, urlPath: string | null, limit = 60): Promise<Array<{ id: string; title: string; observation: string; clientContext: any | null }>> {
  try {
    const r = await db!.execute({
      sql: `SELECT id, title, observation, suggested_bug_json, client_context_json FROM feedback
            WHERE project_id=? AND merged_into IS NULL AND sim_id IS NOT NULL AND COALESCE(url_path,'/')=?
            ORDER BY created_at DESC LIMIT ?`,
      args: [projectId, urlPath ?? "/", limit],
    })
    return r.rows.map((x: any) => {
      const observation = x.observation != null ? String(x.observation) : ""
      return {
        id: String(x.id), observation,
        title: effectiveTicketTitle({ title: x.title, suggested_bug_json: x.suggested_bug_json, observation }),
        clientContext: x.client_context_json != null ? safeJsonParse(x.client_context_json) : null,
      }
    })
  } catch { return [] }
}

// BugHerd sub-project A: look up an existing feedback row by its client-error signature, scoped
// to the project, so the (later) error-ingest endpoint can dedupe a repeat client error into the
// same ticket (via bumpFeedbackRecurrence) instead of filing a new one each time it fires.
export async function findFeedbackBySignature(projectId: string, signature: string): Promise<{ id: string; status: string; recurrenceCount: number } | null> {
  if (!signature) return null
  const r = await db!.execute({ sql: "SELECT id, status, recurrence_count FROM feedback WHERE project_id=? AND signature=? AND merged_into IS NULL ORDER BY created_at ASC LIMIT 1", args: [projectId, signature] })
  if (!r.rows.length) return null
  const x = r.rows[0] as any
  return { id: String(x.id), status: String(x.status), recurrenceCount: Number(x.recurrence_count) || 1 }
}

// #534 recurrence hardening (Codex re-review): sources that are quarantined / non-human and therefore
// NEVER eligible for the recurrence new→open auto-promotion onto the Tickets board (studio-demo is
// quarantined here too). #544 round-5 (Codex re-review): this is now the SINGLE source of truth for the
// quarantine vocabulary — server.ts imports it for the /api/feedback autofile intake gate rather than
// redefining a parallel NON_HUMAN_SOURCES set, so the request-time gate and this DB-layer recurrence
// guard can never drift apart.
export const NON_HUMAN_FEEDBACK_SOURCES = new Set(["sim", "autosim", "adhoc", "ad-hoc", "trail", "trails", "walk", "studio-demo"])

// KLA-730 PATH B (dedup race): returns TRUE only when the recurrence bump actually landed on a row.
// findDuplicateFeedback can hand back a head that a concurrent delete removes before we UPDATE it (a
// TOCTOU race); the SELECT then finds nothing, or the UPDATE matches ZERO rows. Previously this returned
// void, so the caller assigned feedbackId to the vanished id and reported saved:true though NOTHING was
// persisted. The boolean lets the /api/feedback handler only claim success when a row was truly touched.
export async function bumpFeedbackRecurrence(id: string, atMs: number, opts?: { allowPromote?: boolean }): Promise<boolean> {
  let r = await db!.execute({ sql: "SELECT recurrence_count, recurrence_dates_json, status, source, sim_id, project_id, merged_into FROM feedback WHERE id=?", args: [id] })
  if (!r.rows.length) return false
  // KLA-780 round-3 (Muse C3-6, checklist L): a recurrence bump on a MERGED (hidden) row would strand the
  // increment on a row no board shows. Redirect the bump to the live survivor so the recurrence lands
  // where the ticket actually lives.
  {
    const mi = (r.rows[0] as any).merged_into
    if (mi != null && String(mi).trim() !== "") {
      const live = await resolveLiveRoot(String((r.rows[0] as any).project_id), id)
      if (live !== id) {
        id = live
        r = await db!.execute({ sql: "SELECT recurrence_count, recurrence_dates_json, status, source, sim_id, project_id, merged_into FROM feedback WHERE id=?", args: [id] })
        if (!r.rows.length) return false
      }
    }
  }
  const row = r.rows[0] as any
  const count = Number(row.recurrence_count ?? 1) + 1
  let dates: number[] = []
  try { dates = JSON.parse(row.recurrence_dates_json || "[]") } catch { dates = [] }
  dates.push(atMs)
  // #534 recurrence hardening (Codex re-review): a still-untriaged ('new') row that recurs ≥3 times is a
  // strong signal — but auto-accepting it onto the board USED to be unconditional, which let an anonymous
  // (or studio-demo) report ride 3 dedup hits onto the Tickets board with NO human triage and without
  // consuming the autocopy rate cap. Promotion now requires the caller to vouch for TRUSTED, non-quarantined
  // provenance (opts.allowPromote — an authenticated workspace member's genuinely-recurring report, already
  // rate-bounded at the /api/feedback call site). Belt-and-suspenders: the HEAD row's own source is also
  // checked here, so a quarantined cluster head can never be promoted even if a caller mis-vouches.
  // #544 follow-up (Codex re-review): the head-source guard is only as good as what /api/feedback
  // persisted. Previously ONLY studio-demo was written to `source`, so a head created with a non-studio
  // quarantine marker (sim/autosim/adhoc/trail/walk) stored source=NULL and could be laundered onto the
  // board by 3 marker-less authenticated recurrences. The ingest now persists EVERY recognized quarantine
  // marker (NON_HUMAN_FEEDBACK_SOURCES) to `source`, so headQuarantined below catches all of them.
  // #544 round-5 (Codex re-review): the `source` column is only populated for rows created AFTER the
  // durable-marker fix. A LEGACY head (sim_id != NULL, source = NULL) written before that fix would read
  // as non-quarantined and could STILL be laundered onto the board by 3 marker-less authenticated
  // recurrences. Treat a head carrying a sim_id as quarantined too, so BOTH legacy and future Sim/bot
  // heads are covered at the DB layer with no migration: a sim_id-tagged head is machine/bot intake and
  // must NEVER be auto-promoted by recurrence, regardless of whether `source` was backfilled.
  const headSource = row.source != null ? String(row.source).trim().toLowerCase() : ""
  const headHasSimId = row.sim_id != null && String(row.sim_id).trim() !== ""
  const headQuarantined = headHasSimId || NON_HUMAN_FEEDBACK_SOURCES.has(headSource)
  const promote = opts?.allowPromote === true && count >= 3 && String(row.status) === "new" && !headQuarantined
  const upd = await db!.execute({
    sql: promote
      ? "UPDATE feedback SET recurrence_count=?, recurrence_dates_json=?, last_seen_at=?, status='open' WHERE id=?"
      : "UPDATE feedback SET recurrence_count=?, recurrence_dates_json=?, last_seen_at=? WHERE id=?",
    args: [count, JSON.stringify(dates), atMs, id],
  })
  // Row could have been deleted between the SELECT above and this UPDATE — rowsAffected===0 means the
  // bump persisted nothing, so the caller must NOT treat this as a saved report.
  if (Number(upd.rowsAffected ?? 0) < 1) return false
  if (row.project_id) invalidateDashboardCache(String(row.project_id)) // #722 (P2.2): recurrence/promotion changes recurring + counts
  return true
}

/**
 * The ticket a repeat report should land on: the matched head, or — when that head was itself merged away — its live root (the same
 * redirect bumpFeedbackRecurrence always applied). null when the head no longer exists.
 */
export async function resolveMergeTarget(projectId: string, id: string): Promise<string | null> {
  const r = await db!.execute({ sql: "SELECT merged_into FROM feedback WHERE project_id=? AND id=? LIMIT 1", args: [projectId, id] })
  if (!r.rows.length) return null
  const mi = (r.rows[0] as any).merged_into
  if (mi == null || String(mi).trim() === "") return id
  const live = await resolveLiveRoot(projectId, id)
  if (live === id) return id
  const ex = await db!.execute({ sql: "SELECT 1 AS x FROM feedback WHERE project_id=? AND id=? LIMIT 1", args: [projectId, live] })
  return ex.rows.length ? live : null
}

/**
 * Merge a repeat report into an existing ticket for an idempotent submission, ATOMICALLY: the submission key is marked done, the
 * recurrence counter is bumped and the occurrence receipt is written in ONE transaction (one round trip). Each follow-up statement is
 * guarded by "the key now points at this ticket", so they land only when this attempt still owns the claim AND the head still exists —
 * a crash can no longer leave a counted recurrence whose key was never recorded (which a retry would then count a second time).
 * The bump is RELATIVE (recurrence_count + 1, a JSON append) instead of read-modify-write, and applies the same new→open promotion
 * rule as bumpFeedbackRecurrence (allowPromote, count ≥ 3, status 'new', head not Sim/bot/demo intake). A failing occurrence insert
 * (best-effort in the old code) must not fail the merge: the batch is retried without it.
 */
export async function mergeReportIntoTicketForSubmission(a: {
  targetId: string; projectId: string; atMs: number; allowPromote: boolean
  occurrence: { observation: string | null; screenshotId: string | null; sourceQuote: string | null; reporterEmail: string | null } | null
  sub: { projectId: string; key: string; owner: string; evidenceJson: string | null }
}): Promise<{ status: "merged"; id: string } | { status: "lost" } | { status: "head_gone" }> {
  const target = await resolveMergeTarget(a.projectId, a.targetId)
  if (!target) return { status: "head_gone" }
  // The guard ties every follow-up statement to THIS call's own completion of the key (a fresh attempt_token written by the first
  // statement). "The key points at this ticket" alone would stay true after the first merge, so a re-run for the same key would count again.
  const token = crypto.randomUUID()
  const guard = "EXISTS (SELECT 1 FROM submission_keys WHERE project_id=? AND submission_key=? AND feedback_id=? AND state='done' AND attempt_token=?)"
  const guardArgs = [a.sub.projectId, a.sub.key, target, token]
  const nonHuman = Array.from(NON_HUMAN_FEEDBACK_SOURCES)
  const key = {
    sql: "UPDATE submission_keys SET state='done', feedback_id=?, deduped=1, evidence_json=?, attempt_token=?, updated_at=? WHERE project_id=? AND submission_key=? AND owner=? AND state='pending' AND EXISTS (SELECT 1 FROM feedback WHERE id=? AND project_id=?)",
    args: [target, a.sub.evidenceJson, token, a.atMs, a.sub.projectId, a.sub.key, a.sub.owner, target, a.projectId],
  }
  const bump = {
    sql: `UPDATE feedback SET
            recurrence_count = COALESCE(recurrence_count, 1) + 1,
            recurrence_dates_json = json_insert(CASE WHEN json_valid(recurrence_dates_json) AND json_type(recurrence_dates_json) = 'array' THEN recurrence_dates_json ELSE '[]' END, '$[#]', ?),
            last_seen_at = ?,
            status = CASE WHEN ? = 1 AND COALESCE(recurrence_count, 1) + 1 >= 3 AND status = 'new'
                           AND COALESCE(TRIM(sim_id), '') = '' AND LOWER(TRIM(COALESCE(source, ''))) NOT IN (${nonHuman.map(() => "?").join(",")})
                      THEN 'open' ELSE status END
          WHERE id = ? AND project_id = ? AND ${guard}`,
    args: [a.atMs, a.atMs, a.allowPromote ? 1 : 0, ...nonHuman, target, a.projectId, ...guardArgs],
  }
  const occ = a.occurrence ? {
    sql: `INSERT INTO feedback_occurrences (id, feedback_id, project_id, seen_at, observation, screenshot_id, source_quote, reporter_email, created_at)
          SELECT ?,?,?,?,?,?,?,?,? WHERE ${guard}`,
    args: ["occ_" + crypto.randomUUID(), target, a.projectId, a.atMs, a.occurrence.observation, a.occurrence.screenshotId, a.occurrence.sourceQuote, a.occurrence.reporterEmail, Date.now(), ...guardArgs],
  } : null
  let rs
  try { rs = await db!.batch(occ ? [key, bump, occ] : [key, bump], "write") }
  catch (e: any) {
    if (!occ) throw e
    console.warn("[occurrence] persist skipped:", e?.message || e)
    rs = await db!.batch([key, bump], "write")      // the receipt is best-effort; the merge itself is not
  }
  if (Number(rs[0]?.rowsAffected || 0) === 1 && Number(rs[1]?.rowsAffected || 0) === 1) { invalidateDashboardCache(a.projectId); return { status: "merged", id: target } }
  // Nothing was written (the transaction guards made every statement a no-op). Why? Still our pending claim → the head vanished
  // (dedup race, handled by the caller exactly like before); otherwise the claim is no longer ours.
  const k = await db!.execute({ sql: "SELECT state, owner FROM submission_keys WHERE project_id=? AND submission_key=?", args: [a.sub.projectId, a.sub.key] })
  const row = k.rows[0] as any
  return row && String(row.state) === "pending" && String(row.owner) === a.sub.owner ? { status: "head_gone" } : { status: "lost" }
}

// ── A.8 occurrence receipts ──
// Persist one repeat-report's OWN verbatim evidence (description, screenshot, quote, date) against
// the cluster-head feedback row. Called on the deduped intake branch so occurrences 2..N are not
// discarded when the recurrence counter is bumped. Best-effort — never throws into the submit path.
export type FeedbackOccurrenceInsert = {
  feedbackId: string; projectId: string; seenAt: number
  observation?: string | null; screenshotId?: string | null
  sourceQuote?: string | null; reporterEmail?: string | null
  /** Phase-1 QA evidence integrity: JSON describing how this sighting's evidence was collected (captured / failed + reason). */
  evidence?: any
}
export async function insertFeedbackOccurrence(o: FeedbackOccurrenceInsert): Promise<string> {
  const id = "occ_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO feedback_occurrences (id, feedback_id, project_id, seen_at, observation, screenshot_id, source_quote, reporter_email, created_at, evidence_json)
          VALUES (?,?,?,?,?,?,?,?,?,?)`,
    args: [
      id, o.feedbackId, o.projectId, o.seenAt,
      o.observation ?? null, o.screenshotId ?? null, o.sourceQuote ?? null, o.reporterEmail ?? null,
      Date.now(), o.evidence != null ? JSON.stringify(o.evidence) : null,
    ],
  })
  return id
}

export type FeedbackOccurrenceRow = {
  id: string; feedbackId: string; projectId: string; seenAt: number
  observation: string | null; screenshotId: string | null
  sourceQuote: string | null; reporterEmail: string | null; createdAt: number
  evidence: any | null
}
// All stored occurrences for a cluster head, chronological. Empty array when none / on error.
export async function listFeedbackOccurrences(feedbackId: string): Promise<FeedbackOccurrenceRow[]> {
  try {
    const r = await db!.execute({
      sql: `SELECT * FROM feedback_occurrences WHERE feedback_id=? ORDER BY seen_at ASC, created_at ASC`,
      args: [feedbackId],
    })
    return r.rows.map((x: any): FeedbackOccurrenceRow => ({
      id: String(x.id), feedbackId: String(x.feedback_id), projectId: String(x.project_id),
      seenAt: Number(x.seen_at),
      observation: x.observation != null ? String(x.observation) : null,
      screenshotId: x.screenshot_id != null ? String(x.screenshot_id) : null,
      sourceQuote: x.source_quote != null ? String(x.source_quote) : null,
      reporterEmail: x.reporter_email != null ? String(x.reporter_email) : null,
      createdAt: Number(x.created_at),
      evidence: x.evidence_json != null ? safeJsonParse(x.evidence_json) : null,
    }))
  } catch { return [] }
}

// ── A.10 dedup override: merge / split controls ──────────────────────────────
// Human operators can correct the automatic matcher: MERGE two tickets it missed, or SPLIT an
// occurrence the matcher wrongly buried. Both preserve recurrence counts, dates, per-occurrence
// evidence and reporter emails so notify-on-fix (A.4) still reaches every reporter, and both keep
// the expectations-spine link consistent (linkage follows issue_key = expectations.dedup_key).

function parseDates(json: string | null | undefined): number[] {
  let d: number[] = []
  try { d = JSON.parse(json || "[]") } catch { d = [] }
  if (!Array.isArray(d)) d = []
  return d.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)
}

/** Record a manual "these two are DISTINCT issues" decision so intake dedup never re-merges them. */
export async function addDedupExclusion(
  projectId: string, feedbackA: string, feedbackB: string,
  opts: { reason?: string | null; createdBy?: string | null } = {},
): Promise<void> {
  // Store both orderings so a lookup keyed on either side hits (matcher order isn't guaranteed).
  const pairs: [string, string][] = [[feedbackA, feedbackB], [feedbackB, feedbackA]]
  for (const [a, b] of pairs) {
    await db!.execute({
      sql: `INSERT INTO dedup_exclusions (id, project_id, feedback_a, feedback_b, reason, created_by, created_at)
            VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(project_id, feedback_a, feedback_b) DO NOTHING`,
      args: ["dex_" + crypto.randomUUID(), projectId, a, b, opts.reason ?? null, opts.createdBy ?? null, Date.now()],
    }).catch((e: any) => console.warn("dedup exclusion skipped:", e?.message || e))
  }
}

/** The set of feedback ids that must NOT be collapsed into `feedbackId` (manual split decisions). */
export async function excludedDedupIds(projectId: string, feedbackId: string): Promise<Set<string>> {
  try {
    const r = await db!.execute({
      sql: `SELECT feedback_b FROM dedup_exclusions WHERE project_id=? AND feedback_a=?`,
      args: [projectId, feedbackId],
    })
    return new Set(r.rows.map((x: any) => String(x.feedback_b)))
  } catch { return new Set() }
}

// KLA-780 (round-2): follow the `merged_into` pointer chain to the terminal LIVE row (the row whose
// merged_into IS NULL). Used so a merge NEVER folds data into an already-hidden survivor and so old
// permalinks/refs to a folded row resolve to the canonical survivor. Cycle-guarded (a corrupt A→B→A
// loop stops at the last visited node instead of spinning) and depth-bounded (≤16 hops). Returns the
// input id unchanged when it is already live, missing, or the chain can't be followed.
// KLA-780 round-4 (codex C2 + Muse C4-4/C4-6): exported route-boundary resolver. HTTP handlers call this
// ONCE at the top of a feedback-mutation route to redirect a merged ticket id to its live survivor root,
// then use the returned id for EVERY downstream side-effect (tracker sync, activity/audit, notifications,
// response reload/labels) — not just the DB write (the mutators already redirect internally). Thin wrapper
// over the internal resolveLiveRoot so callers outside this module don't reach into private chain-follow.
export async function liveFeedbackId(projectId: string, id: string): Promise<string> {
  return resolveLiveRoot(projectId, id)
}

async function resolveLiveRoot(projectId: string, id: string): Promise<string> {
  let cur = String(id)
  const seen = new Set<string>([cur])
  for (let hops = 0; hops < 16; hops++) {
    const r = await db!.execute({
      sql: "SELECT merged_into FROM feedback WHERE project_id=? AND id=? LIMIT 1",
      args: [projectId, cur],
    }).catch(() => ({ rows: [] as any[] }))
    if (!r.rows.length) return cur
    const next = (r.rows[0] as any).merged_into
    if (next == null || String(next).trim() === "") return cur // reached the live root
    const nid = String(next)
    if (seen.has(nid)) return cur // cycle — stop at the last node we actually visited
    seen.add(nid)
    cur = nid
  }
  return cur // depth cap hit — return the deepest id reached (defensive; real chains are short)
}

// Same chain-follow as resolveLiveRoot but WITHOUT a project scope (merged_into always points inside
// the same project, so the global id is sufficient) and returning the public-safe status facts of the
// terminal live row. Used by the anonymous /r/:ref status page so an old fb_<B> link shows the
// SURVIVOR's status, not the hidden folded row's.
async function followMergedToLiveStatus(
  startId: string,
): Promise<{ status: string; createdAt: number; recurrenceCount: number } | null> {
  let cur = String(startId)
  const seen = new Set<string>([cur])
  for (let hops = 0; hops < 16; hops++) {
    const r = await db!.execute({
      sql: "SELECT status, created_at, recurrence_count, merged_into FROM feedback WHERE id=? LIMIT 1",
      args: [cur],
    }).catch(() => ({ rows: [] as any[] }))
    if (!r.rows.length) return null
    const x = r.rows[0] as any
    const facts = {
      status: x.status != null ? String(x.status) : "open",
      createdAt: Number(x.created_at),
      recurrenceCount: Math.max(1, Number(x.recurrence_count ?? 1)),
    }
    const mi = x.merged_into
    if (mi == null || String(mi).trim() === "") return facts // live root
    const nid = String(mi)
    if (seen.has(nid)) return facts // cycle — return the node we're on
    seen.add(nid)
    cur = nid
  }
  // depth cap — return whatever the deepest id resolves to
  const r = await db!.execute({
    sql: "SELECT status, created_at, recurrence_count FROM feedback WHERE id=? LIMIT 1",
    args: [cur],
  }).catch(() => ({ rows: [] as any[] }))
  if (!r.rows.length) return null
  const x = r.rows[0] as any
  return {
    status: x.status != null ? String(x.status) : "open",
    createdAt: Number(x.created_at),
    recurrenceCount: Math.max(1, Number(x.recurrence_count ?? 1)),
  }
}

export type MergeResult = { survivorId: string; recurrenceCount: number; contactEmails: string[] }

/**
 * Merge the `mergedId` cluster INTO the `survivorId` cluster. The survivor keeps its id + issue_key
 * (so future intake dedup lands on it AND the expectation link — dedup_key = survivor.issue_key —
 * survives). Sums recurrence_count, unions recurrence_dates_json, carries every stored contact/
 * reporter email across, re-homes both the merged head's own evidence AND its stored occurrences
 * AND its ticket comments onto the survivor.
 *
 * KLA-780 (was: "merging deletes the merged ticket as well"): the merge is now NON-DESTRUCTIVE. The
 * merged-away head row is NOT deleted — it is marked `status='merged'` with a `merged_into` pointer to
 * the survivor, so nothing is lost and the fold is reversible (a later split can restore content). All
 * board/dedup/count reads filter `merged_into IS NULL`, so the merged row never shows as a phantom
 * duplicate ticket even though the row persists. Idempotent: a re-run against an already-merged row is a
 * no-op (never double-absorbs recurrence/occurrences). Returns null when either row is missing or they
 * belong to different projects (defensive — the caller already scoped both to one project), or when
 * asked to merge a ticket into itself.
 */
export async function mergeFeedbackClusters(
  projectId: string, survivorId: string, mergedId: string, actor?: string | null,
): Promise<MergeResult | null> {
  // Coerce to strings before comparing — callers may pass mixed types (route strings vs raw ids). A
  // ticket can never be merged into itself.
  survivorId = String(survivorId)
  mergedId = String(mergedId)
  if (survivorId === mergedId) return null

  // KLA-780 round-3 (codex C2 "claim committed before batch"; Muse C3-1/C3-2/C3-3/C3-5).
  //
  // ATOMICITY MECHANISM — REPAIR-ON-RETRY over an atomic `db.batch`, NOT an interactive transaction.
  // We deliberately do NOT use `db.transaction("write")`: it is unusable against the local file:-backed
  // libSQL the tests (and local dev) run on — a "write" txn on the single-connection sqlite3 driver
  // throws SQLITE_BUSY under any concurrency and "cannot commit — SQL statements in progress" even
  // single-threaded. The absorb therefore stays in ONE atomic `db.batch(..., "write")` (BEGIN…COMMIT,
  // all-or-nothing), and the SEPARATE claim's crash window is closed by making the idempotent/lost-race
  // paths REPAIR instead of blindly succeeding:
  //   • The absorb batch's FIRST statement inserts a DETERMINISTIC head-occurrence receipt keyed
  //     `occ_merge_<mergedId>` (PRIMARY KEY on feedback_occurrences.id). Because the recurrence-sum
  //     UPDATE rides in the SAME atomic batch as that unique INSERT, the batch commits AT MOST ONCE per
  //     merged row: a second absorb (concurrent or repair) hits the PK conflict, the whole batch aborts,
  //     and NOTHING is double-counted. That receipt is also the COMPLETION MARKER: its presence ⇒ absorb
  //     finished; its absence on a row already marked `merged` ⇒ a crash-stranded claim to be REPAIRED.
  //   • CONCURRENCY: the guarded claim `UPDATE ... WHERE merged_into IS NULL` still elects one winner
  //     (rowsAffected===1). The loser (rowsAffected 0) — and any retry after a crash — no longer returns
  //     a bare idempotent success; it routes through absorbInto(), which detects the marker and either
  //     no-ops (already absorbed) or completes the stranded absorb.
  //   • SURVIVOR TOCTOU (Muse C3-1): resolveLiveRoot runs before the claim, so after winning the claim we
  //     RE-VERIFY the survivor is still live; if a concurrent fold hid it, we roll the claim back and
  //     re-resolve to the new live root (bounded retry). Residual sub-batch window is documented inline.
  const emailsFor = async (survivorRow: any): Promise<string[]> => {
    const e = new Set<string>()
    if (survivorRow?.contactEmail) e.add(survivorRow.contactEmail)
    for (const o of await listFeedbackOccurrences(String(survivorRow.id))) if (o.reporterEmail) e.add(o.reporterEmail)
    return [...e]
  }
  const isHeadOccConflict = (e: any): boolean => {
    const m = String(e?.message || e || "")
    const code = String(e?.code || e?.extendedCode || "")
    return /constraint/i.test(m) && /feedback_occurrences/i.test(m) || /CONSTRAINT_PRIMARYKEY/i.test(code)
  }

  // absorbInto: run (or repair, or no-op) the absorption of `mergedRow` into `survivorRow`. Idempotent —
  // safe to call again after a crash or a lost claim race. Returns the MergeResult, or null on a genuine
  // (non-idempotent) write failure so the caller can roll the claim back / surface a 500.
  const absorbInto = async (survivorRow: any, mergedRow: any): Promise<MergeResult | null> => {
    const sId = String(survivorRow.id)
    const mId = String(mergedRow.id)
    const headOccId = "occ_merge_" + mId // deterministic → completion marker + double-absorb guard
    // Fast path: marker already present ⇒ absorb already completed (idempotent no-op).
    const done = await db!.execute({ sql: "SELECT 1 FROM feedback_occurrences WHERE id=? LIMIT 1", args: [headOccId] })
      .catch(() => ({ rows: [] as any[] }))
    if (done.rows.length) {
      const s = await feedbackById(projectId, sId)
      return { survivorId: sId, recurrenceCount: Math.max(1, Number(s?.recurrenceCount ?? survivorRow.recurrenceCount ?? 1)), contactEmails: await emailsFor(s ?? survivorRow) }
    }

    // KLA-780 round-4 (Muse C4-2, checklist P): carry the merged row's ARTIFACT columns onto the survivor.
    // attachments_json/recordings_json/annotations_json live on the feedback row itself (not an FK table),
    // so re-homing the child tables above does NOT move them — the survivor's timeline would otherwise show
    // none of the folded ticket's attachments/recordings. Read both rows' raw JSON, then within the atomic
    // batch: UNION attachments (dedup by key||url) and recordings (dedup by id||key), and carry annotations
    // onto the survivor only when the survivor lacks its own (survivor's own markup layer wins if present).
    // KLA-780 round-4 (codex C2): a TRANSIENT artifact-read failure must NOT be swallowed — silently
    // proceeding would commit the merge (receipt written) with NO artifact carry, and a retry would see the
    // receipt and take the idempotent fast-path, stranding the artifacts forever. Throw so the merge aborts
    // (compensating rollback → clean re-claim on retry) rather than losing evidence.
    const artRows = await db!.execute({
      sql: "SELECT id, attachments_json, recordings_json, annotations_json FROM feedback WHERE project_id=? AND id IN (?,?)",
      args: [projectId, sId, mId],
    })
    const artOf = (rid: string) => (artRows.rows as any[]).find((r) => String(r.id) === rid) || {}
    const survArt = artOf(sId)
    const mergedArt = artOf(mId)
    const parseArr = (v: any): any[] => { const p = safeJsonParse(v == null ? null : String(v)); return Array.isArray(p) ? p : [] }
    const unionBy = (a: any[], b: any[], keyOf: (x: any) => string): any[] => {
      const out: any[] = []
      const seen = new Set<string>()
      for (const item of [...a, ...b]) {
        const k = keyOf(item)
        if (k && seen.has(k)) continue
        if (k) seen.add(k)
        out.push(item)
      }
      return out
    }
    const artStmts: Array<{ sql: string; args: any[] }> = []
    // attachments: union survivor + merged, dedup by key (fallback url), keep survivor's order first.
    {
      const merged = parseArr(mergedArt.attachments_json)
      if (merged.length) {
        const surv = parseArr(survArt.attachments_json)
        const u = unionBy(surv, merged, (x) => String(x?.key ?? x?.url ?? ""))
        artStmts.push({ sql: `UPDATE feedback SET attachments_json=? WHERE id=? AND project_id=?`, args: [JSON.stringify(u), sId, projectId] })
      }
    }
    // recordings: union survivor + merged, dedup by id (fallback key).
    {
      const merged = parseArr(mergedArt.recordings_json)
      if (merged.length) {
        const surv = parseArr(survArt.recordings_json)
        const u = unionBy(surv, merged, (x) => String(x?.id ?? x?.key ?? ""))
        artStmts.push({ sql: `UPDATE feedback SET recordings_json=? WHERE id=? AND project_id=?`, args: [JSON.stringify(u), sId, projectId] })
      }
    }
    // annotations (markup overlay, singular per ticket): carry merged's only when the survivor has none.
    {
      const survAnn = survArt.annotations_json == null ? "" : String(survArt.annotations_json).trim()
      const mergedAnn = mergedArt.annotations_json == null ? "" : String(mergedArt.annotations_json).trim()
      if (!survAnn && mergedAnn) {
        artStmts.push({ sql: `UPDATE feedback SET annotations_json=? WHERE id=? AND project_id=?`, args: [mergedAnn, sId, projectId] })
      }
    }

    // Compute the combined recurrence from the CURRENT (pristine, un-absorbed) survivor + merged rows.
    const survCount = Math.max(1, Number(survivorRow.recurrenceCount ?? 1))
    const mergedCount = Math.max(1, Number(mergedRow.recurrenceCount ?? 1))
    const combinedCount = survCount + mergedCount
    const survDates = new Set(parseDates(survivorRow.recurrenceDatesJson))
    survDates.add(Number(survivorRow.createdAt))
    for (const d of parseDates(mergedRow.recurrenceDatesJson)) survDates.add(d)
    survDates.add(Number(mergedRow.createdAt))
    const dates = [...survDates].filter((d) => Number.isFinite(d) && d > 0).sort((a, b) => a - b)
    const lastSeen = dates.length ? dates[dates.length - 1] : Number(survivorRow.createdAt)
    const now = Date.now()

    const stmts: Array<{ sql: string; args: any[] }> = [
      // (1) UNIQUE head-occ receipt FIRST — completion marker + guarantees the whole batch (incl. the
      //     recurrence sum below) commits at most once per merged row.
      {
        sql: `INSERT INTO feedback_occurrences (id, feedback_id, project_id, seen_at, observation, screenshot_id, source_quote, reporter_email, created_at)
              VALUES (?,?,?,?,?,?,?,?,?)`,
        args: [headOccId, sId, projectId, Number(mergedRow.createdAt), mergedRow.observation ?? null, mergedRow.screenshotId ?? null, null, mergedRow.contactEmail ?? null, now],
      },
      // Re-home the merged cluster's stored occurrence receipts + comments.
      { sql: `UPDATE feedback_occurrences SET feedback_id=? WHERE feedback_id=? AND project_id=?`, args: [sId, mId, projectId] },
      { sql: `UPDATE ticket_comments SET feedback_id=? WHERE feedback_id=?`, args: [sId, mId] },
      // KLA-780 round-3 (codex C2 + Muse C3-5, checklist P): re-home EVERY table that keys history/
      // artifacts by feedback_id, in the SAME atomic batch, so nothing vanishes from the survivor.
      { sql: `UPDATE ticket_exports SET feedback_id=? WHERE feedback_id=? AND project_id=?`, args: [sId, mId, projectId] },
      { sql: `UPDATE activity_events SET feedback_id=? WHERE feedback_id=? AND project_id=?`, args: [sId, mId, projectId] },
      { sql: `UPDATE feedback_replays SET feedback_id=? WHERE feedback_id=? AND project_id=?`, args: [sId, mId, projectId] },
      // labels — PK(label_id, feedback_id): OR IGNORE moves non-colliding rows, then drop leftover dupes.
      { sql: `UPDATE OR IGNORE ticket_labels SET feedback_id=? WHERE feedback_id=?`, args: [sId, mId] },
      { sql: `DELETE FROM ticket_labels WHERE feedback_id=?`, args: [mId] },
      // share-viewer grants — UNIQUE(feedback_id, email): OR IGNORE, then clean leftover dupes.
      { sql: `UPDATE OR IGNORE ticket_viewers SET feedback_id=? WHERE feedback_id=?`, args: [sId, mId] },
      { sql: `DELETE FROM ticket_viewers WHERE feedback_id=?`, args: [mId] },
      // pending assignment invites — UNIQUE(project_id, email): OR IGNORE onto the survivor, then DROP the
      // leftover colliding rows still on the hidden id (KLA-780 round-4, codex C2 + Muse C4-3). Without the
      // DELETE an invite for the same (project,email) that lost the OR IGNORE stays attached to the hidden
      // ticket → invite lookup could accept against a merged ticket.
      { sql: `UPDATE OR IGNORE ticket_assignment_invites SET feedback_id=? WHERE feedback_id=?`, args: [sId, mId] },
      { sql: `DELETE FROM ticket_assignment_invites WHERE feedback_id=?`, args: [mId] },
      // export request/outbox pipeline — outbox has partial UNIQUE(feedback_id,connector_id) WHERE pending.
      { sql: `UPDATE export_requests SET feedback_id=? WHERE feedback_id=?`, args: [sId, mId] },
      // outbox: reconcile across ALL states (KLA-784, codex). The partial UNIQUE only covers status='pending',
      // so the old OR-IGNORE-then-delete left a survivor IN_FLIGHT row coexisting with a merged PENDING row
      // for the same connector — the sweep would then double-file the same external issue. Instead: DROP the
      // merged rows for any connector the survivor ALREADY has an outbox row for (any state — the survivor's
      // row/export covers it), then MOVE the rest (connectors the survivor has none for — no collision).
      { sql: `DELETE FROM export_outbox WHERE feedback_id=? AND connector_id IN (SELECT connector_id FROM export_outbox WHERE feedback_id=?)`, args: [mId, sId] },
      { sql: `UPDATE export_outbox SET feedback_id=? WHERE feedback_id=?`, args: [sId, mId] },
      // Persist the summed count + unioned dates onto the survivor (commits with the unique receipt above).
      { sql: `UPDATE feedback SET recurrence_count=?, recurrence_dates_json=?, last_seen_at=? WHERE id=? AND project_id=?`, args: [combinedCount, JSON.stringify(dates), lastSeen, sId, projectId] },
    ]
    // Carry the contact email: keep the survivor's if present, else adopt the merged one.
    if (!survivorRow.contactEmail && mergedRow.contactEmail) {
      stmts.push({ sql: `UPDATE feedback SET contact_email=? WHERE id=? AND project_id=?`, args: [mergedRow.contactEmail, sId, projectId] })
    }
    // KLA-780 round-3 (codex C2 + Muse C3-4): repoint the expectation link INSIDE the atomic batch (was
    // best-effort outside — a failure there orphaned the spine on the hidden key). NOT EXISTS guard
    // avoids double-linking the survivor's own key.
    if (mergedRow.issueKey && survivorRow.issueKey && mergedRow.issueKey !== survivorRow.issueKey) {
      stmts.push({
        sql: `UPDATE expectations SET dedup_key=? WHERE project_id=? AND dedup_key=?
                AND NOT EXISTS (SELECT 1 FROM expectations e2 WHERE e2.project_id=? AND e2.dedup_key=?)`,
        args: [survivorRow.issueKey, projectId, mergedRow.issueKey, projectId, survivorRow.issueKey],
      })
    }
    // Fold in the artifact-carry UPDATEs (attachments/recordings/annotations) computed above — same batch.
    for (const s of artStmts) stmts.push(s)

    try {
      await db!.batch(stmts, "write")
    } catch (e: any) {
      if (isHeadOccConflict(e)) {
        // A concurrent absorb / repair beat us to the unique receipt — the merge is already done. The
        // batch aborted atomically (nothing double-applied). Report the survivor's current state.
        const s = await feedbackById(projectId, sId)
        return { survivorId: sId, recurrenceCount: Math.max(1, Number(s?.recurrenceCount ?? 1)), contactEmails: await emailsFor(s ?? survivorRow) }
      }
      console.warn("merge absorb batch failed:", e?.message || e)
      return null
    }
    invalidateDashboardCache(projectId)
    const s = await feedbackById(projectId, sId)
    const occs = await listFeedbackOccurrences(sId)
    const emails = new Set<string>()
    if (s?.contactEmail) emails.add(s.contactEmail)
    if (mergedRow.contactEmail) emails.add(mergedRow.contactEmail)
    for (const o of occs) if (o.reporterEmail) emails.add(o.reporterEmail)
    return { survivorId: sId, recurrenceCount: combinedCount, contactEmails: [...emails] }
  }

  // repairOrIdempotent: the merged row is ALREADY claimed (by us-in-a-prior-crash, or a concurrent
  // merge). Resolve the survivor it points at to its live root and run absorbInto — which no-ops if the
  // absorb already completed, or COMPLETES a crash-stranded claim. This is the fix for "retry returns
  // idempotent-success without repairing".
  const repairOrIdempotent = async (mergedRow: any): Promise<MergeResult | null> => {
    const target = String(mergedRow.mergedInto ?? "").trim() || survivorId
    const liveSurvivor = await resolveLiveRoot(projectId, target)
    const sRow = await feedbackById(projectId, liveSurvivor)
    if (!sRow) return null
    return absorbInto(sRow, mergedRow)
  }

  // Bounded retry: re-resolve the survivor to its live root each attempt; only a concurrent fold of the
  // survivor drives a re-loop. Common case runs exactly once.
  for (let attempt = 0; attempt < 4; attempt++) {
    // Resolve the survivor to its terminal LIVE root FIRST (a chain A→R must fold into R, never a hidden
    // node). Re-check self-merge (merging R into a descendant of R is a no-op).
    survivorId = await resolveLiveRoot(projectId, survivorId)
    if (survivorId === mergedId) return null

    const survivor = await feedbackById(projectId, survivorId)
    const merged = await feedbackById(projectId, mergedId)
    if (!survivor || !merged) return null
    // Defensive: after resolution the survivor SHOULD be live. If it somehow isn't, refuse.
    if (String(survivor.mergedInto ?? "").trim()) return null

    // Already claimed (double-submit / retry / concurrent winner already flipped it): REPAIR or no-op —
    // never a bare success that could leave a crash-stranded claim un-absorbed.
    if (String(merged.mergedInto ?? "").trim()) {
      return repairOrIdempotent(merged)
    }

    const mergedPrevStatus = merged.status ?? "open"

    // CLAIM the merged row (concurrency gate): NULL→survivor in one guarded UPDATE.
    const claim = await db!.execute({
      sql: `UPDATE feedback SET merged_into=?, status='merged', updated_at=? WHERE id=? AND project_id=? AND merged_into IS NULL`,
      args: [survivorId, Date.now(), mergedId, projectId],
    })
    if (Number(claim.rowsAffected ?? 0) !== 1) {
      // Lost the race — a concurrent merge claimed B. Re-read it and REPAIR/idempotent-complete rather
      // than returning a bare success (the concurrent winner may still be mid-absorb, or have crashed).
      const merged2 = await feedbackById(projectId, mergedId)
      if (!merged2) return null
      return repairOrIdempotent(merged2)
    }

    // Won the claim. SURVIVOR RE-VERIFY (Muse C3-1): resolveLiveRoot ran before the claim, so re-check
    // the survivor is STILL live. If a concurrent fold hid it, roll the claim back and re-resolve to the
    // new live root on the next attempt. (Residual window: a fold landing between this SELECT and the
    // absorb batch below is not lock-protected — the local file driver can't run an interactive write
    // txn — but is vanishingly narrow and self-heals via resolveLiveRoot on the next read/merge.)
    const sv = await db!.execute({ sql: "SELECT merged_into FROM feedback WHERE id=? AND project_id=? LIMIT 1", args: [survivorId, projectId] })
    const svMi = sv.rows.length ? (sv.rows[0] as any).merged_into : null
    if (!sv.rows.length || (svMi != null && String(svMi).trim() !== "")) {
      // Roll back the claim so B is not stranded marked-merged, then re-resolve/retry.
      await db!.execute({
        sql: `UPDATE feedback SET merged_into=NULL, status=?, updated_at=? WHERE id=? AND project_id=? AND merged_into=?`,
        args: [mergedPrevStatus, Date.now(), mergedId, projectId, survivorId],
      }).catch((e2: any) => console.warn("merge claim rollback (survivor folded) failed:", e2?.message || e2))
      continue
    }

    const res = await absorbInto(survivor, merged)
    if (res === null) {
      // Genuine absorb failure — ROLL BACK the claim so B is NOT left marked merged with stranded data,
      // and report failure (route maps null → 500) instead of a false success. The row is now re-open for
      // a clean retry.
      await db!.execute({
        sql: `UPDATE feedback SET merged_into=NULL, status=?, updated_at=? WHERE id=? AND project_id=? AND merged_into=?`,
        args: [mergedPrevStatus, Date.now(), mergedId, projectId, survivorId],
      }).catch((e2: any) => console.warn("merge claim rollback failed:", e2?.message || e2))
      console.warn("merge absorb failed — claim rolled back, row NOT marked merged")
      return null
    }
    return res
  }

  // Exhausted retries — the survivor kept getting folded out from under us. Give up safely (no partial
  // state written; every attempt either rolled its claim back or returned above).
  console.warn("merge aborted — survivor repeatedly folded concurrently, gave up:", { projectId, survivorId, mergedId })
  return null
}

export type SplitResult = { newFeedbackId: string; sourceRecurrenceCount: number }

/**
 * Split ONE stored occurrence out of the `headId` cluster into its own standalone ticket. The new
 * ticket carries that occurrence's date + evidence + reporter email; the source cluster's count and
 * dates decrease accordingly. The new ticket gets a FRESH distinct issue_key ("split:"-prefixed) so
 * intake dedup's exact-key path can never re-collapse it, and a dedup exclusion pair is recorded so
 * the lexical fallback won't either. Returns null when the occurrence isn't found under this head.
 */
export async function splitOccurrenceToNewTicket(
  projectId: string, headId: string, occurrenceId: string,
  opts: { actor?: string | null; issueKey?: string | null } = {},
): Promise<SplitResult | null> {
  const actor = opts.actor
  const head = await feedbackById(projectId, headId)
  if (!head) return null
  const occs = await listFeedbackOccurrences(headId)
  const occ = occs.find((o) => o.id === occurrenceId)
  if (!occ) return null

  // The split ticket carries the occurrence's own CONTENT issue_key when the caller supplies it (so a
  // future re-report of the same content routes to THIS standalone ticket, honouring the split, rather
  // than re-collapsing into the head). Falls back to a synthetic "split:"-key when no content key is
  // given — still distinct from the head so the exact-match path can never re-merge the pair.
  const splitKey = opts.issueKey || ("split:" + sha256hex(`${headId}|${occurrenceId}|${occ.seenAt}`).slice(0, 26))
  const newId = "fb_" + crypto.randomUUID()
  const now = Date.now()
  await db!.execute({
    sql: `INSERT INTO feedback (id,project_id,sim_id,actor_email,url_host,url_path,observation,sentiment,priority,
          screenshot_id,source_quote,issue_key,recurrence_count,recurrence_dates_json,last_seen_at,source,created_at,status)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [
      newId, projectId, null, actor ?? null, head.urlHost ?? null, head.urlPath ?? null,
      occ.observation ?? head.observation ?? null, head.sentiment ?? null, head.priority ?? null,
      occ.screenshotId ?? null, occ.sourceQuote ?? null, splitKey,
      1, JSON.stringify([occ.seenAt]), occ.seenAt, "split",
      occ.seenAt, initialFeedbackStatus(head.priority),
    ],
  })
  // Carry the split occurrence's reporter email onto the new standalone ticket (A.4 notify-on-fix).
  if (occ.reporterEmail) {
    await db!.execute({
      sql: `UPDATE feedback SET contact_email=? WHERE id=? AND project_id=?`,
      args: [occ.reporterEmail, newId, projectId],
    }).catch((e: any) => console.warn("split contact carry skipped:", e?.message || e))
  }
  await allocTicketSeq(projectId, newId, now)

  // Remove the occurrence from the source cluster and decrement its recurrence count/dates.
  await db!.execute({ sql: `DELETE FROM feedback_occurrences WHERE id=? AND feedback_id=?`, args: [occurrenceId, headId] })
  const remainingCount = Math.max(1, Math.max(1, Number(head.recurrenceCount ?? 1)) - 1)
  const remainingDates = parseDates(head.recurrenceDatesJson).filter((d) => d !== occ.seenAt)
  // Never strip the head's own created_at date; keep at least the original occurrence.
  if (!remainingDates.includes(Number(head.createdAt))) remainingDates.unshift(Number(head.createdAt))
  const uniqDates = [...new Set(remainingDates)].sort((a, b) => a - b)
  const lastSeen = uniqDates.length ? uniqDates[uniqDates.length - 1] : Number(head.createdAt)
  await db!.execute({
    sql: `UPDATE feedback SET recurrence_count=?, recurrence_dates_json=?, last_seen_at=? WHERE id=? AND project_id=?`,
    args: [remainingCount, JSON.stringify(uniqDates), lastSeen, headId, projectId],
  })

  // Record the manual "distinct issues" decision so intake dedup won't lexically re-merge the pair.
  await addDedupExclusion(projectId, headId, newId, { reason: "manual-split", createdBy: actor ?? null })

  // #722-fix (Codex QA, Finding 2): a split INSERTs a new feedback row (feedback count +1) and rewrites
  // the head's recurrence. Invalidate directly at the mutation boundary, not via a later activity insert.
  invalidateDashboardCache(projectId)
  return { newFeedbackId: newId, sourceRecurrenceCount: remainingCount }
}

// #722 (P2.2): in-process TTL cache over the /api/dashboard aggregate fan-out. Every dashboard poll
// (SWR polls frequently, per viewer) otherwise reruns ~10 uncached full-partition aggregate scans
// (dashboardCounts 3× + computeDashboardInsights 7×). These numbers change slowly, so we memoize the
// PROJECT-LEVEL aggregate results (never any per-user/private data) keyed strictly by projectId for a
// short TTL. Correctness: TTL is short (20s) so any missed invalidation self-heals within one window,
// and the feedback write paths (insertFeedback / status+field updates / recurrence bumps) call
// invalidateDashboardCache(projectId) so a mutation is reflected immediately. Only successful results
// are cached — error/empty fallbacks are not stored, so a transient DB blip can't pin a bad value.
const DASH_CACHE_TTL_MS = 20_000
type DashCacheEntry<T> = { at: number; value: T }
const dashCountsCache = new Map<string, DashCacheEntry<{ feedback: number | null; tickets: number | null; activity: number | null }>>()
const dashInsightsCache = new Map<string, DashCacheEntry<any>>()
// #722-fix (Codex QA, Finding 3/2): generation guard so a read that STARTED before a mutation cannot
// repopulate the cache with now-stale data. Each aggregate read snapshots the GLOBAL sequence before it
// queries and only stores its result if it can PROVE no invalidation touched its project since then.
//
// #722-fix2 (Codex QA, Finding 2): the generation is a SINGLE GLOBAL monotonically-increasing sequence,
// never reused. The earlier design used a per-project counter reset to 0 on prune — an ABA hole: a read
// that captured gen 0 could match a re-added project also reset to 0 and cache stale data. With a global
// monotonic sequence a generation value can never recur, closing that hole. When the gen map is pruned
// for memory, dashGenFloor records the sequence at prune time; any project MISSING from the map is treated
// as if invalidated at the floor (i.e. "as recently as the prune"), so a read that started before the
// prune cannot prove freshness and correctly declines to cache ("evicted/missing ⇒ cannot prove ⇒ don't
// cache"). dashGenOf() returns a project's effective last-invalidation sequence.
let dashGenSeq = 0
let dashGenFloor = 0
const dashCacheGen = new Map<string, number>()
function dashGenOf(projectId: string): number { return dashCacheGen.get(projectId) ?? dashGenFloor }
// Bust both aggregate caches for one project AND stamp it with a fresh global sequence. Called by feedback
// mutations so counts/insights refresh on the next read instead of waiting out the TTL. Scoped by projectId.
export function invalidateDashboardCache(projectId: string): void {
  dashCountsCache.delete(projectId)
  dashInsightsCache.delete(projectId)
  dashGenSeq += 1
  dashCacheGen.set(projectId, dashGenSeq)
  // Bound the gen map. On prune, raise the floor to the current sequence so every evicted project is
  // treated as invalidated-as-recently-as-now: no in-flight read that started earlier may cache. Because
  // the sequence is monotonic and the floor only ever rises, no stale read can slip through post-prune.
  if (dashCacheGen.size > 5000) { dashGenFloor = dashGenSeq; dashCacheGen.clear() }
}
// Invalidate several projects at once (e.g. a GDPR erase that spans multiple projects, Finding 2).
export function invalidateDashboardCaches(projectIds: Iterable<string>): void {
  const seen = new Set<string>()
  for (const pid of projectIds) { if (pid && !seen.has(pid)) { seen.add(pid); invalidateDashboardCache(pid) } }
}
// Guard against unbounded growth if many distinct projects are polled: drop the whole cache when it
// gets large (cheap — it just forces recompute). Bounded by TTL churn in practice.
function dashCachePrune(m: Map<string, any>): void { if (m.size > 500) m.clear() }

// Cheap headline counts for the dashboard (indexed scans).
// Overview metric counts. All three are indexed COUNT(*)s scoped to one project:
//   feedback → fb_proj_idx(project_id,…); tickets → fb_proj_plane_idx (partial, plane_issue_key
//   NOT NULL); activity → evt_proj_idx(project_id,…). Resilient by design: a single slow/failing
//   count resolves to `null` (rendered as "—" client-side) instead of rejecting and taking the
//   whole /api/dashboard payload down with it — a decorative number must never break the page.
export async function dashboardCounts(projectId: string): Promise<{ feedback: number | null; tickets: number | null; activity: number | null; openTickets: number | null }> {
  // #722 (P2.2): serve from the short-TTL project-level cache when fresh.
  const cached = dashCountsCache.get(projectId)
  if (cached && Date.now() - cached.at < DASH_CACHE_TTL_MS) return cached.value
  const seqAtStart = dashGenSeq // Finding 3/2: snapshot the GLOBAL sequence BEFORE querying
  const q = (sql: string) => db!.execute({ sql, args: [projectId] })
  const settled = await Promise.allSettled([
    // KLA-780: exclude merged-away rows so a fold doesn't inflate the feedback/tickets counts (its
    // recurrence was already summed onto the survivor).
    q("SELECT COUNT(*) AS n FROM feedback WHERE project_id=? AND merged_into IS NULL"),
    // "Tickets filed" (overview card) = every ticket on the Tickets board — the same rule as listTicketsPaginated: not merged away,
    // and not a Sim report still awaiting triage. It used to count only rows with a legacy Plane issue key, which is 0 for every
    // project since Klavity became the tracker (Plane retired), so the card always read 0.
    q("SELECT COUNT(*) AS n FROM feedback WHERE project_id=? AND merged_into IS NULL AND NOT (status = 'new' AND sim_id IS NOT NULL)"),
    q("SELECT COUNT(*) AS n FROM activity_events WHERE project_id=?"),
    // KD-265: the sidebar "Tickets" badge = the tickets waiting on someone: To Do ('new'), Open and In Progress. Anything further
    // along (blocked, ready for deployment, deployed, QA review, done) or dismissed is not counted; merged-away rows never are.
    q("SELECT COUNT(*) AS n FROM feedback WHERE project_id=? AND merged_into IS NULL AND status IN ('new','open','in_progress') AND NOT (status = 'new' AND sim_id IS NOT NULL)"),
  ])
  const num = (s: PromiseSettledResult<any>): number | null =>
    s.status === "fulfilled" ? Number((s.value.rows[0] as any).n) : null
  const result = { feedback: num(settled[0]), tickets: num(settled[1]), activity: num(settled[2]), openTickets: num(settled[3]) }
  // Only cache a fully-successful read; a partial/failed count (any null) is left uncached so it
  // retries next poll rather than pinning a "—" for the whole TTL. AND only if we can prove no
  // invalidation touched this project since we started (Finding 3/2): its effective last-invalidation
  // sequence must be no newer than our start snapshot. An evicted/missing project defaults to the floor,
  // which is >= any pre-prune snapshot, so such reads decline to cache — never pinning stale data.
  if (result.feedback !== null && result.tickets !== null && result.activity !== null && result.openTickets !== null
      && dashGenOf(projectId) <= seqAtStart) {
    dashCachePrune(dashCountsCache)
    dashCountsCache.set(projectId, { at: Date.now(), value: result })
  }
  return result
}

// ── AI-call ledger (/opsadmin) ── one row per OpenRouter call; reads are global (not project-scoped).
export type AiCallInsert = {
  type: string; model: string; actorEmail?: string | null; projectId?: string | null
  accountId?: string | null; feature?: string | null
  inputTokens?: number | null; outputTokens?: number | null; costUsd?: number | null; ok?: boolean
  // KLAVITYKLA-364: optional linkage to the walk/replay run that produced this call. Set for
  // Tier-1 self-heal ('reheal') calls so per-replay COGS = SUM(cost_usd) over one run_id.
  runId?: string | null
}
export type AiCallRow = {
  id: string; createdAt: number; type: string; model: string
  actorEmail: string | null; projectId: string | null; accountId: string | null; feature: string | null
  inputTokens: number | null; outputTokens: number | null; costUsd: number | null; ok: boolean
}

function aiFeatureFor(type: string, feature?: string | null): string {
  const raw = String(feature || type || "unknown").trim()
  if (raw === "react" || raw === "sim-react") return "sim-react"
  if (raw === "extract") return "extract"
  if (raw === "author-drive") return "author-drive"
  if (raw === "heal" || raw === "reheal") return "heal"
  return raw || "unknown"
}

export async function accountIdForAiCall(projectId?: string | null, accountId?: string | null, actorEmail?: string | null): Promise<string | null> {
  if (accountId) return accountId
  try {
    if (projectId) {
      const r = await db!.execute({ sql: "SELECT account_id FROM projects WHERE id=?", args: [projectId] })
      const v = (r.rows[0] as any)?.account_id
      if (v != null) return String(v)
    }
    if (actorEmail) {
      const r = await db!.execute({ sql: "SELECT account_id FROM account_members WHERE email=? ORDER BY created_at ASC LIMIT 1", args: [actorEmail] })
      const v = (r.rows[0] as any)?.account_id
      if (v != null) return String(v)
    }
  } catch {
    return null
  }
  return null
}

// ── Usage meters (KLAVITYKLA-305) ──────────────────────────────────────────────────────────────
// Billable value-metric counters. MEASUREMENT ONLY — count usage; never enforce/block/charge here
// (that is KLA-306/307). The billing meter = Sims + guarded AutoSim flows, so callers record the
// events 'sim_review' (one per Sim review run) and 'autosim_walk' (one per AutoSim/Trail walk).

// Billing period = UTC calendar month, 'YYYY-MM'. One stable string per account per month.
export function usagePeriod(atMs: number = Date.now()): string {
  return new Date(atMs).toISOString().slice(0, 7)
}

export type UsageMeterMetric = "sim_review" | "autosim_walk"

export type UsageMeterInc = {
  metric: UsageMeterMetric | string
  accountId?: string | null
  projectId?: string | null
  actorEmail?: string | null
  by?: number
  atMs?: number
}

// Fire-and-forget: increment a usage counter for the metered event. Resolves the owning account
// from projectId/actorEmail (same resolver as the AI-call ledger) and upserts the period+metric
// row atomically. NEVER throws — a metering failure must not break the metered action, so callers
// invoke this WITHOUT awaiting (or with a .catch). No-op when no account can be resolved.
export async function incrementUsageMeter(inc: UsageMeterInc): Promise<void> {
  try {
    const accountId = await accountIdForAiCall(inc.projectId, inc.accountId, inc.actorEmail)
    if (!accountId) return // nothing to attribute usage to — skip (measurement is best-effort)
    const at = inc.atMs ?? Date.now()
    const period = usagePeriod(at)
    const by = Number.isFinite(inc.by) ? Math.max(1, Math.trunc(inc.by as number)) : 1
    const projectId = inc.projectId ? String(inc.projectId) : ""
    await db!.execute({
      sql: `INSERT INTO usage_meters (account_id, project_id, period, metric, count, first_at, last_at)
            VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(account_id, project_id, period, metric)
            DO UPDATE SET count = count + excluded.count, last_at = excluded.last_at`,
      args: [accountId, projectId, period, String(inc.metric), by, at, at],
    })
  } catch (e: any) {
    // Best-effort: log and swallow. A meter write must never bubble into the metered code path.
    console.warn("[usage-meter] increment skipped:", e?.message || e)
  }
}

export type UsageMeterTotal = { metric: string; count: number }

// Read current-period (default: this UTC month) usage totals for an account, summed across all
// projects, one entry per metric. Read-only; safe to call anywhere. Optionally scope to one project.
export async function getAccountUsage(
  accountId: string,
  opts: { period?: string; projectId?: string } = {},
): Promise<UsageMeterTotal[]> {
  const period = opts.period ?? usagePeriod()
  const where = ["account_id = ?", "period = ?"]
  const args: any[] = [accountId, period]
  if (opts.projectId != null) { where.push("project_id = ?"); args.push(String(opts.projectId)) }
  const r = await db!.execute({
    sql: `SELECT metric, COALESCE(SUM(count),0) AS n FROM usage_meters
          WHERE ${where.join(" AND ")} GROUP BY metric ORDER BY metric`,
    args,
  })
  return r.rows.map((x: any) => ({ metric: String(x.metric), count: Number(x.n) }))
}

// Convenience: current-period usage as a metric→count map (metrics with zero usage are absent).
export async function getAccountUsageMap(
  accountId: string,
  opts: { period?: string; projectId?: string } = {},
): Promise<Record<string, number>> {
  const rows = await getAccountUsage(accountId, opts)
  const out: Record<string, number> = {}
  for (const r of rows) out[r.metric] = r.count
  return out
}

// ── Per-project usage + cost breakdown (KLAVITYKLA-276) ─────────────────────────────────────────
// Read-only reporting for the customer-facing billing drawer: which project consumed the metered
// value-metric allowance, and what each project cost in AI spend today. Both are pure reads over
// the same ledgers the account-level meters/budget use — no enforcement here.

export type ProjectUsageRow = { projectId: string; name: string | null; metric: string; count: number }

// Per-project current-period usage breakdown for an account: one row per (project, metric). The
// project name is joined from `projects` (null when the project row is gone or usage was recorded
// with an empty project_id — i.e. "unattributed"). Read-only.
export async function getAccountUsageByProject(
  accountId: string,
  opts: { period?: string } = {},
): Promise<ProjectUsageRow[]> {
  const period = opts.period ?? usagePeriod()
  const r = await db!.execute({
    sql: `SELECT u.project_id AS pid, p.name AS name, u.metric AS metric, COALESCE(SUM(u.count),0) AS n
          FROM usage_meters u LEFT JOIN projects p ON p.id = u.project_id
          WHERE u.account_id = ? AND u.period = ?
          GROUP BY u.project_id, u.metric
          ORDER BY u.project_id, u.metric`,
    args: [accountId, period],
  })
  return r.rows.map((x: any) => ({
    projectId: String(x.pid ?? ""),
    name: x.name != null ? String(x.name) : null,
    metric: String(x.metric),
    count: Number(x.n),
  }))
}

export type ProjectSpendRow = { projectId: string; cost: number }

// Per-project AI spend TODAY (UTC day, same window as the tenant daily budget) for an account,
// summed from the ai_calls ledger and grouped by project_id ('' when the call had no project).
// Read-only.
export async function tenantTodaySpendByProject(accountId: string): Promise<ProjectSpendRow[]> {
  if (!accountId) return []
  const r = await db!.execute({
    sql: `SELECT COALESCE(project_id,'') AS pid, COALESCE(SUM(cost_usd),0) AS cost FROM ai_calls
          WHERE account_id = ? AND date(created_at/1000,'unixepoch') = date('now')
          GROUP BY COALESCE(project_id,'')`,
    args: [accountId],
  })
  return r.rows.map((x: any) => ({ projectId: String(x.pid ?? ""), cost: Number(x.cost) }))
}

// Resolve the account that owns a given project. Used by quota.ts and any other module that
// has a projectId but needs an accountId. Returns null if the project is not found.
export async function accountIdForProject(projectId: string): Promise<string | null> {
  try {
    const r = await db!.execute({ sql: "SELECT account_id FROM projects WHERE id=?", args: [projectId] })
    const v = (r.rows[0] as any)?.account_id
    return v != null ? String(v) : null
  } catch {
    return null
  }
}

/**
 * KLAVITYKLA-365 — how many AutoSim/Trail flows this account has CONFIGURED (across all of its
 * projects). Demo/dogfood seed trails (created_by = "demo@klavity") are excluded so a seeded demo
 * never looks like a real configured flow.
 *
 * Used by (a) the autosimFlows creation quota choke point and (b) the grandfathering branch in
 * lib/quota.ts, which treats "a Free account that still has a configured flow" as proof that the
 * flow predates AutoSim being removed from Free.
 *
 * Returns 0 on any error — callers must degrade open, never block on a DB hiccup.
 */
export async function countAccountAutosimFlows(accountId: string): Promise<number> {
  try {
    const r = await db!.execute({
      sql: `SELECT COUNT(*) AS n FROM trails t
              JOIN projects p ON p.id = t.project_id
             WHERE p.account_id = ?
               AND (t.created_by IS NULL OR t.created_by != ?)`,
      args: [accountId, "demo@klavity"],
    })
    const n = Number((r.rows[0] as any)?.n ?? 0)
    return Number.isFinite(n) && n > 0 ? n : 0
  } catch {
    return 0
  }
}

export async function recordAiCall(a: AiCallInsert): Promise<void> {
  const id = "ai_" + crypto.randomUUID()
  const accountId = await accountIdForAiCall(a.projectId, a.accountId, a.actorEmail)
  const feature = aiFeatureFor(a.type, a.feature)
  await db!.execute({
    sql: `INSERT INTO ai_calls (id,created_at,type,model,account_id,feature,actor_email,project_id,input_tokens,output_tokens,cost_usd,ok,run_id)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, Date.now(), a.type, a.model, accountId, feature, a.actorEmail ?? null, a.projectId ?? null,
           a.inputTokens ?? null, a.outputTokens ?? null, a.costUsd ?? null, a.ok === false ? 0 : 1, a.runId ?? null],
  })
}

// ── Klavity Credits: action-cost config ──────────────────────────────────────────────────────────
export async function getCreditActionCost(action: string): Promise<number | null> {
  try {
    const r = await db!.execute({ sql: "SELECT millicredits FROM credit_action_costs WHERE action=?", args: [action] })
    if (!r.rows.length) return null
    const v = Number((r.rows[0] as any).millicredits)
    return Number.isFinite(v) ? v : null
  } catch { return null }
}

// Fill any missing action rows from the code defaults. Idempotent (INSERT OR IGNORE) — a price a human
// edited in the table is preserved. Call once at boot AFTER applySchema.
export async function seedCreditActionCosts(): Promise<void> {
  const now = Date.now()
  const defaults: Array<[string, number]> = [
    ["enhance", 1000], ["transcript", 1000], ["keyframes", 2000],
    ["voice", 100], ["sim", 15000], ["autosim", 75000],
  ]
  for (const [action, mc] of defaults) {
    await db!.execute({
      sql: "INSERT OR IGNORE INTO credit_action_costs (action, millicredits, updated_at) VALUES (?,?,?)",
      args: [action, mc, now],
    }).catch((e: any) => console.warn(`seedCreditActionCosts ${action} skipped:`, e?.message || e))
  }
}

// ── Klavity Credits: per-workspace wallet ────────────────────────────────────────────────────────
export type WorkspaceCredits = {
  workspaceId: string; grantedMc: number; topupMc: number; planGrantMc: number
  grantPeriod: string; lastGracePeriod: string | null; updatedAt: number
}

function mapWorkspaceCredits(x: any): WorkspaceCredits {
  return {
    workspaceId: String(x.workspace_id),
    grantedMc: Number(x.granted_millicredits) || 0,
    topupMc: Number(x.topup_millicredits) || 0,
    planGrantMc: Number(x.plan_grant_millicredits) || 0,
    grantPeriod: String(x.grant_period),
    lastGracePeriod: x.last_grace_period != null ? String(x.last_grace_period) : null,
    updatedAt: Number(x.updated_at) || 0,
  }
}

export async function getWorkspaceCredits(workspaceId: string): Promise<WorkspaceCredits | null> {
  if (!workspaceId) return null
  const r = await db!.execute({ sql: "SELECT * FROM workspace_credits WHERE workspace_id=?", args: [workspaceId] })
  return r.rows.length ? mapWorkspaceCredits(r.rows[0]) : null
}

// Create-on-first-touch (seeded to a full grant — the §11 launch migration: nobody worse off) and
// lazily re-grant when the UTC month has rolled. Top-up survives; grace resets each period.
export async function ensureWorkspaceCredits(workspaceId: string, planGrantMc: number, atMs: number = Date.now()): Promise<WorkspaceCredits> {
  const period = usagePeriod(atMs)
  const now = atMs
  await db!.execute({
    sql: `INSERT INTO workspace_credits
            (workspace_id, granted_millicredits, topup_millicredits, plan_grant_millicredits, grant_period, last_grace_period, updated_at)
          VALUES (?,?,?,?,?,NULL,?)
          ON CONFLICT(workspace_id) DO NOTHING`,
    args: [workspaceId, planGrantMc, 0, planGrantMc, period, now],
  })
  // Lazy re-grant: only when the stored period is strictly older than the current one.
  await db!.execute({
    sql: `UPDATE workspace_credits
             SET granted_millicredits = ?, plan_grant_millicredits = ?, grant_period = ?,
                 last_grace_period = NULL, updated_at = ?
           WHERE workspace_id = ? AND grant_period < ?`,
    args: [planGrantMc, planGrantMc, period, now, workspaceId, period],
  })
  const w = await getWorkspaceCredits(workspaceId)
  return w! // row is guaranteed to exist after the upsert
}

// ── Klavity Credits: append-only ledger ──────────────────────────────────────────────────────────
export type CreditLedgerInsert = {
  workspaceId: string; action: string; millicredits: number
  refFeedbackId?: string | null; refRunId?: string | null
  actorEmail?: string | null; isGuest?: boolean; aiCallId?: string | null; atMs?: number
}
export type CreditLedgerRow = {
  id: string; workspaceId: string; action: string; millicredits: number
  refFeedbackId: string | null; refRunId: string | null; actorEmail: string | null
  isGuest: boolean; aiCallId: string | null; createdAt: number
}

export async function insertCreditLedger(e: CreditLedgerInsert): Promise<string> {
  const id = "cl_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO credit_ledger
            (id, workspace_id, action, millicredits, ref_feedback_id, ref_run_id, actor_email, is_guest, ai_call_id, created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?)`,
    args: [id, e.workspaceId, e.action, Math.trunc(e.millicredits),
           e.refFeedbackId ?? null, e.refRunId ?? null, e.actorEmail ?? null,
           e.isGuest ? 1 : 0, e.aiCallId ?? null, e.atMs ?? Date.now()],
  })
  return id
}

export async function listCreditLedgerForWorkspace(workspaceId: string, limit = 200): Promise<CreditLedgerRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM credit_ledger WHERE workspace_id=? ORDER BY created_at DESC LIMIT ?",
    args: [workspaceId, limit],
  })
  return r.rows.map((x: any) => ({
    id: String(x.id), workspaceId: String(x.workspace_id), action: String(x.action),
    millicredits: Number(x.millicredits) || 0,
    refFeedbackId: x.ref_feedback_id != null ? String(x.ref_feedback_id) : null,
    refRunId: x.ref_run_id != null ? String(x.ref_run_id) : null,
    actorEmail: x.actor_email != null ? String(x.actor_email) : null,
    isGuest: Number(x.is_guest) === 1,
    aiCallId: x.ai_call_id != null ? String(x.ai_call_id) : null,
    createdAt: Number(x.created_at) || 0,
  }))
}

// ── Klavity Credits: atomic balance mutators ─────────────────────────────────────────────────────
export type DebitSplit = { grantMc: number; topupMc: number }

// Spend grant-first, then top-up. Read-modify-write serialized via an OPTIMISTIC conditional UPDATE
// (guard on the exact balances read — the same lock-free pattern tryReserveDailySpend uses; this
// repo's @libsql/client is driven WITHOUT interactive transactions). Returns the actual split, or
// null when short and allowNegative is off. With allowNegative (Phase-1 soft mode) it always debits,
// draining grant to 0 then top-up (which may go negative) so consumption is recorded truthfully.
// KLA-609 batch-5 (latent, pre Phase-2 hard-enforce): the retry budget must be generous enough that a
// SOLVENT wallet reliably wins the optimistic CAS even under heavy concurrent debits. A `null` return
// here means GENUINELY INSUFFICIENT (balance < cost, hard mode) — it must NEVER mean "lost the CAS race
// N times". We therefore re-check solvency on every read (returning null immediately only when actually
// short) and, when we merely keep losing the CAS on a solvent wallet, retry many times with a small
// jittered backoff rather than giving up and reporting a false insufficient.
const DEBIT_MAX_ATTEMPTS = Number(process.env.KLAV_CREDITS_DEBIT_MAX_ATTEMPTS || 40)
export async function debitWorkspaceCredits(workspaceId: string, amountMc: number, opts: { allowNegative?: boolean } = {}): Promise<DebitSplit | null> {
  const amt = Math.max(0, Math.trunc(amountMc))
  if (amt === 0) return { grantMc: 0, topupMc: 0 }
  for (let attempt = 0; attempt < DEBIT_MAX_ATTEMPTS; attempt++) {
    const r = await db!.execute({ sql: "SELECT granted_millicredits AS g, topup_millicredits AS t FROM workspace_credits WHERE workspace_id=?", args: [workspaceId] })
    if (!r.rows.length) return null
    const g = Number((r.rows[0] as any).g) || 0
    const t = Number((r.rows[0] as any).t) || 0
    if (!opts.allowNegative && g + t < amt) return null // genuinely insufficient — the ONLY legit null
    const grantMc = Math.min(g, amt)
    const topupMc = amt - grantMc // remainder off top-up (may exceed t → t goes negative in soft mode)
    const upd = await db!.execute({
      sql: "UPDATE workspace_credits SET granted_millicredits=?, topup_millicredits=?, updated_at=? WHERE workspace_id=? AND granted_millicredits=? AND topup_millicredits=?",
      args: [g - grantMc, t - topupMc, Date.now(), workspaceId, g, t],
    })
    if (Number(upd.rowsAffected) > 0) return { grantMc, topupMc }
    // Lost a race — another debit mutated the row. Back off a touch (capped, jittered) so contending
    // writers de-sync, then re-read and retry. We do NOT surface this as "insufficient".
    const backoffMs = Math.min(20, 1 << Math.min(attempt, 4)) + Math.floor(Math.random() * 4)
    await new Promise(res => setTimeout(res, backoffMs))
  }
  // Exhausted the (large) budget under pathological contention on a solvent wallet. Return null so the
  // caller can retry the whole operation, but note this is NOT a semantic "insufficient" signal — a
  // truly-insufficient wallet returned null far earlier via the solvency check above.
  return null
}

export async function creditWorkspaceCredits(workspaceId: string, split: DebitSplit): Promise<void> {
  await db!.execute({
    sql: "UPDATE workspace_credits SET granted_millicredits = granted_millicredits + ?, topup_millicredits = topup_millicredits + ?, updated_at=? WHERE workspace_id=?",
    args: [Math.trunc(split.grantMc), Math.trunc(split.topupMc), Date.now(), workspaceId],
  })
}

export async function markGraceUsed(workspaceId: string, period: string): Promise<void> {
  await db!.execute({
    sql: "UPDATE workspace_credits SET last_grace_period=?, updated_at=? WHERE workspace_id=?",
    args: [period, Date.now(), workspaceId],
  })
}

export async function opsTotals(): Promise<{ totalCost: number; totalInputTokens: number; totalOutputTokens: number; callCount: number }> {
  const r = await db!.execute(
    `SELECT COALESCE(SUM(cost_usd),0) AS cost, COALESCE(SUM(input_tokens),0) AS inp,
            COALESCE(SUM(output_tokens),0) AS outp, COUNT(*) AS n FROM ai_calls`)
  const x = r.rows[0] as any
  return { totalCost: Number(x.cost), totalInputTokens: Number(x.inp), totalOutputTokens: Number(x.outp), callCount: Number(x.n) }
}

export async function opsDaily(days = 30): Promise<{ day: string; cost: number; calls: number }[]> {
  const sinceMs = Date.now() - days * 86400000
  const r = await db!.execute({
    sql: `SELECT date(created_at/1000,'unixepoch') AS day, COALESCE(SUM(cost_usd),0) AS cost, COUNT(*) AS calls
          FROM ai_calls WHERE created_at >= ? GROUP BY day ORDER BY day DESC`,
    args: [sinceMs],
  })
  return r.rows.map((x: any) => ({ day: String(x.day), cost: Number(x.cost), calls: Number(x.calls) }))
}

export async function opsByProject(): Promise<{ projectId: string | null; projectName: string | null; cost: number; calls: number }[]> {
  const r = await db!.execute(
    `SELECT a.project_id AS pid, p.name AS name, COALESCE(SUM(a.cost_usd),0) AS cost, COUNT(*) AS calls
     FROM ai_calls a LEFT JOIN projects p ON p.id = a.project_id
     GROUP BY a.project_id, p.name ORDER BY cost DESC`)
  return r.rows.map((x: any) => ({
    projectId: x.pid != null ? String(x.pid) : null,
    projectName: x.name != null ? String(x.name) : null,
    cost: Number(x.cost), calls: Number(x.calls),
  }))
}

export async function opsByTypeModel(): Promise<{ type: string; model: string; cost: number; calls: number }[]> {
  const r = await db!.execute(
    `SELECT type, model, COALESCE(SUM(cost_usd),0) AS cost, COUNT(*) AS calls
     FROM ai_calls GROUP BY type, model ORDER BY cost DESC`)
  return r.rows.map((x: any) => ({ type: String(x.type), model: String(x.model), cost: Number(x.cost), calls: Number(x.calls) }))
}

// ── KLAVITYKLA-486: cost_events ledger (non-LLM COGS) ────────────────────────────────────────────
export type CostEventInsert = {
  kind: "s3_storage" | "s3_egress" | "browser_min" | "email_send"
  projectId?: string | null
  runId?: string | null
  units?: number | null
  costUsd?: number | null
  meta?: Record<string, unknown> | null
  ok?: boolean
}

// Raw insert primitive. Callers should go through the typed recorders in lib/cost-events.ts (which
// apply the env rate constants) rather than calling this directly, so cost math lives in ONE place.
export async function recordCostEvent(e: CostEventInsert): Promise<void> {
  if (!db) return
  const id = "ce_" + crypto.randomUUID()
  await db.execute({
    sql: `INSERT INTO cost_events (id,created_at,kind,project_id,run_id,units,cost_usd,meta,ok)
          VALUES (?,?,?,?,?,?,?,?,?)`,
    args: [id, Date.now(), e.kind, e.projectId ?? null, e.runId ?? null,
           Number(e.units ?? 0), Number(e.costUsd ?? 0),
           e.meta ? JSON.stringify(e.meta) : null, e.ok === false ? 0 : 1],
  })
}

export type CostEventKindRow = { projectId: string | null; kind: string; units: number; cost: number; events: number }

// Per-project × per-kind rollup over cost_events, optionally since a cutoff (epoch ms). Powers the
// per-workspace COGS columns (storage$/browser$/email$) on the superadmin P&L.
export async function costEventsByProjectKind(sinceMs?: number): Promise<CostEventKindRow[]> {
  const where = typeof sinceMs === "number" ? "WHERE created_at >= ?" : ""
  const args = typeof sinceMs === "number" ? [sinceMs] : []
  const r = await db!.execute({
    sql: `SELECT project_id AS pid, kind, COALESCE(SUM(units),0) AS units,
                 COALESCE(SUM(cost_usd),0) AS cost, COUNT(*) AS events
          FROM cost_events ${where} GROUP BY project_id, kind`,
    args,
  })
  return r.rows.map((x: any) => ({
    projectId: x.pid != null ? String(x.pid) : null, kind: String(x.kind),
    units: Number(x.units), cost: Number(x.cost), events: Number(x.events),
  }))
}

// Grand total of non-LLM COGS (all cost_events), optionally since a cutoff.
export async function costEventsTotal(sinceMs?: number): Promise<number> {
  const where = typeof sinceMs === "number" ? "WHERE created_at >= ?" : ""
  const args = typeof sinceMs === "number" ? [sinceMs] : []
  const r = await db!.execute({ sql: `SELECT COALESCE(SUM(cost_usd),0) AS cost FROM cost_events ${where}`, args })
  return Number((r.rows[0] as any).cost)
}

// KLAVITYKLA-364: measured cost of a single AutoSim REPLAY. A replay makes ZERO LLM calls unless a
// step's cached selector fails and a Tier-1 self-heal fires (ai_calls type='reheal'). The true
// $/replay for a run is therefore the sum of that run's reheal costs (0 for a fully-cached replay).
export async function sumRunRehealCostUsd(runId: string): Promise<number> {
  const r = await db!.execute({
    sql: `SELECT COALESCE(SUM(cost_usd),0) AS cost FROM ai_calls WHERE run_id=? AND type='reheal'`,
    args: [runId],
  })
  return Number((r.rows[0] as any).cost)
}

// KLAVITYKLA-364: /opsadmin replay-COGS rollup. Confirms the ~$0.005/replay planning assumption with
// MEASURED data before the Founding Ten cohort is offered an hourly cadence. Aggregates over finished
// walks in the window that have a stamped replay_cost_usd (i.e. instrumented runs). "reheals" = walks
// that actually incurred a self-heal cost; the rest replayed deterministically at $0.
export async function opsReplayCogs(days = 30): Promise<{
  days: number; runs: number; runsWithReheal: number; totalCost: number; avgCost: number; maxCost: number
}> {
  const clampedDays = Math.max(1, Math.min(366, Math.floor(Number(days) || 30)))
  const sinceMs = Date.now() - clampedDays * 86400000
  const r = await db!.execute({
    sql: `SELECT COUNT(*) AS runs,
                 COALESCE(SUM(replay_cost_usd),0) AS total_cost,
                 COALESCE(AVG(replay_cost_usd),0) AS avg_cost,
                 COALESCE(MAX(replay_cost_usd),0) AS max_cost,
                 COALESCE(SUM(CASE WHEN replay_cost_usd > 0 THEN 1 ELSE 0 END),0) AS with_reheal
          FROM trail_runs
          WHERE finished_at IS NOT NULL AND finished_at >= ? AND replay_cost_usd IS NOT NULL`,
    args: [sinceMs],
  })
  const x = r.rows[0] as any
  return {
    days: clampedDays,
    runs: Number(x.runs),
    runsWithReheal: Number(x.with_reheal),
    totalCost: Number(x.total_cost),
    avgCost: Number(x.avg_cost),
    maxCost: Number(x.max_cost),
  }
}

export async function opsTenantCostSummary(days = 30): Promise<{
  days: number
  tenants: { accountId: string | null; accountName: string | null; cost: number; calls: number; inputTokens: number; outputTokens: number }[]
  features: { accountId: string | null; accountName: string | null; projectId: string | null; projectName: string | null; feature: string; cost: number; calls: number; inputTokens: number; outputTokens: number }[]
}> {
  const clampedDays = Math.max(1, Math.min(366, Math.floor(Number(days) || 30)))
  const sinceMs = Date.now() - clampedDays * 86400000
  const tenantSql = `
    SELECT COALESCE(a.account_id, p.account_id) AS aid, acc.name AS account_name,
           COALESCE(SUM(a.cost_usd),0) AS cost, COUNT(*) AS calls,
           COALESCE(SUM(a.input_tokens),0) AS input_tokens,
           COALESCE(SUM(a.output_tokens),0) AS output_tokens
    FROM ai_calls a
    LEFT JOIN projects p ON p.id = a.project_id
    LEFT JOIN accounts acc ON acc.id = COALESCE(a.account_id, p.account_id)
    WHERE a.created_at >= ?
    GROUP BY aid, account_name
    ORDER BY cost DESC, calls DESC`
  const featureSql = `
    SELECT COALESCE(a.account_id, p.account_id) AS aid, acc.name AS account_name,
           a.project_id AS pid, p.name AS project_name, COALESCE(a.feature, a.type, 'unknown') AS feature,
           COALESCE(SUM(a.cost_usd),0) AS cost, COUNT(*) AS calls,
           COALESCE(SUM(a.input_tokens),0) AS input_tokens,
           COALESCE(SUM(a.output_tokens),0) AS output_tokens
    FROM ai_calls a
    LEFT JOIN projects p ON p.id = a.project_id
    LEFT JOIN accounts acc ON acc.id = COALESCE(a.account_id, p.account_id)
    WHERE a.created_at >= ?
    GROUP BY aid, account_name, pid, project_name, feature
    ORDER BY cost DESC, calls DESC`
  const [tenantRows, featureRows] = await Promise.all([
    db!.execute({ sql: tenantSql, args: [sinceMs] }),
    db!.execute({ sql: featureSql, args: [sinceMs] }),
  ])
  return {
    days: clampedDays,
    tenants: tenantRows.rows.map((x: any) => ({
      accountId: x.aid != null ? String(x.aid) : null,
      accountName: x.account_name != null ? String(x.account_name) : null,
      cost: Number(x.cost), calls: Number(x.calls),
      inputTokens: Number(x.input_tokens), outputTokens: Number(x.output_tokens),
    })),
    features: featureRows.rows.map((x: any) => ({
      accountId: x.aid != null ? String(x.aid) : null,
      accountName: x.account_name != null ? String(x.account_name) : null,
      projectId: x.pid != null ? String(x.pid) : null,
      projectName: x.project_name != null ? String(x.project_name) : null,
      feature: String(x.feature || "unknown"),
      cost: Number(x.cost), calls: Number(x.calls),
      inputTokens: Number(x.input_tokens), outputTokens: Number(x.output_tokens),
    })),
  }
}

function rowToAiCall(x: any): AiCallRow {
  return {
    id: String(x.id), createdAt: Number(x.created_at), type: String(x.type), model: String(x.model),
    actorEmail: x.actor_email != null ? String(x.actor_email) : null,
    projectId: x.project_id != null ? String(x.project_id) : null,
    accountId: x.account_id != null ? String(x.account_id) : null,
    feature: x.feature != null ? String(x.feature) : aiFeatureFor(String(x.type)),
    inputTokens: x.input_tokens != null ? Number(x.input_tokens) : null,
    outputTokens: x.output_tokens != null ? Number(x.output_tokens) : null,
    costUsd: x.cost_usd != null ? Number(x.cost_usd) : null,
    ok: Number(x.ok) === 1,
  }
}

export async function opsRecentCalls(limit = 50, offset = 0): Promise<AiCallRow[]> {
  const r = await db!.execute({ sql: `SELECT * FROM ai_calls ORDER BY created_at DESC LIMIT ? OFFSET ?`, args: [limit, offset] })
  return r.rows.map(rowToAiCall)
}

export async function opsTodaySpend(): Promise<number> {
  const r = await db!.execute(
    `SELECT COALESCE(SUM(cost_usd),0) AS cost FROM ai_calls WHERE date(created_at/1000,'unixepoch') = date('now')`)
  return Number((r.rows[0] as any).cost)
}

// ── daily-spend reservation (FIX A: cost-cap race) ──────────────────────────────────────────────
// Atomic per-UTC-day spend gate, modeled on tryConsumeReviewBudget. The pre-existing cap was a
// non-atomic read (opsTodaySpend) + compare + fire-and-forget recordAiCall, so N concurrent LLM
// calls could all pass the check before any spend landed → unbounded overshoot. Here the day's
// reserved total is bumped BEFORE the call by a single conditional upsert, so concurrent callers
// serialize on the row and can never both push reserved_usd past the cap.
//
// Recommended default estimate: DEFAULT_AI_CALL_EST_USD (0.01) — a single screenshot/react or
// reconcile call is empirically ~$0.0014–0.005, so 0.01 is a safe over-estimate that fails closed.
// The caller passes its own per-call-type estimate where known; this is the fallback.
//
// ACCOUNTING CHOICE: today's row is SEEDED from opsTodaySpend (the real spend already recorded in
// ai_calls today) on the first reservation of the day, via the INSERT branch. This means the
// reservation total starts from reality, so a process restart mid-day (which loses in-flight
// reservations) still respects spend that actually happened. The caller therefore only needs to
// gate on tryReserveDailySpend's boolean — no separate max(reserved, actualToday) needed.
export const DEFAULT_AI_CALL_EST_USD = 0.01

// Today's date as a UTC 'YYYY-MM-DD' string (matches date('now') / unixepoch grouping used elsewhere).
function utcDay(): string {
  return new Date().toISOString().slice(0, 10)
}

// Atomically reserve `estUsd` against today's cap. Returns true iff the reservation succeeded, i.e.
// reserved_usd + estUsd <= capUsd AFTER seeding the day from real ai_calls spend. A single
// INSERT … ON CONFLICT DO UPDATE … WHERE statement is the atomic gate (mirrors tryConsumeReviewBudget):
//   • INSERT branch (first call of the day): seed reserved = today's real spend, then the row only
//     materializes the reservation if (seed + estUsd) <= cap — enforced by re-checking below.
//   • UPDATE branch: increment ONLY WHERE reserved_usd + estUsd <= cap, so a near-cap row can't be
//     pushed over by two concurrent callers.
// estUsd<=0 or cap<=0 → deny (fail closed). Caller must NOT make the LLM call when this returns false.
export async function tryReserveDailySpend(estUsd: number, capUsd: number): Promise<boolean> {
  if (!Number.isFinite(estUsd) || estUsd <= 0) return false
  if (!Number.isFinite(capUsd) || capUsd <= 0) return false
  const day = utcDay()
  // Seed today's row from real spend already recorded in ai_calls (idempotent: only the first call
  // of the day inserts; later calls hit the conflict and leave the seed intact).
  const seed = await opsTodaySpend()
  await db!.execute({
    sql: "INSERT INTO daily_ai_spend (day,reserved_usd) VALUES (?,?) ON CONFLICT(day) DO NOTHING",
    args: [day, seed],
  })
  // Atomic conditional increment: succeeds for exactly the callers whose estUsd still fits under cap.
  const r = await db!.execute({
    sql: "UPDATE daily_ai_spend SET reserved_usd = reserved_usd + ? WHERE day=? AND reserved_usd + ? <= ?",
    args: [estUsd, day, estUsd, capUsd],
  })
  return Number(r.rowsAffected) > 0
}

// After the LLM call returns its real cost, adjust today's reservation by (actualUsd - estUsd) so the
// running total tracks reality (a cheap call frees headroom; an expensive one consumes more). Clamped
// at >= 0 so floating-point drift / refunds can never make reserved_usd negative. No-op if no row yet.
export async function reconcileDailySpend(estUsd: number, actualUsd: number): Promise<void> {
  const e = Number.isFinite(estUsd) ? estUsd : 0
  const a = Number.isFinite(actualUsd) ? actualUsd : 0
  const delta = a - e
  if (delta === 0) return
  const day = utcDay()
  await db!.execute({
    sql: "UPDATE daily_ai_spend SET reserved_usd = MAX(0, reserved_usd + ?) WHERE day=?",
    args: [delta, day],
  })
}

// Read today's reserved spend (0 if no row yet) — for the /opsadmin dashboard + tests.
export async function reservedDailySpend(): Promise<number> {
  const r = await db!.execute({ sql: "SELECT reserved_usd FROM daily_ai_spend WHERE day=?", args: [utcDay()] })
  return r.rows.length ? Number((r.rows[0] as any).reserved_usd) : 0
}

// ── free-tool daily sub-cap (KLAVITYKLA-341) ────────────────────────────────────────────────────
// `ai_calls.type` values that count against the free-tool sub-cap. Both the CRO friction tool and
// its QA/bug-check sibling share one bounded slice of the global daily budget — keep this list in
// sync with the `type` passed to chat(...) at the /api/cro/analyze call sites in server.ts.
export const FREETOOL_AI_TYPES = ["cro-analyze", "bugcheck-analyze"] as const

export async function freeToolTodaySpend(): Promise<number> {
  const placeholders = FREETOOL_AI_TYPES.map(() => "?").join(",")
  const r = await db!.execute({
    sql: `SELECT COALESCE(SUM(cost_usd),0) AS cost FROM ai_calls
          WHERE date(created_at/1000,'unixepoch') = date('now') AND type IN (${placeholders})`,
    args: [...FREETOOL_AI_TYPES],
  })
  return Number((r.rows[0] as any).cost)
}

// Same atomic reserve/reconcile shape as tryReserveDailySpend/reconcileDailySpend (see comments
// above), but against the SEPARATE daily_freetool_spend row so a viral free-tool spike can only
// ever consume its own bounded slice (KLAV_FREETOOL_DAILY_CAP_USD) — never the shared global cap
// that paid Sims/AutoSims also draw from. Callers MUST check this BEFORE the global
// tryReserveDailySpend gate (and before making the LLM call) so a denial here never touches the
// global budget either.
export async function tryReserveFreeToolSpend(estUsd: number, capUsd: number): Promise<boolean> {
  if (!Number.isFinite(estUsd) || estUsd <= 0) return false
  if (!Number.isFinite(capUsd) || capUsd <= 0) return false
  const day = utcDay()
  const seed = await freeToolTodaySpend()
  await db!.execute({
    sql: "INSERT INTO daily_freetool_spend (day,reserved_usd) VALUES (?,?) ON CONFLICT(day) DO NOTHING",
    args: [day, seed],
  })
  const r = await db!.execute({
    sql: "UPDATE daily_freetool_spend SET reserved_usd = reserved_usd + ? WHERE day=? AND reserved_usd + ? <= ?",
    args: [estUsd, day, estUsd, capUsd],
  })
  return Number(r.rowsAffected) > 0
}

// Release (or true-up) a free-tool reservation, e.g. back to 0 when the call ultimately failed
// after the reservation succeeded — mirrors reconcileDailySpend.
export async function reconcileFreeToolSpend(estUsd: number, actualUsd: number): Promise<void> {
  const e = Number.isFinite(estUsd) ? estUsd : 0
  const a = Number.isFinite(actualUsd) ? actualUsd : 0
  const delta = a - e
  if (delta === 0) return
  const day = utcDay()
  await db!.execute({
    sql: "UPDATE daily_freetool_spend SET reserved_usd = MAX(0, reserved_usd + ?) WHERE day=?",
    args: [delta, day],
  })
}

// Read today's reserved free-tool spend (0 if no row yet) — for tests + future /opsadmin surfacing.
export async function reservedFreeToolSpend(): Promise<number> {
  const r = await db!.execute({ sql: "SELECT reserved_usd FROM daily_freetool_spend WHERE day=?", args: [utcDay()] })
  return r.rows.length ? Number((r.rows[0] as any).reserved_usd) : 0
}

// ── per-tenant AI budget (KLAVITYKLA-314) ────────────────────────────────────────────────────────
// A tenant's (account's) AI spend today, summed from the real ai_calls ledger. Same UTC-day window
// as the global daily cap (date('now')). Used by lib/tenant-budget.ts to gate a single tenant's AI
// consumption so one account can never exhaust the whole global OPS_DAILY_CAP_USD.
export async function tenantTodaySpend(accountId: string): Promise<number> {
  if (!accountId) return 0
  const r = await db!.execute({
    sql: `SELECT COALESCE(SUM(cost_usd),0) AS cost FROM ai_calls
          WHERE account_id = ? AND date(created_at/1000,'unixepoch') = date('now')`,
    args: [accountId],
  })
  return Number((r.rows[0] as any).cost)
}

// Read an account's explicit daily-budget override (null → account uses the env default).
export async function getTenantBudgetOverride(accountId: string): Promise<number | null> {
  if (!accountId) return null
  const r = await db!.execute({ sql: "SELECT daily_budget_usd FROM tenant_ai_budgets WHERE account_id=?", args: [accountId] })
  if (!r.rows.length) return null
  const v = Number((r.rows[0] as any).daily_budget_usd)
  return Number.isFinite(v) ? v : null
}

// Upsert (or clear, when budgetUsd is null) an account's explicit daily-budget override.
export async function setTenantBudgetOverride(accountId: string, budgetUsd: number | null): Promise<void> {
  if (!accountId) return
  if (budgetUsd == null || !Number.isFinite(budgetUsd) || budgetUsd < 0) {
    await db!.execute({ sql: "DELETE FROM tenant_ai_budgets WHERE account_id=?", args: [accountId] })
    return
  }
  await db!.execute({
    sql: `INSERT INTO tenant_ai_budgets (account_id, daily_budget_usd, updated_at) VALUES (?,?,?)
          ON CONFLICT(account_id) DO UPDATE SET daily_budget_usd=excluded.daily_budget_usd, updated_at=excluded.updated_at`,
    args: [accountId, budgetUsd, Date.now()],
  })
}

// ── model mix (/opsadmin) ── persisted weighted model selection, stored in schema_meta. ──
export async function getModelWeights(): Promise<Record<string, number>> {
  const r = await db!.execute({ sql: "SELECT value FROM schema_meta WHERE key=?", args: ["model_weights"] })
  if (!r.rows.length) return {}
  try {
    const o = JSON.parse(String((r.rows[0] as any).value))
    return o && typeof o === "object" && !Array.isArray(o) ? o : {}
  } catch { return {} }
}
export async function setModelWeights(weights: Record<string, number>): Promise<void> {
  await db!.execute({
    sql: "INSERT INTO schema_meta (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    args: ["model_weights", JSON.stringify(weights)],
  })
}

// ── transcripts / sim_traits / trait_events (P3a provenance) ──
// project_id is the canonical 'proj_'+account id. No live/consent/extension surface here (P3b).

export type TranscriptRow = {
  id: string; projectId: string; title: string | null; rawText: string
  sourceDate: number; speakers: string[] | null; addedBy: string; createdAt: number
  lines: ParsedLine[] | null
}
function rowToTranscript(x: any): TranscriptRow {
  return {
    id: String(x.id), projectId: String(x.project_id),
    title: x.title != null ? String(x.title) : null, rawText: String(x.raw_text),
    sourceDate: Number(x.source_date),
    speakers: x.speakers_json ? JSON.parse(String(x.speakers_json)) : null,
    addedBy: String(x.added_by), createdAt: Number(x.created_at),
    lines: x.lines_json ? JSON.parse(String(x.lines_json)) : null,
  }
}
export type TranscriptInsert = {
  projectId: string; title?: string | null; rawText: string
  sourceDate: number; speakers?: string[] | null; addedBy: string; id?: string
  lines?: ParsedLine[] | null
}
export async function insertTranscript(t: TranscriptInsert): Promise<string> {
  const id = t.id ?? "tr_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO transcripts (id,project_id,title,raw_text,source_date,speakers_json,added_by,created_at,lines_json)
          VALUES (?,?,?,?,?,?,?,?,?)`,
    args: [id, t.projectId, t.title ?? null, t.rawText, t.sourceDate,
           t.speakers != null ? JSON.stringify(t.speakers) : null, t.addedBy, Date.now(),
           t.lines != null ? JSON.stringify(t.lines) : null],
  })
  return id
}
// PENDING TRANSCRIPTS — short-lived preview stash between /api/transcripts/preview and /apply.
export type PendingTranscript = { id: string; projectId: string; payload: any; createdAt: number }

export async function insertPendingTranscript(projectId: string, payload: any): Promise<string> {
  const id = "pt_" + crypto.randomUUID()
  await db!.execute({
    sql: "INSERT INTO pending_transcripts (id,project_id,payload_json,created_at) VALUES (?,?,?,?)",
    args: [id, projectId, JSON.stringify(payload), Date.now()],
  })
  return id
}

export async function getPendingTranscript(projectId: string, id: string): Promise<PendingTranscript | null> {
  const r = await db!.execute({ sql: "SELECT * FROM pending_transcripts WHERE id=? AND project_id=?", args: [id, projectId] })
  if (!r.rows.length) return null
  const x = r.rows[0]
  return { id: String(x.id), projectId: String(x.project_id), payload: JSON.parse(String(x.payload_json)), createdAt: Number(x.created_at) }
}

export async function deletePendingTranscript(id: string): Promise<void> {
  await db!.execute({ sql: "DELETE FROM pending_transcripts WHERE id=?", args: [id] })
}

export async function listTranscripts(projectId: string): Promise<TranscriptRow[]> {
  const r = await db!.execute({ sql: "SELECT * FROM transcripts WHERE project_id=? ORDER BY source_date DESC", args: [projectId] })
  return r.rows.map(rowToTranscript)
}

// Return a single transcript only if it belongs to projectId (parameterized WHERE id=? AND project_id=?).
// Returns null when the transcript does not exist or belongs to a different project.
export async function transcriptById(projectId: string, id: string): Promise<TranscriptRow | null> {
  const r = await db!.execute({ sql: "SELECT * FROM transcripts WHERE id=? AND project_id=?", args: [id, projectId] })
  return r.rows.length ? rowToTranscript(r.rows[0]) : null
}

// Distinct transcripts referenced by the sim's trait_events.transcriptId, excluding the
// "legacy_import" sentinel, joined to the project's transcript rows, newest-first by sourceDate.
// KD-3244: also includes transcripts reconciled against this sim (reconcile_runs) — a transcript
// added from the Sim profile that yields zero trait changes must still show as a source.
export async function sourceTranscriptsForSim(
  simId: string,
  projectId: string,
): Promise<{ id: string; title: string | null; sourceDate: number; addedBy: string }[]> {
  const events = await listTraitEvents(simId)
  const runs = await db!.execute({ sql: "SELECT transcript_id FROM reconcile_runs WHERE sim_id=?", args: [simId] })
  const ids = [...new Set([
    ...events.map((e) => e.transcriptId),
    ...runs.rows.map((r: any) => String(r.transcript_id)),
  ].filter((t): t is string => !!t && t !== "legacy_import"))]
  if (!ids.length) return []
  const byId = new Map((await listTranscripts(projectId)).map((t) => [t.id, t]))
  return ids
    .map((id) => byId.get(id))
    .filter((t): t is TranscriptRow => !!t)
    .map((t) => ({ id: t.id, title: t.title, sourceDate: t.sourceDate, addedBy: t.addedBy }))
    .sort((a, b) => b.sourceDate - a.sourceDate)
}

function rowToTrait(x: any): Trait {
  return {
    id: String(x.id), simId: String(x.sim_id), projectId: String(x.project_id),
    kind: String(x.kind) as TraitKind, text: String(x.text),
    status: String(x.status || "active") as TraitStatus, strength: Number(x.strength ?? 1),
    srcTranscriptId: String(x.src_transcript_id), srcQuote: String(x.src_quote),
    srcQuoteOffset: x.src_quote_offset != null ? Number(x.src_quote_offset) : null,
    srcQuoteTs: x.src_quote_ts != null ? Number(x.src_quote_ts) : null,
    srcVerified: x.src_verified != null ? Number(x.src_verified) === 1 : null,
    srcSpeaker: x.src_speaker != null ? String(x.src_speaker) : null,
    createdAt: Number(x.created_at), updatedAt: Number(x.updated_at),
    area: x.area != null ? String(x.area) : null,
    issueType: x.issue_type != null ? String(x.issue_type) : null,
    priority: (x.priority ?? x.severity) != null ? String(x.priority ?? x.severity) : null,
    scope: x.scope != null ? String(x.scope) : null,
    portability: x.portability != null ? String(x.portability) : null,
  }
}
// Insert a brand-new trait. Accepts a fully-formed Trait (e.g. a TraitWrite{mode:'insert'}.trait).
export async function insertTrait(t: Trait): Promise<string> {
  await db!.execute({
    sql: `INSERT INTO sim_traits (id,sim_id,project_id,kind,text,status,strength,src_transcript_id,src_quote,src_quote_offset,src_quote_ts,src_verified,src_speaker,area,issue_type,priority,scope,portability,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [t.id, t.simId, t.projectId, t.kind, t.text, t.status, t.strength,
           t.srcTranscriptId, t.srcQuote, t.srcQuoteOffset ?? null, t.srcQuoteTs ?? null,
           t.srcVerified == null ? null : (t.srcVerified ? 1 : 0),
           t.srcSpeaker ?? null,
           t.area ?? null, t.issueType ?? null, t.priority ?? null,
           t.scope ?? null, t.portability ?? null, t.createdAt, t.updatedAt],
  })
  return t.id
}
// Update a trait's mutable columns (text/status/strength/provenance/updatedAt + typed fields) — used by reconcile writes.
export async function updateTrait(t: Trait): Promise<void> {
  await db!.execute({
    sql: `UPDATE sim_traits SET kind=?,text=?,status=?,strength=?,src_transcript_id=?,src_quote=?,src_quote_offset=?,src_quote_ts=?,src_verified=?,src_speaker=?,area=?,issue_type=?,priority=?,scope=?,portability=?,updated_at=? WHERE id=?`,
    args: [t.kind, t.text, t.status, t.strength, t.srcTranscriptId, t.srcQuote,
           t.srcQuoteOffset ?? null, t.srcQuoteTs ?? null, t.srcVerified == null ? null : (t.srcVerified ? 1 : 0),
           t.srcSpeaker ?? null,
           t.area ?? null, t.issueType ?? null, t.priority ?? null,
           t.scope ?? null, t.portability ?? null, t.updatedAt, t.id],
  })
}
// FIX B (citation IDOR defense-in-depth): pass projectId to scope the read to a single project —
// adds `AND project_id=?` so a sim_id from another project can never leak its traits. Omitting
// projectId is fully backward-compatible (behaves exactly as before).
export async function listTraits(simId: string, opts: { activeOnly?: boolean; projectId?: string } = {}): Promise<Trait[]> {
  const projClause = opts.projectId ? " AND project_id=?" : ""
  const projArg = opts.projectId ? [opts.projectId] : []
  const r = opts.activeOnly
    ? await db!.execute({ sql: `SELECT * FROM sim_traits WHERE sim_id=? AND status='active'${projClause} ORDER BY created_at ASC`, args: [simId, ...projArg] })
    : await db!.execute({ sql: `SELECT * FROM sim_traits WHERE sim_id=?${projClause} ORDER BY created_at ASC`, args: [simId, ...projArg] })
  return r.rows.map(rowToTrait)
}

// Append a trait_event audit row (append-only — never updated/deleted).
export async function insertTraitEvent(e: TraitEventRow): Promise<string> {
  const id = "tev_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO trait_events (id,trait_id,sim_id,transcript_id,op,before_text,after_text,quote,quote_offset,quote_ts,verified,speaker,source_date,reason,area,issue_type,priority,actor,created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, e.traitId, e.simId, e.transcriptId, e.op, e.beforeText ?? null, e.afterText ?? null,
           e.quote, e.quoteOffset ?? null, e.quoteTs ?? null, e.verified == null ? null : (e.verified ? 1 : 0),
           e.speaker ?? null, e.sourceDate, e.reason ?? null,
           e.area ?? null, e.issueType ?? null, e.priority ?? null, e.actor ?? null, e.createdAt],
  })
  return id
}

// KLA-838 (perf): insert many trait events in ONE batched write instead of awaiting insertTraitEvent()
// serially (one round-trip per event). Used by the transcript-reconcile ingest loop, which emits a
// run of trait_events per Sim. Mints the same "tev_"+uuid ids and writes the same columns/order as
// insertTraitEvent so row content is identical; a no-op for an empty list.
export async function insertTraitEvents(events: TraitEventRow[]): Promise<void> {
  if (!events.length) return
  const stmts = events.map((e) => ({
    sql: `INSERT INTO trait_events (id,trait_id,sim_id,transcript_id,op,before_text,after_text,quote,quote_offset,quote_ts,verified,speaker,source_date,reason,area,issue_type,priority,actor,created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: ["tev_" + crypto.randomUUID(), e.traitId, e.simId, e.transcriptId, e.op, e.beforeText ?? null, e.afterText ?? null,
           e.quote, e.quoteOffset ?? null, e.quoteTs ?? null, e.verified == null ? null : (e.verified ? 1 : 0),
           e.speaker ?? null, e.sourceDate, e.reason ?? null,
           e.area ?? null, e.issueType ?? null, e.priority ?? null, e.actor ?? null, e.createdAt] as any[],
  }))
  await db!.batch(stmts, "write")
}

// Human edit/create/archive of a trait — persists the trait state AND appends a matching
// append-only audit event. The frontend Sim Studio writes go through here so every manual
// change is versioned alongside AI reconcile history.
export async function logTraitEdit(args: {
  op: "manual_create" | "edit" | "manual_archive"
  trait: Trait
  beforeText: string | null
  actor: string
  now: number
}): Promise<void> {
  const { op, trait, beforeText, actor, now } = args
  if (op === "manual_create") await insertTrait(trait)
  else await updateTrait(trait)
  await insertTraitEvent({
    traitId: trait.id, simId: trait.simId, transcriptId: trait.srcTranscriptId,
    op, beforeText, afterText: trait.text, quote: trait.srcQuote, quoteOffset: trait.srcQuoteOffset ?? null,
    speaker: trait.srcSpeaker ?? null, sourceDate: now, reason: "manual:" + op, actor,
    area: trait.area ?? null, issueType: trait.issueType ?? null, priority: trait.priority ?? null,
    createdAt: now,
  })
}

// ── persona_edits: append-only audit of human persona identity edits (Sim Studio). ──
export type PersonaEditRow = { id: string; personaId: string; projectId: string; field: string; beforeVal: string | null; afterVal: string | null; actor: string; createdAt: number }
export async function insertPersonaEdit(e: Omit<PersonaEditRow, "id">): Promise<string> {
  const id = "ped_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO persona_edits (id,persona_id,project_id,field,before_val,after_val,actor,created_at) VALUES (?,?,?,?,?,?,?,?)`,
    args: [id, e.personaId, e.projectId, e.field, e.beforeVal ?? null, e.afterVal ?? null, e.actor, e.createdAt],
  })
  return id
}
export async function listPersonaEdits(personaId: string): Promise<PersonaEditRow[]> {
  const r = await db!.execute({ sql: "SELECT * FROM persona_edits WHERE persona_id=? ORDER BY created_at ASC", args: [personaId] })
  return r.rows.map((x: any) => ({ id: String(x.id), personaId: String(x.persona_id), projectId: String(x.project_id),
    field: String(x.field), beforeVal: x.before_val != null ? String(x.before_val) : null,
    afterVal: x.after_val != null ? String(x.after_val) : null, actor: String(x.actor), createdAt: Number(x.created_at) }))
}

// ── KLA-820: per-project AutoSim instructions (projects.instructions_md) writer + append-only audit. ──
export type ProjectInstructionEditRow = { id: string; projectId: string; beforeVal: string | null; afterVal: string | null; actor: string; createdAt: number }
// Set the project's AutoSim instructions and record one audit row (before/after/actor). Mirrors
// setProjectModalConfig; the caller owns validation (length cap, secret-shape rejection, entitlement).
export async function setProjectInstructions(projectId: string, md: string | null, actor: string): Promise<void> {
  const before = (await db!.execute({ sql: "SELECT instructions_md FROM projects WHERE id=?", args: [projectId] })).rows[0]
  const beforeVal = before && before.instructions_md != null ? String(before.instructions_md) : null
  const afterVal = md && md.trim() ? md : null
  const now = Date.now()
  await db!.execute({ sql: "UPDATE projects SET instructions_md=?, updated_at=? WHERE id=?", args: [afterVal, now, projectId] })
  await db!.execute({
    sql: `INSERT INTO project_instruction_edits (id,project_id,before_val,after_val,actor,created_at) VALUES (?,?,?,?,?,?)`,
    args: ["pie_" + crypto.randomUUID(), projectId, beforeVal, afterVal, actor, now],
  })
}
export async function listProjectInstructionEdits(projectId: string): Promise<ProjectInstructionEditRow[]> {
  const r = await db!.execute({ sql: "SELECT * FROM project_instruction_edits WHERE project_id=? ORDER BY created_at ASC", args: [projectId] })
  return r.rows.map((x: any) => ({ id: String(x.id), projectId: String(x.project_id),
    beforeVal: x.before_val != null ? String(x.before_val) : null, afterVal: x.after_val != null ? String(x.after_val) : null,
    actor: String(x.actor), createdAt: Number(x.created_at) }))
}

function rowToTraitEvent(x: any): TraitEventRow {
  return {
    traitId: String(x.trait_id), simId: String(x.sim_id), transcriptId: String(x.transcript_id),
    op: String(x.op) as TraitEventRow["op"],
    beforeText: x.before_text != null ? String(x.before_text) : null,
    afterText: x.after_text != null ? String(x.after_text) : null,
    quote: String(x.quote), quoteOffset: x.quote_offset != null ? Number(x.quote_offset) : null,
    quoteTs: x.quote_ts != null ? Number(x.quote_ts) : null,
    verified: x.verified != null ? Number(x.verified) === 1 : null,
    speaker: x.speaker != null ? String(x.speaker) : null,
    sourceDate: Number(x.source_date),
    reason: x.reason != null ? String(x.reason) : null,
    createdAt: Number(x.created_at),
    area: x.area != null ? String(x.area) : null,
    issueType: x.issue_type != null ? String(x.issue_type) : null,
    priority: (x.priority ?? x.severity) != null ? String(x.priority ?? x.severity) : null,
    actor: x.actor != null ? String(x.actor) : null,
  }
}

// List trait_events for a sim. Optional { traitId } narrows to a single trait's events (react path
// can fetch one trait's audit chain without a full sim scan).
// FIX B (citation IDOR defense-in-depth): pass projectId to scope events to a single project.
// trait_events has no project_id column, so scoping is enforced via the parent sim_traits row
// (`AND trait_id IN (SELECT id FROM sim_traits WHERE project_id=?)`) — events whose trait belongs
// to another project are excluded. Omitting projectId is fully backward-compatible (unchanged).
export async function listTraitEvents(simId: string, opts: { traitId?: string; projectId?: string } = {}): Promise<TraitEventRow[]> {
  const args: any[] = [simId]
  let sql = "SELECT * FROM trait_events WHERE sim_id=?"
  if (opts.traitId) { sql += " AND trait_id=?"; args.push(opts.traitId) }
  if (opts.projectId) { sql += " AND trait_id IN (SELECT id FROM sim_traits WHERE project_id=?)"; args.push(opts.projectId) }
  sql += " ORDER BY created_at ASC"
  const r = await db!.execute({ sql, args })
  return r.rows.map(rowToTraitEvent)
}

// Return recently contradicted/superseded traits for the reopen feed (RECONCILE_SYS context).
// Ordered newest-first by updated_at; limit defaults to 20.
export type RecentlyResolvedTrait = {
  id: string
  kind: string
  text: string
  area: string | null
  issueType: string | null
  priority: string | null
  status: string
  updatedAt: number
}
export async function getRecentlyResolvedTraits(simId: string, limit = 20): Promise<RecentlyResolvedTrait[]> {
  const r = await db!.execute({
    sql: `SELECT id, kind, text, area, issue_type, COALESCE(priority, severity) AS priority, status, updated_at
          FROM sim_traits WHERE sim_id=? AND status IN ('contradicted','superseded')
          ORDER BY updated_at DESC LIMIT ?`,
    args: [simId, limit],
  })
  return r.rows.map((x: any): RecentlyResolvedTrait => ({
    id: String(x.id),
    kind: String(x.kind),
    text: String(x.text),
    area: x.area != null ? String(x.area) : null,
    issueType: x.issue_type != null ? String(x.issue_type) : null,
    priority: x.priority != null ? String(x.priority) : null,
    status: String(x.status),
    updatedAt: Number(x.updated_at),
  }))
}

// ── reconcile_runs cost-guard cache (§5): skip re-reconciling a (sim,transcript) pair. ──
export async function hasReconcileRun(simId: string, transcriptId: string): Promise<boolean> {
  const r = await db!.execute({ sql: "SELECT 1 FROM reconcile_runs WHERE sim_id=? AND transcript_id=? LIMIT 1", args: [simId, transcriptId] })
  return r.rows.length > 0
}
export async function markReconcileRun(simId: string, transcriptId: string): Promise<void> {
  await db!.execute({
    sql: "INSERT OR IGNORE INTO reconcile_runs (sim_id,transcript_id,created_at) VALUES (?,?,?)",
    args: [simId, transcriptId, Date.now()],
  })
}

// Lazy "legacy import" backfill (§2.4 step 4 semantics, applied at reconcile time so it also covers
// Sims saved after the P2 migration). A Sim created/saved before P3a has a populated `insights_json`
// but ZERO `sim_traits` rows — so the first reconcile could only `add` (no traits to evolve) and
// `rebuildInsightsJson` would then OVERWRITE insights_json with only the freshly-extracted traits,
// silently discarding the Sim's prior insights. This seeds one active trait + a 'create' trait_event
// per existing insight, anchored to a synthetic `legacy_import` transcript id (source_date ≈ the
// persona's created_at, so citations render "(legacy import)"). IDEMPOTENT: only runs when the Sim
// has zero existing traits, so a second call is a no-op. Returns the number of traits seeded.
//
// Accepts BOTH insight shapes seen in the wild:
//  - legacy EXTRACT_SYS / brief shape: { kind, text, quote }
//  - P3a cache shape (insightsFromTraits): { traitId, kind, text, quote, speaker, sourceTranscriptId, strength }
export async function ensureTraitsSeeded(simId: string): Promise<number> {
  // Guard: only seed when there are NO traits at all (any status) — so reinforce/refine evolution
  // is possible afterward and we never double-seed.
  const existing = await listTraits(simId) // all statuses
  if (existing.length) return 0

  const r = await db!.execute({ sql: "SELECT project_id, insights_json, created_at FROM personas WHERE id=?", args: [simId] })
  if (!r.rows.length) return 0
  const row = r.rows[0] as any
  const projectId = String(row.project_id)
  const createdAt = Number(row.created_at) || Date.now()
  let insights: any[] = []
  try { insights = row.insights_json ? JSON.parse(String(row.insights_json)) : [] } catch { insights = [] }
  if (!Array.isArray(insights) || !insights.length) return 0

  const validKinds = new Set(["pain", "want", "love"])
  let seeded = 0
  for (const ins of insights) {
    const kind = String(ins?.kind || "")
    if (!validKinds.has(kind)) continue
    const text = String(ins?.text || ins?.quote || "").trim()
    if (!text) continue
    const quote = String(ins?.quote || ins?.text || "").trim() || text
    const now = Date.now()
    const trait: Trait = {
      id: "trait_" + crypto.randomUUID(),
      simId, projectId, kind: kind as TraitKind, text,
      status: "active", strength: Number(ins?.strength) > 0 ? Number(ins.strength) : 1,
      srcTranscriptId: "legacy_import", srcQuote: quote, srcQuoteOffset: null,
      srcSpeaker: ins?.speaker != null ? String(ins.speaker) : null,
      createdAt, updatedAt: now,
      // Carry v3 finding-altitude/durability from the cached insight onto the seeded trait row.
      area: ins?.area != null ? String(ins.area) : null,
      issueType: ins?.issueType != null ? String(ins.issueType) : null,
      priority: (ins?.priority ?? ins?.severity) != null ? String(ins?.priority ?? ins?.severity) : null,
      scope: ins?.scope != null ? String(ins.scope) : null,
      portability: ins?.portability != null ? String(ins.portability) : null,
    }
    await insertTrait(trait)
    await insertTraitEvent({
      traitId: trait.id, simId, transcriptId: "legacy_import", op: "create",
      beforeText: null, afterText: text, quote, quoteOffset: null,
      speaker: trait.srcSpeaker, sourceDate: createdAt, reason: "legacy import", createdAt: now,
    })
    seeded += 1
  }
  return seeded
}

// Recompute a persona's insights_json read cache from its ACTIVE sim_traits and persist it.
// Keeps insights_json as the denormalized cache the dashboard/studio render from. Returns the cache.
// DEFENSIVE no-op: if the active-trait set is empty while insights_json is currently non-empty, do
// NOT overwrite — a zero-trait rebuild must never silently wipe a Sim's prior insights (C1 guard).
export async function rebuildInsightsJson(simId: string) {
  const active = await listTraits(simId, { activeOnly: true })
  const insights = insightsFromTraits(active)
  if (!insights.length) {
    const cur = await db!.execute({ sql: "SELECT insights_json FROM personas WHERE id=?", args: [simId] })
    const curJson = cur.rows.length ? (cur.rows[0] as any).insights_json : null
    let curArr: any[] = []
    try { curArr = curJson ? JSON.parse(String(curJson)) : [] } catch { curArr = [] }
    if (Array.isArray(curArr) && curArr.length) return curArr // keep existing — don't wipe
  }
  await db!.execute({
    sql: "UPDATE personas SET insights_json=?, updated_at=? WHERE id=?",
    args: [JSON.stringify(insights), Date.now(), simId],
  })
  return insights
}

// ── monitored_urls / consent / review budget / extension tokens (P3b live activation) ──
// project_id is the canonical 'proj_'+account id. Patterns are prefix/glob ONLY (no regex).

export type MonitoredUrlRow = { id: string; projectId: string; urlPattern: string; enabled: boolean; createdAt: number }
function rowToMonitoredUrl(x: any): MonitoredUrlRow {
  return { id: String(x.id), projectId: String(x.project_id), urlPattern: String(x.url_pattern), enabled: Number(x.enabled) === 1, createdAt: Number(x.created_at) }
}
// All patterns for a project (admin view). enabledOnly → only rows the extension should act on.
export async function listMonitoredUrls(projectId: string, opts: { enabledOnly?: boolean } = {}): Promise<MonitoredUrlRow[]> {
  const r = opts.enabledOnly
    ? await db!.execute({ sql: "SELECT * FROM monitored_urls WHERE project_id=? AND enabled=1 ORDER BY created_at ASC", args: [projectId] })
    : await db!.execute({ sql: "SELECT * FROM monitored_urls WHERE project_id=? ORDER BY created_at ASC", args: [projectId] })
  return r.rows.map(rowToMonitoredUrl)
}
// Add (or re-enable) a pattern. Idempotent via UNIQUE(project_id,url_pattern). Returns the row id.
export async function addMonitoredUrl(projectId: string, urlPattern: string, enabled = true): Promise<string> {
  const id = "mon_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO monitored_urls (id,project_id,url_pattern,enabled,created_at) VALUES (?,?,?,?,?)
          ON CONFLICT(project_id,url_pattern) DO UPDATE SET enabled=excluded.enabled`,
    args: [id, projectId, urlPattern, enabled ? 1 : 0, Date.now()],
  })
  const r = await db!.execute({ sql: "SELECT id FROM monitored_urls WHERE project_id=? AND url_pattern=?", args: [projectId, urlPattern] })
  return r.rows.length ? String((r.rows[0] as any).id) : id
}
export async function setMonitoredUrlEnabled(projectId: string, id: string, enabled: boolean): Promise<void> {
  await db!.execute({ sql: "UPDATE monitored_urls SET enabled=? WHERE project_id=? AND id=?", args: [enabled ? 1 : 0, projectId, id] })
}
// Edit a pattern in place. UNIQUE(project_id,url_pattern) means renaming onto an existing
// pattern throws a constraint error — the caller surfaces that as a friendly message.
export async function setMonitoredUrlPattern(projectId: string, id: string, urlPattern: string): Promise<void> {
  await db!.execute({ sql: "UPDATE monitored_urls SET url_pattern=? WHERE project_id=? AND id=?", args: [urlPattern, projectId, id] })
}
export async function removeMonitoredUrl(projectId: string, id: string): Promise<void> {
  await db!.execute({ sql: "DELETE FROM monitored_urls WHERE project_id=? AND id=?", args: [projectId, id] })
}

// matchMonitored: prefix/glob ONLY (NO regex). A pattern matches `url` on host+path when, after
// normalizing both (strip scheme, query, fragment, trailing slash), the url starts with the pattern's
// literal prefix — with '*' acting as a wildcard for any run of characters. Examples:
//   'app.example.com/billing'   matches 'https://app.example.com/billing/invoices?x=1'
//   'app.example.com/*/settings' matches 'app.example.com/team/settings'
// Returns the matched MonitoredUrlRow (first enabled match) or null.
function normForMatch(u: string): string {
  let s = String(u || "").trim()
  s = s.replace(/^https?:\/\//i, "")          // strip scheme
  s = s.replace(/[?#].*$/, "")                // strip query + fragment (path-only, §5)
  s = s.replace(/\/+$/, "")                   // strip trailing slash(es)
  return s.toLowerCase()
}
function globToRegExp(pattern: string): RegExp {
  // Escape everything except '*', which becomes '.*'. Anchored at start (prefix match), open at end.
  // Bound the input and collapse runs of '*' so a pathological pattern can't build a regex with
  // many overlapping '.*' groups (catastrophic-backtracking / ReDoS hardening — OWASP A05).
  const safe = String(pattern || "").slice(0, 512).replace(/\*{2,}/g, "*")
  const esc = safe.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")
  return new RegExp("^" + esc)
}
export function patternMatchesUrl(pattern: string, url: string): boolean {
  const p = normForMatch(pattern)
  const u = normForMatch(url)
  if (!p) return false
  if (!p.includes("*")) return u === p || u.startsWith(p + "/")  // prefix on a path boundary
  return globToRegExp(p).test(u)
}
export async function matchMonitored(projectId: string, url: string): Promise<MonitoredUrlRow | null> {
  const rows = await listMonitoredUrls(projectId, { enabledOnly: true })
  for (const row of rows) if (patternMatchesUrl(row.urlPattern, url)) return row
  return null
}

// KLA-838 (perf): fetch the ENABLED monitored-URL patterns for many projects in ONE query instead of
// one listMonitoredUrls() per project. Callers that previously walked every accessible project calling
// matchMonitored()/listMonitoredUrls() per project (extensionProjectConfig, the passive auto-resolve
// loops in /api/sim/review + /api/sim/request-resume + /api/extension/match) collapse their O(N-projects)
// DB fan-out to a single round-trip, then do the prefix/glob match in memory via patternMatchesUrl().
// Returns a Map projectId -> ordered (created_at ASC) pattern list; projects with no enabled patterns
// are absent (callers default to []). Preserves per-project pattern ordering (== listMonitoredUrls).
export async function listEnabledMonitoredUrlPatternsForProjects(projectIds: string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>()
  if (!projectIds.length) return out
  const placeholders = projectIds.map(() => "?").join(",")
  const r = await db!.execute({
    sql: `SELECT project_id, url_pattern FROM monitored_urls
          WHERE enabled=1 AND project_id IN (${placeholders})
          ORDER BY created_at ASC`,
    args: projectIds,
  })
  for (const row of r.rows) {
    const pid = String((row as any).project_id)
    const arr = out.get(pid) || []
    arr.push(String((row as any).url_pattern))
    out.set(pid, arr)
  }
  return out
}

export function hostOfPattern(pattern: string): string {
  return String(pattern || "").trim()
    .replace(/^https?:\/\//i, "")
    .replace(/[?#].*$/, "")
    .split("/")[0]
    .replace(/\*+$/, "")
    .toLowerCase()
}

export async function originAllowedForProject(projectId: string, origin: string): Promise<boolean> {
  let host = ""
  try { host = new URL(origin).host.toLowerCase() } catch { return false }
  if (!host) return false
  const rows = await listMonitoredUrls(projectId, { enabledOnly: true })
  return rows.some(r => hostOfPattern(r.urlPattern) === host)
}

// ── monitoring consent (per-member-per-project) ──
export type ConsentRow = { projectId: string; email: string; status: string; grantedAt: number | null; updatedAt: number }
export async function getConsent(projectId: string, email: string): Promise<ConsentRow | null> {
  const r = await db!.execute({ sql: "SELECT * FROM monitoring_consent WHERE project_id=? AND email=?", args: [projectId, email] })
  if (!r.rows.length) return null
  const x = r.rows[0] as any
  return { projectId: String(x.project_id), email: String(x.email), status: String(x.status), grantedAt: x.granted_at != null ? Number(x.granted_at) : null, updatedAt: Number(x.updated_at) }
}
// Upsert consent status. granted_at is stamped the first time status becomes 'granted' and preserved after.
export async function setConsent(projectId: string, email: string, status: 'granted' | 'paused' | 'revoked'): Promise<void> {
  const now = Date.now()
  const existing = await getConsent(projectId, email)
  const grantedAt = status === "granted" ? (existing?.grantedAt ?? now) : (existing?.grantedAt ?? null)
  await db!.execute({
    sql: `INSERT INTO monitoring_consent (id,project_id,email,status,granted_at,updated_at) VALUES (?,?,?,?,?,?)
          ON CONFLICT(project_id,email) DO UPDATE SET status=excluded.status, granted_at=excluded.granted_at, updated_at=excluded.updated_at`,
    args: ["con_" + projectId + "_" + email, projectId, email, status, grantedAt, now],
  })
}

// ── project review_mode (user/admin pause) ──
export async function getReviewMode(projectId: string): Promise<string | null> {
  const r = await db!.execute({ sql: "SELECT review_mode FROM projects WHERE id=?", args: [projectId] })
  return r.rows.length ? String((r.rows[0] as any).review_mode) : null
}
export async function setReviewMode(projectId: string, mode: 'auto' | 'ready' | 'paused'): Promise<void> {
  await db!.execute({ sql: "UPDATE projects SET review_mode=?, updated_at=? WHERE id=?", args: [mode, Date.now(), projectId] })
}

// tryConsumeReviewBudget: ATOMIC per-project-per-day budget cap (§5). Returns true iff it incremented
// the day's count to a value <= budget (i.e. the caller is allowed to spend one review); false when the
// day is already at/over budget. The UPDATE … WHERE count<budget is the atomic gate: only one writer can
// take the row from (budget-1)→budget. budget<=0 always denies. Row is lazily created at count=0 first.
export async function tryConsumeReviewBudget(projectId: string, day: string, budget: number): Promise<boolean> {
  if (!Number.isFinite(budget) || budget <= 0) return false
  await db!.execute({
    sql: "INSERT INTO review_counts (project_id,day,count) VALUES (?,?,0) ON CONFLICT(project_id,day) DO NOTHING",
    args: [projectId, day],
  })
  const r = await db!.execute({
    sql: "UPDATE review_counts SET count=count+1 WHERE project_id=? AND day=? AND count<?",
    args: [projectId, day, budget],
  })
  return Number(r.rowsAffected) > 0
}
// Read the current day's consumed count (0 if no row yet).
export async function reviewBudgetUsed(projectId: string, day: string): Promise<number> {
  const r = await db!.execute({ sql: "SELECT count FROM review_counts WHERE project_id=? AND day=?", args: [projectId, day] })
  return r.rows.length ? Number((r.rows[0] as any).count) : 0
}

// ── extension tokens (dedicated narrow-scope Bearer, R5 pre-req) ──
// Issue (or rotate) a token bound to email (+optional project). Replaces reusing the raw session id.
export async function issueExtensionToken(email: string, projectId?: string | null, ttlMs?: number | null): Promise<string> {
  // E1: return the RAW token to the caller (the extension/widget holds it as its Bearer), but persist
  // only sha256hex(token) so a DB read can't be replayed as a credential.
  const token = "ext_" + crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "")
  const now = Date.now()
  const expiresAt = ttlMs && ttlMs > 0 ? now + ttlMs : null
  await db!.execute({
    sql: "INSERT INTO extension_tokens (token,email,project_id,created_at,expires_at,revoked) VALUES (?,?,?,?,?,0)",
    args: [sha256hex(token), email, projectId ?? null, now, expiresAt],
  })
  return token
}
// Resolve a dedicated extension token → email, honoring revoked + expiry. Returns null if not an ext token.
// Resolve a Bearer extension token to its owner AND the project it is bound to (null = account-wide).
// Widget tokens (minted via /api/widget/token) carry a project_id and MUST be constrained to it (F5);
// the extension's own token is account-wide (project_id null).
export async function getExtensionTokenInfo(token: string): Promise<{ email: string; projectId: string | null; accountId: string | null; kind: "ext" | "ci" | "kma" | "other" } | null> {
  // E1: look up by hash. Dual-read migration fallback to the raw value keeps tokens minted before E1
  // working until they expire/are revoked. REMOVE the raw fallback once all pre-E1 tokens have aged out.
  let r = await db!.execute({ sql: "SELECT email, project_id, account_id, expires_at, revoked FROM extension_tokens WHERE token=?", args: [sha256hex(token)] })
  if (!r.rows.length) r = await db!.execute({ sql: "SELECT email, project_id, account_id, expires_at, revoked FROM extension_tokens WHERE token=?", args: [token] })
  if (!r.rows.length) return null
  const x = r.rows[0] as any
  if (Number(x.revoked) === 1) return null
  if (x.expires_at != null && Number(x.expires_at) < Date.now()) return null
  // #534 hardening (Codex re-review): expose the token KIND (derived from the minting prefix) so callers
  // can tell a user/extension token (ext_) apart from a machine-to-machine CI walk-trigger token (kci_)
  // or an ACCOUNT-scoped management token (kma_). All live in extension_tokens, but each surface accepts
  // only its own kind (only ext_ authenticates feedback/board-write; only kma_ the management API).
  const kind: "ext" | "ci" | "kma" | "other" = token.startsWith("ext_") ? "ext" : token.startsWith("kci_") ? "ci" : token.startsWith("kma_") ? "kma" : "other"
  // Best-effort last-used stamp for the Settings management UI. Fire-and-forget (never awaited, never
  // blocks/errors the request) — a leaked/expired token has already been short-circuited above, so we
  // only touch valid tokens. Update by hash (+ legacy plaintext) so it works during the E1 dual-read window.
  try { void db!.execute({ sql: "UPDATE extension_tokens SET last_used_at=? WHERE token=? OR token=?", args: [Date.now(), sha256hex(token), token] }).catch(() => {}) } catch { /* never block auth */ }
  return { email: String(x.email), projectId: x.project_id != null ? String(x.project_id) : null, accountId: x.account_id != null ? String(x.account_id) : null, kind }
}
export async function getExtensionTokenEmail(token: string): Promise<string | null> {
  return (await getExtensionTokenInfo(token))?.email ?? null
}
export async function revokeExtensionToken(token: string): Promise<void> {
  // Revoke both the hashed row (E1) and any legacy plaintext row during the dual-read migration window.
  await db!.execute({ sql: "UPDATE extension_tokens SET revoked=1 WHERE token=? OR token=?", args: [sha256hex(token), token] })
}

// ── CI tokens (KLA-90) — machine-to-machine, project-bound Bearer tokens with kci_ prefix.
// Stored in extension_tokens (same security guarantees: sha256hex-hashed, revocable, expiry-aware).
// Distinct from extension tokens by prefix so callers can tell them apart without a DB round-trip.
export async function issueCIToken(email: string, projectId: string): Promise<string> {
  const token = "kci_" + crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "")
  await db!.execute({
    sql: "INSERT INTO extension_tokens (token,email,project_id,created_at,expires_at,revoked) VALUES (?,?,?,?,?,0)",
    args: [sha256hex(token), email, projectId, Date.now(), null],
  })
  return token
}

// ── Managed CI tokens (wip/ci-token-settings) — the Settings "API tokens" card ──
// issueCITokenNamed mints a kci_ token AND records the management metadata (id/name/token_prefix/kind)
// alongside the hash. Only the hash is stored for the token itself → the plaintext is returned ONCE and
// can NEVER be recovered (copy-once UI). Returns the opaque id + full token + display prefix.
export type CITokenMeta = { id: string; name: string; prefix: string; createdAt: number; lastUsedAt: number | null; revoked: boolean }
export async function issueCITokenNamed(email: string, projectId: string, name: string): Promise<{ id: string; token: string; prefix: string }> {
  const token = "kci_" + crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "")
  const id = "cit_" + crypto.randomUUID().replace(/-/g, "")
  const prefix = token.slice(0, 10) // e.g. "kci_ab12cd" — display only, NOT the secret
  const label = (name || "").trim().slice(0, 80) || "CI token"
  await db!.execute({
    sql: "INSERT INTO extension_tokens (token,email,project_id,created_at,expires_at,revoked,id,name,token_prefix,kind) VALUES (?,?,?,?,?,0,?,?,?,?)",
    args: [sha256hex(token), email, projectId, Date.now(), null, id, label, prefix, "ci"],
  })
  return { id, token, prefix }
}

// listCITokens — metadata ONLY for the management UI. NEVER selects token (the hash) — so a leaked list
// response can't be replayed. Scoped to one project; only rows minted via the management UI (id present,
// kind='ci' / kci_ prefix). Revoked tokens are still listed (shown struck-through) so the user has a record.
export async function listCITokens(projectId: string): Promise<CITokenMeta[]> {
  const r = await db!.execute({
    sql: "SELECT id, name, token_prefix, created_at, last_used_at, revoked FROM extension_tokens WHERE project_id=? AND id IS NOT NULL AND (kind='ci' OR token_prefix LIKE 'kci_%') ORDER BY created_at DESC",
    args: [projectId],
  })
  return r.rows.map((x: any) => ({
    id: String(x.id),
    name: x.name != null ? String(x.name) : "CI token",
    prefix: x.token_prefix != null ? String(x.token_prefix) : "kci_…",
    createdAt: Number(x.created_at),
    lastUsedAt: x.last_used_at != null ? Number(x.last_used_at) : null,
    revoked: Number(x.revoked) === 1,
  }))
}

// revokeCITokenById — revoke a managed CI token by its opaque id, STRICTLY scoped to the path project.
// The project_id predicate is the IDOR guard: a token id belonging to another project can never be revoked
// through this project's path (the UPDATE simply matches zero rows → returns false → caller 404s). Returns
// true only when a row in THIS project was actually flipped to revoked.
export async function revokeCITokenById(projectId: string, id: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE extension_tokens SET revoked=1 WHERE id=? AND project_id=?",
    args: [id, projectId],
  })
  return (r.rowsAffected ?? 0) > 0
}

// ── Management API tokens (kma_) — ACCOUNT-scoped, machine-to-machine Bearer tokens for the
// management REST API (/api/v1/projects, /api/v1/members) and the mcp-admin surface. Mirror the CI
// token fns exactly (same sha256hex hash storage, copy-once plaintext, id/name/token_prefix metadata),
// but bound to an ACCOUNT (account_id) instead of a single project — project_id stays NULL. A kma_ token
// can create/list projects and invite members across its whole account; it can NOT be replayed on the
// project-scoped /mcp or /api/v1/tickets surfaces (those require a kci_ project token). ──
export type MgmtTokenMeta = { id: string; name: string; prefix: string; createdAt: number; lastUsedAt: number | null; revoked: boolean }
export async function issueManagementTokenNamed(email: string, accountId: string, name: string): Promise<{ id: string; token: string; prefix: string }> {
  const token = "kma_" + crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "")
  const id = "kmt_" + crypto.randomUUID().replace(/-/g, "")
  const prefix = token.slice(0, 10) // e.g. "kma_ab12cd" — display only, NOT the secret
  const label = (name || "").trim().slice(0, 80) || "Management token"
  await db!.execute({
    sql: "INSERT INTO extension_tokens (token,email,project_id,account_id,created_at,expires_at,revoked,id,name,token_prefix,kind) VALUES (?,?,?,?,?,?,0,?,?,?,?)",
    args: [sha256hex(token), email, null, accountId, Date.now(), null, id, label, prefix, "kma"],
  })
  return { id, token, prefix }
}

// listManagementTokens — metadata ONLY (never the hash) for the account management UI. Scoped to one
// account; only rows minted via this UI (id present, kind='kma' / kma_ prefix). Revoked rows still shown.
export async function listManagementTokens(accountId: string): Promise<MgmtTokenMeta[]> {
  const r = await db!.execute({
    sql: "SELECT id, name, token_prefix, created_at, last_used_at, revoked FROM extension_tokens WHERE account_id=? AND id IS NOT NULL AND (kind='kma' OR token_prefix LIKE 'kma_%') ORDER BY created_at DESC",
    args: [accountId],
  })
  return r.rows.map((x: any) => ({
    id: String(x.id),
    name: x.name != null ? String(x.name) : "Management token",
    prefix: x.token_prefix != null ? String(x.token_prefix) : "kma_…",
    createdAt: Number(x.created_at),
    lastUsedAt: x.last_used_at != null ? Number(x.last_used_at) : null,
    revoked: Number(x.revoked) === 1,
  }))
}

// revokeManagementTokenById — revoke by opaque id, STRICTLY scoped to the account. The account_id
// predicate is the IDOR guard: a token id belonging to another account matches zero rows → false → 404.
export async function revokeManagementTokenById(accountId: string, id: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE extension_tokens SET revoked=1 WHERE id=? AND account_id=?",
    args: [id, accountId],
  })
  return (r.rowsAffected ?? 0) > 0
}

// listProjectsForAccount — every project in ONE account (the management API's account-scoped list).
// Distinct from listProjects(email), which fans across all of a user's accounts + explicit memberships.
export async function listProjectsForAccount(accountId: string): Promise<ProjectRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM projects WHERE account_id=? ORDER BY created_at ASC",
    args: [accountId],
  })
  return r.rows.map(rowToProject)
}

// accountMembersRaw — account roster with the RAW account_role (owner|admin|member) for the management
// GET /api/v1/members surface (membersOf() maps to legacy admin|user; the management API keeps the
// native role vocabulary so an integration can tell an owner from an admin).
export async function accountMembersRaw(accountId: string): Promise<Array<{ email: string; role: string }>> {
  const r = await db!.execute({ sql: "SELECT email, account_role FROM account_members WHERE account_id=? ORDER BY created_at ASC", args: [accountId] })
  return r.rows.map((x: any) => ({ email: String(x.email), role: String(x.account_role) }))
}

// ── /api/sim/review guardrail ordering (§5, binding) ──
// PURE decision function: given the already-resolved state for one review attempt, return the FIRST
// failing gate (or { ok:true } if all pass). Kept pure + side-effect-free so the ordering is unit-testable
// without mocking HTTP/AI/S3. The endpoint resolves each input via the async helpers above, in this order,
// and short-circuits on the first block — so an off-allowlist URL is NEVER captured/reviewed (gate d), and
// no vision/screenshot work happens until every gate passes.
//
// Gate order (each a hard gate):
//   a. auth        — caller authenticated + has project access            → 401 'unauthorized'
//   b. paused      — admin pause (review_mode==='paused') OR user pause
//                    (consent 'paused'|'revoked')                          → 423 'paused' / 'userPaused'
//   c. consent     — consent must be 'granted' (else needs first capture)  → 412 'needsConsent'
//   d. allowlist   — url matches an enabled monitored pattern (ALLOWLIST
//                    ONLY — never review off-allowlist)                    → 403 'offAllowlist'
//   e. dedupe      — (sim,urlPath,domSig) already reviewed                 → 200 'alreadyReviewed'
//   f. budget      — per-project daily atomic cap not exhausted            → 429 'budgetExhausted'
export type ReviewGateInput = {
  authed: boolean
  reviewMode: string | null            // project's review_mode ('auto'|'ready'|'paused')
  consentStatus: string | null         // caller's monitoring_consent status ('granted'|'paused'|'revoked'|null)
  allowlistMatch: boolean              // url matched an ENABLED monitored pattern
  alreadyReviewed: boolean             // (sim,urlPath,domSig) dedupe hit
  budgetConsumed: boolean              // tryConsumeReviewBudget succeeded (a slot was taken)
  adhoc?: boolean                      // explicit user-initiated "Analyze this page" — bypasses passive gates
}
export type ReviewGateResult = { ok: true } | { ok: false; reason: string; status: number; message: string }
export function reviewGate(i: ReviewGateInput): ReviewGateResult {
  if (!i.authed) return { ok: false, reason: "unauthorized", status: 401, message: "Sign in to continue." }
  // Ad-hoc "Analyze this page" is an explicit, user-initiated one-shot review. It bypasses the passive-
  // monitoring gates (admin/user pause, consent, allowlist, dedupe) — the extension's per-domain confirm
  // covers consent — but the daily budget cost guard (gate f) still applies.
  if (i.adhoc) {
    if (!i.budgetConsumed) return { ok: false, reason: "budgetExhausted", status: 429, message: "The project's daily review budget is exhausted; reviews were auto-paused." }
    return { ok: true }
  }
  if (i.reviewMode === "paused") return { ok: false, reason: "paused", status: 423, message: "Reviews are paused for this project by an admin." }
  if (i.consentStatus === "paused" || i.consentStatus === "revoked") return { ok: false, reason: "userPaused", status: 423, message: "You have paused Sim reviews. Resume to continue." }
  if (i.consentStatus !== "granted") return { ok: false, reason: "needsConsent", status: 412, message: "Consent is required before Sims can review pages you visit." }
  if (!i.allowlistMatch) return { ok: false, reason: "offAllowlist", status: 403, message: "This URL is not on the project's monitored allowlist." }
  if (i.alreadyReviewed) return { ok: false, reason: "alreadyReviewed", status: 200, message: "This page was already reviewed." }
  if (!i.budgetConsumed) return { ok: false, reason: "budgetExhausted", status: 429, message: "The project's daily review budget is exhausted; reviews were auto-paused." }
  return { ok: true }
}

// Stable dedupe key for a single review: (sim_id, normalized url path, dom signature). Promotes the
// existing `klav_dev_react_*` hash pattern — a page isn't re-reviewed for the same Sim until its DOM
// signature changes. domSig is the caller-supplied content hash ('' when absent → path-level dedupe).
export function reviewDedupeKey(simId: string, urlPath: string, domSig: string | null | undefined): string {
  return `${simId}|${(urlPath || "").replace(/\/+$/, "").toLowerCase()}|${domSig || ""}`
}

// UTC day string (YYYY-MM-DD) for the per-project budget counter row.
export function reviewDay(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10)
}

// ── Connectors + ticket_exports (Task 1: cloud tickets + connectors) ──

export type ConnectorType = "webhook" | "plane" | "github" | "jira" | "linear"
// KLA-551: one entry in a connector's persistent "needs mapping" queue.
export type ConnectorPendingMapping = {
  field: "state" | "label"
  requested_name: string
  first_seen: number
  count: number
  sample_finding_id: string | null
}
export type ConnectorRow = {
  id: string
  projectId: string
  type: ConnectorType
  name: string
  config: Record<string, string>  // secret fields still encrypted — callers decrypt before use
  autoCopy: boolean
  enabled: boolean
  createdAt: number
  createdBy: string | null
  // KLA-551 (connector export failsafe): unresolved state/label names awaiting a permanent human fix,
  // and a flag the dashboard surfaces when a connector has started defaulting.
  pendingMappings: ConnectorPendingMapping[]
  needsAttention: boolean
}
export type TicketExportRow = {
  id: string
  feedbackId: string
  projectId: string
  connectorId: string
  type: string
  externalKey: string | null
  externalUrl: string | null
  status: "ok" | "failed"
  error: string | null
  createdAt: number
  createdBy: string | null
}

function rowToConnector(x: any): ConnectorRow {
  let config: Record<string, string> = {}
  try { config = x.config ? JSON.parse(String(x.config)) : {} } catch { config = {} }
  let pendingMappings: ConnectorPendingMapping[] = []
  try {
    const p = x.pending_mappings ? JSON.parse(String(x.pending_mappings)) : []
    if (Array.isArray(p)) pendingMappings = p
  } catch { pendingMappings = [] }
  return {
    id: String(x.id),
    projectId: String(x.project_id),
    type: String(x.type) as ConnectorType,
    name: String(x.name),
    config,
    autoCopy: Number(x.auto_copy) === 1,
    enabled: Number(x.enabled) === 1,
    createdAt: Number(x.created_at),
    createdBy: x.created_by != null ? String(x.created_by) : null,
    pendingMappings,
    needsAttention: Number(x.needs_attention) === 1,
  }
}

function rowToTicketExport(x: any): TicketExportRow {
  return {
    id: String(x.id),
    feedbackId: String(x.feedback_id),
    projectId: String(x.project_id),
    connectorId: String(x.connector_id),
    type: String(x.type),
    externalKey: x.external_key != null ? String(x.external_key) : null,
    externalUrl: x.external_url != null ? String(x.external_url) : null,
    status: String(x.status) as "ok" | "failed",
    error: x.error != null ? String(x.error) : null,
    createdAt: Number(x.created_at),
    createdBy: x.created_by != null ? String(x.created_by) : null,
  }
}

// config secrets are stored encrypted (callers encrypt before calling create/update).
// listConnectors does NOT decrypt.
export async function listConnectors(projectId: string): Promise<ConnectorRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM connectors WHERE project_id=? ORDER BY created_at ASC",
    args: [projectId],
  })
  return r.rows.map(rowToConnector)
}

export async function getConnectorById(projectId: string, id: string): Promise<ConnectorRow | null> {
  const r = await db!.execute({
    sql: "SELECT * FROM connectors WHERE project_id=? AND id=?",
    args: [projectId, id],
  })
  return r.rows.length ? rowToConnector(r.rows[0]) : null
}

export async function createConnector(
  projectId: string,
  c: { type: ConnectorType; name: string; config: Record<string, string>; autoCopy: boolean; createdBy: string | null }
): Promise<string> {
  const id = "conn_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO connectors (id,project_id,type,name,config,auto_copy,enabled,created_at,created_by)
          VALUES (?,?,?,?,?,?,?,?,?)`,
    args: [id, projectId, c.type, c.name, JSON.stringify(c.config), c.autoCopy ? 1 : 0, 1, Date.now(), c.createdBy ?? null],
  })
  return id
}

export async function updateConnector(
  projectId: string,
  id: string,
  patch: Partial<{ name: string; config: Record<string, string>; autoCopy: boolean; enabled: boolean }>
): Promise<void> {
  const sets: string[] = []
  const args: any[] = []
  if (patch.name !== undefined) { sets.push("name=?"); args.push(patch.name) }
  if (patch.config !== undefined) { sets.push("config=?"); args.push(JSON.stringify(patch.config)) }
  if (patch.autoCopy !== undefined) { sets.push("auto_copy=?"); args.push(patch.autoCopy ? 1 : 0) }
  if (patch.enabled !== undefined) { sets.push("enabled=?"); args.push(patch.enabled ? 1 : 0) }
  if (!sets.length) return
  args.push(projectId, id)
  await db!.execute({ sql: `UPDATE connectors SET ${sets.join(",")} WHERE project_id=? AND id=?`, args })
}

export async function removeConnector(projectId: string, id: string): Promise<void> {
  await db!.execute({ sql: "DELETE FROM connectors WHERE project_id=? AND id=?", args: [projectId, id] })
}

// Only connectors that are both enabled=1 AND auto_copy=1.
export async function listAutoCopyConnectors(projectId: string): Promise<ConnectorRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM connectors WHERE project_id=? AND enabled=1 AND auto_copy=1 ORDER BY created_at ASC",
    args: [projectId],
  })
  return r.rows.map(rowToConnector)
}

// Persist a heartbeat event into the connector's existing config JSON column.
// No schema migration needed — heartbeat fields are stored as "_last_*" keys inside config.
// Fire-and-forget: callers should void this call; a DB failure is non-fatal.
// `event.kind`    — "outbound" (we pushed a ticket) or "inbound" (we received a webhook)
// `event.success` — true = record last_outbound_at or last_inbound_at; false = record last_error
// `event.error`   — error message on failure (ignored when success=true)
export async function touchConnectorHeartbeat(
  connectorId: string,
  event: { kind: "outbound" | "inbound"; success: boolean; error?: string },
): Promise<void> {
  // Inline import to avoid a circular dependency chain: db.ts → connectors/ → db.ts.
  // Using a dynamic import here so the module graph stays acyclic at compile time.
  const { applyHeartbeat } = await import("./connectors/health")
  const r = await db!.execute({
    sql: "SELECT config FROM connectors WHERE id=?",
    args: [connectorId],
  })
  if (!r.rows.length) return
  let existing: Record<string, string> = {}
  try { existing = JSON.parse(String((r.rows[0] as any).config || "{}")) } catch { existing = {} }
  const updated = applyHeartbeat(existing, event)
  await db!.execute({
    sql: "UPDATE connectors SET config=? WHERE id=?",
    args: [JSON.stringify(updated), connectorId],
  })
}

// KLA-551 (connector export failsafe): merge one or more unresolved state/label names into the
// connector's persistent pending_mappings queue and raise its needs_attention flag. Deduped on
// (field, requested_name); an existing entry has its count bumped. Returns `{firstEver}` = true when
// the connector had ZERO pending mappings before this call, so the caller can fire a one-time alert
// the first time a connector starts defaulting. Fire-and-forget-safe: never throws into the caller.
export async function recordConnectorPendingMappings(
  connectorId: string,
  entries: { field: "state" | "label"; requested_name: string }[],
  sampleFindingId: string | null,
): Promise<{ firstEver: boolean; connector: ConnectorRow | null }> {
  const { mergePendingMapping } = await import("./connectors/mapping-failsafe")
  const r = await db!.execute({ sql: "SELECT * FROM connectors WHERE id=?", args: [connectorId] })
  if (!r.rows.length) return { firstEver: false, connector: null }
  const row = rowToConnector(r.rows[0])
  const hadNone = (row.pendingMappings?.length ?? 0) === 0
  let list = row.pendingMappings ?? []
  for (const e of entries) list = mergePendingMapping(list, e, sampleFindingId)
  await db!.execute({
    sql: "UPDATE connectors SET pending_mappings=?, needs_attention=1 WHERE id=?",
    args: [JSON.stringify(list), connectorId],
  })
  const updated = await db!.execute({ sql: "SELECT * FROM connectors WHERE id=?", args: [connectorId] })
  return { firstEver: hadNone && entries.length > 0, connector: updated.rows.length ? rowToConnector(updated.rows[0]) : null }
}

// KLA-551: remove a resolved entry from the pending queue (called when an admin saves a permanent
// mapping). Clears the needs_attention flag when the queue becomes empty. Project-scoped for safety.
export async function clearConnectorPendingMapping(
  projectId: string,
  connectorId: string,
  field: "state" | "label",
  requestedName: string,
): Promise<ConnectorPendingMapping[]> {
  const { removePendingMapping } = await import("./connectors/mapping-failsafe")
  const r = await db!.execute({
    sql: "SELECT * FROM connectors WHERE project_id=? AND id=?",
    args: [projectId, connectorId],
  })
  if (!r.rows.length) return []
  const row = rowToConnector(r.rows[0])
  const list = removePendingMapping(row.pendingMappings ?? [], field, requestedName)
  await db!.execute({
    sql: "UPDATE connectors SET pending_mappings=?, needs_attention=? WHERE project_id=? AND id=?",
    args: [JSON.stringify(list), list.length ? 1 : 0, projectId, connectorId],
  })
  return list
}

// ── KLA-551: export outbox (no silent loss) ──────────────────────────────────────────────────────
export type ExportOutboxRow = {
  id: string
  feedbackId: string
  projectId: string
  connectorId: string
  type: string
  // KLA-577: 'in_flight' = a marker written BEFORE createIssue so a crash between the tracker call and
  // the ticket_exports write is detectable (a stale in_flight row is reconciled, never blindly re-filed).
  // 'paused' = the connector is merely DISABLED (not deleted) — kept out of the due-scan but retryable
  // once re-enabled. 'needs_review' = an ambiguous in_flight we could not reconcile automatically.
  status: "pending" | "in_flight" | "paused" | "done" | "dead" | "needs_review"
  attempts: number
  lastError: string | null
  nextAttemptAt: number
  createdBy: string | null
  createdAt: number
  updatedAt: number
}
function rowToExportOutbox(x: any): ExportOutboxRow {
  return {
    id: String(x.id),
    feedbackId: String(x.feedback_id),
    projectId: String(x.project_id),
    connectorId: String(x.connector_id),
    type: String(x.type),
    status: String(x.status) as ExportOutboxRow["status"],
    attempts: Number(x.attempts) || 0,
    lastError: x.last_error != null ? String(x.last_error) : null,
    nextAttemptAt: Number(x.next_attempt_at) || 0,
    createdBy: x.created_by != null ? String(x.created_by) : null,
    createdAt: Number(x.created_at) || 0,
    updatedAt: Number(x.updated_at) || 0,
  }
}

// Enqueue a failed export for retry. Idempotent per (feedback, connector) while a row is still
// pending — a repeated failure just re-arms the existing row rather than piling up duplicates.
export async function enqueueExportOutbox(x: {
  feedbackId: string; projectId: string; connectorId: string; type: string;
  error?: string | null; createdBy?: string | null; nextAttemptAt?: number;
}): Promise<string> {
  const now = Date.now()
  const nextAt = x.nextAttemptAt ?? now + 60_000
  const existing = await db!.execute({
    sql: "SELECT id FROM export_outbox WHERE feedback_id=? AND connector_id=? AND status='pending' LIMIT 1",
    args: [x.feedbackId, x.connectorId],
  })
  if (existing.rows.length) {
    const id = String((existing.rows[0] as any).id)
    await db!.execute({
      sql: "UPDATE export_outbox SET last_error=?, next_attempt_at=?, updated_at=? WHERE id=?",
      args: [x.error ?? null, nextAt, now, id],
    })
    return id
  }
  const id = "outbox_" + crypto.randomUUID()
  try {
    await db!.execute({
      sql: `INSERT INTO export_outbox (id,feedback_id,project_id,connector_id,type,status,attempts,last_error,next_attempt_at,created_by,created_at,updated_at)
            VALUES (?,?,?,?,?,'pending',0,?,?,?,?,?)`,
      args: [id, x.feedbackId, x.projectId, x.connectorId, x.type, x.error ?? null, nextAt, x.createdBy ?? null, now, now],
    })
    return id
  } catch (e: any) {
    // Lost an INSERT race to a concurrent enqueue of the same (feedback,connector) pending row (blocked
    // by the export_outbox_pending_uniq partial index). Don't drop the retry — re-fetch the winner and
    // re-arm it, matching the idempotent existing-row branch above. Re-throw only if there's no winner.
    const raced = await db!.execute({
      sql: "SELECT id FROM export_outbox WHERE feedback_id=? AND connector_id=? AND status='pending' LIMIT 1",
      args: [x.feedbackId, x.connectorId],
    })
    if (raced.rows.length) {
      const winner = String((raced.rows[0] as any).id)
      await db!.execute({
        sql: "UPDATE export_outbox SET last_error=?, next_attempt_at=?, updated_at=? WHERE id=?",
        args: [x.error ?? null, nextAt, now, winner],
      })
      return winner
    }
    throw e
  }
}

// List due pending outbox rows (next_attempt_at <= now), oldest first, for the retry sweep.
export async function listDueExportOutbox(limit = 25, now = Date.now()): Promise<ExportOutboxRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM export_outbox WHERE status='pending' AND next_attempt_at<=? ORDER BY next_attempt_at ASC LIMIT ?",
    args: [now, limit],
  })
  return r.rows.map(rowToExportOutbox)
}

// All outbox rows for a project (VISIBLE surface — pending + dead), newest first.
export async function listExportOutboxForProject(projectId: string): Promise<ExportOutboxRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM export_outbox WHERE project_id=? AND status!='done' ORDER BY created_at DESC",
    args: [projectId],
  })
  return r.rows.map(rowToExportOutbox)
}

export async function markExportOutboxDone(id: string): Promise<void> {
  await db!.execute({ sql: "UPDATE export_outbox SET status='done', updated_at=? WHERE id=?", args: [Date.now(), id] })
}

// Record a failed retry attempt: bump attempts, store the error, and either re-arm with backoff or
// mark 'dead' once max attempts is reached (kept visible so a human still sees the finding).
export async function bumpExportOutboxAttempt(
  id: string, error: string | null, opts: { maxAttempts?: number; now?: number } = {},
): Promise<ExportOutboxRow | null> {
  const maxAttempts = opts.maxAttempts ?? 6
  const now = opts.now ?? Date.now()
  const r = await db!.execute({ sql: "SELECT * FROM export_outbox WHERE id=?", args: [id] })
  if (!r.rows.length) return null
  const row = rowToExportOutbox(r.rows[0])
  const attempts = row.attempts + 1
  const dead = attempts >= maxAttempts
  // Exponential backoff capped at 6h: 2^attempts minutes.
  const backoffMs = Math.min(6 * 60 * 60 * 1000, Math.pow(2, attempts) * 60_000)
  await db!.execute({
    sql: "UPDATE export_outbox SET attempts=?, last_error=?, status=?, next_attempt_at=?, updated_at=? WHERE id=?",
    args: [attempts, error, dead ? "dead" : "pending", now + backoffMs, now, id],
  })
  const updated = await db!.execute({ sql: "SELECT * FROM export_outbox WHERE id=?", args: [id] })
  return updated.rows.length ? rowToExportOutbox(updated.rows[0]) : null
}

// ── KLA-577: correctness helpers (never double-file; don't drop retries on a disabled connector) ──

// Claim a pending row for an in-flight createIssue. Writes a DURABLE 'in_flight' marker (stamping
// updated_at) BEFORE the tracker call, so a crash between createIssue and addTicketExport leaves a
// detectable row rather than a still-'pending' one that the next sweep re-files blindly. Guarded on
// status='pending' so it can't clobber a row another writer already claimed. Returns true if claimed.
export async function markExportOutboxInFlight(id: string, now = Date.now()): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE export_outbox SET status='in_flight', updated_at=? WHERE id=? AND status='pending'",
    args: [now, id],
  })
  return (r.rowsAffected ?? 0) > 0
}

// Stale in_flight rows: claimed for an export that never resolved (process crashed mid-flight, or a
// still-running export that is well past any reasonable duration). Older-than-grace by updated_at.
export async function listStaleInFlightExportOutbox(graceMs = 120_000, now = Date.now()): Promise<ExportOutboxRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM export_outbox WHERE status='in_flight' AND updated_at<=? ORDER BY updated_at ASC LIMIT 25",
    args: [now - graceMs],
  })
  return r.rows.map(rowToExportOutbox)
}

// Park an ambiguous in_flight row for a human: we cannot prove whether the tracker issue was created,
// so we refuse to auto-re-file. Stays VISIBLE (status!='done') on the project outbox surface.
export async function markExportOutboxNeedsReview(id: string, error: string | null, now = Date.now()): Promise<void> {
  await db!.execute({
    sql: "UPDATE export_outbox SET status='needs_review', last_error=?, updated_at=? WHERE id=?",
    args: [error, now, id],
  })
}

// Reset an in_flight row back to pending so the next sweep retries it (used when reconciliation shows
// nothing was filed — e.g. a prior successful export is absent AND the row was re-armed by a caller).
export async function requeueExportOutbox(id: string, now = Date.now()): Promise<void> {
  await db!.execute({
    sql: "UPDATE export_outbox SET status='pending', next_attempt_at=?, updated_at=? WHERE id=?",
    args: [now, now, id],
  })
}

// Connector merely DISABLED (not deleted): park the row as 'paused' instead of marking it done. It
// stays visible and is excluded from the due-scan, so it stops hot-looping until the connector is
// re-enabled (resumePausedExportOutbox re-arms it). Never touches attempts — a pause is not a failure.
export async function pauseExportOutbox(id: string, error: string | null = null, now = Date.now()): Promise<void> {
  await db!.execute({
    sql: "UPDATE export_outbox SET status='paused', last_error=COALESCE(?, last_error), updated_at=? WHERE id=? AND status IN ('pending','in_flight')",
    args: [error, now, id],
  })
}

// Re-arm every paused row for a connector back to pending + immediately due. Called when a connector is
// re-enabled so its queued exports resume without waiting for anything else. Returns how many resumed.
export async function resumePausedExportOutbox(connectorId: string, now = Date.now()): Promise<number> {
  if (!connectorId) return 0
  const r = await db!.execute({
    sql: "UPDATE export_outbox SET status='pending', next_attempt_at=?, updated_at=? WHERE connector_id=? AND status='paused'",
    args: [now, now, connectorId],
  })
  return r.rowsAffected ?? 0
}

// KLA-739 (C2-5): SQL fragment that advances updated_at STRICTLY beyond EVERY timestamp the OG cache
// version keys on — the card version is MAX(updated_at, last_seen_at, created_at) — AND beyond `now-1`.
// So any card-visible edit busts the OG key even under a frozen/rolled-back clock, a same-ms write, OR a
// dominant last_seen_at (recurrence). Callers place exactly ONE `now` (ms) bound arg at this position.
const MONOTONIC_UPDATED_AT_SQL = "MAX(COALESCE(updated_at,0),COALESCE(last_seen_at,0),COALESCE(created_at,0),?-1)+1"

// Update feedback management columns. Always sets updated_at. Returns true if a row was updated
// (i.e. the feedback belongs to the given project), false if no rows matched (cross-project guard).
export async function updateFeedbackMeta(
  projectId: string,
  feedbackId: string,
  meta: Partial<{ status: string; assignee: string | null; notes: string | null; priority: string | null; observation: string | null }>
): Promise<boolean> {
  // KLA-780 round-3 (Muse C3-6, checklist L): a triage/meta edit targeting a MERGED (hidden) row would
  // apply to a row no board shows. Redirect the edit to the live survivor so status/priority/notes land
  // on the ticket that's actually displayed.
  feedbackId = await resolveLiveRoot(projectId, feedbackId)
  const now = Date.now()
  // C2-5: monotonic beyond all key timestamps (a frozen-clock PATCH must still bust the OG card).
  const sets: string[] = ["updated_at=" + MONOTONIC_UPDATED_AT_SQL]
  const args: any[] = [now]
  if (meta.status !== undefined) {
    sets.push("status=?"); args.push(meta.status)
    if (meta.status === "done") { sets.push("resolved_at=?"); args.push(now) }
  }
  if ("assignee" in meta) { sets.push("assignee=?"); args.push(meta.assignee ?? null) }
  if ("notes" in meta) { sets.push("notes=?"); args.push(meta.notes ?? null) }
  if ("priority" in meta) { sets.push("priority=?"); args.push(meta.priority ?? null) }
  // #653: editable ticket description — persists into the `observation` column (the reporter's body).
  if ("observation" in meta) { sets.push("observation=?"); args.push(meta.observation ?? null) }
  args.push(projectId, feedbackId)
  const r = await db!.execute({
    sql: `UPDATE feedback SET ${sets.join(",")} WHERE project_id=? AND id=?`,
    args,
  })
  if (Number(r.rowsAffected) > 0) {
    // KD-3082: a Sim Report that is ACCEPTED (moved out of new/dismissed onto the Tickets board) takes the next Tickets number
    // here — the single choke point every accept path (ticket page, bulk, triage, MCP) goes through.
    if (meta.status !== undefined && !SIM_PRE_ACCEPT_STATUSES.has(meta.status)) {
      await assignTicketSeqOnAccept(projectId, feedbackId).catch((e: any) => console.warn("accept ticket number skipped:", e?.message || e))
    }
    invalidateDashboardCache(projectId) // #722 (P2.2): status/priority triage edit
  }
  return Number(r.rowsAffected) > 0
}

// Fetch a single feedback row scoped to a project. Returns null if not found in this project.
// Maps to camelCase including the new status/assignee/notes/updatedAt columns.
export async function feedbackById(projectId: string, id: string): Promise<any | null> {
  const r = await db!.execute({
    sql: "SELECT * FROM feedback WHERE project_id=? AND id=?",
    args: [projectId, id],
  })
  return r.rows.length ? feedbackRowToDetail(r.rows[0]) : null
}
// KD-3279: the row by id alone, in one round trip. NOT access-checked: the caller must check row.projectId before using it.
export async function feedbackByIdUnchecked(id: string): Promise<any | null> {
  const r = await db!.execute({ sql: "SELECT * FROM feedback WHERE id=?", args: [id] })
  return r.rows.length ? feedbackRowToDetail(r.rows[0]) : null
}
function feedbackRowToDetail(x: any) {
  return {
    id: String(x.id),
    projectId: String(x.project_id),
    simId: x.sim_id != null ? String(x.sim_id) : null,
    actorEmail: x.actor_email != null ? String(x.actor_email) : null,
    urlHost: x.url_host != null ? String(x.url_host) : null,
    urlPath: x.url_path != null ? String(x.url_path) : null,
    sourceReferrer: x.source_referrer != null ? String(x.source_referrer) : null,
    // KLAVITYKLA-440: server-captured ingest provenance (client IP + page URL + geo/company).
    reportIp: x.report_ip != null ? String(x.report_ip) : null,
    reportUrl: x.report_url != null ? String(x.report_url) : null,
    reportGeo: safeJsonParse(x.report_geo_json),
    // KLAVITYKLA-441: resolved auto-labels (null on older rows / unmatched reports).
    reportEnv: x.report_env != null ? String(x.report_env) : null,
    reportOrg: x.report_org != null ? String(x.report_org) : null,
    reportServer: x.report_server != null ? String(x.report_server) : null,
    pageUrl: x.url_path != null ? String(x.url_path) : null,
    observation: x.observation != null ? String(x.observation) : null,
    sentiment: x.sentiment != null ? String(x.sentiment) : null,
    priority: (x.priority ?? x.severity) != null ? String(x.priority ?? x.severity) : null,
    screenshotId: x.screenshot_id != null ? String(x.screenshot_id) : null,
    // JTBD 3.13: expose the Sim's cited traits + source quote so triage actions (e.g. dismiss-with-reason)
    // can teach the originating trait. Additive — existing callers ignore these.
    citedTraitIds: safeJsonParse(x.cited_trait_ids_json),
    sourceQuote: x.source_quote != null ? String(x.source_quote) : null,
    planeIssueKey: x.plane_issue_key != null ? String(x.plane_issue_key) : null,
    planeIssueUrl: x.plane_issue_url != null ? String(x.plane_issue_url) : null,
    status: x.status != null ? String(x.status) : "open",
    assignee: x.assignee != null ? String(x.assignee) : null,
    notes: x.notes != null ? String(x.notes) : null,
    updatedAt: x.updated_at != null ? Number(x.updated_at) : null,
    resolvedAt: x.resolved_at != null ? Number(x.resolved_at) : null,
    createdAt: Number(x.created_at),
    issueKey: x.issue_key != null ? String(x.issue_key) : null,
    recurrenceCount: Number(x.recurrence_count ?? 1),
    recurrenceDatesJson: x.recurrence_dates_json != null ? String(x.recurrence_dates_json) : null,
    lastSeenAt: x.last_seen_at != null ? Number(x.last_seen_at) : null,
    clientContext: x.client_context_json != null ? safeJsonParse(x.client_context_json) : null,
    contactEmail: x.contact_email != null ? String(x.contact_email) : null,
    seqNum: x.seq_num != null ? Number(x.seq_num) : null,
    simSeqNum: x.sim_seq_num != null ? Number(x.sim_seq_num) : null, // KD-1074: Sim Report number (<KEY>-SIM-<n>)
    // Connector field mapping task 1: report kind chosen at submit ("bug" | "feature" | null on
    // older/manual rows). Exposed both camelCase (this API's convention) and snake_case
    // (feedbackToTicketPayload / raw-row callers reference fb.report_type directly).
    reportType: x.report_type != null ? String(x.report_type) : null,
    report_type: x.report_type != null ? String(x.report_type) : null,
    // KLA-173 source tag (widget/sim/manual/…) — surfaced in the shared-ticket teaser pills.
    source: x.source != null ? String(x.source) : null,
    // PX4 #411: explicit Title (feedbackToTicketPayload prefers it over the observation first-line auto-title).
    title: x.title != null ? String(x.title) : null,
    // #543 straggler (Codex re-review): expose the parsed suggested bug so effectiveTicketTitle /
    // feedbackToTicketPayload can resolve `suggestedBug.title` (the resolver's 2nd choice) instead of
    // falling straight through to the observation. Additive — existing callers ignore it.
    suggestedBug: safeJsonParse(x.suggested_bug_json),
    // PX4 #425: non-image file attachments — parsed JSON array of { key, filename, contentType, size }.
    attachments: safeJsonParse(x.attachments_json),
    // 2nd+ report screenshots (ids into the screenshots ledger); [] on single-shot / older rows.
    extraScreenshotIds: (() => { const v = safeJsonParse(x.extra_screenshots_json); return Array.isArray(v) ? v.map(String) : [] })(),
    // KLAVITYKLA-438 "Record me": video recordings — parsed JSON array of
    // { id, key, contentType, bytes, durationMs, w, h, screenOnly }. `id` is the Phase 2 transcript ref.
    recordings: safeJsonParse(x.recordings_json),
    // PX4 #439/#428: reporter identity + captured browser/app info (null on older/anonymous rows). Consumed
    // by feedbackToTicketPayload to attribute the exported ticket.
    reporter: safeJsonParse(x.reporter_json),
    clientInfo: safeJsonParse(x.client_info_json),
    // KLA-603: server-side "AI summary from walkthrough" (see ai_walkthrough_json column). Null when the
    // report had no transcribed video or the description was already substantial. Additive.
    aiWalkthrough: safeJsonParse(x.ai_walkthrough_json),
    // KLA-780: survivor id this row was merged into (null on normal rows). Lets a viewer redirect a
    // merged ticket's permalink to its survivor, and lets the merge helper detect an already-merged row.
    mergedInto: x.merged_into != null ? String(x.merged_into) : null,
  }
}

// KLA-603: store the server-side "AI summary from walkthrough" JSON blob (post-transcription enrichment).
// ADDITIVE — this is a dedicated column and NEVER touches the reporter's observation. Overwrites any prior
// walkthrough summary for the row (the enrichment pass is idempotent per report). Best-effort caller.
export async function setFeedbackWalkthroughSummary(
  feedbackId: string,
  projectId: string,
  walkthrough: { text: string; draft?: any; source?: string; at?: number },
): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE feedback SET ai_walkthrough_json=? WHERE id=? AND project_id=? AND (ai_walkthrough_json IS NULL OR ai_walkthrough_json='')",
    args: [JSON.stringify(walkthrough), feedbackId, projectId],
  })
  return Number(r.rowsAffected) > 0
}

// KLA-603: append extracted video KEY FRAMES (and any other synthesized evidence) to a report's
// attachments_json array. Reuses the SAME { key, filename, contentType, size } descriptor shape #425 uses,
// so each frame flows to the external tracker natively AND surfaces (presigned) in the dashboard/report read
// for free. Extra fields on a descriptor (e.g. `keyframe: true`, `atMs`) are preserved. Idempotent-ish: it
// APPENDS, so the caller must only run once per report (the enrichment pass does). Best-effort caller.
export async function appendFeedbackAttachments(
  feedbackId: string,
  projectId: string,
  newAttachments: Array<Record<string, any>>,
): Promise<boolean> {
  if (!Array.isArray(newAttachments) || !newAttachments.length) return false
  // KD-193: this used to read the list, push, and write the WHOLE list back — two overlapping uploads (or an upload racing the
  // video-enrich keyframes) could each read the same list and the later write silently dropped the other's attachments.
  // Now a compare-and-swap: the write only lands if the column still holds exactly what we read; otherwise re-read and retry.
  // Attachments already present (same storage `key`) are skipped, so a retried/duplicated call never double-adds.
  for (let attempt = 0; attempt < 40; attempt++) {
    if (attempt > 0) await new Promise((res) => setTimeout(res, Math.random() * Math.min(attempt, 10) * 3))   // jittered backoff so contenders spread out
    const r = await db!.execute({
      sql: "SELECT attachments_json FROM feedback WHERE id=? AND project_id=?",
      args: [feedbackId, projectId],
    })
    const row = r.rows[0] as any
    if (!row) return false
    const raw: string | null = row.attachments_json == null ? null : String(row.attachments_json)
    let atts: any[] = []
    if (raw != null) {
      try { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) atts = parsed } catch { atts = [] }
    }
    const have = new Set(atts.map((a: any) => (a && a.key) ? String(a.key) : "").filter(Boolean))
    const fresh = newAttachments.filter((a: any) => !(a && a.key && have.has(String(a.key))))
    if (!fresh.length) return true
    const u = await db!.execute({
      sql: "UPDATE feedback SET attachments_json=? WHERE id=? AND project_id=? AND attachments_json IS ?",
      args: [JSON.stringify([...atts, ...fresh]), feedbackId, projectId, raw],
    })
    if (Number(u.rowsAffected || 0) > 0) return true
    // someone else changed the list between our read and write → loop and merge onto the new value
  }
  return false
}

// Idempotent-submission repair: append recordings (descriptors keyed by their stable `id`) to a ticket's recordings_json. Same
// compare-and-swap discipline as appendFeedbackAttachments; a recording whose id is already present is skipped, so a repeated repair
// never double-adds.
export async function appendFeedbackRecordings(feedbackId: string, projectId: string, newRecs: Array<Record<string, any>>): Promise<boolean> {
  if (!Array.isArray(newRecs) || !newRecs.length) return false
  for (let attempt = 0; attempt < 40; attempt++) {
    if (attempt > 0) await new Promise((res) => setTimeout(res, Math.random() * Math.min(attempt, 10) * 3))
    const r = await db!.execute({ sql: "SELECT recordings_json FROM feedback WHERE id=? AND project_id=?", args: [feedbackId, projectId] })
    const row = r.rows[0] as any
    if (!row) return false
    const raw: string | null = row.recordings_json == null ? null : String(row.recordings_json)
    let recs: any[] = []
    if (raw != null) { try { const p = JSON.parse(raw); if (Array.isArray(p)) recs = p } catch { recs = [] } }
    const have = new Set(recs.map((x: any) => (x && x.id) ? String(x.id) : "").filter(Boolean))
    const fresh = newRecs.filter((x: any) => !(x && x.id && have.has(String(x.id))))
    if (!fresh.length) return true
    const u = await db!.execute({
      sql: "UPDATE feedback SET recordings_json=? WHERE id=? AND project_id=? AND recordings_json IS ?",
      args: [JSON.stringify([...recs, ...fresh]), feedbackId, projectId, raw],
    })
    if (Number(u.rowsAffected || 0) > 0) return true
  }
  return false
}

// KD-193: remove ONE attachment (by its storage key) from a ticket. Same compare-and-swap discipline as the append above, so a
// removal racing an upload / another removal never resurrects or drops the wrong entries. Returns the removed entry (the caller
// deletes the stored object) or { ok:false } when the ticket or the attachment isn't there.
export async function removeFeedbackAttachment(feedbackId: string, projectId: string, key: string): Promise<{ ok: boolean; removed?: Record<string, any> }> {
  if (!key) return { ok: false }
  for (let attempt = 0; attempt < 40; attempt++) {
    if (attempt > 0) await new Promise((res) => setTimeout(res, Math.random() * Math.min(attempt, 10) * 3))
    const r = await db!.execute({ sql: "SELECT attachments_json FROM feedback WHERE id=? AND project_id=?", args: [feedbackId, projectId] })
    const row = r.rows[0] as any
    if (!row) return { ok: false }
    const raw: string | null = row.attachments_json == null ? null : String(row.attachments_json)
    let atts: any[] = []
    if (raw != null) { try { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) atts = parsed } catch { atts = [] } }
    const hit = atts.find((a: any) => a && String(a.key) === key)
    if (!hit) return { ok: false }
    const u = await db!.execute({
      sql: "UPDATE feedback SET attachments_json=? WHERE id=? AND project_id=? AND attachments_json IS ?",
      args: [JSON.stringify(atts.filter((a: any) => a !== hit)), feedbackId, projectId, raw],
    })
    if (Number(u.rowsAffected || 0) > 0) return { ok: true, removed: hit }
  }
  return { ok: false }
}
// Does any OTHER ticket still reference this stored object? Merging tickets copies attachment entries by key, so two rows can
// point at one object — deleting it would break the other. Underscore / percent in the key only widen the LIKE, so at worst we
// keep an orphan object and never delete a shared one.
export async function attachmentKeyReferencedElsewhere(key: string, exceptFeedbackId: string): Promise<boolean> {
  const like = "%\"key\":" + JSON.stringify(key) + "%"
  const r = await db!.execute({
    sql: "SELECT 1 AS x FROM feedback WHERE id<>? AND attachments_json LIKE ? LIMIT 1",
    args: [exceptFeedbackId, like],
  })
  if (r.rows.length > 0) return true
  // KD-217: a stored file may also be attached to a comment (a deleted comment's rows are already gone when this runs).
  const c = await db!.execute({ sql: "SELECT 1 AS x FROM ticket_comments WHERE attachments_json LIKE ? LIMIT 1", args: [like] })
  return c.rows.length > 0
}

// KD-214: detach a ticket's own report screenshot (feedback.screenshot_id). Compare-and-swap on the screenshot id, so a stale
// page can never clear a different screenshot. The screenshot's annotation markup belongs to it and goes too. The stored object
// and the screenshots row are NOT touched here — the caller purges them only if nothing else references the image.
export async function detachFeedbackScreenshot(feedbackId: string, projectId: string, screenshotId: string): Promise<boolean> {
  if (!screenshotId) return false
  const u = await db!.execute({
    sql: "UPDATE feedback SET screenshot_id=NULL, annotations_json=NULL WHERE id=? AND project_id=? AND screenshot_id=?",
    args: [feedbackId, projectId, screenshotId],
  })
  return Number(u.rowsAffected || 0) > 0
}
// Link the 2nd+ report screenshots to their ticket (see extra_screenshots_json). Ids are already ledgered.
export async function setFeedbackExtraScreenshots(feedbackId: string, projectId: string, screenshotIds: string[]): Promise<void> {
  const ids = [...new Set(screenshotIds.map(String).filter(Boolean))]
  if (!ids.length) return
  await db!.execute({
    sql: "UPDATE feedback SET extra_screenshots_json=? WHERE id=? AND project_id=?",
    args: [JSON.stringify(ids), feedbackId, projectId],
  })
}
// KD-214: does anything OTHER than this ticket still use the screenshot? Merging copies the screenshot id onto the surviving
// ticket / occurrence rows and attachment entries, so two tickets can point at one stored image. Any hit means "keep the file".
export async function screenshotReferencedElsewhere(screenshotId: string, exceptFeedbackId: string): Promise<boolean> {
  const checks: Array<{ sql: string; args: any[] }> = [
    { sql: "SELECT 1 AS x FROM feedback WHERE id<>? AND (screenshot_id=? OR attachments_json LIKE ?) LIMIT 1", args: [exceptFeedbackId, screenshotId, "%\"screenshotId\":" + JSON.stringify(screenshotId) + "%"] },
    { sql: "SELECT 1 AS x FROM feedback_occurrences WHERE feedback_id<>? AND screenshot_id=? LIMIT 1", args: [exceptFeedbackId, screenshotId] },
    { sql: "SELECT 1 AS x FROM sim_runs WHERE screenshot_id=? LIMIT 1", args: [screenshotId] },
    { sql: "SELECT 1 AS x FROM activity_events WHERE screenshot_id=? AND (feedback_id IS NULL OR feedback_id<>?) LIMIT 1", args: [screenshotId, exceptFeedbackId] },
  ]
  for (const c of checks) {
    const r = await db!.execute(c)
    if (r.rows.length > 0) return true
  }
  return false
}

// QA mode (team-gated per-page bug view): the reports/tickets whose captured page matches a given
// URL, project-scoped. Matches on the SAME url_host + url_path a report stores at ingest (#440
// captures these via `new URL(pageUrl)` → { host, pathname }, query/fragment already stripped). The
// caller passes the already-normalised host (lowercased) plus a small set of equivalent path
// candidates (raw, trailing-slash-stripped, and the +"/" variant) so "/app" and "/app/" collapse to
// one page. Host compared case-insensitively (hosts are case-insensitive; new URL lowercases them
// anyway). Returns the raw-ish columns the QA route needs; the route maps them to the client shape,
// signs the screenshot link, and computes the counts summary. Newest report first.
export type PageBugRow = {
  id: string; seqNum: number | null; simSeqNum: number | null; title: string | null; observation: string | null
  status: string; priority: string | null; severity: string | null
  actorEmail: string | null; contactEmail: string | null
  screenshotId: string | null; urlHost: string | null; urlPath: string | null
  reportUrl: string | null; annotations: any; createdAt: number
}
export async function feedbackByPageUrl(
  projectId: string, host: string, pathCandidates: string[],
): Promise<PageBugRow[]> {
  // Case-insensitive on BOTH host and path: a report filed on "/Dashboard" must be found when the
  // per-page view / QA overlay browses "/dashboard". We lowercase the candidate paths here and compare
  // against lower(url_path) below (SQLite's default IN comparison is case-SENSITIVE, which silently
  // dropped mixed-case matches and showed a false "no bugs on this page").
  const cands = Array.from(
    new Set(pathCandidates.filter((p) => p != null && p !== "").map((p) => p.toLowerCase())),
  )
  if (!cands.length) return []
  const placeholders = cands.map(() => "?").join(",")
  const r = await db!.execute({
    sql: `SELECT id, seq_num, sim_seq_num, title, observation, status, priority, severity, actor_email,
                 contact_email, screenshot_id, url_host, url_path, report_url, annotations_json, created_at
          FROM feedback
          WHERE project_id=? AND lower(url_host)=lower(?) AND lower(url_path) IN (${placeholders})
            AND merged_into IS NULL
          ORDER BY created_at DESC`,
    args: [projectId, host, ...cands],
  })
  return r.rows.map((x: any) => ({
    id: String(x.id),
    seqNum: x.seq_num != null ? Number(x.seq_num) : null,
    simSeqNum: x.sim_seq_num != null ? Number(x.sim_seq_num) : null, // KD-1074: Sim Report number (<KEY>-SIM-<n>)
    title: x.title != null ? String(x.title) : null,
    observation: x.observation != null ? String(x.observation) : null,
    status: x.status != null ? String(x.status) : "open",
    priority: x.priority != null ? String(x.priority) : null,
    severity: x.severity != null ? String(x.severity) : null,
    actorEmail: x.actor_email != null ? String(x.actor_email) : null,
    contactEmail: x.contact_email != null ? String(x.contact_email) : null,
    screenshotId: x.screenshot_id != null ? String(x.screenshot_id) : null,
    urlHost: x.url_host != null ? String(x.url_host) : null,
    urlPath: x.url_path != null ? String(x.url_path) : null,
    reportUrl: x.report_url != null ? String(x.report_url) : null,
    annotations: safeJsonParse(x.annotations_json),
    createdAt: Number(x.created_at),
  }))
}

// Dashboard "Bugs by page" picker: the distinct pages that have at least one report, newest-active
// first, each with a report count. Powers GET /api/projects/:id/reported-pages so a teammate who
// doesn't use the QA overlay can pick a page from a list instead of typing a URL. Read-only; the
// route that calls this is team-gated by projectAccess exactly like every other dashboard read.
export type ReportedPageRow = { urlHost: string | null; urlPath: string | null; count: number; lastAt: number }
export async function distinctReportedPages(projectId: string, limit = 200): Promise<ReportedPageRow[]> {
  const r = await db!.execute({
    sql: `SELECT url_host, url_path, COUNT(*) AS n, MAX(created_at) AS last_at
          FROM feedback
          WHERE project_id=? AND url_host IS NOT NULL AND url_host<>''
            AND merged_into IS NULL
          GROUP BY lower(url_host), url_path
          ORDER BY last_at DESC
          LIMIT ?`,
    args: [projectId, Math.max(1, Math.min(500, limit))],
  })
  return r.rows.map((x: any) => ({
    urlHost: x.url_host != null ? String(x.url_host) : null,
    urlPath: x.url_path != null ? String(x.url_path) : null,
    count: Number(x.n) || 0,
    lastAt: Number(x.last_at) || 0,
  }))
}

// KLAVITYKLA-214 (JTBD 1.3): resolve a PUBLIC report reference to the minimal, anonymous-safe status
// facts for the no-login /r/:ref status page. Accepts either the full "fb_<uuid>" id OR the shortened
// human-quotable form "fb_<8hex>" that the widget success card shows ("Filed as fb_1a2b3c4d", see
// displayRef in packages/core/src/modal.ts). Anonymous-safety is enforced HERE, at the data layer: the
// SELECT lists ONLY status + created_at + recurrence_count, so reporter emails, notes, screenshots,
// assignee, observation, URL, and every other project internal are structurally impossible to leak
// through the public page regardless of how the route renders. An ambiguous short ref (>1 match on the
// 32-bit prefix) resolves to null → the page returns a safe 404 rather than guessing a stranger's row.
export type PublicReportStatus = { status: string; createdAt: number; recurrenceCount: number }
export async function publicReportStatus(ref: string): Promise<PublicReportStatus | null> {
  const raw = String(ref || "").trim().toLowerCase()
  const isFull = /^fb_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(raw)
  const isShort = /^fb_[0-9a-f]{8}$/.test(raw)
  if (!isFull && !isShort) return null
  let rows: any[]
  if (isFull) {
    const r = await db!.execute({
      sql: "SELECT id FROM feedback WHERE id=? LIMIT 2",
      args: [raw],
    })
    rows = r.rows as any[]
  } else {
    // Prefix match on the 8-hex short form; a real id continues with "-" then the rest of the uuid.
    // Escape the literal "_" in "fb_" so LIKE treats it as a character, not the single-char wildcard.
    const pattern = raw.replace(/_/g, "\\_") + "-%"
    const r = await db!.execute({
      sql: "SELECT id FROM feedback WHERE id LIKE ? ESCAPE '\\' LIMIT 2",
      args: [pattern],
    })
    rows = r.rows as any[]
  }
  if (rows.length !== 1) return null
  // KLA-780 round-2 (finding C2-resolvers): an old fb_<B> link to a now-folded row must show the
  // SURVIVOR's status, not the hidden merged row's. Follow the merged_into chain to the live root.
  return await followMergedToLiveStatus(String(rows[0].id))
}

// KLAVITYKLA-491: resolve a ticket deep-link ref (full fb_<uuid> OR short fb_<8hex>) to the
// canonical full feedback id + its owning project_id, WITHOUT any membership filter. The caller
// (GET /t/:ref page + the single-ticket API) uses the resolved project_id to run the real
// membership gate (403 for non-members) instead of leaking existence via a bare 404. Returns null
// only when no such ticket exists or the ref is malformed/ambiguous.
// ════════════════════════════════════════════════════════════════════════════════════════════════
// #728 Workspace-alias & ticket-permalink — generation, validation, resolution (Phase 1)
// The invariant (Linear/Jira/GitHub all use it): GLOBALLY_UNIQUE_NAMESPACE (accounts.slug) +
// LOCALLY_UNIQUE_KEY (projects.ticket_key, unique-in-account) + SEQUENCE (feedback.seq_num).
// fb_<uuid> stays canonical underneath (resolveFeedbackRef) so renames are 301s, never 404s.
// ════════════════════════════════════════════════════════════════════════════════════════════════

// Reserved first-path segments — a claimed slug must NEVER shadow a real top-level route or brand
// surface (and vice-versa). Kept in ONE place shared by the claim validator and the router. Union of
// the design brief's blocklist (§3) + every live server.ts first path-segment / root static file.
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  // generic/brand + planned surfaces (design §3)
  "t", "s", "r", "api", "app", "admin", "superadmin", "opsadmin", "dashboard", "inbox",
  "login", "logout", "signup", "signin", "auth", "oauth", "sso", "otp", "verify", "unlock",
  "settings", "account", "billing", "pricing", "help", "docs", "blog", "status", "static",
  "assets", "cdn", "img", "images", "media", "public", "widget", "embed", "extension", "ext",
  "share", "invite", "onboarding", "welcome", "new", "edit", "delete", "mail", "email",
  "klavity", "klav", "support", "security", "legal", "privacy", "terms", "cookies", "dpa",
  "root", "system", "null", "undefined", "me", "you", "us", "www", "ftp", "ns1", "ns2",
  // live server.ts route first-segments
  "mcp", "snap", "snap-popup", "sim", "sims", "sim-runs", "sim-component", "sim-emotions",
  "sim-identity", "sim-options", "sim-studio-a", "sim-studio-b", "sim-studio-c", "sim-studio-hybrid",
  "autosim", "autosims", "trails", "trails-demo", "bug-check", "widget-connect", "local", "unsubscribe",
  "for", "alternatives", "cro", "home", "intro-reel", "site", "fonts", "vendor", "icons",
  // QA #728 finding 8: additional live first-path segments that must never be shadowed by a slug.
  "shared", "ts", "well-known",
  // root static files (bare names; dotted files can never match the slug charset anyway)
  "favicon", "logo", "og", "robots", "sitemap", "kit", "tokens", "attr",
])

// slugify(workspaceName) → candidate slug per design §3: NFKD strip accents → lowercase →
// non-alnum runs → single hyphen → trim. May return "" or <3 chars (caller supplies fallback).
export function slugifyName(name: string): string {
  return String(name || "")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
}

// Charset + length gate (§3): ^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$, 3–40 chars, no double/edge hyphen.
export function isValidSlug(slug: unknown): boolean {
  if (typeof slug !== "string") return false
  if (slug.length < 3 || slug.length > 40) return false
  if (slug.includes("--")) return false
  return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug)
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(String(slug || "").toLowerCase())
}

// A slug is claimable iff it is well-formed, not reserved, and free. Pure syntax gate here;
// availability (accounts.slug) is checked by generateUniqueSlug/isSlugAvailable.
export function slugSyntaxOk(slug: string): boolean {
  return isValidSlug(slug) && !isReservedSlug(slug)
}

function rand62(n: number): string {
  const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz"
  const buf = crypto.getRandomValues(new Uint8Array(n))
  return Array.from(buf, (b) => alphabet[b % 36]).join("")
}

async function slugTaken(slug: string, excludeAccountId?: string): Promise<boolean> {
  const r = await db!.execute({ sql: "SELECT id FROM accounts WHERE slug=? LIMIT 1", args: [slug] })
  if (r.rows.length) {
    if (!(excludeAccountId && String((r.rows[0] as any).id) === excludeAccountId)) return true
  }
  // QA #728 finding 3: slugs are a GLOBAL namespace. A HISTORICAL (freed) slug in alias_redirects
  // must stay reserved forever so a different tenant can never reclaim it and silently hijack old
  // links. Reserve any historical slug — including this account's own freed slugs (never reissue).
  const hist = await db!.execute({
    sql: "SELECT account_id FROM alias_redirects WHERE kind='slug' AND old_value=? LIMIT 1",
    args: [slug],
  }).catch(() => ({ rows: [] as any[] }))
  return (hist.rows && hist.rows.length) ? true : false
}

// generateUniqueSlug: derive from name, guarantee syntax-ok + globally-unique. De-dupes by
// appending -2, -3, … then a random base62 suffix (never leaks a sequential org count).
export async function generateUniqueSlug(
  name: string,
  opts?: { seedId?: string; excludeAccountId?: string },
): Promise<string> {
  let base = slugifyName(name)
  if (base.length > 36) base = base.slice(0, 36).replace(/-+$/, "")
  if (base.length < 3) base = "w-" + rand62(6) // e.g. name was "我们" or empty
  // If the bare base collides with a reserved word, treat it as taken and suffix it.
  let candidate = base
  let attempt = 1
  while (!slugSyntaxOk(candidate) || await slugTaken(candidate, opts?.excludeAccountId)) {
    attempt++
    if (attempt <= 50) {
      candidate = `${base}-${attempt}`
    } else {
      candidate = `${base}-${rand62(4)}`
    }
    if (candidate.length > 40) { base = base.slice(0, 30).replace(/-+$/, "") ; candidate = `${base}-${rand62(4)}` }
    if (attempt > 200) { candidate = "w-" + rand62(8); break }
  }
  return candidate
}

// deriveTicketKey(projectName) → e.g. "Klavity" → KLAV. Single significant word → first 4 alpha;
// multiple words → initials (up to 4). Guaranteed to match ^[A-Z][A-Z0-9]{1,9}$.
export function deriveTicketKey(name: string): string {
  const words = String(name || "")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean)
  let key = ""
  if (words.length >= 2) {
    key = words.slice(0, 4).map((w) => w[0]).join("")
  } else if (words.length === 1) {
    key = words[0].slice(0, 4)
  }
  key = key.replace(/[^A-Z0-9]/g, "")
  if (!/^[A-Z]/.test(key)) key = "K" + key
  if (key.length < 2) key = (key + "KEY").slice(0, 3)
  if (key.length > 10) key = key.slice(0, 10)
  return key
}

export function isValidTicketKey(key: unknown): boolean {
  return typeof key === "string" && /^[A-Z][A-Z0-9]{1,9}$/.test(key)
}

async function ticketKeyTaken(accountId: string, key: string, excludeProjectId?: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "SELECT id FROM projects WHERE account_id=? AND ticket_key=? LIMIT 1",
    args: [accountId, key],
  })
  if (r.rows.length) {
    if (!(excludeProjectId && String((r.rows[0] as any).id) === excludeProjectId)) return true
  }
  // QA #728 finding 3: a HISTORICAL (freed) ticket key within THIS account must stay reserved so a
  // sibling project can't reclaim it and shadow the original project's old <KEY>-<n> links.
  const hist = await db!.execute({
    sql: "SELECT project_id FROM alias_redirects WHERE kind='key' AND old_value=? AND account_id=? LIMIT 1",
    args: [key, accountId],
  }).catch(() => ({ rows: [] as any[] }))
  return (hist.rows && hist.rows.length) ? true : false
}

// generateUniqueTicketKey: derive from name, guarantee unique WITHIN the account. Collision →
// append a digit (KLAV, KLAV2, KLAV3…) then a random digit run; always stays ≤10 chars / valid.
export async function generateUniqueTicketKey(
  accountId: string, name: string, excludeProjectId?: string,
): Promise<string> {
  let base = deriveTicketKey(name)
  let candidate = base
  let n = 1
  while (!isValidTicketKey(candidate) || await ticketKeyTaken(accountId, candidate, excludeProjectId)) {
    n++
    const suffix = String(n)
    // keep base+suffix ≤ 10; trim base if needed
    const trimmed = base.slice(0, Math.max(1, 10 - suffix.length))
    candidate = trimmed + suffix
    if (!/^[A-Z]/.test(candidate)) candidate = "K" + candidate.slice(0, 9)
    if (n > 500) { candidate = ("K" + rand62(4).toUpperCase().replace(/[^A-Z0-9]/g, "0")).slice(0, 10); break }
  }
  return candidate
}

// Claim a slug for an account, resolving the check-then-write RACE (QA #728 finding 9): generate a
// candidate then attempt the guarded UPDATE; if the global UNIQUE index rejects it (a concurrent
// creator grabbed the same candidate), retry with a fresh candidate instead of silently leaving the
// row un-slugged. Returns the claimed slug, or null if it genuinely couldn't (caller logs).
export async function claimAccountSlug(accountId: string, name: string): Promise<string | null> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const slug = await generateUniqueSlug(name, { seedId: accountId, excludeAccountId: accountId })
    try {
      const r = await db!.execute({
        sql: "UPDATE accounts SET slug=?, display_slug=?, slug_updated_at=? WHERE id=? AND slug IS NULL",
        args: [slug, slug, Date.now(), accountId],
      })
      // rowsAffected 0 means the account already had a slug (nothing to do) — treat as success.
      const cur = await db!.execute({ sql: "SELECT slug FROM accounts WHERE id=? LIMIT 1", args: [accountId] })
      const have = cur.rows.length ? (cur.rows[0] as any).slug : null
      if (have != null) return String(have)
      if (Number((r as any).rowsAffected || 0) > 0) return slug
    } catch (e: any) {
      const msg = String(e?.message || e)
      if (/UNIQUE|constraint/i.test(msg)) continue // lost the race — regenerate + retry
      console.warn("claimAccountSlug error:", msg)
      return null
    }
  }
  return null
}

// Claim a ticket key for a project, unique WITHIN the account, race-safe (finding 9) via the
// UNIQUE(account_id,ticket_key) index + retry-on-conflict.
export async function claimProjectKey(accountId: string, projectId: string, name: string): Promise<string | null> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const key = await generateUniqueTicketKey(accountId, name, projectId)
    try {
      const r = await db!.execute({
        sql: "UPDATE projects SET ticket_key=? WHERE id=? AND ticket_key IS NULL",
        args: [key, projectId],
      })
      const cur = await db!.execute({ sql: "SELECT ticket_key FROM projects WHERE id=? LIMIT 1", args: [projectId] })
      const have = cur.rows.length ? (cur.rows[0] as any).ticket_key : null
      if (have != null) return String(have)
      if (Number((r as any).rowsAffected || 0) > 0) return key
    } catch (e: any) {
      const msg = String(e?.message || e)
      if (/UNIQUE|constraint/i.test(msg)) continue
      console.warn("claimProjectKey error:", msg)
      return null
    }
  }
  return null
}

// QA #728 finding 4: safely install the (project_id, seq_num) uniqueness backstop even when legacy
// duplicate rows exist. Collapse duplicates FIRST (deterministically renumber every affected project
// by created_at,id so the pretty <n> stays stable-ish and unique), THEN create the unique index and
// VERIFY it exists. An unrepairable failure is a LOUD error — never a silent "future dups accepted".
export async function dedupeAndIndexFeedbackSeq(c: Client): Promise<void> {
  const indexExists = async () => {
    const r = await c.execute("SELECT name FROM sqlite_master WHERE type='index' AND name='feedback_proj_seqnum_uidx'").catch(() => ({ rows: [] as any[] }))
    return !!(r.rows && r.rows.length)
  }
  // Find projects that have at least one duplicated (project_id, seq_num) among non-null seq_num rows.
  const dupProjects = await c.execute(`
    SELECT project_id FROM feedback
    WHERE seq_num IS NOT NULL
    GROUP BY project_id, seq_num HAVING COUNT(*) > 1
  `).catch(() => ({ rows: [] as any[] }))
  const projectIds = Array.from(new Set((dupProjects.rows as any[]).map((r) => String(r.project_id))))
  for (const pid of projectIds) {
    // Deterministic renumber of the WHOLE project by (created_at, id) so the result is a clean 1..N
    // bijection — the only safe way to remove duplicates without losing rows. Correlated UPDATE.
    await c.execute({
      sql: `UPDATE feedback SET seq_num = (
              SELECT COUNT(*) FROM feedback f2
              WHERE f2.project_id = feedback.project_id AND f2.seq_num IS NOT NULL
                AND (f2.created_at < feedback.created_at
                  OR (f2.created_at = feedback.created_at AND f2.id <= feedback.id))
            ) WHERE project_id = ? AND seq_num IS NOT NULL`,   // KD-3082: un-accepted Sim Reports stay un-numbered
      args: [pid],
    }).catch((e: any) => console.warn(`dedupe renumber skipped for ${pid}:`, e?.message || e))
    // Keep the atomic counter consistent with the renumbered max.
    await c.execute({
      sql: "UPDATE projects SET ticket_seq = COALESCE((SELECT MAX(seq_num) FROM feedback WHERE project_id=?), ticket_seq) WHERE id=?",
      args: [pid, pid],
    }).catch(() => {})
  }
  await c.execute("CREATE UNIQUE INDEX IF NOT EXISTS feedback_proj_seqnum_uidx ON feedback (project_id, seq_num)")
    .catch((e: any) => console.warn("feedback_proj_seqnum_uidx create failed after dedupe:", e?.message || e))
  if (!(await indexExists())) {
    // Truly unrepairable — make it LOUD so it surfaces in logs/monitoring, not a silent accept.
    console.error("[CRITICAL] #728 feedback_proj_seqnum_uidx could NOT be created — duplicate pretty ticket numbers may be silently accepted. Investigate feedback (project_id, seq_num) duplicates.")
  }
}

// KD-3082: which counter/column numbers a NEW report. A Sim Report → its own Sim Reports count (projects.sim_ticket_seq →
// feedback.sim_seq_num, shown <KEY>-SIM-<n> in Sim Reports); every other report → the Tickets sequence (projects.ticket_seq →
// feedback.seq_num, shown <KEY>-<n>). An accepted Sim Report additionally gets a Tickets number (see assignTicketSeqOnAccept).
function seqColsFor(simId: string | null | undefined): { counter: "sim_ticket_seq" | "ticket_seq"; col: "sim_seq_num" | "seq_num" } {
  return simId ? { counter: "sim_ticket_seq", col: "sim_seq_num" } : { counter: "ticket_seq", col: "seq_num" }
}

/** Number a just-inserted report from the right per-project sequence (fallback paths). */
export async function allocFeedbackSeq(projectId: string, feedbackId: string, now: number, isSim: boolean): Promise<void> {
  if (isSim) return allocSimTicketSeq(projectId, feedbackId)
  return allocTicketSeq(projectId, feedbackId, now)
}

// KD-3082: atomic per-project allocation for feedback.sim_seq_num — mirrors allocTicketSeq (counter bump, MAX+1 fallback).
export async function allocSimTicketSeq(projectId: string, feedbackId: string): Promise<void> {
  const bump = await db!.execute({
    sql: "UPDATE projects SET sim_ticket_seq = sim_ticket_seq + 1 WHERE id=? RETURNING sim_ticket_seq",
    args: [projectId],
  }).catch(() => ({ rows: [] as any[] }))
  if (bump.rows && bump.rows.length) {
    await db!.execute({
      sql: "UPDATE feedback SET sim_seq_num=? WHERE id=? AND sim_seq_num IS NULL",
      args: [Number((bump.rows[0] as any).sim_ticket_seq), feedbackId],
    }).catch((e: any) => console.warn("sim_seq_num assign skipped:", e?.message || e))
    return
  }
  await db!.execute({
    sql: `UPDATE feedback SET sim_seq_num =
            1 + COALESCE((SELECT MAX(sim_seq_num) FROM feedback f2 WHERE f2.project_id = ? AND f2.id <> ?), 0)
          WHERE id = ? AND sim_seq_num IS NULL`,
    args: [projectId, feedbackId, feedbackId],
  }).catch((e: any) => console.warn("sim_seq_num assign (fallback) skipped:", e?.message || e))
}

// KD-3082: statuses in which a Sim Report is still waiting in Sim Reports. Any other status = a person accepted it.
export const SIM_PRE_ACCEPT_STATUSES = new Set(["new", "dismissed"])

/**
 * KD-3082: when a Sim Report is ACCEPTED it takes the next number of the Tickets sequence (seq_num ← projects.ticket_seq), so
 * on the Tickets board it shows <KEY>-SIM-<ticket number> and sorts in one sequence with manual / widget tickets. Its Sim
 * Reports count (sim_seq_num) is kept. Idempotent: no-op for non-Sim rows, rows that already have a Tickets number (incl.
 * legacy Sim Reports) and rows still waiting. Returns the row's seq_num (or null).
 */
export async function assignTicketSeqOnAccept(projectId: string, feedbackId: string): Promise<number | null> {
  const read = async () => {
    const r = await db!.execute({ sql: "SELECT sim_id, seq_num, status FROM feedback WHERE project_id=? AND id=?", args: [projectId, feedbackId] })
    return r.rows.length ? (r.rows[0] as any) : null
  }
  const row = await read()
  if (!row) return null
  if (row.seq_num != null) return Number(row.seq_num)
  if (row.sim_id == null || SIM_PRE_ACCEPT_STATUSES.has(String(row.status))) return null
  await allocTicketSeq(projectId, feedbackId, Date.now())
  const after = await read()
  return after && after.seq_num != null ? Number(after.seq_num) : null
}

// KD-3082: one-time — number every existing Sim Report 1..N per project (by created_at, id) in sim_seq_num (its Sim Reports
// count). Existing Sim Reports KEEP their seq_num, so already-shared links still resolve. Then (every boot, idempotent) keep
// projects.sim_ticket_seq >= MAX(sim_seq_num) and install the uniqueness backstop.
export async function backfillSimSeq(c: Client): Promise<void> {
  const migKey = "sim_seq_backfill_2026_11_16"
  const already = await c.execute({ sql: "SELECT key FROM schema_migrations WHERE key=?", args: [migKey] }).catch(() => ({ rows: [] as any[] }))
  if (!(already.rows && already.rows.length)) {
    // Dev DBs that ran an earlier build of this change may hold other sim_seq_num values / indexes: renumber ALL Sim Reports.
    await c.execute("DROP INDEX IF EXISTS feedback_proj_simseq_uidx").catch(() => {})
    await c.execute("DROP INDEX IF EXISTS feedback_proj_simseq_idx").catch(() => {})
    const ok = await c.execute(`
      UPDATE feedback SET sim_seq_num = (
        SELECT COUNT(*) FROM feedback f2
        WHERE f2.project_id = feedback.project_id AND f2.sim_id IS NOT NULL
          AND (f2.created_at < feedback.created_at
            OR (f2.created_at = feedback.created_at AND f2.id <= feedback.id))
      ) WHERE sim_id IS NOT NULL
    `).then(() => true).catch((e: any) => { console.warn("feedback.sim_seq_num backfill skipped:", e?.message || e); return false })
    if (ok) await c.execute({ sql: "INSERT OR IGNORE INTO schema_migrations (key, applied_at) VALUES (?,?)", args: [migKey, Date.now()] }).catch(() => {})
  }
  await c.execute(`UPDATE projects SET sim_ticket_seq = (SELECT MAX(sim_seq_num) FROM feedback WHERE feedback.project_id = projects.id)
     WHERE sim_ticket_seq < COALESCE((SELECT MAX(sim_seq_num) FROM feedback WHERE feedback.project_id = projects.id), 0)`)
    .catch((e: any) => console.warn("projects.sim_ticket_seq seed skipped:", e?.message || e))
  await c.execute("CREATE UNIQUE INDEX IF NOT EXISTS feedback_proj_simseq_uidx ON feedback (project_id, sim_seq_num)")
    .catch((e: any) => console.warn("feedback_proj_simseq_uidx skipped:", e?.message || e))
}

// Atomic per-project sequence allocation for feedback.seq_num. UPDATE…RETURNING on the single
// projects row is atomic under concurrency (SQLite serializes writes) so two concurrent inserts
// get distinct numbers. Falls back to an atomic MAX+1 when there is NO project row (finding 5).
export async function allocTicketSeq(projectId: string, feedbackId: string, now: number): Promise<void> {
  const bump = await db!.execute({
    sql: "UPDATE projects SET ticket_seq = ticket_seq + 1 WHERE id=? RETURNING ticket_seq",
    args: [projectId],
  }).catch(() => ({ rows: [] as any[] }))
  if (bump.rows && bump.rows.length) {
    const seq = Number((bump.rows[0] as any).ticket_seq)
    await db!.execute({
      sql: "UPDATE feedback SET seq_num=? WHERE id=? AND seq_num IS NULL",
      args: [seq, feedbackId],
    }).catch((e: any) => console.warn("seq_num assign skipped:", e?.message || e))
    return
  }
  // No project row (some unit tests insert feedback for a bare projectId) → allocate atomically as
  // MAX(seq_num)+1 for the project in a SINGLE statement. QA #728 finding 5: the old COUNT-with-
  // created_at-tiebreak recomputed an already-used rank when an already-numbered same-timestamp row
  // sorted after a newer row, producing a duplicate. A single-statement MAX+1 is collision-safe
  // because SQLite serializes writers, so each sequential UPDATE sees the prior committed max.
  await db!.execute({
    sql: `UPDATE feedback SET seq_num =
            1 + COALESCE((SELECT MAX(seq_num) FROM feedback f2 WHERE f2.project_id = ? AND f2.id <> ?), 0)
          WHERE id = ? AND seq_num IS NULL`,
    args: [projectId, feedbackId, feedbackId],
  }).catch((e: any) => console.warn("seq_num assign (fallback) skipped:", e?.message || e))
}

export async function accountBySlug(slug: string): Promise<{ id: string; slug: string; displaySlug: string | null } | null> {
  const s = String(slug || "").toLowerCase()
  if (!s) return null
  const r = await db!.execute({ sql: "SELECT id, slug, display_slug FROM accounts WHERE slug=? LIMIT 1", args: [s] })
  if (!r.rows.length) return null
  const row = r.rows[0] as any
  return { id: String(row.id), slug: String(row.slug), displaySlug: row.display_slug != null ? String(row.display_slug) : null }
}

// Phase-2 rename hooks (write side of the never-404 redirect map). Idempotent (UNIQUE key).
export async function recordSlugAlias(oldSlug: string, accountId: string): Promise<void> {
  const ov = String(oldSlug || "").toLowerCase()
  if (!ov) return
  await db!.execute({
    sql: "INSERT OR IGNORE INTO alias_redirects (id,kind,old_value,account_id,project_id,created_at) VALUES (?,?,?,?,?,?)",
    args: ["alr_" + crypto.randomUUID(), "slug", ov, accountId, null, Date.now()],
  }).catch((e: any) => console.warn("recordSlugAlias skipped:", e?.message || e))
}
export async function recordKeyAlias(oldKey: string, accountId: string, projectId: string): Promise<void> {
  const ov = String(oldKey || "").toUpperCase()
  if (!ov) return
  await db!.execute({
    sql: "INSERT OR IGNORE INTO alias_redirects (id,kind,old_value,account_id,project_id,created_at) VALUES (?,?,?,?,?,?)",
    args: ["alr_" + crypto.randomUUID(), "key", ov, accountId, projectId, Date.now()],
  }).catch((e: any) => console.warn("recordKeyAlias skipped:", e?.message || e))
}

// Resolve a pretty permalink /<slug>/t/<ref>. CRITICAL security contract (QA #728 findings 1,2,7):
// this resolver NEVER decides auth and NEVER emits a redirect for a handle whose target ticket does
// not exist. It returns the REAL, existence-checked ticket so the ROUTE can apply the membership
// gate BEFORE serving OR redirecting — a nonexistent ref (or an unauthorized caller) must not be
// able to tell aliases/slugs/keys apart via a 301. `kind` tells the route which gate to apply:
//   - "pretty" = the ENUMERABLE <KEY>-<n> path → route enforces STRICT member-only (403 non-member,
//     login-gate anon). `redirectTo` (set only when a STALE slug/key alias was used) is the canonical
//     current URL to 301 to — but ONLY after the caller is proven to be a member.
//   - "opaque" = an unguessable fb_ handle under a slug → tenant-bound to that slug's account
//     (finding 7), then the route may apply the normal share/teaser policy.
export type WorkspaceTicketResolution =
  | { kind: "pretty"; id: string; projectId: string; redirectTo?: string }
  | { kind: "opaque"; id: string; projectId: string }
  | null

// Current slug of an account (or null). Used to build canonical redirect targets + tenant-bind opaque.
async function currentSlugForAccount(accountId: string): Promise<string | null> {
  const r = await db!.execute({ sql: "SELECT slug FROM accounts WHERE id=? AND slug IS NOT NULL LIMIT 1", args: [accountId] })
  return r.rows.length ? String((r.rows[0] as any).slug) : null
}
// Map a slug segment (current OR a historical alias) to the OWNING account id. Historical slugs are
// globally reserved to their original owner, so this can never resolve a different tenant.
async function accountForSlugSegment(rawSlug: string): Promise<string | null> {
  const cur = await accountBySlug(rawSlug)
  if (cur) return cur.id
  const ar = await db!.execute({
    sql: "SELECT account_id FROM alias_redirects WHERE kind='slug' AND old_value=? LIMIT 1",
    args: [rawSlug],
  }).catch(() => ({ rows: [] as any[] }))
  return (ar.rows && ar.rows.length) ? String((ar.rows[0] as any).account_id) : null
}

export async function resolveWorkspaceTicket(slug: string, ref: string): Promise<WorkspaceTicketResolution> {
  const rawSlug = String(slug || "").toLowerCase()
  const rawRef = String(ref || "").trim()

  // Opaque fb_ handle under a slug — tenant-bind to the slug's account (finding 7) so a member of
  // workspace B can't serve B's ticket under workspace A's slug.
  if (/^fb_/i.test(rawRef)) {
    const resolved = await resolveFeedbackRef(rawRef)
    if (!resolved) return null
    const slugAccount = await accountForSlugSegment(rawSlug)
    if (!slugAccount) return null
    const ticketAccount = await accountIdForProject(resolved.projectId)
    if (!ticketAccount || ticketAccount !== slugAccount) return null // cross-tenant → 404, no leak
    return { kind: "opaque", id: resolved.id, projectId: resolved.projectId }
  }

  // KD-1074: <KEY>-<n> is a ticket number (seq_num); <KEY>-SIM-<n> is a Sim Report number (sim_seq_num).
  const m = rawRef.match(/^([A-Za-z][A-Za-z0-9]{1,9})-(?:(SIM)-)?(\d+)$/i)
  if (!m) return null
  const key = m[1].toUpperCase()
  const isSimRef = !!m[2]
  const seqCol = isSimRef ? "sim_seq_num" : "seq_num"
  const seq = Number(m[3])
  if (!Number.isSafeInteger(seq) || seq < 1) return null

  // KD-3279: the everyday link (current slug + current key, ticket not merged away) in ONE round trip instead of four. Anything
  // else — stale alias, merged ticket, Sim ref, unknown — falls through to the step-by-step resolution below, unchanged.
  if (!isSimRef) {
    const hit = await db!.execute({
      sql: `SELECT f.id AS id, f.project_id AS project_id, f.merged_into AS merged_into
              FROM accounts a
              JOIN projects p ON p.account_id = a.id AND p.ticket_key = ?
              JOIN feedback f ON f.project_id = p.id AND f.seq_num = ?
             WHERE a.slug = ? LIMIT 1`,
      args: [key, seq, rawSlug],
    })
    const row = hit.rows[0] as any
    if (row && String(row.merged_into ?? "").trim() === "") return { kind: "pretty", id: String(row.id), projectId: String(row.project_id) }
  }

  // 1) Account: current slug, else a historical slug alias → the ORIGINAL owner (never another tenant).
  const current = await accountBySlug(rawSlug)
  let accountId: string
  let viaSlugAlias = false
  if (current) {
    accountId = current.id
  } else {
    const ar = await db!.execute({
      sql: "SELECT account_id FROM alias_redirects WHERE kind='slug' AND old_value=? LIMIT 1",
      args: [rawSlug],
    })
    if (!ar.rows.length) return null
    accountId = String((ar.rows[0] as any).account_id)
    viaSlugAlias = true
  }

  // 2) Project within THAT account: current key, else a key alias scoped to the SAME account.
  let projectId: string
  let viaKeyAlias = false
  const proj = await db!.execute({
    sql: "SELECT id FROM projects WHERE account_id=? AND ticket_key=? LIMIT 1",
    args: [accountId, key],
  })
  if (proj.rows.length) {
    projectId = String((proj.rows[0] as any).id)
  } else {
    const ar = await db!.execute({
      sql: "SELECT project_id FROM alias_redirects WHERE kind='key' AND old_value=? AND account_id=? LIMIT 1",
      args: [key, accountId],
    })
    if (!ar.rows.length) return null
    projectId = String((ar.rows[0] as any).project_id)
    viaKeyAlias = true
  }

  // 3) Existence: the ticket MUST exist. NEVER return a redirect for a nonexistent (project_id, seq)
  //    — that is the anti-enumeration guarantee (finding 2).
  // KD-3082: <KEY>-SIM-<n> is an ACCEPTED Sim Report's Tickets number (seq_num) or a waiting Sim Report's own count
  // (sim_seq_num). If both exist for the same n, the accepted one (on the Tickets board) wins.
  const accepted = "(sim_id IS NOT NULL AND seq_num=? AND status NOT IN ('new','dismissed'))"
  const fb = await db!.execute(isSimRef
    ? {
        sql: `SELECT id FROM feedback WHERE project_id=? AND (${accepted} OR sim_seq_num=?)
              ORDER BY CASE WHEN ${accepted} THEN 0 ELSE 1 END LIMIT 1`,
        args: [projectId, seq, seq, seq],
      }
    : { sql: `SELECT id FROM feedback WHERE project_id=? AND ${seqCol}=? LIMIT 1`, args: [projectId, seq] })
  if (!fb.rows.length) return null
  // KLA-780 round-2 (finding C2-resolvers): a pretty KEY-n permalink whose row was later folded resolves
  // to the canonical survivor (live root), not the hidden merged row.
  const id = await resolveLiveRoot(projectId, String((fb.rows[0] as any).id))

  // 4) Canonical redirect target — only when a STALE alias was used, and only built from the ORIGINAL
  //    owner's CURRENT slug + the project's CURRENT key. The route emits the 301 ONLY after proving
  //    the caller is a member.
  let redirectTo: string | undefined
  if (viaSlugAlias || viaKeyAlias) {
    const curSlug = await currentSlugForAccount(accountId)
    const kr = await db!.execute({ sql: "SELECT ticket_key FROM projects WHERE id=? AND ticket_key IS NOT NULL LIMIT 1", args: [projectId] })
    const curKey = kr.rows.length ? String((kr.rows[0] as any).ticket_key) : null
    if (curSlug && curKey) redirectTo = `/${curSlug}/${curKey}-${isSimRef ? "SIM-" : ""}${seq}`
  }
  return { kind: "pretty", id, projectId, redirectTo }
}

// ── Phase 2 (#745): build the PRETTY permalink from a project/feedback context ──
// projectAliasInfo(projectId) → the workspace slug (globally-unique namespace) + project ticket_key
// (unique-in-account) for a project, or nulls when either is missing/un-backfilled. The dashboard/
// ticket API attaches these (plus the already-present seqNum) to each ticket so the CLIENT can build
// `/<slug>/t/<KEY>-<n>`. Additive, member-gated by the caller; leaks nothing (slug is the public
// namespace anyway, key is not secret). Callers dedupe by projectId to avoid N queries per list.
export async function projectAliasInfo(projectId: string): Promise<{ slug: string | null; ticketKey: string | null; projectName: string | null }> {
  try {
    const r = await db!.execute({
      sql: `SELECT a.slug AS slug, p.ticket_key AS ticket_key, p.name AS project_name
              FROM projects p LEFT JOIN accounts a ON a.id = p.account_id
             WHERE p.id = ? LIMIT 1`,
      args: [projectId],
    })
    if (!r.rows.length) return { slug: null, ticketKey: null, projectName: null }
    const row = r.rows[0] as any
    return {
      slug: row.slug != null ? String(row.slug) : null,
      ticketKey: row.ticket_key != null ? String(row.ticket_key) : null,
      // KLA-765: project name for the ticket-detail project badge (resolved server-side from the
      // feedback row's owning project — a query param is never trusted, so no wrong-project label).
      projectName: row.project_name != null ? String(row.project_name) : null,
    }
  } catch {
    return { slug: null, ticketKey: null, projectName: null }
  }
}

// prettyTicketPath(feedbackRow-or-ids) → the canonical pretty PATH `/<slug>/<KEY>-<n>` (Jira-clean,
// slug (account) + ticket_key (project) + seq_num. Falls back to the never-404 opaque `/t/<fb_id>`
// when the slug OR key OR seq is missing/un-backfilled — so every deep link stays valid even before
// backfill. Path only (no origin); callers prefix BASE. Used server-side to UPGRADE the widget-submit
// issue_url, reporter-fix + assignment email links, and lead alerts (#727) to the pretty form.
export async function prettyTicketPath(
  input: { id: string; projectId: string; seqNum?: number | null; simSeqNum?: number | null },
): Promise<string> {
  const opaque = `/t/${input.id}`
  try {
    if (!input.id || !input.projectId) return opaque
    // KD-3082: a Sim Report links as <KEY>-SIM-<n> — n is its Tickets number once accepted, else its own Sim Reports count.
    // A manual / widget ticket links as <KEY>-<n>.
    const fr = await db!.execute({ sql: "SELECT sim_id, seq_num, sim_seq_num, status FROM feedback WHERE id=? LIMIT 1", args: [input.id] })
    const row = fr.rows.length ? (fr.rows[0] as any) : null
    const rowSeq = row ? (row.seq_num != null ? Number(row.seq_num) : null) : (input.seqNum ?? null)
    const rowSim = row ? (row.sim_seq_num != null ? Number(row.sim_seq_num) : null) : (input.simSeqNum ?? null)
    const isSim = row ? (row.sim_id != null || rowSim != null) : rowSim != null
    const acceptedSim = isSim && rowSeq != null && !(row && SIM_PRE_ACCEPT_STATUSES.has(String(row.status)))
    const simRef = isSim && (acceptedSim || rowSim != null)
    const seq = !isSim ? rowSeq : (acceptedSim ? rowSeq : (rowSim ?? rowSeq))
    if (seq == null || !Number.isSafeInteger(seq) || seq < 1) return opaque
    const info = await projectAliasInfo(input.projectId)
    if (info.slug && info.ticketKey) return `/${info.slug}/${info.ticketKey}-${simRef ? "SIM-" : ""}${seq}`
  } catch { /* fall through to opaque */ }
  return opaque
}

// One-time, gated backfill (design §8): assign slugs to existing accounts, ticket_keys to existing
// projects, and seed projects.ticket_seq to the current MAX(seq_num). seq_num itself is already
// backfilled inline above (the KLA-200 WHERE seq_num IS NULL UPDATE). Idempotent + guarded by a
// schema_migrations key so it runs once per DB.
export async function backfillWorkspaceAlias(c: Client): Promise<{ slugs: number; keys: number }> {
  const migKey = "workspace_alias_backfill_2026_08_26"
  const already = await c.execute({ sql: "SELECT key FROM schema_migrations WHERE key=?", args: [migKey] }).catch(() => ({ rows: [] as any[] }))
  if (already.rows && already.rows.length) return { slugs: 0, keys: 0 }

  // 1. Slugs — oldest accounts first so the incumbent gets the "best" (unsuffixed) slug. Uses the
  //    race-safe claim helper (retry-on-conflict) so a transient collision never leaves a NULL slug.
  let slugs = 0
  const accts = await c.execute({ sql: "SELECT id, name FROM accounts WHERE slug IS NULL ORDER BY created_at ASC, id ASC" }).catch(() => ({ rows: [] as any[] }))
  for (const row of (accts.rows as any[])) {
    const claimed = await claimAccountSlug(String(row.id), String(row.name || "")).catch(() => null)
    if (claimed) slugs++
  }

  // 2. Ticket keys — unique within each account (race-safe claim).
  let keys = 0
  const projs = await c.execute({ sql: "SELECT id, account_id, name FROM projects WHERE ticket_key IS NULL ORDER BY created_at ASC, id ASC" }).catch(() => ({ rows: [] as any[] }))
  for (const row of (projs.rows as any[])) {
    const claimed = await claimProjectKey(String(row.account_id), String(row.id), String(row.name || "Project")).catch(() => null)
    if (claimed) keys++
  }

  // 3. Seed the atomic counter to the current max seq_num per project so new allocations continue.
  await c.execute(`UPDATE projects SET ticket_seq = COALESCE(
       (SELECT MAX(seq_num) FROM feedback WHERE feedback.project_id = projects.id), 0)
     WHERE ticket_seq = 0`).catch((e: any) => console.warn("backfill ticket_seq seed skipped:", e?.message || e))

  // QA #728 finding 6: only mark the migration COMPLETE when it actually finished — otherwise a
  // transient failure would permanently no-op on the next boot with rows still NULL. If anything is
  // still un-assigned, leave the gate UNSET so the next boot retries (this run is naturally idempotent).
  const leftoverSlug = await c.execute("SELECT COUNT(*) AS n FROM accounts WHERE slug IS NULL").catch(() => ({ rows: [{ n: 1 }] as any[] }))
  const leftoverKey = await c.execute("SELECT COUNT(*) AS n FROM projects WHERE ticket_key IS NULL").catch(() => ({ rows: [{ n: 1 }] as any[] }))
  const remaining = Number((leftoverSlug.rows[0] as any).n || 0) + Number((leftoverKey.rows[0] as any).n || 0)
  if (remaining === 0) {
    await c.execute({ sql: "INSERT OR IGNORE INTO schema_migrations (key, applied_at) VALUES (?, ?)", args: [migKey, Date.now()] }).catch(() => {})
  } else {
    console.warn(`[backfillWorkspaceAlias] ${remaining} row(s) still un-assigned — leaving gate UNSET for retry next boot`)
  }
  if (slugs || keys) console.log(`[backfillWorkspaceAlias] assigned ${slugs} slug(s), ${keys} ticket key(s)`)
  return { slugs, keys }
}

export async function resolveFeedbackRef(ref: string): Promise<{ id: string; projectId: string } | null> {
  const raw = String(ref || "").trim().toLowerCase()
  const isFull = /^fb_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(raw)
  const isShort = /^fb_[0-9a-f]{8}$/.test(raw)
  if (!isFull && !isShort) return null
  let rows: any[]
  if (isFull) {
    const r = await db!.execute({ sql: "SELECT id, project_id FROM feedback WHERE id=? LIMIT 2", args: [raw] })
    rows = r.rows as any[]
  } else {
    const pattern = raw.replace(/_/g, "\\_") + "-%"
    const r = await db!.execute({
      sql: "SELECT id, project_id FROM feedback WHERE id LIKE ? ESCAPE '\\' LIMIT 2",
      args: [pattern],
    })
    rows = r.rows as any[]
  }
  if (rows.length !== 1) return null
  const projectId = String(rows[0].project_id)
  // KLA-780 round-2 (finding C2-resolvers): if this ref points at a row that was later folded into a
  // survivor, resolve to the canonical LIVE root so the deep-link (and everything downstream that reads
  // this id — the /t/:ref page, single-ticket API, workspace permalink) lands on the survivor, not the
  // hidden merged row whose evidence/comments were re-homed away.
  const liveId = await resolveLiveRoot(projectId, String(rows[0].id))
  return { id: liveId, projectId }
}

export async function addTicketExport(
  x: Omit<TicketExportRow, "id" | "createdAt">
): Promise<string> {
  const id = "exp_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO ticket_exports (id,feedback_id,project_id,connector_id,type,external_key,external_url,status,error,created_at,created_by)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, x.feedbackId, x.projectId, x.connectorId, x.type, x.externalKey ?? null,
           x.externalUrl ?? null, x.status, x.error ?? null, Date.now(), x.createdBy ?? null],
  })
  return id
}

export async function listTicketExports(feedbackId: string): Promise<TicketExportRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM ticket_exports WHERE feedback_id=? ORDER BY created_at DESC",
    args: [feedbackId],
  })
  return r.rows.map(rowToTicketExport)
}

// KLA-283 (JTBD 5.4): already-exported guard. Returns the most-recent SUCCESSFUL export of this
// ticket to this connector, so a repeat manual "Copy to…" can warn ("Already in Jira as ACME-42")
// instead of silently creating a second external issue. Failed attempts are ignored — they never
// produced an external issue, so re-exporting after a failure must stay friction-free (that's Retry).
// Scoped to connectorId (not type): two Jira connectors are two destinations, both legitimate.
export async function findPriorSuccessfulExport(
  feedbackId: string, connectorId: string
): Promise<TicketExportRow | null> {
  if (!feedbackId || !connectorId) return null
  const r = await db!.execute({
    sql: `SELECT * FROM ticket_exports
          WHERE feedback_id=? AND connector_id=? AND status='ok'
          ORDER BY created_at DESC LIMIT 1`,
    args: [feedbackId, connectorId],
  })
  return r.rows.length ? rowToTicketExport(r.rows[0]) : null
}

// ── KLAVITYKLA-287 (JTBD 5.8): per-project export policy + member export requests ──
export async function getExportPolicy(projectId: string): Promise<ExportPolicy> {
  const p = await projectById(projectId)
  return normalizeExportPolicy(p?.exportPolicy)
}
export async function setExportPolicy(projectId: string, policy: string): Promise<void> {
  await db!.execute({
    sql: "UPDATE projects SET export_policy=?, updated_at=? WHERE id=?",
    args: [normalizeExportPolicy(policy), Date.now(), projectId],
  })
}

// Human-Snap routing: read/write the per-project mode. Always normalized so a stale/unknown column
// value reads as the safe default ('autofile').
export async function getSnapRouting(projectId: string): Promise<SnapRouting> {
  const p = await projectById(projectId)
  return normalizeSnapRouting(p?.snapRouting)
}
export async function setSnapRouting(projectId: string, mode: string): Promise<void> {
  await db!.execute({
    sql: "UPDATE projects SET snap_routing=?, updated_at=? WHERE id=?",
    args: [normalizeSnapRouting(mode), Date.now(), projectId],
  })
}

// KLAVITYKLA-441: read/write the per-project auto-labeling rule list. Always sanitized (bounded,
// capped, empty rules dropped) on the way in AND out so a stale/oversized column can't poison ingest.
export async function getProjectLabelRules(projectId: string): Promise<LabelRule[]> {
  const p = await projectById(projectId)
  return p ? p.labelRules : []
}
export async function setProjectLabelRules(projectId: string, rules: any): Promise<LabelRule[]> {
  const clean = sanitizeLabelRules(rules)
  await db!.execute({
    sql: "UPDATE projects SET label_rules_json=?, updated_at=? WHERE id=?",
    args: [clean.length ? JSON.stringify(clean) : null, Date.now(), projectId],
  })
  return clean
}

export type ExportRequestRow = {
  id: string; projectId: string; feedbackId: string; connectorId: string
  requestedBy: string; status: "pending" | "approved" | "rejected"
  resolvedBy: string | null; exportId: string | null
  createdAt: number; resolvedAt: number | null
}
function rowToExportRequest(x: any): ExportRequestRow {
  return {
    id: String(x.id), projectId: String(x.project_id), feedbackId: String(x.feedback_id),
    connectorId: String(x.connector_id), requestedBy: String(x.requested_by),
    status: String(x.status) as ExportRequestRow["status"],
    resolvedBy: x.resolved_by != null ? String(x.resolved_by) : null,
    exportId: x.export_id != null ? String(x.export_id) : null,
    createdAt: Number(x.created_at), resolvedAt: x.resolved_at != null ? Number(x.resolved_at) : null,
  }
}
// Create a pending export request. Idempotent-ish: if a pending request already exists for the
// same (feedback, connector, requester) it is returned instead of duplicated.
export async function createExportRequest(x: {
  projectId: string; feedbackId: string; connectorId: string; requestedBy: string
}): Promise<ExportRequestRow> {
  const existing = await db!.execute({
    sql: `SELECT * FROM export_requests WHERE feedback_id=? AND connector_id=? AND requested_by=? AND status='pending' ORDER BY created_at DESC LIMIT 1`,
    args: [x.feedbackId, x.connectorId, x.requestedBy],
  })
  if (existing.rows.length) return rowToExportRequest(existing.rows[0])
  const id = "exreq_" + crypto.randomUUID()
  await db!.execute({
    sql: `INSERT INTO export_requests (id,project_id,feedback_id,connector_id,requested_by,status,created_at)
          VALUES (?,?,?,?,?,'pending',?)`,
    args: [id, x.projectId, x.feedbackId, x.connectorId, x.requestedBy, Date.now()],
  })
  return (await getExportRequestById(id))!
}
export async function getExportRequestById(id: string): Promise<ExportRequestRow | null> {
  const r = await db!.execute({ sql: "SELECT * FROM export_requests WHERE id=?", args: [id] })
  return r.rows.length ? rowToExportRequest(r.rows[0]) : null
}
export async function listPendingExportRequests(projectId: string): Promise<ExportRequestRow[]> {
  const r = await db!.execute({
    sql: `SELECT * FROM export_requests WHERE project_id=? AND status='pending' ORDER BY created_at ASC`,
    args: [projectId],
  })
  return r.rows.map(rowToExportRequest)
}
// Resolve a request (approve/reject). Guarded on status='pending' so two admins can't double-approve;
// returns true only if this call performed the transition.
export async function resolveExportRequest(
  id: string, status: "approved" | "rejected", resolvedBy: string, exportId?: string | null
): Promise<boolean> {
  const r = await db!.execute({
    sql: `UPDATE export_requests SET status=?, resolved_by=?, export_id=?, resolved_at=? WHERE id=? AND status='pending'`,
    args: [status, resolvedBy, exportId ?? null, Date.now(), id],
  })
  return (r.rowsAffected ?? 0) > 0
}

// INBOUND two-way sync (G4): reverse-map an external tracker issue back to its Klavity export.
// Matches on (type, external_key) — the EXACT key the outbound createIssue stored — and ignores
// failed exports (which never produced an external issue, so external_key is null). Returns the
// most-recent successful export for that key so a webhook can resolve feedbackId + projectId.
export async function findExportByExternalKey(type: string, externalKey: string): Promise<TicketExportRow | null> {
  if (!externalKey) return null
  const r = await db!.execute({
    sql: `SELECT * FROM ticket_exports
          WHERE type=? AND external_key=? AND status='ok'
          ORDER BY created_at DESC LIMIT 1`,
    args: [type, externalKey],
  })
  return r.rows.length ? rowToTicketExport(r.rows[0]) : null
}

// Batch fetch exports for a list of feedback ids. Groups newest-first per feedback id.
// Returns a map feedbackId → TicketExportRow[].
export async function exportsForFeedbackIds(ids: string[]): Promise<Record<string, TicketExportRow[]>> {
  if (!ids.length) return {}
  const placeholders = ids.map(() => "?").join(",")
  const r = await db!.execute({
    sql: `SELECT * FROM ticket_exports WHERE feedback_id IN (${placeholders}) ORDER BY created_at DESC`,
    args: ids,
  })
  const result: Record<string, TicketExportRow[]> = {}
  for (const row of r.rows) {
    const x = rowToTicketExport(row as any)
    if (!result[x.feedbackId]) result[x.feedbackId] = []
    result[x.feedbackId].push(x)
  }
  return result
}

// ── GDPR: data export (Art. 15/20) + account erasure (Art. 17) ──
// All scoped to ONE email. The user only ever sees/erases their OWN data: rows are matched on the
// identity columns that carry the user's email (users.email, *_members.email, feedback.actor_email,
// screenshots.owner_email, ai_calls.actor_email, sessions/login_otps/extension_tokens.email). We do NOT
// touch other tenants' rows.

export type UserDataExport = {
  email: string
  account: any | null
  accountMemberships: any[]
  projectMemberships: any[]
  feedback: any[]
  screenshots: any[]
  aiCalls: any[]
  exportedAt: number
}

export async function exportUserData(email: string): Promise<UserDataExport> {
  const e = email.toLowerCase()
  const rows = async (sql: string, args: any[]) => (await db!.execute({ sql, args })).rows.map((r) => ({ ...(r as any) }))
  const userR = await db!.execute({ sql: "SELECT * FROM users WHERE email=?", args: [e] })
  return {
    email: e,
    account: userR.rows.length ? { ...(userR.rows[0] as any) } : null,
    accountMemberships: await rows("SELECT * FROM account_members WHERE email=?", [e]),
    projectMemberships: await rows("SELECT * FROM project_members WHERE email=?", [e]),
    feedback: await rows("SELECT * FROM feedback WHERE actor_email=?", [e]),
    screenshots: await rows("SELECT id,project_id,s3_key,bucket,content_type,acl,bytes,owner_email,expires_at,created_at FROM screenshots WHERE owner_email=?", [e]),
    aiCalls: await rows("SELECT * FROM ai_calls WHERE actor_email=?", [e]),
    exportedAt: Date.now(),
  }
}

// Erase all of the user's PERSONAL data and return the S3 keys of the screenshots that were deleted so
// the caller can purge the underlying objects. Order: collect screenshot keys → delete dependent rows
// (ticket_exports of the user's feedback) → feedback → screenshots → memberships → credentials → user.
export async function eraseUser(email: string): Promise<{ s3Keys: string[] }> {
  const e = email.toLowerCase()
  const shots = await db!.execute({ sql: "SELECT s3_key FROM screenshots WHERE owner_email=?", args: [e] })
  const s3Keys = shots.rows.map((r: any) => String(r.s3_key))
  // ticket_exports of feedback this user authored (FK-less, so clean up explicitly).
  await db!.execute({ sql: "DELETE FROM ticket_exports WHERE feedback_id IN (SELECT id FROM feedback WHERE actor_email=?)", args: [e] })
  // #722-fix2 (Codex QA, Finding 3): a GDPR erase deletes this user's feedback which may span MULTIPLE
  // projects. Derive the invalidation set from what the DELETE ACTUALLY removed (RETURNING project_id),
  // NOT a prior `SELECT DISTINCT` — otherwise a row inserted for this email in a new project between the
  // select and the delete would be deleted without its project being invalidated (stale count for the TTL).
  const deleted = await db!.execute({ sql: "DELETE FROM feedback WHERE actor_email=? RETURNING project_id", args: [e] })
  const affectedProjectIds = deleted.rows.map((r: any) => String(r.project_id)).filter(Boolean)
  await db!.execute({ sql: "DELETE FROM screenshots WHERE owner_email=?", args: [e] })
  await db!.execute({ sql: "DELETE FROM ai_calls WHERE actor_email=?", args: [e] })
  await db!.execute({ sql: "DELETE FROM account_members WHERE email=?", args: [e] })
  await db!.execute({ sql: "DELETE FROM project_members WHERE email=?", args: [e] })
  await db!.execute({ sql: "DELETE FROM monitoring_consent WHERE email=?", args: [e] })
  await db!.execute({ sql: "DELETE FROM extension_tokens WHERE email=?", args: [e] })
  await db!.execute({ sql: "DELETE FROM notifications WHERE recipient_email=?", args: [e] }) // KD-221
  await db!.execute({ sql: "DELETE FROM login_otps WHERE email=?", args: [e] })
  await db!.execute({ sql: "DELETE FROM sessions WHERE email=?", args: [e] })
  await db!.execute({ sql: "DELETE FROM users WHERE email=?", args: [e] })
  // #722-fix (Codex QA, Finding 2): bust every touched project's dashboard cache now that the rows are gone.
  invalidateDashboardCaches(affectedProjectIds)
  return { s3Keys }
}

// Aggregate "so what" insights for the Overview, computed across ALL of a project's feedback
// (not just the recent 12 the dashboard lists). Cheap GROUP BY queries; degrades to zeros with no DB.
// created_at is stored as a millisecond epoch integer.
// Triage-aware: openBySeverity/hotspots count only accepted (status IN ('open','in_progress','qa_review'));
// recurring and sentiment exclude dismissed; needsTriage counts status='new'.
export async function computeDashboardInsights(projectId: string) {
  const empty = {
    openBySeverity: { high: 0, medium: 0, low: 0, none: 0 },
    recurring: 0,
    needsTriage: 0,
    sentiment: { neg: 0, pos: 0, total: 0 },
    hotspots: [] as { area: string; count: number }[],
    volume7d: [] as number[],
    opened7d: 0, resolved7d: 0,
  }
  if (!db) return empty
  // #722 (P2.2): serve from the short-TTL project-level cache when fresh.
  const cached = dashInsightsCache.get(projectId)
  if (cached && Date.now() - cached.at < DASH_CACHE_TTL_MS) return cached.value
  const seqAtStart = dashGenSeq // Finding 3/2: snapshot the GLOBAL sequence BEFORE querying
  try {
    const now = Date.now()
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000
    // KLA-780: every insight query excludes merged-away rows (merged_into IS NULL) — their evidence and
    // recurrence were already folded onto the survivor, so counting them too would double-count.
    const [sevRows, sentRows, hotRows, volRows, recRow, throughputRows, triageRow] = await Promise.all([
      db.execute({ sql: `SELECT COALESCE(priority,severity,'none') sev, COUNT(*) n FROM feedback WHERE project_id=? AND merged_into IS NULL AND status IN ('open','in_progress','qa_review') GROUP BY sev`, args: [projectId] }),
      db.execute({ sql: `SELECT COALESCE(sentiment,'') s, COUNT(*) n FROM feedback WHERE project_id=? AND merged_into IS NULL AND status!='dismissed' GROUP BY s`, args: [projectId] }),
      db.execute({ sql: `SELECT COALESCE(NULLIF(url_path,''),'(unknown)') area, COUNT(*) n FROM feedback WHERE project_id=? AND merged_into IS NULL AND status IN ('open','in_progress','qa_review') GROUP BY area ORDER BY n DESC LIMIT 6`, args: [projectId] }),
      db.execute({ sql: `SELECT CAST(created_at/86400000 AS INTEGER) d, COUNT(*) n FROM feedback WHERE project_id=? AND merged_into IS NULL AND created_at>? GROUP BY d`, args: [projectId, weekAgo] }),
      db.execute({ sql: `SELECT COUNT(*) n FROM feedback WHERE project_id=? AND merged_into IS NULL AND recurrence_count>=3 AND status!='dismissed'`, args: [projectId] }),
      db.execute({ sql: `SELECT (CASE WHEN status='done' THEN 'resolved' ELSE 'opened' END) k, COUNT(*) n FROM feedback WHERE project_id=? AND merged_into IS NULL AND created_at>? AND status!='dismissed' GROUP BY k`, args: [projectId, weekAgo] }),
      db.execute({ sql: `SELECT COUNT(*) n FROM feedback WHERE project_id=? AND merged_into IS NULL AND status='new'`, args: [projectId] }),
    ])
    const out = JSON.parse(JSON.stringify(empty))
    for (const r of sevRows.rows) { const k = String((r as any).sev); if (k in out.openBySeverity) out.openBySeverity[k] = Number((r as any).n) }
    for (const r of sentRows.rows) { const s = String((r as any).s); const n = Number((r as any).n); out.sentiment.total += n; if (s === "frustrated" || s === "confused") out.sentiment.neg += n; else if (s) out.sentiment.pos += n }
    out.hotspots = hotRows.rows.map((r: any) => ({ area: String(r.area), count: Number(r.n) }))
    out.recurring = recRow.rows.length ? Number((recRow.rows[0] as any).n) : 0
    out.needsTriage = triageRow.rows.length ? Number((triageRow.rows[0] as any).n) : 0
    const byDay: Record<number, number> = {}
    for (const r of volRows.rows) byDay[Number((r as any).d)] = Number((r as any).n)
    const todayIdx = Math.floor(now / 86400000)
    for (let i = 6; i >= 0; i--) out.volume7d.push(byDay[todayIdx - i] || 0)
    for (const r of throughputRows.rows) { const k = String((r as any).k); if (k === "resolved") out.resolved7d = Number((r as any).n); else out.opened7d = Number((r as any).n) }
    // Only successful computations are cached; the catch below returns `empty` WITHOUT caching so a
    // transient DB error never pins zeros for the whole TTL. AND only if we can prove no invalidation
    // touched this project since we started (Finding 3/2) — otherwise we'd pin insights that predate the
    // mutation. Evicted/missing projects default to the floor (>= any pre-prune snapshot) → decline to cache.
    if (dashGenOf(projectId) <= seqAtStart) {
      dashCachePrune(dashInsightsCache)
      dashInsightsCache.set(projectId, { at: Date.now(), value: out })
    }
    return out
  } catch { return empty }
}

// KD-3322: the Sim Reports board has one swim lane per priority. A row's lane is its priority (legacy rows: severity);
// anything that is not urgent/high/low lands in Medium — the exact bucketing the board's renderTriageBoard uses.
export type TriageLane = "urgent" | "high" | "medium" | "low"
export const TRIAGE_LANES: TriageLane[] = ["urgent", "high", "medium", "low"]
const TRIAGE_LANE_SQL = `(CASE WHEN COALESCE(f.priority, f.severity) IN ('urgent','high','low') THEN COALESCE(f.priority, f.severity) ELSE 'medium' END)`
// KLAVITYKLA-256: exclude the bare /app Studio DEMO funnel's sandbox saves (source='studio-demo').
// Those file mock "Acme Finance" findings against studio.klavity.local and must never interleave
// with real client findings in the New-reports triage.
const TRIAGE_WHERE_SQL = `f.project_id=? AND f.status='new'
            AND f.merged_into IS NULL
            AND (f.source IS NULL OR f.source <> 'studio-demo')`
export const TRIAGE_DEFAULT_LIMIT = 200

export type TriageListOpts = {
  /** Only rows in this priority lane. */
  lane?: TriageLane
  /** Keyset cursor: only rows strictly older than this (created_at DESC, id DESC order). */
  before?: { createdAt: number; id: string }
  /** Max rows, 1..200 (default 200). */
  limit?: number
}

// All un-triaged ("new") feedback for a project, newest first — feeds the Triage inbox.
// With opts it returns one page of one lane (KD-3322: a lane loads more as you scroll it).
export async function listTriageFeedback(projectId: string, opts: TriageListOpts = {}): Promise<any[]> {
  return (await queryTriageFeedback(projectId, opts)).items
}

// KD-3322: one page of the triage inbox plus whether more rows follow it (fetches limit+1 to know).
export async function listTriagePage(projectId: string, opts: TriageListOpts = {}): Promise<{ items: any[]; hasMore: boolean }> {
  const limit = clampTriageLimit(opts.limit)
  const page = await queryTriageFeedback(projectId, { ...opts, limit: limit + 1 })
  return { items: page.items.slice(0, limit), hasMore: page.items.length > limit }
}

// KD-3322: how many un-triaged reports each board lane holds in total — the board shows these as the lane counts
// and uses them to know a lane has more rows than the first page loaded.
export async function countTriageByLane(projectId: string): Promise<Record<TriageLane, number>> {
  const out: Record<TriageLane, number> = { urgent: 0, high: 0, medium: 0, low: 0 }
  const r = await db!.execute({
    sql: `SELECT ${TRIAGE_LANE_SQL} AS lane, COUNT(*) AS n FROM feedback f WHERE ${TRIAGE_WHERE_SQL} GROUP BY lane`,
    args: [projectId],
  })
  for (const row of r.rows as any[]) {
    const lane = String(row.lane) as TriageLane
    if (lane in out) out[lane] = Number(row.n) || 0
  }
  return out
}

function clampTriageLimit(limit: unknown): number {
  const n = Math.floor(Number(limit))
  return Number.isFinite(n) && n > 0 ? Math.min(TRIAGE_DEFAULT_LIMIT, n) : TRIAGE_DEFAULT_LIMIT
}

async function queryTriageFeedback(projectId: string, opts: TriageListOpts): Promise<{ items: any[] }> {
  // +1 headroom so listTriagePage can ask for limit+1 even at the 200 cap.
  const limit = Math.min(TRIAGE_DEFAULT_LIMIT + 1, Math.max(1, Math.floor(Number(opts.limit)) || TRIAGE_DEFAULT_LIMIT))
  const where: string[] = [TRIAGE_WHERE_SQL]
  const args: any[] = [projectId]
  if (opts.lane && TRIAGE_LANES.includes(opts.lane)) { where.push(`${TRIAGE_LANE_SQL} = ?`); args.push(opts.lane) }
  if (opts.before && Number.isFinite(Number(opts.before.createdAt))) {
    where.push(`(f.created_at < ? OR (f.created_at = ? AND f.id < ?))`)
    const ts = Number(opts.before.createdAt)
    args.push(ts, ts, String(opts.before.id ?? ""))
  }
  args.push(limit)
  const r = await db!.execute({
    // id DESC breaks created_at ties so the keyset cursor never skips or repeats a row.
    sql: `SELECT f.*, p.name AS sim_name FROM feedback f
          LEFT JOIN personas p ON p.id = f.sim_id
          WHERE ${where.join(" AND ")}
          ORDER BY f.created_at DESC, f.id DESC LIMIT ?`,
    args,
  })
  // JTBD 2.8: the triage inbox now expands each row inline to full evidence (screenshot, replay,
  // console/network context, grounding quote) before you decide. Enrich each row with `hasReplay`
  // (so the row can offer the ▶ Session replay affordance) and the sanitized `clientContext`
  // (console/network/browser context captured at report time). Batch-fetch which of these rows
  // carry a session replay in ONE query — mirrors feedbackIdsWithReplay but kept local to avoid a
  // circular import (feedback-replay.ts imports ./db).
  const ids = r.rows.map((x: any) => String(x.id))
  const replaySet = new Set<string>()
  if (ids.length) {
    const ph = ids.map(() => "?").join(",")
    const rr = await db!.execute({
      sql: `SELECT DISTINCT feedback_id FROM feedback_replays WHERE project_id=? AND feedback_id IN (${ph})`,
      args: [projectId, ...ids],
    }).catch(() => ({ rows: [] as any[] }))
    for (const row of rr.rows) replaySet.add(String((row as any).feedback_id))
  }
  const items = r.rows.map((x: any) => {
    let bug: any = null
    try { bug = x.suggested_bug_json ? JSON.parse(x.suggested_bug_json) : null } catch { bug = null }
    return {
      id: String(x.id),
      // PX4 #411: the reporter's explicit composer Title wins when present + non-empty; otherwise fall
      // back to the historical auto-title (suggested-bug title -> observation -> "Untitled report").
      title: String(
        (x.title != null && String(x.title).trim())
          ? x.title
          : (bug?.title || x.observation || "Untitled report"),
      ),
      observation: x.observation != null ? String(x.observation) : null,
      sentiment: x.sentiment != null ? String(x.sentiment) : null,
      // KLA-168: use priority (renamed from severity); fall back to severity for legacy rows
      priority: (x.priority ?? x.severity) != null ? String(x.priority ?? x.severity) : null,
      urlPath: x.url_path != null ? String(x.url_path) : null,
      urlHost: x.url_host != null ? String(x.url_host) : null,
      screenshotId: x.screenshot_id != null ? String(x.screenshot_id) : null,
      suggestedBug: bug,
      sourceQuote: x.source_quote != null ? String(x.source_quote) : null,
      simName: x.sim_name != null ? String(x.sim_name) : null,
      recurrence: Number(x.recurrence_count ?? 1),
      createdAt: Number(x.created_at),
      // Snap routing: simId distinguishes a human Snap (null) from a Sim/AutoSim report (set), and the
      // tracker key/url lets the New-reports UI show "Filed to Jira · KEY" for autofiled human Snaps.
      simId: x.sim_id != null ? String(x.sim_id) : null,
      planeIssueKey: x.plane_issue_key != null ? String(x.plane_issue_key) : null,
      planeIssueUrl: x.plane_issue_url != null ? String(x.plane_issue_url) : null,
      // KLA-200: human-readable sequential number
      seqNum: x.seq_num != null ? Number(x.seq_num) : null,
      simSeqNum: x.sim_seq_num != null ? Number(x.sim_seq_num) : null, // KD-1074: Sim Report number (<KEY>-SIM-<n>)
      // JTBD 2.8: inline-evidence fields for the expandable triage row.
      hasReplay: replaySet.has(String(x.id)),
      clientContext: x.client_context_json != null ? safeJsonParse(x.client_context_json) : null,
      source: x.source != null ? String(x.source) : (x.sim_id != null ? "sim" : null),
    }
  })
  return { items }
}

// ── KLAVITYKLA-201: Cross-project inbox ──────────────────────────────────────
// Returns per-project new-report counts + top items + regression counts for
// every project in `projectIds`.  Designed to be called once with all IDs the
// caller is authorised to see (auth is enforced by the caller — listProjects).
// We do one query per data type rather than N-per-project to keep this O(1) at
// the DB level regardless of project count.
export async function listInboxForProjects(
  projectIds: string[],
  opts?: { windowMs?: number; topN?: number },
): Promise<{
  projectId: string
  newReportCount: number
  regressionCount: number
  topReports: Array<{ id: string; title: string; priority: string | null; createdAt: number; seqNum: number | null; simSeqNum?: number | null }>
}[]> {
  if (!projectIds.length) return []
  const windowMs = opts?.windowMs ?? 48 * 3600 * 1000   // 48-hour default window
  const topN = Math.min(opts?.topN ?? 5, 10)
  const since = Date.now() - windowMs
  const ph = projectIds.map(() => "?").join(",")

  // 1. Count new reports per project in the time window
  const countR = await db!.execute({
    // KLAVITYKLA-256: sandbox demo saves (source='studio-demo') are excluded from the New-reports count.
    sql: `SELECT project_id, COUNT(*) AS cnt FROM feedback
          WHERE project_id IN (${ph}) AND status='new' AND created_at >= ?
            AND merged_into IS NULL
            AND (source IS NULL OR source <> 'studio-demo')
          GROUP BY project_id`,
    args: [...projectIds, since],
  })
  const newCounts: Record<string, number> = {}
  for (const row of countR.rows) {
    newCounts[String((row as any).project_id)] = Number((row as any).cnt)
  }

  // 2. Count regression findings per project in the time window
  const regR = await db!.execute({
    sql: `SELECT project_id, COUNT(*) AS cnt FROM findings
          WHERE project_id IN (${ph}) AND kind='regression' AND created_at >= ?
          GROUP BY project_id`,
    args: [...projectIds, since],
  })
  const regCounts: Record<string, number> = {}
  for (const row of regR.rows) {
    regCounts[String((row as any).project_id)] = Number((row as any).cnt)
  }

  // 3. Top N new reports per project (window-filtered, ordered newest first)
  // We use a window-function approach: rank per project, take top N.
  // libSQL/SQLite supports ROW_NUMBER() so we use it.
  const topR = await db!.execute({
    sql: `SELECT id, project_id, suggested_bug_json, observation, priority, severity, created_at, seq_num, sim_seq_num
          FROM (
            SELECT *, ROW_NUMBER() OVER (PARTITION BY project_id ORDER BY created_at DESC) AS rn
            FROM feedback
            WHERE project_id IN (${ph}) AND status='new' AND created_at >= ?
              AND merged_into IS NULL
              AND (source IS NULL OR source <> 'studio-demo')
          ) WHERE rn <= ?`,
    args: [...projectIds, since, topN],
  })
  const topMap: Record<string, Array<{ id: string; title: string; priority: string | null; createdAt: number; seqNum: number | null; simSeqNum?: number | null }>> = {}
  for (const x of topR.rows) {
    const pid = String((x as any).project_id)
    let bug: any = null
    try { bug = (x as any).suggested_bug_json ? JSON.parse(String((x as any).suggested_bug_json)) : null } catch { bug = null }
    const title = String(bug?.title || (x as any).observation || "Untitled report")
    if (!topMap[pid]) topMap[pid] = []
    topMap[pid].push({
      id: String((x as any).id),
      title,
      priority: (x as any).priority ?? (x as any).severity != null ? String((x as any).priority ?? (x as any).severity) : null,
      createdAt: Number((x as any).created_at),
      seqNum: (x as any).seq_num != null ? Number((x as any).seq_num) : null,
      simSeqNum: (x as any).sim_seq_num != null ? Number((x as any).sim_seq_num) : null, // KD-1074
    })
  }

  return projectIds.map((pid) => ({
    projectId: pid,
    newReportCount: newCounts[pid] ?? 0,
    regressionCount: regCounts[pid] ?? 0,
    topReports: topMap[pid] ?? [],
  }))
}

// ── Agency per-client OUTCOMES rollup (KLAVITYKLA-310) ──────────────────────────────────────────
// For every project in `projectIds` (caller authorises the list), return the trust-loop outcomes in
// a time window: reports found (all Snap/Sim feedback), regressions caught (findings kind='regression'),
// and guarded-flow walk counts by verdict (green/amber/red) so the caller can compute a pass rate.
// One query per data type (O(1) in project count), mirroring listInboxForProjects. Read-only.
export type AgencyOutcomeRow = {
  projectId: string
  reportsFound: number
  regressionsCaught: number
  guardedGreen: number
  guardedAmber: number
  guardedRed: number
  guardedTotal: number
}

export async function agencyClientOutcomes(
  projectIds: string[],
  opts?: { windowMs?: number },
): Promise<AgencyOutcomeRow[]> {
  if (!projectIds.length) return []
  const windowMs = opts?.windowMs ?? 30 * 24 * 3600 * 1000 // 30-day default window
  const since = Date.now() - windowMs
  const ph = projectIds.map(() => "?").join(",")

  // 1. Reports found per project (every filed report in the window, not just untriaged).
  const repR = await db!.execute({
    sql: `SELECT project_id, COUNT(*) AS cnt FROM feedback
          WHERE project_id IN (${ph}) AND created_at >= ?
            AND merged_into IS NULL
          GROUP BY project_id`,
    args: [...projectIds, since],
  })
  const reports: Record<string, number> = {}
  for (const row of repR.rows) reports[String((row as any).project_id)] = Number((row as any).cnt)

  // 2. Regressions caught per project ("why are fixed things breaking again").
  const regR = await db!.execute({
    sql: `SELECT project_id, COUNT(*) AS cnt FROM findings
          WHERE project_id IN (${ph}) AND kind='regression' AND created_at >= ?
          GROUP BY project_id`,
    args: [...projectIds, since],
  })
  const regs: Record<string, number> = {}
  for (const row of regR.rows) regs[String((row as any).project_id)] = Number((row as any).cnt)

  // 3. Guarded-flow walk verdicts per project (green=pass, amber=warn, red=fail).
  const walkR = await db!.execute({
    sql: `SELECT project_id,
                 SUM(CASE WHEN status='green' THEN 1 ELSE 0 END) AS g,
                 SUM(CASE WHEN status='amber' THEN 1 ELSE 0 END) AS a,
                 SUM(CASE WHEN status='red'   THEN 1 ELSE 0 END) AS r,
                 COUNT(*) AS t
          FROM trail_runs
          WHERE project_id IN (${ph}) AND status IN ('green','amber','red') AND started_at >= ?
          GROUP BY project_id`,
    args: [...projectIds, since],
  })
  const walks: Record<string, { g: number; a: number; r: number; t: number }> = {}
  for (const row of walkR.rows) {
    walks[String((row as any).project_id)] = {
      g: Number((row as any).g ?? 0), a: Number((row as any).a ?? 0),
      r: Number((row as any).r ?? 0), t: Number((row as any).t ?? 0),
    }
  }

  return projectIds.map((pid) => {
    const w = walks[pid] ?? { g: 0, a: 0, r: 0, t: 0 }
    return {
      projectId: pid,
      reportsFound: reports[pid] ?? 0,
      regressionsCaught: regs[pid] ?? 0,
      guardedGreen: w.g, guardedAmber: w.a, guardedRed: w.r, guardedTotal: w.t,
    }
  })
}

/** Every distinct reporter on a project's tickets, for the "Reported by" filter's option list.
 *
 *  The dashboard used to derive this from whichever tickets happened to be loaded, so the dropdown
 *  started as a short list (the payload's truncated preview) and silently grew to the full set once the
 *  board's own 200-row fetch landed — it looked like the filter had reset itself to "everyone".
 *  Answered here instead, from the whole project, so the list is the same whatever is on screen.
 *
 *  Matches listTicketsPaginated's own reporter expression and visibility rules, so it offers exactly the
 *  people that filter can match. `status != 'new'` is deliberately NOT applied: that is only the board's
 *  DEFAULT, and a reporter whose tickets are all un-triaged must still be selectable when the status
 *  filter asks for them. Anonymous reports have no email and are covered by the static "Anonymous" option.
 */
export async function listProjectReporters(projectId: string): Promise<string[]> {
  if (!db) return []
  const r = await db.execute({
    sql: `SELECT DISTINCT LOWER(TRIM(COALESCE(f.contact_email, f.actor_email))) AS email
            FROM feedback f
           WHERE f.project_id=?
             AND f.merged_into IS NULL
             AND NOT (f.status = 'new' AND f.sim_id IS NOT NULL)
             AND TRIM(COALESCE(f.contact_email, f.actor_email, '')) != ''
           ORDER BY email
           LIMIT 500`,
    args: [projectId],
  })
  return r.rows.map((x: any) => String(x.email || "")).filter(Boolean)
}

// Paginated, filterable ticket list for the /tickets view (KLA-169).
// Returns triaged tickets (status != 'new') with optional filters.
export async function listTicketsPaginated(
  projectId: string,
  opts: {
    statuses?: string[]      // e.g. ["open","in_progress"]; empty = all non-new
    priorities?: string[]    // e.g. ["urgent","high"]
    assignee?: string        // exact email match; empty string = unassigned; omit = all
    assignees?: string[]     // multi-assignee list; empty string or __unassigned__ = unassigned
    reporter?: string        // exact reporter email match (contact_email/actor_email); empty string = anonymous; omit = all
    reporters?: string[]     // multi-reporter list; empty string or __unreported__ = anonymous
    source?: "sim" | "human" | "manual" // sim = sim_id IS NOT NULL; human = sim_id IS NULL and not manual; manual = source='manual'
    sources?: string[]       // multi-source list
    label?: string           // exact label id; omit = all labels
    labels?: string[]        // multi-label list
    search?: string          // case-insensitive text search across ticket content
    page?: number            // 1-indexed, default 1
    limit?: number           // default 50, max 200
  }
): Promise<{ tickets: any[]; total: number; page: number; totalPages: number }> {
  // Defense-in-depth (C3-1): coerce to finite integers before these values become LIMIT/OFFSET
  // bindings. Junk (NaN/Infinity/non-numeric) defaults to page 1 / limit 50; page is capped so a
  // huge finite value can't produce a runaway OFFSET.
  const rawPage = Number(opts.page ?? 1)
  const rawLimit = Number(opts.limit ?? 50)
  const page = Number.isFinite(rawPage) ? Math.min(100_000, Math.max(1, Math.trunc(rawPage))) : 1
  const limit = Number.isFinite(rawLimit) ? Math.min(200, Math.max(1, Math.trunc(rawLimit))) : 50
  const offset = (page - 1) * limit

  const conditions: string[] = ["f.project_id=?"]
  const args: any[] = [projectId]

  // KLA-780 round-2 (finding C1-1): NEVER surface a folded-away merged row on the tickets board,
  // /api/v1/tickets, or MCP — independent of any status filter (an explicit statuses:["merged"] must
  // still not resurface it, and it must not inflate `total`). Applies to both the count and rows query
  // (both share `where`).
  conditions.push("f.merged_into IS NULL")

  // A Sim report still awaiting triage (status 'new', sim_id set) lives in Sim Reports only — it reaches the board only after a person
  // accepts it (status → open). The board asks for 'new' (TO DO) explicitly, so this must hold even when statuses includes 'new'.
  conditions.push("NOT (f.status = 'new' AND f.sim_id IS NOT NULL)")
  // Exclude 'new' (un-triaged) by default
  const statuses = (opts.statuses ?? []).filter(Boolean)
  if (statuses.length) {
    conditions.push(`f.status IN (${statuses.map(() => "?").join(",")})`)
    args.push(...statuses)
  } else {
    conditions.push("f.status != 'new'")
  }

  if (opts.priorities && opts.priorities.length) {
    // KD-236: an unset priority is "medium" (the canonical default the UI shows), so the Medium filter includes it.
    conditions.push(`COALESCE(NULLIF(f.priority, ''), 'medium') IN (${opts.priorities.map(() => "?").join(",")})`)
    args.push(...opts.priorities)
  }

  if (opts.assignees && opts.assignees.length) {
    const hasUnassigned = opts.assignees.includes("") || opts.assignees.includes("__unassigned__")
    const named = opts.assignees.filter(a => a && a !== "__unassigned__")
    const aParts: string[] = []
    if (hasUnassigned) aParts.push("(f.assignee IS NULL OR f.assignee='')")
    if (named.length) {
      aParts.push(`f.assignee IN (${named.map(() => "?").join(",")})`)
      args.push(...named)
    }
    if (aParts.length) conditions.push(`(${aParts.join(" OR ")})`)
  } else if (opts.assignee !== undefined) {
    if (opts.assignee === "") {
      conditions.push("(f.assignee IS NULL OR f.assignee='')")
    } else {
      conditions.push("f.assignee=?")
      args.push(opts.assignee)
    }
  }

  // Reporter mirrors assignee's shape, but matches the same COALESCE(contact_email, actor_email) the row
  // projection below uses for `reporterEmail` — so the filter and what the UI actually displays always agree.
  const REPORTER_EXPR = "COALESCE(f.contact_email, f.actor_email)"
  if (opts.reporters && opts.reporters.length) {
    const hasAnon = opts.reporters.includes("") || opts.reporters.includes("__unreported__")
    const named = opts.reporters.filter(r => r && r !== "__unreported__")
    const rParts: string[] = []
    if (hasAnon) rParts.push(`(${REPORTER_EXPR} IS NULL OR ${REPORTER_EXPR}='')`)
    if (named.length) {
      // Compared case/whitespace-insensitively, the same way listProjectReporters normalizes the options
      // it offers. Emails are stored verbatim (setFeedbackContactEmail does not normalize), so an exact
      // match silently dropped a reporter's own tickets whenever a row was filed as "Alice@Example.com "
      // and the dropdown offered the normalized "alice@example.com".
      rParts.push(`LOWER(TRIM(${REPORTER_EXPR})) IN (${named.map(() => "?").join(",")})`)
      args.push(...named.map(r => String(r).trim().toLowerCase()))
    }
    if (rParts.length) conditions.push(`(${rParts.join(" OR ")})`)
  } else if (opts.reporter !== undefined) {
    if (opts.reporter === "") {
      conditions.push(`(${REPORTER_EXPR} IS NULL OR ${REPORTER_EXPR}='')`)
    } else {
      conditions.push(`${REPORTER_EXPR}=?`)
      args.push(opts.reporter)
    }
  }

  const sources = (opts.sources && opts.sources.length) ? opts.sources : (opts.source ? [opts.source] : [])
  if (sources.length) {
    const sParts: string[] = []
    if (sources.includes("sim")) sParts.push("f.sim_id IS NOT NULL")
    if (sources.includes("manual")) sParts.push("f.source='manual'")
    if (sources.includes("human")) sParts.push("(f.sim_id IS NULL AND (f.source IS NULL OR f.source != 'manual'))")
    if (sParts.length) conditions.push(`(${sParts.join(" OR ")})`)
  }

  const labels = (opts.labels && opts.labels.length) ? opts.labels : (opts.label ? [opts.label] : [])
  if (labels.length) {
    conditions.push(`EXISTS (SELECT 1 FROM ticket_labels tl
                             JOIN labels l ON l.id = tl.label_id
                             WHERE tl.feedback_id = f.id AND l.project_id = f.project_id AND tl.label_id IN (${labels.map(() => "?").join(",")}))`)
    args.push(...labels)
  }

  const search = opts.search?.trim()
  if (search) {
    // Treat %, _, and backslash as literal user input rather than LIKE wildcards. ONE backslash per char (ESCAPE '\'):
    // KD-3139 — this used to insert TWO ("\\\\$&"), so the pattern demanded a literal backslash and any search
    // containing "_" or "%" (e.g. "user_id", "50%") found nothing in the List while the Board still matched it.
    const escaped = search.replace(/[\\%_]/g, "\\$&")
    const pattern = `%${escaped}%`
    // Titles and descriptions generated by Sims live in suggested_bug_json; manual-ticket
    // descriptions live in observation, while notes are the editable ticket description. #543: a
    // manual ticket's explicit Title now lives in the dedicated `title` column (no longer crammed
    // into observation), so search must cover it too or a title-only match is missed.
    // KD-3095: a ticket ID typed into search ("109", "#109", "KD-109") must find that ticket by its
    // number (feedback.seq_num) -- the ID is not part of any text column, so the LIKE match alone
    // returned nothing. The key prefix is not checked: results are already project-scoped.
    const idMatch = search.match(/^(?:#|[A-Za-z][A-Za-z0-9]{1,9}-)?(\d{1,15})$/)
    const seq = idMatch ? Number(idMatch[1]) : NaN
    const seqClause = Number.isSafeInteger(seq) && seq > 0 ? "f.seq_num = ? OR " : ""
    conditions.push(`(${seqClause}LOWER(COALESCE(f.title, '')) LIKE LOWER(?) ESCAPE '\\'
                      OR LOWER(COALESCE(f.observation, '')) LIKE LOWER(?) ESCAPE '\\'
                      OR LOWER(COALESCE(f.notes, '')) LIKE LOWER(?) ESCAPE '\\'
                      OR LOWER(COALESCE(f.suggested_bug_json, '')) LIKE LOWER(?) ESCAPE '\\')`)
    if (seqClause) args.push(seq)
    args.push(pattern, pattern, pattern, pattern)
  }

  const where = "WHERE " + conditions.join(" AND ")

  // KLA-833 (recency, issue #2): order by most-recent ACTIVITY, not just cluster-creation time. A
  // brand-new ticket has no last_seen_at → falls back to created_at (so it lands at the top the moment
  // it's filed). A re-reported/deduped ticket bumps last_seen_at to "now" but keeps its original
  // (older) created_at — ordering by created_at alone buried the ticket the reporter JUST re-filed
  // ("where's the report I just submitted?"). COALESCE(last_seen_at, created_at) surfaces both cases;
  // created_at DESC is the stable tiebreak for same-activity rows.
  const [countRow, rows] = await Promise.all([
    db!.execute({ sql: `SELECT COUNT(*) AS n FROM feedback f ${where}`, args }),
    db!.execute({
      sql: `SELECT f.*, p.name AS sim_name FROM feedback f
          LEFT JOIN personas p ON p.id = f.sim_id
          ${where} ORDER BY COALESCE(f.last_seen_at, f.created_at) DESC, f.created_at DESC LIMIT ? OFFSET ?`,
      args: [...args, limit, offset],
    }),
  ])
  const total = Number((countRow.rows[0] as any).n ?? 0)
  const totalPages = Math.max(1, Math.ceil(total / limit))

  const tickets = rows.rows.map((x: any) => {
    let bug: any = null
    try { bug = x.suggested_bug_json ? JSON.parse(String(x.suggested_bug_json)) : null } catch { bug = null }
    return {
      id: String(x.id),
      // PX4 #411: the reporter's explicit composer Title wins when present + non-empty; otherwise fall
      // back to the historical auto-title (suggested-bug title -> observation -> "Untitled report").
      title: String(
        (x.title != null && String(x.title).trim())
          ? x.title
          : (bug?.title || x.observation || "Untitled report"),
      ),
      observation: x.observation != null ? String(x.observation) : null,
      sentiment: x.sentiment != null ? String(x.sentiment) : null,
      priority: (x.priority ?? x.severity) != null ? String(x.priority ?? x.severity) : null,
      status: x.status != null ? String(x.status) : "open",
      assignee: x.assignee != null ? String(x.assignee) : null,
      // QPQ-31: the detail popup's Reporter row also opens from the board/list, not just from
      // /api/dashboard, so this projection needs the same field. The SELECT is `f.*`, so both
      // columns are already in hand.
      reporterEmail: (x.contact_email ?? x.actor_email) != null ? String(x.contact_email ?? x.actor_email) : null,
      notes: x.notes != null ? String(x.notes) : null,
      urlPath: x.url_path != null ? String(x.url_path) : null,
      urlHost: x.url_host != null ? String(x.url_host) : null,
      screenshotId: x.screenshot_id != null ? String(x.screenshot_id) : null,
      suggestedBug: bug,
      sourceQuote: x.source_quote != null ? String(x.source_quote) : null,
      simId: x.sim_id != null ? String(x.sim_id) : null,
      simName: x.sim_name != null ? String(x.sim_name) : null,
      planeIssueKey: x.plane_issue_key != null ? String(x.plane_issue_key) : null,
      planeIssueUrl: x.plane_issue_url != null ? String(x.plane_issue_url) : null,
      recurrence: Number(x.recurrence_count ?? 1),
      recurrenceCount: Number(x.recurrence_count ?? 1),
      createdAt: Number(x.created_at),
      updatedAt: x.updated_at != null ? Number(x.updated_at) : null,
    lastSeenAt: x.last_seen_at != null ? Number(x.last_seen_at) : null,
      source: x.source === "autosim" ? "autosim" : (x.sim_id != null ? "sim" : (x.source === "manual" ? "manual" : "human")),
      // KLA-200: human-readable sequential number
      seqNum: x.seq_num != null ? Number(x.seq_num) : null,
      simSeqNum: x.sim_seq_num != null ? Number(x.sim_seq_num) : null, // KD-1074: Sim Report number (<KEY>-SIM-<n>)
    }
  })

  return { tickets, total, page, totalPages }
}

export type DeletedTicketInfo = {
  id: string; assignee: string | null; reporter: string | null; title: string; seqNum: number | null
}

export async function deleteTicketsBulk(
  projectId: string,
  ticketIds: string[],
  actor: string | null = null,
): Promise<{ deleted: number; ticketIds: string[]; tickets: DeletedTicketInfo[] }> {
  const cleanIds = Array.isArray(ticketIds)
    ? ticketIds.map(String).map(s => s.trim()).filter(Boolean).slice(0, 200)
    : []
  if (!cleanIds.length) return { deleted: 0, ticketIds: [], tickets: [] }

  const placeholders = cleanIds.map(() => "?").join(",")
  // KD-3134: also read who to notify (assignee + reporter) and the title, since the row is gone afterwards.
  const existingRows = await db!.execute({
    sql: `SELECT id, assignee, contact_email, actor_email, title, suggested_bug_json, observation, seq_num
          FROM feedback WHERE project_id = ? AND id IN (${placeholders})`,
    args: [projectId, ...cleanIds],
  })
  const tickets: DeletedTicketInfo[] = existingRows.rows.filter((r: any) => r.id).map((r: any) => ({
    id: String(r.id),
    assignee: _notifEmail(r.assignee),
    reporter: _notifEmail(r.contact_email) || _notifEmail(r.actor_email),
    title: effectiveTicketTitle(r),
    seqNum: r.seq_num != null ? Number(r.seq_num) : null,
  }))
  const validIds = tickets.map(t => t.id)
  if (!validIds.length) return { deleted: 0, ticketIds: [], tickets: [] }

  const validPlaceholders = validIds.map(() => "?").join(",")

  // "Deleted tickets" bin: a restorable copy is written in the SAME batch as the delete below.
  const binStmts = await snapshotStatements(db!, projectId, validIds, actor) as Array<{ sql: string; args: any[] }>

  const stmts: Array<{ sql: string; args: any[] }> = [
    ...binStmts,
    { sql: `DELETE FROM ticket_comments WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM ticket_labels WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM ticket_exports WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM activity_events WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM feedback_occurrences WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM feedback_replays WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM ticket_viewers WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM ticket_assignment_invites WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM export_requests WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM export_outbox WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `UPDATE submission_keys SET feedback_id=NULL WHERE feedback_id IN (${validPlaceholders})`, args: validIds },
    { sql: `DELETE FROM feedback WHERE project_id = ? AND id IN (${validPlaceholders})`, args: [projectId, ...validIds] },
  ]

  await db!.batch(stmts, "write")
  invalidateDashboardCache(projectId)

  return { deleted: validIds.length, ticketIds: validIds, tickets }
}

// ── sim_runs — on-demand Sim run records ─────────────────────────────────────
// One row per manual trigger: captures who ran, what URL, which Sims, and the
// full reactions payload so the dashboard can show run history.

export type SimRunStatus = "done" | "error"

export type SimRunRow = {
  id: string
  projectId: string
  url: string
  status: SimRunStatus
  simIds: string[] | null   // null = all project Sims
  screenshotId: string | null
  reactions: any[] | null   // SimReview[]
  label: string | null
  errorMsg: string | null
  actorEmail: string | null
  /** TRUE start of the run (when the work began), NOT the insert time — KLAVITYKLA-371. */
  createdAt: number
  /** TRUE finish, or null while the run is still in progress. */
  finishedAt: number | null
  /**
   * Derived wall-clock duration (finishedAt - createdAt) in ms, or null for an in-progress run.
   * Exposed so run latency is queryable/observable (KLAVITYKLA-371) — this is what
   * substantiates or corrects the "~30 seconds" claim and surfaces latency regressions.
   * Clamped at 0: a clock skew / bad backfill must never report a negative duration.
   */
  durationMs: number | null
}

function rowToSimRun(x: any): SimRunRow {
  let reactions: any[] | null = null
  try { reactions = x.reactions_json ? JSON.parse(String(x.reactions_json)) : null } catch { reactions = null }
  let simIds: string[] | null = null
  try { simIds = x.sim_ids_json ? JSON.parse(String(x.sim_ids_json)) : null } catch { simIds = null }
  const createdAt = Number(x.created_at)
  const finishedAt = x.finished_at != null ? Number(x.finished_at) : null
  return {
    id: String(x.id),
    projectId: String(x.project_id),
    url: String(x.url),
    status: String(x.status ?? "done") as SimRunStatus,
    simIds,
    screenshotId: x.screenshot_id != null ? String(x.screenshot_id) : null,
    reactions,
    label: x.label != null ? String(x.label) : null,
    errorMsg: x.error_msg != null ? String(x.error_msg) : null,
    actorEmail: x.actor_email != null ? String(x.actor_email) : null,
    createdAt,
    finishedAt,
    durationMs: finishedAt != null && Number.isFinite(createdAt) ? Math.max(0, finishedAt - createdAt) : null,
  }
}

/**
 * Insert a sim_runs row.
 *
 * KLAVITYKLA-371: `created_at` is the run's TRUE START, not the insert time. Callers that
 * insert after the work completes MUST pass `startedAt` — a timestamp captured BEFORE the
 * work began — otherwise created_at collapses onto the insert moment and the run reports a
 * 0ms duration (the bug: all production runs read 0.0s).
 *
 * `finished_at` is deliberately NOT defaulted to now. Omit it to record an in-progress run
 * (finished_at stays NULL, durationMs is null) and call `finishSimRun` when the work ends.
 */
export async function insertSimRun(input: {
  projectId: string; url: string; simIds?: string[] | null; screenshotId?: string | null
  reactions?: any[] | null; label?: string | null; errorMsg?: string | null
  actorEmail?: string | null; status?: SimRunStatus
  /** TRUE start of the work. Defaults to now (correct only for insert-then-run callers). */
  startedAt?: number
  /** TRUE finish. Omit/null ⇒ run is in progress and finished_at stays NULL. */
  finishedAt?: number | null
}): Promise<string> {
  const id = "simrun_" + crypto.randomUUID()
  const now = Number.isFinite(input.startedAt as number) ? (input.startedAt as number) : Date.now()
  await db!.execute({
    sql: `INSERT INTO sim_runs (id,project_id,url,status,sim_ids_json,screenshot_id,reactions_json,label,error_msg,actor_email,created_at,finished_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, input.projectId, input.url, input.status ?? "done",
           input.simIds != null ? JSON.stringify(input.simIds) : null,
           input.screenshotId ?? null,
           input.reactions != null ? JSON.stringify(input.reactions) : null,
           input.label ?? null, input.errorMsg ?? null, input.actorEmail ?? null,
           now, input.finishedAt ?? null],
  })
  return id
}

/**
 * Close out an in-progress run: stamp the TRUE finish (and optionally the terminal status,
 * reactions and error). Idempotent-ish — a second call simply overwrites finished_at.
 * KLAVITYKLA-371.
 */
export async function finishSimRun(id: string, input?: {
  status?: SimRunStatus; reactions?: any[] | null; errorMsg?: string | null; finishedAt?: number
}): Promise<void> {
  const finishedAt = Number.isFinite(input?.finishedAt as number) ? (input!.finishedAt as number) : Date.now()
  const sets: string[] = ["finished_at=?"]
  const args: any[] = [finishedAt]
  if (input?.status != null) { sets.push("status=?"); args.push(input.status) }
  if (input?.reactions !== undefined) { sets.push("reactions_json=?"); args.push(input.reactions != null ? JSON.stringify(input.reactions) : null) }
  if (input?.errorMsg !== undefined) { sets.push("error_msg=?"); args.push(input.errorMsg ?? null) }
  args.push(id)
  await db!.execute({ sql: `UPDATE sim_runs SET ${sets.join(", ")} WHERE id=?`, args })
}

export async function getSimRun(id: string): Promise<SimRunRow | null> {
  const r = await db!.execute({ sql: "SELECT * FROM sim_runs WHERE id=?", args: [id] })
  return r.rows.length ? rowToSimRun(r.rows[0]) : null
}

export async function listSimRuns(projectId: string, limit = 20, offset = 0): Promise<SimRunRow[]> {
  const r = await db!.execute({
    // id tiebreak keeps page boundaries stable when several runs share a created_at.
    sql: "SELECT * FROM sim_runs WHERE project_id=? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
    args: [projectId, limit, offset],
  })
  return r.rows.map(rowToSimRun)
}

export async function countSimRuns(projectId: string): Promise<number> {
  const r = await db!.execute({ sql: "SELECT COUNT(*) AS n FROM sim_runs WHERE project_id=?", args: [projectId] })
  return Number((r.rows[0] as any)?.n || 0)
}

// The most recent 'done' run of the SAME url in this project that finished BEFORE the given
// run — the baseline the run-history diff compares against (JTBD 3.8: "why is this broken again").
// Returns null when there is no earlier same-url run to compare to.
export async function previousSimRunForUrl(
  projectId: string, url: string, beforeCreatedAt: number, beforeId: string,
): Promise<SimRunRow | null> {
  const r = await db!.execute({
    sql: `SELECT * FROM sim_runs
          WHERE project_id=? AND url=? AND status='done' AND (created_at < ? OR (created_at = ? AND id <> ?))
          ORDER BY created_at DESC LIMIT 1`,
    args: [projectId, url, beforeCreatedAt, beforeCreatedAt, beforeId],
  })
  return r.rows.length ? rowToSimRun(r.rows[0]) : null
}

// ── KLA-174: Flat per-project ticket labels ──────────────────────────────────

export type LabelRow = { id: string; projectId: string; name: string; color: string; createdAt: number }

function rowToLabel(x: any): LabelRow {
  return { id: String(x.id), projectId: String(x.project_id), name: String(x.name), color: String(x.color), createdAt: Number(x.created_at) }
}

export async function createLabel(projectId: string, name: string, color: string): Promise<LabelRow> {
  const id = "lbl_" + crypto.randomUUID()
  const now = Date.now()
  await db!.execute({
    sql: "INSERT INTO labels (id, project_id, name, color, created_at) VALUES (?,?,?,?,?)",
    args: [id, projectId, name.trim(), color, now],
  })
  return { id, projectId, name: name.trim(), color, createdAt: now }
}

export async function listLabels(projectId: string): Promise<LabelRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM labels WHERE project_id=? ORDER BY name ASC",
    args: [projectId],
  })
  return r.rows.map(rowToLabel)
}

export async function updateLabel(projectId: string, labelId: string, name: string, color: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE labels SET name=?, color=? WHERE id=? AND project_id=?",
    args: [name.trim(), color, labelId, projectId],
  })
  return Number(r.rowsAffected) > 0
}

export async function deleteLabel(projectId: string, labelId: string): Promise<boolean> {
  const owned = await db!.execute({
    sql: "SELECT 1 FROM labels WHERE id=? AND project_id=? LIMIT 1",
    args: [labelId, projectId],
  })
  if (!owned.rows.length) return false
  await db!.execute({ sql: "DELETE FROM ticket_labels WHERE label_id=?", args: [labelId] })
  const r = await db!.execute({ sql: "DELETE FROM labels WHERE id=? AND project_id=?", args: [labelId, projectId] })
  return Number(r.rowsAffected) > 0
}

// Both return whether the ticket's label set actually changed (false = already attached / not attached), so
// bulk callers only notify for tickets that really changed.
export async function attachLabel(labelId: string, feedbackId: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "INSERT OR IGNORE INTO ticket_labels (label_id, feedback_id, created_at) VALUES (?,?,?)",
    args: [labelId, feedbackId, Date.now()],
  })
  return (r.rowsAffected ?? 0) > 0
}

export async function detachLabel(labelId: string, feedbackId: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "DELETE FROM ticket_labels WHERE label_id=? AND feedback_id=?",
    args: [labelId, feedbackId],
  })
  return (r.rowsAffected ?? 0) > 0
}

export async function labelsForFeedback(feedbackId: string): Promise<LabelRow[]> {
  const r = await db!.execute({
    sql: `SELECT l.* FROM labels l
          JOIN ticket_labels tl ON tl.label_id = l.id
          WHERE tl.feedback_id=? ORDER BY l.name ASC`,
    args: [feedbackId],
  })
  return r.rows.map(rowToLabel)
}

// Batch: returns map feedbackId → LabelRow[]
export async function labelsForFeedbackBatch(feedbackIds: string[]): Promise<Record<string, LabelRow[]>> {
  if (!feedbackIds.length) return {}
  const placeholders = feedbackIds.map(() => "?").join(",")
  const r = await db!.execute({
    sql: `SELECT tl.feedback_id, l.id, l.project_id, l.name, l.color, l.created_at
          FROM ticket_labels tl JOIN labels l ON l.id = tl.label_id
          WHERE tl.feedback_id IN (${placeholders}) ORDER BY l.name ASC`,
    args: feedbackIds,
  })
  const out: Record<string, LabelRow[]> = {}
  for (const x of r.rows as any[]) {
    const fid = String(x.feedback_id)
    if (!out[fid]) out[fid] = []
    out[fid].push({ id: String(x.id), projectId: String(x.project_id), name: String(x.name), color: String(x.color), createdAt: Number(x.created_at) })
  }
  return out
}

// KLA-175: persist AI-suggested label IDs for a feedback row (ghost chips).
export async function setSuggestedLabels(feedbackId: string, labelIds: string[]): Promise<void> {
  await db!.execute({
    sql: "UPDATE feedback SET suggested_label_ids_json=? WHERE id=?",
    args: [JSON.stringify(labelIds), feedbackId],
  })
}

// JTBD 1.10: overwrite a feedback row's observation (used by the post-intake AI title drafter for a
// screenshot-only report that was inserted with a deterministic fallback title). Project-scoped so a
// stray/attacker-supplied feedbackId can't rewrite another tenant's row.
export async function setFeedbackObservation(feedbackId: string, projectId: string, observation: string): Promise<void> {
  // KLA-739 (C2-5): advance updated_at so card-visible content changes bust the immutable OG cache
  // (the OG version folds MAX(updated_at,last_seen_at,created_at) → a new version → a new S3 key).
  // MONOTONIC beyond ALL key timestamps (C2-5) so a same-ms edit, clock rollback, or dominant
  // last_seen_at still strictly advances the version.
  await db!.execute({
    sql: `UPDATE feedback SET observation=?, updated_at=${MONOTONIC_UPDATED_AT_SQL} WHERE id=? AND project_id=?`,
    args: [observation, Date.now(), feedbackId, projectId],
  })
}

// KLA-554: stamp the AI-generated ticket title onto a row's dedicated `title` column, leaving the full
// report body (`observation`) UNTOUCHED. Fire-and-forget from the intake path. Guarded WHERE the title
// column is still empty/NULL so we NEVER clobber a human-supplied title (the widget/composer stores an
// explicit title verbatim, and a MANUAL ticket always has one) — this only fills the gap where cards
// otherwise fell back to the raw first line of `observation`. Project-scoped so a stray/attacker
// feedbackId can't retitle another tenant's row. Returns true iff this call actually set the title.
export async function updateFeedbackTitle(feedbackId: string, projectId: string, title: string): Promise<boolean> {
  // KLA-739 (C2-5): advance updated_at so an async AI-title update (after a screenshot-only report's
  // fallback-title OG pre-render) busts the immutable OG cache — otherwise the stale fallback-title PNG
  // stays cached for a year. MONOTONIC beyond ALL key timestamps (C2-5). Only fires when the guard
  // matches (title still empty), same as before.
  const r = await db!.execute({
    sql: `UPDATE feedback SET title=?, updated_at=${MONOTONIC_UPDATED_AT_SQL} WHERE id=? AND project_id=? AND (title IS NULL OR title='')`,
    args: [title, Date.now(), feedbackId, projectId],
  })
  return Number(r.rowsAffected) > 0
}

// KD-158: unlike updateFeedbackTitle (one-time fill for a blank AI-generated title), this lets a
// user rename an already-titled ticket, any number of times, via the dashboard's title editor.
export async function renameFeedbackTitle(feedbackId: string, projectId: string, title: string): Promise<boolean> {
  const r = await db!.execute({
    sql: `UPDATE feedback SET title=?, updated_at=${MONOTONIC_UPDATED_AT_SQL} WHERE id=? AND project_id=?`,
    args: [title, Date.now(), feedbackId, projectId],
  })
  return Number(r.rowsAffected) > 0
}

// KD-162: append the async AI screenshot caption to a screenshot-only report's fallback description —
// but ONLY if `observation` still exactly matches what intake set it to (`expectedCurrent`). If a human
// edited the description in the meantime (the dashboard's click-to-edit), this compare-and-swap silently
// no-ops instead of clobbering their edit; the caller treats a false return as "skipped, not an error."
export async function appendObservationIfUnchanged(
  feedbackId: string, projectId: string, expectedCurrent: string, next: string,
): Promise<boolean> {
  const r = await db!.execute({
    sql: `UPDATE feedback SET observation=?, updated_at=${MONOTONIC_UPDATED_AT_SQL} WHERE id=? AND project_id=? AND observation=?`,
    args: [next, Date.now(), feedbackId, projectId, expectedCurrent],
  })
  return Number(r.rowsAffected) > 0
}

// #738: overwrite a ticket's markup layer (annotations_json) after a triager re-annotates the evidence
// screenshot in the dashboard. Project-scoped. The CLEAN original screenshot S3 object is never touched —
// this only rewrites the vector shapes the read pipeline (buildAnnotationSvg / mountAnnotationOverlay)
// composites over it, so nothing is lost and re-editing keeps working. Returns the PRIOR annotations_json
// (raw string, or null) so the caller can archive it on the activity event for audit/recovery. `annJson`
// is the already-sanitized `{w,h,shapes,selector?}` payload string (server sanitizes with the SAME Shape
// allowlist as intake). Returns undefined when the row/project doesn't match (caller treats as not-found).
export async function updateFeedbackAnnotations(
  feedbackId: string,
  projectId: string,
  annJson: string,
): Promise<{ prior: string | null } | undefined> {
  const sel = await db!.execute({
    sql: "SELECT annotations_json FROM feedback WHERE id=? AND project_id=?",
    args: [feedbackId, projectId],
  })
  if (!sel.rows.length) return undefined
  const prior = (sel.rows[0] as any).annotations_json
  const r = await db!.execute({
    sql: "UPDATE feedback SET annotations_json=? WHERE id=? AND project_id=?",
    args: [annJson, feedbackId, projectId],
  })
  if (Number(r.rowsAffected) < 1) return undefined
  return { prior: prior != null ? String(prior) : null }
}

// KLAVITYKLA-438 "Record me" (Phase 2): update ONE recording's transcript fields in-place inside the
// row's recordings_json array, keyed by the recording's stable `id`. We extend the recording objects
// (rather than add a sibling column) so the transcript travels with the clip it belongs to and the GET
// report read exposes it for free via the existing `...r` spread. `status` ∈ pending|done|failed|none;
// `transcript` = { text, segments } on done (omit/undefined leaves any prior transcript untouched).
// Returns false when the row/recording can't be found or the JSON is unparseable (best-effort caller).
export async function setRecordingTranscript(
  feedbackId: string,
  projectId: string,
  recordingId: string,
  // PX4 #471: 'skipped' = intentionally not transcribed (e.g. clip too large to POST). Carries a reason.
  status: "pending" | "done" | "failed" | "none" | "skipped",
  transcript?: { text: string; segments: any[] | null } | null,
  reason?: string | null,
): Promise<boolean> {
  const r = await db!.execute({
    sql: "SELECT recordings_json FROM feedback WHERE id=? AND project_id=?",
    args: [feedbackId, projectId],
  })
  const row = r.rows[0] as any
  if (!row || row.recordings_json == null) return false
  let recs: any[]
  try { recs = JSON.parse(String(row.recordings_json)) } catch { return false }
  if (!Array.isArray(recs)) return false
  let found = false
  for (const rec of recs) {
    if (rec && String(rec.id) === String(recordingId)) {
      rec.transcript_status = status
      if (transcript !== undefined) rec.transcript_json = transcript
      // Store the human-readable reason for a skipped/failed clip so the UI can explain it (not a spinner).
      if (reason !== undefined) rec.transcript_reason = reason
      found = true
      break
    }
  }
  if (!found) return false
  await db!.execute({
    sql: "UPDATE feedback SET recordings_json=? WHERE id=? AND project_id=?",
    args: [JSON.stringify(recs), feedbackId, projectId],
  })
  return true
}

// KLAVITYKLA-480: mirror of setRecordingTranscript, but for an UPLOADED file attachment (attachments_json,
// PX4 #425). We transcribe video/* uploads too (spoken notes in an uploaded clip), storing the transcript
// in-place on the matching attachment object keyed by its stable S3 `key` (attachments carry no `id`).
// The transcript fields ride WITH the attachment, so the GET report read surfaces them for free via the
// existing `attachments: safeJsonParse(x.attachments_json)` spread. `status` ∈ pending|done|failed|none|
// skipped; `transcript` = { text, segments } on done (undefined leaves any prior transcript untouched).
// Returns false when the row/attachment can't be found or the JSON is unparseable (best-effort caller).
export async function setFeedbackAttachmentTranscript(
  feedbackId: string,
  projectId: string,
  attachmentKey: string,
  status: "pending" | "done" | "failed" | "none" | "skipped",
  transcript?: { text: string; segments: any[] | null } | null,
  reason?: string | null,
): Promise<boolean> {
  const r = await db!.execute({
    sql: "SELECT attachments_json FROM feedback WHERE id=? AND project_id=?",
    args: [feedbackId, projectId],
  })
  const row = r.rows[0] as any
  if (!row || row.attachments_json == null) return false
  let atts: any[]
  try { atts = JSON.parse(String(row.attachments_json)) } catch { return false }
  if (!Array.isArray(atts)) return false
  let found = false
  for (const att of atts) {
    if (att && String(att.key) === String(attachmentKey)) {
      att.transcript_status = status
      if (transcript !== undefined) att.transcript_json = transcript
      if (reason !== undefined) att.transcript_reason = reason
      found = true
      break
    }
  }
  if (!found) return false
  await db!.execute({
    sql: "UPDATE feedback SET attachments_json=? WHERE id=? AND project_id=?",
    args: [JSON.stringify(atts), feedbackId, projectId],
  })
  return true
}

// KLA-175: return the suggested LabelRows for a feedback item (resolves IDs → full rows).
export async function getSuggestedLabels(feedbackId: string, projectId: string): Promise<LabelRow[]> {
  const r = await db!.execute({
    sql: "SELECT suggested_label_ids_json FROM feedback WHERE id=? AND project_id=?",
    args: [feedbackId, projectId],
  })
  const row = r.rows[0] as any
  if (!row) return []
  let ids: string[] = []
  try { ids = JSON.parse(String(row.suggested_label_ids_json || "[]")) } catch { return [] }
  if (!Array.isArray(ids) || !ids.length) return []
  const all = await listLabels(projectId)
  const idSet = new Set(ids)
  return all.filter(l => idSet.has(l.id))
}

// Same suggestions as getSuggestedLabels, but ALSO reports whether they were ever COMPUTED. The column is NULL
// until suggestLabelsForFeedback() has stored a result; a stored "[]" means "computed — no label fits". The
// suggest-labels endpoint uses this so an empty result is not re-generated (an AI call) on every request.
// An unparsable value is treated as not computed so it self-heals on the next generation.
export async function getSuggestedLabelsState(feedbackId: string, projectId: string): Promise<{ computed: boolean; labels: LabelRow[] }> {
  const r = await db!.execute({
    sql: "SELECT suggested_label_ids_json FROM feedback WHERE id=? AND project_id=?",
    args: [feedbackId, projectId],
  })
  const row = r.rows[0] as any
  if (!row || row.suggested_label_ids_json == null) return { computed: false, labels: [] }
  let ids: unknown
  try { ids = JSON.parse(String(row.suggested_label_ids_json)) } catch { return { computed: false, labels: [] } }
  if (!Array.isArray(ids)) return { computed: false, labels: [] }
  if (!ids.length) return { computed: true, labels: [] }
  const all = await listLabels(projectId)
  const idSet = new Set(ids)
  return { computed: true, labels: all.filter(l => idSet.has(l.id)) }
}

// ── KLA-255: needsConfirm queue — pending_sim_matches CRUD ──────────────────

export type PendingSimMatch = {
  id: string
  projectId: string
  transcriptId: string
  personaName: string
  candidates: { simId: string; name: string; role: string }[]
  status: "pending" | "confirmed" | "rejected"
  chosenSimId: string | null
  resolvedBy: string | null
  createdAt: number
  updatedAt: number
}

function rowToPendingSimMatch(x: any): PendingSimMatch {
  let candidates: { simId: string; name: string; role: string }[] = []
  try { candidates = JSON.parse(String(x.candidates_json || "[]")) } catch { candidates = [] }
  return {
    id: String(x.id),
    projectId: String(x.project_id),
    transcriptId: String(x.transcript_id),
    personaName: String(x.persona_name),
    candidates,
    status: (String(x.status || "pending")) as PendingSimMatch["status"],
    chosenSimId: x.chosen_sim_id != null ? String(x.chosen_sim_id) : null,
    resolvedBy: x.resolved_by != null ? String(x.resolved_by) : null,
    createdAt: Number(x.created_at),
    updatedAt: Number(x.updated_at),
  }
}

// Insert one pending match item. Returns the generated id.
export async function insertPendingSimMatch(args: {
  projectId: string
  transcriptId: string
  personaName: string
  candidates: { simId: string; name: string; role: string }[]
}): Promise<string> {
  const id = "psm_" + crypto.randomUUID()
  const now = Date.now()
  await db!.execute({
    sql: `INSERT INTO pending_sim_matches (id, project_id, transcript_id, persona_name, candidates_json, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
    args: [id, args.projectId, args.transcriptId, args.personaName, JSON.stringify(args.candidates), now, now],
  })
  return id
}

// List pending (or all) sim matches for a project, newest first.
export async function listPendingSimMatches(projectId: string, opts?: { status?: string }): Promise<PendingSimMatch[]> {
  const status = opts?.status ?? "pending"
  const r = await db!.execute({
    sql: `SELECT * FROM pending_sim_matches WHERE project_id=? AND status=? ORDER BY created_at DESC`,
    args: [projectId, status],
  })
  return r.rows.map(rowToPendingSimMatch)
}

// Get one match by id, scoped to project (tenant safety).
export async function getPendingSimMatch(projectId: string, id: string): Promise<PendingSimMatch | null> {
  const r = await db!.execute({
    sql: `SELECT * FROM pending_sim_matches WHERE id=? AND project_id=?`,
    args: [id, projectId],
  })
  if (!r.rows.length) return null
  return rowToPendingSimMatch(r.rows[0])
}

// Confirm: record chosen simId, set status = 'confirmed'.
export async function confirmPendingSimMatch(projectId: string, id: string, chosenSimId: string, resolvedBy: string): Promise<boolean> {
  const now = Date.now()
  const r = await db!.execute({
    sql: `UPDATE pending_sim_matches SET status='confirmed', chosen_sim_id=?, resolved_by=?, updated_at=?
          WHERE id=? AND project_id=? AND status='pending'`,
    args: [chosenSimId, resolvedBy, now, id, projectId],
  })
  return (r.rowsAffected ?? 0) > 0
}

// Reject: set status = 'rejected', clear any chosen_sim_id.
export async function rejectPendingSimMatch(projectId: string, id: string, resolvedBy: string): Promise<boolean> {
  const now = Date.now()
  const r = await db!.execute({
    sql: `UPDATE pending_sim_matches SET status='rejected', chosen_sim_id=NULL, resolved_by=?, updated_at=?
          WHERE id=? AND project_id=? AND status='pending'`,
    args: [resolvedBy, now, id, projectId],
  })
  return (r.rowsAffected ?? 0) > 0
}

// ── KLA-254: sim_review_schedules — per-project recurring Sim review schedules ─────────────
// frequency: 'daily' | 'weekly'. next_run_at is advanced by the runner after each fire.

export type SimReviewScheduleFrequency = "daily" | "weekly"

export type SimReviewScheduleRow = {
  id: string
  projectId: string
  targetUrl: string
  frequency: SimReviewScheduleFrequency
  simIds: string[] | null   // null = all project Sims
  enabled: boolean
  nextRunAt: number
  lastRunAt: number | null
  createdBy: string
  createdAt: number
  updatedAt: number
}

function rowToSimReviewSchedule(x: any): SimReviewScheduleRow {
  let simIds: string[] | null = null
  try { simIds = x.sim_ids_json ? JSON.parse(String(x.sim_ids_json)) : null } catch { simIds = null }
  return {
    id: String(x.id),
    projectId: String(x.project_id),
    targetUrl: String(x.target_url),
    frequency: (String(x.frequency || "daily")) as SimReviewScheduleFrequency,
    simIds,
    enabled: Number(x.enabled) !== 0,
    nextRunAt: Number(x.next_run_at),
    lastRunAt: x.last_run_at != null ? Number(x.last_run_at) : null,
    createdBy: String(x.created_by),
    createdAt: Number(x.created_at),
    updatedAt: Number(x.updated_at),
  }
}

/** Compute next_run_at from a base timestamp and a frequency. */
export function nextRunAfter(baseMs: number, frequency: SimReviewScheduleFrequency): number {
  const ONE_DAY_MS = 24 * 60 * 60 * 1000
  const ONE_WEEK_MS = 7 * ONE_DAY_MS
  return baseMs + (frequency === "weekly" ? ONE_WEEK_MS : ONE_DAY_MS)
}

export async function createSimReviewSchedule(input: {
  projectId: string
  targetUrl: string
  frequency: SimReviewScheduleFrequency
  simIds?: string[] | null
  createdBy: string
  firstRunAt?: number
}): Promise<SimReviewScheduleRow> {
  const id = "srs_" + crypto.randomUUID()
  const now = Date.now()
  const nextRunAt = input.firstRunAt ?? now   // default: due immediately (first run ASAP)
  await db!.execute({
    sql: `INSERT INTO sim_review_schedules
            (id, project_id, target_url, frequency, sim_ids_json, enabled, next_run_at, last_run_at, created_by, created_at, updated_at)
          VALUES (?,?,?,?,?,1,?,NULL,?,?,?)`,
    args: [
      id, input.projectId, input.targetUrl, input.frequency,
      input.simIds != null ? JSON.stringify(input.simIds) : null,
      nextRunAt, input.createdBy, now, now,
    ],
  })
  return {
    id, projectId: input.projectId, targetUrl: input.targetUrl, frequency: input.frequency,
    simIds: input.simIds ?? null, enabled: true, nextRunAt, lastRunAt: null,
    createdBy: input.createdBy, createdAt: now, updatedAt: now,
  }
}

export async function listSimReviewSchedules(projectId: string): Promise<SimReviewScheduleRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM sim_review_schedules WHERE project_id=? ORDER BY created_at DESC",
    args: [projectId],
  })
  return r.rows.map(rowToSimReviewSchedule)
}

/** Fetch all enabled schedules whose next_run_at <= nowMs (across ALL projects). */
export async function listDueSimReviewSchedules(nowMs: number): Promise<SimReviewScheduleRow[]> {
  const r = await db!.execute({
    sql: "SELECT * FROM sim_review_schedules WHERE enabled=1 AND next_run_at<=? ORDER BY next_run_at ASC",
    args: [nowMs],
  })
  return r.rows.map(rowToSimReviewSchedule)
}

export async function getSimReviewSchedule(projectId: string, id: string): Promise<SimReviewScheduleRow | null> {
  const r = await db!.execute({
    sql: "SELECT * FROM sim_review_schedules WHERE id=? AND project_id=?",
    args: [id, projectId],
  })
  return r.rows.length ? rowToSimReviewSchedule(r.rows[0]) : null
}

/** Advance next_run_at + record last_run_at after a successful fire. */
export async function touchSimReviewScheduleRan(id: string, ranAt: number, frequency: SimReviewScheduleFrequency): Promise<void> {
  const now = Date.now()
  await db!.execute({
    sql: `UPDATE sim_review_schedules SET last_run_at=?, next_run_at=?, updated_at=? WHERE id=?`,
    args: [ranAt, nextRunAfter(ranAt, frequency), now, id],
  })
}

export async function setSimReviewScheduleEnabled(projectId: string, id: string, enabled: boolean): Promise<boolean> {
  const now = Date.now()
  const r = await db!.execute({
    sql: "UPDATE sim_review_schedules SET enabled=?, updated_at=? WHERE id=? AND project_id=?",
    args: [enabled ? 1 : 0, now, id, projectId],
  })
  return (r.rowsAffected ?? 0) > 0
}

export async function deleteSimReviewSchedule(projectId: string, id: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "DELETE FROM sim_review_schedules WHERE id=? AND project_id=?",
    args: [id, projectId],
  })
  return (r.rowsAffected ?? 0) > 0
}

// ── Enterprise SSO OIDC (KLAVITYKLA-9) ──────────────────────────────────────

export type AccountOidcConfig = {
  issuer: string
  clientId: string
  clientSecretEnc: string
  allowedDomain: string
  domainVerifyToken: string | null
  /** ms epoch when DNS-TXT ownership of allowedDomain was proven; null = NOT verified. */
  domainVerifiedAt: number | null
}

function rowToOidcConfig(row: any): AccountOidcConfig {
  return {
    issuer: String(row.issuer),
    clientId: String(row.client_id),
    clientSecretEnc: String(row.client_secret_enc),
    allowedDomain: String(row.allowed_domain),
    domainVerifyToken: row.domain_verify_token == null ? null : String(row.domain_verify_token),
    domainVerifiedAt: row.domain_verified_at == null ? null : Number(row.domain_verified_at),
  }
}

const OIDC_COLS =
  "issuer, client_id, client_secret_enc, allowed_domain, domain_verify_token, domain_verified_at"

export async function getAccountOidcConfig(accountId: string): Promise<AccountOidcConfig | null> {
  const r = await db!.execute({
    sql: `SELECT ${OIDC_COLS} FROM account_oidc_configs WHERE account_id=?`,
    args: [accountId],
  })
  if (!r.rows.length) return null
  return rowToOidcConfig(r.rows[0])
}

/**
 * Saves the config. Changing allowed_domain RESETS domain_verified_at to NULL and stores the
 * new verify token — otherwise an account could verify a domain it owns and then swap in
 * victim.com while keeping the verified flag.
 */
export async function upsertAccountOidcConfig(
  accountId: string,
  issuer: string,
  clientId: string,
  clientSecretEnc: string,
  allowedDomain: string,
  createdBy: string,
  domainVerifyToken: string,
): Promise<void> {
  const now = Date.now()
  await db!.execute({
    sql: `INSERT INTO account_oidc_configs
            (account_id, issuer, client_id, client_secret_enc, allowed_domain,
             domain_verify_token, domain_verified_at, created_by, created_at, updated_at)
          VALUES (?,?,?,?,?,?,NULL,?,?,?)
          ON CONFLICT(account_id) DO UPDATE SET
            issuer=excluded.issuer, client_id=excluded.client_id,
            client_secret_enc=excluded.client_secret_enc, allowed_domain=excluded.allowed_domain,
            domain_verify_token=CASE
              WHEN account_oidc_configs.allowed_domain = excluded.allowed_domain
                   AND account_oidc_configs.domain_verify_token IS NOT NULL
              THEN account_oidc_configs.domain_verify_token
              ELSE excluded.domain_verify_token END,
            domain_verified_at=CASE
              WHEN account_oidc_configs.allowed_domain = excluded.allowed_domain
              THEN account_oidc_configs.domain_verified_at
              ELSE NULL END,
            updated_at=excluded.updated_at`,
    args: [accountId, issuer, clientId, clientSecretEnc, allowedDomain, domainVerifyToken, createdBy, now, now],
  })
}

/** Marks the account's CURRENT allowed_domain as DNS-verified. Domain-scoped so a concurrent
 *  domain change can never be retro-verified by an in-flight check. */
export async function markOidcDomainVerified(accountId: string, allowedDomain: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE account_oidc_configs SET domain_verified_at=?, updated_at=? WHERE account_id=? AND allowed_domain=?",
    args: [Date.now(), Date.now(), accountId, allowedDomain.toLowerCase()],
  })
  return (r.rowsAffected ?? 0) > 0
}

export async function deleteAccountOidcConfig(accountId: string): Promise<void> {
  await db!.execute({
    sql: "DELETE FROM account_oidc_configs WHERE account_id=?",
    args: [accountId],
  })
}

/**
 * Looks up the SSO config serving `domain`. Only returns VERIFIED configs — an unverified
 * allowed_domain must never be able to start a login (that was the takeover primitive).
 */
export async function findAccountByOidcDomain(
  domain: string,
): Promise<(AccountOidcConfig & { accountId: string }) | null> {
  const r = await db!.execute({
    sql: `SELECT account_id, ${OIDC_COLS} FROM account_oidc_configs
          WHERE allowed_domain=? AND domain_verified_at IS NOT NULL`,
    args: [domain.toLowerCase()],
  })
  if (!r.rows.length) return null
  const row = r.rows[0] as any
  return { accountId: String(row.account_id), ...rowToOidcConfig(row) }
}

// ── Enterprise SSO — SAML (KLAVITYKLA-9 follow-up) ──────────────────────────
// CRUD for account_saml_configs. Mirrors the OIDC CRUD above 1:1 — same invariants, same
// domain-ownership gating, just swapped credential fields (entity_id/sso_url/x509_cert instead
// of issuer/client_id/client_secret_enc). sso_states/createSsoState/consumeSsoState are shared
// with OIDC unmodified — SAML's AuthnRequest ID plays the same role OIDC's `state` does.

export type AccountSamlConfig = {
  entityId: string
  ssoUrl: string
  x509Cert: string
  allowedDomain: string
  domainVerifyToken: string | null
  /** ms epoch when DNS-TXT ownership of allowedDomain was proven; null = NOT verified. */
  domainVerifiedAt: number | null
}

function rowToSamlConfig(row: any): AccountSamlConfig {
  return {
    entityId: String(row.entity_id),
    ssoUrl: String(row.sso_url),
    x509Cert: String(row.x509_cert),
    allowedDomain: String(row.allowed_domain),
    domainVerifyToken: row.domain_verify_token == null ? null : String(row.domain_verify_token),
    domainVerifiedAt: row.domain_verified_at == null ? null : Number(row.domain_verified_at),
  }
}

const SAML_COLS =
  "entity_id, sso_url, x509_cert, allowed_domain, domain_verify_token, domain_verified_at"

export async function getAccountSamlConfig(accountId: string): Promise<AccountSamlConfig | null> {
  const r = await db!.execute({
    sql: `SELECT ${SAML_COLS} FROM account_saml_configs WHERE account_id=?`,
    args: [accountId],
  })
  if (!r.rows.length) return null
  return rowToSamlConfig(r.rows[0])
}

/**
 * Saves the config. Changing allowed_domain RESETS domain_verified_at to NULL and stores the
 * new verify token — otherwise an account could verify a domain it owns and then swap in
 * victim.com while keeping the verified flag.
 */
export async function upsertAccountSamlConfig(
  accountId: string,
  entityId: string,
  ssoUrl: string,
  x509Cert: string,
  allowedDomain: string,
  createdBy: string,
  domainVerifyToken: string,
): Promise<void> {
  const now = Date.now()
  await db!.execute({
    sql: `INSERT INTO account_saml_configs
            (account_id, entity_id, sso_url, x509_cert, allowed_domain,
             domain_verify_token, domain_verified_at, created_by, created_at, updated_at)
          VALUES (?,?,?,?,?,?,NULL,?,?,?)
          ON CONFLICT(account_id) DO UPDATE SET
            entity_id=excluded.entity_id, sso_url=excluded.sso_url,
            x509_cert=excluded.x509_cert, allowed_domain=excluded.allowed_domain,
            domain_verify_token=CASE
              WHEN account_saml_configs.allowed_domain = excluded.allowed_domain
                   AND account_saml_configs.domain_verify_token IS NOT NULL
              THEN account_saml_configs.domain_verify_token
              ELSE excluded.domain_verify_token END,
            domain_verified_at=CASE
              WHEN account_saml_configs.allowed_domain = excluded.allowed_domain
              THEN account_saml_configs.domain_verified_at
              ELSE NULL END,
            updated_at=excluded.updated_at`,
    args: [accountId, entityId, ssoUrl, x509Cert, allowedDomain, domainVerifyToken, createdBy, now, now],
  })
}

/** Marks the account's CURRENT allowed_domain as DNS-verified. Domain-scoped so a concurrent
 *  domain change can never be retro-verified by an in-flight check. */
export async function markSamlDomainVerified(accountId: string, allowedDomain: string): Promise<boolean> {
  const r = await db!.execute({
    sql: "UPDATE account_saml_configs SET domain_verified_at=?, updated_at=? WHERE account_id=? AND allowed_domain=?",
    args: [Date.now(), Date.now(), accountId, allowedDomain.toLowerCase()],
  })
  return (r.rowsAffected ?? 0) > 0
}

export async function deleteAccountSamlConfig(accountId: string): Promise<void> {
  await db!.execute({
    sql: "DELETE FROM account_saml_configs WHERE account_id=?",
    args: [accountId],
  })
}

/**
 * Looks up the SAML config serving `domain`. Only returns VERIFIED configs — an unverified
 * allowed_domain must never be able to start a login (that was the takeover primitive).
 */
export async function findAccountBySamlDomain(
  domain: string,
): Promise<(AccountSamlConfig & { accountId: string }) | null> {
  const r = await db!.execute({
    sql: `SELECT account_id, ${SAML_COLS} FROM account_saml_configs
          WHERE allowed_domain=? AND domain_verified_at IS NOT NULL`,
    args: [domain.toLowerCase()],
  })
  if (!r.rows.length) return null
  const row = r.rows[0] as any
  return { accountId: String(row.account_id), ...rowToSamlConfig(row) }
}

export async function createSsoState(
  state: string,
  accountId: string,
  nonce: string,
  expiresAt: number,
): Promise<void> {
  await db!.execute({
    sql: "INSERT INTO sso_states (state, account_id, nonce, created_at, expires_at) VALUES (?,?,?,?,?)",
    args: [state, accountId, nonce, Date.now(), expiresAt],
  })
}

export async function consumeSsoState(
  state: string,
): Promise<{ accountId: string; nonce: string } | null> {
  // Atomic single-statement consume: DELETE...RETURNING means at most one concurrent caller
  // can ever get a row back for a given state, closing the SELECT-then-DELETE race window.
  const r = await db!.execute({
    sql: "DELETE FROM sso_states WHERE state=? RETURNING account_id, nonce, expires_at",
    args: [state],
  })
  if (!r.rows.length) return null
  const row = r.rows[0] as any
  if (Number(row.expires_at) < Date.now()) return null
  return { accountId: String(row.account_id), nonce: String(row.nonce) }
}

export async function ensureAccountMember(
  accountId: string,
  email: string,
): Promise<void> {
  const now = Date.now()
  await db!.execute({
    sql: "INSERT OR IGNORE INTO account_members (id,account_id,email,account_role,created_at) VALUES (?,?,?,?,?)",
    args: [`am_sso_${accountId}_${email}`, accountId, email, "member", now],
  })
  // Also ensure the user has access to the default project for this account.
  const projectId = `proj_${accountId}`
  await db!.execute({
    sql: "INSERT OR IGNORE INTO project_members (id,project_id,email,project_role,invited_by,created_at) VALUES (?,?,?,?,?,?)",
    args: [`pm_sso_${projectId}_${email}`, projectId, email, "member", null, now],
  })
}

// ── Outbound email log (motivation: after an OTP/DNS outage we had no way to answer "did X's
// email actually go out?" — successful sends previously logged nothing). Every transactional
// send in lib/mail.ts's sgSend() calls logOutboundEmail() for each recipient, on both the
// success and failure paths. Best-effort: a logging failure must NEVER break a send, so this
// swallows its own errors (console.warn only) instead of throwing.
export interface OutboundEmailLogEntry {
  type: string
  to: string
  subject?: string | null
  messageId?: string | null
  httpStatus?: number | null
  status: "sent" | "failed"
  error?: string | null
}

export async function logOutboundEmail(entry: OutboundEmailLogEntry): Promise<void> {
  if (!db) return
  try {
    await db.execute({
      sql: `INSERT INTO email_log
              (id, type, to_email, subject, sendgrid_message_id, http_status, status, error, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        "eml_" + crypto.randomUUID(),
        entry.type,
        entry.to,
        entry.subject ?? null,
        entry.messageId ?? null,
        entry.httpStatus ?? null,
        entry.status,
        entry.error ?? null,
        Date.now(),
      ],
    })
  } catch (e: any) {
    console.warn("logOutboundEmail failed (non-fatal):", e?.message || e)
  }
}

export interface OutboundEmailLogRow {
  id: string
  type: string
  to: string
  subject: string | null
  messageId: string | null
  httpStatus: number | null
  status: string
  error: string | null
  createdAt: number
}

// Quick "did X get it?" lookup — newest first, optionally scoped to a recipient.
export async function recentOutboundEmails(
  opts: { to?: string; limit?: number } = {},
): Promise<OutboundEmailLogRow[]> {
  if (!db) return []
  const limit = opts.limit ?? 50
  const args: (string | number)[] = []
  let sql = `SELECT id, type, to_email, subject, sendgrid_message_id, http_status, status, error, created_at FROM email_log`
  if (opts.to) {
    sql += ` WHERE lower(to_email) = lower(?)`
    args.push(opts.to)
  }
  sql += ` ORDER BY created_at DESC LIMIT ?`
  args.push(limit)
  const res = await db.execute({ sql, args })
  return res.rows.map((r: any) => ({
    id: String(r.id),
    type: String(r.type),
    to: String(r.to_email),
    subject: r.subject == null ? null : String(r.subject),
    messageId: r.sendgrid_message_id == null ? null : String(r.sendgrid_message_id),
    httpStatus: r.http_status == null ? null : Number(r.http_status),
    status: String(r.status),
    error: r.error == null ? null : String(r.error),
    createdAt: Number(r.created_at),
  }))
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// Short-links + campaign UTM tracker (Phase 1). Superadmin-owned URL shortener at /s/:code.
// Phase 2 (referral loop) reuses this schema via kind='referral' + owner_account_id — DO NOT build now.
// ════════════════════════════════════════════════════════════════════════════════════════════════

// Idempotent CREATE of both tables + indexes. Mirrors the other migrate* helpers.
export async function migrateShortLinks(c: Client) {
  await c.batch([
    `CREATE TABLE IF NOT EXISTS short_links (
       id TEXT PRIMARY KEY,
       code TEXT UNIQUE NOT NULL,
       slug TEXT UNIQUE,
       destination_url TEXT NOT NULL,
       utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_term TEXT, utm_content TEXT,
       label TEXT,
       kind TEXT NOT NULL DEFAULT 'campaign',        -- 'campaign' | 'affiliate' | 'referral'
       created_by TEXT,
       owner_account_id TEXT,                         -- Phase-2 referral hook (nullable now)
       active INTEGER NOT NULL DEFAULT 1,
       created_at TEXT NOT NULL,
       click_count INTEGER NOT NULL DEFAULT 0         -- denormalized cache
     )`,
    `CREATE TABLE IF NOT EXISTS link_clicks (
       id TEXT PRIMARY KEY,
       link_id TEXT NOT NULL,
       code TEXT NOT NULL,
       ts TEXT NOT NULL,
       ip_hash TEXT, ua TEXT, referer TEXT, country TEXT,
       is_bot INTEGER NOT NULL DEFAULT 0
     )`,
    `CREATE INDEX IF NOT EXISTS short_links_code_idx ON short_links (code)`,
    `CREATE INDEX IF NOT EXISTS short_links_slug_idx ON short_links (slug)`,
    `CREATE INDEX IF NOT EXISTS link_clicks_link_idx ON link_clicks (link_id)`,
    `CREATE INDEX IF NOT EXISTS link_clicks_ts_idx ON link_clicks (ts)`,
  ], "write")
}

export type ShortLinkKind = "campaign" | "affiliate" | "referral"

export interface ShortLinkUtm {
  source?: string | null
  medium?: string | null
  campaign?: string | null
  term?: string | null
  content?: string | null
}

export interface ShortLinkRow {
  id: string
  code: string
  slug: string | null
  destinationUrl: string
  utm: ShortLinkUtm
  label: string | null
  kind: ShortLinkKind
  createdBy: string | null
  ownerAccountId: string | null
  active: boolean
  createdAt: string
  clickCount: number
}

function mapShortLink(r: any): ShortLinkRow {
  return {
    id: String(r.id),
    code: String(r.code),
    slug: r.slug == null ? null : String(r.slug),
    destinationUrl: String(r.destination_url),
    utm: {
      source: r.utm_source == null ? null : String(r.utm_source),
      medium: r.utm_medium == null ? null : String(r.utm_medium),
      campaign: r.utm_campaign == null ? null : String(r.utm_campaign),
      term: r.utm_term == null ? null : String(r.utm_term),
      content: r.utm_content == null ? null : String(r.utm_content),
    },
    label: r.label == null ? null : String(r.label),
    kind: String(r.kind || "campaign") as ShortLinkKind,
    createdBy: r.created_by == null ? null : String(r.created_by),
    ownerAccountId: r.owner_account_id == null ? null : String(r.owner_account_id),
    active: Number(r.active) === 1,
    createdAt: String(r.created_at),
    clickCount: Number(r.click_count) || 0,
  }
}

function nullIfEmpty(v: string | null | undefined): string | null {
  if (v === undefined || v === null) return null
  const s = String(v)
  return s.length ? s : null
}

export interface CreateShortLinkInput {
  code: string
  slug?: string | null
  destinationUrl: string
  utm: ShortLinkUtm
  label?: string | null
  kind?: ShortLinkKind
  createdBy?: string | null
  ownerAccountId?: string | null
}

// Thrown by createShortLink when the code/slug namespace already holds the candidate. `.which`
// tells the caller how to react: a generated CODE collision should RETRY (new code); a user-supplied
// SLUG collision should surface as 409.
export class ShortLinkConflictError extends Error {
  which: "code" | "slug"
  constructor(which: "code" | "slug") { super(`shortlink ${which} already in use`); this.which = which }
}

export async function createShortLink(input: CreateShortLinkInput): Promise<{ id: string; code: string }> {
  const id = "lnk_" + crypto.randomUUID()
  const createdAt = new Date().toISOString()
  const slug = nullIfEmpty(input.slug)
  // Cross-column namespace guard (Codex review — LOW: atomic code/slug namespace). code and slug
  // share the /s/:x resolver, so a candidate must not equal ANY existing code OR slug. The two
  // UNIQUE(code)/UNIQUE(slug) constraints alone permit the cross case (row A.code=x + row B.slug=x →
  // ambiguous /s/x), so we check BOTH columns for BOTH candidates in one query right before insert.
  const clash = await db!.execute({
    sql: `SELECT code, slug FROM short_links WHERE code IN (?, ?) OR slug IN (?, ?) LIMIT 1`,
    args: [input.code, slug, input.code, slug],
  })
  if (clash.rows.length) {
    const r: any = clash.rows[0]
    // If the collision touches our code candidate, it's a (retryable) code clash; else it's the slug.
    if (String(r.code) === input.code || String(r.slug ?? "") === input.code) throw new ShortLinkConflictError("code")
    throw new ShortLinkConflictError("slug")
  }
  await db!.execute({
    sql: `INSERT INTO short_links
            (id, code, slug, destination_url, utm_source, utm_medium, utm_campaign, utm_term, utm_content,
             label, kind, created_by, owner_account_id, active, created_at, click_count)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)`,
    args: [
      id, input.code, nullIfEmpty(input.slug), input.destinationUrl,
      nullIfEmpty(input.utm.source), nullIfEmpty(input.utm.medium), nullIfEmpty(input.utm.campaign),
      nullIfEmpty(input.utm.term), nullIfEmpty(input.utm.content),
      nullIfEmpty(input.label), input.kind || "campaign",
      nullIfEmpty(input.createdBy), nullIfEmpty(input.ownerAccountId),
      1, createdAt,
    ],
  })
  return { id, code: input.code }
}

// Match by code OR slug. The public redirector passes active-only (default); admin passes includeInactive.
export async function getShortLinkByCodeOrSlug(
  codeOrSlug: string,
  opts: { includeInactive?: boolean } = {},
): Promise<ShortLinkRow | null> {
  const activeClause = opts.includeInactive ? "" : " AND active=1"
  const r = await db!.execute({
    sql: `SELECT * FROM short_links WHERE (code=? OR slug=?)${activeClause} LIMIT 1`,
    args: [codeOrSlug, codeOrSlug],
  })
  return r.rows.length ? mapShortLink(r.rows[0]) : null
}

export async function getShortLinkDetail(id: string): Promise<ShortLinkRow | null> {
  const r = await db!.execute({ sql: "SELECT * FROM short_links WHERE id=? LIMIT 1", args: [id] })
  return r.rows.length ? mapShortLink(r.rows[0]) : null
}

export async function listShortLinks(): Promise<ShortLinkRow[]> {
  const r = await db!.execute("SELECT * FROM short_links ORDER BY created_at DESC")
  return r.rows.map(mapShortLink)
}

export interface UpdateShortLinkPatch {
  destinationUrl?: string
  utm?: ShortLinkUtm
  label?: string | null
  active?: boolean
}

// Edits destination / utm / label / active. code + slug are IMMUTABLE (never in the SET list).
export async function updateShortLink(id: string, patch: UpdateShortLinkPatch): Promise<void> {
  const sets: string[] = []
  const args: any[] = []
  if (patch.destinationUrl !== undefined) { sets.push("destination_url=?"); args.push(patch.destinationUrl) }
  if (patch.utm !== undefined) {
    sets.push("utm_source=?", "utm_medium=?", "utm_campaign=?", "utm_term=?", "utm_content=?")
    args.push(
      nullIfEmpty(patch.utm.source), nullIfEmpty(patch.utm.medium), nullIfEmpty(patch.utm.campaign),
      nullIfEmpty(patch.utm.term), nullIfEmpty(patch.utm.content),
    )
  }
  if (patch.label !== undefined) { sets.push("label=?"); args.push(nullIfEmpty(patch.label)) }
  if (patch.active !== undefined) { sets.push("active=?"); args.push(patch.active ? 1 : 0) }
  if (!sets.length) return
  args.push(id)
  await db!.execute({ sql: `UPDATE short_links SET ${sets.join(", ")} WHERE id=?`, args })
}

export interface RecordLinkClickInput {
  linkId: string
  code: string
  ipHash?: string | null
  ua?: string | null
  referer?: string | null
  country?: string | null
  isBot: boolean
}

// Insert a click AND bump the denormalized click_count in ONE batched write.
export async function recordLinkClick(click: RecordLinkClickInput): Promise<void> {
  const id = "clk_" + crypto.randomUUID()
  const ts = new Date().toISOString()
  await db!.batch([
    {
      sql: `INSERT INTO link_clicks (id, link_id, code, ts, ip_hash, ua, referer, country, is_bot)
            VALUES (?,?,?,?,?,?,?,?,?)`,
      // PII minimization at the data-layer chokepoint (Codex review — HIGH): the referer is stored
      // HOST-ONLY (no path/query/userinfo) and the UA is COARSENED (version noise stripped, truncated)
      // regardless of the caller, so no raw fingerprint/PII ever lands in link_clicks.
      args: [id, click.linkId, click.code, ts, nullIfEmpty(click.ipHash), coarsenUa(click.ua),
             normalizeReferer(click.referer), nullIfEmpty(click.country), click.isBot ? 1 : 0],
    },
    { sql: "UPDATE short_links SET click_count = click_count + 1 WHERE id=?", args: [click.linkId] },
  ], "write")
}

export interface LinkClickStats {
  total: number
  bots: number
  humans: number
  byDay: Array<{ day: string; count: number }>
  topReferers: Array<{ referer: string; count: number }>
}

export async function linkClickStats(linkId: string): Promise<LinkClickStats> {
  const totals = await db!.execute({
    sql: `SELECT COUNT(*) AS total, SUM(is_bot) AS bots FROM link_clicks WHERE link_id=?`,
    args: [linkId],
  })
  const total = Number((totals.rows[0] as any)?.total) || 0
  const bots = Number((totals.rows[0] as any)?.bots) || 0
  const byDayR = await db!.execute({
    sql: `SELECT substr(ts,1,10) AS day, COUNT(*) AS count FROM link_clicks WHERE link_id=? GROUP BY day ORDER BY day`,
    args: [linkId],
  })
  const topR = await db!.execute({
    sql: `SELECT referer, COUNT(*) AS count FROM link_clicks
          WHERE link_id=? AND referer IS NOT NULL GROUP BY referer ORDER BY count DESC LIMIT 10`,
    args: [linkId],
  })
  return {
    total,
    bots,
    humans: total - bots,
    byDay: byDayR.rows.map((r: any) => ({ day: String(r.day), count: Number(r.count) || 0 })),
    topReferers: topR.rows.map((r: any) => ({ referer: String(r.referer), count: Number(r.count) || 0 })),
  }
}

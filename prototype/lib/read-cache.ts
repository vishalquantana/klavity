// KD-3279: every authenticated request starts with the same chain of small reads (session → account → role → project),
// and against remote Turso each one is a full network round trip (~256 ms measured on dev). This keeps the results of
// reads that touch ONLY the tables below in memory.
//
// Correctness: the server uses one client for every read and write, so any write naming one of these tables (logout,
// member removal, role/plan change…) clears the cache before and after it runs; a read that overlapped a write is never
// stored. Only a change made by ANOTHER process (manual SQL, the outgoing slot during a deploy) can be seen late: at most MAX_MS.
import type { Client, ResultSet } from "@libsql/client"

const TABLES = new Set(["sessions", "users", "accounts", "account_members", "projects", "project_members"])
const NAMES_A_TABLE = new RegExp(`\\b(${[...TABLES].join("|")})\\b`, "i")
const REFRESH_MS = 10_000   // older than this: still served, but re-read in the background
const MAX_MS = 60_000       // older than this: never served
const MAX_ENTRIES = 5_000

const sqlOf = (stmt: any): string => String((typeof stmt === "string" ? stmt : Array.isArray(stmt) ? stmt[0] : stmt?.sql) ?? "")

/** Cache key for a plain SELECT over cached tables only; null = not cacheable (anything unrecognised is not). */
export function cacheKey(stmt: any, rest: any[] = []): string | null {
  const sql = sqlOf(stmt)
  if (!/^\s*SELECT\b/i.test(sql) || /\brandom\s*\(|'now'|\bCURRENT_|\b(changes|total_changes|last_insert_rowid)\s*\(/i.test(sql)) return null
  // Comma joins and quoted names are not parsed, so they are refused.
  if (/\bFROM\s+\w+(\s+(AS\s+)?\w+)?\s*,/i.test(sql) || /\b(FROM|JOIN)\s*["`[]/i.test(sql)) return null
  const tables = [...sql.matchAll(/\b(?:FROM|JOIN)\s+(\w+)/gi)].map((m) => m[1].toLowerCase())
  if (!tables.length || !tables.every((t) => TABLES.has(t))) return null
  const args = typeof stmt === "string" ? rest[0] ?? [] : stmt?.args ?? []
  if (!Array.isArray(args) || !args.every((a) => a === null || ["string", "number", "boolean"].includes(typeof a))) return null
  return JSON.stringify([sql, args])
}

// Callers get their own rows, so none can alter what the next one reads.
const copy = (rs: ResultSet): ResultSet => ({
  columns: rs.columns, columnTypes: rs.columnTypes, rowsAffected: rs.rowsAffected, lastInsertRowid: rs.lastInsertRowid, toJSON: () => rs.toJSON(),
  rows: rs.rows.map((r) => Object.create(Object.getPrototypeOf(r), Object.getOwnPropertyDescriptors(r))),
})

export function withReadCache(c: Client, now: () => number = Date.now): Client {
  const raw = c as any
  const execute = raw.execute.bind(c)
  const hits = new Map<string, { at: number; rs: ResultSet }>()
  const pending = new Map<string, Promise<ResultSet>>()
  let version = 0
  const clear = () => { version++; hits.clear(); pending.clear() }
  const write = async (run: () => Promise<any>) => { clear(); try { return await run() } finally { clear() } }

  const read = (key: string, args: any[]): Promise<ResultSet> => {
    const running = pending.get(key)
    if (running) return running
    const v = version
    const p = (async () => {
      const rs: ResultSet = await execute(...args)
      if (v === version) {
        if (hits.size >= MAX_ENTRIES) hits.clear()
        hits.set(key, { at: now(), rs })
      }
      return rs
    })().finally(() => { if (pending.get(key) === p) pending.delete(key) })
    pending.set(key, p)
    return p
  }

  raw.execute = async (...args: any[]) => {
    const key = cacheKey(args[0], args.slice(1))
    if (!key) {
      const sql = sqlOf(args[0])
      return NAMES_A_TABLE.test(sql) && !/^\s*SELECT\b/i.test(sql) ? write(() => execute(...args)) : execute(...args)
    }
    const hit = hits.get(key), age = hit ? now() - hit.at : Infinity
    if (hit && age < MAX_MS) {
      if (age > REFRESH_MS) void read(key, args).catch(() => { })   // the entry simply ages out if this keeps failing
      return copy(hit.rs)
    }
    return copy(await read(key, args))
  }
  const batch = raw.batch.bind(c)
  raw.batch = (stmts: any[], ...rest: any[]) =>
    stmts.some((s) => NAMES_A_TABLE.test(sqlOf(s)) && !/^\s*SELECT\b/i.test(sqlOf(s))) ? write(() => batch(stmts, ...rest)) : batch(stmts, ...rest)
  for (const k of ["executeMultiple", "migrate"]) if (raw[k]) { const f = raw[k].bind(c); raw[k] = (...a: any[]) => write(() => f(...a)) }
  // Unused by the server today. A transaction's writes are not visible here, so clear when it ends.
  if (raw.transaction) {
    const begin = raw.transaction.bind(c)
    raw.transaction = async (...a: any[]) => {
      const tx = await begin(...a), commit = tx.commit.bind(tx)
      tx.commit = () => write(commit)
      return tx
    }
  }
  return c
}

/** Remote databases only: a local file has no network delay, and tests write to it from other processes. KLAV_DB_READ_CACHE=0/1 overrides. */
export function readCacheEnabled(url: string | undefined, flag = process.env.KLAV_DB_READ_CACHE): boolean {
  if (flag === "0" || flag === "1") return flag === "1"
  return /^(libsql|https|wss):/i.test(url || "")
}

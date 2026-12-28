// KD-193: POST /api/feedback/:id/attachments — duplicates are not stored twice, files beyond the cap are REPORTED (not dropped
// silently), size limits reject before anything is uploaded, storage uploads run in parallel, and overlapping uploads all land.
// Hermetic: spawns the real server (process.execPath → no orphan) against a temp file DB and a local S3 stand-in.
import { afterAll, beforeAll, expect, test } from "bun:test"
import * as net from "node:net"
import { createClient } from "@libsql/client"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { unlinkSync } from "node:fs"

function freePort(): Promise<number> {
  return new Promise((res, rej) => { const s = net.createServer(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => res(p)) }) })
}
const RUN = `${Date.now()}-${Math.random().toString(36).slice(2)}`
const DB_FILE = join(tmpdir(), `klav-attup-${RUN}.db`)
const SECRET = Buffer.from(new Uint8Array(32).fill(66)).toString("base64")
const rmDb = () => { for (const s of ["", "-wal", "-shm"]) { try { unlinkSync(DB_FILE + s) } catch {} } }
rmDb()
const raw = createClient({ url: "file:" + DB_FILE })
await raw.execute("PRAGMA journal_mode=WAL"); await raw.execute("PRAGMA busy_timeout=5000")
const exec = (sql: string, args: any[] = []) => raw.execute({ sql, args })

// local S3 stand-in: counts PUTs (each PUT = one object stored) and can be slowed to prove uploads run in parallel
let puts = 0, putDelay = 0
const deletedPaths: string[] = []
const s3 = Bun.serve({ port: 0, async fetch(req) {
  if (req.method === "PUT") { await req.arrayBuffer(); if (putDelay) await Bun.sleep(putDelay); puts++; return new Response("", { status: 200, headers: { etag: '"x"' } }) }
  if (req.method === "DELETE") { deletedPaths.push(decodeURIComponent(new URL(req.url).pathname)); return new Response("", { status: 204 }) }
  return new Response("", { status: 404 })
} })

const OWNER = `au-owner-${RUN}@test.local`, OUTSIDER = `au-out-${RUN}@test.local`
const SID = `sess_au_${RUN}`, SID_X = `sess_au_x_${RUN}`
const ACCT = `acct_au_${RUN}`, PROJ = `proj_au_${RUN}`
const NOW = Date.now()
let proc: ReturnType<typeof Bun.spawn>, BASE = ""
const tickets: string[] = []
async function newTicket() {
  const id = `fb_au_${Math.random().toString(36).slice(2)}`
  await exec("INSERT INTO feedback (id, project_id, observation, priority, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?)", [id, PROJ, "t", "low", "open", NOW, NOW])
  tickets.push(id); return id
}

beforeAll(async () => {
  const port = await freePort(); BASE = `http://localhost:${port}`
  proc = Bun.spawn([process.execPath, "server.ts"], {
    cwd: join(import.meta.dir), stdout: "ignore", stderr: "ignore",
    env: { ...process.env, PORT: String(port), TURSO_DATABASE_URL: "file:" + DB_FILE, TURSO_AUTH_TOKEN: "", KLAV_SECRET: SECRET, KLAV_BASE_URL: BASE,
      KLAV_ALLOWED_DOMAINS: "test.local", SENDGRID_API_KEY: "", KLAV_MAIL_FROM: "",
      S3_ENDPOINT: "http://127.0.0.1:" + s3.port, S3_BUCKET: "b", AWS_ACCESS_KEY_ID: "k", AWS_SECRET_ACCESS_KEY: "s" },
  })
  const dl = Date.now() + 15_000
  while (Date.now() < dl) { const r = await fetch(`${BASE}/favicon.svg`).catch(() => null); if (r && r.status < 500) break; await Bun.sleep(150) }
  for (const e of [OWNER, OUTSIDER]) await exec("INSERT INTO users (email, created_at) VALUES (?, ?)", [e, NOW])
  await exec("INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)", [SID, OWNER, NOW, NOW + 86400_000])
  await exec("INSERT INTO sessions (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)", [SID_X, OUTSIDER, NOW, NOW + 86400_000])
  await exec("INSERT INTO accounts (id, name, owner_email, created_at) VALUES (?, ?, ?, ?)", [ACCT, "Att Upload", OWNER, NOW])
  await exec("INSERT INTO account_members (id, account_id, email, account_role, created_at) VALUES (?, ?, ?, ?, ?)", [`am_${RUN}`, ACCT, OWNER, "owner", NOW])
  await exec("INSERT INTO projects (id, account_id, name, status, review_mode, review_budget_daily, observability_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [PROJ, ACCT, "P", "active", "auto", 200, "named", NOW, NOW])
  await exec("INSERT INTO project_members (id, project_id, email, project_role, invited_by, created_at) VALUES (?, ?, ?, ?, ?, ?)", [`pm_${RUN}`, PROJ, OWNER, "admin", null, NOW])
}, 30_000)
afterAll(() => { proc?.kill(); s3.stop(true); raw.close(); rmDb() })

const file = (name: string, size = 2000, type = "image/png") => new File([new Uint8Array(size).fill(7)], name, { type })
function upload(id: string, files: File[], sid = SID) {
  const fd = new FormData(); files.forEach(f => fd.append("files", f))
  return fetch(`${BASE}/api/feedback/${id}/attachments`, { method: "POST", headers: { Cookie: `klav_session=${sid}` }, body: fd })
}
const storedNames = async (id: string) => { const r: any = (await exec("SELECT attachments_json FROM feedback WHERE id=?", [id])).rows[0]; return (JSON.parse(String(r.attachments_json || "[]")) as any[]).map(a => a.filename) }

test("a new file is stored and returned with a signed link; the response also carries duplicates:[] and ignored:[]", async () => {
  const id = await newTicket(); puts = 0
  const r = await upload(id, [file("shot.png")])
  expect(r.status).toBe(201)
  const d: any = await r.json()
  expect(d.ok).toBe(true); expect(d.attachments.length).toBe(1); expect(d.attachments[0].filename).toBe("shot.png"); expect(d.attachments[0].url).toContain("http")
  expect(d.duplicates).toEqual([]); expect(d.ignored).toEqual([])
  expect(puts).toBe(1)
  expect(await storedNames(id)).toEqual(["shot.png"])
})

test("the SAME file (name + size) again is NOT stored or uploaded again — it is reported as a duplicate", async () => {
  const id = await newTicket()
  await upload(id, [file("dup.png", 1234)])
  puts = 0
  const r = await upload(id, [file("DUP.png", 1234)])               // name compare is case-insensitive
  expect(r.status).toBe(200)
  const d: any = await r.json()
  expect(d.ok).toBe(true); expect(d.attachments).toEqual([]); expect(d.duplicates).toEqual(["DUP.png"])
  expect(puts).toBe(0)                                                // nothing re-uploaded to storage
  expect(await storedNames(id)).toEqual(["dup.png"])                  // and still only one stored
})

test("same name but a DIFFERENT size is a different file and is accepted", async () => {
  const id = await newTicket()
  await upload(id, [file("same.png", 1000)])
  const r = await upload(id, [file("same.png", 1001)])
  expect(r.status).toBe(201)
  expect((await storedNames(id)).length).toBe(2)
})

test("a repeat inside ONE request is stored once; a mixed batch uploads only the new files", async () => {
  const id = await newTicket()
  await upload(id, [file("a.png", 500)])
  puts = 0
  const r = await upload(id, [file("a.png", 500), file("b.png", 501), file("b.png", 501), file("c.png", 502)])
  const d: any = await r.json()
  expect(r.status).toBe(201)
  expect(d.attachments.map((a: any) => a.filename)).toEqual(["b.png", "c.png"])
  expect(d.duplicates.sort()).toEqual(["a.png", "b.png"])
  expect(puts).toBe(2)
  expect(await storedNames(id)).toEqual(["a.png", "b.png", "c.png"])
})

test("files beyond the 5-file cap are REPORTED in `ignored` (they used to be dropped silently)", async () => {
  const id = await newTicket()
  const files = Array.from({ length: 7 }, (_, i) => file("many-" + i + ".png", 600 + i))
  const r = await upload(id, files)
  const d: any = await r.json()
  expect(r.status).toBe(201)
  expect(d.attachments.length).toBe(5)
  expect(d.ignored).toEqual(["many-5.png", "many-6.png"])
})

test("an oversized file is rejected with 400 BEFORE anything is uploaded (no orphan objects)", async () => {
  const id = await newTicket(); puts = 0
  const r = await upload(id, [file("ok.png", 1500), file("huge.png", 9 * 1024 * 1024)])   // images are capped at 8 MB
  expect(r.status).toBe(400)
  expect(String((await r.json() as any).error)).toContain("huge.png")
  expect(puts).toBe(0)
  expect(await storedNames(id)).toEqual([])
})

test("storage uploads run in PARALLEL: 4 files that each take ~300 ms finish in well under 4×300 ms", async () => {
  const id = await newTicket(); putDelay = 300
  const t0 = performance.now()
  const r = await upload(id, [file("p1.png", 700), file("p2.png", 701), file("p3.png", 702), file("p4.png", 703)])
  const ms = performance.now() - t0; putDelay = 0
  expect(r.status).toBe(201)
  expect(ms).toBeLessThan(900)                                        // sequential would be ≥ 1200 ms
  expect(await storedNames(id)).toEqual(["p1.png", "p2.png", "p3.png", "p4.png"])   // order preserved
})

test("OVERLAPPING uploads to one ticket all land (no lost update)", async () => {
  const id = await newTicket()
  const rs = await Promise.all(Array.from({ length: 8 }, (_, i) => upload(id, [file("par-" + i + ".png", 800 + i)])))
  expect(rs.every(r => r.status === 201)).toBe(true)
  expect((await storedNames(id)).sort()).toEqual(Array.from({ length: 8 }, (_, i) => "par-" + i + ".png").sort())
})

test("access rules are unchanged: no session → 401, a non-member → 403/404, a missing/empty selection → 400", async () => {
  const id = await newTicket()
  const fd = new FormData(); fd.append("files", file("x.png"))
  expect((await fetch(`${BASE}/api/feedback/${id}/attachments`, { method: "POST", body: fd })).status).toBe(401)
  expect([403, 404]).toContain((await upload(id, [file("x.png")], SID_X)).status)
  expect((await upload(id, [])).status).toBe(400)
})

// ── DELETE /api/feedback/:id/attachments?key= ────────────────────────────────────────────────────────────────────────
const del = (id: string, key: string | null, sid: string | null = SID) =>
  fetch(`${BASE}/api/feedback/${id}/attachments${key == null ? "" : "?key=" + encodeURIComponent(key)}`, { method: "DELETE", headers: sid ? { Cookie: `klav_session=${sid}` } : {} })
const keysOf = async (id: string) => { const r: any = (await exec("SELECT attachments_json FROM feedback WHERE id=?", [id])).rows[0]; return (JSON.parse(String(r.attachments_json || "[]")) as any[]).map(a => a.key) }
const waitFor = async (cond: () => boolean, ms = 3000) => { const t0 = Date.now(); while (!cond() && Date.now() - t0 < ms) await Bun.sleep(25); return cond() }

test("remove: the attachment leaves the ticket, its stored object is deleted, and the other attachments are untouched", async () => {
  const id = await newTicket()
  const d: any = await (await upload(id, [file("keep.png", 3001), file("drop.png", 3002)])).json()
  const [keep, drop] = d.attachments.map((a: any) => a.key)
  deletedPaths.length = 0
  const r = await del(id, drop)
  expect(r.status).toBe(200)
  expect(await r.json()).toEqual({ ok: true, removed: drop })
  expect(await keysOf(id)).toEqual([keep])
  expect(await waitFor(() => deletedPaths.some(p => p.endsWith(drop)))).toBe(true)         // storage cleanup happened (async, best-effort)
  expect(deletedPaths.some(p => p.endsWith(keep))).toBe(false)
})
test("remove: an unknown key → 404, a missing key → 400, removing twice → second is 404; nothing is deleted from storage", async () => {
  const id = await newTicket()
  const d: any = await (await upload(id, [file("once.png", 3010)])).json()
  const key = d.attachments[0].key
  deletedPaths.length = 0
  expect((await del(id, "uploads/attachments/nope.png")).status).toBe(404)
  expect((await del(id, null)).status).toBe(400)
  expect((await del(id, key)).status).toBe(200)
  expect((await del(id, key)).status).toBe(404)
  await Bun.sleep(150)
  expect(deletedPaths.filter(p => p.endsWith(key)).length).toBe(1)                          // deleted exactly once
})
test("remove: same access rules as add — no session → 401, a non-member → 403/404 (and the attachment stays)", async () => {
  const id = await newTicket()
  const d: any = await (await upload(id, [file("guarded.png", 3020)])).json()
  const key = d.attachments[0].key
  expect((await del(id, key, null)).status).toBe(401)
  expect([403, 404]).toContain((await del(id, key, SID_X)).status)
  expect(await keysOf(id)).toEqual([key])
})
test("remove: an object another ticket still references (merged tickets share keys) is NOT deleted from storage", async () => {
  const a = await newTicket(), b = await newTicket()
  const shared = "uploads/attachments/shared-" + RUN + ".png", solo = "uploads/attachments/solo-" + RUN + ".png"
  const entry = (key: string) => ({ key, filename: key.split("/").pop(), contentType: "image/png", size: 10 })
  await exec("UPDATE feedback SET attachments_json=? WHERE id=?", [JSON.stringify([entry(shared), entry(solo)]), a])
  await exec("UPDATE feedback SET attachments_json=? WHERE id=?", [JSON.stringify([entry(shared)]), b])
  deletedPaths.length = 0
  expect((await del(a, shared)).status).toBe(200)
  expect((await del(a, solo)).status).toBe(200)
  expect(await waitFor(() => deletedPaths.some(p => p.endsWith(solo)))).toBe(true)          // unshared object removed…
  await Bun.sleep(150)
  expect(deletedPaths.some(p => p.endsWith(shared))).toBe(false)                            // …shared one kept for ticket b
  expect(await keysOf(b)).toEqual([shared])
})
test("remove: concurrent removals and an upload on one ticket all take effect (no lost update)", async () => {
  const id = await newTicket()
  const d: any = await (await upload(id, [file("c1.png", 3031), file("c2.png", 3032), file("c3.png", 3033), file("c4.png", 3034)])).json()
  const keys: string[] = d.attachments.map((a: any) => a.key)
  const [r1, r2, up] = await Promise.all([del(id, keys[0]), del(id, keys[1]), upload(id, [file("c5.png", 3035)])])
  expect([r1.status, r2.status, up.status]).toEqual([200, 200, 201])
  const left = await storedNames(id)
  expect(left.sort()).toEqual(["c3.png", "c4.png", "c5.png"])
})
test("remove: the action is recorded on the ticket's activity timeline", async () => {
  const id = await newTicket()
  const d: any = await (await upload(id, [file("audit.png", 3040)])).json()
  await del(id, d.attachments[0].key)
  const got = await waitFor(() => false, 0)   // (placeholder to keep the helper referenced)
  void got
  let found = false
  for (let i = 0; i < 40 && !found; i++) {
    const rows = (await exec("SELECT type, meta_json FROM activity_events WHERE feedback_id=? AND type='ticket_attachment_removed'", [id])).rows as any[]
    found = rows.length > 0 && String(rows[0].meta_json).includes("audit.png")
    if (!found) await Bun.sleep(50)
  }
  expect(found).toBe(true)
})

// ── KD-214: DELETE /api/feedback/:id/attachments?screenshot= — remove the ticket's own report screenshot ──────────────────
const delShot = (id: string, shotId: string | null, sid: string | null = SID) =>
  fetch(`${BASE}/api/feedback/${id}/attachments${shotId == null ? "" : "?screenshot=" + encodeURIComponent(shotId)}`, { method: "DELETE", headers: sid ? { Cookie: `klav_session=${sid}` } : {} })
async function newShot(tag: string) {
  const sid = `shot_kd214_${tag}_${RUN}`, key = `uploads/screenshots/kd214-${tag}-${RUN}.png`
  await exec("INSERT INTO screenshots (id, project_id, s3_key, bucket, content_type, created_at) VALUES (?,?,?,?,?,?)", [sid, PROJ, key, "b", "image/png", NOW])
  return { sid, key }
}
const shotOf = async (id: string) => (await exec("SELECT screenshot_id, annotations_json FROM feedback WHERE id=?", [id])).rows[0] as any
const shotRowExists = async (sid: string) => (await exec("SELECT 1 FROM screenshots WHERE id=?", [sid])).rows.length > 0

test("screenshot remove: detached from the ticket (annotations cleared), unshared object + screenshots row are deleted, activity recorded", async () => {
  const id = await newTicket(), { sid, key } = await newShot("solo")
  await exec("UPDATE feedback SET screenshot_id=?, annotations_json=? WHERE id=?", [sid, JSON.stringify({ w: 1, h: 1, shapes: [] }), id])
  deletedPaths.length = 0
  const r = await delShot(id, sid)
  expect(r.status).toBe(200)
  expect(await r.json()).toEqual({ ok: true, removed: sid, screenshot: true })
  const row = await shotOf(id)
  expect(row.screenshot_id).toBeNull(); expect(row.annotations_json).toBeNull()
  expect(await waitFor(() => deletedPaths.some(p => p.endsWith(key)))).toBe(true)
  for (let i = 0; i < 40 && await shotRowExists(sid); i++) await Bun.sleep(50)
  expect(await shotRowExists(sid)).toBe(false)
  let found = false
  for (let i = 0; i < 40 && !found; i++) {
    const rows = (await exec("SELECT meta_json FROM activity_events WHERE feedback_id=? AND type='ticket_attachment_removed'", [id])).rows as any[]
    found = rows.length > 0 && String(rows[0].meta_json).includes("Screenshot")
    if (!found) await Bun.sleep(50)
  }
  expect(found).toBe(true)
})
test("screenshot remove: a screenshot another ticket (merged) or an occurrence still uses is detached but NOT deleted", async () => {
  const a = await newTicket(), b = await newTicket(), c = await newTicket(), d = await newTicket()
  const shared = await newShot("shared"), viaOcc = await newShot("occ")
  await exec("UPDATE feedback SET screenshot_id=? WHERE id IN (?,?)", [shared.sid, a, b])
  await exec("UPDATE feedback SET screenshot_id=? WHERE id=?", [viaOcc.sid, c])
  await exec("INSERT INTO feedback_occurrences (id, feedback_id, project_id, seen_at, screenshot_id, created_at) VALUES (?,?,?,?,?,?)", [`occ_kd214_${RUN}`, d, PROJ, NOW, viaOcc.sid, NOW])
  deletedPaths.length = 0
  expect((await delShot(a, shared.sid)).status).toBe(200)
  expect((await delShot(c, viaOcc.sid)).status).toBe(200)
  await Bun.sleep(300)
  expect((await shotOf(a)).screenshot_id).toBeNull()
  expect((await shotOf(b)).screenshot_id).toBe(shared.sid)                                   // the other ticket keeps it
  expect(deletedPaths.some(p => p.endsWith(shared.key) || p.endsWith(viaOcc.key))).toBe(false)
  expect(await shotRowExists(shared.sid)).toBe(true); expect(await shotRowExists(viaOcc.sid)).toBe(true)
})
test("screenshot remove: wrong id → 404 (ticket keeps its screenshot), removing twice → second is 404, no session → 401, non-member → 403/404", async () => {
  const id = await newTicket(), { sid, key } = await newShot("guard")
  await exec("UPDATE feedback SET screenshot_id=? WHERE id=?", [sid, id])
  deletedPaths.length = 0
  expect((await delShot(id, "shot_nope")).status).toBe(404)
  expect((await delShot(id, sid, null)).status).toBe(401)
  expect([403, 404]).toContain((await delShot(id, sid, SID_X)).status)
  expect((await shotOf(id)).screenshot_id).toBe(sid)
  await Bun.sleep(150)
  expect(deletedPaths.some(p => p.endsWith(key))).toBe(false)                                 // nothing was purged by the rejected calls
  expect((await delShot(id, sid)).status).toBe(200)
  expect((await delShot(id, sid)).status).toBe(404)
})

// ── KD-217: images / videos on a comment — POST /api/feedback/:id/comments (multipart) ───────────────────────────────
const cJson = (id: string, body: string, sid: string | null = SID) =>
  fetch(`${BASE}/api/feedback/${id}/comments`, { method: "POST", headers: { "content-type": "application/json", ...(sid ? { Cookie: `klav_session=${sid}` } : {}) }, body: JSON.stringify({ body }) })
const cForm = (id: string, text: string | null, files: File[], sid: string | null = SID) => {
  const fd = new FormData(); if (text != null) fd.set("body", text); files.forEach(f => fd.append("files", f))
  return fetch(`${BASE}/api/feedback/${id}/comments`, { method: "POST", headers: sid ? { Cookie: `klav_session=${sid}` } : {}, body: fd })
}
const cList = async (id: string): Promise<any[]> => ((await (await fetch(`${BASE}/api/feedback/${id}/comments`, { headers: { Cookie: `klav_session=${SID}` } })).json()) as any).comments
const vid = (name: string, size = 3000) => new File([new Uint8Array(size).fill(9)], name, { type: "video/mp4" })

test("comment with an image and a video: both are stored, the 201 carries signed links, text is kept", async () => {
  const id = await newTicket(); puts = 0
  const r = await cForm(id, "see these", [file("shot.png", 2100), vid("clip.mp4", 3100)])
  expect(r.status).toBe(201)
  const c: any = ((await r.json()) as any).comment
  expect(c.body).toBe("see these")
  expect(c.attachments.map((a: any) => a.filename)).toEqual(["shot.png", "clip.mp4"])
  expect(c.attachments.every((a: any) => String(a.url).startsWith("http") && a.key)).toBe(true)
  expect(puts).toBe(2)
  const listed = await cList(id)
  expect(listed.length).toBe(1)
  expect(listed[0].attachments.map((a: any) => a.filename)).toEqual(["shot.png", "clip.mp4"])      // GET returns them (with fresh links) too
  expect(String(listed[0].attachments[0].url)).toContain("http")
})
test("a comment may be attachments only (no text); an empty comment is still rejected", async () => {
  const id = await newTicket()
  const ok = await cForm(id, "", [file("only.png", 1800)])
  expect(ok.status).toBe(201)
  expect((((await ok.json()) as any).comment).body).toBe("")
  expect((await cForm(id, "", [])).status).toBe(400)
  expect((await cForm(id, null, [])).status).toBe(400)
  expect((await cJson(id, "   ")).status).toBe(400)
})
test("plain JSON comments still work exactly as before (older clients, the v1 API) and carry no attachments", async () => {
  const id = await newTicket()
  const r = await cJson(id, "just text")
  expect(r.status).toBe(201)
  const c: any = ((await r.json()) as any).comment
  expect(c.body).toBe("just text"); expect(c.attachments).toEqual([])
})
const doc = (name: string, size = 900, type = "application/pdf") => new File([new Uint8Array(size).fill(1)], name, { type })

test("KD-3325: a PDF is accepted on a comment and stored with a signed link", async () => {
  const id = await newTicket(); puts = 0
  const r = await cForm(id, "the walk report", [doc("klavity-walk-walk3fb.pdf", 1200)])
  expect(r.status).toBe(201)
  const c: any = ((await r.json()) as any).comment
  expect(c.body).toBe("the walk report")
  expect(c.attachments.length).toBe(1)
  expect(c.attachments[0].filename).toBe("klavity-walk-walk3fb.pdf")
  expect(c.attachments[0].contentType).toBe("application/pdf")
  expect(String(c.attachments[0].url || "")).toContain("http")
  expect(puts).toBe(1)
})
test("KD-3325: ANY file type is accepted on a comment — the allowlist is gone", async () => {
  // Spreadsheets, Word, plain text, archives and an unknown extension all ride the same endpoint, exactly as
  // they already did on a ticket attachment. This is the whole point of the ticket.
  const id = await newTicket(); puts = 0
  const r = await cForm(id, "everything", [
    doc("sheet.xlsx", 800, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
    doc("spec.docx", 800, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    doc("notes.txt", 300, "text/plain"),
    doc("bundle.zip", 900, "application/zip"),
    doc("mystery.bin", 400, ""),
  ])
  expect(r.status).toBe(201)
  const atts = (((await r.json()) as any).comment).attachments
  expect(atts.length).toBe(5)
  expect(atts.map((a: any) => a.filename)).toEqual(["sheet.xlsx", "spec.docx", "notes.txt", "bundle.zip", "mystery.bin"])
  expect(puts).toBe(5)
})
test("KD-3325: a file the browser did not name is stored as its real type, not an opaque blob", async () => {
  const id = await newTicket(); puts = 0
  const r = await cForm(id, "x", [doc("report.pdf", 700, ""), doc("rows.csv", 300, "")])
  expect(r.status).toBe(201)
  const atts = (((await r.json()) as any).comment).attachments
  expect(atts[0].contentType).toBe("application/pdf")
  expect(atts[1].contentType).toBe("text/csv")
})
test("KD-3325: a non-video file is capped at 8 MB, not on the 100 MB video tier", async () => {
  // The cap line is keyed off the VIDEO predicate. It used to read `isImage(f) ? screenshot : video`, i.e.
  // "not an image" meant "is a video" — dropping the type gate without this would have put every PDF on 100 MB.
  const id = await newTicket(); puts = 0
  const big = await cForm(id, "x", [doc("huge.pdf", 9 * 1024 * 1024)])
  expect(big.status).toBe(400)
  expect(String(((await big.json()) as any).error)).toContain("huge.pdf")
  expect(puts).toBe(0)
})
test("KD-3325: size is still all-or-nothing — one oversized file uploads none of them", async () => {
  const id = await newTicket(); puts = 0
  const r = await cForm(id, "x", [file("fine.png", 700), doc("huge.pdf", 9 * 1024 * 1024)])
  expect(r.status).toBe(400)
  expect(puts).toBe(0)
  expect((await cList(id)).length).toBe(0)
})
test("size limits apply before any upload (8 MB per image), and at most 5 files are kept", async () => {
  const id = await newTicket(); puts = 0
  const big = await cForm(id, "x", [file("huge.png", 9 * 1024 * 1024)])
  expect(big.status).toBe(400); expect(puts).toBe(0)
  const many = await cForm(id, "x", Array.from({ length: 7 }, (_, i) => file("m" + i + ".png", 500 + i)))
  expect(many.status).toBe(201)
  expect((((await many.json()) as any).comment).attachments.length).toBe(5)
})
test("only project members can attach: no session → 401, a non-member → 403/404 (nothing uploaded)", async () => {
  const id = await newTicket(); puts = 0
  expect((await cForm(id, "x", [file("a.png", 600)], null)).status).toBe(401)
  expect([403, 404]).toContain((await cForm(id, "x", [file("a.png", 600)], SID_X)).status)
  expect(puts).toBe(0)
})
test("deleting a comment deletes its files from storage; a file another ticket still references is kept", async () => {
  const id = await newTicket(), other = await newTicket()
  const r = await cForm(id, "bye", [file("gone.png", 1900), file("shared.png", 1901)])
  const c: any = ((await r.json()) as any).comment
  const [gone, shared] = c.attachments.map((a: any) => a.key)
  await exec("UPDATE feedback SET attachments_json=? WHERE id=?", [JSON.stringify([{ key: shared, filename: "shared.png", contentType: "image/png", size: 1901 }]), other])
  deletedPaths.length = 0
  const del = await fetch(`${BASE}/api/feedback/${id}/comments/${c.id}`, { method: "DELETE", headers: { Cookie: `klav_session=${SID}` } })
  expect(del.status).toBe(200)
  expect(await waitFor(() => deletedPaths.some(p => p.endsWith(gone)))).toBe(true)
  await Bun.sleep(150)
  expect(deletedPaths.some(p => p.endsWith(shared))).toBe(false)
  expect((await cList(id)).length).toBe(0)
})
test("the ticket timeline returns comment attachments with signed links", async () => {
  const id = await newTicket()
  await cForm(id, "in the timeline", [file("tl.png", 1500)])
  const t: any = await (await fetch(`${BASE}/api/feedback/${id}/timeline`, { headers: { Cookie: `klav_session=${SID}` } })).json()
  const item = t.items.find((i: any) => i.kind === "comment")
  expect(item.attachments.length).toBe(1)
  expect(String(item.attachments[0].url)).toContain("http")
})

// ── Stored images / videos must be allowed to load, or an uploaded attachment cannot be opened ──────────────────────────
test("the page security policy lets stored media load: https: for images and videos, plus the (plain-http) storage origin itself", async () => {
  const csp = String((await fetch(`${BASE}/login`)).headers.get("content-security-policy") || "")
  const origin = "http://127.0.0.1:" + s3.port
  const directive = (name: string) => csp.split(";").map(d => d.trim()).find(d => d.startsWith(name + " ")) || ""
  expect(directive("img-src")).toContain("https:"); expect(directive("img-src")).toContain(origin)
  expect(directive("media-src")).toContain("https:"); expect(directive("media-src")).toContain(origin)   // videos from storage were blocked before
  expect(directive("media-src")).toContain("'self'"); expect(directive("media-src")).toContain("blob:")
  expect(directive("default-src")).toBe("default-src 'self'")                                              // everything else stays locked down
  expect(directive("object-src")).toBe("object-src 'none'")
})

// ── KD-217: editing a comment can drop its attachments ─────────────────────────────────────────────────────────────────
const cPatch = (id: string, cid: string, payload: any, sid: string | null = SID) =>
  fetch(`${BASE}/api/feedback/${id}/comments/${cid}`, { method: "PATCH", headers: { "content-type": "application/json", ...(sid ? { Cookie: `klav_session=${sid}` } : {}) }, body: JSON.stringify(payload) })
async function commentWith(id: string, text: string, files: File[]) {
  const c: any = ((await (await cForm(id, text, files)).json()) as any).comment
  return { c, keys: c.attachments.map((a: any) => a.key) as string[] }
}

test("edit: removing one attachment keeps the text and the other file, and deletes only the dropped file from storage", async () => {
  const id = await newTicket()
  const { c, keys } = await commentWith(id, "two files", [file("keep.png", 2201), file("drop.png", 2202)])
  deletedPaths.length = 0
  const r = await cPatch(id, c.id, { body: "two files (edited)", removeAttachments: [keys[1]] })
  expect(r.status).toBe(200)
  const u: any = ((await r.json()) as any).comment
  expect(u.body).toBe("two files (edited)"); expect(u.editedAt).toBeTruthy()
  expect(u.attachments.map((a: any) => a.filename)).toEqual(["keep.png"])
  expect(String(u.attachments[0].url)).toContain("http")
  expect(await waitFor(() => deletedPaths.some(p => p.endsWith(keys[1])))).toBe(true)
  await Bun.sleep(150)
  expect(deletedPaths.some(p => p.endsWith(keys[0]))).toBe(false)
  expect((await cList(id))[0].attachments.map((a: any) => a.filename)).toEqual(["keep.png"])       // persisted
})
test("edit: dropping every attachment needs some text; with text it works and the comment ends up plain", async () => {
  const id = await newTicket()
  const { c, keys } = await commentWith(id, "had a file", [file("only.png", 2210)])
  expect((await cPatch(id, c.id, { body: "", removeAttachments: keys })).status).toBe(400)           // would be completely empty
  expect((await cList(id))[0].attachments.length).toBe(1)                                          // nothing changed
  deletedPaths.length = 0
  const ok = await cPatch(id, c.id, { body: "file removed", removeAttachments: keys })
  expect(ok.status).toBe(200)
  expect((((await ok.json()) as any).comment).attachments).toEqual([])
  expect(await waitFor(() => deletedPaths.some(p => p.endsWith(keys[0])))).toBe(true)
})
test("edit: an attachments-only comment may be saved with empty text as long as a file is left", async () => {
  const id = await newTicket()
  const { c, keys } = await commentWith(id, "", [file("a.png", 2220), file("b.png", 2221)])
  const r = await cPatch(id, c.id, { body: "", removeAttachments: [keys[0]] })
  expect(r.status).toBe(200)
  const u: any = ((await r.json()) as any).comment
  expect(u.body).toBe(""); expect(u.attachments.map((a: any) => a.filename)).toEqual(["b.png"])
  expect((await cPatch(id, c.id, { body: "" })).status).toBe(200)                                   // plain text edit to empty is fine while a file remains
})
test("edit: keys that are not on this comment are ignored (nothing else is touched or deleted); a plain text edit leaves the files alone", async () => {
  const id = await newTicket(), other = await newTicket()
  const mine = await commentWith(id, "mine", [file("mine.png", 2230)])
  const theirs = await commentWith(other, "theirs", [file("theirs.png", 2231)])
  deletedPaths.length = 0
  const r = await cPatch(id, mine.c.id, { body: "mine v2", removeAttachments: [theirs.keys[0], "uploads/attachments/nope.png"] })
  expect(r.status).toBe(200)
  expect((((await r.json()) as any).comment).attachments.length).toBe(1)
  await Bun.sleep(200)
  expect(deletedPaths.length).toBe(0)
  const plain = await cPatch(id, mine.c.id, { body: "mine v3" })
  expect((((await plain.json()) as any).comment).attachments.map((a: any) => a.filename)).toEqual(["mine.png"])
  expect((await cList(other))[0].attachments.length).toBe(1)
})
test("edit: same permission rules as before — no session 401, a non-member cannot edit", async () => {
  const id = await newTicket()
  const { c, keys } = await commentWith(id, "guarded", [file("g.png", 2240)])
  expect((await cPatch(id, c.id, { body: "x", removeAttachments: keys }, null)).status).toBe(401)
  expect([403, 404]).toContain((await cPatch(id, c.id, { body: "x", removeAttachments: keys }, SID_X)).status)
  expect((await cList(id))[0].attachments.length).toBe(1)
})

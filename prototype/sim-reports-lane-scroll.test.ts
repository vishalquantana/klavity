// KD-3322: the Sim Reports board's swim lanes (Urgent · High · Medium · Low) clipped their cards with no scrollbar and
// no way to see past the first 200 reports. Each lane now scrolls on its own and pages in older reports of ITS lane as it
// is scrolled (GET /triage?lane=<key>&before=<createdAt>&beforeId=<id>), with skeleton cards while a page loads.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"

const file = join(tmpdir(), `klav-lane-scroll-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file; delete process.env.TURSO_AUTH_TOKEN
const { db, applySchema, migrateV2, insertFeedback, listTriageFeedback, listTriagePage, countTriageByLane } = await import("./lib/db")
await applySchema(db!); await migrateV2(db!)

const HTML = readFileSync(join(import.meta.dir, "public", "dashboard.html"), "utf8")
const SERVER = readFileSync(join(import.meta.dir, "server.ts"), "utf8")

// low/medium reports stay 'new' (needs triage); force status so urgent/high rows land in the inbox too.
async function seed(projectId: string, priority: string | null, n: number, t0: number) {
  const ids: string[] = []
  for (let i = 0; i < n; i++) {
    const id = await insertFeedback({ projectId, priority: priority as any, observation: `${priority} #${i}` })
    await db!.execute({ sql: "UPDATE feedback SET status='new', created_at=? WHERE id=?", args: [t0 - i * 1000, id] })
    ids.push(String(id))
  }
  return ids
}

test("countTriageByLane buckets by priority, legacy severity, and unknown → medium", async () => {
  const P = `proj_lane_cnt_${Date.now()}`
  await seed(P, "urgent", 2, 1_000_000)
  await seed(P, "high", 3, 1_000_000)
  await seed(P, "low", 1, 1_000_000)
  await seed(P, "medium", 4, 1_000_000)
  const legacy = await seed(P, null, 2, 1_000_000)
  await db!.execute({ sql: "UPDATE feedback SET priority=NULL, severity='high' WHERE id=?", args: [legacy[0]] })   // legacy → high
  await db!.execute({ sql: "UPDATE feedback SET priority='critical' WHERE id=?", args: [legacy[1]] })               // unknown → medium
  expect(await countTriageByLane(P)).toEqual({ urgent: 2, high: 4, medium: 5, low: 1 })
})

test("listTriagePage pages ONE lane with a keyset cursor — no gaps, no repeats, hasMore ends", async () => {
  const P = `proj_lane_page_${Date.now()}`
  const t0 = 5_000_000
  const medium = await seed(P, "medium", 7, t0)
  await seed(P, "high", 5, t0 - 500)   // interleaved timestamps in another lane must not leak in
  // two medium rows sharing one created_at — the id tiebreak keeps the cursor exact
  await db!.execute({ sql: "UPDATE feedback SET created_at=? WHERE id IN (?, ?)", args: [t0 - 3000, medium[3], medium[4]] })

  const seen: string[] = []
  let before: { createdAt: number; id: string } | undefined
  for (let guard = 0; guard < 10; guard++) {
    const page = await listTriagePage(P, { lane: "medium", before, limit: 3 })
    page.items.forEach((t: any) => { expect(t.priority).toBe("medium"); seen.push(t.id) })
    if (!page.hasMore) break
    const last = page.items[page.items.length - 1]
    before = { createdAt: last.createdAt, id: last.id }
  }
  expect(seen.length).toBe(7)
  expect(new Set(seen).size).toBe(7)
  expect(new Set(seen)).toEqual(new Set(medium))
})

test("listTriageFeedback with no options is unchanged: newest first, capped at 200", async () => {
  const P = `proj_lane_cap_${Date.now()}`
  await seed(P, "medium", 203, 9_000_000)
  const rows = await listTriageFeedback(P)
  expect(rows.length).toBe(200)
  for (let i = 1; i < rows.length; i++) expect(rows[i - 1].createdAt >= rows[i].createdAt).toBe(true)
  expect((await countTriageByLane(P)).medium).toBe(203)
}, 60_000)   // seeds 203 rows one insert at a time

test("GET /triage: lane param validated, page returns hasMore, base returns laneTotals", () => {
  const i = SERVER.indexOf('sub === "/triage")')
  const route = SERVER.slice(i, i + 3500)
  expect(route).toContain('url.searchParams.get("lane")')
  expect(route).toContain("listTriagePage(proj.id, {")
  expect(route).toContain("countTriageByLane(proj.id)")
  expect(route).toContain("laneTotals")
  expect(route).toContain("hasMore")
  expect(route).toMatch(/lane must be one of/)
})

test("board lanes scroll independently and show a loading footer", () => {
  expect(HTML).toMatch(/\[data-view="triage"\] \.kanban \.kb-list \{[^}]*overflow-y: auto/)
  expect(HTML).toMatch(/\[data-view="triage"\] \.kanban \.kb-col \{[^}]*max-height:/)
  expect(HTML).toContain('f.className = "tg-lane-more"')
  expect(HTML).toContain('class="tg-lane-sk-l"')
  // never the shared .sk class — swrSection would read it as a stuck skeleton and wipe the board to "Couldn't load"
  expect(HTML).not.toContain('class="sk tg-lane-sk-l"')
  expect(HTML).toContain("tg-lane-retry")
})

test("board keeps lane scroll across re-renders and pages each lane from the server", () => {
  const i = HTML.indexOf("function renderTriageBoard(host, items)")
  const board = HTML.slice(i, i + 3500)
  expect(board).toContain("prevScroll[l.getAttribute(\"data-key\")] = l.scrollTop")
  expect(board).toContain("listEl.scrollTop = prevScroll[key]")
  expect(HTML).toContain('const qs = new URLSearchParams({ lane: key, limit: "30" })')
  expect(HTML).toContain('qs.set("beforeId", String(last.id))')
  // the live poll's refresh keeps rows a lane already paged in
  expect(HTML).toContain("const kept = samePid ? (_triageItems || []).filter(t => t._tgExtra && !ids.has(String(t.id))) : []")
})

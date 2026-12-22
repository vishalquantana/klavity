import { test, expect } from "bun:test"
import { tmpdir } from "node:os"; import { join } from "node:path"
const file = join(tmpdir(), `klav-tickets-list-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file; delete process.env.TURSO_AUTH_TOKEN
const { db, applySchema, migrateV2, insertFeedback, updateFeedbackMeta, listTicketsPaginated, listProjectReporters } = await import("./lib/db")
await applySchema(db!); await migrateV2(db!)
const P = `proj_tkl_${Date.now()}`

test("listTicketsPaginated: returns all non-new tickets by default", async () => {
  const a = await insertFeedback({ projectId: P, priority: "high", observation: "Bug A" })
  const b = await insertFeedback({ projectId: P, priority: "low", observation: "Bug B" })
  await updateFeedbackMeta(P, a, { status: "open" })
  await updateFeedbackMeta(P, b, { status: "open" })
  const result = await listTicketsPaginated(P, {})
  expect(result.tickets.length).toBeGreaterThanOrEqual(2)
  expect(result.total).toBeGreaterThanOrEqual(2)
})

test("listTicketsPaginated: filters by priority", async () => {
  const P2 = `proj_tkl2_${Date.now()}`
  const a = await insertFeedback({ projectId: P2, priority: "urgent", observation: "Urgent bug" })
  const b = await insertFeedback({ projectId: P2, priority: "medium", observation: "Medium bug" })
  await updateFeedbackMeta(P2, a, { status: "open" })
  await updateFeedbackMeta(P2, b, { status: "open" })
  const r = await listTicketsPaginated(P2, { priorities: ["urgent"] })
  expect(r.tickets.length).toBe(1)
  expect(r.tickets[0].priority).toBe("urgent")
})

test("listTicketsPaginated: filters by status", async () => {
  const P3 = `proj_tkl3_${Date.now()}`
  const a = await insertFeedback({ projectId: P3, priority: "high", observation: "Open bug" })
  const b = await insertFeedback({ projectId: P3, priority: "medium", observation: "Done bug" })
  await updateFeedbackMeta(P3, a, { status: "open" })
  await updateFeedbackMeta(P3, b, { status: "done" })
  const r = await listTicketsPaginated(P3, { statuses: ["open"] })
  expect(r.tickets.every(t => t.status === "open")).toBe(true)
  expect(r.tickets.some(t => t.status === "done")).toBe(false)
})

test("listTicketsPaginated: pagination returns correct page size", async () => {
  const P4 = `proj_tkl4_${Date.now()}`
  for (let i = 0; i < 5; i++) {
    const id = await insertFeedback({ projectId: P4, observation: `Bug ${i}` })
    await updateFeedbackMeta(P4, id, { status: "open" })
  }
  const r = await listTicketsPaginated(P4, { limit: 2, page: 1 })
  expect(r.tickets.length).toBe(2)
  expect(r.total).toBe(5)
  expect(r.totalPages).toBe(3)
  const r2 = await listTicketsPaginated(P4, { limit: 2, page: 2 })
  expect(r2.tickets.length).toBe(2)
})

test("listTicketsPaginated: source filter sim vs human", async () => {
  const P5 = `proj_tkl5_${Date.now()}`
  const a = await insertFeedback({ projectId: P5, simId: "sim_abc", observation: "Sim bug" })
  const b = await insertFeedback({ projectId: P5, observation: "Human bug" })
  await updateFeedbackMeta(P5, a, { status: "open" })
  await updateFeedbackMeta(P5, b, { status: "open" })
  const sim = await listTicketsPaginated(P5, { source: "sim" })
  expect(sim.tickets.every(t => t.source === "sim")).toBe(true)
  const human = await listTicketsPaginated(P5, { source: "human" })
  expect(human.tickets.every(t => t.source === "human")).toBe(true)
})

test("listTicketsPaginated: server-side search matches title, observation, and description", async () => {
  const project = `proj_tkl_search_${Date.now()}`
  const title = await insertFeedback({ projectId: project, observation: "fallback text", suggestedBug: { title: "Checkout timeout", description: "Payment provider did not respond" } })
  const observation = await insertFeedback({ projectId: project, observation: "The profile avatar is cropped" })
  const notes = await insertFeedback({ projectId: project, observation: "Unrelated finding" })
  await Promise.all([title, observation, notes].map(id => updateFeedbackMeta(project, id, { status: "open" })))
  await db!.execute({ sql: "UPDATE feedback SET notes=? WHERE id=?", args: ["Description mentions Safari only", notes] })

  expect((await listTicketsPaginated(project, { search: "checkout" })).tickets.map(t => t.id)).toEqual([title])
  expect((await listTicketsPaginated(project, { search: "AVATAR" })).tickets.map(t => t.id)).toEqual([observation])
  expect((await listTicketsPaginated(project, { search: "safari" })).tickets.map(t => t.id)).toEqual([notes])
})

// KD-3139: "_" and "%" are matched literally — the escape used to insert TWO backslashes, so any search containing them
// (e.g. "user_id", "50%") found nothing in the List while the Board (client-side) still matched.
test("listTicketsPaginated: search treats _ and % as literal characters", async () => {
  const project = `proj_tkl_search_lit_${Date.now()}`
  const underscore = await insertFeedback({ projectId: project, observation: "Crash when user_id is empty" })
  const percent = await insertFeedback({ projectId: project, observation: "Progress bar stuck at 50% forever" })
  const plain = await insertFeedback({ projectId: project, observation: "user id field label typo, 50 items" })
  await Promise.all([underscore, percent, plain].map(id => updateFeedbackMeta(project, id, { status: "open" })))

  expect((await listTicketsPaginated(project, { search: "user_id" })).tickets.map(t => t.id)).toEqual([underscore])
  expect((await listTicketsPaginated(project, { search: "50%" })).tickets.map(t => t.id)).toEqual([percent])
  expect((await listTicketsPaginated(project, { search: "_" })).tickets.map(t => t.id)).toEqual([underscore])
})

// KD-3095: typing a ticket ID into search must find that ticket by its number, not only by text.
test("listTicketsPaginated: search by ticket ID matches seq_num ('109', '#109', 'KD-109')", async () => {
  const project = `proj_tkl_search_id_${Date.now()}`
  const target = await insertFeedback({ projectId: project, observation: "Login button misaligned" })
  const near = await insertFeedback({ projectId: project, observation: "Footer link broken" })
  await Promise.all([target, near].map(id => updateFeedbackMeta(project, id, { status: "open" })))
  await db!.execute({ sql: "UPDATE feedback SET seq_num=? WHERE id=?", args: [109, target] })
  await db!.execute({ sql: "UPDATE feedback SET seq_num=? WHERE id=?", args: [10, near] })

  for (const q of ["109", "#109", "KD-109", "kd-109"]) {
    expect((await listTicketsPaginated(project, { search: q })).tickets.map(t => t.id)).toEqual([target])
  }
  // Exact number match: "10" finds ticket 10, not 109.
  expect((await listTicketsPaginated(project, { search: "#10" })).tickets.map(t => t.id)).toEqual([near])
  // Plain text search is unaffected.
  expect((await listTicketsPaginated(project, { search: "login" })).tickets.map(t => t.id)).toEqual([target])
})

test("listTicketsPaginated: search remains tenant-scoped and paginated", async () => {
  const project = `proj_tkl_search_page_${Date.now()}`
  const otherProject = `proj_tkl_search_other_${Date.now()}`
  for (let i = 0; i < 3; i++) {
    const id = await insertFeedback({ projectId: project, observation: `Shared search term ${i}` })
    await updateFeedbackMeta(project, id, { status: "open" })
  }
  const other = await insertFeedback({ projectId: otherProject, observation: "Shared search term private" })
  await updateFeedbackMeta(otherProject, other, { status: "open" })

  const firstPage = await listTicketsPaginated(project, { search: "shared search term", limit: 2, page: 1 })
  const secondPage = await listTicketsPaginated(project, { search: "shared search term", limit: 2, page: 2 })
  expect(firstPage.total).toBe(3)
  expect(firstPage.totalPages).toBe(2)
  expect(firstPage.tickets).toHaveLength(2)
  expect(secondPage.tickets).toHaveLength(1)
  expect([...firstPage.tickets, ...secondPage.tickets].some(t => t.id === other)).toBe(false)
})

test("listTicketsPaginated: multi-select assignees, sources, and priorities", async () => {
  const proj = `proj_tkl_multi_${Date.now()}`
  const t1 = await insertFeedback({ projectId: proj, priority: "urgent", simId: "sim_1", observation: "Urgent sim bug" })
  const t2 = await insertFeedback({ projectId: proj, priority: "high", observation: "High human bug" })
  const t3 = await insertFeedback({ projectId: proj, priority: "low", observation: "Low manual bug" })
  await updateFeedbackMeta(proj, t1, { status: "open", assignee: "alice@example.com" })
  await updateFeedbackMeta(proj, t2, { status: "open", assignee: "bob@example.com" })
  await updateFeedbackMeta(proj, t3, { status: "open", assignee: "" })
  await db!.execute({ sql: "UPDATE feedback SET source='manual' WHERE id=?", args: [t3] })

  // Multi-assignees
  const rAssignee = await listTicketsPaginated(proj, { assignees: ["alice@example.com", "__unassigned__"] })
  expect(rAssignee.tickets.map(t => t.id).sort()).toEqual([t1, t3].sort())

  // Multi-priorities
  const rPriority = await listTicketsPaginated(proj, { priorities: ["urgent", "low"] })
  expect(rPriority.tickets.map(t => t.id).sort()).toEqual([t1, t3].sort())

  // Multi-sources
  const rSources = await listTicketsPaginated(proj, { sources: ["sim", "manual"] })
  expect(rSources.tickets.map(t => t.id).sort()).toEqual([t1, t3].sort())
})

// [feature] "Reported by" filter: reporterEmail is COALESCE(contact_email, actor_email) (see the row
// projection below), so the filter must match on the same expression or it would disagree with what the
// UI actually displays as "Reporter".
test("listTicketsPaginated: filters by reporter (actor_email), including the Anonymous bucket", async () => {
  const proj = `proj_tkl_reporter_${Date.now()}`
  const a = await insertFeedback({ projectId: proj, actorEmail: "alice@example.com", observation: "Alice's bug" })
  const b = await insertFeedback({ projectId: proj, actorEmail: "bob@example.com", observation: "Bob's bug" })
  const c = await insertFeedback({ projectId: proj, observation: "Anonymous bug" }) // no actorEmail at all
  await Promise.all([a, b, c].map(id => updateFeedbackMeta(proj, id, { status: "open" })))

  const rAlice = await listTicketsPaginated(proj, { reporter: "alice@example.com" })
  expect(rAlice.tickets.map(t => t.id)).toEqual([a])
  expect(rAlice.tickets[0].reporterEmail).toBe("alice@example.com")

  const rAnon = await listTicketsPaginated(proj, { reporter: "" })
  expect(rAnon.tickets.map(t => t.id)).toEqual([c])

  const rMulti = await listTicketsPaginated(proj, { reporters: ["alice@example.com", "__unreported__"] })
  expect(rMulti.tickets.map(t => t.id).sort()).toEqual([a, c].sort())

  const rBob = await listTicketsPaginated(proj, { reporters: ["bob@example.com"] })
  expect(rBob.tickets.map(t => t.id)).toEqual([b])
})

// QPQ-31: a contact (someone who typed their email into the composer without an account) takes priority
// over actor_email in the reporterEmail projection — the filter must match that same precedence.
test("listTicketsPaginated: reporter filter honours contact_email over actor_email (QPQ-31 precedence)", async () => {
  const proj = `proj_tkl_reporter_contact_${Date.now()}`
  const id = await insertFeedback({ projectId: proj, actorEmail: "signedin@example.com", observation: "Contact wins" })
  await updateFeedbackMeta(proj, id, { status: "open" })
  await db!.execute({ sql: "UPDATE feedback SET contact_email=? WHERE id=?", args: ["contact@example.com", id] })

  const byContact = await listTicketsPaginated(proj, { reporter: "contact@example.com" })
  expect(byContact.tickets.map(t => t.id)).toEqual([id])
  expect(byContact.tickets[0].reporterEmail).toBe("contact@example.com")

  const byActor = await listTicketsPaginated(proj, { reporter: "signedin@example.com" })
  expect(byActor.tickets.map(t => t.id)).toEqual([])
})

// [bug] The "Reported by" dropdown built its options from whichever tickets the dashboard happened to
// have loaded, so it started at the payload's truncated preview and grew to everyone once the board's
// own 200-row fetch merged in — it read as the filter resetting itself after a selection. The option
// list is answered from the whole project instead, independent of what is on screen.
test("listProjectReporters: the whole project's reporters, not whichever tickets are loaded", async () => {
  const proj = `proj_tkl_replist_${Date.now()}`
  const named = await insertFeedback({ projectId: proj, actorEmail: "bob@example.com", observation: "Bob" })
  const contact = await insertFeedback({ projectId: proj, actorEmail: "signedin@example.com", observation: "Contact wins" })
  const anon = await insertFeedback({ projectId: proj, observation: "Anonymous" })
  await Promise.all([named, contact, anon].map(id => updateFeedbackMeta(proj, id, { status: "open" })))
  // contact_email takes precedence over actor_email, exactly as the filter and the UI projection do.
  await db!.execute({ sql: "UPDATE feedback SET contact_email=? WHERE id=?", args: ["Alice@Example.com ", contact] })

  const reporters = await listProjectReporters(proj)
  // Normalized and de-duplicated; the signed-in address it overrode is NOT offered; anonymous has no
  // email of its own (the dropdown covers it with a static "Anonymous" entry).
  expect(reporters).toEqual(["alice@example.com", "bob@example.com"])

  // Scoped to the project, and empty rather than throwing for one with nothing in it.
  expect(await listProjectReporters(`proj_tkl_none_${Date.now()}`)).toEqual([])
})

// Per project, exactly like the Assignee filter: the dropdown offers the people who reported to THIS
// project, never someone who only ever filed against another one — including when the two projects
// share a reporter, where the shared address must still appear in both.
test("listProjectReporters: one project's reporters never leak into another's", async () => {
  const stamp = Date.now()
  const projA = `proj_tkl_scopeA_${stamp}`, projB = `proj_tkl_scopeB_${stamp}`
  const mk = async (projectId: string, email: string, observation: string) => {
    const id = await insertFeedback({ projectId, actorEmail: email, observation })
    await updateFeedbackMeta(projectId, id, { status: "open" })
    return id
  }
  await mk(projA, "only-a@example.com", "A only")
  await mk(projA, "shared@example.com", "shared, filed in A")
  await mk(projB, "only-b@example.com", "B only")
  await mk(projB, "shared@example.com", "shared, filed in B")

  expect(await listProjectReporters(projA)).toEqual(["only-a@example.com", "shared@example.com"])
  expect(await listProjectReporters(projB)).toEqual(["only-b@example.com", "shared@example.com"])

  // And selecting the shared reporter in one project must only ever return that project's ticket.
  const inA = await listTicketsPaginated(projA, { reporters: ["shared@example.com"] })
  expect(inA.tickets.map(t => t.observation)).toEqual(["shared, filed in A"])
})

// Emails are stored verbatim (setFeedbackContactEmail does not normalize), while the dropdown offers a
// normalized address. Matching exactly meant picking a reporter silently hid the tickets they filed
// under a different case or with stray whitespace.
test("listTicketsPaginated: the reporter filter matches regardless of case or stray whitespace", async () => {
  const proj = `proj_tkl_repcase_${Date.now()}`
  const a = await insertFeedback({ projectId: proj, observation: "Mixed case + trailing space" })
  const b = await insertFeedback({ projectId: proj, observation: "Already normalized" })
  const other = await insertFeedback({ projectId: proj, actorEmail: "bob@example.com", observation: "Someone else" })
  await Promise.all([a, b, other].map(id => updateFeedbackMeta(proj, id, { status: "open" })))
  await db!.execute({ sql: "UPDATE feedback SET contact_email=? WHERE id=?", args: ["Alice@Example.com ", a] })
  await db!.execute({ sql: "UPDATE feedback SET contact_email=? WHERE id=?", args: ["alice@example.com", b] })

  // The dropdown offers one option for Alice; selecting it must return BOTH of her tickets.
  expect(await listProjectReporters(proj)).toEqual(["alice@example.com", "bob@example.com"])
  const alice = await listTicketsPaginated(proj, { reporters: ["alice@example.com"] })
  expect(alice.tickets.map(t => t.id).sort()).toEqual([a, b].sort())

  // Still exact about WHO: it must not start matching a different reporter.
  const bob = await listTicketsPaginated(proj, { reporters: ["bob@example.com"] })
  expect(bob.tickets.map(t => t.id)).toEqual([other])
  expect((await listTicketsPaginated(proj, { reporters: ["nobody@example.com"] })).tickets).toEqual([])
})

// KD-236: an unset priority is the canonical default "medium" (what the ticket detail page shows), so the Medium
// filter must include it — and only Medium.
test("listTicketsPaginated: the Medium filter includes tickets with no stored priority", async () => {
  const proj = `proj_tkl_unsetpri_${Date.now()}`
  const unset = await insertFeedback({ projectId: proj, observation: "No priority stored" })
  const blank = await insertFeedback({ projectId: proj, observation: "Blank priority" })
  const med = await insertFeedback({ projectId: proj, priority: "medium", observation: "Medium bug" })
  const high = await insertFeedback({ projectId: proj, priority: "high", observation: "High bug" })
  for (const id of [unset, blank, med, high]) await updateFeedbackMeta(proj, id, { status: "open" })
  await db!.execute({ sql: "UPDATE feedback SET priority=NULL WHERE id=?", args: [unset] })
  await db!.execute({ sql: "UPDATE feedback SET priority='' WHERE id=?", args: [blank] })
  const rMed = await listTicketsPaginated(proj, { priorities: ["medium"] })
  expect(rMed.tickets.map(t => t.id).sort()).toEqual([unset, blank, med].sort())
  const rHigh = await listTicketsPaginated(proj, { priorities: ["high"] })
  expect(rHigh.tickets.map(t => t.id)).toEqual([high])
})

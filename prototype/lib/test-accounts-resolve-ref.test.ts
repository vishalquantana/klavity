// KD-3297: a run asked for a new login by the Reference name as typed ("New Test") while it is saved under the key
// "new-test", and failed with 'unknown test account "New Test"'. The lookup takes the key or the typed Reference name.
import { test, expect, beforeAll } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

process.env.KLAV_SECRET = Buffer.alloc(32, 7).toString("base64")
const file = join(tmpdir(), `klav-accref-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })
const { createTestAccount, resolveTestAccountRef } = await import("./test-accounts")

const P = "proj_accref_test"
const add = (name: string, displayName: string, loginEmail: string) => createTestAccount(P, { name, displayName, loginEmail, password: "fake-pw", authShape: "password" })

test("finds a login by its key, and by its Reference name as typed", async () => {
  await add("new-test", "new test", "first@example.com")
  expect((await resolveTestAccountRef(P, "new-test"))?.loginEmail).toBe("first@example.com")
  expect((await resolveTestAccountRef(P, "new test"))?.name).toBe("new-test")
  expect((await resolveTestAccountRef(P, "  New Test "))?.name).toBe("new-test")   // case and outer spaces ignored
})

test("two logins with the same Reference name: the newest one (the one just entered)", async () => {
  await new Promise((r) => setTimeout(r, 5))
  await add("new-test-2", "new test", "second@example.com")
  expect((await resolveTestAccountRef(P, "new test"))?.name).toBe("new-test-2")
  expect((await resolveTestAccountRef(P, "new-test"))?.loginEmail).toBe("first@example.com")   // an exact key still wins
})

test("an unknown name is still unknown", async () => {
  expect(await resolveTestAccountRef(P, "nobody")).toBeNull()
  expect(await resolveTestAccountRef(P, "")).toBeNull()
  expect(await resolveTestAccountRef("proj_other", "new test")).toBeNull()   // never another project's login
})

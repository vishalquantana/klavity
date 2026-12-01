// Demo OTP configuration (Option A). `{{cred:<account>:otp}}` for a PASSWORD-type test account (PX4: email -> password -> security code)
// resolves to KLAV_TEST_OTP_CODE - but ONLY under the guarded test configuration:
//     KLAV_TEST_OTP === "1"  AND  NODE_ENV is explicitly "development" or "test"  AND  KLAV_TEST_OTP_CODE is non-empty.
// Everywhere else it is refused with a clear message. The production /opsadmin time-boxed gate keeps working for OTP-type accounts, and the
// env flag can never turn the bypass on in production. The code itself is never part of an error message.
// Real (temp) database; no browser, no network.
import { describe, test, expect, beforeAll, afterEach } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

process.env.KLAV_SECRET = Buffer.alloc(32, 9).toString("base64")
const file = join(tmpdir(), `klav-creds-otp-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN

const { reconnectDb, applySchema, migrateV2 } = await import("./db")
beforeAll(async () => { const db = reconnectDb("file:" + file); await applySchema(db); await migrateV2(db) })

const { resolveCredRefs } = await import("./trails-creds")
const { createTestAccount } = await import("./test-accounts")
const G = await import("./test-otp-gate")

const P = "proj_creds_test_otp"
const SECRET_CODE = "493827"          // a made-up value used only inside this test file
const KEYS = ["KLAV_TEST_OTP", "KLAV_TEST_OTP_CODE", "NODE_ENV"] as const
const saved: Record<string, string | undefined> = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]))
const setEnv = (e: Partial<Record<(typeof KEYS)[number], string | undefined>>) => {
  for (const k of KEYS) { const v = k in e ? e[k] : undefined; if (v === undefined) delete process.env[k]; else process.env[k] = v }
}
afterEach(async () => {
  for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k] }
  await G.disableTestOtpGate("test")
})
const refuses = async (ref: string) => { try { await resolveCredRefs(P, ref); return null } catch (e: any) { return String(e?.message || e) } }

describe("password-type account: the guarded test configuration", () => {
  beforeAll(async () => { await createTestAccount(P, { name: "px4", loginEmail: "px4@test.local", password: "pw-not-the-code" }) })

  for (const nodeEnv of ["test", "development"]) {
    test(`resolves {{cred:px4:otp}} to KLAV_TEST_OTP_CODE when KLAV_TEST_OTP=1 and NODE_ENV=${nodeEnv}`, async () => {
      setEnv({ KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: nodeEnv })
      expect(await resolveCredRefs(P, "{{cred:px4:otp}}")).toBe(SECRET_CODE)
      // the other placeholders of the same account are unaffected
      expect(await resolveCredRefs(P, "{{cred:px4:password}}")).toBe("pw-not-the-code")
      expect(await resolveCredRefs(P, "{{cred:px4:email}}")).toBe("px4@test.local")
    })
  }

  test("is REJECTED in production even when KLAV_TEST_OTP=1 and a code are set", async () => {
    setEnv({ KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: "production" })
    const msg = await refuses("{{cred:px4:otp}}")
    expect(msg).toMatch(/not permitted/i)
    expect(msg).toMatch(/production|development|test/i)
    expect(msg).not.toContain(SECRET_CODE)
  })

  for (const nodeEnv of [undefined, "", "staging", "prod", "Production", "DEVELOPMENT"]) {
    test(`is rejected unless NODE_ENV is EXPLICITLY development or test (NODE_ENV=${JSON.stringify(nodeEnv)})`, async () => {
      setEnv({ KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: nodeEnv })
      const msg = await refuses("{{cred:px4:otp}}")
      expect(msg).toMatch(/not permitted/i)
      expect(msg).not.toContain(SECRET_CODE)
    })
  }

  for (const flag of [undefined, "", "0", "true", "yes", "2"]) {
    test(`is rejected unless KLAV_TEST_OTP is exactly "1" (KLAV_TEST_OTP=${JSON.stringify(flag)})`, async () => {
      setEnv({ KLAV_TEST_OTP: flag, KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: "test" })
      const msg = await refuses("{{cred:px4:otp}}")
      expect(msg).toMatch(/KLAV_TEST_OTP/)
      expect(msg).not.toContain(SECRET_CODE)
    })
  }

  for (const code of [undefined, "", "   "]) {
    test(`a missing or empty KLAV_TEST_OTP_CODE is a clear error (KLAV_TEST_OTP_CODE=${JSON.stringify(code)})`, async () => {
      setEnv({ KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: code, NODE_ENV: "test" })
      const msg = await refuses("{{cred:px4:otp}}")
      expect(msg).toMatch(/KLAV_TEST_OTP_CODE/)
      expect(msg).toMatch(/not set|empty/i)
    })
  }

  test("the production /opsadmin time-boxed gate does NOT unlock this path for a password-type account", async () => {
    setEnv({ KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: "production" })       // no env flag at all
    await G.enableTestOtpGate("px4@test.local", 1, "ops@test.local")
    const msg = await refuses("{{cred:px4:otp}}")
    expect(msg).toMatch(/KLAV_TEST_OTP/)
    expect(msg).not.toContain(SECRET_CODE)
  })

  test("a token-type account still has no OTP, even in the guarded configuration", async () => {
    await createTestAccount(P, { name: "tok", loginEmail: "tok@test.local", authShape: "token", password: "tok-secret" } as any)
    setEnv({ KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: "test" })
    expect(await refuses("{{cred:tok:otp}}")).toMatch(/does not have an OTP code/)
  })
})

describe("OTP-type account: existing behaviour is preserved, production stays /opsadmin-only", () => {
  beforeAll(async () => { await createTestAccount(P, { name: "otpacct", loginEmail: "otp@test.local", authShape: "otp" }) })

  test("env bootstrap in test/development still yields the fixed 666666 (unchanged)", async () => {
    for (const nodeEnv of ["test", "development"]) {
      setEnv({ KLAV_TEST_OTP: "1", NODE_ENV: nodeEnv })
      expect(await resolveCredRefs(P, "{{cred:otpacct:otp}}")).toBe("666666")
    }
  })

  test("the env flag alone can NOT enable the bypass in production (rejected, with a message pointing at /opsadmin)", async () => {
    setEnv({ KLAV_TEST_OTP: "1", NODE_ENV: "production" })
    const msg = await refuses("{{cred:otpacct:otp}}")
    expect(msg).toMatch(/not permitted/i)
    expect(msg).toMatch(/opsadmin/i)
  })

  test("the production /opsadmin time-boxed gate still works (env flag unset)", async () => {
    setEnv({ NODE_ENV: "production" })
    await G.enableTestOtpGate("otp@test.local", 1, "ops@test.local")
    expect(await resolveCredRefs(P, "{{cred:otpacct:otp}}")).toBe("666666")
  })

  test("an EXPIRED /opsadmin gate is inert in production", async () => {
    setEnv({ NODE_ENV: "production" })
    await G.enableTestOtpGate("otp@test.local", 1, "ops@test.local")
    const db = (await import("./db")).db!
    await db.execute({ sql: "UPDATE schema_meta SET value = json_set(value, '$.enabledUntil', ?) WHERE key = 'test_otp_gate'", args: [Date.now() - 1000] })
    expect(await refuses("{{cred:otpacct:otp}}")).toMatch(/KLAV_TEST_OTP|opsadmin/)
  })

  test("with no gate at all the original refusal is unchanged (it names KLAV_TEST_OTP)", async () => {
    setEnv({ NODE_ENV: "test" })
    expect(await refuses("{{cred:otpacct:otp}}")).toMatch(/KLAV_TEST_OTP/)
  })
})

describe("the resolved code never leaves the resolver in an error or a stored value", () => {
  test("no refusal message contains the configured code, in any configuration", async () => {
    await createTestAccount(P, { name: "leakcheck", loginEmail: "l@test.local", password: "pw" })
    const configs: Array<Parameters<typeof setEnv>[0]> = [
      { KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: "production" },
      { KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: SECRET_CODE },
      { KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: "test" },
      { KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: "", NODE_ENV: "test" },
    ]
    for (const c of configs) { setEnv(c); const m = await refuses("{{cred:leakcheck:otp}}"); expect(m).not.toBeNull(); expect(m).not.toContain(SECRET_CODE) }
  })
  test("the placeholder text itself is never rewritten: resolving returns a NEW string and does not mutate the stored value", async () => {
    setEnv({ KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: SECRET_CODE, NODE_ENV: "test" })
    const stored = "{{cred:leakcheck:otp}}"
    const resolved = await resolveCredRefs(P, stored)
    expect(resolved).toBe(SECRET_CODE)
    expect(stored).toBe("{{cred:leakcheck:otp}}")
  })
})

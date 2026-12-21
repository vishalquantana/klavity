// Option 2: a password-type test account can carry its own test security code (encrypted at rest). `{{cred:<acct>:otp}}`
// resolves to that stored code first; with none stored it falls back to the guarded env path (KLAV_TEST_OTP=1 ...).
// A stored code is refused in production. The code never appears in errors, listings or plaintext in the DB.
// Real (temp) database; no browser, no network.
import { describe, test, expect, beforeAll, afterEach } from "bun:test"
import { tmpdir } from "node:os"
import { join } from "node:path"

process.env.KLAV_SECRET = Buffer.alloc(32, 7).toString("base64")
const file = join(tmpdir(), `klav-creds-acct-otp-${Date.now()}-${Math.random().toString(36).slice(2)}.db`)
process.env.TURSO_DATABASE_URL = "file:" + file
delete process.env.TURSO_AUTH_TOKEN

const { reconnectDb, applySchema, migrateV2, db } = await import("./db")
let client: any
beforeAll(async () => { client = reconnectDb("file:" + file); await applySchema(client); await migrateV2(client) })

const { resolveCredRefs } = await import("./trails-creds")
const TA = await import("./test-accounts")

const P = "proj_creds_account_otp"
const STORED = "147852"        // local test value (the code used in the PX4 objective); only inside this test file
const ENV_CODE = "493827"
const KEYS = ["KLAV_TEST_OTP", "KLAV_TEST_OTP_CODE", "NODE_ENV", "KLAV_ENV"] as const
const saved: Record<string, string | undefined> = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]))
const setEnv = (e: Partial<Record<(typeof KEYS)[number], string | undefined>>) => {
  for (const k of KEYS) { const v = k in e ? e[k] : undefined; if (v === undefined) delete process.env[k]; else process.env[k] = v }
}
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k] } })
const err = async (ref: string) => { try { await resolveCredRefs(P, ref); return null } catch (e: any) { return String(e?.message || e) } }

describe("stored test security code on a password-type account", () => {
  beforeAll(async () => {
    await TA.createTestAccount(P, { name: "withcode", loginEmail: "a@test.local", password: "pw-a", otpCode: STORED })
    await TA.createTestAccount(P, { name: "nocode", loginEmail: "b@test.local", password: "pw-b" })
  })

  test("resolves to the stored code with NO env flags set (NODE_ENV unset)", async () => {
    setEnv({})
    expect(await resolveCredRefs(P, "{{cred:withcode:otp}}")).toBe(STORED)
    expect(await resolveCredRefs(P, "{{cred:withcode:password}}")).toBe("pw-a")
    expect(await resolveCredRefs(P, "{{cred:withcode:email}}")).toBe("a@test.local")
  })

  test("the stored code wins over the env code", async () => {
    setEnv({ KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: ENV_CODE, NODE_ENV: "test" })
    expect(await resolveCredRefs(P, "{{cred:withcode:otp}}")).toBe(STORED)
  })

  test("an account with no stored code still uses the guarded env path (unchanged behaviour)", async () => {
    setEnv({ KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: ENV_CODE, NODE_ENV: "test" })
    expect(await resolveCredRefs(P, "{{cred:nocode:otp}}")).toBe(ENV_CODE)
    setEnv({})
    expect(await err("{{cred:nocode:otp}}")).toMatch(/requires KLAV_TEST_OTP=1/)
  })

  for (const e of [{ NODE_ENV: "production" }, { KLAV_ENV: "production" }, { KLAV_ENV: "prod" }, { NODE_ENV: "Production" }] as const) {
    test(`the stored code is used in production too (${JSON.stringify(e)})`, async () => {
      setEnv(e)
      expect(await resolveCredRefs(P, "{{cred:withcode:otp}}")).toBe(STORED)
    })

    test(`an account with no stored code is still refused the env code in production (${JSON.stringify(e)})`, async () => {
      setEnv({ ...e, KLAV_TEST_OTP: "1", KLAV_TEST_OTP_CODE: ENV_CODE })
      const m = await err("{{cred:nocode:otp}}")
      expect(m).toMatch(/not permitted/i)
      expect(m).not.toContain(ENV_CODE)
    })
  }

  test("stored encrypted at rest; listings expose only a boolean", async () => {
    const raw: any = (await db!.execute({ sql: "SELECT otp_code_enc FROM test_accounts WHERE project_id=? AND name='withcode'", args: [P] })).rows[0]
    expect(String(raw.otp_code_enc)).not.toBe("")
    expect(String(raw.otp_code_enc)).not.toContain(STORED)
    const list = await TA.listTestAccounts(P)
    const w: any = list.find((a) => a.name === "withcode"); const n: any = list.find((a) => a.name === "nocode")
    expect(w.hasOtpCode).toBe(true); expect(n.hasOtpCode).toBe(false)
    expect(JSON.stringify(list)).not.toContain(STORED)
  })

  test("set / replace / clear through setTestAccountOtpCode", async () => {
    const acc = await TA.getTestAccountByName(P, "nocode")
    expect(await TA.setTestAccountOtpCode(P, acc!.id, "246810")).toBe(true)
    setEnv({}); expect(await resolveCredRefs(P, "{{cred:nocode:otp}}")).toBe("246810")
    expect(await TA.setTestAccountOtpCode(P, acc!.id, null)).toBe(true)
    expect((await TA.getTestAccountByName(P, "nocode"))!.hasOtpCode).toBe(false)
    expect(await err("{{cred:nocode:otp}}")).toMatch(/requires KLAV_TEST_OTP=1/)
    expect(await TA.setTestAccountOtpCode(P, "tacc_missing", "123456")).toBe(false)
    expect(await TA.setTestAccountOtpCode("other_project", acc!.id, "123456")).toBe(false)
  })

  test("rejects blank, over-long or non-code values", async () => {
    const acc = await TA.getTestAccountByName(P, "nocode")
    for (const bad of ["", "   ", "x".repeat(65), "12 34;drop", "{{cred:x:otp}}"]) {
      await expect(TA.setTestAccountOtpCode(P, acc!.id, bad)).rejects.toThrow(/security code/i)
    }
    await expect(TA.createTestAccount(P, { name: "badcode", loginEmail: "c@test.local", password: "pw", otpCode: "x".repeat(65) })).rejects.toThrow(/security code/i)
  })

  test("an otp code is only valid on a password-type account", async () => {
    await expect(TA.createTestAccount(P, { name: "otpshape", loginEmail: "d@test.local", authShape: "otp", otpCode: STORED })).rejects.toThrow(/password-type/i)
    const id = await TA.createTestAccount(P, { name: "otpshape2", loginEmail: "e@test.local", authShape: "otp" })
    await expect(TA.setTestAccountOtpCode(P, id, STORED)).rejects.toThrow(/password-type/i)
  })

  test("the migration adds the column exactly once and is idempotent", async () => {
    await applySchema(client); await applySchema(client)
    const cols = (await db!.execute("PRAGMA table_info(test_accounts)")).rows.map((r: any) => String(r.name))
    expect(cols.filter((c) => c === "otp_code_enc").length).toBe(1)
  })
})

// ── Option 1: adopt a labelled code from the objective onto an account that has none ──────────────────────────
describe("adoptObjectiveOtpCode", () => {
  const OBJ = 'Log in. Enter security code 147852 when the MFA field requires it.'
  let adopt: typeof import("./trails-creds").adoptObjectiveOtpCode
  beforeAll(async () => {
    adopt = (await import("./trails-creds")).adoptObjectiveOtpCode
    for (const n of ["adopt-none", "adopt-has", "adopt-prod", "adopt-nolabel"]) await TA.createTestAccount(P, { name: n, loginEmail: `${n}@test.local`, password: "pw", ...(n === "adopt-has" ? { otpCode: "999000" } : {}) })
    await TA.createTestAccount(P, { name: "adopt-otpshape", loginEmail: "o@test.local", authShape: "otp" })
  })

  test("saves the objective's labelled code onto a password account with none; replay then resolves it", async () => {
    setEnv({})
    expect(await adopt(P, "adopt-none", OBJ)).toBe("saved")
    expect((await TA.getTestAccountByName(P, "adopt-none"))!.hasOtpCode).toBe(true)
    expect(await resolveCredRefs(P, "{{cred:adopt-none:otp}}")).toBe("147852")
  })

  test("never overwrites a code the account already has", async () => {
    setEnv({})
    expect(await adopt(P, "adopt-has", OBJ)).toBe("has-code")
    expect(await resolveCredRefs(P, "{{cred:adopt-has:otp}}")).toBe("999000")
  })

  test("does nothing in production, without a labelled code, for otp-shape or unknown accounts", async () => {
    setEnv({ NODE_ENV: "production" })
    expect(await adopt(P, "adopt-prod", OBJ)).toBe("production")
    expect((await TA.getTestAccountByName(P, "adopt-prod"))!.hasOtpCode).toBe(false)
    setEnv({})
    expect(await adopt(P, "adopt-nolabel", "Click 1234 items then save")).toBe("none")
    expect(await adopt(P, "adopt-otpshape", OBJ)).toBe("not-password")
    expect(await adopt(P, "no-such-account", OBJ)).toBe("unknown-account")
    expect((await TA.getTestAccountByName(P, "adopt-nolabel"))!.hasOtpCode).toBe(false)
  })
})

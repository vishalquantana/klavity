// ADR-0001: Trails store {{cred:<account>:email|password|otp}} placeholders, never secrets. This module
// resolves a placeholder to its live value at RUN TIME only. Callers must never persist, log, or
// send the resolved value anywhere (evidence keeps the placeholder; screenshots dot passwords).
// KLA-103: added "otp" field for OTP/passwordless auth shapes (uses KLAV_TEST_OTP bypass).
import { getTestAccountSecret, getTestAccountByName, setTestAccountOtpCode } from "./test-accounts"
import { extractObjectiveOtp } from "./objective-otp"
import { decryptSecret } from "./crypto"
import { db, getAutosimAuthConfigEncrypted } from "./db"
import { getTestOtpGate } from "./test-otp-gate"

export const CRED_RE = /\{\{cred:([a-z0-9_-]{1,40}):(email|password|otp|token)\}\}/g
export const AUTOSIM_AUTH_CRED_RE = /\{\{autosim_auth:(email|secret|otp|link)\}\}/g

/** Parallel AutoSims T3: the named test accounts a trail's recorded steps log in with ({{cred:<name>:…}}).
 *  The project-wide login ({{autosim_auth:…}}) is deliberately not included: every run of a project may use it. */
export async function trailAccountNames(projectId: string, trailId: string): Promise<string[]> {
  const r = await db!.execute({
    sql: `SELECT action_value FROM trail_steps WHERE project_id=? AND trail_id=? AND action_value LIKE '%{{cred:%'`,
    args: [projectId, trailId],
  })
  const out = new Set<string>()
  for (const row of r.rows as any[]) for (const m of String(row.action_value ?? "").matchAll(CRED_RE)) out.add(m[1])
  return [...out].sort()
}

export function hasCredRef(v: string): boolean {
  CRED_RE.lastIndex = 0
  AUTOSIM_AUTH_CRED_RE.lastIndex = 0
  return CRED_RE.test(v) || AUTOSIM_AUTH_CRED_RE.test(v)
}

export const TEST_OTP_CODE = "666666"

/** The env bootstrap of the test OTP is for local development and tests ONLY: NODE_ENV must be explicitly "development" or "test". */
export function testOtpEnvAllowed(): boolean {
  const e = process.env.NODE_ENV
  return e === "development" || e === "test"
}

/** Production, by either switch (NODE_ENV or KLAV_ENV; case-insensitive; "prod" counts). Codes are not auto-saved from an objective here. */
function isProductionEnv(): boolean {
  const n = (process.env.NODE_ENV ?? "").trim().toLowerCase()
  const k = (process.env.KLAV_ENV ?? "").trim().toLowerCase()
  return n === "production" || n === "prod" || k === "production" || k === "prod"
}

function notPermittedMessage(name: string): string {
  return `{{cred:${name}:otp}}: the test OTP configuration is not permitted in this environment ` +
    `(NODE_ENV must be explicitly "development" or "test"). In production use the time-boxed /opsadmin test-OTP gate.`
}

/** Is the production /opsadmin time-boxed gate switched on right now? (Deliberately ignores the env bootstrap.) */
async function opsadminGateActive(): Promise<boolean> {
  return (await getTestOtpGate()).enabledUntil > Date.now()
}

/**
 * Option A (demo): `{{cred:<password-account>:otp}}` -> KLAV_TEST_OTP_CODE, only when ALL of these hold:
 *   KLAV_TEST_OTP is exactly "1", NODE_ENV is explicitly "development" or "test", KLAV_TEST_OTP_CODE is set and non-empty.
 * The code lives only in the local environment; it is not hardcoded, and no message below ever contains it.
 */
function guardedTestOtpCode(name: string): string {
  if (process.env.KLAV_TEST_OTP !== "1") {
    throw new Error(`{{cred:${name}:otp}} on a password-type account requires KLAV_TEST_OTP=1 (local development/test only)`)
  }
  if (!testOtpEnvAllowed()) throw new Error(notPermittedMessage(name))
  const code = process.env.KLAV_TEST_OTP_CODE
  if (code === undefined || code.trim() === "") {
    throw new Error(`{{cred:${name}:otp}}: KLAV_TEST_OTP_CODE is not set or is empty - set it locally to the test security code`)
  }
  return code.trim()
}

/**
 * Option 1: when an AutoSim is created with a labelled MFA code in its objective ("Enter security code 147852") and the chosen
 * password-type account has no stored code, save that code (encrypted) on the account so REPLAYS can fill it from the account
 * instead of process env. Never overwrites an existing code; skipped in production. The code is never logged or returned.
 */
export type AdoptOtpResult = "saved" | "none" | "has-code" | "not-password" | "production" | "unknown-account"
export async function adoptObjectiveOtpCode(projectId: string, accountName: string, objective: string, opts: { overwrite?: boolean } = {}): Promise<AdoptOtpResult> {
  const code = extractObjectiveOtp(objective)
  if (!code) return "none"
  if (isProductionEnv()) return "production"
  const acc = await getTestAccountByName(projectId, accountName)
  if (!acc) return "unknown-account"
  if (acc.authShape !== "password") return "not-password"
  if (acc.hasOtpCode && !opts.overwrite) return "has-code"   // KD-3222: only the explicit activation of a partial draft passes overwrite
  return (await setTestAccountOtpCode(projectId, acc.id, code)) ? "saved" : "unknown-account"
}

export type CredResolver =(projectId: string, value: string) => Promise<string>

export const resolveCredRefs: CredResolver = async (projectId, value) => {
  CRED_RE.lastIndex = 0
  let out = value
  for (const m of value.matchAll(CRED_RE)) {
    const [whole, name, field] = m
    const sec = await getTestAccountSecret(projectId, name)
    if (!sec) throw new Error(`unknown test account: ${name}`)
    let resolved: string
    if (field === "email") {
      resolved = sec.loginEmail
    } else if (field === "password" || field === "token") {
      if ((sec.authShape !== "password" && sec.authShape !== "token") || sec.password === undefined) {
        throw new Error(`test account "${name}" does not have a password or token (auth_shape: ${sec.authShape})`)
      }
      resolved = sec.password
    } else {
      // field === "otp": only works under a deliberate test configuration; fail loud otherwise so a
      // misconfigured prod run surfaces the problem immediately. The resolved code is returned to the
      // caller for fill time ONLY: it is never put in an error message, and callers keep the placeholder.
      if (sec.authShape === "otp") {
        // OTP-type account (fixed code). KLAVITYKLA-304: env bootstrap OR an unexpired /opsadmin runtime gate -
        // EXCEPT that the env flag is only honoured in development/test: in production the time-boxed /opsadmin
        // gate is the only way to switch the bypass on, so a stray KLAV_TEST_OTP in a prod environment can't.
        const envOn = !!process.env.KLAV_TEST_OTP
        const envHonoured = envOn && testOtpEnvAllowed()
        if (!envHonoured && !(await opsadminGateActive())) {
          if (envOn) throw new Error(notPermittedMessage(name))
          throw new Error(`{{cred:${name}:otp}} requires KLAV_TEST_OTP to be set`)
        }
        resolved = TEST_OTP_CODE
      } else if (sec.authShape === "password") {
        // Password-type account whose login ends with a second-factor "security code" (PX4: email -> password -> code).
        // 1) A test security code stored ON the account (set by an admin) wins: it is explicit per-account configuration, so
        //    replays do not depend on process env. Allowed in EVERY environment, production included: the code is
        //    explicit, per-account, encrypted configuration, and testing a QA site from a production server needs it.
        // 2) Otherwise the guarded local test configuration (env); the /opsadmin gate does not apply to this path.
        if (sec.otpCode) {
          resolved = sec.otpCode
        } else {
          resolved = guardedTestOtpCode(name)
        }
      } else {
        throw new Error(`test account "${name}" does not have an OTP code (auth_shape: ${sec.authShape})`)
      }
    }
    out = out.replaceAll(whole, resolved)
  }
  AUTOSIM_AUTH_CRED_RE.lastIndex = 0
  const autosimMatches = Array.from(value.matchAll(AUTOSIM_AUTH_CRED_RE))
  if (autosimMatches.length > 0) {
    const cfg = await getAutosimAuthConfigEncrypted(projectId)
    if (!cfg) throw new Error("autosim auth config is not registered")
    let decryptedSecret: string | null = null
    const secret = async () => {
      if (decryptedSecret === null) decryptedSecret = await decryptSecret(cfg.secretEnc)
      return decryptedSecret
    }
    for (const m of autosimMatches) {
      const [whole, field] = m
      let resolved: string
      if (field === "email") {
        resolved = cfg.email
      } else if (field === "otp") {
        if (cfg.method !== "fixed_otp") throw new Error("autosim auth config is not a fixed OTP method")
        resolved = await secret()
      } else if (field === "link") {
        if (cfg.method !== "mint_link") throw new Error("autosim auth config is not a mint-link method")
        resolved = await secret()
      } else {
        resolved = await secret()
      }
      out = out.replaceAll(whole, resolved)
    }
  }
  return out
}

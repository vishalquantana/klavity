// AutoSims F1 — named per-project Test Accounts (ADR-0001). The password is AES-GCM-encrypted at
// rest via lib/crypto.ts (KLAV_SECRET). Only getTestAccountSecret ever decrypts, and only the
// runner/authoring engine may call it at run time. No API returns the plaintext.
// KLA-103: auth_shape field supports "password" (email+password) and "otp" (email+OTP bypass).
import { db } from "./db"
import { encryptSecret, decryptSecret } from "./crypto"
import { testOtpActiveForTestAccounts } from "./test-otp-gate"

export type AuthShape = "password" | "otp" | "token"

// `name` is the internal lookup key baked verbatim into {{cred:<name>:field}} placeholders (resolved by
// lib/trails-creds.ts's CRED_RE and lib/trails-codegen.ts's codegen — both hardcode the same a-z0-9_-
// charset, so this key can never contain anything else or those regexes silently stop matching it).
// displayName is the user's own text ("Reference name"), shown everywhere a human reads it — accepts
// literally anything (spaces, case, punctuation, unicode). sanitizeCredName derives one from the other;
// the two only ever diverge when the raw input needed cleaning up to become a valid key.
const CRED_NAME_RE = /^[a-z0-9_-]{1,40}$/
export function sanitizeCredName(raw: string): string {
  const s = String(raw ?? "").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "").slice(0, 40)
  return s || "cred"   // raw input with nothing keyable in it (e.g. only emoji/punctuation) still needs *a* key
}
export { CRED_NAME_RE }

export interface TestAccount {
  id: string; projectId: string; name: string; displayName: string; loginEmail: string
  authShape: AuthShape
  /** KD-2255: AutoSim project this credential belongs to; null = shared by every AutoSim project. */
  autosimProjectId: string | null
  /** True when a test security code (MFA) is stored for this password-type account. The code itself is never listed. */
  hasOtpCode: boolean
  createdBy: string | null; createdAt: number; updatedAt: number
}

/** A stored test security code: short, alphanumeric (spaces/dashes allowed). Never a placeholder or free text. */
const OTP_CODE_RE = /^[A-Za-z0-9 -]{3,64}$/
function validOtpCode(code: string): string {
  const c = String(code ?? "").trim()
  if (!OTP_CODE_RE.test(c)) throw new Error("security code must be 3-64 letters, digits, spaces or dashes")
  return c
}

const row2acc = (r: any): TestAccount => ({
  id: String(r.id), projectId: String(r.project_id), name: String(r.name),
  displayName: r.display_name != null && String(r.display_name) !== "" ? String(r.display_name) : String(r.name),
  loginEmail: String(r.login_email),
  authShape: (r.auth_shape === "otp" ? "otp" : r.auth_shape === "token" ? "token" : "password") as AuthShape,
  autosimProjectId: r.autosim_project_id ? String(r.autosim_project_id) : null,
  hasOtpCode: !!(r.otp_code_enc && String(r.otp_code_enc) !== ""),
  createdBy: r.created_by ? String(r.created_by) : null,
  createdAt: Number(r.created_at), updatedAt: Number(r.updated_at),
})

export interface CreateTestAccountInput {
  name: string
  /** The raw, unsanitized text the user typed. Defaults to `name` when omitted (existing callers unchanged). */
  displayName?: string
  loginEmail: string
  /** Required when authShape is "password" or "token". Ignored for "otp". */
  password?: string
  authShape?: AuthShape
  createdBy?: string
  /** KD-2255: scope to an AutoSim project (caller validates it belongs to projectId). */
  autosimProjectId?: string | null
  /** Optional test security code (MFA) stored encrypted. Only for the "password" shape. */
  otpCode?: string
}

export async function createTestAccount(
  projectId: string,
  input: CreateTestAccountInput,
): Promise<string> {
  const authShape: AuthShape = input.authShape ?? "password"
  if (input.otpCode !== undefined && authShape !== "password") {
    throw new Error("a security code can only be stored on a password-type account")
  }
  const otpEnc = input.otpCode !== undefined ? await encryptSecret(validOtpCode(input.otpCode)) : null
  if (authShape === "password" && !input.password) {
    throw new Error("password is required for password auth shape")
  }
  if (authShape === "token" && !input.password) {
    throw new Error("token is required for token auth shape")
  }
  const id = "tacc_" + crypto.randomUUID()
  const now = Date.now()
  // OTP accounts store an empty string in password_enc (no secret to encrypt).
  const enc = (authShape === "password" || authShape === "token") ? await encryptSecret(input.password!) : ""
  await db!.execute({
    sql: `INSERT INTO test_accounts (id,project_id,name,display_name,login_email,password_enc,auth_shape,created_by,created_at,updated_at,autosim_project_id,otp_code_enc)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, projectId, input.name, input.displayName ?? input.name, input.loginEmail, enc, authShape, input.createdBy ?? null, now, now, input.autosimProjectId ?? null, otpEnc],
  })
  return id
}

export async function listTestAccounts(projectId: string): Promise<TestAccount[]> {
  const r = await db!.execute({
    sql: `SELECT id,project_id,name,display_name,login_email,auth_shape,autosim_project_id,otp_code_enc,created_by,created_at,updated_at
          FROM test_accounts WHERE project_id=? ORDER BY created_at`,
    args: [projectId],
  })
  return r.rows.map(row2acc)
}

export async function getTestAccountByName(projectId: string, name: string): Promise<TestAccount | null> {
  const r = await db!.execute({
    sql: `SELECT id,project_id,name,display_name,login_email,auth_shape,autosim_project_id,otp_code_enc,created_by,created_at,updated_at
          FROM test_accounts WHERE project_id=? AND name=?`,
    args: [projectId, name],
  })
  return r.rows.length ? row2acc(r.rows[0]) : null
}

/**
 * KD-3297: find the login a run asked for. `ref` is normally the lookup key (`name`), but a page may send the Reference
 * name exactly as the user typed it ("New Test" is saved under the key "new-test", "-2" on a clash), which used to fail
 * the run with "unknown test account". Key first; otherwise the login whose Reference name matches (case and outer
 * spaces ignored), the newest one if several do - that is the login just entered.
 */
export async function resolveTestAccountRef(projectId: string, ref: string): Promise<TestAccount | null> {
  const raw = String(ref ?? "").trim()
  if (!raw) return null
  const byKey = await getTestAccountByName(projectId, raw)
  if (byKey) return byKey
  const want = raw.toLowerCase()
  const byLabel = (await listTestAccounts(projectId)).filter((a) => String(a.displayName || "").trim().toLowerCase() === want)
  return byLabel.length ? byLabel[byLabel.length - 1] : null   // listTestAccounts is oldest first
}

export interface TestAccountSecret {
  loginEmail: string
  authShape: AuthShape
  /** Present for "password" and "token" shapes. */
  password?: string
  /** "otp" shape: the fixed test OTP code (requires KLAV_TEST_OTP=1). "password" shape: the stored test security code, when set. */
  otpCode?: string
}

/** Run-time only (runner / authoring engine). Never expose through a route. */
export async function getTestAccountSecret(
  projectId: string, name: string,
): Promise<TestAccountSecret | null> {
  const r = await db!.execute({
    sql: `SELECT login_email, password_enc, auth_shape, otp_code_enc FROM test_accounts WHERE project_id=? AND name=?`,
    args: [projectId, name],
  })
  if (!r.rows.length) return null
  const row: any = r.rows[0]
  const authShape: AuthShape = (row.auth_shape === "otp" ? "otp" : row.auth_shape === "token" ? "token" : "password") as AuthShape
  if (authShape === "otp") {
    // OTP bypass: the caller must have KLAV_TEST_OTP=1 enabled. We surface the fixed code so the
    // runner can fill the OTP field without accessing live email. Fail-loud if bypass is not active.
    // KLAVITYKLA-304: either the env bootstrap OR an unexpired /opsadmin runtime gate counts.
    if (process.env.KLAV_TEST_OTP !== "1" && !(await testOtpActiveForTestAccounts())) {
      throw new Error(`test account "${name}" uses OTP auth but KLAV_TEST_OTP is not enabled`)
    }
    const otpCode = process.env.KLAV_TEST_OTP_CODE || "666666"
    return { loginEmail: String(row.login_email), authShape, otpCode }
  }
  const otpEnc = row.otp_code_enc ? String(row.otp_code_enc) : ""
  // Password-type accounts may carry their own test security code (MFA); surfaced here for run-time fill only.
  return { loginEmail: String(row.login_email), authShape, password: await decryptSecret(String(row.password_enc)), ...(otpEnc ? { otpCode: await decryptSecret(otpEnc) } : {}) }
}

export async function getTestAccountById(projectId: string, id: string): Promise<TestAccount | null> {
  const r = await db!.execute({
    sql: `SELECT id,project_id,name,display_name,login_email,auth_shape,autosim_project_id,otp_code_enc,created_by,created_at,updated_at
          FROM test_accounts WHERE project_id=? AND id=?`,
    args: [projectId, id],
  })
  return r.rows.length ? row2acc(r.rows[0]) : null
}

export async function deleteTestAccount(projectId: string, id: string): Promise<boolean> {
  const r = await db!.execute({
    sql: `DELETE FROM test_accounts WHERE project_id=? AND id=?`, args: [projectId, id],
  })
  return Number(r.rowsAffected) > 0
}

/**
 * Returns the names of any Trails in this project whose steps reference this test account
 * via a {{cred:accountName:…}} placeholder. Used to block/warn before deletion.
 */
export async function getTestAccountRefs(
  projectId: string, accountName: string,
): Promise<{ trailIds: string[]; trailNames: string[] }> {
  const pattern = `%{{cred:${accountName}:%`
  const r = await db!.execute({
    sql: `SELECT DISTINCT t.id, t.name
          FROM trail_steps ts JOIN trails t ON t.id = ts.trail_id
          WHERE ts.project_id=? AND ts.action_value LIKE ?`,
    args: [projectId, pattern],
  })
  return {
    trailIds: r.rows.map((x: any) => String(x.id)),
    trailNames: r.rows.map((x: any) => String(x.name)),
  }
}

/**
 * Re-encrypt and store a new password/token for a test account.
 * Only valid for "password" and "token" auth shapes — OTP accounts have no stored secret.
 * Returns false if the account does not exist or belongs to a different project.
 */
export async function rotateTestAccountSecret(
  projectId: string, id: string, newSecret: string,
): Promise<boolean> {
  const enc = await encryptSecret(newSecret)
  const r = await db!.execute({
    sql: `UPDATE test_accounts SET password_enc=?, updated_at=? WHERE project_id=? AND id=?`,
    args: [enc, Date.now(), projectId, id],
  })
  return Number(r.rowsAffected) > 0
}

/** Returns true if the email is registered as a login_email in ANY project's test accounts. */
export async function isTestAccountEmail(email: string): Promise<boolean> {
  const r = await db!.execute({
    sql: `SELECT 1 FROM test_accounts WHERE LOWER(login_email)=? LIMIT 1`,
    args: [email.trim().toLowerCase()],
  })
  return r.rows.length > 0
}

/** KD-2255: edit a credential's non-secret fields (login email / AutoSim project scope). The secret
 *  is only ever changed via rotateTestAccountSecret. undefined = leave as-is; null scope = shared. */
export async function updateTestAccount(
  projectId: string, id: string, patch: { loginEmail?: string; autosimProjectId?: string | null },
): Promise<boolean> {
  const sets = ["updated_at=?"]; const args: any[] = [Date.now()]
  if (patch.loginEmail !== undefined) { sets.push("login_email=?"); args.push(patch.loginEmail) }
  if (patch.autosimProjectId !== undefined) { sets.push("autosim_project_id=?"); args.push(patch.autosimProjectId) }
  const r = await db!.execute({ sql: `UPDATE test_accounts SET ${sets.join(",")} WHERE project_id=? AND id=?`, args: [...args, projectId, id] })
  return Number(r.rowsAffected) > 0
}

/** Set (string) or clear (null) the stored test security code of a PASSWORD-type account. Encrypted at rest; false if the
 *  account does not exist in this project. Throws on an invalid code or a non-password account. */
export async function setTestAccountOtpCode(
  projectId: string, id: string, code: string | null,
): Promise<boolean> {
  const acc = await getTestAccountById(projectId, id)
  if (code !== null) {
    const c = validOtpCode(code)
    if (acc && acc.authShape !== "password") throw new Error("a security code can only be stored on a password-type account")
    if (!acc) return false
    const r = await db!.execute({ sql: `UPDATE test_accounts SET otp_code_enc=?, updated_at=? WHERE project_id=? AND id=?`, args: [await encryptSecret(c), Date.now(), projectId, id] })
    return Number(r.rowsAffected) > 0
  }
  if (!acc) return false
  const r = await db!.execute({ sql: `UPDATE test_accounts SET otp_code_enc=NULL, updated_at=? WHERE project_id=? AND id=?`, args: [Date.now(), projectId, id] })
  return Number(r.rowsAffected) > 0
}

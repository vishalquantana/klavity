// Pull a literal MFA / security code out of an AutoSim objective, ONLY when the digits are labelled as one
// ("Enter security code 147852", "OTP: 123456", "enter 147852 as the security code"). Pure function, no I/O.
// Unlabelled digits ("click 1234 items") and placeholders ({{cred:acct:otp}}) never match. The caller decides what
// to do with the code (the AutoSim create route saves it, encrypted, on a password-type test account that has none).

const LABEL = String.raw`(?:otp|one[-\s]?time[-\s]?(?:code|password)|verification[-\s]?code|security[-\s]?code|auth(?:entication|enticator)?[-\s]?code|mfa(?:[-\s]?code)?|2fa(?:[-\s]?(?:code|passcode))?|passcode)`
// label ... code   (up to 25 non-digit/non-newline chars between, e.g. "is", ":", "=")
const FORWARD = new RegExp(`${LABEL}[^\\d\\n{]{0,25}?(?<![\\w.])(\\d{4,8})(?!\\w)(?!\\.\\d)`, "i")
// code ... "as the" label   ("enter 147852 as the security code")
const REVERSE = new RegExp(`(?<![\\w.])(\\d{4,8})(?!\\w)(?!\\.\\d)\\s+(?:as|for)\\s+(?:the\\s+|your\\s+)?${LABEL}`, "i")

export function extractObjectiveOtp(objective: string): string | null {
  const text = String(objective ?? "")
  const f = FORWARD.exec(text), r = REVERSE.exec(text)
  if (f && r) return f.index <= r.index ? f[1] : r[1]
  return f ? f[1] : r ? r[1] : null
}

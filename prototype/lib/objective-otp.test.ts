// Option 1 helper: pull a literal MFA / security code out of an AutoSim objective, ONLY when it is labelled as one.
import { describe, test, expect } from "bun:test"
import { extractObjectiveOtp } from "./objective-otp"

describe("extractObjectiveOtp", () => {
  test("finds the labelled code in the PX4 objective", () => {
    expect(extractObjectiveOtp('Log in. Enter security code 147852 when the MFA field requires it. Choose "PX4 Softwaress".')).toBe("147852")
  })
  for (const [text, code] of [
    ["Use OTP: 123456 to continue", "123456"],
    ["the verification code is 98765.", "98765"],
    ["type the one-time code 4821 into the box", "4821"],
    ["Enter MFA code 246810 then submit", "246810"],
    ["2FA passcode = 13579024", "13579024"],
    ["enter 147852 as the security code", "147852"],
  ] as const) test(`labelled: ${text}`, () => expect(extractObjectiveOtp(text)).toBe(code))

  test("the first labelled code wins", () => {
    expect(extractObjectiveOtp("security code 111111, later verification code 222222")).toBe("111111")
  })
  for (const text of [
    "Click 1234 items and wait for 5678 rows",            // digits but no MFA wording
    "Enter the security code when asked",                  // wording but no digits
    "Enter {{cred:acct:otp}} when the MFA field shows",    // placeholder, not a literal
    "order number 123456789012 security check",            // too long to be a code
    "security code abc123",                                // not purely digits
    "",
  ]) test(`no code: ${JSON.stringify(text)}`, () => expect(extractObjectiveOtp(text)).toBeNull())

  test("digits far from the label are ignored", () => {
    expect(extractObjectiveOtp("Open the MFA settings page. " + "x".repeat(80) + " then click 5555 times")).toBeNull()
  })
})

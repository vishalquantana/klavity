import { expect, test } from "bun:test"
import { generateFromDescription, makeParamSwap, parseParams, resolveTestCaseParams, swapValues, type TestParam } from "./test-params"

const params: TestParam[] = [
  { name: "time_stamp", type: "generate", value: "timestamp" },
  { name: "random_number", type: "generate", value: "random 6 digit number" },
  { name: "phone_number", type: "constant", value: "1234567890" },
]
const description = `1.Log in with {{cred:qa:email}}.
2.First Name: Test{{time_stamp}}
3.Surname: TS{{random_number}}
4.Mobile: {{phone_number}} / {{unknown}}
5.Verify Test{{time_stamp}} TS{{random_number}} is shown.`

test("parameters resolve once per run, fresh each run", () => {
  const base = { description, preconditions: "", expectedResult: "Contact Test{{time_stamp}} exists", params }
  const a = resolveTestCaseParams(base), b = resolveTestCaseParams(base)
  expect(a.values).not.toBeNull()
  const d = a.tc.description
  expect(d.startsWith("1.Log in with {{cred:qa:email}}.")).toBe(true)            // cred untouched
  const ts = /First Name: Test(\d{17})/.exec(d)![1], rn = /Surname: TS(\d{6})/.exec(d)![1]
  expect(d).toContain(`Verify Test${ts} TS${rn} is shown`)                         // same value in every step
  expect(d).toContain("Mobile: 1234567890 / {{unknown}}")                           // constant + unknown kept
  expect(a.tc.expectedResult).toBe(`Contact Test${ts} exists`)
  expect(b.tc.description).not.toBe(d)                                              // new run → new values
})

test("no parameters → unchanged", () => {
  const tc = { description: "1.Enter First Name: test230001", preconditions: "", expectedResult: "", params: [] }
  expect(resolveTestCaseParams(tc)).toEqual({ tc, values: null })
})

test("parseParams validates API input", () => {
  expect(parseParams(params)).toEqual(params)
  expect(parseParams(null)).toEqual([])
  expect(parseParams([{ name: "1bad", type: "constant", value: "x" }])).toHaveProperty("error")
  expect(parseParams([{ name: "a", type: "constant", value: "" }])).toHaveProperty("error")           // constant needs a value
  expect(parseParams([{ name: "a", type: "generate", value: "" }])).toHaveProperty("error")           // generate needs a description
  expect(parseParams([{ name: "a", type: "generate", value: "something magical" }])).toHaveProperty("error") // not understood
  expect(parseParams([{ name: "a", type: "generate", value: "uuid" }, { name: "A", type: "constant", value: "x" }])).toHaveProperty("error") // duplicate
  expect(parseParams([{ name: "a", type: "timestamp", value: "" }])).toEqual([{ name: "a", type: "generate", value: "timestamp" }]) // earlier saved type
})

test("descriptions generate the described value", () => {
  const g = (d: string) => generateFromDescription(d)!
  expect(g("generate random email id")).toMatch(/^test\d{20}@example\.com$/)
  expect(g("random email id @companyname.com")).toMatch(/@companyname\.com$/)
  expect(g("random email with domain qa.px4.in starting with karthik")).toMatch(/^karthik\d{20}@qa\.px4\.in$/)
  expect(g("generate random 10 digit phone number")).toMatch(/^[1-9]\d{9}$/)
  expect(g("mobile number")).toMatch(/^[1-9]\d{9}$/)
  expect(g("generate random 5 digit number")).toMatch(/^[1-9]\d{4}$/)
  expect(g("random 8 letter text")).toMatch(/^[a-z]{8}$/)
  expect(g("first name")).toMatch(/^[A-Z][a-z]{5}$/)
  expect(g("timestamp")).toMatch(/^\d{17}$/)
  expect(g("uuid")).toMatch(/^[0-9a-f-]{36}$/)
  expect(g("number starting with TS")).toMatch(/^TS[1-9]\d{5}$/)
  expect(g("Generate random phone number starts with 9")).toMatch(/^9\d{9}$/)                  // prefix counts toward the 10 digits
  expect(g("random 5 digit number starting with 42")).toMatch(/^42\d{3}$/)
  const day = (n: number) => { const t = new Date(); t.setDate(t.getDate() + n); return t }
  const iso = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`
  expect(g("today's date")).toBe(iso(day(0)))
  expect(g("tomorrow")).toBe(iso(day(1)))
  expect(g("date 7 days from now")).toBe(iso(day(7)))
  expect(g("date 3 days ago")).toBe(iso(day(-3)))
  expect(g("Day After Tomorrow Date")).toBe(iso(day(2)))
  expect(g("day before yesterday")).toBe(iso(day(-2)))
  expect(g("Task+time stamp")).toMatch(/^Task\d{17}$/)                                          // literal + generated
  expect(g("Test + random 5 digit number + Run")).toMatch(/^Test[1-9]\d{4}Run$/)
  expect(g("phone number starting with +91")).toMatch(/^\+91\d{10}$/)                              // plus after "with" is the prefix, not a join
  expect(generateFromDescription("foo + bar")).toBeNull()                                        // nothing understood
  expect(g("today in dd/mm/yyyy")).toBe(iso(day(0)).split("-").reverse().join("/"))
  expect(generateFromDescription("something magical")).toBeNull()
})

test("a replay swaps the recorded values for fresh ones everywhere in a step, and back", () => {
  const recorded = { time_stamp: "20261214095353048", email_id: "test20261214095353048659@example.com", phone: "1234567890", short: "9" }
  const fresh = { time_stamp: "20261215101010101", email_id: "test20261215101010101123@example.com", phone: "1234567890", short: "8" }
  const sw = makeParamSwap(recorded, fresh)!
  expect(Object.keys(sw.fwd).sort()).toEqual([recorded.email_id, recorded.time_stamp].sort())   // unchanged constant + short value skipped
  const step = {
    action: "type", actionValue: "Test20261214095353048",
    target: { accessibleName: "Email test20261214095353048659@example.com" },
    checkpoint: { kind: "textContains", value: "Test20261214095353048 TS2768966310", description: 'Contact "Test20261214095353048"' },
  }
  const out = swapValues(step, sw.fwd)
  expect(out.actionValue).toBe("Test20261215101010101")
  expect(out.target.accessibleName).toBe("Email test20261215101010101123@example.com")         // longest first: the email, not its timestamp part
  expect(out.checkpoint.value).toBe("Test20261215101010101 TS2768966310")
  expect(out.checkpoint.description).toBe('Contact "Test20261215101010101"')                     // quotes survive the JSON round trip
  expect(swapValues(out, sw.rev)).toEqual(step)                                                  // cache writes go back to the recorded form
  expect(swapValues(null, sw.fwd)).toBeNull()
  expect(makeParamSwap({ a: "1234567890" }, { a: "1234567890" })).toBeNull()
})

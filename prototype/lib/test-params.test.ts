import { expect, test } from "bun:test"
import { resolveTestCaseParams } from "./test-params"

const desc = `Parameters:
time_stamp={{generate_time_stamp}}
random_number = {{generate_random_value}}
phone_number=1234567890

Execution Steps:
1.Log in with {{cred:qa:email}}.
2.First Name: Test{{time_stamp}}
3.Surname: TS{{random_number}}
4.Mobile: {{phone_number}} / {{unknown}}
5.Verify Test{{time_stamp}} TS{{random_number}} is shown.`

test("parameters resolve once per run, fresh each run", () => {
  const base = { description: desc, preconditions: "", expectedResult: "Contact Test{{time_stamp}} exists" }
  const a = resolveTestCaseParams(base), b = resolveTestCaseParams(base)
  expect(a.parameterized).toBe(true)
  const d = a.tc.description
  expect(d.startsWith("1.Log in with {{cred:qa:email}}.")).toBe(true)          // block stripped, cred untouched
  const ts = /First Name: Test(\d{17})/.exec(d)![1], rn = /Surname: TS(\d{6})/.exec(d)![1]
  expect(d).toContain(`Verify Test${ts} TS${rn} is shown`)                       // same value in every step
  expect(d).toContain("Mobile: 1234567890 / {{unknown}}")                         // constant + unknown kept
  expect(a.tc.expectedResult).toBe(`Contact Test${ts} exists`)
  expect(b.tc.description).not.toBe(d)                                            // new run → new values
})

test("no Parameters block → unchanged", () => {
  const tc = { description: "1.Enter First Name: test230001", preconditions: "", expectedResult: "" }
  expect(resolveTestCaseParams(tc)).toEqual({ tc, parameterized: false })
})

test("objective text (Run test case path) resolves the same way", () => {
  const { resolveObjectiveParams } = require("./test-params")
  const out: string = resolveObjectiveParams(desc)
  expect(out).not.toContain("Parameters")
  expect(out).not.toMatch(/\{\{(time_stamp|random_number|phone_number)\}\}/)
  expect(resolveObjectiveParams(out)).toBe(out)                                   // a resume: already resolved → unchanged
})

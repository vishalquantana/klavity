import { expect, test } from "bun:test"
import { parseParams, resolveTestCaseParams, type TestParam } from "./test-params"

const params: TestParam[] = [
  { name: "time_stamp", type: "timestamp", value: "" },
  { name: "random_number", type: "random", value: "" },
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
  expect(a.parameterized).toBe(true)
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
  expect(resolveTestCaseParams(tc)).toEqual({ tc, parameterized: false })
})

test("parseParams validates API input", () => {
  expect(parseParams(params)).toEqual(params)
  expect(parseParams(null)).toEqual([])
  expect(parseParams([{ name: "1bad", type: "constant", value: "x" }])).toHaveProperty("error")
  expect(parseParams([{ name: "a", type: "constant", value: "" }])).toHaveProperty("error")           // constant needs a value
  expect(parseParams([{ name: "a", type: "random", value: "" }, { name: "A", type: "timestamp", value: "" }])).toHaveProperty("error") // duplicate
  expect(parseParams([{ name: "a", type: "uuid", value: "" }])).toHaveProperty("error")
  expect(parseParams([{ name: "a", type: "random", value: "ignored" }])).toEqual([{ name: "a", type: "random", value: "" }])
})

import { expect, test } from "bun:test"
import { appErrorGuard } from "./trails-app-error"

test("the same submit with the same data is rejected after a new error", () => {
  const g = appErrorGuard()
  g.input("#password", "a")
  g.submitted("login", [], ["Invalid password"])
  g.input("#password", "a") // retyped, unchanged
  expect(g.rejected("login")).toBe("Invalid password")
  expect(g.rejected("save")).toBeNull()
})

test("changed data may be submitted again", () => {
  const g = appErrorGuard()
  g.input("#name", "")
  g.submitted("save", [], ["Error: name is required"])
  g.input("#name", "Ann")
  expect(g.rejected("save")).toBeNull()
})

test("an error that was already on the page is not blamed on the submit", () => {
  const g = appErrorGuard()
  g.submitted("next", ["3 failed jobs"], ["3 failed jobs"])
  expect(g.rejected("next")).toBeNull()
})

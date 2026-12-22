import { describe, expect, test } from "bun:test"
import { appErrorGuard, visibleErrorTextsInPage } from "./trails-app-error"

test("the same submit with the same data is rejected after a new error", () => {
  const g = appErrorGuard()
  g.input("a")
  g.submitted("login", [], ["Invalid password"])
  g.input("a") // retyped, unchanged
  expect(g.rejected("login")).toBe("Invalid password")
  expect(g.rejected("save")).toBeNull()
})

test("a value never entered before lets the submit run again", () => {
  const g = appErrorGuard()
  g.input("")
  g.submitted("save", [], ["Error: name is required"])
  g.input("Ann")
  expect(g.rejected("save")).toBeNull()
})

test("an error that was already on the page is not blamed on the submit", () => {
  const g = appErrorGuard()
  g.submitted("next", ["3 failed jobs"], ["3 failed jobs"])
  expect(g.rejected("next")).toBeNull()
})

// Real browser, like PX4's login: plain red text, generated class name, nothing marked as an alert.
describe.if(!!process.env.KLAV_E2E)("visibleErrorTextsInPage (real browser)", () => {
  const page = (body: string) => "data:text/html," + encodeURIComponent(`<!doctype html><body>${body}</body>`)
  test("finds PX4's wrong-password message and ignores ordinary text", async () => {
    process.env.AUTOSIM_ALLOW_LOCAL_CHROMIUM = "1"; process.env.KLAV_ENV ||= "local"
    const { acquireBrowser } = await import("./trails-browser-page")
    const handle = await acquireBrowser({ headless: true })
    try {
      const p: any = await handle.newPage()
      await p.goto(page(`<span class="_headerText_1m4kx_358">QA2 Login</span><input aria-label="Email"><button>Login</button>`), 20_000)
      expect(await p.errorTexts()).toEqual([])
      await p.goto(page(`<span class="_headerText_1m4kx_358">QA2 Login</span><div class="_msg_9f3a" style="color:rgb(200,30,30)">Username/Password is Incorrect. You have -5 attempt(s) left</div><button>Login</button><div style="color:red;display:none">hidden failure</div>`), 20_000)
      expect(await p.errorTexts()).toEqual(["Username/Password is Incorrect. You have -5 attempt(s) left"])
    } finally { await handle.close() }
  })
})

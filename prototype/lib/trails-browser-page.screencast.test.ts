// KD-3264: startCdpScreencast must attach to both page shapes the app uses: Playwright pages (a CDP session from the
// page's context) and the authoring drive's Steel pages (a CDP session from the page itself). Fakes only.
import { test, expect } from "bun:test"
import { startCdpScreencast } from "./trails-browser-page"

function fakeSession() {
  const handlers = new Map<string, (ev: any) => void>()
  const sent: Array<{ method: string; params?: any }> = []
  let detached = 0
  return {
    sent, handlers,
    get detached() { return detached },
    on(method: string, h: (ev: any) => void) { handlers.set(method, h) },
    off(method: string) { handlers.delete(method) },
    async send(method: string, params?: any) { sent.push({ method, params }); return {} },
    async detach() { detached++ },
    emit(method: string, ev: any) { handlers.get(method)?.(ev) },
  }
}

test("Playwright-style page: the session comes from page.context()", async () => {
  const s = fakeSession()
  let fromContext = 0
  const page = {
    context: () => ({ newCDPSession: async () => { fromContext++; return s } }),
    createCDPSession: async () => { throw new Error("should not be used") },
  }
  const frames: string[] = []
  const stop = await startCdpScreencast(page as any, (f) => frames.push(f.dataUrl))
  expect(fromContext).toBe(1)
  s.emit("Page.screencastFrame", { sessionId: 7, data: "AAAA", metadata: {} })
  expect(frames).toEqual(["data:image/jpeg;base64,AAAA"])
  expect(s.sent.find((x) => x.method === "Page.screencastFrameAck")?.params).toEqual({ sessionId: 7 })
  await stop()
  expect(s.sent.some((x) => x.method === "Page.stopScreencast")).toBe(true)
  expect(s.detached).toBe(1)
})

test("Puppeteer-style page (authoring on Steel): the session comes from page.createCDPSession()", async () => {
  const s = fakeSession()
  const page = {
    createCDPSession: async () => s,
    // no context(): a Puppeteer page has no Playwright context
  }
  const frames: string[] = []
  const stop = await startCdpScreencast(page as any, (f) => frames.push(f.dataUrl))
  s.emit("Page.screencastFrame", { sessionId: 3, data: "BBBB", metadata: {} })
  expect(frames).toEqual(["data:image/jpeg;base64,BBBB"])
  expect(s.sent.some((x) => x.method === "Page.startScreencast")).toBe(true)
  await stop()
  expect(s.sent.some((x) => x.method === "Page.stopScreencast")).toBe(true)
  expect(s.detached).toBe(1)
})

test("a session that refuses Page.startScreencast is detached and the error is raised", async () => {
  const s = fakeSession()
  s.send = async (method: string) => { if (method === "Page.startScreencast") throw new Error("refused"); return {} }
  const page = { createCDPSession: async () => s }
  await expect(startCdpScreencast(page as any, () => {})).rejects.toThrow("refused")
  expect(s.detached).toBe(1)
})

test("the Steel/Puppeteer page wrapper starts its own screencast and hands frames out", async () => {
  const { PuppeteerPage } = await import("./trails-browser-page")
  const s = fakeSession()
  const raw: any = { on() {}, createCDPSession: async () => s }
  const wrapper: any = new PuppeteerPage(raw)
  const frames: string[] = []
  const stop = await wrapper.startScreencast((d: string) => frames.push(d))
  s.emit("Page.screencastFrame", { sessionId: 1, data: "CCCC", metadata: {} })
  expect(frames).toEqual(["data:image/jpeg;base64,CCCC"])
  await stop()
  expect(s.detached).toBe(1)
})

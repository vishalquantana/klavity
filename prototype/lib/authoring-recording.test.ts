// KD-3264: unit tests for the authoring recording lifecycle. Every browser, screencast, recorder and persistence call is a fake.
import { test, expect } from "bun:test"
import { createAuthoringRecording, type RecorderLike, type AuthoringRecordingContext } from "./authoring-recording"

function fakeRecorder(): RecorderLike & { frames: string[] } {
  const frames: string[] = []
  return { frames, addFrame(d: string) { frames.push(d) }, get frameCount() { return frames.length } }
}

function fakeScreencast() {
  const calls = { start: 0, stop: 0, pages: [] as unknown[], onFrame: null as null | ((d: string) => void) }
  const attach = async (page: unknown, onFrame: (d: string) => void) => {
    calls.start++
    calls.pages.push(page)
    calls.onFrame = onFrame
    return async () => { calls.stop++ }
  }
  return { calls, attach }
}

const CTX: AuthoringRecordingContext = { projectId: "proj_1", runId: "walk_abc", stepCount: 3, failedStep: null }
const tick = () => new Promise((r) => setTimeout(r, 0))

test("recording disabled: nothing starts, nothing is saved", async () => {
  const sc = fakeScreencast()
  let persisted = 0
  const rec = createAuthoringRecording({ enabled: false, startScreencast: sc.attach, persist: async () => { persisted++ } })
  await rec.start({ page: 1 })
  expect(sc.calls.start).toBe(0)
  expect(await rec.save(CTX)).toBe(false)
  expect(persisted).toBe(0)
  await rec.stop()
  expect(sc.calls.stop).toBe(0)
})

test("recording enabled: the screencast is attached to the given page and frames go into the recorder", async () => {
  const sc = fakeScreencast()
  const r = fakeRecorder()
  const page = { fake: "page" }
  const rec = createAuthoringRecording({ enabled: true, newRecorder: () => r, startScreencast: sc.attach })
  await rec.start(page)
  expect(sc.calls.start).toBe(1)
  expect(sc.calls.pages[0]).toBe(page)
  sc.calls.onFrame!("data:image/jpeg;base64,AAAA")
  sc.calls.onFrame!("data:image/jpeg;base64,BBBB")
  expect(r.frameCount).toBe(2)
})

test("screencast is stopped exactly once, however many exit paths call stop()", async () => {
  const sc = fakeScreencast()
  const rec = createAuthoringRecording({ enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach })
  await rec.start({})
  await rec.stop()
  await rec.stop()
  await rec.stop()
  expect(sc.calls.stop).toBe(1)
})

test("start after stop does nothing (a late start cannot leak a screencast)", async () => {
  const sc = fakeScreencast()
  const rec = createAuthoringRecording({ enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach })
  await rec.stop()
  await rec.start({})
  expect(sc.calls.start).toBe(0)
})

test("start is idempotent: a second start does not attach a second screencast", async () => {
  const sc = fakeScreencast()
  const rec = createAuthoringRecording({ enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach })
  await rec.start({})
  await rec.start({})
  expect(sc.calls.start).toBe(1)
})

test("a screencast that fails to start does not throw; authoring carries on with no recording", async () => {
  const warnings: string[] = []
  let persisted = 0
  const rec = createAuthoringRecording({
    enabled: true, newRecorder: fakeRecorder,
    startScreencast: async () => { throw new Error("cdp refused") },
    persist: async () => { persisted++ },
    warn: (m) => warnings.push(m),
  })
  await expect(rec.start({})).resolves.toBeUndefined()
  expect(await rec.save(CTX)).toBe(false)
  expect(persisted).toBe(0)
  expect(warnings.length).toBe(1)
  await expect(rec.stop()).resolves.toBeUndefined()
})

test("no frames received: no recording artifact is saved", async () => {
  const sc = fakeScreencast()
  let marked = 0, persisted = 0
  const rec = createAuthoringRecording({
    enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach,
    markPending: async () => { marked++ }, persist: async () => { persisted++ },
  })
  await rec.start({})
  await rec.stop()
  expect(await rec.save(CTX)).toBe(false)
  expect(marked).toBe(0)
  expect(persisted).toBe(0)
})

test("crystallized run with frames: saved against the authoring run id, marker first", async () => {
  const sc = fakeScreencast()
  const order: string[] = []
  const saved: Array<{ ctx: AuthoringRecordingContext; frames: number }> = []
  const rec = createAuthoringRecording({
    enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach,
    markPending: async (p, r) => { order.push(`pending:${p}:${r}`) },
    persist: async (ctx, recorder) => { order.push("persist"); saved.push({ ctx, frames: recorder.frameCount }) },
  })
  await rec.start({})
  sc.calls.onFrame!("data:image/jpeg;base64,AAAA")
  await rec.stop()
  expect(await rec.save(CTX)).toBe(true)
  expect(order).toEqual(["pending:proj_1:walk_abc", "persist"])
  expect(saved[0].ctx.runId).toBe("walk_abc")
  expect(saved[0].ctx.projectId).toBe("proj_1")
  expect(saved[0].frames).toBe(1)
})

test("saves at most once: a second save does not create a duplicate recording", async () => {
  const sc = fakeScreencast()
  let persisted = 0
  const rec = createAuthoringRecording({
    enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach,
    markPending: async () => {}, persist: async () => { persisted++ },
  })
  await rec.start({})
  sc.calls.onFrame!("data:image/jpeg;base64,AAAA")
  await rec.stop()
  expect(await rec.save(CTX)).toBe(true)
  expect(await rec.save(CTX)).toBe(false)
  expect(persisted).toBe(1)
})

test("persistence failure does not throw: save resolves false and the screencast is still stopped once", async () => {
  const sc = fakeScreencast()
  const warnings: string[] = []
  const rec = createAuthoringRecording({
    enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach,
    markPending: async () => {}, persist: async () => { throw new Error("s3 down") },
    warn: (m) => warnings.push(m),
  })
  await rec.start({})
  sc.calls.onFrame!("data:image/jpeg;base64,AAAA")
  await rec.stop()
  await expect(rec.save(CTX)).resolves.toBe(false)
  expect(warnings.length).toBe(1)
  expect(sc.calls.stop).toBe(1)
})

test("pending-marker failure does not throw and nothing is persisted", async () => {
  const sc = fakeScreencast()
  let persisted = 0
  const rec = createAuthoringRecording({
    enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach,
    markPending: async () => { throw new Error("db locked") }, persist: async () => { persisted++ },
    warn: () => {},
  })
  await rec.start({})
  sc.calls.onFrame!("data:image/jpeg;base64,AAAA")
  expect(await rec.save(CTX)).toBe(false)
  expect(persisted).toBe(0)
})

test("failed or cancelled authoring: stop without save releases the screencast and persists nothing", async () => {
  const sc = fakeScreencast()
  let persisted = 0, marked = 0
  const rec = createAuthoringRecording({
    enabled: true, newRecorder: fakeRecorder, startScreencast: sc.attach,
    markPending: async () => { marked++ }, persist: async () => { persisted++ },
  })
  await rec.start({})
  sc.calls.onFrame!("data:image/jpeg;base64,AAAA")
  await rec.stop()
  await tick()
  expect(sc.calls.stop).toBe(1)
  expect(persisted).toBe(0)
  expect(marked).toBe(0)
})

test("a stop that rejects is swallowed and does not stop authoring", async () => {
  const warnings: string[] = []
  const rec = createAuthoringRecording({
    enabled: true, newRecorder: fakeRecorder,
    startScreencast: async () => async () => { throw new Error("session already closed") },
    warn: (m) => warnings.push(m),
  })
  await rec.start({})
  await expect(rec.stop()).resolves.toBeUndefined()
  expect(warnings.length).toBe(1)
})

test("the default screencast path uses the page wrapper's own startScreencast when it has one", async () => {
  const { createAuthoringRecording: make } = await import("./authoring-recording")
  let wrapperCalls = 0
  const page = { startScreencast: async (cb: (d: string) => void) => { wrapperCalls++; cb("data:image/jpeg;base64,DDDD"); return async () => {} } }
  const rec = make({ enabled: true, newRecorder: fakeRecorder })
  await rec.start(page)
  expect(wrapperCalls).toBe(1)
  await rec.stop()
})

import { test, expect, describe, beforeEach, afterEach } from "bun:test"
import {
  isTestRunner, localChromiumAllowed, localFallbackAllowed, SteelPolicyError, detectEnvironment, resolveBrowserProvider, describeProvider, assertSteelEndpointAllowed, isLocalHost,
} from "./steel-provider"
import { createSteelSession, acquirePlaywrightBrowser, acquireWalkBrowser, BrowserLaunchError } from "./trails-browser-page"

const LOCAL = { KLAV_ENV: "local", STEEL_API_URL: "http://localhost:3000", AUTOSIM_CDP_URL: "ws://localhost:3000", STEEL_API_KEY: "placeholder" }
const DEV = { KLAV_ENV: "dev", STEEL_API_URL: "https://steel-dev.example.com", AUTOSIM_CDP_URL: "wss://connect-dev.example.com", STEEL_API_KEY: "dev-secret-key" }
const PROD = { KLAV_ENV: "production", STEEL_API_URL: "https://steel-prod.example.com", AUTOSIM_CDP_URL: "wss://connect-prod.example.com", STEEL_API_KEY: "prod-secret-key" }

describe("environment detection", () => {
  test("KLAV_ENV wins; aliases map to local / dev / production", () => {
    expect(detectEnvironment({ KLAV_ENV: "local" }).environment).toBe("local")
    expect(detectEnvironment({ KLAV_ENV: "Development" }).environment).toBe("dev")
    expect(detectEnvironment({ KLAV_ENV: "staging" }).environment).toBe("dev")
    expect(detectEnvironment({ KLAV_ENV: "prod" }).environment).toBe("production")
    expect(detectEnvironment({ KLAV_ENV: "local", NODE_ENV: "production" })).toEqual({ environment: "local", source: "KLAV_ENV" })
  })
  test("falls back to NODE_ENV=production|test; otherwise unknown (never local)", () => {
    expect(detectEnvironment({ NODE_ENV: "production" })).toEqual({ environment: "production", source: "NODE_ENV" })
    expect(detectEnvironment({ NODE_ENV: "test" })).toEqual({ environment: "test", source: "NODE_ENV" })
    expect(detectEnvironment({ KLAV_ENV: "ci" }).environment).toBe("test")
    expect(detectEnvironment({ KLAV_ENV: "local", NODE_ENV: "test" }).environment).toBe("local")   // KLAV_ENV stays authoritative
    expect(detectEnvironment({ NODE_ENV: "development" }).environment).toBe("unknown")
    expect(detectEnvironment({}).environment).toBe("unknown")
  })
  test("an unrecognised KLAV_ENV is an error, not a guess", () => {
    expect(() => detectEnvironment({ KLAV_ENV: "prd" })).toThrow(SteelPolicyError)
  })
  test("local-host detection", () => {
    for (const h of ["localhost", "127.0.0.1", "127.5.5.5", "[::1]", "host.docker.internal", "x.localhost", "0.0.0.0"]) expect(isLocalHost(h)).toBe(true)
    for (const h of ["api.steel.dev", "connect.steel.dev", "10.0.0.5", "steel.example.com"]) expect(isLocalHost(h)).toBe(false)
  })
})

describe("test-environment isolation", () => {
  test("this suite really is a test run", () => { expect(isTestRunner()).toBe(true) })
  test("walk-worker marker: honoured only inside the bridge-spawned worker, never on a plain process", () => {
    const code = "import('C:/Node/klavity/prototype/lib/steel-provider.ts').then(m=>console.log(String(m.isTestRunner())))"
    const run = (env: Record<string, string>) => {
      const r = Bun.spawnSync([process.execPath, "-e", code], { env: { PATH: process.env.PATH ?? "", SystemRoot: process.env.SystemRoot ?? "", ...env } })
      return String(r.stdout).trim()
    }
    expect(run({})).toBe("false")                                                            // a plain process is not a test run
    expect(run({ KLAV_TEST_PARENT: "1" })).toBe("false")                                     // marker alone (e.g. copied into a deployment .env) does nothing
    expect(run({ KLAV_TEST_PARENT: "1", KLAV_WALK_LIB_DIR: "x" })).toBe("true")              // only as the bridge-spawned worker
  })
  test("outside a test run, NODE_ENV=test / KLAV_ENV=test|ci fail closed (no Chromium allowance for a deployed app)", () => {
    for (const env of [{ NODE_ENV: "test" }, { KLAV_ENV: "test" }, { KLAV_ENV: "ci" }, { KLAV_ENV: "test", NODE_ENV: "production" }]) {
      expect(() => detectEnvironment(env, false)).toThrow(/not a test run/)
      expect(() => resolveBrowserProvider(env, false)).toThrow(SteelPolicyError)
    }
  })
  test("explicit Dev/Production/Local KLAV_ENV always beats NODE_ENV=test - in or out of a test run", () => {
    for (const run of [true, false]) {
      expect(detectEnvironment({ KLAV_ENV: "production", NODE_ENV: "test" }, run).environment).toBe("production")
      expect(detectEnvironment({ KLAV_ENV: "dev", NODE_ENV: "test" }, run).environment).toBe("dev")
      expect(detectEnvironment({ KLAV_ENV: "local", NODE_ENV: "test" }, run).environment).toBe("local")
      expect(() => resolveBrowserProvider({ KLAV_ENV: "production", NODE_ENV: "test" }, run)).toThrow(/Steel is required/)   // no Chromium
      expect(() => resolveBrowserProvider({ KLAV_ENV: "dev", NODE_ENV: "test", AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1", AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK: "1" }, run)).toThrow(/Steel is required/)
    }
  })
  test("explicit dev/production ALWAYS enforce remote Steel, whatever test markers, flags or casing surround them", () => {
    const noise = [{}, { NODE_ENV: "test" }, { NODE_ENV: "Test" }, { KLAV_TEST_PARENT: "1", KLAV_WALK_LIB_DIR: "x" }, { AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1", AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK: "1" }, { NODE_ENV: "test", KLAV_TEST_PARENT: "1", KLAV_WALK_LIB_DIR: "x", AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1" }]
    for (const run of [true, false]) for (const n of noise) for (const KLAV_ENV of ["dev", "DEV", " Production ", "prod", "staging"]) {
      const env = { KLAV_ENV, ...n }
      const want = /prod/i.test(KLAV_ENV) ? "production" : "dev"
      expect(detectEnvironment(env, run).environment).toBe(want)
      expect(() => resolveBrowserProvider(env, run)).toThrow(/Steel is required but not configured/)            // never Chromium
      expect(() => resolveBrowserProvider({ ...env, AUTOSIM_CDP_URL: "wss://connect.example.com" }, run)).toThrow(/STEEL_API_KEY is missing/)
      expect(resolveBrowserProvider({ ...env, AUTOSIM_CDP_URL: "wss://connect.example.com", STEEL_API_KEY: "k" }, run).kind).toBe("steel-remote")
      expect(localChromiumAllowed(detectEnvironment(env, run).environment, env)).toBe(false)
      expect(localFallbackAllowed(detectEnvironment(env, run).environment, env)).toBe(false)
    }
  })
  test("empty or whitespace KLAV_ENV is treated as unset (no accidental test/local default)", () => {
    expect(detectEnvironment({ KLAV_ENV: "  ", NODE_ENV: "production" }, false).environment).toBe("production")
    expect(() => detectEnvironment({ KLAV_ENV: "", NODE_ENV: "test" }, false)).toThrow(/not a test run/)
    expect(detectEnvironment({ KLAV_ENV: "", NODE_ENV: "development" }, true).environment).toBe("unknown")
  })
  test("an undefined env value strips an inherited KLAV_TEST_PARENT from a spawned child (what the walk bridge relies on)", () => {
    const { spawnSync } = require("node:child_process")
    const probe = (marker: string | undefined) => String(spawnSync(process.env.NODE_BIN || "node", ["-e", "console.log(String(process.env.KLAV_TEST_PARENT))"], { env: { ...process.env, KLAV_TEST_PARENT: "1", ...{ KLAV_TEST_PARENT: marker } } }).stdout).trim()
    expect(probe(undefined)).toBe("undefined")     // a non-test parent: the inherited marker does not reach the worker
    expect(probe("1")).toBe("1")                   // a test parent: it does
  })
  test("the walk bridge sets the marker only from isTestRunner()", () => {
    const src = require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "walk-node-bridge.ts"), "utf8")
    expect(src).toContain('KLAV_TEST_PARENT: isTestRunner() ? "1" : undefined')
  })
  test("conflicting combinations: Dev + local Steel, Production + test flags, unknown + Chromium opt-ins - all refused", () => {
    expect(() => resolveBrowserProvider({ ...DEV, NODE_ENV: "test", STEEL_API_URL: "http://localhost:3000" }, true)).toThrow(/local Steel/)
    expect(() => resolveBrowserProvider({ ...PROD, KLAV_ENV: "production", AUTOSIM_CDP_URL: "ws://localhost:3000" }, true)).toThrow(SteelPolicyError)
    expect(() => resolveBrowserProvider({ NODE_ENV: "development", AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1" }, true)).toThrow(/unknown/)
    expect(localFallbackAllowed("production", { AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK: "1" })).toBe(false)
  })
})

describe("provider selection", () => {
  test("Local selects the local Steel server", () => {
    const p = resolveBrowserProvider(LOCAL)
    expect(p.kind).toBe("steel-local"); expect(p.environment).toBe("local"); expect(p.apiUrl).toBe("http://localhost:3000")
  })
  test("Dev selects its own remote Steel", () => {
    const p = resolveBrowserProvider(DEV)
    expect(p.kind).toBe("steel-remote"); expect(p.environment).toBe("dev"); expect(p.apiUrl).toBe("https://steel-dev.example.com")
  })
  test("Production selects its own remote Steel", () => {
    const p = resolveBrowserProvider(PROD)
    expect(p.kind).toBe("steel-remote"); expect(p.environment).toBe("production"); expect(p.apiUrl).toBe("https://steel-prod.example.com")
  })
  test("Remote default API is the Steel cloud when STEEL_API_URL is absent", () => {
    const { STEEL_API_URL: _omit, ...env } = DEV
    expect(resolveBrowserProvider(env).apiUrl).toBe("https://api.steel.dev")
  })
  test("Steel is REQUIRED: with no AUTOSIM_CDP_URL, local/dev/production/unknown fail clearly and never get Chromium", () => {
    for (const KLAV_ENV of ["local", "dev", "production"]) {
      expect(() => resolveBrowserProvider({ KLAV_ENV })).toThrow(/Steel is required but not configured/)
      expect(() => resolveBrowserProvider({ KLAV_ENV })).toThrow(/local Chromium was NOT used/)
    }
    expect(() => resolveBrowserProvider({})).toThrow(/environment is unknown \(KLAV_ENV is not set\)/)
    expect(() => resolveBrowserProvider({ NODE_ENV: "development" })).toThrow(/unknown/)
  })
  test("unknown environment fails even with a full local-Steel config or a Chromium opt-in", () => {
    const { KLAV_ENV: _omit, ...noEnv } = LOCAL
    expect(() => resolveBrowserProvider(noEnv)).toThrow(/unknown/)
    expect(() => resolveBrowserProvider({ AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1", AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK: "1" })).toThrow(/unknown/)
  })
  test("Chromium instead of Steel: Local only, explicit opt-in; Dev/Production/unknown can never", () => {
    expect(resolveBrowserProvider({ KLAV_ENV: "local", AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1" }).kind).toBe("chromium-local")
    for (const KLAV_ENV of ["dev", "production"]) {
      expect(() => resolveBrowserProvider({ KLAV_ENV, AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1" })).toThrow(/Steel is required/)
      expect(localChromiumAllowed(KLAV_ENV as any, { AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1" })).toBe(false)
    }
    expect(localChromiumAllowed("unknown", { AUTOSIM_ALLOW_LOCAL_CHROMIUM: "1" })).toBe(false)
    expect(localChromiumAllowed("local", {})).toBe(false)
  })
  test("the test environment (KLAV_ENV=test|ci or NODE_ENV=test) is the only implicit-Chromium case", () => {
    expect(resolveBrowserProvider({ NODE_ENV: "test" }).kind).toBe("chromium-local")
    expect(resolveBrowserProvider({ KLAV_ENV: "test" }).kind).toBe("chromium-local")
  })
  test("fallback after a Steel failure: Local/test only, needs the flag, NO_FALLBACK vetoes", () => {
    const on = { AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK: "1" }
    expect(localFallbackAllowed("local", on)).toBe(true)
    expect(localFallbackAllowed("local", {})).toBe(false)
    expect(localFallbackAllowed("local", { ...on, AUTOSIM_CDP_NO_FALLBACK: "1" })).toBe(false)
    for (const e of ["dev", "production", "unknown"]) expect(localFallbackAllowed(e as any, on)).toBe(false)
  })
  test("Dev and Production can NEVER select a local Steel (API or CDP), and neither can an unknown environment", () => {
    for (const base of [DEV, PROD]) {
      expect(() => resolveBrowserProvider({ ...base, STEEL_API_URL: "http://localhost:3000" })).toThrow(SteelPolicyError)
      expect(() => resolveBrowserProvider({ ...base, STEEL_API_URL: "https://127.0.0.1:3000" })).toThrow(/local Steel/)
      expect(() => resolveBrowserProvider({ ...base, AUTOSIM_CDP_URL: "wss://localhost:3000" })).toThrow(/local browser endpoint/)
      expect(() => resolveBrowserProvider({ ...base, AUTOSIM_CDP_URL: "wss://host.docker.internal:3000" })).toThrow(SteelPolicyError)
    }
  })
  test("Dev/Production refuse insecure (non-TLS) endpoints", () => {
    expect(() => resolveBrowserProvider({ ...DEV, STEEL_API_URL: "http://steel-dev.example.com" })).toThrow(/https/)
    expect(() => resolveBrowserProvider({ ...PROD, AUTOSIM_CDP_URL: "ws://connect-prod.example.com" })).toThrow(/wss/)
  })
  test("Local refuses a remote Steel (it would silently use cloud sessions)", () => {
    expect(() => resolveBrowserProvider({ ...LOCAL, STEEL_API_URL: "https://api.steel.dev" })).toThrow(/Local environment refuses the remote Steel API/)
    expect(() => resolveBrowserProvider({ ...LOCAL, AUTOSIM_CDP_URL: "wss://connect.steel.dev" })).toThrow(/refuses the remote browser endpoint/)
    const { STEEL_API_URL: _omit, ...noApi } = LOCAL
    expect(() => resolveBrowserProvider(noApi)).toThrow(/STEEL_API_URL is not set/)
  })
})

describe("configuration validation", () => {
  test("missing credentials in Dev/Production → clear error naming the environment, never the key", () => {
    for (const base of [DEV, PROD]) {
      const { STEEL_API_KEY: _omit, ...env } = base
      expect(() => resolveBrowserProvider(env)).toThrow(new RegExp(`STEEL_API_KEY is missing for the ${base.KLAV_ENV}`))
      expect(() => resolveBrowserProvider({ ...env, STEEL_API_KEY: "   " })).toThrow(/STEEL_API_KEY is missing/)
    }
  })
  test("invalid URLs are rejected", () => {
    expect(() => resolveBrowserProvider({ ...DEV, STEEL_API_URL: "not a url" })).toThrow(/valid URL/)
    expect(() => resolveBrowserProvider({ ...DEV, AUTOSIM_CDP_URL: "::::" })).toThrow(SteelPolicyError)
    expect(() => resolveBrowserProvider({ ...LOCAL, STEEL_API_URL: "ftp://localhost" })).toThrow(SteelPolicyError)
  })
  test("local Steel API without any key is refused (the Steel session path needs one)", () => {
    const { STEEL_API_KEY: _omit, ...env } = LOCAL
    expect(() => resolveBrowserProvider(env)).toThrow(/STEEL_API_KEY is empty/)
  })
  test("log line identifies environment and provider and never leaks keys or query strings", () => {
    const line = describeProvider(resolveBrowserProvider({ ...DEV, AUTOSIM_CDP_URL: "wss://connect-dev.example.com/?apiKey=leak-me" }))
    expect(line).toContain("env=dev"); expect(line).toContain("provider=steel-remote"); expect(line).toContain("steel-dev.example.com")
    expect(line).not.toContain("dev-secret-key"); expect(line).not.toContain("leak-me")
    expect(line).toContain("apiKey=set")
  })
  test("createSteelSession's own guard refuses an endpoint of the wrong kind before any request", async () => {
    const saved = { ...process.env }
    try {
      Object.assign(process.env, { KLAV_ENV: "production", STEEL_API_URL: "http://127.0.0.1:1" })
      await expect(createSteelSession("wss://connect.example.com", "k")).rejects.toThrow(SteelPolicyError)
      Object.assign(process.env, { KLAV_ENV: "local", STEEL_API_URL: "https://api.steel.dev" })
      await expect(createSteelSession("ws://localhost:3000", "k")).rejects.toThrow(/Local environment refuses/)
    } finally { for (const k of ["KLAV_ENV", "STEEL_API_URL"]) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k] } }
  })
})

// ── runtime behaviour against a mock Steel API (no real browser, no real Steel) ──────────────────────────────
describe("session lifecycle and no-silent-fallback", () => {
  let server: ReturnType<typeof Bun.serve>
  const seen: { create: number; release: string[]; keys: string[] } = { create: 0, release: [], keys: [] }
  const saved: Record<string, string | undefined> = {}
  const KEYS = ["KLAV_ENV", "NODE_ENV", "STEEL_API_URL", "STEEL_API_KEY", "AUTOSIM_CDP_URL", "AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK", "AUTOSIM_CDP_NO_FALLBACK", "STEEL_REGION", "AUTOSIM_ALLOW_LOCAL_CHROMIUM"]
  beforeEach(() => {
    for (const k of KEYS) saved[k] = process.env[k]
    seen.create = 0; seen.release = []; seen.keys = []
    server = Bun.serve({
      port: 0, hostname: "127.0.0.1",
      fetch(req) {
        const u = new URL(req.url)
        seen.keys.push(req.headers.get("steel-api-key") ?? "")
        if (req.method === "POST" && u.pathname === "/v1/sessions") { seen.create++; return Response.json({ id: "sess-1", region: "mock", websocketUrl: `ws://127.0.0.1:${server.port}/devtools/browser/none` }) }
        const m = u.pathname.match(/^\/v1\/sessions\/([^/]+)\/release$/)
        if (req.method === "POST" && m) { seen.release.push(m[1]); return Response.json({ ok: true }) }
        return new Response("nope", { status: 404 })
      },
    })
  })
  afterEach(() => { server.stop(true); for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k] } })

  test("local: session is created with the key, exposes a CDP url, and release() calls the release endpoint", async () => {
    Object.assign(process.env, { KLAV_ENV: "local", STEEL_API_URL: `http://127.0.0.1:${server.port}`, STEEL_API_KEY: "placeholder" })
    const s = await createSteelSession(`ws://127.0.0.1:${server.port}`, "placeholder")
    expect(seen.create).toBe(1); expect(seen.keys[0]).toBe("placeholder")
    expect(s.id).toBe("sess-1"); expect(s.connectUrl).toContain("/devtools/browser/none")
    await s.release()
    expect(seen.release).toEqual(["sess-1"])
  })

  test("Steel session created but CDP never becomes connectable → the session is RELEASED and the error is raised (no local browser)", async () => {
    Object.assign(process.env, { KLAV_ENV: "local", STEEL_API_URL: `http://127.0.0.1:${server.port}`, STEEL_API_KEY: "placeholder", AUTOSIM_CDP_URL: `ws://127.0.0.1:${server.port}`, STEEL_CONNECT_TIMEOUT_MS: "1500" })
    delete process.env.AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK
    let openedLocal = false
    await expect(acquirePlaywrightBrowser({}, { acquireRemote: (await import("./trails-browser-page")).acquireRemotePlaywrightBrowser, openLocal: async () => { openedLocal = true; throw new Error("must not open") } }))
      .rejects.toThrow(/NOT started|Could not connect|unavailable/)
    expect(openedLocal).toBe(false)
    expect(seen.create).toBeGreaterThanOrEqual(1)
    expect(seen.release.length).toBe(seen.create)                       // every created session was cleaned up
  }, 60_000)

  test("a policy error (Dev pointed at local Steel) is never masked by the explicit local fallback", async () => {
    Object.assign(process.env, { KLAV_ENV: "dev", STEEL_API_URL: `http://127.0.0.1:${server.port}`, STEEL_API_KEY: "k", AUTOSIM_CDP_URL: "wss://connect.example.com", AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK: "1" })
    let openedLocal = false
    await expect(acquirePlaywrightBrowser({}, { acquireRemote: (await import("./trails-browser-page")).acquireRemotePlaywrightBrowser, openLocal: async () => { openedLocal = true; throw new Error("must not open") } }))
      .rejects.toThrow(SteelPolicyError)
    expect(openedLocal).toBe(false); expect(seen.create).toBe(0)         // refused BEFORE any request was made
  })

  test("a policy error is not retried by the walk acquire loop", async () => {
    let calls = 0
    await expect(acquireWalkBrowser({}, { attempts: 3, sleep: async () => {}, acquire: async () => { calls++; throw new SteelPolicyError("bad config") } })).rejects.toThrow(SteelPolicyError)
    expect(calls).toBe(1)
  })

  test("local Chromium is used only when explicitly allowed after a plain remote failure", async () => {
    Object.assign(process.env, { KLAV_ENV: "local", AUTOSIM_CDP_URL: "ws://localhost:3000" })
    const remote = async () => { throw new BrowserLaunchError("steel down") }
    const kinds: string[] = []
    const openLocal = async (_o: any, kind: string) => { kinds.push(kind); return { browser: {} as any, close: async () => {}, kind } }
    delete process.env.AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK
    await expect(acquirePlaywrightBrowser({}, { acquireRemote: remote, openLocal })).rejects.toThrow(/NOT started/)
    expect(kinds).toEqual([])
    process.env.AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK = "1"
    process.env.AUTOSIM_CDP_NO_FALLBACK = "1"                           // the veto always wins
    await expect(acquirePlaywrightBrowser({}, { acquireRemote: remote, openLocal })).rejects.toThrow(/NOT started/)
    delete process.env.AUTOSIM_CDP_NO_FALLBACK
    const h = await acquirePlaywrightBrowser({}, { acquireRemote: remote, openLocal })
    expect(h.kind).toBe("local-fallback"); expect(kinds).toEqual(["local-fallback"])
    // Dev / Production: the flag is ignored - no automatic Chromium fallback
    for (const KLAV_ENV of ["dev", "production"]) {
      process.env.KLAV_ENV = KLAV_ENV; process.env.AUTOSIM_CDP_URL = "wss://connect.example.com"; kinds.length = 0
      await expect(acquirePlaywrightBrowser({}, { acquireRemote: remote, openLocal })).rejects.toThrow(/NOT started/)
      expect(kinds).toEqual([])
    }
  })

  test("acquire with Steel unconfigured: Dev/Production/unknown error clearly; Local errors unless opted in; nothing is launched", async () => {
    delete process.env.AUTOSIM_CDP_URL
    const kinds: string[] = []
    const openLocal = async (_o: any, kind: string) => { kinds.push(kind); return { browser: {} as any, close: async () => {}, kind } }
    for (const KLAV_ENV of ["dev", "production", "local", undefined]) {
      if (KLAV_ENV) process.env.KLAV_ENV = KLAV_ENV; else { delete process.env.KLAV_ENV; process.env.NODE_ENV = "development" }
      await expect(acquirePlaywrightBrowser({}, { openLocal })).rejects.toThrow(SteelPolicyError)
    }
    expect(kinds).toEqual([])
    process.env.KLAV_ENV = "local"; process.env.AUTOSIM_ALLOW_LOCAL_CHROMIUM = "1"
    try { expect((await acquirePlaywrightBrowser({}, { openLocal })).kind).toBe("local"); expect(kinds).toEqual(["local"]) } finally { delete process.env.AUTOSIM_ALLOW_LOCAL_CHROMIUM }
  })
})

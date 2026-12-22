// Central, environment-aware browser-provider policy for AutoSims (authoring + replay).
//
//   Local       → local Steel server (loopback API + CDP; Docker Steel from C:\Node\steel)
//   Dev         → remote Steel API, configured by the Dev deployment's own .env
//   Production  → remote Steel API, configured by the Production deployment's own .env
//
// STEEL IS REQUIRED in every environment. If it is not configured the run fails with a clear error - it never
// silently becomes a local Chromium. Local Chromium exists only as an explicit, Local-only opt-in:
//   AUTOSIM_ALLOW_LOCAL_CHROMIUM=1      use Chromium instead of Steel (Local only)
//   AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK=1  use Chromium if Steel fails (Local only; AUTOSIM_CDP_NO_FALLBACK=1 vetoes)
// Dev, Production and unknown environments can never use local Chromium, whatever these flags say.
//
// The environment comes from existing configuration, never from a hostname:
//   KLAV_ENV (authoritative): local | dev | production   (aliases: development/staging/stage/qa → dev, prod → production)
//   KLAV_ENV=test|ci is a test-only environment (behaves like local, Chromium allowed by default so unit tests need no Steel).
//   If KLAV_ENV is unset: NODE_ENV=production → production, NODE_ENV=test → test. NODE_ENV=development is NOT Local.
//   Otherwise "unknown" → the provider refuses to start (set KLAV_ENV).
//
// This module is pure (env in → plan / error out). It never reads or prints key VALUES; `describeProvider` is log-safe.

export type KlavEnvironment = "local" | "dev" | "production" | "test" | "unknown"
export type BrowserProviderKind = "chromium-local" | "steel-local" | "steel-remote" | "cdp-local" | "cdp-remote"

/** Misconfiguration / policy violation. Never retried and never turned into a local-Chromium fallback. */
export class SteelPolicyError extends Error {
  constructor(message: string) { super(message); this.name = "SteelPolicyError" }
}

type Env = Record<string, string | undefined>

const LOCAL_NAMES = new Set(["local", "localhost"])
const TEST_NAMES = new Set(["test", "ci"])
const DEV_NAMES = new Set(["dev", "development", "staging", "stage", "qa"])
const PROD_NAMES = new Set(["prod", "production"])

export interface DetectedEnvironment { environment: KlavEnvironment; source: "KLAV_ENV" | "NODE_ENV" | "unset" }

/**
 * True only when this process is a test runner executing a test file (Bun.main is the *.test.* / *.spec.* file). A deployed server's
 * main script is server.ts, so NODE_ENV=test / KLAV_ENV=test set on a deployment can never turn on the test-environment allowances.
 */
export function isTestRunner(): boolean {
  // The Node walk worker (lib/walk-node-bridge.ts) has no test file as its main; it is a test child only if the bridge said so
  // (the bridge sets KLAV_TEST_PARENT=1 solely when ITS process is a test run, and strips any inherited value otherwise).
  if (process.env.KLAV_WALK_LIB_DIR && process.env.KLAV_TEST_PARENT === "1") return true
  const main = String((globalThis as any).Bun?.main ?? process.argv[1] ?? "")
  return /.(test|spec).[cm]?[jt]sx?$/.test(main)
}

function requireTestRun(source: string, testRun: boolean): void {
  if (!testRun) throw new SteelPolicyError(`${source} requests the test environment, but this process is not a test run, so the test allowances (local Chromium) are refused. Set KLAV_ENV to local, dev or production for a real run.`)
}

export function detectEnvironment(env: Env = process.env, testRun: boolean = isTestRunner()): DetectedEnvironment {
  const raw = (env.KLAV_ENV ?? "").trim().toLowerCase()
  if (raw) {
    if (LOCAL_NAMES.has(raw)) return { environment: "local", source: "KLAV_ENV" }
    if (TEST_NAMES.has(raw)) { requireTestRun("KLAV_ENV=" + raw, testRun); return { environment: "test", source: "KLAV_ENV" } }
    if (DEV_NAMES.has(raw)) return { environment: "dev", source: "KLAV_ENV" }
    if (PROD_NAMES.has(raw)) return { environment: "production", source: "KLAV_ENV" }
    throw new SteelPolicyError(`KLAV_ENV="${raw}" is not recognised. Use local, dev, production (or test in tests) so the browser provider can be selected safely.`)
  }
  const node = (env.NODE_ENV ?? "").trim().toLowerCase()
  if (node === "production") return { environment: "production", source: "NODE_ENV" }
  if (node === "test") { requireTestRun("NODE_ENV=test", testRun); return { environment: "test", source: "NODE_ENV" } }
  return { environment: "unknown", source: "unset" }
}

/** local and test use loopback Steel; everything else is remote. */
const isLocalish = (e: KlavEnvironment) => e === "local" || e === "test"

/** Local Chromium instead of Steel: Local only, explicit opt-in (test env allows it implicitly). */
export function localChromiumAllowed(environment: KlavEnvironment, env: Env = process.env): boolean {
  return environment === "test" || (environment === "local" && env.AUTOSIM_ALLOW_LOCAL_CHROMIUM === "1")
}
/** Local Chromium after a Steel failure: Local only, explicit opt-in, and NO_FALLBACK always vetoes. */
export function localFallbackAllowed(environment: KlavEnvironment, env: Env = process.env): boolean {
  return isLocalish(environment) && env.AUTOSIM_CDP_ALLOW_LOCAL_FALLBACK === "1" && env.AUTOSIM_CDP_NO_FALLBACK !== "1"
}

/** Loopback or the Docker host alias - i.e. "this machine", never a remote Steel. */
export function isLocalHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "")
  return h === "localhost" || h.endsWith(".localhost") || h === "::1" || h === "0.0.0.0" || h === "host.docker.internal" || /^127\.\d+\.\d+\.\d+$/.test(h)
}

function parseUrl(name: string, value: string, protocols: string[]): URL {
  let u: URL
  try { u = new URL(value) } catch { throw new SteelPolicyError(`${name} is not a valid URL.`) }
  if (!protocols.includes(u.protocol)) throw new SteelPolicyError(`${name} must use ${protocols.join(" or ")} (got ${u.protocol}).`)
  return u
}

export interface BrowserProviderPlan {
  environment: KlavEnvironment
  source: DetectedEnvironment["source"]
  kind: BrowserProviderKind
  /** Steel REST API origin (steel kinds only). Credentials are never part of it. */
  apiUrl?: string
  /** CDP base (AUTOSIM_CDP_URL) with any query/credentials stripped. */
  cdpBase?: string
  hasApiKey: boolean
}

const LOCAL_STEEL_HINT = "Local runs use the local Steel server: set KLAV_ENV=local, STEEL_API_URL=http://localhost:3000, AUTOSIM_CDP_URL=ws://localhost:3000 and any non-empty STEEL_API_KEY."

/** Verify one Steel API endpoint is acceptable for the environment (also used by createSteelSession as a last line of defence). */
export function assertSteelEndpointAllowed(environment: KlavEnvironment, apiUrl: string): void {
  const u = parseUrl("STEEL_API_URL", apiUrl, ["http:", "https:"])
  const local = isLocalHost(u.hostname)
  if (isLocalish(environment) && !local) {
    throw new SteelPolicyError(`Local environment refuses the remote Steel API at ${u.host}. ${LOCAL_STEEL_HINT}`)
  }
  if (!isLocalish(environment) && local) {
    throw new SteelPolicyError(`The ${environment} environment must not use a local Steel server (${u.host}). Configure this deployment's own remote STEEL_API_URL, or set KLAV_ENV=local for a local run.`)
  }
  if (!isLocalish(environment) && u.protocol !== "https:") throw new SteelPolicyError(`STEEL_API_URL must use https: in the ${environment} environment (got ${u.protocol}).`)
}

export function resolveBrowserProvider(env: Env = process.env, testRun: boolean = isTestRunner()): BrowserProviderPlan {
  const { environment, source } = detectEnvironment(env, testRun)
  const cdp = (env.AUTOSIM_CDP_URL ?? "").trim()
  const key = (env.STEEL_API_KEY ?? "").trim()
  const apiUrlRaw = (env.STEEL_API_URL ?? "").trim()
  const hasApiKey = !!key
  if (environment === "unknown") throw new SteelPolicyError("The deployment environment is unknown (KLAV_ENV is not set), so no browser provider was selected and no browser was started. Set KLAV_ENV=local, dev or production.")
  if (!cdp) {
    // Steel is required. Local Chromium only when explicitly opted in, and only in Local.
    if (localChromiumAllowed(environment, env)) return { environment, source, kind: "chromium-local", hasApiKey }
    throw new SteelPolicyError(`Steel is required but not configured for the ${environment} environment (AUTOSIM_CDP_URL is not set), so no browser was started and local Chromium was NOT used. ` +
      (environment === "local" ? `${LOCAL_STEEL_HINT} (Local only: AUTOSIM_ALLOW_LOCAL_CHROMIUM=1 explicitly permits Chromium.)` : "Set this deployment's own AUTOSIM_CDP_URL, STEEL_API_URL and STEEL_API_KEY; local Chromium is not available here."))
  }

  const remoteEnv = !isLocalish(environment)
  const cdpUrl = parseUrl("AUTOSIM_CDP_URL", cdp, ["ws:", "wss:", "http:", "https:"])
  const cdpLocal = isLocalHost(cdpUrl.hostname)
  const cdpBase = `${cdpUrl.protocol}//${cdpUrl.host}${cdpUrl.pathname === "/" ? "" : cdpUrl.pathname}`
  if (isLocalish(environment) && !cdpLocal) throw new SteelPolicyError(`Local environment refuses the remote browser endpoint ${cdpUrl.host}. ${LOCAL_STEEL_HINT}`)
  if (remoteEnv && cdpLocal) throw new SteelPolicyError(`${environment === "unknown" ? "This environment (KLAV_ENV unset)" : `The ${environment} environment`} must not connect to a local browser endpoint (${cdpUrl.host}). Use this deployment's own remote Steel endpoint.`)

  if (remoteEnv && cdpUrl.protocol !== "wss:" && cdpUrl.protocol !== "https:") throw new SteelPolicyError(`AUTOSIM_CDP_URL must use wss: in the ${environment} environment (got ${cdpUrl.protocol}).`)
  const steelMode = !!key || !!apiUrlRaw || remoteEnv
  if (remoteEnv && !key) throw new SteelPolicyError(`STEEL_API_KEY is missing for the ${environment} environment. Set this deployment's own Steel credentials in its .env; the run was not started.`)
  if (isLocalish(environment) && apiUrlRaw && !key) throw new SteelPolicyError(`STEEL_API_URL is set but STEEL_API_KEY is empty. ${LOCAL_STEEL_HINT}`)

  const apiUrl = steelMode ? (apiUrlRaw || (remoteEnv ? "https://api.steel.dev" : "")) : undefined
  if (steelMode && !apiUrl) throw new SteelPolicyError(`STEEL_API_URL is not set. ${LOCAL_STEEL_HINT}`)
  if (apiUrl) assertSteelEndpointAllowed(environment, apiUrl)
  const origin = apiUrl ? new URL(apiUrl).origin : undefined
  const kind: BrowserProviderKind = steelMode ? (remoteEnv ? "steel-remote" : "steel-local") : (cdpLocal ? "cdp-local" : "cdp-remote")
  return { environment, source, kind, apiUrl: origin, cdpBase, hasApiKey }
}

/** One log-safe line: environment, provider and hosts only. Never contains a key, token or query string. */
export function describeProvider(plan: BrowserProviderPlan): string {
  const host = (u?: string) => { try { return u ? new URL(u).host : "-" } catch { return "-" } }
  return `[steel-provider] env=${plan.environment} (from ${plan.source}) provider=${plan.kind} api=${host(plan.apiUrl)} cdp=${host(plan.cdpBase)} apiKey=${plan.hasApiKey ? "set" : "unset"}`
}

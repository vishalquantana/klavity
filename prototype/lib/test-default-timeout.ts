// @ts-nocheck -- test-only bun preload (see lib/test-tmpdb-cleanup.ts for why test preloads are excluded from the type gate).
// Phase 0 (AutoSims remediation): raise bun:test's per-test default from 5 s to 30 s.
// Why: load-sensitive suites (trails-author-loop-recovery: 4-11 failures "timed out after 5000ms" under load, 81/0 with --timeout 60000,
// identical on pristine Dev) failed on machine load, not on behaviour. bunfig.toml's [test] timeout key is NOT honoured by this Bun
// (verified: tests still timed out at 5000 ms), so the default is set here. A test or `--timeout` that sets its own value still wins.
// Override with KLAV_TEST_DEFAULT_TIMEOUT_MS.
import { setDefaultTimeout } from "bun:test"

const ms = Number(process.env.KLAV_TEST_DEFAULT_TIMEOUT_MS)
setDefaultTimeout(Number.isFinite(ms) && ms > 0 ? ms : 30_000)

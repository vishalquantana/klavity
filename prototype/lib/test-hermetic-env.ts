// @ts-nocheck -- test-only bun preload (see lib/test-tmpdb-cleanup.ts for why test preloads are excluded from the type gate).
// Phase 0 (AutoSims remediation): keep a developer's real service credentials out of the test process.
// Bun loads prototype/.env for `bun test`, so on a developer machine every test sees the REAL OPENROUTER_API_KEY, S3 and mail/transcription keys.
// Effects found by the Phase 0 bisect: trails-author.e2e failed 14/3 here vs 16/1 on a worktree without .env (the only difference was
// OPENROUTER_API_KEY, blanking it alone restores 16/1), tests could reach real services, and S3 uploads took the real-bucket path.
// CI has no .env, so this makes local runs match CI. A test (or server it spawns) that needs a value sets it itself, after this preload.
// Opt out for a deliberate live run: KLAV_TEST_ALLOW_REAL_ENV=1.
if (process.env.KLAV_TEST_ALLOW_REAL_ENV !== "1") {
  for (const k of ["OPENROUTER_API_KEY", "S3_ENDPOINT", "S3_BUCKET", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "SENDGRID_API_KEY", "DEEPGRAM_API_KEY"]) process.env[k] = ""
}

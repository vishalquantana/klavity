// [REGRESSION retired-llm-model] OpenRouter retired google/gemini-2.5-flash ("no provider serves this model anymore", HTTP 404).
// It was still in the weighted mix (40%), the MODEL default and the extract default, so ~40% of un-pinned chat() calls
// (e.g. POST /api/persona/brief) 404'd -> 500, and Enhance-with-AI (which defaults to MODEL) always returned draft:null.
import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { MODEL_CHOICE_IDS, DEFAULT_WEIGHTS, pickModel, retryModelAfter } from "./models"
import { getExtractModel } from "./extract-model"

const RETIRED = ["google/gemini-2.5-flash"]

test("[REGRESSION retired-llm-model] a retired model is not selectable, not seeded and not a default", () => {
  for (const id of RETIRED) {
    expect(MODEL_CHOICE_IDS).not.toContain(id)
    expect(Object.keys(DEFAULT_WEIGHTS)).not.toContain(id)
    expect(getExtractModel()).not.toBe(id)
  }
  const src = readFileSync(join(import.meta.dir, "..", "server.ts"), "utf8")
  const m = src.match(/const MODEL = process\.env\.KLAV_MODEL \|\| "([^"]+)"/)
  expect(m).not.toBeNull()
  expect(RETIRED).not.toContain(m![1])
  expect(MODEL_CHOICE_IDS).toContain(m![1])   // the fallback model is itself a curated, live choice
})

test("[REGRESSION retired-llm-model] weights already STORED in a DB for a retired model are ignored by pickModel (no ops action needed on Dev)", () => {
  const stored = { "qwen/qwen3-vl-235b-a22b-instruct": 50, "google/gemini-2.5-flash": 40, "google/gemini-3.1-flash-lite": 10 }
  for (let i = 0; i < 1000; i++) expect(RETIRED).not.toContain(pickModel(stored, MODEL_CHOICE_IDS, "google/gemini-3.1-flash-lite", i / 1000))
})

test("[REGRESSION retired-llm-model] retryModelAfter: a gone/rate-limited model retries ONCE on a different live model; other errors do not", () => {
  const FB = "google/gemini-3.1-flash-lite"
  expect(retryModelAfter(404, "qwen/qwen3-vl-235b-a22b-instruct", FB)).toBe(FB)
  expect(retryModelAfter(429, "qwen/qwen3-vl-235b-a22b-instruct", FB)).toBe(FB)
  expect(retryModelAfter(404, FB, FB)).not.toBe(FB)          // never the same model again
  expect(MODEL_CHOICE_IDS).toContain(retryModelAfter(404, FB, FB)!)
  expect(retryModelAfter(400, "x/y", FB)).toBeNull()         // a bad request would fail again
  expect(retryModelAfter(401, "x/y", FB)).toBeNull()
  expect(retryModelAfter(500, "x/y", FB)).toBeNull()
})

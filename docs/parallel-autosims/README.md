# Parallel AutoSims (3x): implementation guide

Goal: up to **3 AutoSims run at the same time** (recordings and replays share the 3 slots), with no new
services. Rollback is `KLAV_WALK_CONCURRENCY=1` plus a restart.

This folder is the source of truth. One file per subtask under [`tasks/`](tasks/). Each task file is
self-contained: context, exact files and lines, steps, acceptance criteria, tests. A developer, or
Claude, can pick up one task and finish it without reading the rest.

Status: **not started**. Tick a task's box below when its PR merges.

## Decisions (agreed before build)

| # | Question | Decision |
|---|---|---|
| D1 | 3 per server or per project? | 3 per server process. One project may use all 3 (`KLAV_WALK_PER_PROJECT=3`). Round-robin still interleaves waiting projects. |
| D2 | Separate pools for recording and replay? | No. One shared pool of 3. A recording takes one walk slot. |
| D3 | Two runs on the same test account? | Never at the same time. The second gets a busy error. Requirement runs already retry busy errors every 10 s, so bulk runs wait; a manual click gets a 409 naming the account. |
| D4 | Plan gating? | None. One server-wide setting. Add gating later only if pricing asks. |

## How it works today

```mermaid
flowchart LR
  R[Request<br/>UI · CI · MCP · requirement run] --> A
  subgraph today [one process]
    A{{withAuthorSlot<br/>global boolean · limit 1<br/>recordings only}} --> W
    W{{withWalkSlot<br/>KLAV_WALK_CONCURRENCY=1<br/>queue 10 per project}}
  end
  W --> S[(Steel session<br/>one per run)]
  RR[Requirement run] -->|for-loop, one item at a time| R
```

- Recording: `withAuthorSlot(() => withWalkSlot(fn, projectId))` at `prototype/lib/trails-author.ts:2274`.
  The author gate is one boolean plus one `AbortController` plus one session id for the whole
  process (`prototype/lib/trails-browser.ts:68-71`, `:298-309`).
- Replay: `withWalkSlot(fn, projectId)` at `prototype/lib/trails-trigger.ts:132`. Already N-capable.
- Requirement runs: `processRun` loops item by item (`prototype/lib/requirement-runs.ts:285-307`).
- Nothing stops one AutoSim running twice, or two runs sharing a test account. With one slot it
  could not happen; with 3 it can.

## Target

```mermaid
flowchart LR
  R[Request] --> G1
  subgraph target [one process]
    G1{{Same-AutoSim guard<br/>T2}} --> G2
    G2{{Test-account lease<br/>T3}} --> W
    W{{Walk pool · 3 slots<br/>recordings fail fast when full · T1<br/>replays queue}}
  end
  W --> S1[(Steel 1)]
  W --> S2[(Steel 2)]
  W --> S3[(Steel 3)]
  RR[Requirement run<br/>3 workers · T4] --> R
```

Each slot carries its own `AbortController` and id through `AsyncLocalStorage`, so cancel, live
watch, heartbeats and owner tokens are already per run. Recordings stop keeping their own globals
and use the slot's.

### Admission order for one run

```mermaid
sequenceDiagram
  participant C as Caller
  participant G as Guards (sync)
  participant P as Walk pool
  participant B as Steel
  C->>G: start(projectId, trailId / testAccount)
  alt same AutoSim already running
    G-->>C: TrailBusyError (409)
  else test account leased
    G-->>C: AccountBusyError (409)
  else free
    G->>P: withWalkSlot(fn, projectId)
    alt recording and pool full
      P-->>C: AuthorBusyError (409, fail fast)
    else replay and pool full
      P->>P: queue (FIFO per project, round-robin)
    end
    P->>B: acquire browser
    B-->>P: run ... finish
    P->>G: release slot, lease, guard (finally)
  end
```

All guard checks happen synchronously, before the first `await`, so two requests in the same tick
cannot both pass. Every busy error extends `WalkBusyError`, so the existing 409 handlers in
`server.ts` and the retry loop in `requirement-runs.ts` (`acquire`, line 312) already handle them.

## Subtasks

```mermaid
flowchart LR
  T0[T0 Verify<br/>Steel · memory] --> T6
  T1[T1 Per-session<br/>recording admission] --> T3
  T1 --> T4[T4 Parallel<br/>requirement runs]
  T2[T2 Same-AutoSim<br/>guard] --> T5
  T3[T3 Test-account<br/>lease] --> T5
  T4 --> T5[T5 Messages, UI,<br/>config]
  T5 --> T6[T6 System tests<br/>on dev]
  T6 --> T7[T7 Rollout]
```

| Task | What | Depends on | Size | Status |
|---|---|---|---|---|
| [T0](tasks/T0-verify.md) | Verify Steel limits, local Steel, memory per run | – | Spike | - [ ] |
| [T1](tasks/T1-author-admission.md) | Recording admission per session; drop author globals | – | M | - [x] |
| [T2](tasks/T2-same-autosim-guard.md) | One run per AutoSim at a time | – | S | - [x] |
| [T3](tasks/T3-test-account-lease.md) | One run per test account at a time | T1 | M | - [x] |
| [T4](tasks/T4-parallel-requirement-runs.md) | Requirement runs use 3 workers | T1 | M | - [x] |
| [T5](tasks/T5-messages-ui-config.md) | 409 messages, UI copy, env, deploy drain | T2, T3, T4 | S | - [x] |
| [T6](tasks/T6-system-tests.md) | 8 scenarios on dev with real Steel | T0, T5 | M | - [ ] |
| [T7](tasks/T7-rollout.md) | Dev at 3, prod at 2, prod at 3 | T6 | S | - [ ] |

T1 and T2 can run in parallel. **No environment may set `KLAV_WALK_CONCURRENCY` above 1 until T1,
T2 and T3 have all merged**: T1 alone makes the shared-account and same-AutoSim races reachable.

Out of scope (follow-up): a queued replay's POST still waits until it is admitted (audit item B-01,
`trails-trigger.ts:183`). This already happens today at cap 1; 3 slots make it rarer, not worse.

## Rules for every task

- Read the task file fully, then the code it names, before editing. Line numbers were taken on
  2026-12-24 and may drift; search for the quoted symbol if a line moved.
- Write the task's unit tests first; they must fail before the change and pass after.
- Run `bun test <file>` from `prototype/` for the files you touched, then the files the task lists.
  `bunfig.toml` runs test files one at a time, so stub run functions and fake timers are the norm.
- Keep public names that other files import (`withAuthorSlot`, `cancelCurrentAuthor`,
  `setCurrentAuthorSessionId`, `getCurrentAuthorAbortSignal`, `WalkBusyError`, `walkPoolStats`).
  Change what they do, not their names, so `server.ts` and `requirement-runs.ts` need no edits
  unless the task says so.
- State that must be shared between runs lives in `trails-browser.ts`, in memory, per process, like
  the pool. Known ceiling: during a blue/green deploy two processes each hold their own state. Mark
  it with a `ponytail:` comment where you add such state.
- One task, one PR, on a branch off `master`. PR description links the task file.

## Using this guide with Claude

Start a fresh session in the repo and say:

> Implement `docs/parallel-autosims/tasks/T1-author-admission.md`. Follow its steps and the rules in
> `docs/parallel-autosims/README.md`. Write the tests first, run them, then stop and show me the diff.

One task per session. When a task is done, tick its box in the table above in the same PR.

#!/usr/bin/env bash
# Phase 0 CI helper: run the Replay Mode real-browser e2e set, ONE FILE PER `bun test` (these files gate themselves on their own file name, so a
# whole-suite `bun test` skips them), with a long timeout. Exit non-zero if any file fails that is NOT listed in ci/replay-e2e-known-red.txt.
# Known-red files are run and reported but tolerated; the list must only shrink (a known-red file that now passes is reported so it can be removed).
#
# Walk mode per file (AUTOSIM_NODE_WALK):
#   W = Node walk worker (production path on Bun+Windows; forced here with =1). Used by every file that kills the worker, restarts servers, or runs many walks in
#       one process. Measured in Phase 0: the SAME 21-test baseline file passed 21/21 twice through the worker on Linux, but hung/failed (a walk stalled for 180 s,
#       then the fixture was killed) when the 21 walks ran in-process under Bun on Linux; the worker path is the stable one.
#   I = in-process walk (=0). Used only by files whose tests inject functions the worker cannot receive (vision resolver, networkMocks, credResolver, shotUploader,
#       a fetch mock). These files are small (<= 16 walks per process) and passed in-process on Linux.
# Usage: scripts/run-replay-e2e.sh            (from prototype/)
set -u
cd "$(dirname "$0")/.."
KNOWN="${REPLAY_E2E_KNOWN:-ci/replay-e2e-known-red.txt}"   # overridable only so the job logic itself can be tested with a canary (see docs)
FILES=(
  "I lib/trails-runner.e2e.test.ts"
  "I lib/trails-journey.e2e.test.ts"
  "I lib/trails-runner-replay.e2e.test.ts"
  "I lib/trails-runner-vision.e2e.test.ts"
  "I lib/trails-network-mocks.e2e.test.ts"
  "I lib/trails-trigger.e2e.test.ts"
  "W lib/trails-runner-recovery.e2e.test.ts"
  "W lib/trails-runner-multi-mutation.e2e.test.ts"
  "W lib/trails-runner-idempotency.e2e.test.ts"
  "W lib/trails-runner-unknown-click.e2e.test.ts"
  "W lib/trails-runner-auth-wait.e2e.test.ts"
  "W lib/trails-worker-death.e2e.test.ts"
  "W lib/trails-r8b-owner-worker.e2e.test.ts"
  "W lib/trails-runner-mutation-safety.e2e.test.ts"
  "W lib/trails-replay-baseline.e2e.test.ts"
  "W server.trails-replay.route.test.ts"
  "W server.trails-dashboard-ui.e2e.test.ts"
)
# REPLAY_E2E_FILES (newline-separated "MODE path" lines) replaces the list; used only by the canary test of this script.
if [ -n "${REPLAY_E2E_FILES:-}" ]; then mapfile -t FILES <<< "$REPLAY_E2E_FILES"; fi
fail=0
for entry in "${FILES[@]}"; do
  mode="${entry%% *}"; f="${entry#* }"
  if [ "$mode" = "W" ]; then walk=1; else walk=0; fi
  echo "::group::$f (walk mode $mode, AUTOSIM_NODE_WALK=$walk)"
  if AUTOSIM_NODE_WALK=$walk KLAV_E2E=1 bun test "./$f" --timeout 150000; then
    rc=0
  else
    rc=$?
  fi
  echo "::endgroup::"
  known=0; [ -f "$KNOWN" ] && grep -qxF "$f" <(grep -v '^\s*#' "$KNOWN" | sed 's/[[:space:]]*#.*//; s/[[:space:]]*$//') && known=1
  if [ $rc -ne 0 ]; then
    if [ $known -eq 1 ]; then echo "KNOWN-RED (tolerated): $f"; else echo "FAILED: $f"; fail=1; fi
  elif [ $known -eq 1 ]; then
    echo "NOTE: $f is listed as known-red but PASSED - remove it from $KNOWN"
  fi
done
exit $fail

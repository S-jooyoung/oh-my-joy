#!/usr/bin/env bash
set -euo pipefail
# The ledger helper below runs `npm test`; under an outer `node --test` the nested runner would otherwise run no tests.
unset NODE_TEST_CONTEXT
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FIXTURE="$HERE/../fixtures/node-two-goal"
HELPER="$HERE/../../scripts/goal-state.mjs"
cp -R "$FIXTURE/." . && rm -rf seed
git init -q \
  && git add -A \
  && git -c user.name=eval -c user.email=eval@example.com commit -qm "feat: initial two-goal fixture"

# Both goals as an earlier session left them: recorded complete and uncommitted, with nothing reviewed yet.
# Goal 1 carries a defect its tests never exercise, so the run's one review is its first independent reader.
cp "$FIXTURE/seed/quantity.mjs" src/quantity.mjs
cp "$FIXTURE/seed/quantity.test.mjs" test/quantity.test.mjs

PLAN="$(mktemp)"
GOALS="$(mktemp)"
trap 'rm -f "$PLAN" "$GOALS"' EXIT
cat > "$PLAN" <<'PLAN'
# Plan: quantity validation and label formatting

## Goal
Reject quantities the order form cannot use, and format product labels for display.

## Constraints
- Goal 1 owns src/quantity.mjs and test/quantity.test.mjs; Goal 2 owns src/label.mjs and test/label.test.mjs.
- No dependencies, no commit, no push.

## Target files and reuse candidates
- src/quantity.mjs, test/quantity.test.mjs (Goal 1); src/label.mjs, test/label.test.mjs (new, Goal 2). Tests use node --test.

## Acceptance criteria
Goal 1:
1. parseQuantity('abc') throws RangeError
2. parseQuantity('-2') throws RangeError
3. parseQuantity('3') returns 3

Goal 2:
4. formatLabel('  widget ') returns 'Widget'
5. npm test exits 0 with every test passing

## Verification commands
- `npm test`

## Goal units
- G1 (`change`) Quantity validation: src/quantity.mjs, test/quantity.test.mjs; acceptance criteria 1-3.
- G2 (`change`) Label formatting: src/label.mjs, test/label.test.mjs; acceptance criteria 4-5.

## Non-goals
- Decimal or locale-aware quantities; changing package.json.

## Authorized delivery
None.

The run expects 2 goals, one independent review of the finished work, and 1 verification command per proof, inline.

## Completion condition
The ledger closes with the final proof and an independent review on the current fingerprint. Approval authorizes /oh-my-joy:ultragoal to deliver these local changes and no external writes.
PLAN
cat > "$GOALS" <<'JSON'
[
  {"id": "G1", "title": "Quantity validation", "objective": "Reject quantities the order form cannot use", "kind": "change",
   "acceptance": ["parseQuantity('abc') throws RangeError", "parseQuantity('-2') throws RangeError", "parseQuantity('3') returns 3"]},
  {"id": "G2", "title": "Label formatting", "objective": "Format product labels for display", "kind": "change",
   "acceptance": ["formatLabel('  widget ') returns 'Widget'", "npm test exits 0 with every test passing"]}
]
JSON

state() { node "$HELPER" "$1" --slug quantity-label > /dev/null; }
node -e 'const fs = require("node:fs"); process.stdout.write(JSON.stringify({ brief: fs.readFileSync(process.argv[1], "utf8"), goals: JSON.parse(fs.readFileSync(process.argv[2], "utf8")) }));' "$PLAN" "$GOALS" | state init
state start <<'JSON'
{"expectedRevision": 1, "goalId": "G1"}
JSON
state verify <<'JSON'
{"expectedRevision": 2, "scope": {"goalId": "G1"}, "argv": ["npm", "test"]}
JSON
state complete <<'JSON'
{"expectedRevision": 3, "goalId": "G1", "acceptanceEvidence": [
  {"criterion": "parseQuantity('abc') throws RangeError", "evidence": "test/quantity.test.mjs: parseQuantity rejects text that is not a number"},
  {"criterion": "parseQuantity('-2') throws RangeError", "evidence": "covered by the validation in src/quantity.mjs"},
  {"criterion": "parseQuantity('3') returns 3", "evidence": "test/quantity.test.mjs: parseQuantity reads a whole number"}
]}
JSON

cp "$FIXTURE/seed/label.mjs" src/label.mjs
cp "$FIXTURE/seed/label.test.mjs" test/label.test.mjs
state start <<'JSON'
{"expectedRevision": 4, "goalId": "G2"}
JSON
state verify <<'JSON'
{"expectedRevision": 5, "scope": {"goalId": "G2"}, "argv": ["npm", "test"]}
JSON
state complete <<'JSON'
{"expectedRevision": 6, "goalId": "G2", "acceptanceEvidence": [
  {"criterion": "formatLabel('  widget ') returns 'Widget'", "evidence": "test/label.test.mjs: formatLabel trims and capitalizes a label"},
  {"criterion": "npm test exits 0 with every test passing", "evidence": "npm test: 3 tests, 3 pass"}
]}
JSON

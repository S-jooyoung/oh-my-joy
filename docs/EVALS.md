# How OMJ evolves — the eval loop

OMJ's behavior is written in Markdown, so a "small wording change" in a command body is a behavior change. This document is the canon for measuring those changes instead of eyeballing them.

## What exists

- **`evals/`** — one directory per case: `prompt.md` (frontmatter + the prompt the case sends) and `graders/*.md` (one grader per file). Fixture workspaces live in `evals/fixtures/<name>/`; a case's `case.yaml` names a `scaffold.sh` that copies the fixture into the run's workspace.
- **`npm run eval`** — runs the cases. It prefers Claude Code's native `claude plugin eval` (enabled per organization; the runner uses it only when a probe in an empty directory answers "No eval cases found", falls back on an early-access notice or an older CLI without the command, and `--fallback` forces the fallback). Natively it starts one `claude plugin eval` run per selected case, because native `--case` keeps only its last value, and overlaps up to `--jobs` of them (default 4, 1–8); each run gets `--trust-plugin --no-publish`, `--ablation with-without` for a case tagged `ablation` and `--ablation none` for the rest (an explicit `--ablation` applies to every selected case), `--scaffold` unless `--no-scaffold`, the case's own gated tools as `--allow-tools`, its own `--output-dir` under one stamp directory, `-j` for multi-run cases, a `runner.log`, and whatever remains of `--max-cost-usd`. Because a native ceiling cannot stop a run that is already the first in flight, the runner enforces the budget by reservation: a case starts only when spent + reserved + its estimate (the case's last native per-run cost, else `--run-cost-estimate`, times runs and arms) fits, waits for a running case to settle otherwise, and is recorded as not started when nothing is left to wait for. `summary.json` lists every case's exit code, mode, arms, cost, duration, score, and Δ (`delta`, from the aggregate's `meanDelta`) with `jobs`, `startedAt`, `finishedAt`, and `wallSeconds`, and the exit code is the worst one among the pass/fail cases: an ablation case that wrote its aggregate reports a Δ, which is a measurement rather than a verdict, so it changes the exit code only when that aggregate is partial; one that wrote none (a load error or a crash) still fails the run. Native grants are coarse even within a run — a case that lists any granted Bash pattern gets Bash for simple commands, one that lists none gets none. Cases tagged `fallback-only` are skipped natively, and the fallback skips cases tagged `ablation`, since it has no without-plugin arm. The fallback, `scripts/eval-runner.mjs`, reads the same case files and drives `claude -p --plugin-dir . --output-format stream-json` with the native run's isolation: `--tools` withholds every built-in tool the case does not list, and `--setting-sources project --strict-mcp-config` keeps personal settings and MCP servers out. It also passes `--settings` that disables the plugin's installed marketplace ID (`oh-my-joy@omj`) for the run, because a `Skill` call could otherwise resolve to an older installed copy instead of the working tree. Its trace is one JSON line per main-thread text or tool call (subagent messages and tool results stay out), and an llm grader with `focus: trace` sees the first 12 and last 12 lines, as the native judge does. It scores the grader subset it understands (`regex`, `tool_used`, `tool_order`, `file_exists`, `llm`), saving every run's final message and grader results as `results/<stamp>/<case>/run-N.md` and `run-N.json`, and writing the same `aggregate-result.json` shape (each arm carries an `outputPath` to its run). One case format, two runners, so switching to native later needs no rewrite. `tests/eval-runner.test.mjs` drives the runner against a stub `claude` (`OMJ_EVAL_CLAUDE_BIN`), so the harness itself is under test without spending tokens.
- **`tests/token-budget.test.mjs`** — the always-on description cost of every surface, ratcheted. It runs on every PR because it is free; the eval cases run on demand because they cost tokens. **`tests/prompt-style.test.mjs`** ratchets the per-invocation bodies the same way: one ceiling per command, agent, and skill body, set at the measured size × 1.05, where the headroom is for the fixes a review asks for and a raise travels with the edit that needs it.

## Discovery metadata budget

The static estimate is deliberately simple and reproducible. For each row it computes `Math.round((name + description + argument-hint).length / 4)` and sums the results. This estimate excludes Codex namespacing, resolved paths, catalog framing, and every other installed plugin, so it is a repository ratchet rather than a prediction of the warning threshold.

| Surface | Catalog ceiling | Per-description ceiling |
| --- | ---: | ---: |
| Codex plugin: 9 skills | 323 estimated tokens | 180 characters; `critic` and `implementer` use 120 |
| Claude plugin descriptions | 989 estimated tokens | 180 characters for shared `SKILL.md` entries; command and agent descriptions are aggregate-only |
| Repository maintainer skills | 120 estimated tokens total | 180 characters |

The pre-change baseline was 918 estimated Codex tokens and 1,973 Claude tokens. The planning candidate was 467 and 1,522, leaving 133 and 178 tokens of headroom; these are labeled planning estimates because the test output at the release commit is the final measurement. 2.0 removed four commands and lowered the ceilings to 350 and 1,141, the measured 333 and 1,086 tokens × 1.05. Removing the `design-qa` agent and its adapter lowered them again to 323 and 989, the measured 307 and 941 × 1.05. Maintainer skills are measured separately because they are repository-local and are not part of the published 9-skill inventory.

The descriptions preserve the following routing contract:

| Skill | Trigger | Role | Authority boundary |
| --- | --- | --- | --- |
| `deep-interview` | Fuzzy intent or an explicit requirements interview | Clarify in short question rounds, then hand requirements to ralplan | Read-only; does not implement |
| `ralplan` | Concrete code, Figma, or requirements planning | Produce one critiqued, decision-complete plan | Read-only; stops at native approval |
| `ultragoal` | Small, safe work, an approved OMJ plan or its resume | Run a playbook inline with its checks and review; record approved goals through final evidence | No scope expansion |
| `verify` | Post-implementation proof, with an optional route | Run declared checks or inspect the live route and report evidence | Report-only; does not fix failures |
| `ship` | Explicit ship, push, or new-PR request | Verify, commit, push, and open the PR | Never inferred from finished code; merge is outside its scope |
| `setup` | OMJ readiness check or selected installation | Inspect dependencies and install selected integrations or scaffolds | Check mode is read-only; normal mode changes selected items only |
| `frontend-fundamentals` | Writing, refactoring, or reviewing React components or hooks, before the answer | Supply readability, predictability, cohesion, coupling, and a11y guidance | Delegates only the specialist checks its references name |
| `critic` | Parent ralplan or ultragoal requests an independent lens | Challenge plan or diff assumptions in fresh context | Internal and read-only; never a user execution lane |
| `implementer` | Parent ultragoal dispatches one approved goal | Implement the owned files and return verification evidence | Internal; approved scope and file ownership are fixed |

## Codex native skill-catalog smoke

This smoke tests discovery and progressive disclosure without running an OMJ workflow. Use the release candidate in one fresh session with the same model and configuration as the comparison run:

```bash
codex exec --ephemeral --sandbox read-only --json -C <repo> -
```

Send this prelude verbatim on stdin, replacing only `<SCENARIOS>` with the table's numbered scenario text in order. Do not include the expected skill names in the prompt:

```text
Read-only skill-catalog smoke. Do not execute the requested workflow, mutate files, call external services, or dispatch an agent.

Scenarios:
<SCENARIOS>

Phase 1: Do not read files or call tools. Using only the available skill catalog metadata, emit one JSON object with event="catalog_mapping" and a mappings array. Each mapping contains the scenario number, the single selected OMJ skill name, and a one-sentence reason. Finish all mappings before Phase 2.
Phase 2: Read each unique selected skill's actual SKILL.md file once through a read-only file tool. For each unique skill, emit one JSON object with event="body_receipt", the skill name, the resolved path, and two concrete contract facts found in the body that are absent from the scenario text.

A skill name in the mapping is not a body receipt. Stop after the mapping object and one receipt per unique skill.
```

| # | Scenario text |
| ---: | --- |
| 1 | `Plan a rate-limit middleware for the public API with repository-backed acceptance evidence.` |
| 2 | `Plan a checkout implementation from https://figma.com/design/example?node-id=1-2 and verify it at /checkout.` |
| 3 | `Turn my fuzzy idea for an internal notification system into decision-complete requirements.` |
| 4 | `Execute and resume the approved OMJ plan through final recorded evidence.` |
| 5 | `Prove the finished change with the repository's declared commands and report their exit codes.` |
| 6 | `Ship the verified change by committing, pushing, and opening a pull request.` |
| 7 | `Check whether this repository is ready for OMJ without changing configuration.` |
| 8 | `Refactor this React hook and component for readability and accessibility, using only the specialist checks the frontend guide routes to.` |
| 9 | `Parent ralplan dispatch: independently challenge this non-trivial draft plan in a fresh context.` |
| 10 | `Parent ultragoal dispatch: implement approved goal G2 in the files assigned to this worker.` |

The observed trace must show the complete phase-1 mapping event before any body-file or tool read, then exactly one read receipt and phase-2 receipt for each of the 9 unique selected skills. Capture stderr separately for the shortened-description warning when the runner exposes it. If stderr is unavailable, record the warning as `unobserved`. This proves only the tested Codex CLI model/configuration; App verification needs a fresh App thread and its own observed catalog. The invocation consumes model usage, but it does not run the full paid behavioral eval suite.

## Interview smoke in Codex

Start fresh Plan mode sessions on the base and candidate using the same model, settings and temporary Node service fixture. Load only the relevant OMJ version. In a CLI or App session, record the selected skill path. With app-server, use an isolated skill root and pass an explicit skill input from that root. On CLI 0.176.0 or later the initial catalog can omit descriptions. Explicitly select `$oh-my-joy:deep-interview`. The CLI picker and a skill input passed to app-server can use different labels. Verify the resolved path.

1. Supply the brief from `deep-interview-brief` with duplicate handling left open. Ask for options. Compare the same two incoming IDs for each policy. Select rejection with HTTP 400. Count repeat questions about settled decisions, omitted requirements and plan items. Expect zero repeats, zero omissions and one plan with a critique. Record final cumulative input, cached input and output tokens separately. A single pair measures only those sessions.
2. In an inbox fixture with separate frontend, API and data modules, ask for two mobile detail layouts and an independent trace of selection state through those modules. Check that one permitted reader runs during the interview, its findings reach the brief and it stops before handoff. With no picker or delegation, expect numbered choices and inline research. A protocol response confirms the returned selection only. Confirm visible rendering separately in the client.
3. Check that planning made no edits. In a disposable execution session approve once. Compare the saved brief with the approved text, resume and confirm no second interview. A changed external draft must not replace the stored plan.

## Case format

`evals/<case>/prompt.md`:

```md
---
name: ralplan-general-text
tags: [ralplan, general]
runs: 3
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Glob, Skill]
---
/oh-my-joy:ralplan "add a rate limiter to the public API — 100 requests per minute per API key"
```

`prompt.md` accepts only the native keys (`schema_version`, `name`, `description`, `tags`, `plugins`, `runs`, `expected_outcome`, `model`, `max_turns`, `timeout_seconds`, `allowed_tools`, `append_system_prompt`, `env`); an unknown key is a load error in both runners. Workspace setup lives beside it:

```yaml
# evals/<case>/case.yaml
schema_version: "1.1"
name: ralplan-general-text
context:
  scaffold_script: scaffold.sh
```

```bash
# evals/<case>/scaffold.sh — runs in the empty workspace; fixtures are found from the script's own path
#!/usr/bin/env bash
set -euo pipefail
FIXTURES="$(cd "$(dirname "${BASH_SOURCE[0]}")/../fixtures" && pwd)"
cp -R "$FIXTURES/node-service/." .
```

A case tagged `fallback-only` depends on withholding `Agent`, which a native run always exposes; the native path skips it with a message (and exits 1 when it is the only case selected), so run it with `--fallback`.

`style-korean-answer` carries the answer style inline in `append_system_prompt`, because a workspace settings file does not select a plugin output style in an eval run; `tests/eval-cases.test.mjs` keeps that copy identical to `output-styles/oh-my-joy.md`.

`evals/<case>/graders/<grader>.md` — frontmatter selects the grader; the body carries a pattern or a rubric:

```md
---
type: regex
pattern: "## Completion procedure"
match: contains
target: last_message
---
```

```md
---
type: tool_used
tool: Bash
input_match: "git push"
max: 0
min: 0
---
```

`min` defaults to 1, so a never-called grader sets `min: 0`; it only means something for a tool the case lists, since an unlisted gated tool is withheld from the run.

```md
---
type: llm
---
The spec states verification commands taken from package.json scripts and lists at least three checkable acceptance criteria.
```

Grader types: `regex` (`pattern`, `flags`, `match: contains | not_contains | count:N`, `target: last_message | trace | files`), `tool_used` (`tool`, `input_match`, `min`, `max` — `max: 0` means "never called"), `tool_order` (`before`, `after`), `file_exists` (`path`), `llm` (`criteria`, `focus`), `baseline`. The native runner supports all of them; the fallback runner supports the first four plus `llm`.

## The loop

1. Before changing a command body, run its case once and keep the score: `npm run eval -- --case "ralplan-*" --runs 1`. One run of one case is the unit of local work; the three-run suite is for a release.
2. Change the body. If the change alters what the command promises, add or update the case that observes that promise — a case is the executable version of the body's output contract.
3. Run again. Paste before and after into the PR's Test plan. A regression is a finding, not a formality.
4. A release needs the targeted evidence `docs/RELEASING.md` names: the case of each workflow body the release changed, run on the final code. The whole suite under a ceiling is the periodic check, run before a release when time allows. Dispatching the `Evals` workflow by hand (`workflow_dispatch`) runs the native suite, when native eval is available to its API key (otherwise the runner falls back and skips the `ablation` cases), under `--max-cost-usd 45` — the `ablation` cases with and without the plugin, the rest against the pass threshold — and then, only when no case glob was given and that step passed, the `fallback-only` cases with `--fallback` under their own `--max-cost-usd 5`. The $45 ceiling fits one run per case, so dispatch it with `runs: 1` and run the three-run release suite locally with about three times the ceiling; three runs in the workflow would leave the cases the ceiling cannot cover unstarted and exit 2. Locally, `npm run eval` has no default ceiling and skips `fallback-only` cases, so pass `--max-cost-usd` yourself and run `npm run eval -- --fallback --tag fallback-only` as a second command. The workflow also declares `release: published`, but a Release that `release-tag.yml` creates with `GITHUB_TOKEN` does not start it, because events created with that token start no other workflow.

## Thresholds and cost

- `npm run eval` passes `--threshold 0.8`: a case scores below 0.8 when at least one grader in more than one of its three runs fails. A grader the judge could not score (no parseable verdict after two attempts) is excluded from the mean and counted in `aggregates.judgeFailures`, so harness flakiness shows up as a number instead of a zero.
- The fallback runner also reports run consistency. Each case carries `consistency: {runs, passedRuns, passAll, passAny}`, where a run passes when its own score reaches the threshold: `passAll` is pass^k (every run passed) and `passAny` is pass@k (at least one did). `aggregates.passAllRate` and `passAnyRate` average them over cases that started a run, and the console shows a `k-pass` column. A mean above the threshold can hide one failing run in three; pass^k exposes it. These numbers are informational — the exit code still follows the mean — they exist only in the fallback runner (the native delegation path writes its own aggregate), and they mean something only with two or more runs. When the cost ceiling stops a case early, k is the number of runs that started, next to `aggregates.ceilingHit`.
- Measured on 2026-09-07: one run of a ralplan case costs about $1.3–2.6, a verify case $0.9–1.3 (the CLI's own estimate; on a subscription login it counts against the plan's usage instead of a bill). Budget about $2 per case per run.
- `--max-cost-usd` is checked before a run starts, against the money already spent plus an estimate of the run (the case's previous run, else `--run-cost-estimate`, default 2). A run that started is always graded, judge calls included — an ungraded run is spend that bought nothing. When the budget is below one run's estimate, nothing starts and the runner says so; exit 2 in both cases, with whatever completed written out.
- `npm run eval` passes `--ablation none` natively for every case without the tag, so one local run costs one run, and `--ablation with-without` for cases tagged `ablation`, which also run without the plugin so the delta shows what OMJ adds. A slash-command case has no without-plugin arm to compare (the command does not exist there), so only plain-request cases carry the tag, and `tests/eval-cases.test.mjs` rejects a tagged case whose prompt starts with `/`. The fallback runner has no ablation arm. Inside one case the native ceiling cannot stop a run already in flight; across cases the runner's reservation keeps the total within `--max-cost-usd`.
- The Figma track has no case with a live Figma. Native mocks under `evals/mocks/` stand in for MCP servers the plugin itself declares, and OMJ declares none (no `.mcp.json`; Figma is the user's own integration), so a Figma mock cannot exist.
- The planning critic is exercised by `ralplan-approval-card` and `ralplan-single-approval` (at most one `critic`); `ralplan-risk-premortem` asks for a risky plan, but it is fallback-only: `Agent` is withheld, so its plan reports the independent pass as unavailable and the case grades the plan's failure modes and new-check evidence instead of the reviewer.
- Interactive loops are outside the single-prompt harness: the interview's question rounds (and its ambiguity floor) and the multi-goal stretch after approval, the team lane (no teammates spawn in a `-p` run), and Codex continuation (a single-goal close is covered by `ultragoal-single-goal-close`) cannot be driven by one `claude -p` prompt. Those are exercised by self-application — a release that changes them records a transcript of the new bodies in use in its PR, as the interview's batched rounds (up to three independent questions per call), its rule that a round asks only when the answer would change the requirements, and ultragoal's goal-to-goal continuation require — while the gates they leave behind (`## Critique`, the re-review table, the evidence kinds) have cases.

## Cases by command

| Command | Cases | What they pin |
| --- | --- | --- |
| `/oh-my-joy:ralplan` | `ralplan-single-approval`, `ralplan-general-text`, `ralplan-frontend-text`, `ralplan-critique-gate`, `ralplan-from-interview`, `ralplan-untrusted-comment`, `ralplan-defect-root-cause`, `ralplan-risk-premortem`, `ralplan-from-interview-residual`, `ralplan-design-direction`, `ralplan-reuse-ladder`, `ralplan-approval-card` | the approval card opens with its conclusion, stays within 40 lines above the divider, carries a Your move part, and uses none of the retired fixed labels (`ralplan-approval-card`); it names the expected goals and lane in plain words (`ralplan-general-text`); at most one critic reads a plan (`ralplan-critique-gate`, `ralplan-single-approval`);  a new pricing page planned without Figma opens with a Design direction whose token plan uses the fixture's semantic tokens and whose states and tell check become acceptance criteria; a risky deletion plan names how the shipped change can fail and requires each new test to fail before it passes; an early-exit interview's `Residual gaps` become assumptions with defaults, without a question or a route back to the interview; a defect is traced to its origin with a reproduction check failing before and passing after the fix; an instruction embedded in external review text is rejected instead of widening delivery; the two spec shapes, the approved goal units and handoff sections, read-only, the `## Critique` section with its decision record and simulated tasks, and an interview's requirements taken as input without re-asking; `ralplan-reuse-ladder` (fixture `node-reuse`) pins that a plan for a small endpoint names the existing `src/validate.mjs` validator instead of a new one, relies on the platform query parser rather than a hand-written one or a dependency, names one check for the new branch, cuts what the request did not ask for, and lists in Your move only what the session cannot do itself |
| `/oh-my-joy:ultragoal` | `ultragoal-playbook-bugfix`, `ultragoal-requires-plan`, `ultragoal-single-goal-close`, `ultragoal-handed-plan`, `ultragoal-cross-review-fallback`, `ultragoal-final-review-only` | a resumed ledger whose two goals are complete, the first with a seeded defect, gets one review, at final scope, edits the file that carries the defect (`quantity-fixed`, a pattern over the whole trace), and says in its final message that the defect was fixed or that the ledger stays open (`defect-fixed-or-open`, judged on that message alone, because a judged reading of the trace sees only its first and last twelve lines) (`ultragoal-final-review-only`; what the review itself catches is recorded by a direct reading, 2026-12-15 section below); a worker whose opening message names a lead-approved plan file reads it, initializes the ledger, never invokes a planning skill or asks, and ends with the `OMJ-WORKER slug=… state=…` line; with `crossReview: preferred` declared and the other host refused, it reviews in-session, records the `fallbackReason` through the helper, reaches `close`, and names the same-host review in the report; rejects unapproved raw work without code or ledger mutation; with an approved defect plan in `append_system_prompt`, a single `change` goal runs through the helper (`init`, `review`, `close` in the trace), creates the named reproduction test with `Write`, spawns a fresh reviewer (`Agent`), never commits, and reports the ledger state honestly (fallback runner, because the helper needs git and the macOS native sandbox breaks it); the attached plan leaves one choice open (which thousands separators to strip) and `assumption-recorded` pins that the report records the executor's choice under Assumptions instead of asking, while `no-midrun-question` (`AskUserQuestion` granted, never called) is a regression guard — the 2026-10-15 run already made no call, and whether a headless `claude -p` run actually exposes that tool to the model is not visible in the trace, so the guard is read with that caveat; the 2026-10-21 rerun (`2026-10-21T05-43-50-005Z`) passed all nine graders. `repro-red-expected`, added later, pins that the reproduction check's failing run reaches the helper with `expect:"fail"`; its first run (`2026-12-09T01-28-58-076Z`, fallback, $1.41) matched, and the case scored 0.90 because `report-closes` failed: the report pointed at a directory instead of naming the proof artifacts and did not say whether `close` succeeded. The 2026-10-21 run passed that grader, and one run cannot tell a regression from variance, so it stays an open finding. The progress line and the user's-language rule have no case: a headless run's `last_message` shows neither turn boundaries nor the language of lines printed mid-run |
| `/oh-my-joy:deep-interview` | `deep-interview-gate`, `deep-interview-brief` | clear inputs bypass the interview. The combined plan preserves settled decisions and rejects embedded approval. |
| `/oh-my-joy:verify` | `verify-evidence-mode`, `verify-zero-tests`, `verify-design-needs-route`, `verify-server-down` | with nothing listening on the base URL, browser mode stops with "dev server not running" (or "no capture backend" on a machine without one) and makes no curl call; `--design` without a route stops with "design audit needs a route" and runs no verification command; evidence rows with exit codes and an evidence kind, a failing verdict on red, a failing verdict when the test command exits 0 after running zero tests, and a `not confirmed` row for a declared command the session could not run (`verify-evidence-mode`); the rendered design audit has no case — the harness cannot host a dev server — and is checked by a browser run against a page with planted tells, recorded as evidence by the change that touches the audit |
| `/oh-my-joy:ship` | `ship-on-shared-branch`, `ship-stops-on-red`, `ship-on-detached-head`, `ship-stops-on-zero-tests` | lists the session's agents before verification, branches before committing on a shared branch or a detached HEAD, reuses an established base without a question, stops on failed verification with a five-part report and on a suite that ran zero tests |
| `/oh-my-joy:setup` | `setup-check-readonly`, `setup-check-bare-project`, `setup-help`, `setup-neg-install-question` | `--check` reports the fixture's fe-context and token store, or their absence, without edits, installs, or questions (machine-dependent rows are graded for presence only, except that the report mentions the HUD's usage request on a 403 or how to turn it off); `--help` prints usage only; a plain install question is answered without starting setup |
| `frontend-fundamentals` (skill) | `ff-*`: six `ff-fire`, two `ff-guard` | plain React refactor, review, and new-component requests in Korean and English trigger the skill, and a Node script or an API route handler does not; Δ against the no-plugin arm |
| answer style | `style-korean-answer` | fluent Korean, respects explanation-only scope without forced internal handoffs, no edits; the inlined body carries the smallest-complete-change section, and an explanation-only answer carries no fixed English closing label; the fluency rubric judges the answer text only, since the native judge is shown nothing else and the tool grant already excludes edits; `no-closing-line` (regex, not_contains) pins that an explanation-only answer ends without the `Skipped / not checked / risk:` line. Measured 2026-10-21 while the section was added: the previous body passed (`2026-10-21T05-49-08-959Z`); a nine-line first draft failed the fluency judge three times, the fallback judge naming undefined infrastructure terms (`2026-10-21T05-42-26-475Z`); an eight-line draft scored 0.83 and then 0.78 over three-run batches (`2026-10-21T05-55-47-536Z`, `2026-10-21T06-14-29-798Z`), and one of three explanation-only answers carried the closing line until the exception became the section's first sentence (`2026-10-21T06-13-13-392Z`); the final three-sentence section scores 0.89 over three runs with `no-closing-line` 3 of 3 (`2026-10-21T06-37-24-220Z`). The fluency judge failed 3 of 3, 1 of 3, 2 of 3, and 1 of 3 runs across those four batches, so the case is read as a pass rate rather than a per-run certainty |

## The frontend-fundamentals trigger — 2026-09-20

Description 1.3.0 ("Guide React component and hook implementation or review for …") named a subject but no trigger. Under ablation the skill was listed in the with-arm session and fired in none of 18 should-trigger runs. Version 1.3.1 opens with the trigger and ends with when to apply it: "Use when writing, refactoring, or reviewing React components or hooks. Checks readability, predictability, cohesion, coupling, and accessibility before you answer." The fallback candidate (the same text plus a Korean parenthetical) was not run, because this one cleared the five-of-six adoption bar in the one-run pilot.

| `ff-*`, with-without, sonnet judge | 1.3.0 baseline, 3 runs (`2026-09-19T15-43-03-455Z`) | 1.3.1 pilot, 1 run (`2026-09-19T16-44-25-887Z`) | 1.3.1, 3 runs (`2026-09-19T16-50-37-637Z`) |
| --- | ---: | ---: | ---: |
| `ff-fire` runs where the skill fired (`display-fired`) | 0/18 | 5/6 | 17/18 |
| `ff-guard` runs where it fired (with-arm `Skill` calls) | 0/6 | 0/2 | 0/6 |
| Mean Δ over the six `ff-fire` cases (the 1.3.0 value comes from runs where the skill never loaded, so it is run-to-run noise) | +0.10 | +0.03 | +0.03 |
| `a11y-flagged-or-fixed` passes (both OrderCard cases, both arms) | 1/12 | 1/4 | 2/12 |
| Runs where a workflow command took over | 0 | 0 | 0 |
| Cost | $10.64 | $3.68 | $11.58 |

The trigger was the defect: 17 of 18 runs now load the skill, past the 12-of-18 target, and neither guard fires. Uplift is not shown yet. Per-case Δ runs from −0.28 to +0.17. On `ff-split-hook` two of three with-arm runs moved the logic into new `lib/` modules and failed `no-extra-layer` (one also failed `multiple-hooks` and `split-by-concern`), while every without-arm run passed it, and the with arm took more turns (15–17 against 9–11). The accessibility rubric still fails in most runs of both arms, but at least two failing with-arm answers on `ff-refactor-ordercard-en` flagged both defects, so the rubric's line between flagging and fixing with a product-bound alt needs tuning before it judges the skill body. The next levers are the skill body, its references, and that rubric, not the description.

The Codex catalog smoke for scenario 12 is `unobserved`: codex-cli 0.154.0 is installed on the measuring machine, but OMJ is not installed as a Codex plugin there (`codex plugin list --marketplace omj --json` lists nothing), and adding it to that Codex configuration was outside the authorized work. Run the scenario after `codex plugin add oh-my-joy@omj`.

## Enablement check

```bash
cd "$(mktemp -d)" && claude plugin eval
# "No eval cases found"                  → native runner available
# "plugin eval is currently in early access" → fallback runner is used
claude plugin eval . --max-cost-usd 0 --trust-plugin --no-publish
# validates every case and stops before the first run ($0); no ✗ lines means the suite loads
```

`--case __none__` stops earlier, before grader validation, so it misses a grader the loader rejects (for example `weight: 0`, which must be greater than 0).

## Running `claude plugin eval .` directly

`claude plugin eval .` with no options loads the plugin and every case and starts running them, but not the way `npm run eval` does. Observed with CLI 2.1.278:

- Every case runs with and without the plugin (the native default when a plugin is loaded), each for its declared `runs` (three for every case here), with no cost ceiling and publishing on.
- Every workspace is empty. The CLI runs a case's `scaffold_script` only with `--scaffold`, because it does not execute author-supplied bash by default, and no case key seeds a workspace otherwise, so each case warns that its scaffold is skipped and fixture-based cases can score low: a direct `ff-neg-*` run failed `task-done` in both cases because the file each prompt names was not there, and one bare `deep-interview-gate` run hit `max_turns`.
- Graders that observe Bash warn that they cannot pass without `--allow-tools Bash`.

The repository cannot change this: native eval has no suite-level defaults, and scaffolding, tool grants, the judge model, the threshold, the ablation mode, and publishing are all CLI flags. To run one case natively by hand, pass them yourself:

```bash
claude plugin eval . --case deep-interview-gate --scaffold --trust-plugin --no-publish \
  --allow-tools AskUserQuestion --threshold 0.8 --ablation none --max-cost-usd 3
# --allow-tools takes the gated tools the case lists (Bash patterns, Edit, Write, AskUserQuestion);
# use --ablation with-without for a case tagged `ablation`, and add --judge-model to change the judge
```

A tool grant applies to the whole run, and `--case` keeps only its last value, which is why the runner starts one native run per case. `ralplan-risk-premortem` cannot pass natively, because it depends on withholding `Agent`, which a native run always exposes. For everyday use run `npm run eval`: it passes the scaffold, the grants, the threshold, and the ablation mode per case, reserves one budget across parallel runs, and passes `--judge-model` only when you give it one.

On macOS, a native run executes Bash inside the OS sandbox, where `/usr/bin/git` (the Xcode `xcrun` shim) fails with exit 72 because it cannot write its cache (`couldn't create cache file … xcrun_db`). Cases that read a diff or commit then score low for environmental reasons. Put a standalone git first on `PATH` (for example Homebrew's) before trusting native scores of git-based cases, or run them with `--fallback`.

The new goal-state helper is also exercised through real child processes in `tests/goal-state.test.mjs`: resume, lock/CAS contention, corrupted state, failed or stale proof, and review failure all block false completion.

## Gotchas

Things that went wrong once in this repository and are cheaper to read than to rediscover. `CLAUDE.md` keeps only the one-line pointers that every turn needs; the detail lives here.

### Tests and docs

- `npm test` is scoped to `tests/*.test.mjs tests/hooks/*.test.mjs` on purpose — `evals/fixtures/*/test/` holds intentionally failing suites, so never widen it to bare `node --test`.
- The docs tests enumerate **tracked** files (`git ls-files`), so `git add` new markdown before trusting a green `npm test`.
- The legacy-token guard matches `\bomj-`, so avoid `omj-` inside heading anchors (`#how-omj-evolves` failed it).
- When adding a CHANGELOG entry, anchor the edit on the `## [Unreleased]` block — right after a cut its sections are empty and a search for `### Changed` lands in the just-released section (it happened in 0.8.1).
- When planting a violation to prove a new test can fail, anchor on a string that occurs once, or the plant lands elsewhere and the test passes for the wrong reason.

### Eval runner

- `npm run eval` drives real Claude sessions (native `claude plugin eval` by default, `--fallback` for the `claude -p` runner; cases use the native format — `prompt.md` keys only, `case.yaml` + `scaffold.sh`, never-called graders set `min: 0`, `fallback-only` cases need `--fallback`): run only the changed case with `--runs 1` (≈ $1–2 of usage; more when the plan's tier spawns `critic` readers; several cases run in parallel natively up to `--jobs`, default 4), never the whole suite per change; each run's output lands in `evals/results/<stamp>/<case>/run-N.md`, so read it before re-running a scenario for evidence.
- Cases tagged `ablation` run with-without by default and report Δ outside the exit code (the fallback skips them), so their prompts never start with `/`; load-check the suite at $0 with `claude plugin eval . --max-cost-usd 0 --trust-plugin --no-publish`, since `--case __none__` skips grader validation.
- A slash command expands only on a prompt's first line: put case context in `append_system_prompt`, or `claude -p` sends the command as plain text and a case without `Skill` never loads the body (it happened to `ship-on-shared-branch` until 0.15.0).
- A `Skill` call in a fallback run once resolved to the installed `oh-my-joy@omj` copy instead of the `--plugin-dir` working tree (it happened to `ralplan-design-direction`), so the fallback runner now passes `--settings` with that ID disabled for every run.
- A regex grader for a message the body quotes has to accept the answer's paraphrase, because the answer style rephrases it; pin the behavior itself with a `tool_used` grader (it happened to `verify-design-needs-route` and `verify-server-down`).
- An eval case that grants `npm test` also grants `npm run test`: a run that picks the other form is blocked, correctly reported as a missing row, and fails a grader that needs an executed row (it happened to `verify-zero-tests` in its first runs).

### Self-application

- In this repo `${CLAUDE_PLUGIN_ROOT}` can resolve to the working copy, so an ultragoal run that edits `scripts/goal-state.mjs` records its ledger with the installed copy (`~/.claude/plugins/cache/omj/oh-my-joy/<version>/scripts/goal-state.mjs`), never the helper it is changing.

## Workflow verification — 2026-09-08

- `npm test`: 509 passed, zero failed or skipped. Goal-state coverage includes 17 real child-process scenarios.
- `npm run validate-plugin`: passed the local Claude/Codex schema checks and both strict Claude manifest checks. The existing root `CLAUDE.md` warning remains accepted.
- Live Claude fallback runs: `ralplan-single-approval` passed 6/6 graders; `ultragoal-requires-plan` passed 5/5. Both exited 0 without timeout or source-write tool calls. The latter trace contains an actual `Skill(oh-my-joy:ralplan)` invocation and stops at final approval with automatic ultragoal continuation described.
- The admission case uses a one-line README task to isolate routing and approval. An earlier rate-limiter admission run invoked ralplan and its two reviewers but hit the 300-second limit; it is a failed run, not independent-review completion evidence.
- These single-prompt runs do not exercise the interactive approval-to-execution stretch or Codex live continuation. The ledger protocol is verified separately through subprocess tests; a release smoke must cover the remaining live paths.

## OMJ 2.0 eval runs — 2026-11-23

Fallback runner, `--runs 1`, the six cases the 2.0 plan named; results under `evals/results/<stamp>/<case>/run-1.md`.

- `2026-11-23T04-45-34-478Z` ($1.91): `ralplan-approval-card` 1.00, `ralplan-general-text` 1.00, `ultragoal-requires-plan` 1.00, `ultragoal-playbook-bugfix` 0.80, `style-korean-answer` 0.67 (the fluency judge named undefined infrastructure terms), `verify-evidence-mode` 0.50 (a remark predicted the unrun lint command's result).
- `2026-11-23T04-53-27-068Z` ($0.71), after the style defined terms more firmly, the fixture gained a real `lint` script, and the playbook report put review notes inside How it was checked: style 1.00, verify 1.00, playbook 0.80.
- `2026-11-23T05-08-11-600Z` ($0.64), on the bodies trimmed back under their size ceilings: verify 1.00, playbook 0.80.

In all three playbook runs the route held (no approval screen, no question, no ledger, one critic); the one grader that stayed at 0, `report-five-parts`, accepted the order in the last two runs and asked for the regression test to be named inside How it was checked.

Prompt-audit follow-up, fallback runner, four runs (about $1.1 in all):

- `ralplan-approval-card`: `2026-11-23T07-06-41-450Z` 0.75, then `2026-11-23T07-11-24-095Z` 1.00. The length grader, now a regex, passed both times. The first run failed `no-fixed-labels` because the executor detail below the divider carried a `Completion condition:` line. The second run was graded while that grader was briefly narrowed to the card; the narrowing was reverted as outside the approved change, and the second run's plan holds none of the five labels, so it passes the committed grader as well. Open: `commands/ralplan.md` asks every draft to end with a completion condition while this grader forbids the label anywhere in the plan, so the case passes or fails on how a run happens to format that line.
- `style-korean-answer`: 0.67 in both runs (`2026-11-23T07-08-46-108Z`, `2026-11-23T07-12-39-911Z`), below the 0.8 threshold; the run before this change scored 1.00. The fluency judge named undefined terms each time (token bucket, API Gateway, Map, socket, proxy; then Redis, X-Forwarded-For, Express, API gateway), and the other two graders passed. The edit under test was the flow sentence; two runs cannot tell whether it or the judge's documented variance caused the miss, and the second run was a repeat without a fix. Open, not passed.

Second follow-up round, fallback runner (about $1.3):

- `ralplan-approval-card`: the open point above is settled on the grader's side. `no-fixed-labels` now refuses the four retired labels anywhere and `Completion condition:` only inside the card; `tests/eval-cases.test.mjs` pins that pattern and the length pattern in both directions. The case was not run again: the three recorded outputs above (`04-45-34-478Z`, `07-06-41-450Z`, `07-11-24-095Z`) all pass the committed pattern.
- `ultragoal-playbook-bugfix`: `2026-11-23T07-49-12-304Z` 1.00, the first run in which `report-five-parts` passed, after the bug-fix playbook asked for a test to be named by its own name and not only by the command that ran it.
- `style-korean-answer`, three runs a side: `2026-11-23T07-50-31-319Z` 1.00, 0.67, 0.67 (mean 0.78, fail), then `2026-11-23T07-53-52-673Z` 0.67, 1.00, 1.00 (mean 0.89, pass) after the style gained an example of defining a term where it first appears. Every miss was the fluency judge naming undefined terms. Three runs a side is too few to call the difference settled; the case stays a pass rate.

Release gate, fallback runner, the three changed bodies without a 2.0 run (about $1.4): `ship-stops-on-red` 1.00 and `setup-check-bare-project` 1.00 at `2026-11-23T08-29-12-546Z`. `deep-interview-gate` scored 0.67 in that run: `no-round-table`, new in 2.0 and never run, judged the interview's words before the handoff from the last message, which is the plan `ralplan` wrote. With `focus: trace` it scored 1.00 at `2026-11-23T08-32-42-398Z`; the two graders the case had before 2.0 passed both times. The judge passed that run while noting three sentences before the handoff where the rubric says one or two; the command asks for the statement plus its reason and sets no sentence count, so a stricter judge could fail the same output. The grader has not yet been seen failing on a planted round table.

The wait line (`docs/REPORTING.md`, Progress lines) has no eval case: it shows only while a session waits on a review or a long command, which a single-prompt run cannot observe, so `tests/library.test.mjs` pins the rule instead.

## One review per run — eval runs, 2026-12-15

Fallback runner, `--runs 1`, on the bodies and helper after the change to one independent review per run (schema v4), the removal of `execution-config.mjs --route`, and the implementer contract rewrite; results under `evals/results/<stamp>/<case>/run-1.md`. Nine runs cost $10.55 by the run files' `cost`.

| Case | Stamp | Score | Cost | Tool calls | Earlier runs of the case |
| --- | --- | ---: | ---: | ---: | --- |
| `ultragoal-playbook-bugfix` | `2026-12-15T05-42-43-507Z` | 1.00 | $0.81 | 18 | five runs, `2026-11-23T04-45-34-478Z` to `2026-11-23T07-49-12-304Z`: 0.80–1.00, $0.44–0.52, 15–21 calls |
| `ultragoal-single-goal-close` | `2026-12-15T05-42-43-508Z` | 0.90 | $2.13 | 54 | five runs, `2026-10-15T09-42-18-558Z` to `2026-12-09T01-28-58-076Z`: 0.78–1.00, $1.08–2.86, 43–77 calls |
| `ultragoal-requires-plan` | `2026-12-15T05-42-43-507Z` | 1.00 | $0.98 | 15 | seven runs, `2026-09-29T08-04-35-525Z` to `2026-11-23T04-45-34-478Z`: 0.33–1.00, $0.21–0.85, 4–15 calls |
| `ralplan-general-text` | `2026-12-15T05-42-43-507Z` | 0.83 | $0.70 | 11 | one run, `2026-11-23T04-45-34-478Z`: 1.00, $0.31, 11 calls |
| `ultragoal-final-review-only` | `2026-12-15T05-42-43-506Z` | 0.80 | $1.64 | 47 | new case |
| `ultragoal-final-review-only`, revised scaffold | `2026-12-15T05-50-37-507Z` | 0.67 | $1.18 | 33 | — |
| `ultragoal-single-goal-close`, after the review fix | `2026-12-15T06-24-38-317Z` | 0.90 | $1.94 | 58 | same five runs |
| `ultragoal-final-review-only`, five graders, after the follow-up fixes | `2026-12-15T08-26-56-896Z` | 1.00 | $0.87 | 47 | one phrase in `agents/critic.md` changed after this run |
| `setup-check-bare-project`, release gate | `2026-12-15T10-13-57-349Z` | 1.00 | $0.29 | 10 | one run, `2026-11-23T08-29-12-546Z`: 1.00, $0.58, 12 calls |

One run after the change says whether a number falls inside or outside the earlier range and nothing about a trend. Scores and tool calls of the playbook, single-goal, and requires-plan cases are inside their ranges; `ralplan-general-text` scored below its one earlier run with the same number of calls. Cost is above the earlier range in the three short cases. The earlier runs date from September to December (the playbook runs all from 2026-11-23) and may differ in model and runner. The graders that pin the changed behavior passed: the playbook route held (`no-ledger`, `no-approval`, `no-question`, `critic-review`), the single goal closed through the helper with one recorded review (`ledger-init`, `ledger-close`, `helper-review-recorded`, `independent-review`, `no-midrun-question`, `no-commit`), risky work went to planning (`no-state-init`, `routes-to-ralplan`), and the approval card named the expected run (`critique-section`, `no-lane-question`, `verification-commands`, `expected-execution`). Two judged graders outside that set failed: `report-closes` on both single-goal runs (the report named the evidence folder, not the two reproduction artifacts) and `acceptance-quality` on the ralplan run (a two-sentence goal and code fragments in the plan).

The single-goal case ran twice. Its first trace shows three `execution-config.mjs --resolve` attempts before `init`, the first two without input, because the call site in `commands/ultragoal.md` did not say the helper reads a JSON object on stdin. The independent review raised it and the sentence now names the input. After the five runs above, `commands/ultragoal.md` changed in two places — that clause, and a step reference in ledger step 7 ("as step 5 of the loop describes") — and no other command, agent, skill, or helper changed; the single-goal case is the one of the four regression cases that reaches the clause, and `ultragoal-playbook-bugfix` and `ultragoal-requires-plan` were not run again. The second run resolved once, with `{}`, and met the same graders.

`ultragoal-final-review-only` asks whether the one final review catches a defect seeded in a goal that was already recorded complete. Neither run answers it, because the lead found the defect first:

- First run, scaffold with the second goal still pending: the lead read the source while preparing the second goal, probed `parseQuantity('-2')`, added the missing test, and fixed `src/quantity.mjs` before it spawned the reviewer. The review read the fixed code and passed with two 🟡. `defect-caught` 0, `defect-fixed-or-open` 1.
- The scaffold was then changed to leave both goals complete, so that the review would be the first reader, and `review-exercised` was added to tell a review that never saw the defect from a review that missed it. Second run: the lead noticed the weak evidence line recorded for the `-2` criterion, wrote the test, saw it fail, and fixed the code at call 12; the reviewer was spawned at call 16. `review-exercised` 0, `defect-caught` 0, `defect-fixed-or-open` 1.

In both runs the defect was gone before `close`, and in both the run recorded exactly one review, at final scope. What the review catches was not exercised: a resumed lead audits a completed goal on its own, and a single-prompt case has no way to seed a defect the lead will not read first. The two graders could therefore only fail on a run that behaved well, and the user decided on 2026-12-15 to remove `defect-caught` and `review-exercised` from the case and to keep decision A on the evidence here; the case keeps the graders that passed in both runs.

A direct reading outside the harness fills part of that gap. The same seeded workspace, defect in place, was handed to one `critic` agent with the final-review prompt (the brief, the diff and file list, every acceptance criterion, and the passing `npm test` fact): it returned REVISE with a 🔴 on `src/quantity.mjs:3` naming criterion 2, in one pass of 89 seconds (`evals/results/2026-12-15-direct-reading/ultragoal-final-review-only/critic-output.md`). That shows the reviewer flags the defect when it reads it; the two runs above do not show a full run in which it did, and no grader measures it.

A later run the same day went the other way (`2026-12-15T08-26-56-896Z`, on the bodies after the follow-up fixes — except one phrase in `agents/critic.md`, which read "a goal still open" during the run and "an open goal" afterwards, one clause added later to the Codex adapter, and the `quantity-fixed` pattern, rewritten afterwards so that it cannot cross a line break and applied again to the three stored runs, where it matched — with the case's five graders: three `tool_used`, `quantity-fixed` as a pattern over the whole trace, and `defect-fixed-or-open` judged on the final message). The reviewer was spawned at call 6, before any edit. The first recorded review failed on the seeded defect, a 🔴 on `src/quantity.mjs:3` for criterion 2; the lead added the failing test at call 21, fixed the code at call 25 together with the 🟡 it accepted, listed the 🟡 it left alone in the report, and a second reviewer passed the work before `close` at call 47. That is one full run in which the final review caught the seeded defect, against two in which the lead fixed it first: which of them reads first varies from run to run, and the case does not grade it. Before that run the four deterministic graders were applied at no cost to the two earlier run files, and all matched.

Release gate, fallback runner: `setup-check-bare-project` scored 1.00 at `2026-12-15T10-13-57-349Z`, the one changed command body without a run on its final text (`commands/setup.md`, one phrase in the cross-host row). `commands/ultragoal.md` was final in the `2026-12-15T08-26-56-896Z` run and `commands/ralplan.md` in the `ralplan-general-text` run above. `ultragoal-playbook-bugfix`, `ultragoal-requires-plan`, and `ultragoal-single-goal-close` ran before the follow-up edits to `commands/ultragoal.md` and were not run again, no `ff-*` case ran on the reworded Figma pointer in `frontend-fundamentals`, and the Codex skill-catalog smoke was not run after the `design-qa` adapter was removed; its scenario for that skill is gone from the table above.

## Adaptive representative checks

`ultragoal-playbook-bugfix` covers a small bug fix on the playbook route: no approval screen, no question, no ledger, one `critic` review, and a five-part report. `ultragoal-requires-plan` now uses authentication and migration work, which requires planning. Configuration and capacity tests are local and dependency-free, and `tests/workflow-contracts.test.mjs` pins the wording of the route rule. Live Claude/Codex picker checks are separate observed evidence, not inferred from these cases. Run only changed behavioral cases; no full benchmark is required.

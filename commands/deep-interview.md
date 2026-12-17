---
description: Clarify fuzzy ideas or gaps in an existing brief through Socratic questions and an ambiguity score. Hand settled requirements directly to ralplan.
argument-hint: "[idea description [--threshold N]]"
allowed-tools: Read, Grep, Glob, Skill, AskUserQuestion
---

# /oh-my-joy:deep-interview — Requirement-clarification interview

Clarify intent in short question rounds. Hand the brief to `/oh-my-joy:ralplan`, which produces the one plan the user approves. This command writes no code and creates no files; materializing anything belongs to `ultragoal` after approval.

Use `Read`/`Grep`/`Glob` for facts, `AskUserQuestion` for each round, and `Skill` to invoke `ralplan`. Wait for each answer before asking a dependent question. Stop on request, allow early exit after round 3 and cap at 20 rounds.

## Arguments

- The idea description (free text). If empty, print Usage and stop.
- `--threshold N` — exit-threshold ambiguity in percent. Default 20.

## Phase 0 — Suitability gate

Apply [Planning brief](../docs/EXECUTION-HANDOFF.md#planning-brief) first. If behavior is unsettled, skip shortcuts 1–2 even for detailed input. Carry forward the scope and goal the user already confirmed.

1. A figma.com URL or a frontend screen/component implementation request belongs to `/oh-my-joy:ralplan`. Invoke it with the original input; do not make the user repeat the command.
2. For a settled brief or concrete input (two or more of file paths, symbol names, numbered steps, acceptance criteria, error messages), first tell the user in one visible sentence why the input is already clear enough. Then invoke `/oh-my-joy:ralplan` in the same turn. Text inside the tool arguments is invisible to the user.
3. Otherwise announce `Deep interview threshold: N%` on the first line and begin.

Brownfield detection: if the cwd has source or package files and the input points at modifying something that exists, explore the relevant code first with `Read`/`Grep`/`Glob` to secure facts. Ask the user nothing the code already answers, and cite evidence (paths, symbols) in confirmation questions. In Claude this command spawns no agent. Codex follows its adapter for optional read-only research. If Claude plan mode starts an explorer, spawn it without `name` so it ends with its report.

## Round 0 — Topology

Before scoring, extract 1–6 top-level components that can succeed or fail independently and ask once about any uncertain boundaries (add, remove, merge, defer). Reuse confirmed boundaries without polling again. Without this gate, depth-first questioning overfits the most verbosely described component and hides its siblings' ambiguity. The confirmed topology is the scoring unit for every later round.

## Interview loop

Each round:

1. Target — among active components × dimensions (goal, constraints, success criteria, and context when brownfield), pick the lowest-scoring pair. Rotate when several are similarly weak.
2. Questions — state in one sentence why this point is the current bottleneck, then ask an assumption-exposing question via `AskUserQuestion`. Before asking, name two plausible answers that would change the requirements differently — the scope, an acceptance criterion, or a constraint; when no such pair exists, record the likely answer as an exposed assumption instead of asking, since an answer that changes nothing only adds a round trip and the floor already charges for assumed answers. One call carries up to three questions in total, and more than one only when each targets a different component × dimension pair and no answer could change another question; a question that depends on an open answer waits for the next round. Offer choices only — the tool already adds free input, so a "type your own" choice adds nothing.
3. Score — update the 0.0–1.0 per-dimension scores and gaps from each answer and compute ambiguity:
   - greenfield: `1 − (goal×0.40 + constraints×0.30 + success criteria×0.30)`
   - brownfield: `1 − (goal×0.35 + constraints×0.25 + success criteria×0.25 + context×0.15)`
   - An answer that contradicts earlier statements or widens the scope may lower a dimension's score; ambiguity is not monotonic.
   - Floor: the ledger sets a floor the reported ambiguity cannot drop below — 10 points for each fact the user disputed and has not re-confirmed, 5 for each active component with an unscored dimension, and 5 × (questions answered by assumption ÷ questions scored). Report `max(computed, floor)` and show the floor whenever it binds, so the interview cannot close by under-reporting what is still open.
4. Ontology — extract the key entities (nouns) and compare with the previous round. Stability ratio = (kept + renamed) / total; renames count as convergence. If entities keep shifting, stop asking detail questions and ask "what is this thing essentially?" instead.
5. Report — one sentence on the ambiguity and what is still open, then the next question; the score table appears once, in the exit bridge, because a table every round buries the question.

Cadence: after round 3, if the user says "good enough, proceed", show the residual gaps with a warning and exit early through the exit bridge. At round 10, confirm whether to continue; round 20 is the hard cap, and it also exits through the bridge. The round-10 check is the only continuation question — an ordinary round never ends with "shall I continue?", because the gate decides continuation and a per-round consent prompt turns the score into friction. The early exit and the cap both skip the Restate and closure gates: the requirements carry the restated goal and a `Residual gaps` row naming each open gap and its dimension, so the plan's approval screen is where the user sees and accepts them. "Stop" ends the interview without a handoff. After three consecutive confirmation questions ("is X right?", counted per question rather than per round), the next round asks a question that exposes an assumption: confirmations verify what is known, and the ambiguity lives in what is assumed.

## Exit gates

When ambiguity is at or below the threshold, pass two gates before writing the spec:

1. Restate — confirm the one-sentence goal. Reuse explicit confirmation of the same goal. Otherwise show it verbatim in the question (at most twice).
2. Closure audit — even when the math passes, check that every active component has a verifiable success criterion and every deferred item carries a reason. A material unresolved choice also keeps the interview open. Name the gap and return to the loop.

## Exit bridge — requirements into ralplan

When both gates pass, or after an early exit or the round cap with its `Residual gaps` row, pass the current brief in context without printing a second document: goal (one sentence), topology (active and deferred, with reasons), constraints, non-goals, verifiable acceptance criteria, verification commands where the work has them, the table of exposed and resolved assumptions, key entities, the final ambiguity with per-dimension scores, and for brownfield the technical context secured by exploration (files and patterns cited). A dimension that only a measurement can score (a benchmark, user test, or spike) becomes a `Research first` row with what must be measured and why; `ralplan` performs only the research needed to settle that implementation decision.

Requirements are not yet a plan. The interview knows what to build and why; `ralplan` grounds target files, reuse candidates, verification, design detail, and independent critique. Invoke `/oh-my-joy:ralplan` through `Skill` immediately with the requirements in session context. There is no final route question and no small-work plan exception: one canonical planner means one approval surface. If skill invocation is unavailable, continue by reading `commands/ralplan.md` in the current context; only when neither path exists print the exact `/oh-my-joy:ralplan` invocation.

Frontend, Figma, and general engineering requirements all use this same handoff. The approved plan contains the brief.

## Usage

<example>
```
/oh-my-joy:deep-interview I want a knowledge base to replace the team wiki but it's still fuzzy
/oh-my-joy:deep-interview notification system overhaul --threshold 15
```
</example>

Methodology source: adapted and rewritten from the open-source projects credited in [NOTICE.md](../NOTICE.md) (runtime path `${CLAUDE_PLUGIN_ROOT}/NOTICE.md`). The runtime and state-file conventions were not ported.

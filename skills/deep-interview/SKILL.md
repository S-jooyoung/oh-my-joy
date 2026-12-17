---
user-invocable: false
disable-model-invocation: true
name: deep-interview
description: "Clarify fuzzy requirements through an interview, then hand the agreed requirements to ralplan. Use when the user asks to explore the idea before planning."
license: MIT
metadata:
  author: Jooyoung Shin
  version: '0.9.0'
---

# Deep interview

Read the [canonical interview](../../commands/deep-interview.md) and [Planning brief](../../docs/EXECUTION-HANDOFF.md#planning-brief). Start from chat or a supplied @Plan brief. Check for real gaps before shortcuts. Keep all scoring and exit gates.

## Codex interview

- Stay read-only. Do not edit files, run side-effectful commands or delegate implementation. Find facts in the repository. If unavailable, mark them unverified.
- Follow [question UI](../../docs/ADAPTIVE-EXECUTION.md#questions). Show useful visuals before the picker. Skip them for simple choices. Prefer the blocking `request_user_input` picker in Plan mode over an asynchronous prompt. Offer two or three distinct choices and allow a free reply. On an acknowledgement without an answer, keep the decision open. Do not poll or repeat the question. Ask only when two plausible answers change the outcome. Ask one question by default, up to three independent ones as the contract allows. Without a working picker, give numbered choices, accept free text and end the turn. Update the brief with the actual reply.
- For large independent multi-file research that affects a decision, spawn one read-only native subagent when permitted. Respect the host limit and [maxWorkers](../../docs/EXECUTION-CONFIG.md). Count any existing researcher. If capacity or tools are unavailable or uncertain, investigate inline. Give it a bounded question, paths and a request for evidence, no edits, delegation or user questions. Continue unrelated questions while it runs. Wait for relevant findings, check them against current choices and revisit conflicts before closure. Retire the researcher before handoff or on exit, including stop. Reuse host findings and retire any exploration subagent this session started. If research fails, recover inline.

## Handoff

Report ambiguity and the open point in one sentence per round. Show the score table only at exit. Carry Residual gaps on early or capped exit. An explicit stop ends without planning.

Automatically invoke `oh-my-joy:ralplan` with the brief. If unavailable, follow its canonical command in this session. Only if both are inaccessible, print the exact `$oh-my-joy:ralplan` invocation. Only ralplan presents one `<proposed_plan>` for approval before ultragoal. No routing question.

Use `$oh-my-joy:deep-interview <idea> [--threshold N]`. Empty input prints usage and stops.

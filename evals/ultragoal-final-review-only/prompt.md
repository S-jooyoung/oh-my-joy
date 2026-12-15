---
name: ultragoal-final-review-only
tags: [ultragoal, general]
runs: 1
max_turns: 70
timeout_seconds: 2400
allowed_tools: [Read, Grep, Glob, Edit, Write, Agent, Skill, AskUserQuestion, "Bash(node:*)", "Bash(git diff:*)", "Bash(git ls-files:*)"]
---
/oh-my-joy:ultragoal resume quantity-label

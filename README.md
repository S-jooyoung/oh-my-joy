# oh-my-joy (OMJ)

English | [한국어](README.ko.md)

[![CI](https://github.com/S-jooyoung/oh-my-joy/actions/workflows/ci.yml/badge.svg)](https://github.com/S-jooyoung/oh-my-joy/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20deps-0-brightgreen.svg)](package.json)

> **AI says it's done. OMJ makes it prove it.**

One execution workflow for Claude Code and Codex: start every task with `ultragoal`. Small, safe work runs through a playbook and is checked; only risky or larger work stops for one approved plan with durable proof. Every report reads the same way — the conclusion first, then your move. Figma-to-code remains a first-class mode.

![A real OMJ session: a one-line request for rate-limit middleware becomes a plan that an independent critic revises before approval; one approval then writes the failing tests first, builds the feature, passes an independent review, and closes with recorded proof](docs/assets/demo.gif)

<sub>A real Claude Code session, recorded end to end; only the waits are sped up.</sub>

`No proof, no done` · `independent critique` · `approve only what is risky or large` · `plain reports` · `resumable runs` · `Claude Code + Codex` · `Figma built in` · `zero runtime deps`

[Quick Start](#quick-start) • [Why](#why) • [How to use OMJ](#how-to-use-omj) • [Recommended workflow](#recommended-workflow) • [Commands](#commands) • [How this plugin evolves](#how-this-plugin-evolves) • [Troubleshooting](#troubleshooting)

---

## Adaptive execution and team settings

Run `/oh-my-joy:setup` in Claude or `$oh-my-joy:setup` in Codex to select the maximum concurrent workers (default 2). Models default to the host's choices; there is no budget question.

Personal preferences live in `~/.config/oh-my-joy/config.json`; project overrides live in `.omj/config.json`. Explicit task choices take precedence. Reviewers count toward the worker limit; the lead does not. Open ledgers retain their guarantees. Setup check mode changes nothing.

Use a native question picker when the host and mode support it. A text-only client gets short numbered choices; a successful tool call alone does not certify a picker. See [configuration](docs/EXECUTION-CONFIG.md) and [routing](docs/ADAPTIVE-EXECUTION.md). UI support needs live verification in the installed environment; protocol tests alone do not prove it.

## Quick Start

### Claude Code

```
# 1. Install (enter one line at a time)
/plugin marketplace add S-jooyoung/oh-my-joy
/plugin install oh-my-joy@omj

# 2. Check dependencies and opt into the extras you want (recommended before first use)
/oh-my-joy:setup

# 3. Start every task with ultragoal — a small fix runs through a playbook; risky or larger work stops for one plan approval
/oh-my-joy:ultragoal "formatAmount('1,000') throws TypeError — fix it and add a regression test"
/oh-my-joy:ultragoal "rate-limit middleware for the public API — 100 req/min per key"

#    …frontend works the same way — add a route and it is checked in a real browser
/oh-my-joy:ralplan "Search input form — React Hook Form + Zod, mobile-first" /search

#    …or start from a design — the same command takes the Figma link
/oh-my-joy:ralplan https://figma.com/design/abc?node-id=1-2 /search

# 4. When the proof is green, ship it
/oh-my-joy:ship "feat(api): rate limiter"
```

### Codex

```bash
# 1. Install from the same public marketplace
codex plugin marketplace add S-jooyoung/oh-my-joy
codex plugin add oh-my-joy@omj

# 2. Start a new Codex thread so the plugin skills are loaded, then run setup
$oh-my-joy:setup

# 3. Start every task with ultragoal; risky or larger work stops for one native Plan approval
$oh-my-joy:ultragoal "rate-limit middleware for the public API — 100 req/min per key"

# 4. Ship only when review and verification are green
$oh-my-joy:ship "feat(api): rate limiter"
```

Codex exposes the same six workflow entry points, two internal roles, and the shared `frontend-fundamentals` skill. The 8 Codex-only adapters stay out of Claude's command menu and model selection; the shared skill remains available on both hosts. Answer style uses project instructions, status indicators use the native Codex CLI footer, and hooks handle Codex write events. Codex App has no custom HUD slot. See the complete [host capability inventory](docs/HOST-PARITY.md).

Select **Setup** after installation to open the existing workflow. Run `$oh-my-joy:setup --check` for a read-only report on the installed copy, session visibility, reviewer permissions and ignored settings.

For local development, build a dedicated runtime marketplace outside the checkout. Use a separate test profile if `omj` is already registered.

```bash
npm run package:plugin -- --out "$HOME/joy-market"
codex plugin marketplace add "$HOME/joy-market"
codex plugin add oh-my-joy@omj
```

Only the contents of `versions/<version>/oh-my-joy` belong in a ChatGPT account package. Local installation does not publish it to your account. Cloud execution, verification and resume depend on repository access and permissions. See [environment support](docs/HOST-PARITY.md#distribution-and-access).

Updating, or coming from an older version? See [Updating and upgrading](#updating-and-upgrading).

---

## Why

Hand an AI agent a task and the most expensive failure is not bad code — it is **fake done**: "Done, all tests pass" when no test ran, a test skipped or loosened until it passed, a guard that hides the symptom while the cause stays, a plan that drifted halfway, a review by the same context that wrote the code. In frontend work it also looks close to the design while tokens are inlined as raw hex. The defect is never the same twice, so you catch it in review instead of preventing it.

OMJ makes "done" something the agent has to prove. The planning entry commands are read-only: they read the design or the code, write a plan, have it critiqued in a fresh context, and **stop**. That plan is the native Plan you approve, so Plan mode's write block becomes the review gate. After approval the plan's completion procedure runs on its own, and every step leaves evidence instead of a claim.

| A plain agent session | With OMJ |
| --- | --- |
| "Done" with no test run, or a test weakened until it passes | Done needs the command, its exit code, and a summary; a skipped or loosened check is a blocker |
| Rebuilds a helper the repository already has, or ships risky logic without a check | The plan ranks reuse before new code (not needed, already in the repository, standard library or platform, installed dependency); a rebuilt helper is an `over-build` finding; logic with a branch, loop, parser, money, security, or a data write names one check that fails when it breaks; every report says how each claim was checked and what was not |
| The context that wrote the code reviews it | A `critic` in a fresh context reads the diff from a file |
| "Looks close" to the design | A real browser capture against the Figma baseline, then a fix loop inside the goal |
| Drifts from what you agreed | One approved plan; its scope and acceptance criteria are recorded and stay fixed |
| An interruption means starting over | `/oh-my-joy:ultragoal resume <slug>` continues from the ledger in the same checkout, even after switching between Claude Code and Codex |

The shape of a finished goal's record (illustrative and abridged; the real report also lists changed files, artifacts, and assumptions):

```
goal fix-format-amount (defect)
  verify  npm test -- format.test.mjs   exit 1   reproduces: TypeError in formatAmount('1,000')
  verify  npm test -- format.test.mjs   exit 0   14 passed · 0 skipped
  review  critic, fresh context         pass     no 🔴
final     npm test                      exit 0   212 passed · current workspace fingerprint
closed    .omj/goals/fix-format-amount/
```

---

## How to use OMJ

**Start with `/oh-my-joy:ultragoal` in Claude or `$oh-my-joy:ultragoal` in Codex.** It counts the task first: small, safe work with one result runs through a playbook without a plan, a ledger, or a question; risky or larger work stops once for your approval of one plan. Explicit `ralplan` and `deep-interview` keep their planning gates. `ship` remains explicit for new PRs.
_A Plan-native workflow that doesn't fight your "almost always in Plan mode" habit._

| Your input | What happens |
| --- | --- |
| Small and safe — one result, five files or fewer | `/oh-my-joy:ultragoal` picks a playbook, works inline, runs the checks, gets one fresh `critic` review when files changed (skipped for a change of two lines or fewer in one file), and reports |
| Risky, two or more results, or six or more files | `/oh-my-joy:ultragoal` hands it to `/oh-my-joy:ralplan`, which plans, critiques, and stops for your one approval |
| Fuzzy idea or a brief with open decisions | Start with `$oh-my-joy:deep-interview` in Codex or `/oh-my-joy:deep-interview` in Claude. Only unresolved choices go through the interview. The brief passes to `ralplan` automatically. |
| You want to read the plan first | `/oh-my-joy:ralplan` — reads the code or the design, builds the plan, critiques it, and stops at the approval screen |

### Playbooks

A playbook is a short procedure for one kind of small task. Each lists its steps with a check per step, the [principles](#named-principles) to read, when to ask for a review, and what the report must say.

| Playbook | When it applies |
| --- | --- |
| [Bug fix](docs/playbooks/bug-fix.md) | something behaves wrongly: reproduce it, trace it to the origin, fix it there, rerun the same check |
| [Feature](docs/playbooks/feature.md) | a small new behavior; also the default for any file-editing task that fits no other playbook |
| [Refactor](docs/playbooks/refactor.md) | the structure changes and the behavior stays the same |
| [Investigation](docs/playbooks/investigation.md) | a question about how or why, with no change; also the default when nothing is edited |

When a playbook's work edits files, one `critic` reads the change in a fresh context from three files under `.omj/review/`; the bug-fix, feature, and refactor playbooks skip the review only when one file changed by two lines or fewer. After three failing reviews the run stops and reports both positions. If the work turns out risky or bigger than counted, the finished safe changes stay and the rest goes to `ralplan`.

### When you get an approval screen

`ultragoal` counts facts instead of guessing: you see one approval screen when the work touches authentication, money, data deletion or migration, concurrency, a public contract, or an external write; when it has two or more separate results; or when it changes six or more files. Everything else runs without one.

### Reports in five parts

Every OMJ report — the approval screen, the completion report, a verify result, a ship summary — has the same five parts, in your language: the conclusion, your move, what changed, decisions made for you, and how it was checked (with how strong each check is). Hashes and argument lists stay in the evidence; one line says where it is. The rules are in [docs/REPORTING.md](docs/REPORTING.md).

```text
Done: the signup form now rejects an email address without a domain.

Your move: nothing. Merge when you are ready.

What changed:
- Typing "ana@": refused by the server with a generic error → refused on the form with "Enter a full email address".

Decisions made for you:
- The check lives in the form only, because the server already validates on save. To undo it, delete validateEmail in SignupForm.tsx.

How it was checked:
- Ran in the real app: submitted "ana@" and "ana@example.com" (measured).
- Ran the tests: `SignupForm.test.tsx` passes, including the new test "rejects an address without a domain", which failed before the fix (measured).

Evidence: the run's evidence folder under .omj/goals/signup-email/.
```

Ask "say it more simply" and the same report comes back in plainer words with every fact and number kept. Ask "where are we now?" during a run and you get a catch-up: one to three sentences, each item as done, failed, in progress, or blocked, then what you have to decide.

| Surface | What it is |
| --- | --- |
| Runtime syntax | Claude Code: `/oh-my-joy:<name>` · Codex: `$oh-my-joy:<name>` |
| Planned work: you type | `/oh-my-joy:deep-interview` (only when fuzzy) → `/oh-my-joy:ralplan` → approve → `/oh-my-joy:ultragoal` |
| Inside planned ultragoal | per goal: the helper runs the check; once every goal is done, a fresh `critic` reads the finished diff from a file, once; a route gets `/oh-my-joy:verify` browser mode → a fix loop inside the goal; disjoint goals large enough for their own context run as implementer teammates when Agent Teams are on — because the plan you approved says so |
| Occasional tools | `/oh-my-joy:setup` (dependencies, scaffolding) |
| Internal, never typed | `critic` (one reading in a fresh context), `implementer` |

The planned-work situations below cover larger tasks, or tasks where you want the plan first. Each is the exact sequence you type; every spec critiques itself before you see it, and everything between approval and ship happens on its own because the approved plan says so.

**1. One Figma screen**

```
/oh-my-joy:ralplan https://figma.com/design/abc?node-id=1-2 /checkout
  → the spec ends with ## Critique → approve the plan → implement → helper check + critic review → /oh-my-joy:verify /checkout → fix loop → report (automatic)
/oh-my-joy:ship "feat(checkout): summary panel"
```

**2. A large Figma frame (several sections)**

```
/oh-my-joy:ralplan https://figma.com/design/abc?node-id=1-2 /checkout
  → spec reads the frame section by section and ends with a Dispatch table and its ## Critique; the agent-team lane is recommended — the final plan records the lane
  → approve the plan
  → ultragoal mirrors the sections into the shared task list and runs each section large enough for its own context as an implementer teammate (needs CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1; two disjoint goals are enough; without the flag, three or more run as subagents, otherwise inline)
  → each teammate closes its task with an evidence line → the lead records every section's check and stops each teammate once its result is recorded → /oh-my-joy:verify /checkout is the barrier → one critic review reads the finished work → report (automatic)
/oh-my-joy:ship "feat(checkout): all sections"
```

**3. A frontend feature described in words**

```
/oh-my-joy:ralplan "search input form — React Hook Form + Zod, mobile first" /search
  → the spec ends with ## Critique → approve → implement → helper check + critic review → verify /search → fix loop → report (automatic)
  → a new page or section also gets a Design direction in its spec, and with no Figma reference verify audits the rendered design at desktop, tablet, and mobile
/oh-my-joy:ship "feat: search form"
```

**4. Backend, scripts, infra — any non-UI work**

```
/oh-my-joy:ralplan "rate-limit middleware for the public API — 100 req/min per key"
  → the spec lists acceptance criteria and the verification commands it found (verifyCommands or package.json scripts), then critiques itself against your files
  → approve → implement → helper check + critic review → /oh-my-joy:verify (evidence mode: runs the commands, records exit codes) → report (automatic)
/oh-my-joy:ship "feat(api): rate limiter"
```

**5. Still fuzzy about what to build**

```
/oh-my-joy:deep-interview "notification system overhaul — not sure where to start"
  → short question rounds (up to three independent questions at once) until the ambiguity score passes → the exit bridge hands the requirements to /oh-my-joy:ralplan (automatically, without another handoff question)
  → the spec, with its ## Critique, is the plan → approve → the same completion procedure
/oh-my-joy:ship
```

In Codex you can start directly, even with a partial @Plan brief. For example, `$oh-my-joy:deep-interview Use the inbox brief above. Compare mobile detail layouts.`

OMJ can sketch the same message inline and on a separate screen, then ask what the reader should see on return. Pick an answer or describe another. Without a picker, reply by number or in your own words. For a large independent code question, Codex can run one read-only researcher alongside the conversation. Claude and constrained Codex sessions investigate inline.

The [planning brief](docs/EXECUTION-HANDOFF.md#planning-brief) stays in chat as you decide. You review it together with the technical plan once. After approval, `ultragoal` records both in the existing local `.omj/goals/<slug>/brief.md`. Closed records remain available for integrity checks. A brief by itself grants no execution permission.

**6. A visual defect**

```
/oh-my-joy:ultragoal "banner z-index too low on /pricing"   bug-fix playbook → check → report
```

**7. A bug you want planned first**

```
/oh-my-joy:ralplan "formatAmount('1,000') throws TypeError: Cannot read properties of undefined (reading 'toFixed')"
  → the plan traces the failure back to where the wrong value is produced and names a reproduction check
  → approve → the check is recorded failing, the fix lands at the cause, the check is recorded passing → review → report (automatic)
/oh-my-joy:ship "fix(format): parse thousands separators"
```

Every command also works on its own — a re-check (`/oh-my-joy:verify /checkout`), a design audit (`/oh-my-joy:verify /pricing --design`). For a standalone diff review, use the host's built-in review.

---

## Recommended workflow

First time here? Run `/oh-my-joy:setup` once — it checks the optional dependencies, offers the Agent Teams flag and the OMJ answer style, and scaffolds `.omj/fe-context.md`.

1. **Enter** — `/oh-my-joy:ralplan <figma-url | task> [route]` for anything concrete (Figma, frontend text, or general text); `/oh-my-joy:deep-interview` when the goal itself is still fuzzy. Both author a spec, critique it against the real code (decision record, simulated tasks, and one `critic` reading when the plan has more than two files, a shape change, or a risk), record the execution lane and the completion procedure, and stop at an approval card in five parts.
2. **Approve the plan** (ExitPlanMode) — implementation starts only here, on the lane the spec recorded. The plan records its recommended native execution lane without a separate lane approval.
3. **Ultragoal runs** — `/oh-my-joy:ultragoal` records the approved plan, then implements on the native lane (no questions asked; blockers are classified and reported), then an independent `critic` review (the diff against the rubric and the spec's acceptance criteria), then `/oh-my-joy:verify` (a route in a real browser, or the verification commands with exit codes), then a fix loop for frontend defects, then a report with evidence.
4. **Ship** — `/oh-my-joy:ship "<title>"` first stops the session's finished agents (a teammate still working stops it before verification), then re-runs the verification commands, commits with your conventions, pushes, and opens the PR with the evidence attached. Pass `--base develop` (or answer its one question) on teams that merge into `develop`. This step is never automatic.

**The spine at a glance.** Each stage is a gate with one job.

| Stage | Gate | What it checks |
| --- | --- | --- |
| `/oh-my-joy:deep-interview` | clarity — only when the goal is fuzzy; concrete input starts at the next row | ambiguity at or below the threshold, with a floor the score cannot dip under; ends by automatically handing the requirements to `ralplan` |
| `/oh-my-joy:ralplan` | feasibility | the critique: a self-check (decision record, simulated tasks against the real files), then one `critic` reading, once, when the plan has more than two files, a shape change, or a risk; a finding still open shows on the approval card |
| approval (ExitPlanMode) | consent | you read the spec and its critique; nothing has run |
| `/oh-my-joy:ultragoal` | durable completion | native goal continuation plus per-goal verification, one independent review of the finished work (a 🔴 is fixed and read again; a 🟡 is recorded), and recorded resume checkpoints |
| `/oh-my-joy:verify` | evidence by kind | test report · command replay · browser capture, each with an exit code |
| `/oh-my-joy:ship` | yours | verification commands, commit, push, PR |

```mermaid
flowchart TD
    DI["deep-interview: clarify"] --> RP["ralplan: plan and independent critique"]
    RP --> A{"Approve the final plan"}
    A --> U["ultragoal: native continuation + durable checkpoints"]
    U --> R["Implement, review, verify"]
    R -->|"fix required"| U
    R --> C["Record completion evidence"]
```

Durable execution requires Node.js 20+ and a Git worktree. For a new folder, the plan must explicitly include local Git initialization before ultragoal can create its records.

The user enters once and approves only risky or larger work, once. The plan chooses inline or native parallel execution; native goal support supplies continuation where exposed. OMJ does not require a second goal command, clear unrelated goals, or bypass a host permission prompt. Without a callable goal surface, the same-session loop and file-based resume remain available; background continuation is not promised.

`/oh-my-joy:ultragoal resume <slug>` (also `--resume <slug>`) continues an approved run in the same checkout, including after switching between Claude Code and Codex. `/oh-my-joy:ultragoal status <slug>` inspects it. The approved plan and acceptance criteria stay fixed; a materially different scope returns to planning. A new checkout needs a new run; copying state does not transfer authority.

Pushes, new PRs, and merges are outside this automatic flow; use `/oh-my-joy:ship` for a new PR.

The exact host mapping, fallback, and completion contract are in [docs/EXECUTION-HANDOFF.md](docs/EXECUTION-HANDOFF.md).

---

## What a Figma link turns into

Paste a section or frame link — `ralplan` reads it as data, and for each frame:

1. **Reads the design as data, not pixels** — via the official Dev Mode MCP it pulls the layout structure, the design variables behind it, and a screenshot that becomes the baseline `verify` checks against later.
2. **Walks large frames section by section** — a frame with three or more top-level sections is read one section at a time (metadata first, then one design-context call per section), because a single call over a big frame comes back flattened. The spec gets a per-section breakdown and a Dispatch table that maps each section to the files that will own it; more than eight sections and it proposes splitting the link.
3. **Maps every color, type style, radius, and shadow to your semantic tokens** — it detects your token system (fe-context → tokens.json → Tailwind config → CSS variables), and raw hex is never an option, even in projects with no tokens.json.
4. **Keeps fidelity rules on** — original text stays, variants that don't exist in Figma are never invented, fixed px gives way to `w-full` + parent padding.
5. **Scores the spec before you see it, then critiques it** — six uSpec sections (Uber's design-spec taxonomy: Anatomy / Structure / Color·Tokens / Props·Variants / A11y / Motion), each evaluated against the FF criteria (Toss frontend-fundamentals: readability, predictability, cohesion, coupling) plus accessibility; then two or three representative tasks are simulated against your files and the `## Critique` section records the decision record and the verdict.

That is why the output doesn't drift the way "build this frame" prompts do: the model isn't eyeballing a screenshot — it fills a fixed skeleton from structured design data, in your token vocabulary, at the right granularity, and the baseline it recorded is what `verify` compares the build against.

---

## A session, start to finish

Task: a search input form — React Hook Form + Zod, mobile-first, mounted at `/search`.

Starting from a design instead? The same command takes the link — `/oh-my-joy:ralplan https://figma.com/design/abc?node-id=1-2 /search` — and runs the Figma track described above; everything from the spec onward is identical. Starting from a backend task? Same command, and the spec's skeleton becomes goal / constraints / acceptance criteria / verification commands.

    /oh-my-joy:ralplan "Search input form — React Hook Form + Zod, mobile-first" /search

`ralplan` peels off `/search` as the verification route, finds no Figma URL, recognizes a frontend task, and reads your existing form components, hooks, and token setup, then authors the implementation spec — six uSpec sections scored against the FF criteria, plus target files and reuse candidates. The plan ends with goal units, acceptance checks, authorized delivery, and the automatic ultragoal handoff; a small task executes inline after approval.

**You decide here.** The spec is the plan on your approval screen — edit it, reject it, or approve it (ExitPlanMode). Nothing has been written yet.

On approval, the session invokes ultragoal automatically, implements this small plan inline, and follows the approved procedure:

    helper verify               runs the plan's verification command and records its exit code on the current fingerprint
    critic (fresh context)      reads the diff from a file against the spec's acceptance criteria — report only
    /oh-my-joy:verify /search   opens /search in a real browser and checks it against the spec and the Figma baseline

Say verify reports a defect — the submit button clips its label at 360px. The goal fixes it, re-captures the same viewport, and confirms the defect is gone; the session reports with the evidence. Then the one line that is yours:

    /oh-my-joy:ship "feat: search form"

`ship` re-runs the verification commands, commits with your project's conventions, pushes, and opens the PR with one line per check in its body.

---

## Commands

| Command | Tier | What it does | When to use | Example |
| --- | --- | --- | --- | --- |
| **`/oh-my-joy:ultragoal`** | task or approved plan | Run small, safe work through a playbook with a check and, when files change, one fresh review; route risky or larger work to planning. For approved work, execute the plan, record goal evidence, review the finished work once, verify, and resume; `resume <slug>` and `status <slug>`. A new check's failing run counts only when it fails for the violation the plan names, and is recorded with `expect:"fail"` so it does not block completion. A finished goal moves straight to the next goal; a final check that already passed on the same code can be recorded with `reuse:true` instead of running again, and every check `verify` runs returns its last output lines. The review is one `critic` reading of the finished work, handed the diff as a file and spawned in the same turn as the first final check; a blocking finding is fixed and read again, and the run stops after three failing reviews; a 🟡 the review recorded is listed in the report; paid checks run once inside their goal and are not part of the final proof; with Agent Teams on, disjoint goals large enough for their own context run as implementer teammates on the shared task list. Between approval and the report it asks no question: a choice the plan left open takes the option it would mark Recommended and is recorded as an assumption; it prints one progress line in your language when a goal finishes, with the minutes spent so far, and one wait line before a long wait, and the report comes in five parts, with any follow-up and its resume path under your move. `status <slug>` gives a short catch-up. | Local task, approved work or an interrupted run | `/oh-my-joy:ultragoal resume checkout` |
| **`/oh-my-joy:ralplan`** | you | Read the input (Figma link with a section walk for large frames, frontend text, or general text), author the implementation spec (Plan), critique it against the real code (`## Critique`: decision record, simulated tasks; one `critic` reading in a fresh context, once, when the plan has more than two files, a shape change, or a risk), present it as an approval card in five parts, record the execution lane and the completion procedure, then stop (read-only). Also takes an interview's requirements from the session as input. Infers the verify route when omitted; sends text with no verifiable target to the interview. A risky plan also names how the shipped change can fail, a new check must be shown failing before it passes, and an early-exit interview's `Residual gaps` become assumptions on the approval screen. Target files carry a reuse ladder (not needed → already in the repository → standard library or platform → installed dependency → the minimum new code; a new dependency is a decision row), risky new logic gets one check that fails when it breaks, the card's your-move part lists only what the session cannot do itself, and an unclosed ledger from an earlier run is announced once with its `resume <slug>` | The starting point for every concrete task | `/oh-my-joy:ralplan https://figma.com/design/abc?node-id=1-2 /settings/profile` |
| **`/oh-my-joy:deep-interview`** | you | Socratic interview in short question rounds (up to three independent questions at once) that turns a vague idea into a spec (native Plan) gated by a weighted ambiguity score (`--threshold N`%, default 20) — topology lock, weakest-dimension targeting, ontology tracking, an ambiguity floor, restate/closure double gate (read-only); ends with an exit bridge — automatically hand the requirements to `ralplan`; unresolved research prerequisites stay explicit. Asks only when the answer would change the requirements, otherwise records an assumption; an early exit or the round cap hands the open gaps to `ralplan` as `Residual gaps`. Exits immediately on already-concrete input and routes Figma links to `ralplan` | When the goal itself is still fuzzy | `/oh-my-joy:deep-interview "internal knowledge base — still fuzzy"` |
| **`/oh-my-joy:ship`** | you | Stop the session's finished teammates (`ListAgents` → `TaskStop`; peer sessions untouched, and a teammate still working stops the run), run the verification commands (every one must exit 0, and a test suite that ran zero tests counts as failing), commit on a branch with your conventions and language, push, and open the PR with one line per check and where the evidence lives, 40 lines at most (your PR template when the repo has one, otherwise the five report parts). `--base <ref>` picks the PR base; otherwise ship reuses an unambiguous established base and asks only when the target remains unclear. Never commits on a shared branch (`main`, `develop`, …) or a detached HEAD: with changes it branches off first, a clean detached HEAD with commits ahead ships them on a new branch, and on a clean `develop` it opens the promotion PR. Pre-approves only git/gh/typecheck — test runners go through the permission prompt on purpose | The last step, always typed by you | `/oh-my-joy:ship "feat(checkout): summary panel"` |
| **`/oh-my-joy:verify`** | the plan | Prove the work. With a route: open it in a real browser (playwright-cli, MCP fallback) and check it against the Figma baseline (`.omj/baselines/`), always asserting the page actually reached the route. With no design reference — or with `--design` — it also audits the rendered design at desktop, tablet, and mobile against the visual rubric (hierarchy, states, contrast, overflow, template tells) and reports only. Without a route: run the project's verification commands and record `command · exit code · summary` with the evidence kind and check strength; a test command that ran zero tests fails even with exit 0, and a command that never ran is `not confirmed`. A scaled-down full-page capture is reported as an evidence limit. `--base <url>` sets the dev server, `--design` forces the audit | The plan runs it after review; also the barrier after teammates finish | `/oh-my-joy:verify /settings/profile` · `/oh-my-joy:verify /pricing --design` · `/oh-my-joy:verify` |
| **`/oh-my-joy:setup`** | occasional | Dependency doctor + one multi-select install for anything missing + scaffolding: `.omj/fe-context.md` (adopts existing rule docs via `contextDocs:`, scaffolds `verifyCommands:` from package.json as comments), opt-in token-guard hooks, the opt-in team evidence gate hook and helper bookkeeping allowlist (Claude only), host-native status indicators, available native agents, and the OMJ answer style; offers a GitHub star at the end (never blocks) | Before first use — `ralplan` suggests it once when no setup trace exists | `/oh-my-joy:setup` · `--check` (report only) |

> **Read-only and execution.** `deep-interview` has no write tools or shell pre-approvals. `ralplan` reads code and design without modifying source. `ultragoal` runs planned work only after approval, and small, safe work through a playbook without one. Verification is executed and its actual exit code is recorded; tool permission settings remain under the host's control. Each workflow's canonical contract is in `commands/<name>.md`.

>
> **Auto-trigger.** Mention the skill explicitly in Codex, for example `$oh-my-joy:ralplan` with a Figma link. Automatic selection depends on the client and the visible catalog.

### Bundled agents, answer style, and opt-in extras

- **`critic`** (agent) — a read-only reviewer that `ralplan` spawns once for a plan with more than two files, a shape change, or a risk, and that `ultragoal` spawns for a run's final review and for a playbook change, in a fresh context that did not write the material. Returns a plain-language verdict and findings, edits nothing; declares exactly `Read`, `Grep`, `Glob` (pinned by tests). Evidence it cannot produce without running code goes on a `Declined to judge` line instead of a guess. Never typed.
- **`implementer`** (agent) — implements an **approved OMJ spec** against completion criteria and boundaries rather than a fixed procedure, in frontend mode (uSpec, Figma, a route) or general mode, as the inline-lane executor and as the teammate type for every Dispatch row: one instance per row, editing only that row's files, asking nothing mid-run, building the rung the plan recorded (no option, wrapper, or abstraction the plan did not name), classifying blockers, and reporting completion with evidence, what it did not check, and each temporary measure with its reason, limit, and removal condition; with no goal assigned it waits instead of inventing work. The inline lead follows the same contract. Refuses spec-less input (no plan-gate bypass).
- **Cross-host review** (opt-in) — with `crossReview: preferred` in `.omj/fe-context.md`, the `ultragoal` review runs read-only on the other host: Codex reviews what Claude wrote, and Claude reviews what Codex wrote. The reviewer writes its own output file, the ledger records its hash, and a 🔴 goes through the usual fix, re-verify, re-review loop. It sends the plan and the diff to a second provider and costs a second call per review, so setup asks before turning it on. When the other host cannot run — a quota that ran out, say — the in-session reviewer continues and the reason is recorded in the ledger and the report; when the host you are working in runs out, the other one resumes the same ledger. The same document covers handed plans, where a worker session executes a plan you approved once in a lead session: [`docs/CROSS-HOST.md`](docs/CROSS-HOST.md).
- **OMJ answer style** (`output-styles/oh-my-joy.md`, opt-in) — natural answers in your language, learner-friendly explanations, short plain sentences that lead with what changes for you, claims marked measured, inferred, or guessed, the five report parts, the smallest complete change (reuse before new code, one check for risky logic) even when no command is typed, and automatic approved handoffs; Korean writing rules are adapted from [fluent-korean](https://github.com/snflkd/fluent-korean) and credited in [`NOTICE.md`](NOTICE.md). Claude Code selects it in setup or **Output style** in `/config`. Codex setup copies the same body into `.omj/answer-style.md` and links it from the effective project `AGENTS.md` or `AGENTS.override.md`, preserving existing instructions. Start a new session after selection.
- **Token-guard hooks** — `check-design-tokens.mjs` warns about hardcoded colors; `check-story-exists.mjs` warns about missing Stories. Setup copies selected checks into `.claude/hooks/` or `.codex/hooks/`; Codex also gets a command-payload adapter and `.codex/hooks.json`. Hooks require project declarations and native host trust. They remain advisory and fail-open, with no plugin-wide auto-firing. Unknown shell edits are outside the Codex adapter’s coverage.
- **OMJ HUD statusline** — Claude Code copy-installs `hud/` into `~/.claude/omj-hud/` and registers `statusLine` on selection. Both hosts apply the selected status line user-globally; custom replacements require selection. Codex CLI uses native `tui.status_line` for model/reasoning, branch, context remaining, and five-hour/weekly limits. Codex App has no custom HUD slot. When the usage endpoint answers 403, the Claude HUD sends a one-token model request about every 90 seconds that counts against your usage; `"omcHud": {"elements": {"rateLimits": false}}` in `~/.claude/settings.json` turns it off. Attribution is in [`NOTICE.md`](NOTICE.md); host-specific settings are in [`hud/README.md`](hud/README.md).

---

## Optional integrations (graceful degradation)

Missing ones never crash — OMJ **skips + guides** instead.

| Dependency | Used by | When absent |
| --- | --- | --- |
| Official Figma Dev Mode MCP | `/oh-my-joy:ralplan` (read design) | "Figma not connected — proceed with a manual spec", then continue |
| `playwright-cli` **or** playwright MCP | `/oh-my-joy:verify` browser mode (cli first, MCP fallback) | with neither: "no capture backend — skipping verify", then exit; evidence mode still works |
| Context7 | `/oh-my-joy:ralplan` (fetch latest Next.js docs) | that step is skipped |
| `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` | the agent-team lane (native Agent Teams) | the lane degrades to subagents, then to inline |

> Reading a design requires the **Figma desktop app running with the target file as the active tab**. MCP tool names vary by environment — check `/mcp`.

---

## What OMJ writes into your repo

- `.omj/goals/<slug>/` — approved brief, versioned goals, append-only event ledger, and verification artifacts written by ultragoal. Keep these local; do not commit command output.
- `.omj/fe-context.md` — your project's declarations (acceptance axes, token path, verify setup, `verifyCommands`). **Meant to be committed.**
- `.omj/review/` — the request, diff, and new-file list a playbook hands its reviewer (`last-request.md`, `last.diff`, `last.files`); the next run overwrites them. Gitignore it.
- `.omj/baselines/` — capture baselines. Gitignore this directory, `.omj/review/`, and `.omj/goals/`; ignoring `.omj/` wholesale would also lose the committed fe-context.
- Selected hook copies in `.claude/hooks/` or `.codex/hooks/`, plus host-specific registration — only when selected in setup.
- `.claude/hooks/task-completed-evidence.mjs` with its `hooks.TaskCompleted` registration and `teamEvidenceGate: true` in fe-context — only when selected in setup; it keeps an ultragoal teammate task open until a passing `evidence:` line is attached.
- `permissions.allow` rules for the `goal-state.mjs` bookkeeping verbs in `.claude/settings.local.json` (user-local, never the shared file, because the installed plugin path lives under your home), and the Agent Teams flag recorded in `~/.claude/.omj-setup.json` — each only when you opt in.
- `~/.claude/omj-hud/` (plus a `statusLine` entry), the Agent Teams `env` flag, and the `outputStyle` selection in `~/.claude/settings.json` — user-global, each only when you opt in during `/oh-my-joy:setup`.
- Codex selections: `.omj/answer-style.md` plus its project instruction link, and the user-global CLI footer in `$CODEX_HOME/config.toml` (default `~/.codex/config.toml`). Project overrides are preserved. Global status setup also works outside Git; only project setup writes `.omj/setup.json`.
- On demand: your project's `docs/DESIGN.md` (a setup scaffold).

Host-specific setup is defined in [`commands/setup.md`](commands/setup.md) and [`docs/CODEX-SETUP.md`](docs/CODEX-SETUP.md).

---

## What this repo demonstrates

Each claim below is checkable in this repo — the artifact is named, and so is the alternative that was rejected.

- **Least privilege is declared in the manifest, not left to convention.** `/oh-my-joy:ralplan` ships with read-only repository inspection plus Figma/Context7 tools ([`commands/ralplan.md`](commands/ralplan.md)); `/oh-my-joy:ship` pre-approves only git, gh, and the typecheck, never a test runner ([`commands/ship.md`](commands/ship.md)). Read-only planning does not grant source writes; execution follows the approved scope and host permissions. Rejected: "grant the tools and instruct the model not to use them" — prose is not an enforcement layer.
- **One source of truth per fact, and the doc facts are CI-checked.** Execution-lane thresholds and the completion procedure live only in [`docs/EXECUTION-HANDOFF.md`](docs/EXECUTION-HANDOFF.md). A dependency-free suite checks that the two READMEs declare the same command set and installation string, that no Korean leaks into the English pages, that every relative link resolves, and that retired command and agent names stay in the migration tables ([`tests/docs-consistency.test.mjs`](tests/docs-consistency.test.mjs)).
- **Prompt bodies follow the prompting guide, and a test says so.** Every command, agent, skill, and style body states what to do and why, without shouted imperatives, emphasis inflation, or warning glyphs, and keeps examples in `<example>` tags ([`tests/prompt-style.test.mjs`](tests/prompt-style.test.mjs)). Rejected: a style checklist in a contributing guide — it held for exactly one release.
- **Integrations are optional.** Figma MCP, playwright, Context7, and Agent Teams each have a documented fallback. Durable execution requires Node.js 20+, a Git worktree, and independent review before completion.
- **The plugin never fires hooks or forces a style on its own.** No `hooks/hooks.json`, no `force-for-plugin` on the answer style; both are opt-in installs by `/oh-my-joy:setup`, pinned by [`tests/plugin-manifest.test.mjs`](tests/plugin-manifest.test.mjs).
- **Behaviour is tested even though it is written in Markdown.** The hook scripts run as real subprocesses against the PostToolUse contract ([`tests/hooks/`](tests/hooks)), and the commands have behavioral eval cases ([`evals/`](evals)).

The reasoning behind each decision — problem → decision → rationale → outcome, plus the alternatives that were rejected and why, and which ideas from other projects were adopted or declined — is in [`docs/PRINCIPLES.md`](docs/PRINCIPLES.md), which opens with a twelve-row decision table.

---

## Principles · Figma 2-track

- **Plan-native primers, critique before consent**: `/oh-my-joy:ralplan` and `/oh-my-joy:deep-interview` are read-only — they draft a spec, critique it against the real code (`## Critique`), record the lane and the completion procedure, and stop; planned implementation starts only after you approve.
- **Evidence rule**: "done" means a command, its exit code, a summary, and the evidence kind — recorded by `verify` (evidence mode), `ship`, and agent-team teammates. Verification commands are never pre-approved.
- **Execution asks nothing**: between approval and the report the session asks no questions; a blocker is `resolvable` (three approaches first) or `human-only` (stop, say what you must do), and every assumption made where the plan was silent is listed in the report.
- **Spec format**: uSpec sections + FF 4-criteria + a11y + Figma fidelity ([`figma-fidelity.md`](skills/frontend-fundamentals/references/figma-fidelity.md)) for frontend, plus a Design direction from the visual rubric ([`visual-design.md`](skills/frontend-fundamentals/references/visual-design.md)) for a new screen without Figma; goal / constraints / acceptance criteria / verification commands for everything else.
- **Figma 2-track**: (A) app-screen design→code = official Dev Mode MCP, walked section by section on large frames; (B) design-system spec/tokens = figma-console-mcp + uSpec (planned, not shipped).
- **Borrow methodology, not surface**: externally maintained knowledge is referenced (vercel skills — `npx skills add/update`); OMJ bundles only what it owns (FF skill, 2 agents, hook templates, the answer style, the evals); methodologies from other projects are absorbed as credited rewrites, and declined ideas are recorded with their reasons.

### Named principles

OMJ works by 26 short principles. Planned work reads [the index](docs/principles/INDEX.md) when it starts — `ralplan`, and `ultragoal` on an approved plan — while a playbook names the principles it uses; both open a principle's detail file before applying it, and name each principle that changed a decision in the report.

| Group | Principle | When it applies |
| --- | --- | --- |
| Build less | [Smallest complete change](docs/principles/smallest-complete-change.md) | When a request adds behavior |
| Build less | [Subtract before you add](docs/principles/subtract-before-you-add.md) | When a change would add a flag, branch, file, or step |
| Build less | [Shape before logic](docs/principles/shape-before-logic.md) | When new code stores, passes, or returns data |
| Build less | [Redesign over patching](docs/principles/redesign-over-patching.md) | When the same spot needs its second or third fix |
| Build less | [Question the premise](docs/principles/question-the-premise.md) | When a request rests on an assumption you can check |
| Build less | [Reader first](docs/principles/reader-first.md) | When writing code, a document, or a report |
| Build less | [User outcome first](docs/principles/user-outcome-first.md) | When judging whether work is done |
| Build less | [Try it instead of asking](docs/principles/try-it-instead-of-asking.md) | When a cheap, safe run can settle a question |
| Build less | [Build the tool](docs/principles/build-the-tool.md) | When the same manual step comes up a third time |
| Structure | [One owner per rule](docs/principles/one-owner-per-rule.md) | When a rule or fact would appear in more than one place |
| Structure | [Check at the boundary](docs/principles/check-at-the-boundary.md) | When data enters from a user, a file, the network, or another process |
| Structure | [Make wrong states impossible](docs/principles/make-wrong-states-impossible.md) | When two fields or flags must agree |
| Structure | [Safe to retry](docs/principles/safe-to-retry.md) | When an operation can be interrupted or run twice |
| Structure | [Migrate then delete](docs/principles/migrate-then-delete.md) | When a new path replaces an old one |
| Structure | [Separate before sharing](docs/principles/separate-before-sharing.md) | When several workers or modules would touch the same thing |
| Proof | [Prove it works](docs/principles/prove-it-works.md) | When you are about to say that something works |
| Proof | [Fix the origin](docs/principles/fix-the-origin.md) | When a wrong value or behavior shows up |
| Proof | [Small verifiable steps](docs/principles/small-verifiable-steps.md) | When a change has several parts |
| Proof | [Test behavior](docs/principles/test-behavior.md) | When writing or changing a test |
| Proof | [See it fail first](docs/principles/see-it-fail-first.md) | When adding a test, a guard, or any other check |
| Proof | [Explain the number](docs/principles/explain-the-number.md) | When a report contains a number |
| Proof | [Say how sure](docs/principles/say-how-sure.md) | When reporting a claim |
| Working together | [Guard the context](docs/principles/guard-the-context.md) | When a task needs broad reading or produces long output |
| Working together | [Proceed then report](docs/principles/proceed-then-report.md) | When the request is silent on a choice you can make safely |
| Working together | [Fresh eyes review](docs/principles/fresh-eyes-review.md) | When finished work needs a review |
| Working together | [Lessons into checks](docs/principles/lessons-into-checks.md) | When a mistake happens or a correction arrives |

The "why" behind each design decision lives in **[docs/PRINCIPLES.md](docs/PRINCIPLES.md)**.

---

## How this plugin evolves

Command bodies are prompts, so "a small wording change" is a behavior change. OMJ measures them: `evals/` holds a behavioral case per command (native `claude plugin eval` when your organization has it, otherwise or with `--fallback` the `claude -p` runner — same native-format case files, same tool restrictions), `npm run eval` scores them with a threshold, and a change to a command body adds or updates the case that observes it. Plain-request cases tagged `ablation` (the `frontend-fundamentals` skill and the `setup` should-not-trigger guard) also run without the plugin, so they report what the plugin adds (Δ) instead of a pass; `npm run eval` picks that mode from the tag. Every run drives a real session, so run only the case for the body you changed, once (`--case <name> --runs 1`), and keep the three-run suite for a release; the runner checks its cost ceiling before each run and saves every run's output for reading. A bare `claude plugin eval .` also loads the suite, but runs it in empty workspaces without a cost ceiling; [docs/EVALS.md](docs/EVALS.md) gives the flags for running a case directly. On every PR, [`tests/token-budget.test.mjs`](tests/token-budget.test.mjs) keeps the always-on description cost under a ratcheted budget, so the surface cannot grow silently. The loop is written down in [docs/EVALS.md](docs/EVALS.md).

---

## Troubleshooting

- **Claude shows two entries for the same OMJ command** — v0.11.0 exposes both the canonical Claude command and its Codex adapter to Claude. The source fix hides the Codex-only adapters while keeping every skill discoverable in Codex and `frontend-fundamentals` shared. Existing v0.11.0 installs need a future release, then `/plugin update oh-my-joy@omj`, `/reload-plugins`, and a new session; the source change alone does not update an installed plugin.
- **`/oh-my-joy:ralplan` didn't change any code** — that's correct. It is a read-only primer: it drafts the plan and stops at final approval. After approval, the same session invokes ultragoal automatically.
- **After approval, a critic review and verify ran without me typing them** — also correct: the plan you approved ends with a completion procedure that names them (one `critic` review of the finished work, `/oh-my-joy:verify` browser mode and a fix loop for a route). `/oh-my-joy:ship` is never part of it.
- **A long ultragoal run filled the context** — the ledger exists from `init` on, so run `/clear` and then `/oh-my-joy:ultragoal resume <slug>`; the run continues from the ledger with a clean context, and teammates are respawned for the goals still open.
- **`/oh-my-joy:verify` does nothing in browser mode** — no capture backend (neither playwright-cli nor playwright MCP), dev server not running (detected from the first page load, so curl is not required), an auth-gated route, or your environment's Plan mode blocked Bash. The dev-server URL resolves as `--base <url>` > an exported `JOY_BASE_URL` > `http://localhost:3000`; an inline `JOY_BASE_URL=… /oh-my-joy:verify` prefix does not apply (slash commands are not a shell). For auth routes, declare `verifySetup` in `.omj/fe-context.md` or `export JOY_TEST_EMAIL=… JOY_TEST_PASSWORD=…` before running — **use a test-only account**, and gitignore `.omj/baselines/`.
- **`/oh-my-joy:verify` or `/oh-my-joy:ship` asks permission for every test command** — intended. Verification commands are deliberately not pre-approved: the permission prompt is what makes the recorded evidence trustworthy.
- **`/oh-my-joy:ship` opened the PR against the wrong branch** — pass `--base <branch>` to override an established base; ship asks only if the target is still unclear; `gh pr edit <n> --base <branch>` fixes an already-open PR. Running ship while sitting on `develop` with changes is safe: it branches off first instead of committing there.
- **`/oh-my-joy:verify` or `/oh-my-joy:ship` says "no verification command declared"** — add `verifyCommands:` to `.omj/fe-context.md` (or a `test` script to `package.json`); OMJ will not invent a command to run.
- **The agent-team lane ran sequentially** — `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` is not set (experimental, off by default), or the plan had fewer than two goals with disjoint owned files. `/oh-my-joy:setup` offers to add the flag; without it three or more disjoint goals run as subagents, otherwise inline. Teammates start with the lead's permission mode and their permission prompts appear in the lead session, so pre-approve routine commands before spawning.
- **The answer style did not change anything** — start a new session. In Claude Code, check **Output style** in `/config`. In Codex, check the effective project instruction file links `.omj/answer-style.md`; an existing `AGENTS.override.md` takes precedence over `AGENTS.md`.
- **Codex says skill descriptions were shortened** — Codex CLI 0.176.0 and later omit descriptions from the initial list by default. Omission alone is normal. An explicit shortening warning indicates catalog pressure. Start a fresh thread after updating OMJ. If the warning persists, diagnose the enabled source, installed cache, native `skills/list`, and the CLI or App session separately; then disable only selected nonessential external skills or compare a confirmed-low catalog budget. See the [Codex skill-catalog diagnosis](docs/CODEX-SETUP.md#diagnose-a-shortened-skill-catalog) and the [official skill loading model](https://developers.openai.com/codex/skills/).
- **Figma not connected / no permission** — `This figma file could not be accessed` is handled gracefully. Open the Figma desktop app, put the target file in the active tab, and retry. Variable/node access requires edit permission — duplicate viewer-shared files and use the copy's URL.
- **Baseline comparison not happening** — Figma asset URLs expire after ~7 days; re-run `/oh-my-joy:ralplan` to refresh the spec's baseline provenance. Cross-session comparison relies on the PNGs in `.omj/baselines/` (gitignore recommended); the PNG is first created only when `/oh-my-joy:verify` runs in the same session as `ralplan`.
- **`/oh-my-joy:ralplan` asked me a question before showing the plan** — the critic found a decision only you can make (a target that does not exist, a criterion nobody can check). Answer once and the spec folds it in; after approval nothing asks.
- **The session decided something I did not expect after approval** — by design it asks nothing between approval and the report. Every such decision is listed under assumptions in the report, and a blocker only you can clear (credentials, an external approval) stops the run and says so.
- **`/oh-my-joy:deep-interview` ended immediately** — that's the suitability gate, not a failure: the input was already concrete (use `/oh-my-joy:ralplan`), or it carried a Figma URL that routes to `ralplan`.
- **Suspect a stale install?** Every release records the tagged tree's content hash in its GitHub Release notes, and CI re-verifies the tag against that hash. Recompute a local copy's hash with `node scripts/generate-inventory.mjs --dir <plugin cache dir>`.
- **MCP tool names differ** — Figma/Context7 tool names vary by environment. Check the actual names with `/mcp`.
- **Duplicate committed skill copy** — if a project committed `frontend-fundamentals` into its own `.claude/skills/`, it may load alongside the OMJ bundle (harmless). Don't delete that copy — just edit the source of truth in one place.

### Updating and upgrading

> **Updates** ship when a release (version bump) lands on `main` — merged features don't reach existing installs until the version string changes. In Claude Code, run `/plugin update oh-my-joy@omj`, then `/reload-plugins`. In Codex, run `codex plugin marketplace upgrade omj` for Git sources only. For generated local packages build the new version into the registered root. Then run `codex plugin add oh-my-joy@omj`. Start a new session/thread after either update.
>
> **Upgrading from v1.5?** 2.0 removes four commands:
>
> | Old command | Now |
> | --- | --- |
> | `sync` | removed in 2.0; it remains in 1.5.x |
> | `spec` | `/oh-my-joy:ralplan` |
> | `review` | runs inside `/oh-my-joy:ultragoal`; for a standalone diff review, use the host's built-in review |
> | `fix` | describe the defect to `/oh-my-joy:ultragoal` |
>
> Also in 2.0: small, safe tasks run through a playbook instead of the direct route; plan critique uses one `critic` reading and no architect lens; reports drop the fixed `Skipped / not checked / risk:`, `Hand-back:`, `Expected execution:`, and `Critique: ready` labels for the five report parts; `crossReview: required` resolves to `preferred` with a warning; and experiment goals, PR review delivery, and external runtime adapters are gone. A 1.5 ledger that used a removed feature stops with a message naming it.
>
> **Upgrading from v0.8?** v0.9.0 keeps every command and adds a critique gate and execution rules:
>
> | Old name | Now |
> | --- | --- |
> | `figma-implementer` (agent) | `implementer` — the same executor with a frontend mode and a general mode, now the teammate type for every Dispatch row |
> | `design-qa` (agent) | typecheck and lint are the plan's verification commands (`/oh-my-joy:verify` evidence mode); hardcoded tokens go to the token-guard hook (opt-in) and Story checks to the check-story-exists hook; fidelity and a11y are checked on the screen by `/oh-my-joy:verify` browser mode and, for the rules the plan's acceptance criteria carry, by the `critic` review; i18n key pairs are an acceptance axis in `.omj/fe-context.md` |
>
> `/oh-my-joy:ralplan` ends with a `## Critique` section before final approval (decision record, simulated tasks against your files, a ready verdict — plus read-only `critic` readings in fresh contexts sized to the plan), `/oh-my-joy:deep-interview` hands its requirements to `ralplan` through an exit bridge, and the completion procedure asks no questions between approval and the report — blockers are classified and reported. These v0.9 changes are retained under the new ralplan entry point.
>
> **Upgrading from v0.7?** v0.8.0 generalized the spine and trimmed the surface:
>
> | Old command | Now |
> | --- | --- |
> | `ff-review` | `review` — the same frontend rubric, plus a general mode for every other file (removed in 2.0, see above) |
> | `ralplan` | restored as the planning entry point, including the former spec behavior |
> | `goal-loop` | replaced by `/oh-my-joy:ultragoal`; legacy state is preserved, not silently migrated |
>
> Everything else is unchanged: the `.omj/` state directory, the `oh-my-joy@omj` install string, and the hook output.
>
> **Upgrading from v0.6?** v0.7.0 moved every command under the single `/oh-my-joy:` namespace:
>
> | Old command | Now |
> | --- | --- |
> | `omj` (the bare root command) | `/oh-my-joy:ralplan` |
> | `omj-verify` | `/oh-my-joy:verify` |
> | `omj-fix` | `fix` (removed in 2.0, see above) |
> | `omj-sync` | `sync` (removed in 2.0, see above) |
> | `omj-setup` | `/oh-my-joy:setup` |
> | `omj-start` | removed — approved ralplan hands off to ultragoal automatically |
>
> One trap: the once-announced `omj-spec` (design-system spec, not shipped yet) is planned as `/oh-my-joy:ds-spec`, not `ralplan`. Full mapping and rationale: [CHANGELOG](CHANGELOG.md), sections 0.8.0 and 0.7.0.

---

## Contributing

Issues and PRs are welcome. The repo is Markdown-first — there is no build step and nothing to install:

```bash
git clone https://github.com/S-jooyoung/oh-my-joy.git
cd oh-my-joy
npm test                 # Node 20+ built-ins only, no npm install
npm run validate-plugin  # manifest + frontmatter conformance
npm run eval             # behavioral eval cases (costs tokens; needs a logged-in claude)
```

To try your change as a real plugin, use `/plugin marketplace add <path to your clone>` then `/plugin install oh-my-joy@omj` in Claude Code, or follow the local package instructions above in Codex. Start a new session/thread after installation.

Three things worth knowing before your first PR: a feature is incomplete until **README (both languages), CHANGELOG, and — if a principle moved — `docs/PRINCIPLES.md`** change in the same commit; `allowed-tools` must never declare a tool the command body does not call; and a change to what a command promises adds or updates its eval case. All three are test-enforced or checklist-enforced. The full guide is [CONTRIBUTING.md](CONTRIBUTING.md).

### Maintaining the OMJ repository

Inside the OMJ source checkout, use `/release` in Claude Code or `$oh-my-joy:release` in Codex. `$oh-my-joy:release-checklist` checks release and installation readiness. Both hosts follow [one release procedure](docs/RELEASING.md); these repository-local skills do not enter the consuming-project workflow list.

Found a security problem? Do not open an issue — see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Methodology borrowed from other projects is credited in [NOTICE.md](NOTICE.md).

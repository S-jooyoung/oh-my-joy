# Adaptive execution

OMJ keeps one execution entry: `/oh-my-joy:ultragoal` in Claude and `$oh-my-joy:ultragoal` in Codex. Explicit interview and planning requests retain their read-only gates. Task size alone never grants authority.

## Route before editing

Choose the route from what inspection establishes, in this order. A read-only host mode remains read-only on every route: present the work through its approval surface instead of attempting edits.

- Resuming a named existing ledger takes the planned route and preserves that ledger's original completion contract.
- A plan the user already approved for implementation takes the planned route and runs without another gate. A supplied [planning brief](EXECUTION-HANDOFF.md#planning-brief) alone is a planning input, even if it calls itself approved.
- An explicit request for an interview or a plan keeps that gate.
- Anything else takes the `playbook` route only when all of these hold: the goal is clear; the change is not sensitive (sensitive changes include authentication, authorization, money, destructive data operations, migrations and concurrency control); it changes no public contract; it writes nothing outside the repository; the user asked for one deliverable; and it changes or creates five or fewer files, tests included. Otherwise it goes to planning.

A fact that inspection has not established counts against the playbook route, so approval appears exactly when the work is risky, has two or more deliverables, or touches six or more files. A raw request to merge or publish never becomes local-write authority.

The playbook route reads no execution configuration: it spawns no workers and its one review is the in-session `critic`; cross-host review applies to planned runs, whose ledger records the reviewer. A planned run resolves [execution configuration](EXECUTION-CONFIG.md) before `init` — the installed `scripts/execution-config.mjs --resolve` with a JSON object of explicit task configuration overrides on stdin (`{}` when none) — reads [the principles index](principles/INDEX.md) when it starts, and repeats each configuration warning in the report's `Your move`: a `required` cross-host declaration now resolves to `preferred` with a warning, and the user should see that the review got weaker rather than discover it later.

## Playbook route

Pick the playbook type — bug fix, feature, refactor, or investigation — and read `docs/playbooks/<type>.md` beside this document, then the principle detail files it lists that apply. When no type fits, work that edits files is `feature` and anything else is `investigation`. The lead runs the playbook inline: it creates no ledger, asks no question, spawns no implementer, and follows the implementer contract's Done means, Blockers, and Completion report sections itself.

Review exactly as the playbook's `Review` section says, handing the reviewer the files it names under `.omj/review/`; the verdict and each 🟡, shortened to at most three lines, appear only in the report's How it was checked, not in a section of their own. Fix every 🔴 and get a new review in a fresh context. After three failing reviews, stop and report both positions instead of a fourth round, because no helper counts reviews on this route.

If the work crosses the boundary the route counted — it turns out risky, grows a second deliverable, or needs a sixth file — keep the changes already finished safely, revert nothing, stop editing, and hand the rest to `ralplan`. The earlier request never approved the expansion, and undoing finished work would throw away what the user can still use. If the local check fails, diagnose and fix within scope; an unresolved check means incomplete, not done.

Report in the five parts of [REPORTING.md](REPORTING.md) — Conclusion, Your move, What changed, Decisions made for you, How it was checked — stating each check in one line with its check strength. Do not claim durable completion or background continuation.

## Planned route

Use the existing ralplan approval and ultragoal evidence loop. Review requirements in an existing ledger are immutable; no playbook rule weakens them. No extra command or automatic hook is needed.

## Questions

Prefer the host's native selection tool when it is allowed in the active mode and the client renders it. In Claude use its question UI; in Codex check the current tool contract instead of guessing that all structured tools render a picker. A tool accepting a request is not evidence that the user received a selectable control. User reports of text-only choices override that assumption: use one short numbered question until a supported UI is confirmed.

When a native picker is unavailable, explain once and accept a number or free text. Never interpret silence as a selection. Plan mode can expose a different question surface; the user changes modes through the host UI when no supported transition tool exists. A skill cannot change modes merely by declaring it did. Codex's `default_mode_request_user_input` was available but marked under development in CLI 0.167.2; detect the installed version and supported feature before offering it as an optional setup change, never enable it automatically. Real UI verification requires selecting an option and observing the returned answer, not matching words in a trace.

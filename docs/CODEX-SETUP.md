# Codex setup contract

This is the Codex mapping of OMJ's dependency doctor and opt-in scaffolding. The public entry is `$oh-my-joy:setup`. `--check` only inspects; it never asks for choices or mutates configuration. A normal setup changes only items selected by the user or already named in the current request.

## Onboarding and readiness

The [OpenAI setup action](https://developers.openai.com/plugins/build/plugins#add-an-onboarding-skill) opens this skill when selected. The installation alone changes no settings in the project. Use the same inspection before interactive setup. In check mode make no backup, receipt or configuration change.

Cloud sessions may lack the local checkout, even with the same account. Report the available tools and repository access. Without local access, limit planning to supplied material and identify assumptions. Never claim an install, edit, test, review or resume without evidence in that environment.

### Readiness table

Give one status and its evidence per row. Mark unknown facts unverified. During inspection use no probe that consumes a choice, changes mode, dispatches a reviewer or starts Codex.

| Check | What to report |
| --- | --- |
| Installation | Separate marketplace source, installed path and version, enabled setting, and skills visible in this session. If a source is available, compare the actual skill files. Identify stale bytes even at the same version. Report extra operational directories separately. |
| Execution | Check Node.js 20+, Git worktree, and Goal tools separately. A missing native goal permits inline ledger work. A missing prerequisite prevents durable execution. |
| Team settings | From the project directory use the read-only `node <plugin-root>/scripts/execution-config.mjs --check` where allowed. Include effective values, origins, warnings, worker limit and available slots. The removed keys `leader`, `workers`, `runtime` are ignored. Suggest removing just these keys from their originating file after review. Preserve supported preferences. |
| Review | Read applicable global and project instructions, including `AGENTS.override.md`, to determine whether independent review is permitted. Even with exposed agent tools, if the effective instructions forbid verification agents, report the affected route as blocked by policy before execution. A planned run without an authorized independent reviewer cannot close. Respect the instructions and never count self-review as independent. Distinguish an unavailable reviewer from a review that passed. |
| Cross-host | `crossReview: off` is valid. For `preferred`, report the other CLI, authentication evidence and permission to transfer the diff separately. Do not send data or switch providers during inspection. |

## Inspect before proposing changes

| Item | Evidence |
| --- | --- |
| OMJ plugin | `codex plugin list --marketplace omj --json`; inspect the installed version and required skill files |
| Figma and documentation | `codex mcp list --json`, installed plugin metadata, and tools exposed in this session; configuration alone is not a successful capability call |
| Browser capture | exposed browser/computer-use/Playwright tools or `command -v playwright-cli` |
| Parallel execution | native agent tools actually exposed; Codex does not use Claude's Agent Teams environment flag |
| Project declaration | `.omj/fe-context.md`, declared `tokensPath`, `storybook`, `contextDocs`, and existing design documentation |
| Frontend hooks | supported installed hook schema, trusted project, `.codex/hooks.json`, and the adapter/check copies |
| Answer style | the effective root `AGENTS.override.md` or `AGENTS.md` and its `.omj/answer-style.md` reference |
| CLI indicators | installed support for `[tui].status_line`, current effective configuration, and whether this is a CLI or App session |

Inspect `AGENTS.md`, applicable overrides/rules, and existing user configuration before proposing changes. Do not dump credentials or unrelated configuration into the report. For Figma, distinguish authentication, tool access, and file edit permission. Confirm the selected integration's documented requirements rather than assuming that registration proves a desktop file is accessible.

In `--check`, inspect existing installation metadata under the resolved Codex home and tools already exposed in the session using read-only file tools. Do not launch `codex plugin list` or other Codex subprocesses: even inspection commands can initialize scratch directories or project trust. If metadata is absent or insufficient, report missing or unverified instead of bootstrapping the host.

## Planning capabilities

Report the current mode, native plan approval surface, selectable input (such as `request_user_input`), and read-only research separately. Inspect exposed tools, their permissions and available worker slots. Distinguish unavailable, exposed and observed. An accepted tool request alone means rendering unverified. A text-only answer uses the [numbered fallback](ADAPTIVE-EXECUTION.md#questions). Without an eligible research slot, inspect inline. In check mode do not probe by asking a question, spawning an agent or switching modes. @Plan is optional and requires no setup.

## Diagnose a shortened skill catalog

Starting with [CLI 0.176.0](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli), the default initial list includes names and locations only. Missing descriptions alone are normal. Check the actual client and effective `omit_skill_descriptions` setting. When descriptions are included, Codex shortens them before omitting skills to fit the context budget. Mention `$oh-my-joy:deep-interview` explicitly for a fuzzy idea or an existing brief. Codex reads the selected `SKILL.md` on demand. A warning therefore concerns discovery metadata, not proof that a selected skill body was truncated. See the [official skill loading model](https://developers.openai.com/codex/skills/) and [configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference#configtoml).

Keep these four states separate:

| State | Question to answer |
| --- | --- |
| Source | Which current `SKILL.md` files and descriptions does the repository or marketplace publish? |
| Installed cache | Which versioned plugin directory is this Codex installation actually loading, and does its content match the source or release? |
| Native CLI inventory | What does an initialized app-server `skills/list` call with `forceReload: true` report for this working directory and effective configuration? |
| Session | Did a fresh CLI or App session using that inventory display shortening, select the expected skill, and read its full body? |

For the native inventory, record enabled entries only, group their counts by `pluginId` (with repository, user, admin, and system entries kept distinct), and list the longest descriptions with their resolved paths. This finds the plugin or scope consuming the catalog without guessing from checked-out files. Resolve symlinks and versioned cache paths before comparing content. A CLI result proves the CLI configuration and model tested; it does not prove the Codex App used the same catalog. If stderr warning capture is unavailable, record the warning as `unobserved`, not absent.

Apply remedies in this order:

1. Update OMJ, start a fresh session, and repeat the same-model, same-configuration inventory and smoke protocol in [the repository smoke guide](https://github.com/S-jooyoung/oh-my-joy/blob/main/docs/EVALS.md#codex-native-skill-catalog-smoke).
2. If the combined catalog still shortens, disable only a user-selected nonessential external skill. Resolve the current installed `SKILL.md` path first; versioned cache paths can change after an upgrade. The official full-file override is:

   ```toml
   [[skills.config]]
   path = "/absolute/current/path/to/nonessential-skill/SKILL.md"
   enabled = false
   ```

   Restart Codex and read back `skills/list`. To restore it, keep the same resolved path and set `enabled = true` (or remove that exact override), restart, and verify the entry returned.
3. Consider a temporary `skills.max_context_tokens` comparison only when shortening persists under the same model and configuration **and** the effective catalog budget is confirmed below `10000`. An unknown budget is not evidence that it is low. Explicit values are capped at `10000`:

   ```toml
   [skills]
   max_context_tokens = 10000
   ```

   Restore the prior value after the comparison and repeat `skills/list` plus the smoke. Do not apply this or any other user-global configuration change automatically.

`allow_implicit_invocation: false` changes whether a skill may be selected from an unqualified prompt; it is not documented as catalog-context savings and is not a remedy for this warning. This diagnosis adds no setup behavior: `$oh-my-joy:setup --check` remains read-only, and normal setup still changes only explicitly selected items.

## Selected integrations and project files

Bundle concrete missing items into one structured choice. Each option names the files or exact command that will change. A directly requested setup item already has authorization; do not ask about it again.

- Plugin integrations: inspect the available marketplace/catalog and installed CLI help, then use `codex plugin add <verified-plugin>@<verified-marketplace> --json` for the chosen entry. Do not invent a Figma/Context7 marketplace identifier. Read back the installed plugin and exposed capability.
- MCP integrations: use the chosen provider's official setup instructions and the current `codex mcp add` syntax. Propose its exact transport and URL/command before modifying registration. Keep authentication in the host's supported flow.
- Browser tooling: when selected and no capture backend exists, install `playwright-cli` with its verified package command or register the chosen MCP. One working backend is sufficient.
- `.omj/fe-context.md`: follow [the shared declaration format](../skills/frontend-fundamentals/references/fe-acceptance.md). Reference existing rules through `contextDocs:`. Detect a real token file before populating `tokensPath`; leave `acceptance` and `decisions` empty and detected verification commands commented until the project adopts them.
- `.omj/.gitignore`: preserve existing entries and add `baselines/` and `goals/` when selected. Do not ignore all of `.omj/`; the declaration and chosen answer style remain shareable.
- `docs/DESIGN.md`: after the declaration is accepted, offer an empty scaffold for brand personality, color/spacing use, composition, and Figma naming. Reuse existing design docs when present, otherwise create the agreed file and link `designDocPath:` in fe-context. Do not invent brand decisions.

Global plugin/MCP/package changes require selection of that exact item. Project setup does not otherwise edit user-global Codex configuration or any Claude settings. Unselected items remain guidance only. Setup never grants itself additional host permissions.

## Frontend hooks

Current Codex [hook input](https://learn.chatgpt.com/docs/hooks) identifies patch writes as `tool_name: apply_patch` with patch text in `tool_input.command`. Claude's `tool_input.file_path` hooks cannot be installed unchanged.

For selected checks:

1. Require a trusted Git worktree and confirm project hooks are supported by the installed Codex version. If unsupported, report the limitation; do not fabricate registration or call an unverified install complete.
2. Copy [the Codex adapter](../templates/hooks/codex-post-tool-use.mjs) into `.codex/hooks/`, together with selected `check-design-tokens.mjs` and/or `check-story-exists.mjs` from the same template directory. Propose tokens only for a declared store and Story checking only where Storybook is used.
3. Merge [the hook registration template](../templates/codex/hooks.json) into `.codex/hooks.json`. Preserve unrelated hooks and avoid duplicate OMJ handlers. Merge without moving anything already there: append OMJ's group after the event's existing groups, replace an existing OMJ handler in place, and never reorder or remove other groups or handlers, because Codex keys each hook's trust by its position in the file, so a shifted entry silently returns to awaiting trust. Before removing an OMJ handler that sits ahead of other entries, say which entries will return to awaiting trust. Both the POSIX command and Windows `commandWindows` PowerShell variant resolve the Git root because hooks run with the session's possibly nested working directory. Confirm Node, Git, and the selected host shell are available.
4. Compare existing copies before replacing them. Preserve user customizations; describe a differing copy and obtain a selected replacement rather than silently overwriting it.
5. In a disposable project fixture, send one real-shaped PostToolUse payload to the installed copy and verify JSON warning/context with exit 0. Verify a token-reference/no-declaration case is silent. Confirm project discovery and each hook definition's trust separately with the native hook inspection surface. Project trust does not automatically trust a new hook definition: respect the host's review gate and report `configured, awaiting hook trust` until it is trusted. Editing OMJ's own entry later returns it to awaiting hook trust as well. A successful subprocess alone does not prove host execution.

The adapter parses native patch envelopes and standalone `apply_patch` heredocs. It does not execute input or guess targets from arbitrary Bash commands, MCP calls, or `tool_response`. Deleted and out-of-project paths are skipped. These checks are advisory and fail open; they are not exhaustive write enforcement. No plugin-level automatic hook is installed.

Two Claude setup items have no Codex counterpart and are skipped with guidance: the opt-in team evidence gate hook (`templates/hooks/task-completed-evidence.mjs`, a Claude `TaskCompleted` hook) and the helper bookkeeping allowlist (Claude `permissions.allow` rules in `.claude/settings.local.json`). In Codex a role's `evidence:` line comes back in its completion message, the ledger remains the proof, and helper calls use the host's normal approval flow.

## Cross-host review

Codex setup offers the same opt-in declaration as Claude setup, with the hosts swapped: detect the Claude Code CLI with `command -v claude`, explain that the ultragoal review then sends the plan and the diff to a second model provider and costs a second call, offer `preferred` (a recorded same-host fallback when Claude cannot run) or off, and save any selection using [execution configuration](EXECUTION-CONFIG.md) in the selected scope. Honor legacy declarations in `.omj/fe-context.md`. In a Codex session the author host is `codex` and the reviewer call is `claude -p --agent oh-my-joy:critic`; the procedure is [CROSS-HOST.md](CROSS-HOST.md). The declaration is shared, so a project that turned it on from either host has it on for both.

## Answer style in CLI and App

Codex uses [project instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md) for this capability. On selection, copy the body of [OMJ's shared answer style](../output-styles/oh-my-joy.md), without YAML frontmatter, into `.omj/answer-style.md`. Inspect an existing copy before updating it.

The effective root instruction file is `AGENTS.override.md` when it exists, otherwise `AGENTS.md`. Preserve every unrelated instruction and append or update only this block:

```md
<!-- OMJ:ANSWER-STYLE:START -->
Read `.omj/answer-style.md` for the project's selected response style. Keep all other coding and repository instructions in force.
<!-- OMJ:ANSWER-STYLE:END -->
```

Do not replace the instruction file, add duplicate blocks, or change `model_instructions_file`/global `developer_instructions`. If an existing override or nested instruction supersedes the block, report that effective scope instead of claiming project-wide activation. Read back the preserved instructions and copied style, then use a new session to prove loading.

## Codex CLI status indicators

Codex CLI supports a native footer through [TUI configuration](https://learn.chatgpt.com/docs/config-file/config-reference). The status-line choice explicitly applies user-globally. On selection, resolve `$CODEX_HOME/config.toml`, falling back to `~/.codex/config.toml` when unset, and merge this there, preserving existing keys and tables:

```toml
[tui]
status_line = ["model-with-reasoning", "git-branch", "context-remaining", "five-hour-limit", "weekly-limit"]
```

Back up an existing global file before editing only `tui.status_line`; create the parent/file only when selected. Inspect an existing `status_line` and describe its replacement in the selection; replace a custom list only when that replacement is selected. Preserve comments and unrelated settings, including other `[tui]` keys. Report project `.codex/config.toml` overrides and their effective scope; do not automatically delete or rewrite them. Global status setup works outside Git without project trust, project scaffolding, or a project receipt. With no project, skip project-only items. With the item unselected, leave both global and project files untouched. `--check` only inspects existing files: no questions, backups, directory creation, installation, or receipt writes. Use the installed schema/item list rather than inventing keys; verify that Codex accepts the resulting global configuration. The native `/statusline` picker is also available in the CLI.

This displays supported model, branch, context, and quota indicators. It does not run the Claude HUD bundle or promise identical Claude subscription metrics. Codex App has no documented custom TUI footer: preserve the selected global configuration for CLI use and report the App limitation, without claiming a custom in-app HUD was installed.

## Finish and optional support

Only inside a project, record a selected setup receipt under `.omj/setup.json` with changed items and verification gaps. `--check` does not write this receipt. Subsequent checks compare current files, not merely that receipt's timestamp.

As in Claude setup, an optional GitHub star can be offered separately after setup succeeds. Check authentication and current star read-only first; an explicit “star it” choice is the only authority for `gh api user/starred/S-jooyoung/oh-my-joy -X PUT`. Declining, authentication failures, and API failures never block setup. Do not post any other message.

Report actual installed/configured/verified states, changed files, and any restart or missing host capability. New plugin/components may need a new Codex session; a configured entry is not proof that the current session has loaded it.

## Team preferences and question UI

Follow [execution configuration](EXECUTION-CONFIG.md) for the shared JSON files, precedence, validation and selection-preserving setup. Use [adaptive questions](ADAPTIVE-EXECUTION.md#questions) to distinguish a usable picker from a text-only async question. Check mode remains read-only. Do not enable experimental Codex question features without a selected setup action.

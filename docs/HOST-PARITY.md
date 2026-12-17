# Claude Code and Codex capability inventory

OMJ supports both hosts from one repository. Workflow names alone are insufficient: the adapter must preserve the actual operation, approval scope, and evidence. This inventory covers every Claude entry point and the host-specific setup assets as of 2026-09-09.

| Capability | Claude Code | Codex | Contract / validation |
| --- | --- | --- | --- |
| Interview, plan, execution/resume | `commands/deep-interview.md`, `ralplan.md`, `ultragoal.md` | matching `skills/*/SKILL.md` adapters | Shared command contracts and goal-state tests |
| [Planning brief](EXECUTION-HANDOFF.md#planning-brief) | Inline read-only research with the existing question tool | Use an available picker or numbered text. Allow one native read-only researcher for substantial independent work within capacity. | Both retain settled answers, compare alternatives in chat, accept an optional @Plan brief and present one combined plan. See [capability checks](CODEX-SETUP.md#planning-capabilities). |
| Verification, shipping, setup | matching `commands/*.md` | all three matching adapters | Every adapter routes to the canonical contract or an explicit host mapping |
| Implementer, critic | `agents/*.md`; with Agent Teams on, implementers run as teammates on the shared task list and close tasks with an `evidence:` line through `TaskUpdate` | two internal role skills, dispatched through available native agent roles; no shared task list, so the evidence line comes back in the completion message | Each adapter reads its shared agent contract |
| Agent lifecycle | exploration subagents spawn without `name` by default; `ralplan` before its approval screen, `ultragoal` at close, and `ship` before verification list the session's agents with `ListAgents` and stop finished teammates with `TaskStop`, leaving peer sessions untouched | every native subagent is retired once its result is read; the same three points confirm none of this session's remains | `tests/workflow-contracts.test.mjs`; `CLAUDE_ONLY_CODEX_TOKENS` keeps `TaskStop` and `ListAgents` out of Codex adapters |
| Playbooks, principles, and reports | planned `ultragoal` runs and `ralplan` read `docs/principles/INDEX.md`; the playbook route reads `docs/playbooks/<type>.md` with the principles it names and hands one `critic` agent the `.omj/review/` files; every report follows `docs/REPORTING.md` | the same documents through the ultragoal and ralplan adapters; the reviewer is a native subagent carrying the critic contract | [ADAPTIVE-EXECUTION.md](ADAPTIVE-EXECUTION.md), [REPORTING.md](REPORTING.md); `tests/workflow-contracts.test.mjs` pins both hosts' bodies |
| Frontend fundamentals and references | bundled skill | same bundled skill | One shared rubric |
| Host discovery boundary | 6 canonical commands once; the shared rubric remains usable | 6 workflow adapters, 2 internal role adapters, and the shared rubric (9 skills total) | The 8 Codex-only adapters set `user-invocable: false` and `disable-model-invocation: true`; validator and manifest tests pin both flags |
| Repository operating rules | root `CLAUDE.md` | root `AGENTS.md` loads the same contract | Instructions verified in native Codex prompt input |
| Maintainer release | repo-local `/release` | repo-local `$oh-my-joy:release` in `.agents/skills/release/` | [Shared release contract](RELEASING.md), native skill discovery |
| Release readiness / stale-install diagnosis | `.claude/skills/release-checklist/` | `.agents/skills/release-checklist/` | Both hosts' caches, tag target, Release inventory hash, session readback |
| Project declaration and design documentation | setup scaffolds fe-context and optional design doc | same selected scaffolds in Codex setup | Existing rules are linked, acceptance axes remain project-owned |
| Dependency installation / doctor | selected Claude plugin, MCP, browser tools | selected verified Codex plugin/MCP commands and browser tools | Registration and actual exposed capability reported separately |
| Frontend advisory hooks | Edit/Write-family `file_path` payload | native `apply_patch` command parser plus selected canonical checks | Real subprocess tests, nested cwd, renamed files, silent/escape cases |
| Cross-host review (opt-in) | author host `claude`; the reviewer is `codex exec --sandbox read-only`, which writes its output through `-o` | author host `codex`; the reviewer is `claude -p --agent oh-my-joy:critic` with redirected output | [CROSS-HOST.md](CROSS-HOST.md); mode `preferred` (recorded same-host fallback); the helper hashes the reviewer's output and accepts a same-host review only with a `fallbackReason` (`tests/goal-state.test.mjs`) |
| Handed plan (worker session) | a user message naming a lead-approved plan file starts `ultragoal` without `ralplan` | the same rule through the ultragoal adapter | [CROSS-HOST.md](CROSS-HOST.md); the `OMJ-WORKER slug=… state=…` report line |
| Team evidence gate hook (opt-in) | `TaskCompleted` hook copied into `.claude/hooks/`, active only with `teamEvidenceGate: true` in fe-context; exit 2 keeps a marked task open without a passing `evidence:` line | skipped with guidance: no `TaskCompleted` event, the evidence line returns in the completion message | `tests/hooks/task-completed-evidence.test.mjs` runs the six gate cases as subprocesses; the conventions test pins the `gate` risk class and its fail-open crash guard |
| Helper bookkeeping allowlist (opt-in) | exact-prefix `permissions.allow` rules per bookkeeping verb in `.claude/settings.local.json`; `verify` excluded; `--check` reports stale paths | skipped with guidance: no `permissions.allow` file, helper calls use the host's approval flow | Setup body names the excluded verbs and the stale notice; the lead honors the same notice in ultragoal |
| Answer style | opt-in output-style selection | opt-in project instruction block plus the same copied style body | Preserves effective AGENTS override and all unrelated instructions |
| Session status indicators | selected user-global `statusLine` and copied HUD | selected user-global Codex CLI `tui.status_line` (`CODEX_HOME` or `~/.codex`) | Exact supported config accepted by native app-server readback |
| Optional support / setup receipt | explicit star choice and setup receipt | same explicit choice; project-local receipt | No implicit external mutation; check mode stays read-only |

The two maintainer skills are repository-local: native `skills/list` reports `scope: repo`, `pluginId: null`, and their `.agents/skills/` paths in this checkout, and neither appears when the working directory is `/tmp`. They do not expand the published six-workflow plugin inventory.

## Repaired behavioral gaps

- `ship` preserves normal fast-forward pushes. An explicit or unambiguous established base is reused; only a real unresolved base choice asks the user.
- The Codex hook adapter translates the current `tool_input.command` payload; copying Claude's `file_path` implementation alone did not produce warnings.
- Release output no longer suggests a second branch creation or broad staging. Inventory hashes exclude runtime state so it cannot masquerade as changed released content.

## Distribution and access

The [portable OpenAI package](https://developers.openai.com/plugins/build/plugins) and the compatibility manifest expose the same interface and opt-in setup action. The local marketplace serves a versioned runtime subset. Claude continues to use the original marketplace and commands. [Release verification](RELEASING.md#6-verify-installed-content) checks each installation against its source.

| Capability | Local Codex | ChatGPT Cloud |
| --- | --- | --- |
| Interview and brief | Use available picker or text | Requires account installation and supported skills. Use supplied material when no repository is available. |
| Technical plan | Inspect the working tree | Verify against accessible sources only. Identify unanswered questions. |
| Implementation and verification | Requires tools, Git, Node.js and permissions | Depends on the running environment and its permissions. Local tools and credentials do not travel with the plugin. |
| Resume | Requires the original checkout and ledger | Unavailable without access to the same checkout and evidence. |
| Independent review | Check effective instructions and available reviewer separately | A missing or prohibited reviewer leaves planned work open. |

The local installation does not register a plugin with an account. A separate upload uses only the inner plugin folder and still requires host testing. See [OpenAI environment boundaries](https://learn.chatgpt.com/docs/plugins).

## Runtime boundaries

[Codex project skills](https://learn.chatgpt.com/ko-KR/docs/build-skills) use `.agents/skills/`. The plugin's own published skills remain under the manifest's `skills/` directory; no duplicate maintainer copy is added under `.codex/skills/`.

Claude discovers plugin commands and skills through separate component paths. The canonical `skills/` root therefore stays in place for Codex, while its 8 host-only adapters use both Claude discovery controls: `user-invocable: false` removes them from the command menu and `disable-model-invocation: true` prevents model selection. The shared `frontend-fundamentals` skill omits both flags. Setting only one flag leaves the other exposure path open; relocating the root would change the existing Codex manifest and relative references, and adding another manifest skills path is additive rather than a replacement. See Claude's [skill frontmatter](https://code.claude.com/docs/en/skills#frontmatter-reference) and [plugin component path](https://code.claude.com/docs/en/plugins-reference#component-path-fields) references.

[Codex hooks](https://learn.chatgpt.com/docs/hooks) and [project instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md) supply the supported equivalents for event advice and response conventions. Hooks are advisory, or an opt-in gate that a project declares, not exhaustive enforcement; unknown shell writes and unsupported event paths are not guessed. [Codex setup](CODEX-SETUP.md) defines the exact copied files and opt-in registration.

The [Codex TUI footer](https://learn.chatgpt.com/docs/config-file/config-reference) is CLI-only. Codex App has no documented custom HUD slot or Claude-style output-style picker. App users still share plugin skills, project instructions, and supported hooks. OMJ does not claim the Claude HUD bundle runs inside Codex or that host-specific quota displays are identical.

## Evidence

The source compatibility gate used temporary fixtures and did not refresh an installed plugin. Claude Code 2.1.266 showed all 10 canonical workflows exactly once in its real command menu; invoking `deep-interview` with an empty body dispatched the canonical command body byte-for-byte after plugin-root expansion and called no tools. Codex CLI 0.153.4 received the temporary `skills/` tree through the app-server process extra-root mechanism: initialized `skills/list` returned all 14 skills enabled, and native explicit skill inputs for `deep-interview` and `critic` read their linked canonical command and agent bodies successfully. The ignored local evidence is retained under `.omj/goals/claude-command-dedup/evidence`; tracked documentation does not link to that runtime path.

Earlier setup evidence remains valid: local Codex CLI 0.153.4 accepted both maintainer skills through initialized app-server `skills/list` with `forceReload: true`, including the repository-only scope. A non-persistent configuration override was read back with the exact five selected status indicators. Native `hooks/list` also discovered the project handler from a nested cwd and reported it as enabled but untrusted; configuration and project trust do not bypass per-hook trust. No plugin installation, user-global configuration update, or release was needed for these checks.

`tests/host-parity.test.mjs` covers the entry-point inventory, references, and opt-in setup assets. `tests/hooks/codex-post-tool-use.test.mjs` runs copied hook installations as subprocesses. The hook tests include a twelve-level nested cwd. The Windows PowerShell command is supplied through `commandWindows`; Windows execution and trusted native hook dispatch were not exercised on this macOS machine. Release and inventory regressions cover deterministic cuts and runtime-state exclusion. Host-visible changes still require a new session where the runtime does not reload them automatically.

## Adaptive execution parity

Both hosts resolve the same execution config and route contract. Small local work can run directly; explicit planning, approved plans and resumes keep their gates. Question UI is capability-dependent: verify an actual selectable answer in each host/mode, and label text-only fallbacks. Contract/unit tests do not certify live rendering.

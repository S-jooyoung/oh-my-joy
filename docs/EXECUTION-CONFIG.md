# Execution configuration

Configure through `/oh-my-joy:setup` (Claude) or `$oh-my-joy:setup` (Codex). No budget question is required.

| Key | Values | Default |
| --- | --- | --- |
| `maxWorkers` | positive integer | `2` |
| `crossReview` | `off`, `preferred` | `off` |
| `models` | optional `codex` and `claude` model IDs | host defaults |

The removed keys `leader`, `workers`, and `runtime`, and the removed value `crossReview: required`, are reported as warnings. `required` resolves to `preferred`, so `ultragoal` repeats the warning in its report: a project that asked for a blocking review now gets one that may fall back to the same host, and the user should see that instead of finding out later.

Personal file: `~/.config/oh-my-joy/config.json`. Project file: `.omj/config.json`. Resolution is explicit task override, project, personal, default. Model entries merge per host. Never store credentials here. Only offer model IDs confirmed available by the active host; an absent model keeps the host default. No model-family routing is inferred from an installed CLI.

The legacy `.omj/fe-context.md` `crossReview` declaration is project-level. Explicit JSON project/request values win, and the helper prints conflicts. Existing ledgers retain their bound review mode. Keep frontend context in fe-context; do not move unrelated declarations during setup.

## Setup procedure

1. Inspect both files and the available host capabilities. Run `node <plugin-root>/scripts/execution-config.mjs --check` from the target directory; it finds the Git root, or uses cwd outside Git. It reads only and reports effective values, source labels, paths and conflicts. Missing CLI authentication is separate from an executable existing.
2. Offer maximum workers using the question rules in [adaptive execution](ADAPTIVE-EXECUTION.md). Model overrides are optional. Show the current values and ask which scope to save; default to project unless the user requested a personal default. Reuse choices already authorized.
3. Merge only selected keys with the existing JSON. Preserve unrelated supported keys, make a backup before replacing an existing file, and use an atomic temporary-file rename. On malformed JSON, show the error and preserve it until a repair is explicitly selected. An unknown key is an error, never a silently ignored setting; a removed key is the warning above. Read-only check mode writes no backup, receipt, directory, or config.
4. Run the helper again and report the effective result, including overrides from other scopes. Re-running the same choices preserves the same values. Changes apply to new work; an active task keeps its captured configuration until a deliberate reconfiguration with all workers reconciled.

## Runtime inputs

`--resolve` reads a request-override JSON object from stdin, where empty input means no overrides, and loads the same files. `--capacity` reads `{maxWorkers, hostLimit?, active:[{id,state}]}`. Both return JSON and are read-only. Pass JSON through stdin, not shell interpolation. All helpers are dependency-free Node modules; they neither start agents nor bypass permissions.

`maxWorkers` excludes the lead and includes every OMJ-managed interview researcher, implementer and reviewer in this task, across both hosts. `starting`, `running`, `waiting`, and `unknown` consume a slot. Only confirmed `stopped` frees one. The actual host limit can lower the configured maximum. Unrelated user sessions are not controlled and machine-wide capacity is not promised. Nested dispatch is prohibited. At one slot, implementation and review run sequentially.

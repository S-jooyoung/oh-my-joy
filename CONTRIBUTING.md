# Contributing

oh-my-joy is a Claude Code and Codex plugin whose **behavior is declared in Markdown**. There is little code and the docs are the spec, so most of this repo's discipline is about "what must change together in the same commit".

## Getting started

```bash
git clone https://github.com/S-jooyoung/oh-my-joy.git
cd oh-my-joy
npm test                 # no install step — Node 20+ is all you need
npm run validate-plugin  # manifest + command/agent/skill frontmatter conformance
```

`npm run eval` runs the behavioral eval cases (native `claude plugin eval` when enabled, otherwise the `claude -p` fallback runner); it costs tokens and needs a logged-in `claude`, so it is not part of `npm test`.

`validate-plugin` always validates both the Claude and Codex manifests, the exact Codex skill inventory, cross-runtime version parity, and safety boundaries. When the Claude Code CLI is present it also runs `claude plugin validate --strict`; the one accepted warning is documented at the top of `scripts/validate-plugin.mjs`. The CLI's plugin directory checks (such as a missing listing icon) print as `!` advisories and do not fail the run, as the CLI itself does not count them toward its result.

To try it as a plugin in Claude Code:

```
/plugin marketplace add <local path to this repo>
/plugin install oh-my-joy@omj
```

For Codex, build a dedicated local marketplace outside the checkout. Use a new location with an existing parent. Use a disposable Codex profile when another source already owns `omj`. Start a new thread after installation.

```bash
npm run package:plugin -- --out "$HOME/joy-market"
codex plugin marketplace add "$HOME/joy-market"
codex plugin add oh-my-joy@omj
```

The packer uses current bytes of tracked runtime files. Add new runtime paths to Git before building. Only the selected files under `versions/<version>/oh-my-joy` belong to the portable plugin. Keep the marketplace outside any upload. Validate the exact installed copy with `node scripts/package-plugin.mjs verify --dir <installed-path>` from the source checkout. A development build does not establish release provenance.

For an update, build into the registered root again and repeat only `codex plugin add oh-my-joy@omj`. A changed build of the same version requires a fresh test root and profile. A failed build preserves the prior catalog. An interrupted process may leave a lock or a staging directory. Confirm no writer is active before moving those remnants out for inspection. See [release verification](docs/RELEASING.md#6-verify-installed-content) for release and rollback checks.

## Reporting a security problem

Not here, and not in a public issue — use [private reporting](https://github.com/S-jooyoung/oh-my-joy/security/advisories/new). [SECURITY.md](SECURITY.md) describes what is in scope; the short version is that over-broad `allowed-tools` grants and shell injection in `scripts/`/`templates/hooks/` are the real risk classes here, while a permission prompt you did not expect is usually the design working.

## Never do these

- **Never create `hooks/hooks.json`.** The moment it exists, hooks auto-fire in *every* repo that enables the plugin. Hook scripts are templates in `templates/hooks/`; activation happens only when `/oh-my-joy:setup` copies them into a consuming project (opt-in). This invariant is test-enforced.
- **Never leave AI signatures in commit messages.** No `Co-Authored-By: Claude`, no "Generated with …".
- **Never declare a tool in `allowed-tools` that the body's procedure does not call.** Deliberately not pre-approving dangerous execution is itself a safety gate (the permission prompt becomes the user's confirmation point).

## What must change together

When you add or change a feature, put all three of the following in **the same commit**. Changing only code without the docs is incomplete.

1. **README** — `README.md` (EN) and `README.ko.md` (KO) **at the same time**. The two files keep the same structure and the same canonical facts.
2. **CHANGELOG** — 1 change = 1 entry.
3. **`docs/PRINCIPLES.md`** — only when a principle, design decision, or mental model changes. Keep its opening decision table in sync with the principle sections in the same commit.
4. **`evals/`** — when a command body's behavior changes, add or update the eval case that observes it, and paste the before/after score into the PR's test plan. `docs/EVALS.md` explains the loop.

`tests/docs-consistency.test.mjs` checks the mechanically verifiable part of this discipline (README parity, link reachability, release links, command-list consistency).

## Commits

- Conventional Commits: `<type>(<scope>): <subject>` — `feat`/`fix`/`chore`/`docs`/`refactor`/`test`/`ci`.
- **In English, concise.** The subject says what changed; the body says **why** (what problem existed, which alternatives were rejected).
- **1 commit = 1 concern + that concern's doc updates.** Only the release cut (version bump + CHANGELOG finalization) gets its own commit.

## Adding a new command

- File: `commands/<name>.md`. Naming has one axis — every command uses an unprefixed kebab-case basename (`ralplan`, `verify`, `ship`, …); an `omj`-prefixed basename is blocked by tests (the plugin-name namespace already brands the command, so an in-name prefix would double it). In docs, commands are always written as the canonical `/oh-my-joy:<name>` invocation (bare notation is blocked by tests).
- frontmatter: `description`, `argument-hint`, `allowed-tools` (**least privilege** — if read-only, do not include `Write`/`Edit`/`Bash`).
- The SoT for behavior is that file's body. Other docs only summarize/link and never redefine thresholds or rules.
- Add it to the README (EN/KO) command tables — tests fail if it is missing.
- Write the body to the prompting guide: what to do and why, no shouted imperatives, examples inside `<example>` tags. `tests/prompt-style.test.mjs` checks the mechanical part; `tests/token-budget.test.mjs` fails when the always-on description cost outgrows the budget, so trim elsewhere or raise the budget in a reviewed commit.
- Add an eval case under `evals/<name>-…/` that observes the body's promise (`docs/EVALS.md`).

## Releases

**The one-command way.** Claude maintainers use repo-local `/release`; Codex maintainers use `$oh-my-joy:release` from `.agents/skills/release/`. Both read [the shared release contract](docs/RELEASING.md): prepare the cut, verify and independently review it, create the release PR, wait for CI, merge when authorized, verify the automatic tag/Release, and refresh already-installed Claude/Codex copies. Existing explicit release authority is reused; `--pr-only` stops at PR readback. The two hosts also have a repository-local `release-checklist` skill for read-only readiness and stale-install diagnosis.

**Deployment model.** The marketplace (`/plugin install oh-my-joy@omj`) does not consume tags; it shallow-clones main HEAD, but **`version` in `plugin.json` is the deployment gate** — until that string changes, existing installs keep their cached version (manual force-update aside). In other words, **the moment a version bump merges to main is the deployment**; tags and GitHub Releases are human-readable history labels. Features piling up on main do not reach users until a release is cut.

Procedure:

1. Describe changes under `[Unreleased]` as usual — prose is human-written (no auto-generation).
2. `node scripts/release.mjs cut --version X.Y.Z` → finalizes the CHANGELOG section, the link definitions, and all version occurrences (Claude, Codex and portable manifests / marketplace ×2 / package.json) in one deterministic transform. Review the diff and polish the prose.
3. On a `release/vX.Y.Z` branch, commit `chore(release): vX.Y.Z` → open a PR with the same title → merge after CI is green.
4. **Tagging and the GitHub Release are automatic** — on the merge push, `.github/workflows/release-tag.yml` attaches the plugin.json version's tag to the just-merged main commit and publishes a Release with that CHANGELOG section as its body. **Manual `git tag` is forbidden** — the incident where the v0.4.0 tag landed on an orphan commit off main is the reason for this rule (partial failures heal via a manual workflow re-run; the logic is idempotent and main-ref-only). A state where the current version's tag exists but the GitHub Release does not (releases predating the automation) is backfilled on the next main push — intended behavior.

**Local apply (maintainers).** Follow [the per-host update and content-verification steps](docs/RELEASING.md). Use marketplace upgrade only for Git-backed Codex sources. Verify whole checkouts against the GitHub Release hash and generated packages against the runtime files from that verified tag. Confirm loading in a new session. Version equality alone is insufficient.

`metadata.version` in bundled skills (`skills/*/SKILL.md`) is an independent semver unrelated to the plugin version — maintain it alongside skill content or reference changes; the deterministic release cut does not rewrite it.

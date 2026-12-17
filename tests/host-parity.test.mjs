import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { parseFrontmatter, readRepoFile, repoPath } from './helpers/repo.mjs';

describe('Claude/Codex capability parity', () => {
  it('every repo-local Claude command and skill has one discoverable Codex counterpart', () => {
    const commands = readdirSync(repoPath('.claude/commands')).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3));
    const skills = readdirSync(repoPath('.claude/skills')).filter(name => existsSync(repoPath('.claude/skills', name, 'SKILL.md')));
    const expected = [...new Set([...commands, ...skills])].sort();
    const actual = readdirSync(repoPath('.agents/skills')).sort();
    assert.deepEqual(actual, expected);
    for (const name of expected) {
      const source = readRepoFile('.agents/skills', name, 'SKILL.md');
      assert.equal(parseFrontmatter(source).name, name);
      assert.match(source, /docs\/RELEASING\.md/);
      assert.doesNotMatch(source, /\b(?:AskUserQuestion|ExitPlanMode|CLAUDE_PLUGIN_ROOT)\b/);
      assert.equal(existsSync(repoPath('.codex/skills', name, 'SKILL.md')), false, 'no duplicate compatibility discovery root');
      assert.equal(existsSync(repoPath('skills', name, 'SKILL.md')), false, 'maintainer commands must not become consuming-project workflows');
    }
  });

  it('all public workflow and internal role adapters reference their maintained source', () => {
    for (const file of readdirSync(repoPath('commands')).filter(f => f.endsWith('.md'))) {
      const name = file.slice(0, -3);
      const source = readRepoFile('skills', name, 'SKILL.md');
      const contract = name === 'setup' ? 'docs/CODEX-SETUP.md' : `commands/${file}`;
      assert.ok(source.includes(contract), name);
    }
    for (const file of readdirSync(repoPath('agents')).filter(f => f.endsWith('.md'))) {
      assert.ok(readRepoFile('skills', file.slice(0, -3), 'SKILL.md').includes(`agents/${file}`), file);
    }
  });

  it('exposes each workflow once in Claude while retaining the Codex skill inventory', () => {
    const commands = readdirSync(repoPath('commands')).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3));
    const roles = readdirSync(repoPath('agents')).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3));
    const skills = readdirSync(repoPath('skills')).filter(name => existsSync(repoPath('skills', name, 'SKILL.md')));
    assert.deepEqual(skills.sort(), [...commands, ...roles, 'frontend-fundamentals'].sort());
    for (const key of ['user-invocable', 'disable-model-invocation']) {
      const exposed = skills.filter(name => {
        const fm = parseFrontmatter(readRepoFile('skills', name, 'SKILL.md'));
        return key === 'user-invocable' ? fm[key] !== 'false' : fm[key] !== 'true';
      });
      assert.deepEqual(exposed, ['frontend-fundamentals'], key);
      assert.equal(new Set([...commands, ...exposed]).size, commands.length + exposed.length);
    }
  });

  it('Codex project instructions bridge to the existing shared repository contract', () => {
    assert.match(readRepoFile('AGENTS.md'), /\[CLAUDE\.md\]\(CLAUDE\.md\)/);
    assert.match(readRepoFile('AGENTS.md'), /\.agents\/skills/);
  });

  it('the packaged project hook matcher covers actual Codex writes without auto-firing', () => {
    const template = JSON.parse(readRepoFile('templates/codex/hooks.json'));
    const groups = template.hooks.PostToolUse;
    assert.equal(groups.length, 1);
    const matcher = new RegExp(groups[0].matcher);
    assert.ok(matcher.test('apply_patch'));
    assert.ok(matcher.test('Bash'));
    assert.equal(matcher.test('Read'), false);
    assert.match(groups[0].hooks[0].command, /git rev-parse --show-toplevel/);
    assert.match(groups[0].hooks[0].commandWindows, /powershell.*Join-Path.*git rev-parse --show-toplevel/);
    for (const script of ['codex-post-tool-use.mjs', 'check-design-tokens.mjs', 'check-story-exists.mjs']) {
      assert.ok(existsSync(repoPath('templates/hooks', script)), script);
    }
    assert.equal(existsSync(repoPath('hooks/hooks.json')), false);
    assert.equal(existsSync(repoPath('.codex/hooks.json')), false);
  });

  it('diagnoses planning without equating tool discovery with a rendered choice', () => {
    const guide = readRepoFile('docs/CODEX-SETUP.md');
    assert.match(guide, /0\.176\.0/);
    assert.match(guide, /request_user_input/);
    assert.match(guide, /rendering unverified/);
    assert.match(guide, /read-only research/);
    assert.match(readRepoFile('skills/setup/SKILL.md'), /planning capabilities/);
  });

  it('setup preserves opt-in choices and declares executable style/footer mappings', () => {
    const setup = readRepoFile('docs/CODEX-SETUP.md');
    assert.match(setup, /--check.*never asks.*mutates/);
    assert.match(setup, /output-styles\/oh-my-joy\.md/);
    assert.match(setup, /AGENTS\.override\.md/);
    assert.match(setup, /OMJ:ANSWER-STYLE:START/);
    assert.match(setup, /\[tui\][\s\S]*status_line/);
    assert.match(setup, /Codex App has no documented custom TUI footer/);
    assert.match(setup, /\$CODEX_HOME\/config\.toml/);
    assert.match(setup, /~\/\.codex\/config\.toml/);
    assert.match(setup, /outside Git without project trust/);
    assert.match(setup, /Do not launch `codex plugin list` or other Codex subprocesses/);
    assert.match(setup, /do not automatically delete or rewrite/);
    assert.match(setup, /unselected, leave both global and project files untouched/);
    assert.match(setup, /no questions, backups, directory creation, installation, or receipt writes/);
    const claude = readRepoFile('commands/setup.md');
    assert.match(claude, /user-global `~\/\.claude\/settings\.json` target/);
    assert.match(claude, /replace a custom statusLine only when that replacement was selected/);
    assert.match(claude, /Global HUD setup works outside Git/);
  });
});

it('Codex setup diagnoses authority separately from tool discovery without attempting a review', () => {
  const adapter = readRepoFile('skills/setup/SKILL.md');
  const guide = readRepoFile('docs/CODEX-SETUP.md');
  assert.match(adapter, /review permissions/);
  assert.match(adapter, /--check.*read-only.*do not ask.*without launching Codex/);
  assert.match(guide, /AGENTS\.override\.md.*independent review/);
  assert.match(guide, /blocked by policy.*cannot close/);
  assert.match(guide, /never count self-review/);
  assert.match(guide, /leader.*workers.*runtime.*ignored/);
  assert.match(guide, /crossReview: off.*valid/);
  assert.match(guide, /execution-config\.mjs --check/);
  assert.match(guide, /unverified.*no probe/);
  assert.match(guide, /no backup, receipt or configuration change/);
});

it('Codex onboarding opens setup only on request and keeps cloud capability checks explicit', () => {
  const portable = JSON.parse(readRepoFile('plugin.json'));
  const settings = portable.extensions['com.openai'];
  assert.equal(settings.onboardingSkill, './skills/setup/SKILL.md');
  assert.equal(settings.interface.shortDescription, 'Plan, build, verify');
  assert.match(readRepoFile('docs/CODEX-SETUP.md'), /Cloud.*local checkout/);
  assert.match(readRepoFile('docs/CODEX-SETUP.md'), /installation alone.*no settings/);
});

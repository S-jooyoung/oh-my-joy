import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveConfig, loadConfig, dispatchCapacity } from '../scripts/execution-config.mjs';

test('request overrides project and personal settings without losing the other host model', () => {
  const result = resolveConfig({ personal: { crossReview: 'preferred', maxWorkers: 3, models: { codex: 'chosen' } }, project: { maxWorkers: 2, models: { claude: 'available' } }, request: { maxWorkers: 1 } });
  assert.equal(result.effective.crossReview, 'preferred');
  assert.equal(result.effective.maxWorkers, 1);
  assert.deepEqual(result.effective.models, { codex: 'chosen', claude: 'available' });
  assert.equal(result.sources.maxWorkers, 'request');
  assert.equal(result.sources.crossReview, 'personal');
});

test('invalid configuration blocks rather than silently changing team behavior', () => {
  for (const config of [{ maxWorkers: 0 }, { maxWorkers: 1.5 }, { maxWorkers: '2' }, { crossReview: 'sometimes' }, { maxWorker: 3 }, { models: [] }, { models: { other: 'model' } }]) {
    assert.throws(() => resolveConfig({ project: config }), undefined, JSON.stringify(config));
  }
  assert.throws(() => resolveConfig({ project: { teamSize: 2 } }), /project: unknown key teamSize/);
});

test('keys removed in 2.0 warn and stay out of the effective configuration', () => {
  const result = resolveConfig({ personal: { leader: 'codex', workers: 'mixed', runtime: 'herdr', maxWorkers: 3 } });
  assert.deepEqual(result.warnings, [
    'personal: leader was removed in 2.0 and is ignored',
    'personal: workers was removed in 2.0 and is ignored',
    'personal: runtime was removed in 2.0 and is ignored',
  ]);
  assert.deepEqual(Object.keys(result.effective).sort(), ['crossReview', 'maxWorkers', 'models']);
  assert.deepEqual(Object.keys(result.sources).sort(), ['crossReview', 'maxWorkers', 'models']);
  assert.equal(result.effective.maxWorkers, 3);
});

test('crossReview required resolves to preferred with a warning in config files and fe-context', () => {
  let result = resolveConfig({ project: { crossReview: 'required' } });
  assert.equal(result.effective.crossReview, 'preferred');
  assert.equal(result.sources.crossReview, 'project');
  assert.deepEqual(result.warnings, ['project: crossReview required was removed in 2.0; using preferred']);

  result = resolveConfig({ personal: { crossReview: 'off' }, legacyCrossReview: 'required' });
  assert.equal(result.effective.crossReview, 'preferred');
  assert.equal(result.sources.crossReview, 'fe-context');
  assert.deepEqual(result.warnings, ['fe-context: crossReview required was removed in 2.0; using preferred']);

  result = resolveConfig({ project: { crossReview: 'off' }, legacyCrossReview: 'required' });
  assert.equal(result.effective.crossReview, 'off', 'an explicit project value still wins');
  assert.deepEqual(result.warnings, [
    'fe-context: crossReview required was removed in 2.0; using preferred',
    'crossReview conflict: project=off, fe-context=preferred',
  ]);
});

test('reads isolated user and project configuration and diagnoses malformed JSON', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'execution-config-'));
  try {
    mkdirSync(path.join(root, '.config/oh-my-joy'), { recursive: true });
    mkdirSync(path.join(root, '.omj'));
    writeFileSync(path.join(root, '.config/oh-my-joy/config.json'), '{"maxWorkers":3,"leader":"codex"}');
    writeFileSync(path.join(root, '.omj/config.json'), '{"crossReview":"preferred"}');
    let result = loadConfig({ root, home: root });
    assert.equal(result.effective.maxWorkers, 3);
    assert.equal(result.effective.crossReview, 'preferred');
    assert.deepEqual(result.warnings, ['personal: leader was removed in 2.0 and is ignored']);
    writeFileSync(path.join(root, '.omj/config.json'), '{}');
    writeFileSync(path.join(root, '.omj/fe-context.md'), 'crossReview: "required" # keep independent review\n');
    result = loadConfig({ root, home: root });
    assert.equal(result.effective.crossReview, 'preferred');
    assert.ok(result.warnings.includes('fe-context: crossReview required was removed in 2.0; using preferred'));
    writeFileSync(path.join(root, '.omj/fe-context.md'), 'crossReview: typo\n');
    assert.throws(() => loadConfig({ root, home: root }), /invalid crossReview/);
    writeFileSync(path.join(root, '.omj/fe-context.md'), 'crossReview: off\n');
    writeFileSync(path.join(root, '.omj/config.json'), '{');
    assert.throws(() => loadConfig({ root, home: root }), /config.json/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('capacity includes reviewers, starting and uncertain workers until confirmed stopped', () => {
  const active = [{ id: 'implementer', state: 'running' }, { id: 'reviewer', state: 'unknown' }];
  assert.equal(dispatchCapacity({ maxWorkers: 2, active }), 0);
  assert.equal(dispatchCapacity({ maxWorkers: 3, hostLimit: 1, active }), 0);
  assert.equal(dispatchCapacity({ maxWorkers: 2, active: [{ id: 'done', state: 'waiting' }] }), 1);
  assert.equal(dispatchCapacity({ maxWorkers: 2, active: [{ id: 'done', state: 'stopped' }] }), 2);
  assert.throws(() => dispatchCapacity({ maxWorkers: 2, active: [active[0], active[0]] }), /duplicate/);
});

test('rejects the removed --route verb', () => {
  const script = fileURLToPath(new URL('../scripts/execution-config.mjs', import.meta.url));
  const facts = { clearGoal: true, noSensitiveChange: true, noPublicContractChange: true, noExternalWrite: true, deliverables: 1, targetFiles: 1 };
  const result = spawnSync('node', [script, '--route'], { input: JSON.stringify(facts), encoding: 'utf8' });
  assert.equal(result.status, 1, 'the route verb no longer answers');
  assert.match(result.stderr, /usage: node execution-config\.mjs \[--check\|--resolve\|--capacity\]/);
  assert.equal(result.stdout, '');
});

test('resolve reads empty stdin as no overrides', () => {
  const script = fileURLToPath(new URL('../scripts/execution-config.mjs', import.meta.url));
  const cwd = mkdtempSync(path.join(tmpdir(), 'omj-config-empty-'));
  try {
    const call = (verb, input) => spawnSync('node', [script, verb], { input, encoding: 'utf8', cwd });
    const braces = call('--resolve', '{}');
    assert.equal(braces.status, 0, braces.stderr);
    const empty = call('--resolve', '');
    assert.equal(empty.status, 0, 'empty stdin means no overrides: ' + empty.stderr);
    assert.equal(empty.stdout, braces.stdout);
    assert.equal(call('--resolve', ' \n').stdout, braces.stdout, 'whitespace alone is empty too');
    assert.equal(call('--capacity', '').status, 1, 'capacity still needs its input');
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

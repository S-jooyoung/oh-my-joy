import { it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync,
  rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { listTrackedFiles, repoPath } from './helpers/repo.mjs';

function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), 'package test-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const cwd = join(temp, 'source');
  const out = join(temp, 'market');
  const index = join(out, '.agents/plugins/marketplace.json');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  for (const file of listTrackedFiles().filter(f => !/^(evals|tests|hud|docs\/assets)\//.test(f))) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    copyFileSync(repoPath(file), join(cwd, file));
  }
  const git = (...args) => execFileSync('git', args, { cwd, env });
  git('init', '-q');
  git('add', '-f', '.');
  const run = (...args) => spawnSync(process.execPath, ['scripts/package-plugin.mjs', ...args], { cwd, env, encoding: 'utf8' });
  function pack() {
    const result = run('--out', out);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  }
  function reject(pattern, ...args) {
    const result = run(...args);
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, pattern);
  }
  return { cwd, out, index, run, pack, reject };
}

it('ships only runtime files, preserves every skill and detects changes overlooked by release hashes', t => {
  const { cwd, run, pack, reject } = fixture(t);
  writeFileSync(join(cwd, 'docs/principles/untracked.md'), 'private');
  const first = pack();
  assert.deepEqual(pack(), first);
  const dir = first.location;
  const info = JSON.parse(execFileSync(process.execPath, [repoPath('scripts/generate-inventory.mjs'), '--dir', dir]));
  assert.equal(info.plugin, 'oh-my-joy');
  assert.equal(info.version, first.version);
  assert.equal(info.sha256, first.sha256);
  const verify = ['verify', '--dir', dir];
  assert.equal(JSON.parse(run(...verify).stdout).sha256, first.sha256);
  for (const file of ['.git', 'docs/EVALS.md', 'docs/assets', 'commands/setup.md', 'docs/principles/untracked.md', 'scripts/release.mjs', '.agents']) {
    assert.equal(existsSync(join(dir, file)), false, file);
  }
  const skills = listTrackedFiles('skills/*/SKILL.md');
  assert.equal(skills.length, 9);
  for (const file of [...skills, 'scripts/goal-state.mjs', 'templates/codex/hooks.json']) {
    assert.deepEqual(readFileSync(join(dir, file)), readFileSync(repoPath(file)));
  }
  mkdirSync(join(dir, '.omj'));
  reject(/Unexpected directory/, ...verify);
  rmSync(join(dir, '.omj'), { recursive: true });
  symlinkSync('LICENSE', join(dir, 'alias'));
  reject(/link/, ...verify);
  rmSync(join(dir, 'alias'));
  appendFileSync(join(dir, 'LICENSE'), 'drift');
  reject(/content mismatch/, ...verify);
  rmSync(join(dir, 'LICENSE'));
  reject(/Incomplete/, ...verify);
});

it('preserves the active catalog on failure, then switches to the new validated version', t => {
  const { cwd, out, index, pack, reject } = fixture(t);
  const first = pack();
  const before = readFileSync(index, 'utf8');
  const args = ['--out', out];
  appendFileSync(join(cwd, 'LICENSE'), 'new');
  reject(/content mismatch/, ...args);
  assert.equal(readFileSync(index, 'utf8'), before);
  const next = first.version.split('.');
  next[2] = String(Number(next[2]) + 1);
  const version = next.join('.');
  for (const file of ['plugin.json', '.codex-plugin/plugin.json', '.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', 'package.json']) {
    const p = join(cwd, file);
    writeFileSync(p, readFileSync(p, 'utf8').replaceAll('"' + first.version + '"', '"' + version + '"'));
  }
  mkdirSync(join(out, '.package-lock'));
  reject(/EEXIST/, ...args);
  rmSync(join(out, '.package-lock'), { recursive: true });
  const file = join(cwd, 'skills/setup/SKILL.md');
  const original = readFileSync(file);
  appendFileSync(file, '\n[missing](../missing.md)');
  reject(/unpackaged link/, ...args);
  assert.equal(readFileSync(index, 'utf8'), before);
  writeFileSync(file, original);
  assert.equal(pack().version, version);
  assert.equal(JSON.parse(readFileSync(index)).plugins[0].source.path, './versions/' + version + '/oh-my-joy');
  assert.ok(existsSync(join(first.location, 'LICENSE')));
});

it('rejects source and destination escapes and unrelated catalogs', t => {
  const { cwd, out, index, pack, reject } = fixture(t);
  reject(/outside/, '--out', join(cwd, 'nested'));
  mkdirSync(out);
  writeFileSync(join(out, 'unrelated'), '');
  reject(/dedicated/, '--out', out);
  rmSync(join(out, 'unrelated'));
  symlinkSync(cwd, join(out, 'versions'), 'dir');
  reject(/Unsafe directory/, '--out', out);
  rmSync(join(out, 'versions'));
  pack();
  writeFileSync(index, '{"name":"other"}');
  reject(/Unmanaged/, '--out', out);
  assert.equal(JSON.parse(readFileSync(index)).name, 'other');
  const docs = join(cwd, 'docs');
  renameSync(docs, docs + '-real');
  symlinkSync(docs + '-real', docs, 'dir');
  reject(/unsafe source/, '--out', out);
});

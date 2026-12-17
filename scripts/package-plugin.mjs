import { execFileSync } from 'node:child_process';
import {
  copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync,
  renameSync, rmSync, writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { buildInventory } from './generate-inventory.mjs';

const root = realpathSync(process.cwd());
const join = path.join;
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const stat = file => lstatSync(file, { throwIfNoEntry: false });
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const required = [
  'plugin.json', '.codex-plugin/plugin.json', 'assets/icon.svg', 'LICENSE', 'NOTICE.md',
  'scripts/goal-state.mjs', 'scripts/execution-config.mjs', 'output-styles/oh-my-joy.md',
  'templates/codex/hooks.json', 'templates/hooks/codex-post-tool-use.mjs',
  'templates/hooks/check-design-tokens.mjs', 'templates/hooks/check-story-exists.mjs',
  ...['deep-interview', 'ralplan', 'ultragoal', 'verify', 'ship'].map(name => 'commands/' + name + '.md'),
  'agents/implementer.md', 'agents/critic.md', 'docs/principles/INDEX.md',
  ...['ADAPTIVE-EXECUTION', 'CODEX-SETUP', 'CROSS-HOST', 'EXECUTION-CONFIG',
    'EXECUTION-HANDOFF', 'REPORTING'].map(name => 'docs/' + name + '.md'),
];

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function runtimeFiles() {
  const tracked = new Set(execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0'));
  const files = new Set(required);
  for (const file of tracked) {
    if (/^skills\/[a-z-]+\/SKILL\.md$/.test(file) ||
        /^(skills\/frontend-fundamentals\/references|docs\/principles|docs\/playbooks)\/[a-z0-9-]+\.md$/.test(file)) {
      files.add(file);
    }
  }
  check([...files].filter(file => file.endsWith('/SKILL.md')).length === 9, 'Expected nine tracked skills');
  for (const file of files) {
    const src = join(root, file);
    check(tracked.has(file) && stat(src)?.isFile() && realpathSync(src) === src, 'Missing or unsafe source: ' + file);
  }
  for (const file of files) {
    if (!file.endsWith('.md')) continue;
    const text = readFileSync(join(root, file), 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    for (const [, link] of text.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
      if (/^(https?:|mailto:)/.test(link)) continue;
      const target = path.posix.join(path.posix.dirname(file), link);
      check(!path.posix.isAbsolute(link) && files.has(target), file + ' has an unpackaged link: ' + link);
    }
  }
  execFileSync(process.execPath, [fileURLToPath(new URL('./validate-plugin.mjs', import.meta.url)),
    '--root', root, '--skip-cli'], { stdio: ['ignore', 'ignore', 'inherit'] });
  return files;
}

function verify(dir, files, expected) {
  check(stat(dir)?.isDirectory(), 'Expected a real package directory');
  const seen = [];
  function visit(relative) {
    for (const item of readdirSync(join(dir, relative), { withFileTypes: true })) {
      const file = path.posix.join(relative, item.name);
      if (item.isDirectory()) {
        check([...files].some(name => name.startsWith(file + '/')), 'Unexpected directory: ' + file);
        visit(file);
      } else {
        check(item.isFile() && files.has(file), 'Unexpected file or link: ' + file);
        seen.push(file);
      }
    }
  }
  visit('');
  check(seen.length === files.size, 'Incomplete package');
  check(buildInventory(dir, seen).sha256 === expected.sha256, 'Package content mismatch');
}

function catalog(version) {
  return {
    name: 'omj',
    plugins: [{
      name: 'oh-my-joy',
      source: { source: 'local', path: './versions/' + version + '/oh-my-joy' },
      policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
      category: 'Developer Tools',
    }],
  };
}

function ensureDirectory(dir) {
  if (!stat(dir)) mkdirSync(dir);
  check(stat(dir).isDirectory(), 'Unsafe directory: ' + dir);
  return dir;
}

function publish(out, files, expected) {
  const base = join(realpathSync(path.dirname(out)), path.basename(out));
  check(base !== root && !base.startsWith(root + path.sep), 'Choose a marketplace outside the repository');
  ensureDirectory(base);
  const lock = join(base, '.package-lock');
  mkdirSync(lock);
  let stage;
  try {
    check(readdirSync(base).every(name => ['.package-lock', 'versions', '.agents'].includes(name)),
      'Choose a dedicated marketplace directory');
    const versions = ensureDirectory(join(base, 'versions'));
    const agents = ensureDirectory(join(base, '.agents'));
    check(readdirSync(agents).every(name => name === 'plugins'), 'Unmanaged .agents directory');
    const plugins = ensureDirectory(join(agents, 'plugins'));
    check(readdirSync(plugins).every(name => name === 'marketplace.json'), 'Unmanaged plugins directory');
    const index = join(plugins, 'marketplace.json');
    if (stat(index)) {
      check(stat(index).isFile(), 'Unsafe marketplace file');
      const current = json(index);
      const previous = current.plugins?.[0]?.source?.path?.split('/')?.[2];
      check(versionPattern.test(previous) && isDeepStrictEqual(current, catalog(previous)), 'Unmanaged marketplace');
    }
    stage = mkdtempSync(join(base, '.stage-'));
    const versionDir = join(versions, expected.version);
    const dest = join(versionDir, 'oh-my-joy');
    if (stat(versionDir)) {
      check(stat(versionDir).isDirectory(), 'Unsafe version directory');
      verify(dest, files, expected);
    } else {
      const pending = join(stage, 'version', 'oh-my-joy');
      for (const file of files) {
        const target = join(pending, file);
        mkdirSync(path.dirname(target), { recursive: true });
        copyFileSync(join(root, file), target);
      }
      verify(pending, files, expected);
      renameSync(join(stage, 'version'), versionDir);
    }
    const next = join(stage, 'marketplace.json');
    writeFileSync(next, JSON.stringify(catalog(expected.version), null, 2) + '\n');
    renameSync(next, index);
    return dest;
  } finally {
    if (stage) rmSync(stage, { recursive: true, force: true });
    rmSync(lock, { recursive: true });
  }
}

try {
  const args = process.argv.slice(2);
  const checking = args[0] === 'verify';
  if (checking) args.shift();
  check(args.length === 2 && args[0] === (checking ? '--dir' : '--out') && args[1],
    'Usage: package-plugin.mjs --out <marketplace> | verify --dir <package>');
  const dir = path.resolve(args[1]);
  const files = runtimeFiles();
  const expected = buildInventory(root, files);
  check(expected.plugin === 'oh-my-joy' && versionPattern.test(expected.version), 'Invalid plugin name or version');
  if (checking) verify(dir, files, expected);
  const location = checking ? dir : publish(dir, files, expected);
  console.log(JSON.stringify({ ...expected, location }));
} catch (error) {
  console.error('package-plugin: ' + error.message);
  process.exitCode = 1;
}

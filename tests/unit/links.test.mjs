// Docs link check (issue #41): relative links and images resolve to tracked files.
// Release URLs are HEAD-checked by `npm run check:links`, not here (no network in unit tests).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkRelative, targets } from '../../scripts/check-links.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));

test('every relative link and image in the docs resolves to a tracked file', () => {
  const { bad, count, release } = checkRelative();
  assert.ok(count > 50, `only ${count} relative links found`);
  assert.deepEqual(bad, []);
  assert.ok(release.some((u) => u.endsWith('/thermal-ink-atlas.mp4')), 'README links the film release asset');
});

test('link extraction: markdown, images, html attributes; code is skipped', () => {
  const md = '![a](x/y.jpg) [b](z.md#h "t") `[c](no.md)`\n```\n[d](no2.md)\n```\n<a href="q.html">q</a>';
  assert.deepEqual(targets('t.md', md), ['x/y.jpg', 'z.md#h', 'q.html']);
});

test('the film and the review screenshots are not tracked', () => {
  const files = execFileSync('git', ['ls-files', 'media/thermal-ink-atlas.mp4', 'docs/media'], { cwd: root, encoding: 'utf8' });
  assert.equal(files.trim(), '');
  const ignored = execFileSync('git', ['check-ignore', 'media/thermal-ink-atlas.mp4', 'docs/media/x.jpg'], { cwd: root, encoding: 'utf8' });
  assert.equal(ignored.trim().split('\n').length, 2);
});

test('importing the checker outside a git checkout does not throw (it reads files and git only when called)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tia-links-'));
  try {
    mkdirSync(join(dir, 'scripts'));
    copyFileSync(join(root, 'scripts/check-links.mjs'), join(dir, 'scripts/check-links.mjs'));
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', `const m = await import(${JSON.stringify(pathToFileURL(join(dir, 'scripts/check-links.mjs')).href)}); console.log(typeof m.checkRelative);`], { cwd: dir, encoding: 'utf8' });
    assert.equal(out.trim(), 'function');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

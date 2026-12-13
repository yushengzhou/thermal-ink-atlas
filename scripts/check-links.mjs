// Link check for the docs (issue #41): every relative link or image in README.md,
// CHANGELOG.md, docs/*.md, index.html and references.html must resolve to a file
// in the working tree that git tracks (so a fresh clone has it), and every
// release-asset URL must answer a HEAD request.
//
//   npm run check:links              relative paths + release URLs (needs network)
//   npm run check:links -- --offline relative paths only
//
// Other http(s) links are not fetched (too many, and not ours to keep alive).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const RELEASE = /^https:\/\/github\.com\/yushengzhou\/thermal-ink-atlas\/releases\/download\//;

/** The files checked (read when called, so importing this module touches neither the disk nor git). */
export const docFiles = () => [
  'README.md',
  'CHANGELOG.md',
  ...readdirSync(join(root, 'docs'))
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => `docs/${f}`),
  'index.html',
  'references.html',
];

// Markdown: drop fenced blocks and inline code first, so `[a](b)` in code is not a link.
const stripCode = (md) => md.replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '');

/** All link targets in one file: markdown links/images and HTML href/src attributes. */
export function targets(name, text) {
  const out = [];
  const body = name.endsWith('.md') ? stripCode(text) : text;
  if (name.endsWith('.md')) {
    // [text](target "title") and ![alt](target); allow one level of nested [] in the text (badges)
    for (const m of body.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) out.push(m[1]);
    // reference-style definitions: [id]: target
    for (const m of body.matchAll(/^\s*\[[^\]]+\]:\s*<?(\S+?)>?(?:\s+"[^"]*")?\s*$/gm)) out.push(m[1]);
  }
  for (const m of body.matchAll(/\s(?:href|src)\s*=\s*("([^"]*)"|'([^']*)')/gi)) out.push(m[2] ?? m[3]);
  return out.map((t) => t.replace(/&amp;/g, '&').trim()).filter(Boolean);
}

/** Problems with the relative links of the listed files (no network). Needs a git checkout (git ls-files). */
export function checkRelative(files = docFiles()) {
  const tracked = new Set(
    execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
      .split('\0')
      .filter(Boolean),
  );
  const isTrackedPath = (p) => tracked.has(p) || [...tracked].some((f) => f.startsWith(`${p.replace(/\/$/, '')}/`));
  const bad = [];
  const release = new Set();
  let count = 0;
  for (const name of files) {
    const text = readFileSync(join(root, name), 'utf8');
    for (const t of targets(name, text)) {
      if (RELEASE.test(t)) {
        release.add(t);
        continue;
      }
      if (/^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith('//') || t.startsWith('#')) continue;
      count++;
      let path = t.replace(/[?#].*$/, '');
      try {
        path = decodeURIComponent(path);
      } catch {
        /* keep as is */
      }
      const abs = normalize(join(dirname(join(root, name)), path));
      const rel = relative(root, abs).split('\\').join('/');
      if (rel.startsWith('..')) bad.push(`${name}: ${t} (outside the repository)`);
      else if (!existsSync(abs)) bad.push(`${name}: ${t} (missing)`);
      else if (!isTrackedPath(rel)) bad.push(`${name}: ${t} (exists here but is not tracked by git)`);
    }
  }
  return { bad, count, release: [...release].sort() };
}

async function head(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { method: 'HEAD', redirect: 'follow' });
      if (r.ok) return null;
      if (i === 2) return `HTTP ${r.status}`;
    } catch (e) {
      if (i === 2) return e.message;
    }
    await new Promise((res) => setTimeout(res, 1000 * (i + 1)));
  }
  return 'unreachable';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  const offline = process.argv.includes('--offline');
  const files = docFiles();
  const { bad, count, release } = checkRelative(files);
  if (!offline) {
    for (const u of release) {
      const err = await head(u);
      if (err) bad.push(`release URL ${u}: ${err}`);
    }
  }
  console.log(`${files.length} files, ${count} relative links, ${release.length} release URLs${offline ? ' (not fetched: --offline)' : ' (HEAD)'}`);
  if (bad.length) {
    console.error(`${bad.length} broken:\n  ${bad.join('\n  ')}`);
    process.exit(1);
  }
  console.log('all links resolve');
}

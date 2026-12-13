// Compact built pages (issue #42): the inlined code loses comments, indentation
// and blank lines, nothing else. The token stream is checked against esbuild
// (a pinned devDependency, used here only as an independent JS parser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';
import { minifyJs, minifyCss } from '../../scripts/minify.mjs';
import { pageHtml, pageParts, pageMaterialGroups, dropNotes, compactBundle, authorScript, checked } from '../../scripts/build.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const CITIES = readdirSync(`${root}cities`).filter((c) => !c.startsWith('.')).sort();
const read = (p) => readFileSync(`${root}${p}`, 'utf8');
// the same program, whitespace and comments aside
const tokens = (js, format) => transformSync(js, { minifyWhitespace: true, legalComments: 'none', ...(format ? { format } : {}) }).code;
const scripts = (html) => [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const style = (html) => /<style>([\s\S]*?)<\/style>/.exec(html)[1];

test('minifyJs keeps literals and line breaks, drops comments and indentation', () => {
  const src = [
    '// a comment',
    'const re = /\\/\\/ not a comment [/*]/g; // trailing',
    "  const s = '// in a string /* too */';",
    '  /* block',
    '     comment */',
    '  const t = `line 1',
    '    // indented line 2 ${x /* c */ + `inner ${y}`} /* kept */`;',
    '',
    '    const d = a / b / c; const r = typeof /x/.source;',
    '  let k = n',
    '  ++m',
    'return /a/.test(s) ? 1 : 2',
  ].join('\n');
  const out = minifyJs(src);
  assert.equal(
    out,
    [
      'const re = /\\/\\/ not a comment [/*]/g;',
      "const s = '// in a string /* too */';",
      'const t = `line 1',
      '    // indented line 2 ${x + `inner ${y}`} /* kept */`;',
      'const d = a / b / c; const r = typeof /x/.source;',
      'let k = n',
      '++m',
      'return /a/.test(s) ? 1 : 2',
      '',
    ].join('\n'),
  );
  assert.equal(minifyJs(out), out, 'idempotent');
  assert.throws(() => minifyJs("const s = 'open"), /unterminated/);
  assert.throws(() => minifyJs('/* open'), /unterminated/);
});

test('a regex right after the ) of an if / for / while / with head, or after a block, is a regex (review of #42)', () => {
  const src = 'if (ok) /[//]/.test(s) && f();\nfor (;;) /x/.test(t) || g();\nwhile (x) /a\\/b/g.exec(t);\nwith (o) /y/.test(u);\nconst q = (a) / 2 / (b);\nif (k) {\n}\n/re/.test(z);\n';
  assert.equal(minifyJs(src), src);
  assert.equal(tokens(minifyJs(src)), tokens(src));
});

test('the build stops if compaction changed the program', () => {
  assert.throws(() => checked('if (ok) /[//]/.test(s) && f();', 'if (ok) /[\n', 'case'), /changed the program|Expected|Unterminated/);
  assert.throws(() => checked('a = b; c();', 'a = b;', 'case'), /changed the program/);
  assert.equal(checked('a  =  b; // c', 'a = b;', 'case'), 'a = b;');
});

test('minifyCss: an empty custom property keeps its space; an unterminated string throws', () => {
  assert.equal(minifyCss(':root { --v: ; --w: 1px; }'), ':root{--v: ;--w:1px}');
  assert.throws(() => minifyCss('a { content: "x }'), /unterminated string/);
});

test('minifyCss: no comments or layout whitespace; a space before ":" (descendant selector) and inside strings stays', () => {
  assert.equal(minifyCss("  /* c */\n  #a :is(.b, .c) { margin: 0 ; content: ' x; } ' }\n  @media (max-width: 700px) { #a { left: calc(50% + 1px); } }\n"), "#a :is(.b,.c){margin:0;content:' x; } '}@media (max-width:700px){#a{left:calc(50% + 1px)}}");
});

for (const c of CITIES) {
  test(`${c}: built page = the readable page compacted; same program; no comments left in its code`, () => {
    const built = read(`cities/${c}/index.html`);
    const r = pageHtml(c, { readable: true }).html;
    // the readable page is the sources as they are: every engine module of the page verbatim, comments and all
    const lines = read('engine/app.js').split('\n');
    const at = lines.findIndex((l, i) => i > 40 && /^\s+\/\/ /.test(l) && lines.slice(i, i + 40).every((x) => !/^(import|export) /.test(x)));
    const chunk = lines.slice(at, at + 40).join('\n');
    assert.ok(at > 0 && r.includes(chunk), 'readable bundle carries app.js as written, comments and indentation');
    assert.ok(!built.includes(chunk), 'compacted bundle does not');
    assert.ok(r.includes(read('assets/author.js')), 'readable page carries author.js as written');
    // compacting the readable page's code gives the committed page
    const [rb, ra] = scripts(r);
    const [bb, ba] = scripts(built);
    assert.equal(bb, `\n${compactBundle(rb.slice(1, -1))}\n`, 'bundle');
    assert.equal(ba, `\n${minifyJs(ra.slice(1))}`, 'author badge script');
    assert.equal(style(built), minifyCss(style(r)), 'inline CSS');
    assert.equal(built.replace(/<script[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>/g, ''), r.replace(/<script[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>/g, ''), 'markup untouched');
    // the same tokens as the readable code (esbuild parses both)
    assert.equal(tokens(bb), tokens(rb), 'bundle tokens');
    assert.equal(tokens(ba), tokens(ra), 'author tokens');
    // no /* or // comment outside literals
    const found = [];
    for (const s of scripts(built)) minifyJs(s, { onComment: (t) => found.push(t.slice(0, 40)) });
    assert.deepEqual(found, [], 'comments left in the built code');
    assert.ok(Buffer.byteLength(built) < Buffer.byteLength(r) * 0.85, 'at least 15% smaller');
  });
}

test('every engine module compacts to the same program (as an ES module)', () => {
  for (const f of readdirSync(`${root}engine`).filter((f) => f.endsWith('.js'))) {
    const s = read(`engine/${f}`);
    assert.equal(tokens(minifyJs(s), 'esm'), tokens(s, 'esm'), f);
  }
});

test('deterministic: two builds of a page are byte-identical (compact and readable)', () => {
  for (const c of ['asphalt-park', 'nightmarket']) {
    assert.equal(pageHtml(c).html, pageHtml(c).html, c);
    assert.equal(pageHtml(c, { readable: true }).html, pageHtml(c, { readable: true }).html, c);
    assert.equal(pageHtml(c).html, read(`cities/${c}/index.html`), `${c}: committed page is current`);
  }
});

test('byte accounting: each compacted own part (modules, scene, material group) sits in the compacted bundle as counted', () => {
  for (const c of CITIES) {
    const p = pageParts(c);
    const group = pageMaterialGroups(read('engine/materials.js')).filter((g) => g.city === c);
    for (const g of group) assert.ok(p.bundle.includes(minifyJs(dropNotes(g.text))), `${c}: material group`);
    assert.ok(p.bundle.includes(minifyJs(`__m['scene'] = (() => {\n`)), c);
    assert.ok(p.ownBytes < pageParts(c, { readable: true }).ownBytes || p.ownBytes === 0, `${c}: own modules counted compacted`);
  }
  assert.ok(!authorScript({ compact: true }).includes('//'.concat(' Author badge')), 'author comments dropped');
});

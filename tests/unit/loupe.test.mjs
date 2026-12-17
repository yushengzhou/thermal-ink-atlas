// The heat loupe's pure parts: the dial's hour <-> angle mapping, the shimmer
// input (surface minus air), the readout wording, and the three exploration
// marks found on the block-1 model.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE } from '../../cities/asphalt-park/scene.js';
import { MATERIALS } from '../../engine/materials.js';
import { base } from '../../scripts/regions.mjs';
import { hazeAt, hourToAngle, angleToHour, DIAL_LO, DIAL_HI, compareLine, airLine, insight, markNote, findMarks, cellMaterial, MARK_H } from '../../engine/loupe.js';

const { world: W, model: T } = base();

test('dial: hours map to angles and back; 12:00 at the top; the night gap goes to the nearer end', () => {
  assert.equal(hourToAngle(12), -90);
  assert.equal(hourToAngle(18), 0);
  for (let h = DIAL_LO; h <= DIAL_HI; h += 0.25) assert.ok(Math.abs(angleToHour(hourToAngle(h)) - h) < 1e-9, `${h}`);
  assert.equal(angleToHour(hourToAngle(23.6)), DIAL_HI);
  assert.equal(angleToHour(hourToAngle(1)), DIAL_HI);
  assert.equal(angleToHour(hourToAngle(4)), DIAL_LO);
  assert.equal(angleToHour(hourToAngle(14.1), true), 14);
});

test('shimmer input is surface minus air, never below zero', () => {
  let pos = 0;
  for (let i = 0; i < W.n * W.n; i += 97) {
    for (const h of [3, 15]) {
      const d = T.ts(i, h) - T.air(h);
      assert.equal(hazeAt(T, i, h), Math.max(0, d));
      if (d > 0) pos++;
    }
  }
  assert.ok(pos > 0);
});

test('readout wording', () => {
  assert.equal(airLine(23.4), '+23° over the air');
  assert.equal(airLine(-2.2), '2° below the air');
  const pin = { n: 1, name: 'courtyard paving', ts: 58 };
  assert.equal(compareLine(34.2, pin), '24° cooler than pin 1 (courtyard paving)');
  assert.equal(compareLine(62.4, pin), '4° hotter than pin 1 (courtyard paving)');
  assert.equal(compareLine(60.4, pin), 'about the same as pin 1 (courtyard paving)');
  // at another hour the air has changed too: compare how far each is above the air
  const p15 = { ...pin, hour: 15, dAir: 25 };
  assert.equal(compareLine(40, p15, 19.5, 6), '19° less above the air than pin 1 (courtyard paving, 15:00)');
  assert.equal(compareLine(60, p15, 16, 24), 'about as far above the air as pin 1 (courtyard paving, 15:00)');
  assert.equal(compareLine(50, p15, 15, 15), '8° cooler than pin 1 (courtyard paving, 15:00)');
  assert.match(insight('hot', { alpha: 0.12, sunlit: true }), /reflects only 12%/);
  assert.match(insight('cool', { wet: false, sunlit: false, dAir: 5.6 }), /^In shade: .* only 6° above the air/);
  assert.match(insight('slow', { svf: 0.35 }), /35% open sky .* leaves slowly/);
  assert.match(insight('hot', { alpha: 0.12, sunlit: true, glass: 300 }), /reflected off the glass/);
  assert.equal(markNote({ kind: 'hot', hour: 15, ts: 68.6, dAir: 33.6, text: 'In full sun.' }), 'At 15:00 the hottest surface here (69 °C, +34° over the air). In full sun.');
});

test('the three marks: hottest and coolest at 15:00, most above the air at 22:00, 25 m apart, off the border', () => {
  const marks = findMarks(W, T, SCENE, MATERIALS);
  assert.deepEqual(marks.map((m) => m.kind), ['hot', 'cool', 'slow']);
  const [hot, cool, slow] = marks;
  const edge = Math.max(1, Math.round(10 / W.cell));
  let maxT = -Infinity;
  let minT = Infinity;
  for (let i = 0; i < W.n * W.n; i++) {
    const a = i % W.n;
    const b = Math.floor(i / W.n);
    if (a < edge || b < edge || a >= W.n - edge || b >= W.n - edge) continue;
    maxT = Math.max(maxT, T.ts(i, MARK_H.hot));
    minT = Math.min(minT, T.ts(i, MARK_H.cool));
  }
  assert.equal(hot.ts, maxT);
  assert.equal(cool.ts, minT);
  assert.ok(hot.ts - cool.ts > 10, `${hot.ts} vs ${cool.ts}`);
  assert.ok(slow.dAir > 0);
  for (const a of marks) for (const b of marks) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 25 - 1e-6);
  assert.ok(Math.hypot(slow.x - hot.x, slow.y - hot.y) >= 60 - 1e-6);
  for (const m of marks) {
    assert.equal(m.name, cellMaterial(W, SCENE, MATERIALS, m.i).name);
    assert.ok(m.text.length > 20);
  }
  // a cell the drawing hides is passed over
  const hidden = findMarks(W, T, SCENE, MATERIALS, (i) => i !== hot.i);
  assert.notEqual(hidden[0].i, hot.i);
});

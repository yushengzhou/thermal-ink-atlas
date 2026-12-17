// Heat globe numbers (engine/globe.js): the piece of each block, daily means,
// the hottest hour, the time each cell takes to cool back to its mean, and the
// tilt spring. All of them only read the block's existing model.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld } from '../../engine/world.js';
import { runModel, STORE } from '../../engine/thermal.js';
import { globeRegion, regionCells, dailyMeans, peakHour, crossTimes, excessAt, hazeAt, globeStats, springStep, inkArc, inkLine, GLOBE_SIDE } from '../../engine/globe.js';
import { SCENE } from '../../cities/asphalt-park/scene.js';
import { SCENE as HUTONG } from '../../cities/hutong/scene.js';

const world = buildWorld(SCENE);
const T = runModel(world);
const st = globeStats(world, T, SCENE);

test('the piece is a square round the start view, inside the block', () => {
  const r = globeRegion(SCENE);
  assert.equal(r[2] - r[0], GLOBE_SIDE);
  assert.equal(r[3] - r[1], GLOBE_SIDE);
  assert.ok(r[0] >= 0 && r[1] >= 0 && r[2] <= SCENE.size && r[3] <= SCENE.size);
  assert.ok(r[0] < SCENE.startCam.cx && SCENE.startCam.cx < r[2]);
  // hutong: a smaller piece, about 4 x 4 courtyards
  const h = globeRegion(HUTONG);
  assert.ok(h[2] - h[0] < 100);
  assert.equal(regionCells(world, r).length, (GLOBE_SIDE / world.cell) ** 2);
});

test('daily means are the average of the 24 h of samples', () => {
  const m = dailyMeans(T);
  for (const i of st.cells.slice(0, 50)) {
    let a = 0;
    for (let k = 0; k < STORE; k++) a += T.ts(i, (k * 24) / STORE);
    assert.ok(Math.abs(a / STORE - m[i]) < 0.05, `cell ${i}`);
  }
});

test('the hottest hour is in the early afternoon and beats every other sample', () => {
  assert.ok(st.peak >= 11 && st.peak <= 16, `peak ${st.peak}`);
  const mean = (h) => st.cells.reduce((a, i) => a + T.ts(i, h), 0);
  for (let h = 0; h < 24; h += 1) assert.ok(mean(st.peak) >= mean(h) - 1e-6);
});

test('each cell cools back to its own mean, and the red is its excess over that mean', () => {
  let hot = 0;
  for (const i of st.cells) {
    const c = st.cross[i];
    const e0 = T.ts(i, st.peak) - st.means[i];
    if (e0 <= 0) {
      assert.equal(c, 0);
      continue;
    }
    hot++;
    assert.ok(c > 0 && c < 24, `cell ${i} cross ${c}`);
    assert.ok(Math.abs(T.ts(i, st.peak + c) - st.means[i]) < 1.5, `cell ${i} at its crossing`);
    for (const t of [0, 1, 3, 6]) assert.ok(Math.abs(excessAt(T, st.means, st.cross, st.peak, i, t) - Math.max(0, T.ts(i, st.peak + t) - st.means[i])) < 1e-9);
    assert.ok(excessAt(T, st.means, st.cross, st.peak, i, 0) > 0);
  }
  assert.ok(hot > st.cells.length / 2, 'most of the piece is above its mean at the hottest hour');
});

test('roofs and ground cool back at different speeds', () => {
  const roof = st.cells.filter((i) => world.bld[i] >= 0 && st.cross[i] > 0).map((i) => st.cross[i]);
  const ground = st.cells.filter((i) => world.bld[i] < 0 && st.cross[i] > 0).map((i) => st.cross[i]);
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  assert.ok(roof.length && ground.length);
  assert.ok(Math.abs(med(roof) - med(ground)) > 0.25, `roof ${med(roof)} h, ground ${med(ground)} h`);
});

test('the tilt spring comes to rest', () => {
  let a = 0.2;
  let v = 0;
  for (let k = 0; k < 600; k++) [a, v] = springStep(a, v, 1 / 60);
  assert.ok(Math.abs(a) < 1e-3 && Math.abs(v) < 1e-2);
});

test('the shimmer follows surface minus air, and some ground is still warmer than the air at the end', () => {
  const h = st.peak + 6;
  let warm = 0;
  for (const i of st.cells) {
    const q = hazeAt(T, i, h);
    assert.ok(Math.abs(q - Math.max(0, T.ts(i, h) - T.air(h))) < 1e-9);
    if (q > 2) warm++;
  }
  assert.ok(warm > 0, 'calm is not cool: some ground stays warmer than the air 6 h after the peak');
});

test('ink arcs wobble a little round their circle and are the same every time', () => {
  const d = inkArc(50, 50, 40, 0, 360, 3, 0.3);
  assert.equal(d, inkArc(50, 50, 40, 0, 360, 3, 0.3));
  const pts = d.slice(1).split('L').map((p) => p.split(' ').map(Number));
  for (const [x, y] of pts) assert.ok(Math.abs(Math.hypot(x - 50, y - 50) - 40) < 0.6);
  assert.match(inkLine([[0, 0], [5, 5], [10, 0]], 1), /^M[-0-9.]+ [-0-9.]+L/);
});

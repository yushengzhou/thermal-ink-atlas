// globe: the Heat Globe (issue: heat-globe). Each block page opens as a
// glass globe on a small walnut-and-brass base, holding a ~130 m piece of the
// block (the model still runs on the whole 400 m block, so every number on the
// cards is unchanged). Three states, all read from the block's own model:
//   rest  - every cell at its daily mean surface temperature: the ink is calm;
//   shake - jump to the hour when the piece's ground is hottest: a red wash
//           shows how much hotter each cell is than its own daily mean
//           (e_i = max(0, Ts_i - mean_i)), and the ink shimmers where the
//           surface is hotter than the air (heat haze: max(0, Ts_i - Ta));
//   cool  - the model's own day runs on from that hour for COOL_H hours, sped
//           up to COOL_S seconds; the wash goes as cells fall back to their
//           mean, while the shimmer stays over ground still warmer than the
//           air (calm is not cool), and the end says how much of it is.
// Shaking shows the heat; it never changes it. Nothing here runs the model:
// it reads Thermal.store (15-min samples of the design day).
// Pure functions (region, means, peak, crossings, excess, spring) are exported
// for the unit tests; globeApp() builds the page parts.
import { iso, clamp, ISO_C, ISO_S, ISO_Z, noise1, makeRng } from './core.js';
import { STORE } from './thermal.js';

export const GLOBE_SIDE = 130; // default piece of the block in the globe, m
export const COOL_H = 6; // model hours shown after the peak
export const COOL_S = 24; // seconds they take on screen
export const E_FULL = 20; // excess (K) drawn at full strength
export const SHAKE_S = 1.2; // seconds of stirred air after a shake
export const TILT_MAX = 0.08; // rad: how far the globe rocks on its plinth
export const SETTLE_S = 4; // seconds the end of the replay stays (wash gone, haze fading)

/** The piece of the block in the globe, [x0, y0, x1, y1] in m: scene.globe.region, or a square round the start camera. */
export function globeRegion(scene) {
  const g = scene.globe ?? {};
  const S = scene.size;
  if (g.region) return g.region.slice();
  const side = Math.min(g.side ?? GLOBE_SIDE, S);
  const [cx, cy] = g.center ?? [scene.startCam.cx, scene.startCam.cy];
  const x0 = clamp(cx - side / 2, 0, S - side);
  const y0 = clamp(cy - side / 2, 0, S - side);
  return [x0, y0, x0 + side, y0 + side];
}

/** Grid cells whose centres fall inside region r. */
export function regionCells(world, r) {
  const out = [];
  const { n, cell } = world;
  for (let j = 0; j < n; j++) {
    const y = (j + 0.5) * cell;
    if (y < r[1] || y > r[3]) continue;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * cell;
      if (x >= r[0] && x <= r[2]) out.push(j * n + i);
    }
  }
  return out;
}

/** Daily mean surface temperature of each cell (Float32Array, every cell). */
export function dailyMeans(thermal) {
  const N = thermal.world.n * thermal.world.n;
  const m = new Float32Array(N);
  const s = thermal.store;
  for (let i = 0; i < N; i++) {
    let a = 0;
    for (let k = 0; k < STORE; k++) a += s[i * STORE + k];
    m[i] = a / STORE;
  }
  return m;
}

/** The hottest hour of the piece: the 15-min sample with the highest mean surface temperature over its cells. */
export function peakHour(thermal, cells) {
  const s = thermal.store;
  let best = -Infinity;
  let kb = 0;
  for (let k = 0; k < STORE; k++) {
    let a = 0;
    for (const i of cells) a += s[i * STORE + k];
    if (a > best) {
      best = a;
      kb = k;
    }
  }
  return (kb * 24) / STORE;
}

/**
 * Hours after the peak at which each cell is first back down to its daily
 * mean (Float32Array over every cell; 0 if it starts at or below its mean,
 * Infinity if it stays above it for a whole day). Linear between samples.
 */
export function crossTimes(thermal, means, hPeak, cells) {
  const N = thermal.world.n * thermal.world.n;
  const c = new Float32Array(N).fill(0);
  const step = 24 / STORE;
  for (const i of cells) {
    let prev = thermal.ts(i, hPeak) - means[i];
    if (prev <= 0) continue;
    let t = Infinity;
    for (let k = 1; k <= STORE; k++) {
      const e = thermal.ts(i, hPeak + k * step) - means[i];
      if (e <= 0) {
        t = (k - 1 + prev / (prev - e)) * step;
        break;
      }
      prev = e;
    }
    c[i] = t;
  }
  return c;
}

/** Excess heat of cell i over its own daily mean, t hours after the peak (0 at or below the mean; a surface that warms again later shows again). */
export function excessAt(thermal, means, cross, hPeak, i, t) {
  return Math.max(0, thermal.ts(i, hPeak + t) - means[i]);
}

export const E_HAZE = 25; // surface minus air (K) for full shimmer
/** Heat haze driver of cell i at hour h: how much hotter the surface is than the air (0 if not). */
export function hazeAt(thermal, i, h) {
  return Math.max(0, thermal.ts(i, h) - thermal.air(h));
}

/** Everything the globe reads from a model: region, cells, means, peak hour, crossing times. */
export function globeStats(world, thermal, scene) {
  const region = globeRegion(scene);
  const cells = regionCells(world, region);
  const means = dailyMeans(thermal);
  const peak = peakHour(thermal, cells);
  const cross = crossTimes(thermal, means, peak, cells);
  return { region, cells, means, peak, cross };
}

/**
 * Damped spring for the globe's tilt (rad): one step of dt s with stiffness k
 * and damping ratio zeta (semi-implicit Euler). Returns the new [angle, rate].
 */
export function springStep(a, v, dt, k = 70, zeta = 0.16) {
  const c = 2 * zeta * Math.sqrt(k);
  const v1 = v + (-k * a - c * v) * dt;
  return [a + v1 * dt, v1];
}

const hhmm = (h) => `${String(Math.floor(((h % 24) + 24) % 24)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
const smooth = (x) => x * x * (3 - 2 * x);

// ---- ink: hand-drawn lines for the glass and the plinth (same pen as the block) -----
const f1 = (v) => v.toFixed(2);
/** A wobbly arc (SVG path d): centre, radius, angles in degrees (0 = right, clockwise), seed, wobble. */
export function inkArc(cx, cy, r, a0, a1, seed = 1, wob = 0.35) {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 4));
  let d = '';
  for (let k = 0; k <= n; k++) {
    const a = a0 + ((a1 - a0) * k) / n;
    const rr = r + wob * noise1(a / 23, seed) + 0.4 * wob * noise1(a / 7, seed + 9);
    const x = cx + rr * Math.cos((a * Math.PI) / 180);
    const y = cy + rr * Math.sin((a * Math.PI) / 180);
    d += `${k ? 'L' : 'M'}${f1(x)} ${f1(y)}`;
  }
  return d;
}
/** A wobbly polyline through points [[x, y], ...] (SVG path d). */
export function inkLine(pts, seed = 1, wob = 0.3) {
  let d = '';
  pts.forEach(([x, y], k) => {
    const j = k === 0 || k === pts.length - 1 ? 0.3 : 1;
    d += `${k ? 'L' : 'M'}${f1(x + j * wob * noise1(k * 1.7, seed))} ${f1(y + j * wob * noise1(k * 1.7, seed + 5))}`;
  });
  return d;
}
const INK = '#2b2621';
const PAPER = '#fbf7ee';
/** The glass, in ink: a double contour broken where the light is, a few strokes of paper for the highlights, hatching in the shaded rim; the middle stays clear. */
function glassSvg() {
  const p = (d, w, o, c = INK, extra = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" fill="none" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
  let g = '';
  // outer wall, twice (a pen goes round twice), with the gap of the light at the upper left
  g += p(inkArc(50, 50, 49.2, 238, 560, 3, 0.25), 0.55, 0.85);
  g += p(inkArc(50, 50, 49.0, 244, 552, 4, 0.3), 0.28, 0.5);
  // inner wall: only on the shaded side
  g += p(inkArc(50, 50, 46.9, -30, 120, 6, 0.25), 0.22, 0.45);
  g += p(inkArc(50, 50, 46.9, 150, 190, 7, 0.25), 0.18, 0.3);
  // the thickness of the glass: a dark band just inside the wall
  g += p(inkArc(50, 50, 47.9, 0, 360, 12, 0.15), 2.2, 0.1);
  // highlights: a crescent of white at the upper left, and two small ones
  g += `<path d="${inkArc(50, 50, 45.6, 196, 252, 8, 0.15)} ${inkArc(50, 50, 41.8, 246, 202, 13, 0.25).replace(/^M/, 'L')} Z" fill="#fff" fill-opacity=".9" stroke="none"/>`;
  g += p(inkArc(50, 50, 40.2, 210, 226, 9, 0.2), 0.8, 0.9, '#fff');
  g += p(inkArc(50, 50, 44.5, 300, 312, 10, 0.1), 1.1, 0.85, '#fff');
  g += p(inkArc(50, 50, 44.8, 120, 132, 14, 0.1), 0.6, 0.6, '#fff');
  // hatching in the lower right rim
  for (let a = 22; a <= 74; a += 6) {
    const r0 = 44.2 + 0.6 * noise1(a, 11);
    const r1 = 48.4;
    const rad = (x) => (x * Math.PI) / 180;
    const x0 = 50 + r0 * Math.cos(rad(a));
    const y0 = 50 + r0 * Math.sin(rad(a));
    const x1 = 50 + r1 * Math.cos(rad(a - 6));
    const y1 = 50 + r1 * Math.sin(rad(a - 6));
    g += p(inkLine([[x0, y0], [x1, y1]], a, 0.15), 0.16, 0.28);
  }
  return g;
}
/** The floor inside the globe: the plinth's top, a low walnut mound the piece stands on (viewBox 0 0 100 100). */
function floorSvg() {
  const pts = [];
  for (let k = 0; k <= 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    pts.push([50 + 44 * Math.cos(a), 87 + 9 * Math.sin(a)]);
  }
  return `<path d="${inkLine(pts, 41, 0.25)}" fill="#b08a62" fill-opacity=".45" stroke="${INK}" stroke-width=".35" stroke-opacity=".7" vector-effect="non-scaling-stroke"/>`
    + `<path d="${inkLine([[14, 88], [30, 91.5], [50, 92.5], [70, 91.5], [86, 88]], 42, 0.2)}" fill="none" stroke="${INK}" stroke-width=".25" stroke-opacity=".35" vector-effect="non-scaling-stroke"/>`;
}
/** The plinth, in ink and a light wash: brass collar, turned walnut drum, felt; its hatched shadow and a patch of light on the table. viewBox 0 0 200 60. */
function plinthSvg() {
  const p = (d, w, o, fill = 'none', fo = 0) => `<path d="${d}" stroke="${INK}" stroke-width="${w}" stroke-opacity="${o}" fill="${fill}" fill-opacity="${fo}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ell = (cx, cy, rx, ry, a0, a1, seed, wob = 0.25) => {
    const n = Math.ceil(Math.abs(a1 - a0) / 5);
    const pts = [];
    for (let k = 0; k <= n; k++) {
      const a = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
      pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return inkLine(pts, seed, wob);
  };
  let g = '';
  // table: hatched shadow under the plinth and a pale patch of light
  g += `<ellipse cx="128" cy="55" rx="30" ry="3.6" fill="#f2d48a" fill-opacity=".4"/>`;
  for (let x = 22; x <= 172; x += 3.2) g += p(inkLine([[x, 53.6 + 0.6 * noise1(x, 2)], [x + 5, 56.2]], x, 0.2), 0.22, 0.28 * (1 - Math.abs(x - 97) / 90));
  // felt pad
  g += p(ell(100, 49.5, 84, 4.2, 0, 180, 21), 0.35, 0.7, '#4a4a37', 0.55);
  // drum: walnut wash, outline, grain
  const drum = `M14 14 C 15 30, 16 40, 18 47 ${ell(100, 47, 82, 5.4, 180, 0, 22, 0).replace(/^M[^L]*L/, 'L')} C 184 40, 185 30, 186 14 Z`;
  g += `<path d="${drum}" fill="#9b6b43" fill-opacity=".5" stroke="none"/>`;
  g += `<path d="M22 14 C 23 30, 25 40, 30 49 L 40 50 C 36 40, 34 28, 34 14 Z" fill="#3a2618" fill-opacity=".18"/>`;
  g += `<path d="M178 14 C 177 30, 175 40, 170 49 L 160 50 C 164 40, 166 28, 166 14 Z" fill="#3a2618" fill-opacity=".25"/>`;
  g += p(inkLine([[14, 14], [15, 30], [18, 47]], 23), 0.5, 0.85);
  g += p(inkLine([[186, 14], [185, 30], [182, 47]], 24), 0.5, 0.85);
  g += p(ell(100, 47, 82, 5.4, 180, 0, 25), 0.5, 0.85);
  for (const [x, s] of [[44, 26], [58, 27], [72, 28], [128, 29], [142, 30], [157, 31]]) g += p(inkLine([[x, 16], [x + 1, 26], [x - 0.5, 36], [x + 0.5, 47]], s, 0.4), 0.16, 0.35);
  // brass collar: a band with its top ellipse
  g += p(ell(100, 12, 88, 5, 0, 360, 32, 0.15), 0.45, 0.85, '#e3c272', 0.55);
  g += p(ell(100, 15.5, 86, 5, 0, 180, 33, 0.15), 0.35, 0.7);
  g += p(ell(100, 12, 80, 3.6, 200, 340, 34, 0.1), 0.25, 0.4);
  return g;
}

// ---- sound (Web Audio, made on the spot; off until the sound switch is on) ----------
function makeSound() {
  let ac = null;
  let bed = null;
  const noise = (ctx, secs) => {
    const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * secs), ctx.sampleRate);
    const d = b.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < d.length; i++) {
      seed = (seed * 16807) % 2147483647;
      d[i] = (seed / 2147483647) * 2 - 1;
    }
    return b;
  };
  const start = () => {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    ac = ac ?? new C();
    if (ac.state === 'suspended') ac.resume();
    if (!bed) {
      // cicadas: band-passed noise, tremolo; hot air: low-passed noise
      const src = ac.createBufferSource();
      src.buffer = noise(ac, 2);
      src.loop = true;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 4800;
      bp.Q.value = 6;
      const trem = ac.createGain();
      const lfo = ac.createOscillator();
      lfo.frequency.value = 38;
      const lfoG = ac.createGain();
      lfoG.gain.value = 0.5;
      lfo.connect(lfoG).connect(trem.gain);
      trem.gain.value = 0.5;
      const cic = ac.createGain();
      cic.gain.value = 0;
      src.connect(bp).connect(trem).connect(cic).connect(ac.destination);
      const src2 = ac.createBufferSource();
      src2.buffer = noise(ac, 3);
      src2.loop = true;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 400;
      const air = ac.createGain();
      air.gain.value = 0;
      src2.connect(lp).connect(air).connect(ac.destination);
      src.start();
      src2.start();
      lfo.start();
      bed = { cic, air };
    }
    return true;
  };
  return {
    on: false,
    set(on) {
      this.on = !!on && start();
      if (!this.on && bed) this.level(0, true);
      return this.on;
    },
    /** Background level 0..1 (cicadas and hot air follow the heat on screen). */
    level(x, force = false) {
      if (!bed || (!this.on && !force)) return;
      const t = ac.currentTime;
      bed.cic.gain.setTargetAtTime(0.035 * x, t, 0.3);
      bed.air.gain.setTargetAtTime(0.05 * x, t, 0.3);
    },
    click() {
      if (!this.on || !ac) return;
      const s = ac.createBufferSource();
      s.buffer = noise(ac, 0.03);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.25, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.03);
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2000;
      s.connect(hp).connect(g).connect(ac.destination);
      s.start();
    },
    /** Glass: a few inharmonic partials, struck (a grab of the dome). */
    chime() {
      if (!this.on || !ac) return;
      const t = ac.currentTime;
      for (const [f, a, d] of [[1760, 0.05, 1.6], [2794, 0.03, 1.1], [4186, 0.018, 0.7], [5920, 0.01, 0.45]]) {
        const o = ac.createOscillator();
        o.frequency.value = f;
        const g = ac.createGain();
        g.gain.setValueAtTime(a, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(ac.destination);
        o.start(t);
        o.stop(t + d);
      }
    },
    /** Wood: the base set back down on the table. */
    thud() {
      if (!this.on || !ac) return;
      const t = ac.currentTime;
      const o = ac.createOscillator();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.25);
    },
    whoosh(p = 1) {
      if (!this.on || !ac) return;
      const s = ac.createBufferSource();
      s.buffer = noise(ac, 0.9);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(300, ac.currentTime);
      bp.frequency.exponentialRampToValueAtTime(1800, ac.currentTime + 0.5);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.05 + 0.2 * p, ac.currentTime + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.9);
      s.connect(bp).connect(g).connect(ac.destination);
      s.start();
    },
  };
}

/**
 * The globe's page parts. env: {scene, world, root, canvas, S, R, thermal()
 * (the main model now), views() (onScreen(): [{v, clip}]), draw(), setHour(h),
 * toggleThermal(), syncUi(), hideCard()}. Returns {frame(t), api, active()}.
 */
export function globeApp(env) {
  const { scene, world, root, canvas, S, R } = env;
  const doc = root;
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const sound = makeSound();
  // model numbers per view (a retrofit page has two), made lazily
  const statsOf = new Map();
  const stats = (v) => {
    const T = v.thermal;
    if (!statsOf.has(T)) statsOf.set(T, globeStats(v.world, T, scene));
    return statsOf.get(T);
  };
  const mainView = () => env.views().at(-1).v;
  const st0 = stats(mainView());
  const region = st0.region;
  const peak = () => stats(mainView()).peak;
  // tallest thing in the piece (for the clip outline)
  let hMax = 4;
  for (const b of world.buildings) if (b.x1 > region[0] && b.x0 < region[2] && b.y1 > region[1] && b.y0 < region[3]) hMax = Math.max(hMax, b.h + (b.gable ? 2 : 0));
  for (const t of world.trees ?? []) if (t.x > region[0] && t.x < region[2] && t.y > region[1] && t.y < region[3]) hMax = Math.max(hMax, (t.zc ?? 0) + (t.r ?? 0));
  // the thermometer's spot: scene.globe.probe, or the middle of the piece
  const probeXY = scene.globe?.probe ?? [(region[0] + region[2]) / 2, (region[1] + region[3]) / 2];
  const probe = world.cellIndex(probeXY[0], probeXY[1]);
  const probeName = (() => {
    const b = world.bld[probe];
    if (b >= 0) return (world.buildings[b].name ?? 'roof').toLowerCase().replace(/ \(.*\)/, '') + ', roof';
    const g = scene.ground[world.parcel[probe]];
    return g && g.name ? g.name : 'ground';
  })();

  // ---- page parts ---------------------------------------------------------------------
  const title = scene.title;
  doc.body.insertAdjacentHTML(
    'afterbegin',
    `<div id="gSky" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${floorSvg()}</svg></div><svg id="gSlab" aria-hidden="true"><polygon class="l"/><polygon class="r"/></svg>`,
  );
  doc.body.insertAdjacentHTML(
    'beforeend',
    `<canvas id="gFx" aria-hidden="true"></canvas><canvas id="gAir" aria-hidden="true"></canvas>
    <svg id="gGlass" viewBox="0 0 100 100" aria-hidden="true">${glassSvg()}</svg>
    <div id="gBase">
      <div class="g-plinth">
        <svg class="g-draw" viewBox="0 0 200 60" aria-hidden="true">${plinthSvg()}</svg>
        <div class="g-plate"><span class="g-name">${title}</span><b id="gClock">24-hour average</b></div>
      </div>
      <div class="g-controls">
        <div class="g-row g-main">
          <button type="button" id="gShake" class="g-knob" title="Shake the globe (or drag it, or shake your phone)">Shake</button>
          <div class="g-thermo" title="Surface temperature at this spot, from the model"><span class="g-tube"><i id="gCol"></i></span><span><b id="gTemp"></b> <small>${probeName} surface</small><br><em id="gDelta"></em></span></div>
        </div>
        <div class="g-row g-small">
          <button type="button" class="g-sw" data-g="heat" aria-pressed="false" title="Colour every surface by how much hotter than the air it is (key: T)"><i></i>heat colours</button>
          <button type="button" class="g-sw" data-g="sound" aria-pressed="false"><i></i>sound</button>
          <button type="button" class="g-sw" data-g="lift" aria-pressed="false" title="Take the glass off: the whole block, with the time of day"><i></i>whole block</button>
          <button type="button" id="gDrawerBtn" class="g-drawer" aria-expanded="false" aria-controls="gDrawer">how to read · sources</button>
        </div>
      <p class="g-fine"><b class="g-red">Red</b>: hotter than its own 24-hour average. <b>Shimmer and rising air</b>: ground hotter than the air. ${COOL_H} hours of cooling, sped up. Shaking shows the heat; it changes no number.</p>
      </div>
    </div>
    <div id="gDrawer" role="dialog" aria-label="Notes and sources" hidden>
      <div class="hand">How to read the globe</div>
      <p>At rest each spot shows its <b>24-hour average</b> surface temperature, so the ink is still. A shake jumps to the hour when this piece's ground is hottest (walls and the air peak later). <b>Red</b> shows how much hotter each surface is than its own average; the <b>shimmer</b> and the strands of <b>rising air</b> are heat haze, over ground hotter than the air; they thin out as it cools.</p>
      <p>Then the model's afternoon runs on, ${COOL_H} hours in ${COOL_S} seconds. Most of the cooling is the sun going down; what the material changes is how fast. Sunlit thin roofs drop first; thick paving, stone and walls lag and stay warm into the evening. <b>Calm means back to its average, not cool:</b> the average includes the night, and at the end much of the ground is still warmer than the air, which is what keeps city nights hot.</p>
      <p class="g-src">Made-up block, calculated temperatures, not measured. <a href="../../references.html">Sources</a> · <button type="button" id="gTerms">terms</button></p>
      <div id="gCards"></div>
    </div>
    <button type="button" id="gReturn" hidden>put the glass back</button>`,
  );
  const $ = (id) => doc.getElementById(id);
  const sky = $('gSky');
  const slab = $('gSlab');
  const fx = $('gFx');
  const air = $('gAir');
  const actx = air.getContext('2d');
  const glass = $('gGlass');
  const base = $('gBase');
  const drawer = $('gDrawer');
  const plinthEl = base.querySelector('.g-plinth');
  const fctx = fx.getContext('2d');
  const sh = doc.createElement('canvas'); // shimmer scratch
  const shc = sh.getContext('2d');
  const mk = doc.createElement('canvas'); // mask scratch
  const mkc = mk.getContext('2d');
  // the block's own panel (cards) moves into the drawer while the glass is on
  const panel = doc.querySelector('.blockpanel');
  const panelHome = panel ? { parent: panel.parentNode, next: panel.nextSibling } : null;

  // ---- state --------------------------------------------------------------------------
  const G = {
    on: S.globe,
    phase: 'rest', // rest | shake | cool | settle
    t0: 0, // phase start (s)
    tilt: 0,
    rate: 0,
    drag: null,
    lastShake: -10,
    t: 0, // cooling time shown (model hours after the peak)
    layout: null,
    restHour: null,
    heat: 0, // 0..1 strength of the wash (fades in and out)
    haze: 0, // 0..1 strength of the shimmer
    warm: 0, // share of the piece still warmer than the air (> 2 K)
  };

  // ---- layout -------------------------------------------------------------------------
  const layout = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const narrow = vw < 640;
    // the plinth is about 0.17 D tall; the controls under it need about ctl px
    const ctl = narrow ? 150 : 112;
    const D = Math.max(220, Math.min(vw - (narrow ? 12 : 40), (vh - ctl - (narrow ? 70 : 30)) / 1.12));
    const baseH = Math.max(36, D * 0.12);
    const top = Math.max(narrow ? 64 : 14, (vh - D * 1.12 - ctl) / 2);
    const cx = vw / 2;
    const cy = top + D / 2;
    // fit the piece inside the glass: every corner (ground, tallest top, foot of the cut earth)
    // within R_IN of the centre, with the front corner standing on the floor at FLOOR_Y
    const [x0, y0, x1, y1] = region;
    const P = [(x0 + x1) / 2, (y0 + y1) / 2];
    const iP = iso(P[0], P[1], 0);
    const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const slabT = Math.max(8, D * 0.035);
    const R_IN = D * 0.445;
    const floorY = cy + D * 0.36;
    const place = (z) => {
      const ib = iso(x1, y1, 0);
      const ty = floorY - slabT - (ib[1] - iP[1]) * z;
      const pts = [];
      for (const [x, y] of corners) {
        for (const h of [0, hMax]) {
          const q = iso(x, y, h);
          pts.push([cx + (q[0] - iP[0]) * z, ty + (q[1] - iP[1]) * z]);
        }
        const q = iso(x, y, 0);
        pts.push([cx + (q[0] - iP[0]) * z, ty + (q[1] - iP[1]) * z + slabT]);
      }
      return { ty, ok: pts.every(([a, b]) => Math.hypot(a - cx, b - cy) <= R_IN) };
    };
    let lo = 0.05;
    let hi = 30;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (place(m).ok) lo = m;
      else hi = m;
    }
    const z = lo;
    const ty = place(z).ty;
    const d = (ty - vh / 2) / (2 * ISO_S * z);
    G.layout = { vw, vh, D, baseH, top, cx, cy, z, slabT, floorY, cam: { z, cx: P[0] - d, cy: P[1] - d } };
    // the plinth: its brass collar (svg y 12 of 60) covers the bottom of the glass, which sits in it
    const plw = D * 0.7;
    const plh = plw * 0.3;
    const bTop = top + D * 0.935 - plh * (12 / 60);
    G.layout.plinth = { x: cx - plw / 2, y: bTop, w: plw, foot: bTop + plh * (49 / 60) };
    Object.assign(sky.style, { left: `${cx - D / 2}px`, top: `${top}px`, width: `${D}px`, height: `${D}px` });
    Object.assign(glass.style, { left: `${cx - D / 2}px`, top: `${top}px`, width: `${D}px`, height: `${D}px` });
    sky.style.setProperty('--floor', `${((floorY - top) / D) * 100}%`);
    air.style.clipPath = `circle(${(D * 0.47).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
    const bw = Math.min(vw - 12, Math.max(D * 0.8, plw, 340));
    Object.assign(base.style, { left: `${cx - bw / 2}px`, top: `${bTop}px`, width: `${bw}px` });
    base.style.setProperty('--pw', `${plw}px`);
    base.style.setProperty('--bh', `${baseH}px`);
    base.style.setProperty('--fs', `${clamp(D / 52, 11, 16)}px`);
    S.cam = { ...G.layout.cam };
    outline();
  };
  /** Screen point (CSS px) of a world point under the current camera. */
  const scr = (x, y, z = 0) => {
    const L = G.layout;
    const p = iso(x, y, z);
    const c = iso(S.cam.cx, S.cam.cy, 0);
    return [L.vw / 2 + (p[0] - c[0]) * S.cam.z, L.vh / 2 + (p[1] - c[1]) * S.cam.z];
  };
  const outline = () => {
    const [x0, y0, x1, y1] = region;
    const H = hMax + 1;
    const pts = [scr(x0, y1), scr(x0, y1, H), scr(x0, y0, H), scr(x1, y0, H), scr(x1, y0), scr(x1, y1)];
    const poly = `polygon(${pts.map(([a, b]) => `${a.toFixed(1)}px ${b.toFixed(1)}px`).join(',')})`;
    canvas.style.clipPath = poly;
    fx.style.clipPath = poly;
    // the cut earth under the front edges
    const L = G.layout;
    const t = L.slabT;
    const a = scr(x0, y1);
    const b = scr(x1, y1);
    const c = scr(x1, y0);
    const q = (p) => p.map((v) => v.toFixed(1)).join(',');
    slab.querySelector('.l').setAttribute('points', [a, b, [b[0], b[1] + t], [a[0], a[1] + t]].map(q).join(' '));
    slab.querySelector('.r').setAttribute('points', [b, c, [c[0], c[1] + t], [b[0], b[1] + t]].map(q).join(' '));
  };

  // ---- the heat wash: an excess field, cell images at ground and roof height ---------
  const N = world.n;
  const heights = [...new Set(world.buildings.map((b) => b.h))];
  const cellCanvas = () => {
    const c = doc.createElement('canvas');
    c.width = N;
    c.height = N;
    return c;
  };
  // two layers of cell images (ground, and one per roof height): the wash (excess over the daily mean) and the haze (surface minus air)
  const layer = () => ({ ground: cellCanvas(), roofs: new Map(heights.map((h) => [h, cellCanvas()])) });
  const WASH = layer();
  const HAZE = layer();
  const fic = WASH.ground.getContext('2d');
  let fieldKey = '';
  /** Paint the excess at cooling time t (model hours after the peak) into the cell images; returns the piece's mean excess (K). */
  const paintField = (v, t) => {
    const st = stats(v);
    const T = v.thermal;
    const key = `${statsOf.size}|${t.toFixed(3)}|${T === mainView().thermal}`;
    const h = st.peak + t;
    const mk = () => ({ ground: fic.createImageData(N, N), roofs: new Map(heights.map((z) => [z, fic.createImageData(N, N)])) });
    const w = mk();
    const z = mk();
    let sum = 0;
    let warm = 0;
    const hot = [];
    const put = (L, i, a) => {
      const b = world.bld[i];
      const d = b >= 0 ? L.roofs.get(world.buildings[b].h).data : L.ground.data;
      d[i * 4] = 196;
      d[i * 4 + 1] = 66;
      d[i * 4 + 2] = 38;
      d[i * 4 + 3] = a;
    };
    for (const i of st.cells) {
      const e = excessAt(T, st.means, st.cross, st.peak, i, t);
      sum += e;
      const a = Math.round(255 * clamp(e / E_FULL, 0, 1));
      if (a) put(w, i, a);
      const q = hazeAt(T, i, h);
      if (q > 2) warm++;
      if (q > 4) hot.push(i, q);
      const b = Math.round(255 * clamp(q / E_HAZE, 0, 1));
      if (b) put(z, i, b);
    }
    const flush = (L, img) => {
      L.ground.getContext('2d').putImageData(img.ground, 0, 0);
      for (const [hh, c] of L.roofs) c.getContext('2d').putImageData(img.roofs.get(hh), 0, 0);
    };
    flush(WASH, w);
    flush(HAZE, z);
    fieldKey = key;
    G.warm = warm / Math.max(1, st.cells.length);
    G.hot = hot;
    return sum / Math.max(1, st.cells.length);
  };
  /** Draw the cell images onto ctx under the camera (device px), alpha a. */
  const drawField = (ctx, a, comp = 'source-over', L = WASH) => {
    const dpr = R.dpr;
    const [ox, oy, Z] = R.origin(S.cam, canvas.width, canvas.height);
    const c = world.cell * Z;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.globalCompositeOperation = comp;
    ctx.imageSmoothingEnabled = true;
    ctx.setTransform(ISO_C * c, ISO_S * c, -ISO_C * c, ISO_S * c, ox, oy);
    ctx.drawImage(L.ground, 0, 0);
    for (const [h, img] of L.roofs) {
      ctx.setTransform(ISO_C * c, ISO_S * c, -ISO_C * c, ISO_S * c, ox, oy - h * ISO_Z * Z);
      ctx.drawImage(img, 0, 0);
    }
    ctx.restore();
    void dpr;
  };

  // ---- shake --------------------------------------------------------------------------
  const now = () => performance.now() / 1000;
  /** Shake with strength p (0..1): a harder shake tips the globe further and stirs the air more. */
  const shake = (kick = 0.18, p = 0.7) => {
    if (!G.on) return;
    const t = now();
    G.power = clamp(p, 0.2, 1);
    G.rate += (G.tilt >= 0 ? -1 : 1) * kick * 3;
    if (t - G.lastShake < 0.6 && G.phase !== 'rest') return;
    G.lastShake = t;
    G.phase = 'shake';
    G.t0 = t;
    G.t = 0;
    G.restHour = G.restHour ?? S.hour;
    env.setHour(peak());
    sound.whoosh(G.power);
  };
  $('gShake').addEventListener('click', () => {
    askMotion();
    sound.click();
    shake(0.22);
  });
  // drag the globe: tilt follows the pointer; a lively drag shakes
  canvas.addEventListener('pointerdown', (e) => {
    if (!G.on) return;
    G.drag = { x: e.clientX, last: e.clientX, tl: now(), dist: 0, shook: false, v: 0 };
    sound.chime();
  });
  canvas.addEventListener('pointermove', (e) => {
    const d = G.drag;
    if (!G.on || !d) return;
    const dx = e.clientX - d.last;
    const t = now();
    const dt = Math.max(1 / 240, t - d.tl);
    // smoothed drag speed, in globe widths per second
    d.v = 0.7 * d.v + 0.3 * (Math.abs(dx) / dt / G.layout.D);
    d.tl = t;
    d.dist += Math.abs(dx);
    d.last = e.clientX;
    const tilt = TILT_MAX * Math.tanh((e.clientX - d.x) / (G.layout.D * 0.6));
    // keep the tilt's speed, so a release throws it
    G.rate = 0.6 * G.rate + 0.4 * ((tilt - G.tilt) / dt);
    G.tilt = tilt;
    if (!d.shook && d.dist > G.layout.D * 0.35 && d.v > 0.8) {
      d.shook = true;
      shake(0, clamp(d.v / 4, 0.2, 1));
    }
  });
  const endDrag = () => {
    G.drag = null;
    G.rate = clamp(G.rate, -1, 1);
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  // Space: a vigorous double shake
  window.addEventListener('keydown', (e) => {
    if (!G.on || e.key !== ' ' || (e.target && /INPUT|BUTTON|TEXTAREA/.test(e.target.tagName))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    shake(0.26, 1);
    setTimeout(() => {
      G.rate += (G.tilt >= 0 ? -1 : 1) * 0.13 * 3;
    }, 220);
  }, true);
  // phones: shake the phone (iOS asks once, on a tap of the shake knob)
  let motionAsked = false;
  const onMotion = (e) => {
    const a = e.accelerationIncludingGravity || e.acceleration;
    if (!a) return;
    const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
    if (Math.abs(m - 9.81) > 9) shake(0.2, clamp((Math.abs(m - 9.81) - 9) / 15 + 0.4, 0.4, 1));
  };
  const askMotion = () => {
    if (motionAsked) return;
    motionAsked = true;
    const DM = window.DeviceMotionEvent;
    if (DM && typeof DM.requestPermission === 'function') {
      DM.requestPermission().then((r) => r === 'granted' && window.addEventListener('devicemotion', onMotion)).catch(() => {});
    } else if (DM) window.addEventListener('devicemotion', onMotion);
  };
  if (window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission !== 'function') {
    window.addEventListener('devicemotion', onMotion);
    motionAsked = true;
  }

  // ---- switches, drawer, lifting the glass -------------------------------------------
  const sw = (k) => base.querySelector(`[data-g="${k}"]`);
  base.addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('[data-g]') : null;
    if (!b) return;
    const k = b.dataset.g;
    if (k === 'heat') env.toggleThermal();
    else if (k === 'sound') b.setAttribute('aria-pressed', String(sound.set(b.getAttribute('aria-pressed') !== 'true')));
    else if (k === 'lift') setOn(false);
    sound.click();
    sync();
  });
  $('gDrawerBtn').addEventListener('click', () => {
    drawer.hidden = !drawer.hidden;
    $('gDrawerBtn').setAttribute('aria-expanded', String(!drawer.hidden));
    sound.click();
  });
  $('gTerms').addEventListener('click', () => doc.getElementById('termsBtn').click());
  $('gReturn').addEventListener('click', () => setOn(true));
  const sync = () => {
    sw('heat').setAttribute('aria-pressed', String(!!S.thermal));
    doc.body.classList.toggle('globe', G.on);
    $('gReturn').hidden = G.on;
  };
  let saved = null;
  function setOn(on) {
    G.on = !!on;
    S.globe = G.on;
    if (!G.on) {
      saved = { notes: S.notes };
      S.notes = saved.notes0 ?? true;
      canvas.style.clipPath = '';
      canvas.style.transform = '';
      S.cam = { ...scene.startCam };
      if (G.restHour !== null) env.setHour(G.restHour);
      G.phase = 'rest';
      drawer.hidden = true;
      if (panel && panelHome) panelHome.parent.insertBefore(panel, panelHome.next);
    } else {
      S.notes = false;
      if (panel) $('gCards').appendChild(panel);
      layout();
      env.setHour(peak());
    }
    sync();
    env.draw();
  }

  // ---- per frame ----------------------------------------------------------------------
  let lastT = now();
  let lastClock = '';
  // ---- rising heat: wavy strands of warm air leave hot ground and fade as they rise -----
  // (no particles: what rises is the haze itself; how many and how strong follows the
  // ground's excess over the air, so they thin out as the model cools)
  const wisps = [];
  const rnd = makeRng(1789); // seeded, like every other drawing on the page
  let spawnAcc = 0;
  const stepAir = (t, dt) => {
    const dpr = R.dpr;
    actx.setTransform(1, 0, 0, 1, 0, 0);
    actx.clearRect(0, 0, air.width, air.height);
    if (reduce) return;
    const L = G.layout;
    const hot = G.hot ?? [];
    const n = hot.length / 2;
    if (n && G.haze > 0.01 && G.phase !== 'rest') {
      spawnAcc += dt * 40 * G.haze * Math.min(1, n / 120) * (G.phase === 'shake' ? 2.5 : 1);
      while (spawnAcc >= 1) {
        spawnAcc -= 1;
        const k = Math.floor(rnd() * n);
        const i = hot[2 * k];
        const q = hot[2 * k + 1];
        const b = world.bld[i];
        const h = b >= 0 ? world.buildings[b].h : 0;
        const [sx, sy] = scr((i % N) * world.cell + world.cell / 2, Math.floor(i / N) * world.cell + world.cell / 2, h);
        wisps.push({ x: sx, y: sy, age: 0, life: 1.6 + rnd() * 1.4, a: clamp(q / E_HAZE, 0.15, 1), ph: rnd() * 6.3, len: L.D * (0.05 + 0.05 * rnd()) });
      }
    } else spawnAcc = 0;
    for (let k = wisps.length - 1; k >= 0; k--) {
      const w = wisps[k];
      w.age += dt;
      w.y -= L.D * 0.11 * dt;
      if (w.age >= w.life) wisps.splice(k, 1);
    }
    actx.lineCap = 'round';
    for (const w of wisps) {
      const f = w.age / w.life;
      const al = w.a * Math.sin(Math.PI * f) * 0.55;
      if (al < 0.01) continue;
      actx.strokeStyle = `rgba(178,74,46,${al.toFixed(3)})`;
      actx.lineWidth = 1.1 * dpr;
      actx.beginPath();
      const segs = 10;
      for (let j = 0; j <= segs; j++) {
        const u = j / segs;
        const yy = w.y - u * w.len;
        const xx = w.x + (2 + 6 * f) * Math.sin(w.ph + u * 5 + t * 3.1);
        if (j) actx.lineTo(xx * dpr, yy * dpr);
        else actx.moveTo(xx * dpr, yy * dpr);
      }
      actx.stroke();
    }
  };

  const frame = () => {
    const t = now();
    const dt = Math.min(0.05, t - lastT);
    lastT = t;
    if (!G.on) {
      fctx.clearRect(0, 0, fx.width, fx.height);
      return;
    }
    if (fx.width !== canvas.width || fx.height !== canvas.height) {
      fx.width = sh.width = mk.width = air.width = canvas.width;
      fx.height = sh.height = mk.height = air.height = canvas.height;
    }
    // tilt: the spring unless the pointer holds it
    if (!G.drag) {
      const was = G.tilt;
      [G.tilt, G.rate] = springStep(G.tilt, G.rate, dt, 110, 0.35);
      if (Math.abs(G.tilt) > TILT_MAX) {
        G.tilt = Math.sign(G.tilt) * TILT_MAX;
        G.rate *= -0.3;
      }
      // the lifted foot comes back down on the table
      if (was * G.tilt < 0 && Math.abs(G.rate) > 0.25) {
        sound.thud();
        G.land = t;
      }
    }
    const L = G.layout;
    // one rigid body: glass, contents and plinth rock together on the plinth's foot on the side they tip to
    const Pl = L.plinth;
    const px = L.cx + Math.sign(G.tilt || 1) * Pl.w * 0.46;
    const py = Pl.foot;
    const settle = G.land && t - G.land < 0.08 ? ' translateY(1px)' : '';
    const tr = Math.abs(G.tilt) > 1e-4 || settle ? `rotate(${(G.tilt * 57.3).toFixed(2)}deg)${settle}` : '';
    for (const [el, ox, oy] of [[canvas, 0, 0], [fx, 0, 0], [air, 0, 0], [slab, 0, 0], [sky, L.cx - L.D / 2, L.top], [glass, L.cx - L.D / 2, L.top], [plinthEl, Pl.x, Pl.y]]) {
      el.style.transformOrigin = `${(px - ox).toFixed(1)}px ${(py - oy).toFixed(1)}px`;
      el.style.transform = tr;
    }
    // phase clock
    const pt = t - G.t0;
    let wobble = 0;
    if (G.phase === 'shake') {
      G.heat = Math.min(1, pt / 0.4);
      wobble = 1 - pt / SHAKE_S;
      if (pt >= SHAKE_S) {
        G.phase = 'cool';
        G.t0 = t;
      }
    } else if (G.phase === 'cool') {
      G.t = Math.min(COOL_H, (pt / COOL_S) * COOL_H);
      const h = Math.round((peak() + G.t) * 4) / 4;
      if (Math.abs(h - S.hour) > 1e-6 && Math.abs(((h - S.hour + 36) % 24) - 12) > 1e-6) env.setHour(h, true);
      if (G.t >= COOL_H) {
        G.phase = 'settle';
        G.t0 = t;
      }
    } else if (G.phase === 'settle') {
      // the wash goes, the shimmer over ground still warmer than the air lingers a moment
      G.heat = Math.max(0, 1 - pt / 1.2);
      G.haze = clamp((SETTLE_S - pt) / 1.5, 0, 1);
      if (pt >= SETTLE_S) {
        G.phase = 'rest';
        G.t = 0;
        env.setHour(peak());
      }
    } else {
      G.heat = 0;
      G.haze = 0;
    }
    if (G.phase === 'shake' || G.phase === 'cool') G.haze = Math.max(G.haze, G.heat);
    if (G.phase === 'shake' && pt < 0.05) G.t = 0;
    // field (only when the time shown moved)
    const views = env.views();
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, fx.width, fx.height);
    let meanEx = 0;
    if (G.heat > 0.001 || G.haze > 0.001 || wobble > 0) {
      for (const { v, clip } of views) {
        meanEx = paintField(v, G.t);
        // shimmer: strips of the drawing pushed sideways, kept only where the air is hot
        // shimmer: where the ground is hotter than the air (the real cause of heat haze)
        const amp = reduce ? 0 : R.dpr * (1.2 + 6 * wobble * (G.power ?? 0.7)) * Math.max(G.haze, wobble);
        if (amp > 0.05) {
          shc.setTransform(1, 0, 0, 1, 0, 0);
          shc.globalCompositeOperation = 'source-over';
          shc.clearRect(0, 0, sh.width, sh.height);
          const s = Math.max(2, Math.round(3 * R.dpr));
          for (let y = 0; y < sh.height; y += s) {
            const off = amp * (Math.sin(t * 7.3 + y * 0.045) + 0.5 * Math.sin(t * 11.1 - y * 0.11));
            shc.drawImage(canvas, 0, y, canvas.width, s, off, y - amp * 0.3 * Math.sin(t * 5 + y * 0.02), canvas.width, s);
          }
          mkc.setTransform(1, 0, 0, 1, 0, 0);
          mkc.clearRect(0, 0, mk.width, mk.height);
          if (wobble > 0) {
            mkc.fillStyle = `rgba(0,0,0,${wobble.toFixed(3)})`;
            mkc.fillRect(0, 0, mk.width, mk.height);
          }
          drawField(mkc, Math.min(1, 1.6 * G.haze), 'lighter', HAZE);
          shc.globalCompositeOperation = 'destination-in';
          shc.drawImage(mk, 0, 0);
          fctx.save();
          if (clip) {
            fctx.beginPath();
            fctx.rect(clip[0], 0, clip[1] - clip[0], fx.height);
            fctx.clip();
          }
          fctx.drawImage(sh, 0, 0);
          fctx.restore();
        }
        // the wash: how much hotter than its own average
        fctx.save();
        if (clip) {
          fctx.beginPath();
          fctx.rect(clip[0], 0, clip[1] - clip[0], fx.height);
          fctx.clip();
        }
        drawField(fctx, 0.55 * G.heat); // plain paint, so it reads the same over the shimmer and without it
        fctx.restore();
      }
    }
    stepAir(t, dt);
    sound.level(clamp(meanEx / 10, 0, 1) * G.heat + 0.15);
    // thermometer and clock
    const T = mainView().thermal;
    const stM = stats(mainView());
    const usual = stM.means[probe];
    const temp = G.phase === 'rest' ? usual : T.ts(probe, stM.peak + G.t);
    const clock = G.phase === 'rest'
      ? '24-hour average'
      : G.phase === 'settle'
        ? `${hhmm(stM.peak + COOL_H)} · ${Math.round(100 * (G.warm ?? 0))}% still warmer than the air`
        : `${hhmm(stM.peak + G.t)}${G.phase === 'shake' ? ', hottest for the ground' : ''}`;
    if (clock !== lastClock) {
      $('gClock').textContent = clock;
      lastClock = clock;
    }
    $('gTemp').textContent = `${Math.round(temp)} °C`;
    const dd = Math.round(temp - usual);
    $('gDelta').textContent = G.phase === 'rest' ? `its usual (24-hour average)` : `${dd > 0 ? '+' : dd < 0 ? '−' : '±'}${Math.abs(dd)}° vs its usual ${Math.round(usual)} °C`;
    $('gCol').style.height = `${clamp((temp - 15) / 60, 0.05, 1) * 100}%`;
    void fieldKey;
  };

  window.addEventListener('resize', () => {
    if (!G.on) return;
    layout();
    env.draw();
  });
  if (G.on) {
    S.notes = false;
    if (panel) $('gCards').appendChild(panel);
    layout();
    S.hour = peak();
    if (!reduce) {
      setTimeout(() => {
        G.rate += 0.3;
        $('gShake').classList.add('g-hint');
      }, 900);
      setTimeout(() => $('gShake').classList.remove('g-hint'), 4200);
    }
  }
  sync();

  return {
    frame,
    active: () => G.on && (G.phase !== 'rest' || Math.abs(G.tilt) > 1e-4 || Math.abs(G.rate) > 1e-4),
    syncHeat: () => sync(),
    api: {
      /** Globe state: on, phase, model hours shown after the peak, wash strength, the piece, its hottest hour, the thermometer. */
      state: () => ({ on: G.on, phase: G.phase, t: G.t, heat: G.heat, region: region.slice(), peak: peak(), probe: { x: probeXY[0], y: probeXY[1], name: probeName, temp: Number($('gTemp').textContent.replace(/[^0-9.-]/g, '')) } }),
      shake: () => shake(0.22),
      set: (o) => {
        if (o.on !== undefined) setOn(o.on);
      },
      /** Numbers behind the globe for the main view: daily means and crossing times of the piece's cells. */
      stats: () => {
        const s = stats(mainView());
        return { region: s.region, peak: s.peak, cells: s.cells.length, means: s.cells.map((i) => s.means[i]), cross: s.cells.map((i) => s.cross[i]) };
      },
      /** Jump the cooling clock to t model hours after the peak (checks), without the shake. */
      seek: (t) => {
        G.phase = t > 0 ? 'cool' : 'shake';
        G.t0 = now() - (t / COOL_H) * COOL_S;
        G.t = t;
        G.heat = 1;
        env.setHour(peak() + t);
      },
    },
  };
}

// The heat loupe (default view): the block as a black-and-white ink drawing,
// a brass magnifier that shows the heat view under it, and a printed 24-hour
// dial to set the time.
//
// Nothing here changes the model. The lens shows the renderer's own heat-view
// tiles (surface minus air) at 1.15x. The shimmer and the rising strands follow
// the same surface-minus-air difference at the spot, so they fade where the
// ground has cooled to the air. The readout, the pins and the three
// exploration marks all read thermal.ts and thermal.air.
//
// ?loupe=0 opens the plain map (the previous interface).

import { iso, unIso, clamp, makeRng } from './core.js';
import { quantHour } from './render.js';

export const ZOOM = 1.15; // optical magnification inside the lens
export const E_HAZE = 25; // surface minus air (K) for the full shimmer
export const HAZE_MIN = 8; // K: below this no strands rise (microclimate review: a +6 K courtyard should not look like a +34 K lane)
export const SHIMMER_PX = 2.2; // CSS px sideways shift at full shimmer
export const DIAL_LO = 6; // the dial's hours
export const DIAL_HI = 23;
export const MAX_PINS = 3;
export const NEAR_MARK = 22;
export const SAME_K = 3; // K: pin differences below this are "about the same" (within the model's uncertainty) // CSS px: the lens centre counts as "on" a mark
export const MARK_H = { hot: 15, cool: 15, slow: 22 }; // hours each mark is chosen at

const PAPER = '#fbf7ee';
const INK = '#2b2621';
const RED = '#a8321f'; // vermilion: pins, sun, seal
const BRASS = '#a9843a';
const BRASS_D = '#6f5420';

const hhmm = (h) => {
  const m = Math.round((((h % 24) + 24) % 24) * 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const fmt0 = (t) => `${Math.round(t)}`;

/** Surface minus air at a cell, K (never below 0): what the shimmer follows. */
export function hazeAt(thermal, i, h) {
  return Math.max(0, thermal.ts(i, h) - thermal.air(h));
}

/** Dial angle (degrees, 0 = to the right, clockwise, 12:00 at the top) of an hour. */
export const hourToAngle = (h) => (h - 12) * 15 - 90;
/** The hour at a dial angle, kept on the dial's range and to quarter hours when snap is set. */
export function angleToHour(a, snap = false) {
  let h = (((a + 90) / 15 + 12) % 24 + 24) % 24;
  // the gap between 23:00 and 6:00 goes to the nearer end
  const mid = ((DIAL_HI + DIAL_LO + 24) / 2) % 24; // 02:30: the middle of the night gap
  if (h > DIAL_HI || h < mid) h = DIAL_HI;
  else if (h < DIAL_LO) h = DIAL_LO;
  return snap ? Math.round(h * 4) / 4 : h;
}

/** Material id and display name of a 5 m cell: the roof over it, else the ground parcel. */
export function cellMaterial(world, scene, mats, i) {
  const n = world.n;
  const b = world.bld[i];
  if (b >= 0) {
    const B = world.buildings[b];
    const id = B.roof;
    return { id, name: (mats[id] && mats[id].name) || B.name, roof: true, h: B.h };
  }
  const x = ((i % n) + 0.5) * world.cell;
  const y = (Math.floor(i / n) + 0.5) * world.cell;
  const g = scene.ground[world.parcelAt(x, y)];
  const id = g ? g.mat : null;
  return { id, name: (id && mats[id] && mats[id].name) || (g && g.name) || 'Ground', roof: false, h: 0 };
}

const val = (p) => (p && typeof p === 'object' ? p.value : p);

/**
 * One short sentence on why a mark is where it is, from the model's own inputs
 * at that cell: material albedo, evaporation, sun or shade, and open sky.
 */
export function insight(kind, c) {
  const pct = (x) => `${Math.round(x * 100)}%`;
  const glare = c.glass > 50 ? ' It also gets sunlight reflected off the glass towers.' : '';
  if (kind === 'hot') {
    const dark = c.alpha != null && c.alpha < 0.25;
    return `${c.sunlit ? 'In full sun' : 'Hot even out of direct sun'}${dark ? ` and dark: it reflects only ${pct(c.alpha)} of the sunlight` : ''}.${glare}`;
  }
  if (kind === 'cool') {
    if (c.wet) return 'Wet or green: much of the sun\'s heat goes into evaporating water, not into warming the surface.';
    if (!c.sunlit) return Math.round(c.dAir) < 2 ? 'In shade: no direct sun, so it stays at about the air temperature.' : `In shade: no direct sun, so it stays only ${Math.round(c.dAir)}° above the air.`;
    return `It reflects ${pct(c.alpha ?? 0)} of the sunlight, so it absorbs less of it.`;
  }
  if (c.svf < 0.6) return `Only ${pct(c.svf)} open sky above it: much of its night-time radiation hits the walls around it instead of the sky, so the day's heat leaves slowly.`;
  return 'It stores the day\'s heat in its mass and gives it back slowly after sunset.';
}

/** A mark's note, said for the mark's own hour: "At 15:00 the hottest surface here (69 °C, +34° over the air). ..." */
export function markNote(m) {
  const what = { hot: 'the hottest surface here', cool: 'the coolest surface here', slow: 'the surface furthest above the air' }[m.kind];
  const at = `${String(m.hour).padStart(2, '0')}:00`;
  return `At ${at} ${what} (${Math.round(m.ts)} °C, ${airLine(m.dAir)}). ${m.text}`;
}

/**
 * The three exploration marks of a model: the hottest cell at 15:00, the
 * coolest at 15:00, and the one still most above the air at 22:00. Border cells
 * are left out, and marks keep at least 25 m apart. ok(i, z): false for a cell
 * the drawing hides (behind a building or under a tree crown).
 */
export function findMarks(world, thermal, scene, mats, ok = () => true) {
  const n = world.n;
  const edge = Math.max(1, Math.round(10 / world.cell));
  const inner = (i) => {
    const a = i % n;
    const b = Math.floor(i / n);
    return a >= edge && b >= edge && a < n - edge && b < n - edge;
  };
  const sep = 25 / world.cell;
  const marks = [];
  const far = (i) => marks.every((m) => Math.hypot((m.i % n) - (i % n), Math.floor(m.i / n) - Math.floor(i / n)) >= (m.kind === 'hot' && marks.length === 2 ? 60 / world.cell : sep));
  const pickBest = (score) => {
    let best = -1;
    let bs = -Infinity;
    for (let i = 0; i < n * n; i++) {
      if (!inner(i) || !far(i)) continue;
      const s = score(i);
      if (s <= bs) continue;
      const b = world.bld[i];
      if (!ok(i, b >= 0 ? world.buildings[b].h : 0)) continue;
      bs = s;
      best = i;
    }
    return best;
  };
  const kinds = [
    ['hot', (i) => thermal.ts(i, MARK_H.hot)],
    ['cool', (i) => -thermal.ts(i, MARK_H.cool)],
    ['slow', (i) => thermal.ts(i, MARK_H.slow) - thermal.air(MARK_H.slow)],
  ];
  for (const [kind, score] of kinds) {
    const i = pickBest(score);
    if (i < 0) continue;
    const mat = cellMaterial(world, scene, mats, i);
    const m = mats[mat.id] || {};
    const hh = MARK_H[kind];
    const c = {
      alpha: val(m.alpha) ?? null,
      wet: !!((val(m.ef) ?? 0) >= 0.15 || m.tree || mat.id === 'water' || mat.id === 'grass' || mat.id === 'canopy'),
      sunlit: thermal.sunlit(i, hh) > 0.5,
      svf: world.svf[i],
      dAir: thermal.ts(i, hh) - thermal.air(hh),
      glass: thermal.shortwave ? thermal.shortwave(i, hh).glass : 0,
    };
    marks.push({
      kind,
      i,
      x: ((i % n) + 0.5) * world.cell,
      y: (Math.floor(i / n) + 0.5) * world.cell,
      z: mat.h,
      name: mat.name,
      hour: hh,
      ts: thermal.ts(i, hh),
      dAir: thermal.ts(i, hh) - thermal.air(hh),
      text: insight(kind, c),
    });
  }
  return marks;
}

export const MARK_LABEL = { hot: 'hottest at 15:00', cool: 'coolest at 15:00', slow: 'still furthest above the air at 22:00' };

/** How a reading compares with a pinned one, in words. */
export function compareLine(now, pin, hour, dAirNow) {
  const ref = `pin ${pin.n} (${pin.name}${pin.hour != null ? `, ${hhmm(pin.hour)}` : ''}${pin.tag ? ` ${pin.tag}` : ''})`;
  if (hour != null && pin.hour != null && Math.abs(hour - pin.hour) > 0.01 && dAirNow != null && pin.dAir != null) {
    // different hours: the air changed too, so compare how far each is above the air
    const e = dAirNow - pin.dAir;
    if (Math.abs(e) < SAME_K) return `about as far above the air as ${ref}`;
    return `${Math.round(Math.abs(e))}° ${e < 0 ? 'less' : 'more'} above the air than ${ref}`;
  }
  const d = now - pin.ts;
  const k = Math.round(Math.abs(d));
  if (Math.abs(d) < SAME_K) return `about the same as ${ref}`;
  return `${k}° ${d < 0 ? 'cooler' : 'hotter'} than ${ref}`;
}

/** Air comparison, in words: "+23° over the air" or "2° below the air". */
export const airLine = (d) => (Math.round(d) >= 0 ? `+${Math.round(d)}° over the air` : `${Math.abs(Math.round(d))}° below the air`);

// ---- ink drawing helpers (SVG) ----------------------------------------------------
const f1 = (v) => v.toFixed(1);

function dialSvg(R) {
  const c = R + 14;
  let ticks = '';
  for (let q = 0; q < 96; q++) {
    const h = q / 4;
    const on = h >= DIAL_LO && h <= DIAL_HI;
    const major = q % 12 === 0;
    const hour = q % 4 === 0;
    const L = major ? 9 : hour ? 5 : 2.5;
    if (!hour && !on) continue;
    const a = (hourToAngle(h) * Math.PI) / 180;
    ticks += `<path d="M${f1(c + R * Math.cos(a))} ${f1(c + R * Math.sin(a))}L${f1(c + (R - L) * Math.cos(a))} ${f1(c + (R - L) * Math.sin(a))}" stroke-opacity="${on ? (hour ? 0.85 : 0.5) : 0.25}"/>`;
  }
  const nums = [6, 9, 12, 15, 18, 21].map((h) => {
    const a = (hourToAngle(h) * Math.PI) / 180;
    return `<text x="${f1(c + (R - 20) * Math.cos(a))}" y="${f1(c + (R - 20) * Math.sin(a) + 4)}">${h}</text>`;
  }).join('');
  const W = 2 * c;
  return `<svg class="lp-dial" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" tabindex="0" role="slider" aria-label="time of day (left and right arrow keys)" aria-valuemin="${DIAL_LO}" aria-valuemax="${DIAL_HI}">
    <circle cx="${c}" cy="${c}" r="${R + 12}" fill="#f6efdf" fill-opacity=".88"/>
    <circle cx="${c}" cy="${c}" r="${R}" fill="none" stroke="${INK}" stroke-width="1"/>
    <circle cx="${c}" cy="${c}" r="${R - 9}" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width=".6"/>
    <g stroke="${INK}" stroke-width=".9" stroke-linecap="round">${ticks}</g>
    <g class="lp-nums">${nums}</g>
    <path id="lpArc" fill="none" stroke="${RED}" stroke-opacity=".55" stroke-width="2"/>
    <g id="lpSun"><g stroke="${RED}" stroke-width="1.3" stroke-linecap="round">${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
    const b = (k * Math.PI) / 4;
    return `<path d="M${f1(9 * Math.cos(b))} ${f1(9 * Math.sin(b))}L${f1(13 * Math.cos(b))} ${f1(13 * Math.sin(b))}"/>`;
  }).join('')}</g><circle r="6.5" fill="${PAPER}" stroke="${RED}" stroke-width="1.6"/></g>
  </svg>`;
}

function lensSvg(r) {
  // the magnifier: thin brass rim, a highlight, the crosshair, and a handle at the lower right
  const c = r + 4;
  const hl = 86; // handle length, px
  const a = Math.PI / 4;
  const hx0 = c + (r + 2) * Math.cos(a);
  const hy0 = c + (r + 2) * Math.sin(a);
  const hx1 = c + (r + hl) * Math.cos(a);
  const hy1 = c + (r + hl) * Math.sin(a);
  const W = c + r + hl + 10;
  return `<svg class="lp-frame" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}" aria-hidden="true">
    <path d="M${f1(hx0)} ${f1(hy0)}L${f1(c + (r + 18) * Math.cos(a))} ${f1(c + (r + 18) * Math.sin(a))}" stroke="${BRASS_D}" stroke-width="7" stroke-linecap="round"/>
    <path d="M${f1(c + (r + 18) * Math.cos(a))} ${f1(c + (r + 18) * Math.sin(a))}L${f1(hx1)} ${f1(hy1)}" stroke="${BRASS_D}" stroke-width="11" stroke-linecap="round"/>
    <path d="M${f1(c + (r + 20) * Math.cos(a))} ${f1(c + (r + 20) * Math.sin(a))}L${f1(hx1 - 2)} ${f1(hy1 - 2)}" stroke="${BRASS}" stroke-width="7" stroke-linecap="round"/>
    <path d="M${f1(c + (r + 24) * Math.cos(a) - 3)} ${f1(c + (r + 24) * Math.sin(a) + 1)}L${f1(hx1 - 8)} ${f1(hy1 - 6)}" stroke="#e7cf8f" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="${c}" cy="${c}" r="${r + 1.5}" fill="none" stroke="${BRASS_D}" stroke-width="5"/>
    <circle cx="${c}" cy="${c}" r="${r + 1.5}" fill="none" stroke="${BRASS}" stroke-width="3"/>
    <circle cx="${c}" cy="${c}" r="${r - 1.5}" fill="none" stroke="#f3e3b5" stroke-opacity=".55" stroke-width=".8"/>
    <path d="M${f1(c + (r - 10) * Math.cos(3.6))} ${f1(c + (r - 10) * Math.sin(3.6))}A${r - 10} ${r - 10} 0 0 1 ${f1(c + (r - 10) * Math.cos(4.35))} ${f1(c + (r - 10) * Math.sin(4.35))}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>
    <g stroke="${PAPER}" stroke-width="2.4" stroke-opacity=".8"><circle cx="${c}" cy="${c}" r="6" fill="none"/><path d="M${c - 12} ${c}H${c - 3}M${c + 3} ${c}H${c + 12}M${c} ${c - 12}V${c - 3}M${c} ${c + 3}V${c + 12}"/></g>
    <g stroke="${INK}" stroke-width="1"><circle cx="${c}" cy="${c}" r="6" fill="none"/><path d="M${c - 12} ${c}H${c - 3}M${c + 3} ${c}H${c + 12}M${c} ${c - 12}V${c - 3}M${c} ${c + 3}V${c + 12}"/></g>
  </svg>`;
}

/**
 * The loupe controller. env: {scene, world, root, canvas, S, R, viewAt, draw,
 * setHour, pick, cardData, showCard, hideCard, mats, dtStops, dtRgb}.
 */
export function loupeApp(env) {
  const { scene, root, canvas, S } = env;
  const $ = (id) => root.getElementById(id);
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const phone = () => window.innerWidth <= 700;
  const radius = () => (phone() ? 74 : 108);
  const L = { on: S.loupe, x: 0, y: 0, placed: false, grab: null, pins: [], marks: [], model: null, key: '', read: null, mark: null };

  // ---- DOM -----------------------------------------------------------------------------
  const body = root.body;
  body.insertAdjacentHTML(
    'beforeend',
    `<div id="lpLens" aria-hidden="true"><canvas id="lpCv"></canvas><div id="lpScale"><span id="lpScLo"></span><b id="lpScBar"></b><span id="lpScHi"></span></div></div>
    <div id="lpFrame" aria-hidden="true"></div><div id="lpGrip" aria-hidden="true"></div>
    <div id="lpCard" role="status" aria-live="polite"><i class="tack"></i><i class="tack b"></i>
      <div id="lpTitle" class="t"></div><div id="lpTemp" class="v"></div><div id="lpAir" class="a"></div><div id="lpBA" class="ba"></div><div id="lpCurve" class="cv"></div><div id="lpCmp" class="c"></div><div id="lpWhy" class="w"></div>
      <div class="acts"><button type="button" id="lpPin">pin</button><button type="button" id="lpMore">details</button></div></div>
    <div id="lpPins"></div><div id="lpMarks"></div>
    <div id="lpDialBox"><div id="lpDialSvg"></div><div id="lpClock" class="hand"></div>
      <div class="lp-sub">drag or flick the sun<br>heat-wave day</div></div>
    <div id="lpHelp" class="hand">surface temperatures, not the air · drag the lens · ← → or the sun: time · pin to compare · the three dots: hottest, coolest, still warm at night</div>`,
  );
  const lensEl = $('lpLens');
  const cv = $('lpCv');
  const cx2 = cv.getContext('2d');
  const scratch = document.createElement('canvas');
  const sctx = scratch.getContext('2d');
  const card = $('lpCard');
  const frame = $('lpFrame');
  const dialBox = $('lpDialBox');
  const DIAL_R = 84;
  $('lpDialSvg').innerHTML = dialSvg(DIAL_R);
  const sun = dialBox.querySelector('#lpSun');
  const arc = dialBox.querySelector('#lpArc');

  // the arc scale under the crosshair: the heat view's own colour ramp (surface minus air)
  const stops = env.dtStops;
  const lo = stops[0][0];
  const hi = stops[stops.length - 1][0];
  $('lpScBar').style.background = `linear-gradient(90deg, ${stops.map(([d]) => {
    const c = env.dtRgb(d);
    return `rgb(${c[0]},${c[1]},${c[2]}) ${(((d - lo) / (hi - lo)) * 100).toFixed(1)}%`;
  }).join(', ')})`;
  $('lpScLo').textContent = `${lo}°`;
  $('lpScHi').textContent = `+${hi}° or more over air`;

  let lastR = 0;
  const layout = () => {
    const r = radius();
    if (r === lastR) return;
    lastR = r;
    frame.innerHTML = lensSvg(r);
    lensEl.style.width = lensEl.style.height = `${2 * r}px`;
  };

  const sync = () => {
    body.classList.toggle('loupe', L.on);
    for (const el of [lensEl, frame, card, dialBox, $('lpPins'), $('lpMarks'), $('lpHelp'), $('lpGrip')]) el.hidden = !L.on;
  };

  // ---- geometry --------------------------------------------------------------------------
  const view = () => env.viewAt(L.x);
  const toWorld = (x, y) => {
    const R = env.R;
    const dpr = R.dpr;
    const [ox, oy, Z] = R.origin(S.cam, canvas.width, canvas.height);
    return unIso((x * dpr - ox) / Z, (y * dpr - oy) / Z, 0);
  };
  const toScreen = (x, y, z = 0) => {
    const R = env.R;
    const dpr = R.dpr;
    const [ox, oy, Z] = R.origin(S.cam, canvas.width, canvas.height);
    const p = iso(x, y, z);
    return [(ox + p[0] * Z) / dpr, (oy + p[1] * Z) / dpr];
  };
  const cellAt = (v, x, y) => {
    const w = v.world;
    if (x < 0 || y < 0 || x >= w.size || y >= w.size) return -1;
    return w.cellIndex(x, y);
  };

  /** True if the drawing shows this cell's own surface at its centre (no wall or crown in front). */
  const visible = (i, z) => {
    const w = view().world;
    const x = ((i % w.n) + 0.5) * w.cell;
    const y = (Math.floor(i / w.n) + 0.5) * w.cell;
    const p = env.pick(...toScreen(x, y, z));
    if (!p) return false;
    if (p.kind === 'building') return w.bld[i] === p.B.index;
    return p.kind === 'ground' && w.bld[i] < 0 && w.cellIndex(p.x, p.y) === i;
  };

  // ---- reading under the crosshair ------------------------------------------------------
  /** Which model the reading comes from, when a page has more than one: Before / After, splash on. */
  const stateTag = (p) => {
    if (env.retro) return p.view && p.view.id === 'before' ? 'Before' : 'After';
    if (body.dataset.splash === '1') return 'splash';
    return '';
  };
  const readAt = (sx, sy) => {
    const p = env.pick(sx, sy);
    if (!p) return null;
    const d = env.cardData(p);
    const v = p.view;
    const air = v.thermal.air(S.hour);
    return { p, d, title: d.title, material: d.material, ts: d.tsNow, dAir: d.tsNow - air, tag: env.retro && !(d.compare && d.compare.beforeNow != null) ? 'unchanged' : stateTag(p), x: p.x ?? (p.B ? (p.B.x0 + p.B.x1) / 2 : p.T.x), y: p.y ?? (p.B ? (p.B.y0 + p.B.y1) / 2 : p.T.y), z: p.B ? p.B.h : 0 };
  };

  // the day curve in the card: surface and air, 6:00 to 23:00, the hour shown marked; a click sets the time
  const CW = 200;
  const CH = 38;
  const cx = (h) => ((h - DIAL_LO) / (DIAL_HI - DIAL_LO)) * CW;
  const curve = (rd) => {
    if (!rd.d.tsAt) return '';
    const hs = [];
    for (let h = DIAL_LO; h <= DIAL_HI + 1e-9; h += 0.5) hs.push(h);
    const sv = hs.map((h) => rd.d.tsAt(h));
    const av = hs.map((h) => rd.d.airAt(h));
    const lo = Math.min(...sv, ...av) - 1;
    const hi = Math.max(...sv, ...av) + 1;
    const cy = (t) => CH - 3 - ((t - lo) / (hi - lo)) * (CH - 6);
    const path = (vs) => vs.map((t, k) => `${k ? 'L' : 'M'}${f1(cx(hs[k]))} ${f1(cy(t))}`).join('');
    const h = clamp(S.hour, DIAL_LO, DIAL_HI);
    return `<svg viewBox="0 0 ${CW} ${CH}" width="${CW}" height="${CH}" aria-hidden="true"><path d="${path(av)}" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width="1" stroke-dasharray="3 2"/><path d="${path(sv)}" fill="none" stroke="${RED}" stroke-width="1.5"/><path d="M${f1(cx(h))} 0V${CH}" stroke="${INK}" stroke-width=".8"/><circle cx="${f1(cx(h))}" cy="${f1(cy(rd.d.tsAt(h)))}" r="2.6" fill="${RED}"/></svg><span class="k"><b class="s"></b>surface <b class="a"></b>air · click to set the time</span>`;
  };

  const updateCard = () => {
    const r = radius();
    const rd = L.read;
    if (!rd) {
      card.classList.add('off');
      return;
    }
    card.classList.remove('off');
    $('lpTitle').textContent = rd.tag && env.retro ? `${rd.title} · ${rd.tag}` : rd.title;
    $('lpTemp').textContent = `${fmt0(rd.ts)} °C surface · ${airLine(rd.dAir)}`;
    $('lpAir').textContent = `air ${fmt0(rd.ts - rd.dAir)} °C at ${hhmm(S.hour)}`;
    // retrofit: the same surface in the other state, at the hour shown
    const c = rd.d.compare;
    $('lpBA').textContent = c && c.beforeNow != null ? `Before ${fmt0(c.beforeNow)} → After ${fmt0(c.afterNow)} °C (${c.afterNow - c.beforeNow < 0 ? '−' : '+'}${Math.abs(Math.round(c.afterNow - c.beforeNow))}°)${Math.round(c.afterNow - c.beforeNow) > 0 ? ' · why: details' : ''}` : env.retro ? 'the same Before and After' : '';
    const last = L.pins[L.pins.length - 1];
    $('lpCmp').textContent = last ? compareLine(rd.ts, last, S.hour, rd.dAir) : '';
    // a mark's note at its own hour only (else a hint to go there)
    $('lpWhy').textContent = L.mark ? (Math.abs(S.hour - L.mark.hour) <= 0.5 ? markNote(L.mark) : `${MARK_LABEL[L.mark.kind]}: click the dot to go to ${L.mark.hour}:00`) : '';
    $('lpCurve').innerHTML = curve(rd);
    // beside the lens, flipped to the left near the right edge
    const w = card.offsetWidth || 230;
    const right = L.x + r + 22 + w < window.innerWidth - 8;
    card.style.left = `${right ? L.x + r + 22 : Math.max(8, L.x - r - 22 - w)}px`;
    card.style.top = `${clamp(L.y - r * 0.85, 8, window.innerHeight - (card.offsetHeight || 110) - 8)}px`;
  };
  $('lpCurve').addEventListener('click', (e) => {
    const svg = $('lpCurve').querySelector('svg');
    if (!svg) return;
    const b = svg.getBoundingClientRect();
    const h = DIAL_LO + clamp((e.clientX - b.left) / b.width, 0, 1) * (DIAL_HI - DIAL_LO);
    setDialHour(h, false);
  });

  const pinLabel = (pin) => `${pin.n} · ${pin.name} · ${hhmm(pin.hour)}${pin.tag ? ` ${pin.tag}` : ''} · ${fmt0(pin.ts)}°`;
  const placePins = () => {
    $('lpPins').innerHTML = L.pins.map((pin) => {
      const [x, y] = toScreen(pin.x, pin.y, pin.z);
      // the label turns to the left near the right edge, so it stays on screen
      const flip = x > window.innerWidth - 190 ? ' l' : '';
      return `<button type="button" class="lp-pin${flip}" data-pin="${pin.n}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" title="remove pin ${pin.n}"><i></i><span>${pinLabel(pin)}</span></button>`;
    }).join('');
  };
  const placeMarks = () => {
    $('lpMarks').innerHTML = L.marks.map((m) => {
      const [x, y] = toScreen(m.x, m.y, m.z);
      return `<button type="button" class="lp-mark${L.mark === m ? ' on' : ''}" data-kind="${m.kind}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" title="${MARK_LABEL[m.kind]}" aria-label="${MARK_LABEL[m.kind]}"></button>`;
    }).join('');
  };
  // a dot: the lens goes there and the sun to the dot's hour
  $('lpMarks').addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('[data-kind]') : null;
    if (!b) return;
    const m = L.marks.find((k) => k.kind === b.dataset.kind);
    if (!m) return;
    const [x, y] = reveal(m.x, m.y, m.z);
    moveTo(x, y);
    setDialHour(m.hour, false);
  });

  /** A pin keeps the hour, the state and the value it was placed with: comparisons stay true when the time or a switch changes. */
  const addPin = () => {
    const rd = L.read;
    if (!rd) return null;
    if (L.pins.length >= MAX_PINS) L.pins.shift();
    const n = (L.pins.length ? Math.max(...L.pins.map((p) => p.n)) : 0) + 1;
    const pin = { n, x: rd.x, y: rd.y, z: rd.z, name: rd.title, ts: rd.ts, dAir: rd.dAir, hour: S.hour, tag: rd.tag };
    L.pins.push(pin);
    placePins();
    updateCard();
    return pin;
  };
  $('lpPin').addEventListener('click', addPin);
  $('lpMore').addEventListener('click', () => {
    if (L.read) env.showCard(L.read.p, L.x, L.y);
  });
  $('lpPins').addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('[data-pin]') : null;
    if (!b) return;
    L.pins = L.pins.filter((p) => String(p.n) !== b.dataset.pin);
    placePins();
    updateCard();
  });

  const moveTo = (x, y) => {
    L.x = clamp(x, 0, window.innerWidth);
    L.y = clamp(y, 0, window.innerHeight);
    L.placed = true;
    L.key = '';
    L.w = toWorld(L.x, L.y);
    L.cam = S.cam;
  };
  // panning or zooming carries the lens with the map, so it stays on the same spot
  const follow = () => {
    if (!L.placed || L.grab || !L.w || L.cam === S.cam) return;
    L.cam = S.cam;
    const [x, y] = toScreen(L.w[0], L.w[1], 0);
    L.x = clamp(x, 0, window.innerWidth);
    L.y = clamp(y, 0, window.innerHeight);
  };
  // bring a world point into the open part of the screen before the lens goes there
  const reveal = (wx, wy, wz) => {
    const [x, y] = toScreen(wx, wy, wz);
    const W = window.innerWidth, H = window.innerHeight, m = 140;
    if (x > m && y > m && x < W - m - 240 && y < H - m) return [x, y];
    const a = toWorld(x, y), b = toWorld(W * 0.45, H * 0.45);
    S.cam = { ...S.cam, cx: clamp(S.cam.cx + a[0] - b[0], 0, 400), cy: clamp(S.cam.cy + a[1] - b[1], 0, 400) };
    return toScreen(wx, wy, wz);
  };
  const startPos = () => {
    // the hottest mark if it is on screen, else the middle of the page
    const m = L.marks[0];
    if (m) {
      const [x, y] = toScreen(m.x, m.y, m.z);
      if (x > 120 && y > 120 && x < window.innerWidth - 260 && y < window.innerHeight - 120) return [x, y];
    }
    return [window.innerWidth * 0.5, window.innerHeight * 0.48];
  };

  // ---- pointer: called from app.js --------------------------------------------------------
  // The lens is picked up and moved, like a real one: a drag on the glass or the handle carries it,
  // a click or tap elsewhere on the map sets it down there, a drag elsewhere pans the map.
  const onHandle = (e) => {
    const r = radius();
    const u = (e.clientX - L.x + e.clientY - L.y) / Math.SQRT2; // along the handle (45 deg)
    const v = (e.clientX - L.x - (e.clientY - L.y)) / Math.SQRT2;
    return u > r && u < r + 90 && Math.abs(v) < 12;
  };
  const inLens = (e) => Math.hypot(e.clientX - L.x, e.clientY - L.y) <= radius() + 6 || onHandle(e);
  const down = (e) => {
    if (!L.on || !L.placed) return false;
    if (inLens(e)) {
      L.grab = { dx: L.x - e.clientX, dy: L.y - e.clientY, x: e.clientX, y: e.clientY };
      body.classList.add('lp-grab');
      return true;
    }
    return false;
  };
  const move = (e) => {
    if (!L.on) return false;
    if (L.grab) {
      moveTo(e.clientX + L.grab.dx, e.clientY + L.grab.dy);
      return true;
    }
    canvas.style.cursor = L.placed && inLens(e) ? 'grab' : '';
    return false;
  };
  const up = (e) => {
    if (L.grab) {
      // a click on the lens (no drag) centres it there
      if (Math.hypot(e.clientX - L.grab.x, e.clientY - L.grab.y) < 5) moveTo(e.clientX, e.clientY);
      L.grab = null;
      body.classList.remove('lp-grab');
      return true;
    }
    return false;
  };
  // the glass and the handle take the pointer themselves, so a pin or a dot under the lens never blocks a grab
  for (const el of [lensEl, $('lpGrip')]) {
    el.addEventListener('pointerdown', (e) => {
      if (!L.on || !L.placed) return;
      e.preventDefault();
      L.grab = { dx: L.x - e.clientX, dy: L.y - e.clientY, x: e.clientX, y: e.clientY };
      body.classList.add('lp-grab');
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (L.grab) moveTo(e.clientX + L.grab.dx, e.clientY + L.grab.dy);
    });
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  /** A click or tap on the map away from the lens: the lens goes there. */
  const tap = (e) => moveTo(e.clientX, e.clientY);

  // ---- dial --------------------------------------------------------------------------------
  const D = { drag: false, v: 0, last: null, glide: false };
  const dialCentre = () => {
    const b = dialBox.querySelector('svg').getBoundingClientRect();
    return [b.left + b.width / 2, b.top + b.height / 2];
  };
  const dialHour = (e) => {
    const [cx, cy] = dialCentre();
    return angleToHour((Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI);
  };
  const syncDial = () => {
    const h = clamp(S.hour, DIAL_LO, DIAL_HI);
    const c = DIAL_R + 14;
    const a = (hourToAngle(h) * Math.PI) / 180;
    sun.setAttribute('transform', `translate(${f1(c + DIAL_R * Math.cos(a))} ${f1(c + DIAL_R * Math.sin(a))})`);
    const a0 = (hourToAngle(DIAL_LO) * Math.PI) / 180;
    const big = h - DIAL_LO > 12 ? 1 : 0;
    arc.setAttribute('d', h > DIAL_LO ? `M${f1(c + DIAL_R * Math.cos(a0))} ${f1(c + DIAL_R * Math.sin(a0))}A${DIAL_R} ${DIAL_R} 0 ${big} 1 ${f1(c + DIAL_R * Math.cos(a))} ${f1(c + DIAL_R * Math.sin(a))}` : '');
    $('lpClock').textContent = hhmm(S.hour);
    const svg = dialBox.querySelector('svg');
    svg.setAttribute('aria-valuenow', String(S.hour));
    svg.setAttribute('aria-valuetext', hhmm(S.hour));
  };
  /** One step of the time (keyboard): a quarter hour, kept on the dial. */
  const stepHour = (d) => setDialHour(clamp(Math.round((S.hour + d) * 4) / 4, DIAL_LO, DIAL_HI), false);
  const setDialHour = (h, scrub) => {
    env.setHour(scrub ? h : Math.round(h * 4) / 4, scrub);
    syncDial();
  };
  const sunEl = () => dialBox.querySelector('svg');
  sunEl().addEventListener('pointerdown', (e) => {
    e.preventDefault();
    D.drag = true;
    D.glide = false;
    D.v = 0;
    D.last = { h: dialHour(e), t: performance.now() };
    S.released = false;
    sunEl().setPointerCapture(e.pointerId);
    setDialHour(D.last.h, true);
  });
  sunEl().addEventListener('pointermove', (e) => {
    if (!D.drag) return;
    const h = dialHour(e);
    const t = performance.now();
    const dt = Math.max(1, t - D.last.t) / 1000;
    D.v = 0.6 * D.v + 0.4 * ((h - D.last.h) / dt);
    D.last = { h, t };
    setDialHour(h, true);
  });
  const dialUp = () => {
    if (!D.drag) return;
    D.drag = false;
    // a sun held still before the release does not glide
    if (performance.now() - D.last.t > 90) D.v = 0;
    if (!reduce && Math.abs(D.v) > 1.2) {
      D.glide = true; // a flick: the sun runs on and slows down
      D.h = S.hour;
    } else {
      S.released = true;
      setDialHour(S.hour, false);
    }
  };
  sunEl().addEventListener('pointerup', dialUp);
  sunEl().addEventListener('pointercancel', dialUp);
  const stepGlide = (dt) => {
    if (!D.glide) return;
    D.v *= Math.exp(-2.6 * dt);
    D.h = clamp(D.h + D.v * dt, DIAL_LO, DIAL_HI);
    if (Math.abs(D.v) < 0.25 || D.h === DIAL_LO || D.h === DIAL_HI) {
      D.glide = false;
      S.released = true;
      setDialHour(D.h, false);
    } else setDialHour(D.h, true);
  };

  // ---- the lens, every frame ----------------------------------------------------------------
  const rnd = makeRng(2417); // seeded, like every other drawing on the page
  const wisps = [];
  let lastT = performance.now();
  let tAnim = 0;
  const drawLens = (dt) => {
    const r = radius();
    const v = view();
    const R = v.R;
    const dpr = R.dpr;
    const D2 = Math.round(2 * r * dpr);
    if (cv.width !== D2) {
      cv.width = cv.height = D2;
    }
    const sw = Math.ceil(D2 / ZOOM) + 2;
    if (scratch.width !== sw) scratch.width = scratch.height = sw;
    const [wx, wy] = toWorld(L.x, L.y);
    const camL = { z: S.cam.z, cx: wx, cy: wy };
    const hq = quantHour(S.hour);
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalAlpha = 1;
    sctx.fillStyle = PAPER;
    sctx.fillRect(0, 0, sw, sw);
    // every view on screen under the lens (retrofit split: Before left of the divider, After right),
    // each drawn whole (the split's own clip would leave the far side blank) and cut at the divider
    const x0 = L.x * dpr - sw / 2; // device x of the scratch's left edge
    for (const { v: pv, clip } of env.views()) {
      if (clip && (clip[1] <= x0 || clip[0] >= x0 + sw)) continue;
      const pr = pv.R;
      const keep = pr.clip;
      pr.clip = null;
      sctx.save();
      if (clip) {
        sctx.beginPath();
        sctx.rect(clip[0] - x0, 0, clip[1] - clip[0], sw);
        sctx.clip();
      }
      pr.drawTiles(sctx, 'thermal', camL, hq, sw, sw, 1);
      if (S.people !== false) pr.drawPeople(sctx, S.frame, camL, hq, sw, sw, 1, 1);
      sctx.restore();
      pr.clip = keep;
    }
    // the divider runs through the lens too
    for (const { clip } of env.views()) {
      if (!clip || clip[0] <= 0) continue;
      const dx = clip[0] - x0;
      if (dx <= 0 || dx >= sw) continue;
      sctx.fillStyle = INK;
      sctx.fillRect(Math.round(dx - dpr), 0, Math.max(2, Math.round(2 * dpr)), sw);
    }
    // magnify, then shift thin bands sideways by the surface-minus-air difference under them
    cx2.setTransform(1, 0, 0, 1, 0, 0);
    cx2.clearRect(0, 0, D2, D2);
    const band = Math.max(2, Math.round(2 * dpr));
    const th = v.thermal;
    for (let y = 0; y < D2; y += band) {
      let dx = 0;
      if (!reduce) {
        const sy = L.y + (y + band / 2 - D2 / 2) / dpr / ZOOM;
        const [x, yy] = toWorld(L.x, sy);
        const i = cellAt(v, x, yy);
        const k = i >= 0 ? clamp(hazeAt(th, i, S.hour) / E_HAZE, 0, 1) : 0;
        dx = k * SHIMMER_PX * dpr * Math.sin(y / (5 * dpr) + tAnim * 5.2) * (0.6 + 0.4 * Math.sin(y / (23 * dpr) - tAnim * 1.7));
      }
      const syS = y / ZOOM;
      cx2.drawImage(scratch, 0, syS, sw, band / ZOOM + 0.5, dx, y, sw * ZOOM, band + 0.5);
    }
    // rising strands of warm air over ground hotter than the air
    if (!reduce) {
      for (let k = 0; k < 2; k++) {
        const a = rnd() * Math.PI * 2;
        const q = Math.sqrt(rnd()) * 0.85;
        const px = L.x + Math.cos(a) * q * r;
        const py = L.y + Math.sin(a) * q * r;
        const [x, y] = toWorld(px, py);
        const i = cellAt(v, x, y);
        const hz = i >= 0 ? hazeAt(th, i, S.hour) : 0;
        if (hz > HAZE_MIN && rnd() < dt * 3.5 * (hz / E_HAZE) && wisps.length < 14) wisps.push({ u: px - L.x, v: py - L.y, age: 0, life: 1.4 + rnd() * 1.3, a: clamp(hz / E_HAZE, 0.2, 1), ph: rnd() * 6.3, len: r * (0.12 + 0.12 * rnd()) });
      }
      cx2.lineCap = 'round';
      for (let k = wisps.length - 1; k >= 0; k--) {
        const w = wisps[k];
        w.age += dt;
        w.v -= r * 0.28 * dt;
        if (w.age >= w.life) {
          wisps.splice(k, 1);
          continue;
        }
        const f = w.age / w.life;
        const al = w.a * Math.sin(Math.PI * f) * 0.42;
        cx2.strokeStyle = `rgba(255,236,214,${al.toFixed(3)})`;
        cx2.lineWidth = 0.9 * dpr;
        cx2.beginPath();
        for (let j = 0; j <= 10; j++) {
          const u = j / 10;
          const yy = (w.v - u * w.len) * ZOOM;
          const xx = (w.u + (1.5 + 3 * f) * Math.sin(w.ph + u * 5 + tAnim * 3.1)) * ZOOM;
          if (j) cx2.lineTo((r + xx) * dpr, (r + yy) * dpr);
          else cx2.moveTo((r + xx) * dpr, (r + yy) * dpr);
        }
        cx2.stroke();
      }
    } else wisps.length = 0;
    lensEl.style.transform = `translate(${(L.x - r).toFixed(1)}px, ${(L.y - r).toFixed(1)}px)`;
    frame.style.transform = `translate(${(L.x - r - 4).toFixed(1)}px, ${(L.y - r - 4).toFixed(1)}px)`;
    // the handle's grab area: a band along it, at 45 degrees from the rim
    const g = r + 8;
    $('lpGrip').style.transform = `translate(${(L.x + g / Math.SQRT2).toFixed(1)}px, ${(L.y + g / Math.SQRT2 - 11).toFixed(1)}px) rotate(45deg)`;
  };

  const tick = () => {
    const t = performance.now();
    const dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    tAnim += dt;
    if (!L.on) return;
    layout();
    stepGlide(dt);
    const steady = env.R.stats.phase === 'steady' || S.intro === false;
    body.classList.toggle('lp-ready', steady);
    if (!steady) return;
    if (view().thermal !== L.model) {
      // a new model (first frame, or a block toggle): find the marks again
      L.model = view().thermal;
      L.marks = findMarks(view().world, L.model, scene, env.mats, visible);
      L.key = '';
    }
    if (!L.placed) {
      const [x, y] = startPos();
      moveTo(x, y);
    }
    follow();
    drawLens(dt);
    const key = `${L.x}|${L.y}|${S.hour}|${S.cam.z}|${S.cam.cx}|${S.cam.cy}|${L.marks.length}`;
    if (key !== L.key) {
      L.key = key;
      L.read = readAt(L.x, L.y);
      // a mark counts when the crosshair is near it
      L.mark = null;
      for (const m of L.marks) {
        const [x, y] = toScreen(m.x, m.y, m.z);
        // only when the reading is that same surface
        if (Math.hypot(x - L.x, y - L.y) <= NEAR_MARK && L.read && cellAt(view(), L.read.p.x ?? -1, L.read.p.y ?? -1) === m.i) L.mark = m;
        else if (Math.hypot(x - L.x, y - L.y) <= NEAR_MARK && L.read && L.read.p.B && view().world.bld[m.i] === L.read.p.B.index) L.mark = m;
      }
      placePins();
      placeMarks();
      updateCard();
      syncDial();
    }
  };

  // block switches in the loupe: "Cards" reads "Read more" (switch and card no longer share a heading);
  // turning the hutong splash on goes to 19:30, when its effect shows
  if (L.on) for (const h of root.querySelectorAll('.blockpanel .measures > .hand')) if (h.textContent.trim() === 'Cards') h.textContent = 'Read more';
  body.addEventListener('click', (e) => {
    if (!L.on || !e.target.closest || !e.target.closest('.blockpanel [data-splash]')) return;
    setTimeout(() => {
      if (body.dataset.splash === '1') setDialHour(19.5, false);
    }, 0);
  });

  sync();
  syncDial();
  return {
    down,
    move,
    up,
    tap,
    frame: tick,
    stepHour,
    syncDial,
    api: {
      on: () => L.on,
      state: () => ({ x: L.x, y: L.y, r: radius(), zoom: ZOOM, read: L.read ? { title: L.read.title, ts: L.read.ts, dAir: L.read.dAir } : null, mark: L.mark ? L.mark.kind : null }),
      moveTo: (x, y) => {
        moveTo(x, y);
        tick();
        return L.read ? { title: L.read.title, ts: L.read.ts, dAir: L.read.dAir } : null;
      },
      pin: () => {
        L.read = readAt(L.x, L.y);
        const p = addPin();
        return p ? { ...p } : null;
      },
      pins: () => L.pins.map((p) => ({ ...p })),
      marks: () => L.marks.map((m) => {
        const [sx, sy] = toScreen(m.x, m.y, m.z);
        return { kind: m.kind, x: m.x, y: m.y, sx, sy, name: m.name, ts: m.ts, dAir: m.dAir, text: m.text };
      }),
      card: () => ({ title: $('lpTitle').textContent, temp: $('lpTemp').textContent, cmp: $('lpCmp').textContent, why: $('lpWhy').textContent }),
      dial: (h) => {
        setDialHour(clamp(h, DIAL_LO, DIAL_HI), false);
        return S.hour;
      },
    },
  };
}

// The heat loupe (default view) in the running page: black-and-white drawing,
// the lens on the heat view with its reading from the model, pins and their
// comparison, the three marks, the time dial (drag and API), the block
// toggles as stamps, the author seal, touch on a phone, and ?loupe=0.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open } from './helpers.mjs';

let browser;
before(async () => {
  browser = await launch();
});
after(async () => {
  await browser.close();
});

/** Open a block in loupe mode and wait until the lens is up. */
async function openLoupe(city = 'hutong', q = '', opts = {}) {
  const o = await open(browser, `loupe=1${q ? `&${q}` : ''}`, { city, ...opts });
  // on a slow machine the heat tiles under the lens can still be baking: wait for the first reading
  await o.page.waitForFunction(() => document.body.classList.contains('lp-ready') && window.atlas.loupe.marks().length === 3 && window.atlas.loupe.state().read, null, { timeout: 30000 });
  return o;
}

test('loupe is the default: drawing in black and white, no slider bar, lens and dial shown', async () => {
  const { page, context, requests, errors } = await openLoupe();
  const r = await page.evaluate(() => ({
    on: atlas.loupe.on(),
    filter: getComputedStyle(document.getElementById('atlas')).filter,
    bar: getComputedStyle(document.getElementById('bar')).display,
    lens: getComputedStyle(document.getElementById('lpLens')).opacity,
    dial: !!document.querySelector('#lpDialBox svg'),
  }));
  assert.equal(r.on, true);
  assert.match(r.filter, /grayscale\(1\)/);
  assert.equal(r.bar, 'none');
  assert.equal(r.dial, true);
  await page.waitForFunction(() => getComputedStyle(document.getElementById('lpLens')).opacity === '1');
  // the lens itself is in colour: its pixels are the heat view (waits while tiles bake on a slow machine)
  const sat = () => {
    const c = document.getElementById('lpCv');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let s = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 4 * 7) {
      if (!d[i + 3]) continue;
      s += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
      n++;
    }
    return s / n;
  };
  await page.waitForFunction(`(${sat.toString()})() > 30`, null, { timeout: 30000 }).catch(() => {});
  const s = await page.evaluate(`(${sat.toString()})()`);
  assert.ok(s > 30, `lens saturation ${s}`);
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  await context.close();
});

test('the reading under the crosshair is the model\'s surface temperature and its difference from the air', async () => {
  const { page, context, errors } = await openLoupe();
  const r = await page.evaluate(() => {
    const [hot] = atlas.loupe.marks();
    const read = atlas.loupe.moveTo(hot.sx, hot.sy);
    return { hot, read, card: atlas.loupe.card(), hour: atlas.state().hour };
  });
  assert.equal(r.hour, 15);
  assert.ok(Math.abs(r.read.ts - r.hot.ts) < 1e-6, `${r.read.ts} vs ${r.hot.ts}`);
  assert.match(r.card.temp, new RegExp(`^${Math.round(r.hot.ts)} °C surface · \\+${Math.round(r.hot.dAir)}° over the air$`));
  assert.match(r.card.why, /^At 15:00 the hottest surface here /);
  assert.deepEqual(errors, []);
  await context.close();
});

test('pin and compare: the pin keeps its hour and value; the lens is carried by dragging its glass', async () => {
  const { page, context, errors } = await openLoupe();
  const [hot, cool] = await page.evaluate(() => atlas.loupe.marks());
  await page.click('#lpPin');
  // drag the glass from the hottest spot to the coolest
  await page.mouse.move(hot.sx, hot.sy);
  await page.mouse.down();
  await page.mouse.move(cool.sx, cool.sy, { steps: 12 });
  await page.mouse.up();
  await page.waitForFunction(() => atlas.loupe.card().cmp !== '');
  const r = await page.evaluate(() => ({ pins: atlas.loupe.pins(), card: atlas.loupe.card(), els: document.querySelectorAll('.lp-pin').length, read: atlas.loupe.state().read }));
  assert.equal(r.pins.length, 1);
  assert.equal(r.els, 1);
  assert.ok(Math.abs(r.read.ts - cool.ts) < 1e-6);
  assert.equal(r.card.cmp, `${Math.round(Math.abs(r.read.ts - hot.ts))}° cooler than pin 1 (${r.pins[0].name}, 15:00)`);
  // a new hour leaves the pin as it was
  await page.keyboard.press('ArrowRight');
  const p2 = await page.evaluate(() => atlas.loupe.pins()[0]);
  assert.equal(p2.ts, r.pins[0].ts);
  assert.equal(p2.hour, 15);
  // at most three pins: the oldest goes; a click on a pin's label removes it
  await page.evaluate(() => {
    for (let k = 0; k < 4; k++) atlas.loupe.pin();
  });
  assert.equal(await page.evaluate(() => atlas.loupe.pins().length), 3);
  // carry the lens off the pins (they sit under the glass), then click a label
  const lb = await page.locator('#lpLens').boundingBox();
  await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2);
  await page.mouse.down();
  await page.mouse.move(lb.x + lb.width / 2 - 260, lb.y + lb.height / 2 + 120, { steps: 12 });
  await page.mouse.up();
  await page.locator('.lp-pin span').last().click({ force: true });
  assert.equal(await page.evaluate(() => atlas.loupe.pins().length), 2);
  assert.deepEqual(errors, []);
  await context.close();
});

test('the lens stays put while the mouse goes to the card, and the card\'s buttons work', async () => {
  const { page, context, errors } = await openLoupe();
  const s0 = await page.evaluate(() => atlas.loupe.state());
  const bb = await page.locator('#lpMore').boundingBox();
  await page.mouse.move(s0.x, s0.y);
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 20 });
  const s1 = await page.evaluate(() => atlas.loupe.state());
  assert.equal(s1.x, s0.x);
  assert.equal(s1.y, s0.y);
  await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
  assert.equal(await page.evaluate(() => document.getElementById('card').dataset.open), '1');
  // a click on the map away from the lens sets it down there
  await page.keyboard.press('Escape');
  await page.mouse.click(300, 380);
  const s2 = await page.evaluate(() => atlas.loupe.state());
  assert.ok(Math.abs(s2.x - 300) < 1 && Math.abs(s2.y - 380) < 1, JSON.stringify(s2));
  assert.deepEqual(errors, []);
  await context.close();
});

test('time: arrow keys step a quarter hour; a dot takes the lens and the sun to its hour; the day curve sets the time', async () => {
  const { page, context, errors } = await openLoupe();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => atlas.state().hour), 15.5);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.evaluate(() => atlas.state().hour), 15.25);
  await page.click('.lp-mark[data-kind="slow"]', { force: true });
  const r = await page.evaluate(() => ({ hour: atlas.state().hour, card: atlas.loupe.card(), mark: atlas.loupe.state().mark }));
  assert.equal(r.hour, 22);
  assert.equal(r.mark, 'slow');
  assert.match(r.card.why, /^At 22:00 the surface furthest above the air /);
  const box = await page.locator('#lpCurve svg').boundingBox();
  await page.mouse.click(box.x + box.width * ((12 - 6) / 17), box.y + box.height / 2);
  assert.equal(await page.evaluate(() => atlas.state().hour), 12);
  // away from its hour a dot's note only says where to go
  await page.evaluate(() => {
    const m = atlas.loupe.marks()[2];
    atlas.loupe.moveTo(m.sx, m.sy);
  });
  assert.match((await page.evaluate(() => atlas.loupe.card())).why, /click the dot to go to 22:00/);
  assert.deepEqual(errors, []);
  await context.close();
});

test('stamps: the splash is off at first, says on / off, and turning it on goes to 19:30', async () => {
  const { page, context, errors } = await openLoupe();
  const st = page.locator('.blockpanel [data-splash]');
  assert.equal(await page.evaluate(() => document.body.dataset.splash), '0');
  assert.equal(await st.getAttribute('aria-pressed'), 'false');
  await st.click();
  await page.waitForFunction(() => atlas.state().hour === 19.5);
  assert.equal(await page.evaluate(() => document.body.dataset.splash), '1');
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.blockpanel [data-splash]'), '::after').content), '" · on"');
  assert.deepEqual(errors, []);
  await context.close();
});

test('retrofit split: the lens shows Before left of the divider and After right of it; the card gives Before -> After', async () => {
  const { page, context, errors } = await openLoupe('sponge-retrofit');
  const sat = await page.evaluate(async () => {
    atlas.loupe.moveTo(innerWidth * 0.75, innerHeight * 0.5);
    await new Promise((r) => setTimeout(r, 400));
    const c = document.getElementById('lpCv');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let s = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 4 * 7) {
      s += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
      n++;
    }
    return s / n;
  });
  assert.ok(sat > 30, `After-side lens saturation ${sat}`);
  const card = await page.evaluate(() => ({ title: document.getElementById('lpTitle').textContent, ba: document.getElementById('lpBA').textContent }));
  assert.match(card.title, / · After$/);
  assert.match(card.ba, /^(Before \d+ → After \d+ °C \([−+]\d+°\)|the same Before and After)$/);
  assert.deepEqual(errors, []);
  await context.close();
});

test('the dial: dragging the sun sets the hour, held still it does not glide; 6:00 to 23:00 only', async () => {
  const { page, context, errors } = await openLoupe();
  const box = await page.locator('#lpDialBox svg').boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const at = (h) => {
    const a = (((h - 12) * 15 - 90) * Math.PI) / 180;
    return [cx + 84 * Math.cos(a), cy + 84 * Math.sin(a)];
  };
  await page.mouse.move(...at(15));
  await page.mouse.down();
  for (let h = 15; h <= 19; h += 0.5) await page.mouse.move(...at(h), { steps: 3 });
  await page.waitForTimeout(250);
  await page.mouse.up();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => atlas.state().hour), 19);
  assert.equal(await page.locator('#lpClock').innerText(), '19:00');
  assert.equal(await page.evaluate(() => atlas.loupe.dial(3)), 6);
  assert.equal(await page.evaluate(() => atlas.loupe.dial(23.75)), 23);
  // the card reads the new hour
  const r = await page.evaluate(() => {
    const [, , slow] = atlas.loupe.marks();
    atlas.loupe.dial(22);
    return { slow, read: atlas.loupe.moveTo(slow.sx, slow.sy) };
  });
  assert.ok(Math.abs(r.read.dAir - r.slow.dAir) < 1e-6);
  assert.deepEqual(errors, []);
  await context.close();
});

test('three faint marks and the block toggles drawn as stamps; the author seal', async () => {
  const { page, context, errors } = await openLoupe();
  const r = await page.evaluate(() => ({
    marks: [...document.querySelectorAll('.lp-mark')].map((m) => m.dataset.kind),
    stamp: getComputedStyle(document.querySelector('.blockpanel button')).borderTopColor,
    seal: getComputedStyle(document.querySelector('.ab-btn img')).borderTopColor,
    pill: getComputedStyle(document.querySelector('.ab-btn')).borderTopStyle,
  }));
  assert.deepEqual(r.marks.sort(), ['cool', 'hot', 'slow']);
  assert.equal(r.stamp, 'rgb(168, 50, 31)');
  assert.equal(r.seal, 'rgb(168, 50, 31)');
  assert.equal(r.pill, 'none');
  assert.deepEqual(errors, []);
  await context.close();
});

test('every block opens in loupe mode without errors and finds three marks', async () => {
  for (const city of ['asphalt-park', 'sponge-retrofit', 'glass-cbd', 'waterfront', 'parking', 'estate', 'campus', 'busstop', 'village', 'desert', 'nightmarket']) {
    const { page, context, errors } = await openLoupe(city);
    const r = await page.evaluate(() => ({ marks: atlas.loupe.marks().length, read: atlas.loupe.state().read }));
    assert.equal(r.marks, 3, city);
    assert.ok(r.read && Number.isFinite(r.read.ts), city);
    assert.deepEqual(errors, [], city);
    await context.close();
  }
});

test('phone: a tap moves the lens, a drag on the lens carries it', async () => {
  const { page, context, errors } = await openLoupe('hutong', '', { viewport: { width: 390, height: 780 }, touch: true });
  // a tap away from the lens moves it there
  const ty = 240;
  assert.equal(await page.evaluate(() => document.elementFromPoint(330, 240).id), 'atlas');
  await page.touchscreen.tap(330, ty);
  await page.waitForFunction((t) => Math.abs(atlas.loupe.state().x - 330) < 1 && Math.abs(atlas.loupe.state().y - t) < 1, ty);
  // a drag that starts on the lens carries it (the map stays put)
  const cam = await page.evaluate(() => atlas.state().cam);
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', 330, ty);
  for (let k = 1; k <= 10; k++) await touch('touchMove', 330 - 6 * k, ty + 4 * k);
  await touch('touchEnd');
  await page.waitForTimeout(100);
  const s = await page.evaluate(() => ({ l: atlas.loupe.state(), cam: atlas.state().cam }));
  assert.ok(Math.abs(s.l.x - 270) < 1 && Math.abs(s.l.y - (ty + 40)) < 1, JSON.stringify(s.l));
  assert.deepEqual(s.cam, cam);
  assert.equal(await page.evaluate(() => atlas.loupe.state().r), 74);
  assert.deepEqual(errors, []);
  await context.close();
});

test('?loupe=0 opens the plain map', async () => {
  const { page, context, errors } = await open(browser, 'loupe=0', { city: 'hutong' });
  const r = await page.evaluate(() => ({ on: atlas.loupe.on(), bar: getComputedStyle(document.getElementById('bar')).display, lens: getComputedStyle(document.getElementById('lpLens')).display }));
  assert.equal(r.on, false);
  assert.notEqual(r.bar, 'none');
  assert.equal(r.lens, 'none');
  assert.deepEqual(errors, []);
  await context.close();
});

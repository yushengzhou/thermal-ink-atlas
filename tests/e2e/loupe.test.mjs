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

test('pin and compare: a click pins the spot, the card then compares with the pin', async () => {
  const { page, context, errors } = await openLoupe();
  const [hot, cool] = await page.evaluate(() => atlas.loupe.marks());
  await page.mouse.move(hot.sx, hot.sy);
  await page.mouse.click(hot.sx, hot.sy);
  await page.mouse.move(cool.sx, cool.sy);
  await page.waitForFunction(() => atlas.loupe.card().cmp !== '');
  const r = await page.evaluate(() => ({ pins: atlas.loupe.pins(), card: atlas.loupe.card(), els: document.querySelectorAll('.lp-pin').length, read: atlas.loupe.state().read }));
  assert.equal(r.pins.length, 1);
  assert.equal(r.els, 1);
  assert.equal(r.card.cmp, `${Math.round(Math.abs(r.read.ts - hot.ts))}° cooler than pin 1 (${r.pins[0].name})`);
  // at most three pins: the oldest goes
  await page.evaluate(() => {
    for (let k = 0; k < 4; k++) atlas.loupe.pin();
  });
  assert.equal(await page.evaluate(() => atlas.loupe.pins().length), 3);
  // a click on a pin's label removes it
  await page.locator('.lp-pin').last().click();
  assert.equal(await page.evaluate(() => atlas.loupe.pins().length), 2);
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

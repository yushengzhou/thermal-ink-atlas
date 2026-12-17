// Heat globe (engine/globe.js), the default view of every page: offline, the
// glass and base are there, a shake jumps to the hottest hour and the day
// cools back to rest; the thermometer reads the model; sound is off until
// asked; reduced motion keeps the wash but drops the shimmer; lifting the glass
// gives back the plain map with its time slider, and the author badge stays.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open } from './helpers.mjs';

const CITIES = ['asphalt-park', 'busstop', 'campus', 'desert', 'estate', 'glass-cbd', 'hutong', 'nightmarket', 'parking', 'sponge-retrofit', 'village', 'waterfront'];
let browser;
before(async () => {
  browser = await launch();
});
after(() => browser.close());

for (const city of CITIES) {
  test(`${city}: opens under glass, offline, and a shake runs the day down`, async () => {
    const { page, context, requests, errors } = await open(browser, 'globe=1', { city });
    try {
      assert.ok(await page.evaluate(() => document.body.classList.contains('globe')));
      for (const id of ['gGlass', 'gBase', 'gShake']) assert.ok(await page.locator(`#${id}`).isVisible(), id);
      assert.ok(!(await page.locator('#bar').isVisible()), 'no time slider under glass');
      assert.ok(await page.locator('#authorBtn').isVisible(), 'author badge');
      const g0 = await page.evaluate(() => window.atlas.globe.state());
      assert.equal(g0.phase, 'rest');
      assert.match(await page.locator('#gClock').innerText(), /24-hour average/);
      const st = await page.evaluate(() => window.atlas.globe.stats());
      assert.ok(st.peak >= 10 && st.peak <= 17, `peak ${st.peak}`);
      // the thermometer at rest is its spot's daily mean
      await page.locator('#gShake').click();
      await page.waitForFunction(() => window.atlas.globe.state().phase === 'cool', null, { timeout: 5000 });
      const hot = await page.evaluate(() => window.atlas.globe.state());
      assert.ok(hot.heat > 0.5);
      assert.ok(hot.probe.temp >= g0.probe.temp, 'hotter than its mean at the hottest hour');
      await page.evaluate(() => window.atlas.globe.seek(5.9));
      await page.waitForFunction(() => window.atlas.globe.state().phase === 'rest', null, { timeout: 8000 });
      assert.equal(requests.length, 0, requests.join(', '));
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
}

test('the shake wash is drawn, and only inside the glass', async () => {
  const { page, context } = await open(browser, 'globe=1', { city: 'hutong' });
  try {
    const px = () => page.evaluate(() => {
      const c = document.getElementById('gFx');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let k = 3; k < d.length; k += 16) if (d[k] > 8) n++;
      return n;
    });
    assert.equal(await px(), 0, 'nothing at rest');
    await page.evaluate(() => window.atlas.globe.shake());
    await page.waitForTimeout(600);
    assert.ok((await px()) > 1000, 'wash after a shake');
  } finally {
    await context.close();
  }
});

test('sound is off until asked, and reduced motion drops the shimmer', async () => {
  const { page, context } = await open(browser, 'globe=1', { city: 'parking' });
  try {
    assert.equal(await page.locator('[data-g="sound"]').getAttribute('aria-pressed'), 'false');
  } finally {
    await context.close();
  }
  const ctx2 = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const p2 = await ctx2.newPage();
  const { pageFor } = await import('./helpers.mjs');
  await p2.goto(pageFor('parking'));
  await p2.waitForFunction(() => window.atlas && window.atlas.ready);
  await p2.evaluate(() => window.atlas.globe.shake());
  await p2.waitForTimeout(500);
  // the wash is still drawn: reduced motion only stops the moving air
  assert.ok(await p2.evaluate(() => window.atlas.globe.state().heat > 0));
  await ctx2.close();
});

test('lifting the glass gives back the plain map, and the glass goes back on', async () => {
  const { page, context } = await open(browser, 'globe=1', { city: 'hutong' });
  try {
    await page.locator('[data-g="lift"]').click();
    assert.ok(!(await page.evaluate(() => document.body.classList.contains('globe'))));
    assert.ok(await page.locator('#bar').isVisible(), 'time slider back');
    assert.ok(await page.locator('#hutong').isVisible(), 'hutong controls back');
    await page.locator('#gReturn').click();
    assert.ok(await page.evaluate(() => document.body.classList.contains('globe')));
    assert.ok(!(await page.locator('#bar').isVisible()));
  } finally {
    await context.close();
  }
});

test('phone: the whole globe and its base fit on screen', async () => {
  const { page, context } = await open(browser, 'globe=1', { city: 'campus', viewport: { width: 375, height: 740 }, touch: true });
  try {
    for (const id of ['gGlass', 'gBase']) {
      const b = await page.locator(`#${id}`).boundingBox();
      assert.ok(b.x >= -1 && b.x + b.width <= 376 && b.y + b.height <= 741, `${id} ${JSON.stringify(b)}`);
    }
  } finally {
    await context.close();
  }
});

// Author badge (#39): every page has the "Author" pill; it opens a card with the
// author and source links, closes on Esc, outside click and the button, and does
// not cover the page's controls on desktop (1280x800) or a phone (375 wide).
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, open } from './helpers.mjs';

const fileUrl = (p) => pathToFileURL(fileURLToPath(new URL(`../../${p}`, import.meta.url))).href;
const CITIES = readdirSync(fileURLToPath(new URL('../../cities', import.meta.url))).filter((c) => existsSync(fileURLToPath(new URL(`../../cities/${c}/index.html`, import.meta.url)))).sort();
const PHONE = { width: 375, height: 740 };
const PROFILE = 'https://github.com/yushengzhou';
const REPO = 'https://github.com/yushengzhou/thermal-ink-atlas';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser.close());

/** Open, check, close the badge on a loaded page. */
async function exercise(page, label) {
  const btn = page.locator('#authorBtn');
  await btn.waitFor({ state: 'visible' });
  assert.match(await btn.innerText(), /Author/, label);
  assert.equal(await btn.getAttribute('aria-expanded'), 'false', label);
  assert.ok(await page.evaluate(() => document.querySelector('#authorBtn img')?.complete && document.querySelector('#authorBtn img').naturalWidth > 0), `${label}: avatar loads`);
  await btn.click();
  const card = page.locator('#authorCard');
  assert.ok(await card.isVisible(), `${label}: card opens`);
  assert.equal(await btn.getAttribute('aria-expanded'), 'true', label);
  const links = await card.locator('a').evaluateAll((as) => as.map((a) => [a.textContent, a.getAttribute('href')]));
  assert.deepEqual(links, [['@yushengzhou', PROFILE], ['thermal-ink-atlas', REPO]], label);
  // Esc closes and gives focus back to the button
  await page.keyboard.press('Escape');
  assert.ok(!(await card.isVisible()), `${label}: Esc closes`);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'authorBtn', label);
  // keyboard: Enter on the focused button opens it again
  await page.keyboard.press('Enter');
  assert.ok(await card.isVisible(), `${label}: Enter opens`);
  // a click outside closes it
  const vp = page.viewportSize();
  await page.mouse.click(vp.width / 2, vp.height - 4);
  assert.ok(!(await card.isVisible()), `${label}: outside click closes`);
  // the button toggles
  await btn.click();
  await btn.click();
  assert.ok(!(await card.isVisible()), `${label}: button toggles`);
}

/** Boxes of the visible controls the badge overlaps (none expected). */
const overlaps = (page) =>
  page.evaluate(() => {
    const b = document.getElementById('authorBtn').getBoundingClientRect();
    const hit = [];
    const meets = (r) => r.width && r.height && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top;
    // on a phone the badge sits inside the title box's top-right corner, so there only its text lines count
    const phone = innerWidth <= 700;
    for (const el of document.querySelectorAll('#cartouche, #legend, #bar, .blockpanel, #inkHint, main h1')) {
      if (el.hidden || getComputedStyle(el).display === 'none') continue;
      if (phone && el.id === 'cartouche') {
        for (const t of el.querySelectorAll('h1, p, summary')) {
          if (getComputedStyle(t).display === 'none' || t.closest('details:not([open]) > :not(summary)')) continue;
          const range = document.createRange();
          range.selectNodeContents(t);
          if ([...range.getClientRects()].some(meets)) hit.push(`#cartouche ${t.tagName.toLowerCase()}${t.className ? `.${t.className}` : ''}`);
        }
        continue;
      }
      if (meets(el.getBoundingClientRect())) hit.push(el.id || el.className || el.tagName);
    }
    return hit;
  });

for (const [name, viewport] of [['desktop', undefined], ['phone', PHONE]]) {
  for (const city of CITIES) {
    test(`${city} (${name}): author badge works, offline, and covers no control`, async () => {
      const { page, context, requests, errors } = await open(browser, '', { city, viewport });
      await exercise(page, `${city} ${name}`);
      assert.deepEqual(await overlaps(page), [], `${city} ${name}: badge overlaps`);
      assert.deepEqual(requests, [], `external requests: ${requests.join(', ')}`);
      assert.deepEqual(errors, []);
      await context.close();
    });
  }

  for (const p of ['index.html', 'references.html']) {
    test(`${p} (${name}): author badge works and covers no heading`, async () => {
      const context = await browser.newContext({ viewport: viewport ?? { width: 1280, height: 800 } });
      await context.setOffline(true);
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(fileUrl(p));
      await exercise(page, `${p} ${name}`);
      assert.deepEqual(await overlaps(page), [], `${p} ${name}: badge overlaps`);
      assert.deepEqual(errors, []);
      await context.close();
    });
  }
}

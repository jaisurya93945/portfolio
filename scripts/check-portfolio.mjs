import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { origin, preview } from './preview.mjs';

const browser = await chromium.launch();
try {
  const page = await preview(browser, { reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  const visibleWork = () => page.locator('#results article:visible').evaluateAll(rows => rows.map(row => row.id));
  const button = name => page.getByRole('button', { name, exact: true });
  async function checkLayout() {
    const bad = await page.evaluate(() => {
      const ids = Array.from(document.querySelectorAll('[id]'), el => el.id);
      const missing = Array.from(document.querySelectorAll('a[href^="#"]'), a => a.hash)
        .filter(hash => hash && !ids.includes(hash.slice(1)));
      if (new Set(ids).size !== ids.length) missing.push('duplicate id');
      if (document.documentElement.scrollWidth > innerWidth + 1) missing.push('horizontal overflow');
      return missing;
    });
    assert.deepEqual(bad, []);
  }

  await page.goto(origin, { waitUntil: 'networkidle' });
  await checkLayout();
  await page.locator('[data-sample="benign"]').click();
  await page.waitForFunction(() => document.getElementById('verdict').dataset.level === 'allow');
  await page.locator('[data-sample="injection"]').click();
  await page.waitForFunction(() => document.getElementById('verdict').dataset.level === 'block');
  await page.locator('#btn-devsecops').click();
  assert.ok(await page.isVisible('#tab-devsecops'));
  await page.keyboard.press('Control+k');
  await page.fill('#paletteInput', 'LinkedIn');
  assert.equal(await page.locator('#paletteList [role=option]').count(), 1);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 360, height: 760 });
  for (const code of await page.evaluate(() => I18N.LOCALES.map(l => l.code))) {
    await page.evaluate(lang => I18N.set(lang, {silent:true}), code);
    assert.equal(await page.getAttribute('html', 'lang'), code);
    assert.ok((await page.textContent('[data-i18n="about.n3d"]')).includes(await page.textContent('.tl-org')));
    await checkLayout();
  }
  console.log('Portfolio, lab, skill tabs and 11 languages passed');

  await page.goto(origin + '/brief.html', { waitUntil: 'networkidle' });
  await checkLayout();
  const requests = [];
  const track = r => requests.push(r.url());
  page.on('request', track);
  await page.fill('#requirements', 'private-example React, TypeScript, Razorpay');
  await button('Find evidence ↓').click();
  assert.deepEqual(await visibleWork(), ['cipherai']);
  // Keep this test isolated from the developer's system clipboard.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async url => { window.copiedURL = url; } }
  }));
  await button('Copy shortlist link').click();
  await page.waitForFunction(() => document.getElementById('copied').textContent.includes('copied'));
  const shared = await page.evaluate(() => window.copiedURL);
  assert.equal(shared, origin + '/brief.html#work=cipherai');
  await page.fill('#requirements', 'unrelated');
  await button('Find evidence ↓').click();
  assert.deepEqual(await visibleWork(), []);
  page.off('request', track);
  assert.deepEqual(requests, []);
  await page.goto(shared);
  await page.waitForFunction(() => document.querySelectorAll('#results article:not([hidden])').length === 1);
  assert.deepEqual(await visibleWork(), ['cipherai']);
  await button('Show all').click();
  assert.equal((await visibleWork()).length, 6);
  console.log('Skill matching and private shortlist links passed');

  await page.goto(origin + '/resume.html', { waitUntil: 'networkidle' });
  await checkLayout();
  for (const region of ['int','de','uk','us','in']) {
    await page.click('button[data-region="' + region + '"]');
    assert.equal(await page.getAttribute('.contact a[href*="linkedin.com"]', 'href'),
      'https://www.linkedin.com/in/badathala-jaisurya/');
    const link = await page.getAttribute('#dlBtn', 'href');
    const response = await page.evaluate(async url => {
      const data = await fetch(url);
      return (await data.text()).slice(0, 5);
    }, link);
    assert.equal(response, '%PDF-');
  }
  assert.deepEqual(errors, []);
  console.log('Five regional résumé downloads passed');
} finally {
  await browser.close();
}

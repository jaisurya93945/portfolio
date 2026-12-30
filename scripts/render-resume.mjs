/**
 * Render resume.html to one PDF per regional CV format.
 *
 * The viewer at resume.html is the primary experience — it reflows live and
 * its "Save as PDF" always prints exactly what is on screen. These files
 * exist for the cases a live page cannot serve: attaching a CV to an
 * application, or feeding an ATS that wants a document.
 *
 * PDFs are build artefacts, never committed, so they cannot drift from
 * resume.html and the repository stays entirely text.
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, sep } from 'node:path';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'assets/cv');
mkdirSync(outDir, { recursive: true });

const REGIONS = [
  { id: 'int', file: 'Badathala-Jaisurya-CV-International.pdf' },
  { id: 'de',  file: 'Badathala-Jaisurya-Lebenslauf.pdf' },
  { id: 'uk',  file: 'Badathala-Jaisurya-CV-UK.pdf' },
  { id: 'us',  file: 'Badathala-Jaisurya-Resume-US.pdf' },
  { id: 'in',  file: 'Badathala-Jaisurya-Resume-India.pdf' }
];

// file:// pages cannot reliably fetch the uploaded résumé JSON. Give the
// renderer a same-origin view of the build without opening a listening port.
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const origin = 'https://portfolio.test';
  const hasSource = existsSync(resolve(outDir, 'resume-data.json'));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const file = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (url.origin !== origin || !file.startsWith(root + sep)) return route.abort();
    if (!existsSync(file)) return route.fulfill({ status: 404, body: '' });
    await route.fulfill({ path: file });
  });

  for (const { id, file } of REGIONS) {
    await page.goto(origin + '/resume.html?region=' + id, { waitUntil: 'networkidle' });
    await page.waitForFunction(expectSource => {
      const sheet = document.querySelector('#sheet');
      return sheet?.textContent.trim().length > 1000 &&
        (!expectSource || window.RESUME?.CV.source?.file);
    }, hasSource, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: resolve(outDir, file),
      format: 'A4', printBackground: true,
      margin: { top: '13mm', bottom: '13mm', left: '14mm', right: '14mm' }
    });
    console.log('wrote ' + file);
  }
  // Keep the historic link byte-for-byte identical to the international CV.
  copyFileSync(resolve(outDir, REGIONS[0].file), resolve(root, 'assets/Badathala-Jaisurya-Resume.pdf'));
} finally {
  await browser.close();
}

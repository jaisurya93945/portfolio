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
import { resolve } from 'node:path';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { origin, preview, root } from './preview.mjs';

const outDir = resolve(root, 'assets/cv');
mkdirSync(outDir, { recursive: true });

const REGIONS = [
  { id: 'int', file: 'Badathala-Jaisurya-CV-International.pdf' },
  { id: 'de',  file: 'Badathala-Jaisurya-Lebenslauf.pdf' },
  { id: 'uk',  file: 'Badathala-Jaisurya-CV-UK.pdf' },
  { id: 'us',  file: 'Badathala-Jaisurya-Resume-US.pdf' },
  { id: 'in',  file: 'Badathala-Jaisurya-Resume-India.pdf' }
];

const browser = await chromium.launch();
try {
  const page = await preview(browser);
  const hasSource = existsSync(resolve(outDir, 'resume-data.json'));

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

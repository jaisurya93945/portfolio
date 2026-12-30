import { statSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const origin = 'https://portfolio.test';

// file:// cannot fetch the generated JSON reliably. Use a local virtual
// origin for Chromium, without exposing a server or contacting third parties.
export async function preview(browser, options = {}) {
  const page = await browser.newPage(options);
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const file = resolve(root, '.' + path);
    if (url.origin !== origin || !file.startsWith(root + sep)) return route.abort();
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) {
      return route.fulfill({ status: 404, body: '' });
    }
    await route.fulfill({ path: file });
  });
  return page;
}

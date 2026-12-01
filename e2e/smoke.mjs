// Browser smoke test: the app really loads, scans, saves, works offline and fits every screen width.
// Needs Playwright, which is not a dependency of the app:
//   npm install --no-save playwright && npx playwright install chromium && npm run e2e
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

const server = createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const file = await readFile(join(ROOT, path.endsWith('/') ? `${path}index.html` : path));
    response.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(file);
  } catch {
    response.writeHead(404).end('not found');
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/index.html`;

let failures = 0;
const check = (ok, label, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${!ok && detail ? `  (${detail})` : ''}`);
  if (!ok) failures++;
};

const browser = await chromium.launch();

// 1. Every tab fits every screen width, with no console errors.
for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1280, 800]]) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto(base);
  let overflow = false;
  for (const tab of ['scan', 'history', 'identify', 'guide']) {
    await page.evaluate((name) => (location.hash = name), tab);
    await page.waitForTimeout(250);
    if (tab === 'scan') {
      await page.click('#sample');
      await page.waitForTimeout(800);
    }
    overflow ||= await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  }
  check(!overflow, `${width}px: no sideways scrolling on any tab`);
  check(errors.length === 0, `${width}px: no console errors`, errors[0]);
  await page.context().close();
}

// 2. Scan, save, History, tab routing, PDF.
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.print = () => (window.__printed = true);
  });
  await page.goto(base);
  await page.click('#sample');
  await page.waitForSelector('#result:not([hidden])');
  const name = (await page.textContent('#weave-name')).trim();
  check(name.length > 0, 'the sample scan names a weave', name);
  const guideLink = await page.getAttribute('#see-guide', 'href');
  check(guideLink?.startsWith('#guide/'), 'a result links to its Guide card', guideLink);
  await page.click('#see-guide');
  await page.waitForTimeout(700);
  check((await page.getAttribute('#tabs [aria-current]', 'data-tab')) === 'guide', 'See in Guide opens the Guide tab');
  const inView = await page.evaluate((href) => {
    const card = document.querySelector(`[data-weave="${href.split('/')[1]}"]`);
    const box = card?.getBoundingClientRect();
    return Boolean(box && box.top < innerHeight && box.bottom > 0);
  }, guideLink);
  check(inView, 'the linked Guide card is scrolled into view');
  await page.evaluate(() => (location.hash = 'scan'));
  await page.waitForTimeout(300);
  await page.click('#save');
  await page.waitForTimeout(300);
  check((await page.textContent('#save-label')).trim() === 'Saved', 'Save stores the scan');
  await page.click('#export-pdf');
  await page.waitForTimeout(400);
  check(await page.evaluate(() => window.__printed === true), 'PDF opens the print dialog');
  check(await page.evaluate(() => Boolean(document.querySelector('#print-sheet h1')?.textContent)), 'the print sheet has a title');
  await page.evaluate(() => (location.hash = 'HISTORY'));
  await page.waitForTimeout(300);
  check((await page.getAttribute('#tabs [aria-current]', 'data-tab')) === 'history', '#HISTORY opens the History tab');
  await page.evaluate(() => (location.hash = 'nonsense'));
  await page.waitForTimeout(300);
  check((await page.getAttribute('#tabs [aria-current]', 'data-tab')) === 'scan', 'an unknown hash opens Scan');
  await context.close();
}

// 3. Offline: install the service worker, go offline, reload, scan again.
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${base}?sw=1`);
  await page.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true), null, { timeout: 8000 });
  await page.reload();
  await page.waitForTimeout(600);
  await context.setOffline(true);
  await page.reload();
  await page.click('#sample');
  await page.waitForSelector('#result:not([hidden])', { timeout: 5000 }).catch(() => {});
  check(await page.isVisible('#result'), 'works offline after the first visit');
  await context.close();
}

await browser.close();
server.close();
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);

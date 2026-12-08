import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const site = new URL('../site/', import.meta.url);
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.mjs': 'text/javascript',
  '.ttf': 'font/ttf',
};
const server = createServer(async (req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.replace(/^\/+/, '') || 'index.html';
  const url = new URL(name, site);
  if (url.href.startsWith(site.href) && types[path.extname(name)]) {
    try {
      const contents = await readFile(url);
      res.writeHead(200, { 'Content-Type': types[path.extname(name)] }).end(contents);
      return;
    } catch {
      // The test serves only checked-in static files.
    }
  }
  res.writeHead(404).end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => (
      document.fonts.check('900 46px Archivo') && document.fonts.check('400 17px "IBM Plex Sans"')
    )), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const steps = page.getByRole('group', { name: 'Evidence snapshots' });
    assert.equal(await steps.getByRole('button').count(), 3);
    const trace = page.locator('#trace-card');
    assert.match(await trace.innerText(), /Possible link/);
    assert.doesNotMatch(await trace.innerText(), /signed seal assignment/);
    assert.equal(await page.locator('#policy-rows tr:nth-child(2) td:first-of-type').textContent(), '2');
    await steps.getByRole('button', { name: /14:48/ }).focus();
    assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
    await page.keyboard.press('Enter');
    assert.equal(await steps.getByRole('button', { name: /14:48/ }).getAttribute('aria-pressed'), 'true');
    assert.match(await trace.innerText(), /Confirmed link/);
    assert.match(await trace.innerText(), /signed seal assignment/);
    assert.equal(await page.locator('#policy-rows tr:nth-child(2) td:first-of-type').textContent(), '0');
    await page.getByLabel('Finished unit', { exact: true }).selectOption('PU-108');
    assert.match(await trace.innerText(), /Already dispatched/);
    await steps.getByRole('button', { name: /14:03/ }).click();
    await page.getByLabel('Finished unit', { exact: true }).selectOption('PU-106');
    assert.match(await trace.innerText(), /Possible link/);
    assert.deepEqual(pageErrors, []);
    if (process.env.REVIEW_DIR) {
      await mkdir(process.env.REVIEW_DIR, { recursive: true });
      await page.screenshot({ path: path.join(process.env.REVIEW_DIR, `recall-${width}.png`), fullPage: true });
      if (width === 1440) {
        await page.locator('.policies').screenshot({ path: path.join(process.env.REVIEW_DIR, 'scorecard.png') });
      }
    }
    console.log(`PASS Chromium ${width}px: fonts, no horizontal overflow, live replay, keyboard focus, and no JS errors`);
    await page.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

// Run from any directory with Node and Puppeteer installed. CHROME_BIN can select Chrome.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const mount = '/zymix-playable-arcade/';
const download = 'https://www.zymix.ai/en/download/';
const limit = 2_000_000;
const viewports = [
  { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
];

function getPuppeteer() {
  try { return require('puppeteer'); }
  catch { return require(path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'puppeteer')); }
}

async function serve(req, res) {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
  if (!pathname.startsWith(mount)) { res.writeHead(404).end(); return; }
  const rel = pathname.slice(mount.length) || 'index.html';
  const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
    '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
  const file = path.resolve(root, rel);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  try {
    const data = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end(); }
}

async function onPage(browser, viewport, origin, run) {
  const page = await browser.newPage();
  const errors = [];
  const requests = [];
  const cta = { armed: false, reached: false };
  await page.setViewport(viewport);
  await page.setRequestInterception(true);
  page.on('request', req => {
    const url = new URL(req.url());
    if (/^https?:$/.test(url.protocol)) {
      if (cta.armed && url.href === download && req.isNavigationRequest() && req.frame() === page.mainFrame()) {
        cta.reached = true;
        req.respond({ status: 200, contentType: 'text/html', body: '<title>Verified download destination</title><link rel="icon" href="data:,">' }).catch(() => {});
        return;
      }
      if (url.origin !== origin) {
        errors.push('External request ' + url.href);
        req.abort().catch(() => {});
        return;
      }
      requests.push(url.pathname);
    }
    req.continue().catch(() => {});
  });
  page.on('pageerror', err => errors.push(String(err)));
  page.on('error', err => errors.push(String(err)));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  try {
    await run(page, requests, cta);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

async function checkLibrary(browser, base, expected) {
  const origin = new URL(base).origin;
  let links;
  await onPage(browser, viewports[0], origin, async page => {
    await page.goto(base);
    const cards = await page.$$eval('.game-card', anchors => anchors.map(a => ({
      title: a.querySelector('h3').textContent, url: a.href
    })));
    assert.deepEqual(cards, expected);
    links = cards;
    const buttons = await page.$$('[data-filter]');
    for (const button of buttons) {
      await button.click();
      const result = await page.evaluate(() => {
        const group = document.querySelector('[data-filter][aria-pressed=true]').dataset.filter;
        const cards = [...document.querySelectorAll('.game-card:not([hidden])')];
        return cards.length > 0 && cards.every(a => group === 'All' || a.dataset.group === group)
          && parseInt(document.querySelector('#count').textContent, 10) === cards.length;
      });
      assert.ok(result, 'Genre filtering failed');
    }
    assert.equal(await page.$eval('.download', a => a.href), download);
    const choices = await page.$$('[data-feature]');
    for (const choice of choices) {
      await choice.click();
      const feature = await page.$eval('#feature-play', a => a.href);
      assert.ok(cards.some(game => game.url === feature));
      assert.equal(await page.$eval('#feature-screen', a => a.href), feature);
    }
  });
  return links;
}

async function checkGame(browser, base, game, viewport) {
  const origin = new URL(base).origin;
  const pathname = new URL(game.url).pathname;
  await onPage(browser, viewport, origin, async (page, requests, cta) => {
    await page.goto(game.url, { waitUntil: 'load' });
    if (pathname.endsWith('/words.html')) {
      await page.waitForFunction(() => window.cc && cc.director && cc.director.getScene() && cc.find('Canvas'), { timeout: 12000 });
    } else {
      await page.waitForFunction(() => document.querySelector('#board button, #board canvas, #board svg, #board [role=button], #actions button'), { timeout: 3500 });
    }
    if (!pathname.endsWith('/words.html')) await page.waitForSelector('#boot', { hidden: true });
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const layout = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      contentWidth: document.documentElement.scrollWidth,
      anchors: [...document.querySelectorAll('a[href]')].map(a => a.href),
      broken: [...document.images].some(img => img.complete && !img.naturalWidth)
    }));
    assert.ok(layout.contentWidth <= layout.width + 1, 'Horizontal overflow');
    assert.equal(layout.broken, false, 'Broken image');
    assert.ok(layout.anchors.includes(download), 'Download CTA missing');
    assert.ok(layout.anchors.includes(base + 'index.html'), 'Return link missing');
    assert.ok(layout.anchors.every(a => a === download || a === base + 'index.html'), 'Unexpected link target');
    assert.ok(requests.every(p => p === pathname || p === '/favicon.ico'), 'Standalone game fetched ' + requests.filter(p => p !== pathname).join(', '));
    const back = await page.evaluateHandle(home => [...document.querySelectorAll('a')].find(a => a.href === home), base + 'index.html');
    await Promise.all([page.waitForNavigation(), back.asElement().click()]);
    assert.equal(page.url(), base + 'index.html');
    await page.goBack({ waitUntil: 'load' });
    if (!pathname.endsWith('/words.html')) await page.waitForSelector('#boot', { hidden: true });
    const button = await page.evaluateHandle(destination => [...document.querySelectorAll('a')].find(a => a.href === destination && a.getClientRects().length), download);
    cta.armed = true;
    await Promise.all([page.waitForNavigation({ timeout: 5000 }), button.asElement().click()]);
    assert.equal(page.url(), download);
    assert.ok(cta.reached, 'Download CTA did not navigate to the expected destination');
  });
}

async function main() {
  const server = http.createServer(serve);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + mount;
  let browser;
  try {
    const chrome = process.env.CHROME_BIN || (process.platform === 'darwin' && '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    browser = await getPuppeteer().launch({ headless: true, ...(chrome ? { executablePath: chrome } : {}),
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
    const rows = (await fs.readFile(path.join(root, 'src/catalog.txt'), 'utf8')).trim().split('\n');
    const expected = rows.map(row => {
      const [id, title, , mode] = row.split('|');
      return { title, url: base + 'games/' + (id === '10' ? 'blocks-10' : mode) + '.html' };
    });
    const games = await checkLibrary(browser, base, expected);
    assert.equal(new Set(games.map(g => g.url)).size, games.length);
    const failures = [];
    for (const game of games) {
      try {
        const local = path.join(root, new URL(game.url).pathname.slice(mount.length));
        const size = (await fs.stat(local)).size;
        assert.ok(size <= limit, size + ' exceeds 2 MB');
        for (const viewport of viewports) {
          try { await checkGame(browser, base, game, viewport); }
          catch (e) { throw new Error(viewport.width + '×' + viewport.height + ' ' + e.message); }
        }
        console.log('PASS', game.title, size + ' bytes');
      } catch (e) {
        failures.push(game.title + ' — ' + e.message);
        console.error('FAIL', failures.at(-1));
      }
    }
    assert.equal(failures.length, 0, failures.join('\n'));
    console.log('PASS', games.length + ' games × ' + viewports.length + ' mobile viewports');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });

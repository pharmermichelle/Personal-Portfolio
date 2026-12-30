const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { writeFile } = require('node:fs/promises');
const { chromium } = require('@playwright/test');

const learning = process.env.RETRO_PERF_LEARNING === '1';
const port = Number(process.env.RETRO_PERF_PORT || 4183);
const origin = 'http://127.0.0.1:' + port;
const profiles = {
  low: { width: 360, height: 800, cpu: 6, latency: 180, down: 160000, up: 75000 },
  mid: { width: 390, height: 844, cpu: 4, latency: 100, down: 500000, up: 125000 },
};
const profileName = process.env.RETRO_PERF_PROFILE || 'mid';
const profile = profiles[profileName];
assert(profile, 'RETRO_PERF_PROFILE must be low or mid');
const root = process.env.RETRO_PERF_ROOT || process.cwd();
const timeout = Number(process.env.RETRO_PERF_TIMEOUT_MS || 20000);

async function prepare(context) {
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setBlockedURLs', { urls: ['https://*', 'ws://*', 'wss://*'] });
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: profile.latency,
    downloadThroughput: profile.down,
    uploadThroughput: profile.up,
  });
  await page.addInitScript(() => {
    window.arcadePerformance = { shift: 0 };
    let windowStart, lastShift, sum = 0;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        if (windowStart === undefined || entry.startTime - lastShift > 1000 || entry.startTime - windowStart > 5000) {
          windowStart = entry.startTime;
          sum = 0;
        }
        lastShift = entry.startTime;
        sum += entry.value;
        window.arcadePerformance.shift = Math.max(window.arcadePerformance.shift, sum);
      }
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((list) => {
      window.arcadePerformance.lcp = list.getEntries().at(-1).startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  return { page, cdp };
}

async function listGames(browser) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/@supabase/supabase-js')) {
        return route.fulfill({
          path: path.join(__dirname, '../../tests/browser/supabase-mock.js'),
          contentType: 'application/javascript',
        });
      }
      return route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    await page.goto(origin + (learning ? '/gamehub/learning/' : '/retro-game-hub.html'), { waitUntil: 'domcontentloaded' });
    const links = page.locator(learning ? '.grid article:nth-child(-n+2) a.entry' : '#gallery .game-tile-link');
    await links.first().waitFor({ state: 'attached' });
    const games = await links.evaluateAll((anchors, learning) => anchors.map((anchor) => ({
      name: learning ? anchor.hash.slice(1) : anchor.getAttribute('aria-label').replace(/^Play /, ''),
      url: anchor.href,
    })), learning);
    assert(games.length && new Set(games.map(({ url }) => url)).size === games.length);
    assert(games.every(({ url }) => new URL(url).origin === origin));
    return games;
  } finally {
    await context.close();
  }
}

async function measure(context, game) {
  const { page, cdp } = await prepare(context);
  const requests = new Map();
  const blocked = new Set();
  cdp.on('Network.requestWillBeSent', ({ requestId, request }) => {
    const url = new URL(request.url);
    if (url.origin === origin) requests.set(requestId, { path: url.pathname });
    else if (['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)) blocked.add(url.host);
  });
  cdp.on('Network.responseReceived', ({ requestId, response, type }) => {
    const asset = requests.get(requestId);
    if (!asset) return;
    asset.type = response.mimeType.startsWith('audio/') ? 'Audio' : type;
    asset.status = response.status;
  });
  cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    const asset = requests.get(requestId);
    if (asset) asset.bytes = encodedDataLength;
  });
  cdp.on('Network.loadingFailed', ({ requestId, errorText }) => {
    const asset = requests.get(requestId);
    if (asset) asset.error = errorText;
  });

  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  let timedOut = false;
  try {
    const response = await page.goto(game.url, { waitUntil: 'load', timeout });
    if (learning) await page.locator('#board').waitFor({ timeout });
    assert(response?.ok(), 'Catalog route did not return a successful response');
  } catch (error) {
    if (error.name !== 'TimeoutError') throw error;
    timedOut = true;
  }
  const snapshot = await page.evaluate(async () => {
    const loadedAt = performance.getEntriesByType('navigation')[0]?.loadEventEnd || null;
    const start = performance.now();
    let frames = 0;
    await new Promise((resolve) => {
      function frame(now) {
        if (now - start >= 700) resolve();
        else {
          frames += 1;
          requestAnimationFrame(frame);
        }
      }
      requestAnimationFrame(frame);
    });
    return {
      loadedAt,
      playableMs: performance.getEntriesByName('retro-game-playable', 'mark').at(0)?.startTime ?? null,
      lcpMs: window.arcadePerformance.lcp ?? null,
      layoutShift: window.arcadePerformance.shift,
      idleRafFps: frames / ((performance.now() - start) / 1000),
      viewportWidthPx: innerWidth,
      horizontalOverflowPx: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      navigationVisible: Boolean(document.querySelector('#retro-arcade-header, #learning-nav')?.getClientRects().length),
    };
  });
  const { metrics } = await cdp.send('Performance.getMetrics');
  const values = Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
  const resources = [...requests.values()];
  const total = (type) => resources.reduce((sum, asset) => (
    sum + (!type || asset.type === type ? asset.bytes ?? 0 : 0)
  ), 0);
  await page.close();

  return {
    ...snapshot,
    timedOut,
    initialBytes: total(),
    imageBytes: total('Image'),
    audioBytes: total('Audio'),
    scriptMs: values.ScriptDuration * 1000,
    jsHeapBytes: values.JSHeapUsedSize,
    incomplete: resources.filter((asset) => asset.bytes === undefined && !asset.error).map(({ path }) => path),
    failed: resources.filter((asset) => asset.status >= 400 || asset.error),
    largest: resources.filter((asset) => asset.bytes).sort((a, b) => b.bytes - a.bytes).slice(0, 12),
    blockedHosts: [...blocked].sort(),
    pageErrors,
  };
}

async function main() {
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
  let browser;
  try {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      if (server.exitCode !== null) throw new Error('Static benchmark server could not start');
      if (await fetch(origin).then((response) => response.ok).catch(() => false)) break;
      if (attempt === 59) throw new Error('Static benchmark server did not respond');
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    browser = await chromium.launch({
      executablePath: process.env.RETRO_TEST_CHROMIUM,
      args: ['--proxy-server=http://127.0.0.1:1', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
    });
    const output = { profileName, profile, browserVersion: browser.version(), games: [] };
    const filter = process.env.RETRO_PERF_FILTER?.toLowerCase().split(',').map((term) => term.trim());
    for (const game of await listGames(browser)) {
      if (filter && !filter.some((term) => game.name.toLowerCase().includes(term))) continue;
      const context = await browser.newContext({
        viewport: { width: profile.width, height: profile.height },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        serviceWorkers: 'block',
      });
      try {
        const cold = await measure(context, game);
        const warm = await measure(context, game);
        output.games.push({ name: game.name, path: game.url.slice(origin.length), cold, warm });
        console.error(game.name, cold.initialBytes, warm.initialBytes);
        await writeFile(process.argv[2] || 'arcade-performance.json', JSON.stringify(output, null, 2) + '\n');
      } finally {
        await context.close();
      }
    }
    assert(output.games.length, 'No catalog games matched');
  } finally {
    await browser?.close();
    server.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

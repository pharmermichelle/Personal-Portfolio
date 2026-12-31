// Local runner. All third-party requests and web sockets are intercepted.
const { spawn } = require('node:child_process');
const { readFile, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const learning = process.env.RETRO_PERF_LEARNING === '1';
const hubPath = learning ? '/gamehub/learning/' : '/retro-game-hub.html';
const linkSelector = learning ? '.grid article:not(#journey) a.entry' : '#gallery .game-tile-link';
const lessonActions = {
  'trail-through-time': '.station button:enabled',
  'globe-trotter': '.station button:enabled',
  'ecosystem-explorer': '.station button:enabled',
  'circuit-city': '.station button:enabled',
  'grammar-galaxy': '.station button:enabled',
  'memory-museum': '.station button:enabled',

  "type-invaders": "#fire",
  "math-mine": "#board button",
  "word-wizard": "#hide",
  "homepage-hero": "#code",
  "style-studio": "#code",
  "robot-logic": "#board button",
  "geometry-quest": "#board button",
  "cash-register-rush": "#board button",
  "science-lab-99": "#board button:nth-child(2)",
  "script-arcade": "#gamecode",
  "python-playground": "#py",
  "debug-detective": "#repair"
};
const port = Number(process.env.RETRO_PERF_PORT || 4195);
const origin = 'http://127.0.0.1:' + port;
const profile = process.env.RETRO_PERF_PROFILE || 'mid';
const low = profile === 'low';
const seconds = Number(process.env.RETRO_PERF_SECONDS || 8);
const filter = process.env.RETRO_PERF_FILTER?.toLowerCase().split(',').map(value => value.trim());
if (!['mid', 'low'].includes(profile) || !Number.isFinite(seconds) || seconds < 1 || seconds > 180) {
  throw new Error('Choose a mid or low profile and a duration of 1–180 seconds');
}
const mockPath = path.join(__dirname, '../../tests/browser/supabase-mock.js');
const controls = {
  'brick-blitz/index.html': '#main-button',
  'neon-pong/index.html': '#start',
  'grass-snake/index.html': '#start',
  'claws-vs-paws/index.html': '#startBtn',
  'Cut-the-Cheese/index.html': '#startBtn',
  'Tide-Tetris/index.html': '#leftBtn',
  'Revive-nature/revive-index.html': 'button[data-buy-start]',
  'hockey_shooter/index.html': '#game',
  'hockey-gear-rush/index.html': '#start-button',
  'focus-garden/index.html': '#board button:nth-child(13)',
  'survive-2026/index.html': '#startBtn',
  'acorn-ascent/index.html': 'button.piece-tile',
  'bugged-out/index.html': '#startWaveBtn',
  'coastline-cruiser/cruiser.html': '#rightBtn',
  'pound_cake/index.html': '#startGameBtn',
  'clickgame.html': '#click-btn',
  'whackgame.html': '#start-btn',
  'game.html': '#whimsical .choices button',
  'ferret-life/index.html': '#gameCanvas',
  'inbox-hero.html': 'button.approve',
  'community-garden.html': '#button-grid button',
};
const classics = {
  mines: '.mines button', scramble: 'button:has-text("Skip")', hangman: '.letters button',
  dice: '.actions button', memory: '.memory button', four: '.four-controls button',
  coin: '.actions button', cards: '.actions button', rps: '.actions button', ttt: '.board button',
  cornhole: 'button.toss-action', '2048': '.actions button',
};
const repeat = {
  'clickgame.html': '#click-btn',
  'inbox-hero.html': 'button.approve',
  'community-garden.html': '#button-grid button',
  'acorn-ascent/index.html': 'button.piece-tile',
  'Tide-Tetris/index.html': '#leftBtn',
  'Cut-the-Cheese/index.html': '#fireBtn',
  'grass-snake/index.html': '[data-dir="up"]',
  'coastline-cruiser/cruiser.html': '#leftBtn',
};

async function instrument(context) {
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.route('**/*', route => {
    const request = new URL(route.request().url());
    if (request.origin === origin) return route.continue();
    if (request.hostname === 'cdn.jsdelivr.net' && request.pathname.includes('/@supabase/supabase-js')) {
      return route.fulfill({ path: mockPath, contentType: 'application/javascript' });
    }
    return route.abort('blockedbyclient');
  });
  await context.addInitScript((diagnostics) => {
    const data = window.arcadeRuntimeLab = { long: [], frames: [], inputs: [], shift: 0, active: false };
    new PerformanceObserver(list => {
      if (data.active) data.long.push(...list.getEntries().map(entry => entry.duration));
    }).observe({ type: 'longtask', buffered: false });
    let windowStart, lastShift, shiftSum = 0;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        if (windowStart === undefined || entry.startTime - lastShift > 1000 || entry.startTime - windowStart > 5000) {
          windowStart = entry.startTime;
          shiftSum = 0;
        }
        lastShift = entry.startTime;
        shiftSum += entry.value;
        data.shift = Math.max(data.shift, shiftSum);
      }
    }).observe({ type: 'layout-shift', buffered: true });
    function recordInput(event) {
      if (!data.active || !event.isTrusted) return;
      requestAnimationFrame(now => data.inputs.push(Math.max(0, now - event.timeStamp)));
    }
    window.addEventListener('pointerdown', recordInput, true);
    window.addEventListener('keydown', recordInput, true);
    data.start = () => {
      data.active = true;
      data.startedAt = performance.now();
      let last;
      function frame(now) {
        if (!data.active) return;
        if (last !== undefined) data.frames.push(now - last);
        last = now;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    };
    if (diagnostics) {
      const pending = new Set();
      const nativeTimeout = window.setTimeout.bind(window);
      const nativeInterval = window.setInterval.bind(window);
      const nativeClearTimeout = window.clearTimeout.bind(window);
      const nativeClearInterval = window.clearInterval.bind(window);
      window.setTimeout = (callback, delay, ...args) => {
        if (typeof callback !== 'function') return nativeTimeout(callback, delay, ...args);
        const id = nativeTimeout(function (...values) {
          pending.delete(id);
          return callback.apply(this, values);
        }, delay, ...args);
        pending.add(id);
        return id;
      };
      window.setInterval = (...args) => {
        const id = nativeInterval(...args);
        pending.add(id);
        return id;
      };
      window.clearTimeout = id => { pending.delete(Number(id)); nativeClearTimeout(id); };
      window.clearInterval = id => { pending.delete(Number(id)); nativeClearInterval(id); };
      data.pendingTimers = () => pending.size;
      data.canvasCalls = {};
      for (const method of ['clearRect', 'drawImage', 'fillRect', 'strokeRect', 'fill']) {
        const original = CanvasRenderingContext2D.prototype[method];
        CanvasRenderingContext2D.prototype[method] = function (...args) {
          if (data.active) data.canvasCalls[method] = (data.canvasCalls[method] || 0) + 1;
          return original.apply(this, args);
        };
      }
    }
    for (const [key, value] of [
      ['retro-cornhole-tutorial-v1', 'yes'], ['reviveNatureTutorial_v1', 'seen'],
      ['retro:gear-rush:tutorial:v1', 'seen'], ['claws-vs-paws-tutorial-seen-v1', '1'],
    ]) localStorage.setItem(key, value);
  }, Boolean(process.env.RETRO_PERF_INSTRUMENT));
}

async function tap(page, selector, desktopOnly = false) {
  const control = page.locator(selector).first();
  if (desktopOnly) await control.click({ timeout: 2500 });
  else await control.tap({ timeout: 2500 });
}

async function interact(page, route, mode, desktopOnly) {
  if (learning) {
    const id = new URL(page.url()).hash.slice(1);
    const control = page.locator(lessonActions[id]).first();
    await control.tap({ timeout: 5000 });
    if (id === 'type-invaders') await control.press('f');
    if (await control.evaluate(el => el.tagName === 'TEXTAREA')) {
      await control.press('End');
      await control.press('Space');
    }
    return;
  }
  if (route.startsWith('claws-vs-paws')) {
    const tip = page.locator('#overlay:not([hidden]) #modalBtn');
    for (let index = 0; index < 4 && await tip.isVisible(); index += 1) await tip.tap({ timeout: 2500 });
    const drawer = page.locator('#drawerBackdrop:not([hidden]) #closeDrawer');
    if (await drawer.isVisible()) await drawer.tap({ timeout: 2500 });
  }
  if (route.startsWith('coastline-cruiser')) {
    await page.waitForFunction(() => loadedImages >= totalImages && Boolean(spawnTimer), undefined, { timeout: 15000 });
  }
  if (route.startsWith('ferret-life')) {
    await page.locator('#gameCanvas').waitFor({ timeout: 3500 });
    return page.keyboard.press('ArrowRight');
  }
  if (route.startsWith('hockey_shooter')) {
    await tap(page, '#btnSlap');
    await page.locator('#btnSlap[aria-pressed="true"]').waitFor({ timeout: 3500 });
    return;
  }
  if (mode === "hangman") await tap(page, "#hm-play", desktopOnly);
  const selector = mode ? '#arena ' + (classics[mode] || 'button') + ':enabled' : controls[route] || '[data-retro-perf-action]';
  await tap(page, selector, desktopOnly);
}

function percentile(samples, fraction) {
  if (!samples.length) return null;
  return [...samples].sort((a, b) => a - b)[Math.ceil(samples.length * fraction) - 1];
}

async function counters(cdp, page) {
  const { metrics } = await cdp.send('Performance.getMetrics');
  const values = Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
  const dom = await cdp.send('Memory.getDOMCounters');
  const pendingTimers = await page.evaluate(() => window.arcadeRuntimeLab.pendingTimers?.());
  return { heap: values.JSHeapUsedSize, scriptMs: values.ScriptDuration * 1000, ...dom, pendingTimers };
}

async function measure(browser, game) {
  const url = new URL(game.url);
  const route = url.pathname.replace(/^\/minigame\//, '');
  const mode = url.searchParams.get('game');
  const desktopOnly = /^(ferret-life|bugged-out)\//.test(route);
  const context = await browser.newContext({
    isMobile: true, hasTouch: !desktopOnly, deviceScaleFactor: 2, serviceWorkers: 'block',
    viewport: low ? { width: 360, height: 800 } : { width: 390, height: 844 },
  });
  await instrument(context);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const result = { game: game.name, route: url.pathname + url.search + (learning ? url.hash : ''), desktopOnly };
  const inPlay = new Map();
  let recording = false;
  cdp.on('Network.requestWillBeSent', event => {
    if (recording && new URL(event.request.url).origin === origin) {
      inPlay.set(event.requestId, { asset: new URL(event.request.url).pathname, type: event.type });
    }
  });
  cdp.on('Network.loadingFinished', event => {
    if (inPlay.has(event.requestId)) inPlay.get(event.requestId).bytes = event.encodedDataLength;
  });
  try {
    await cdp.send('Performance.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: low ? 6 : 4 });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: low ? 180 : 100, downloadThroughput: low ? 160000 : 500000,
      uploadThroughput: low ? 75000 : 125000,
    });
    await page.goto(game.url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    if (process.env.RETRO_PERF_SETTLED) await page.waitForLoadState('load', { timeout: 25000 });
    const before = await counters(cdp, page);
    recording = true;
    await page.evaluate(() => window.arcadeRuntimeLab.start());
    await interact(page, route, mode, desktopOnly);
    result.firstActionCompletedMs = await page.evaluate(() => performance.now());
    const pause = Math.round(seconds * 1000 / 3);
    for (let sample = 0; sample < 3; sample += 1) {
      await page.waitForTimeout(pause);
      if (sample === 2) break;
      const selector = mode ? '#arena ' + (classics[mode] || 'button') + ':enabled' : repeat[route];
      const candidate = selector && page.locator(selector).first();
      if (candidate && await candidate.isVisible() && await candidate.isEnabled()) {
        await tap(page, selector, desktopOnly).catch(() => {});
      }
    }
    const runtime = await page.evaluate(() => {
      const data = window.arcadeRuntimeLab;
      data.active = false;
      return { frames: data.frames, long: data.long, inputs: data.inputs, shift: data.shift,
        durationMs: performance.now() - data.startedAt, canvasCount: document.querySelectorAll('canvas').length, canvasCalls: data.canvasCalls };
    });
    recording = false;
    const after = await counters(cdp, page);
    Object.assign(result, {
      durationMs: runtime.durationMs, rafFps: runtime.frames.length * 1000 / runtime.durationMs,
      p95FrameMs: percentile(runtime.frames, .95),
      intervalsOver33Ms: runtime.frames.filter(value => value > 33.4).length,
      longTaskCount: runtime.long.length, longTaskMs: runtime.long.reduce((sum, value) => sum + value, 0),
      inputSamples: runtime.inputs.length, p95InputToCallbackMs: percentile(runtime.inputs, .95),
      layoutShift: runtime.shift, canvasCount: runtime.canvasCount, canvasCalls: runtime.canvasCalls, before, after, gameplayRequests: [...inPlay.values()],
    });
    await page.goto(origin + hubPath, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await cdp.send('HeapProfiler.collectGarbage');
    result.afterReturn = await counters(cdp, page);
  } catch (error) {
    result.error = error.message.split('\n')[0];
  } finally {
    await context.close();
  }
  return result;
}

async function switchGames(browser, games, cycles) {
  const routes = new Set(learning ? ['#type-invaders', '#homepage-hero', '#robot-logic'] : [
    '/minigame/retro-classics/index.html?game=2048',
    '/minigame/neon-pong/index.html',
    '/minigame/inbox-hero.html',
  ]);
  const rotation = games.filter(game => {
    const url = new URL(game.url);
    return routes.has(learning ? url.hash : url.pathname + url.search);
  });
  if (rotation.length !== routes.size) throw new Error('Rotation fixtures must exist in the catalog');
  const context = await browser.newContext({
    isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block',
    viewport: low ? { width: 360, height: 800 } : { width: 390, height: 844 },
  });
  await instrument(context);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  try {
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: low ? 6 : 4 });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: low ? 180 : 100, downloadThroughput: low ? 160000 : 500000,
      uploadThroughput: low ? 75000 : 125000,
    });
    const samples = [];
    await page.goto(origin + hubPath, { waitUntil: 'domcontentloaded' });
    await page.locator(linkSelector).first().waitFor({ state: 'attached' });
    await cdp.send('HeapProfiler.collectGarbage');
    const hub = await counters(cdp, page);
    for (let cycle = 1; cycle <= cycles; cycle += 1) {
      for (const game of rotation) {
        const url = new URL(game.url);
        await page.goto(game.url, { waitUntil: 'domcontentloaded' });
        await interact(page, url.pathname.replace(/^\/minigame\//, ''), url.searchParams.get('game'), false);
        await page.goto(origin + hubPath, { waitUntil: 'domcontentloaded' });
        await page.locator(linkSelector).first().waitFor({ state: 'attached' });
        await cdp.send('HeapProfiler.collectGarbage');
        samples.push({ cycle, game: game.name, returnedToHub: await counters(cdp, page) });
      }
    }
    return { hub, samples };
  } finally {
    await context.close();
  }
}

async function main() {
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1',
    '--directory', process.env.RETRO_PERF_ROOT || process.cwd()], { stdio: 'ignore' });
  let browser;
  try {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      if (await fetch(origin).then(response => response.ok).catch(() => false)) break;
      if (attempt === 49 || server.exitCode !== null) throw new Error('Could not start benchmark server');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    browser = await chromium.launch({
      executablePath: process.env.RETRO_TEST_CHROMIUM,
      args: ['--proxy-server=http://127.0.0.1:1', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
    });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    await instrument(context);
    const hub = await context.newPage();
    await hub.goto(origin + hubPath);
    const links = hub.locator(linkSelector);
    await links.first().waitFor({ state: 'attached' });
    const games = await links.evaluateAll((items, learning) => items.map(link => ({
      name: learning ? link.hash.slice(1) : link.getAttribute('aria-label').replace(/^Play /, ''), url: link.href,
    })), learning);
    await context.close();
    const output = process.argv[2] || 'arcade-runtime.json';
    const results = { profile, seconds, browser: browser.version(), instrumented: Boolean(process.env.RETRO_PERF_INSTRUMENT), settled: Boolean(process.env.RETRO_PERF_SETTLED), games: [] };
    if (process.env.RETRO_PERF_RESUME) {
      const prior = JSON.parse(await readFile(output, 'utf8'));
      if (prior.profile !== profile || prior.seconds !== seconds || prior.browser !== results.browser || Boolean(prior.instrumented) !== results.instrumented || Boolean(prior.settled) !== results.settled) {
        throw new Error('Cannot resume with a different browser, profile or duration');
      }
      results.games = prior.games;
    }
    const completed = new Set(results.games.map(game => game.route));
    for (const game of games) {
      if (new URL(game.url).origin !== origin) throw new Error('Catalog route escaped loopback');
      if (filter && !filter.some(value => game.name.toLowerCase().includes(value))) continue;
      if (completed.has(new URL(game.url).pathname + new URL(game.url).search + (learning ? new URL(game.url).hash : ''))) continue;
      const result = await measure(browser, game);
      results.games.push(result);
      console.error(result.game, result.p95FrameMs ?? result.error);
      await writeFile(output, JSON.stringify(results, null, 2) + '\n');
    }
    if (!results.games.length) throw new Error('No catalog games matched');
    const cycles = Number(process.env.RETRO_PERF_SWITCH_CYCLES || 0);
    if (!Number.isInteger(cycles) || cycles < 0 || cycles > 10) throw new Error('Use 0–10 switch cycles');
    if (cycles) {
      results.rotation = await switchGames(browser, games, cycles);
      await writeFile(output, JSON.stringify(results, null, 2) + '\n');
    }
  } finally {
    await browser?.close();
    server.kill();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });

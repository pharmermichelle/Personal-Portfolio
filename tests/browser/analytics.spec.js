const { expect, test } = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');

const site = 'https://michellew.io';
const root = path.resolve(__dirname, '../..');

test.beforeEach(async ({ context }) => {
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js') {
      return route.fulfill({ contentType: 'application/javascript', body: 'window.testGoogleTagLoaded = true;' });
    }
    if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/@supabase/supabase-js')) {
      return route.fulfill({ path: path.join(__dirname, 'supabase-mock.js') });
    }
    if (url.origin !== site) return route.abort('blockedbyclient');
    const relative = decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : '');
    const file = path.join(root, relative);
    if (!file.startsWith(root + path.sep)) return route.abort('blockedbyclient');
    try { await fs.access(file); } catch { return route.fulfill({ status: 404, body: 'Missing file' }); }
    return route.fulfill({ path: file });
  });
});

const events = page => page.evaluate(() => (window.dataLayer || [])
  .filter(row => row[0] === 'event').map(row => [row[1], row[2]]));

test('each live-shaped cabinet click emits one arcade entry with the correct source', async ({ page }) => {
  for (const [route, expected] of [['/', 'home'], ['/projects.html', 'projects'], ['/hobbies.html', 'hobbies']]) {
    await page.goto(site + route);
    await expect.poll(() => page.evaluate(() => window.testGoogleTagLoaded)).toBe(true);
    await page.evaluate(() => document.addEventListener('click', event => event.preventDefault(), { once: true }));
    await page.locator('a.arcade-cabinet:visible .arcade-cabinet-start').click();
    const logged = await events(page);
    expect(logged.map(([name]) => name)).toEqual(['page_view', 'arcade_entry']);
    expect(logged[1][1]).toMatchObject({ source_page: expected, send_to: 'G-9D74M6L9M7' });
  }
});

test('featured link, game launch, search usage and supported round completion are recorded', async ({ page }) => {
  await page.goto(site + '/projects.html');
  await page.evaluate(() => document.addEventListener('click', event => event.preventDefault(), { once: true }));
  await page.locator('#portfolio-featured-grid #rambling .button-filled').click();
  expect((await events(page)).at(-1)).toEqual(['project_open', expect.objectContaining({
    project_id: 'rambling', placement: 'featured',
  })]);
  await page.evaluate(() => document.addEventListener('click', event => event.preventDefault(), { once: true }));
  // Exercise legacy case-study tracking without promoting the app in the portfolio.
  await page.evaluate(() => {
    const link = document.createElement('a');
    link.href = '/projects/patient-care-journey/case-study.html';
    document.querySelector('#portfolio-featured-grid').append(link);
    link.click();
  });
  expect((await events(page)).at(-1)).toEqual(['case_study_open', expect.objectContaining({
    project_id: 'patient-care-journey', placement: 'featured',
  })]);
  await page.goto(site + '/retro-game-hub.html');
  const search = page.getByRole('searchbox');
  await search.fill('synthetic-private-search@example.test');
  await search.fill('Heads or Tails');
  await page.evaluate(() => document.addEventListener('click', event => event.preventDefault(), { once: true }));
  await page.getByRole('link', { name: 'Play Heads or Tails' }).click();
  const hubEvents = await events(page);
  expect(hubEvents.filter(([name]) => name === 'game_search_used')).toHaveLength(1);
  expect(hubEvents.at(-1)).toEqual(['game_select', expect.objectContaining({ game_id: 'heads-or-tails' })]);
  expect(JSON.stringify(hubEvents)).not.toContain('synthetic-private-search');
  await page.goto(site + '/minigame/retro-classics/index.html?game=coin');
  const heads = page.getByRole('button', { name: 'Heads', exact: true });
  for (let round = 0; round < 10; round++) await heads.click();
  await expect(page.locator('#status')).toContainText('Game complete!');
  expect((await events(page)).filter(([name]) => name === 'game_complete')).toEqual([
    ['game_complete', expect.objectContaining({ game_id: 'heads-or-tails' })],
  ]);
});

test('outbound and navigation events use fixed labels without destination URLs', async ({ page }) => {
  await page.goto(site + '/connect.html');
  await page.evaluate(() => document.addEventListener('click', event => event.preventDefault(), { once: true }));
  await page.locator('[data-analytics-nav="projects"]').click();
  expect((await events(page)).at(-1)).toEqual(['navigation_click', expect.objectContaining({ destination: 'projects' })]);
  await page.goto(site);
  await page.evaluate(() => document.addEventListener('click', event => event.preventDefault(), { once: true }));
  await page.locator('footer a[href*="github.com"]:visible').first().click();
  const [, payload] = (await events(page)).at(-1);
  expect(Object.keys(payload).sort()).toEqual(['page_location', 'page_referrer', 'page_title', 'send_to']);
  expect((await events(page)).at(-1)[0]).toBe('github_click');
});

test('confirmed account actions emit email method without credentials or player data', async ({ page }) => {
  const emitted = [];
  await page.exposeFunction('captureAnalyticsEvent', entry => emitted.push(entry));
  await page.addInitScript(() => {
    window.gtag = (...entry) => {
      if (entry[0] === 'event') window.captureAnalyticsEvent(entry);
    };
  });
  await page.goto(site + '/retro-game-hub.html');
  await page.locator('#auth-create-btn').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Email address', { exact: true }).fill('private@example.test');
  await dialog.locator('#auth-password').fill('fixture-password-secret');
  await page.evaluate(() => localStorage.setItem('retro-test-signup-confirmation', 'required'));
  await dialog.locator('#signup-btn').click();
  await expect(dialog).toContainText('Check your email');
  expect(emitted.filter(entry => entry[1] === 'sign_up')).toHaveLength(0);
  await page.evaluate(() => localStorage.removeItem('retro-test-signup-confirmation'));
  await dialog.locator('#signup-btn').click();
  await page.waitForURL('**/retro-player-profile.html');
  await expect.poll(() => emitted.filter(entry => entry[1] === 'sign_up').length).toBe(1);
  await page.evaluate(() => localStorage.clear());
  await page.goto(site + '/retro-game-hub.html');
  await page.locator('#auth-open-btn').click();
  await dialog.getByLabel('Email address', { exact: true }).fill('private@example.test');
  await dialog.locator('#auth-password').fill('fixture-password-secret');
  await dialog.getByRole('button', { name: 'Log In', exact: true }).click();
  await expect(page.locator('#player-header-name')).toHaveText('Test Player');
  await expect.poll(() => emitted.filter(entry => entry[1] === 'login').length).toBe(1);
  for (const [, , params] of emitted.filter(entry => ['login', 'sign_up'].includes(entry[1]))) {
    expect(params.method).toEqual('email');
    expect(Object.keys(params).sort()).toEqual(['method', 'page_location', 'page_referrer', 'page_title', 'send_to']);
    expect(JSON.stringify(params)).not.toMatch(/private@example|fixture-password|00000000-0000/);
  }
});

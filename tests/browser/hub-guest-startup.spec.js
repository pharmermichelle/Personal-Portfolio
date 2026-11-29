const path = require('node:path');
const { expect, test } = require('./fixtures');

const sdk = /https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@/;

test('search and open a game while the account SDK is loading', async ({ page }) => {
  let releaseSdk;
  const pending = new Promise(resolve => { releaseSdk = resolve; });
  await page.route(sdk, async route => {
    await pending;
    await route.fulfill({ path: path.join(__dirname, 'supabase-mock.js'), contentType: 'text/javascript' });
  });
  try {
    await page.goto('/retro-game-hub.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#auth-open-btn')).toBeDisabled();
    await page.getByRole('searchbox').fill('Brick Blitz');
    const [game] = await Promise.all([
      page.waitForEvent('popup'),
      page.getByRole('link', { name: 'Play Brick Blitz' }).click(),
    ]);
    await expect(game.getByRole('heading', { name: 'Brick Blitz' })).toBeVisible();
    await game.close();
  } finally {
    releaseSdk();
  }
  await expect(page.locator('#auth-open-btn')).toBeEnabled();
});

test('keep the catalog interactive when the account SDK fails', async ({ page }) => {
  await page.route(sdk, route => route.abort('blockedbyclient'));
  await page.goto('/retro-game-hub.html');
  await expect(page.getByRole('searchbox')).toBeEnabled();
  await expect(page.getByRole('link', { name: 'Play Brick Blitz' })).toBeVisible();
  await expect(page.locator('#session-storage-notice')).toContainText('still play as a guest');
  await expect(page.locator('#auth-open-btn')).toBeDisabled();
});

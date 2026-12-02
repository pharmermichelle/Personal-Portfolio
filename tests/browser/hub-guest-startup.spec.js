const path = require('node:path');
const { expect, test } = require('./fixtures');

const sdk = /https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@/;

async function playGuestRound(hub) {
  await hub.getByRole('searchbox').fill('Heads or Tails');
  const [game] = await Promise.all([
    hub.waitForEvent('popup'),
    hub.getByRole('link', { name: 'Play Heads or Tails' }).click(),
  ]);
  const heads = game.getByRole('button', { name: 'Heads', exact: true });
  for (let turn = 1; turn <= 10; turn++) {
    await heads.click();
    await expect(game.locator('#round')).toHaveText(`${turn}/10`);
  }
  await expect(game.locator('#status')).toContainText('Game complete!');
  await game.close();
}

test('search and complete a guest game while the account SDK is loading', async ({ page }) => {
  let releaseSdk;
  const pending = new Promise(resolve => { releaseSdk = resolve; });
  await page.route(sdk, async route => {
    await pending;
    await route.fulfill({ path: path.join(__dirname, 'supabase-mock.js'), contentType: 'text/javascript' });
  });
  try {
    await page.goto('/retro-game-hub.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#auth-open-btn')).toBeDisabled();
    await playGuestRound(page);
  } finally {
    releaseSdk();
  }
  await expect(page.locator('#auth-open-btn')).toBeEnabled();
});

test('complete a guest game when the account SDK request fails', async ({ page }) => {
  await page.route(sdk, route => route.abort('blockedbyclient'));
  await page.goto('/retro-game-hub.html');
  await expect(page.locator('#session-storage-notice')).toContainText('still play as a guest');
  await expect(page.locator('#auth-open-btn')).toBeDisabled();
  await playGuestRound(page);
});

test('report account unavailability when SDK initialization throws', async ({ page }) => {
  await page.route(sdk, route => route.fulfill({
    contentType: 'text/javascript',
    body: 'window.supabase = { createClient() { throw new Error("SDK initialization failed"); } };',
  }));
  await page.goto('/retro-game-hub.html');
  await expect(page.locator('#session-storage-notice')).toContainText('still play as a guest');
  await expect(page.locator('#auth-open-btn')).toBeDisabled();
  await expect(page.getByRole('searchbox')).toBeEnabled();
});

const { test, expect } = require('./fixtures');

test('find Solitaire by name, genre and device, draw a card and return to the Hub', async ({ page, context, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/retro-game-hub.html');
  await page.locator('#game-search').fill('  SoLit  ');
  const games = page.locator('#gallery .game-tile-link');
  await expect(games).toHaveCount(1);
  await expect(games).toHaveAccessibleName('Play Solitaire');
  const filters = page.locator('#filter-disclosure');
  if (!await filters.evaluate(el => el.open)) await filters.locator('summary').click();
  const toggle = tag => filters.locator('[data-val="' + tag + '"]').click();
  await toggle(isMobile ? 'mobile' : 'desktop');
  await toggle('dice');
  await expect(games).toHaveCount(0);
  await toggle('dice');
  await toggle('classics');
  await expect(games).toHaveCount(1);
  await toggle('classics');
  await toggle('cards');
  await expect(games).toHaveAttribute('href', 'minigame/solitaire/index.html');

  const opened = context.waitForEvent('page');
  if (isMobile) await games.tap();
  else await games.press('Enter');
  const game = await opened;
  await expect(game).toHaveURL(/\/minigame\/solitaire\/index\.html$/);
  const stock = game.getByRole('button', { name: /Draw card/ });
  await expect(stock).toBeInViewport({ ratio: 1 });
  if (isMobile) await stock.tap();
  else await stock.press('Enter');
  await expect(stock).toHaveAccessibleName('Draw card, 23 left');
  await game.reload();
  await expect(stock).toHaveAccessibleName('Draw card, 24 left');
  await expect(game.locator('#stats')).toHaveText('0 moves · 0/52');
  if (isMobile) await game.locator('main header a').tap();
  else await game.getByRole('navigation', { name: 'Arcade navigation' })
    .getByRole('link', { name: 'Arcade Hub' }).click();
  await expect(game).toHaveURL(/\/retro-game-hub\.html$/);
  await expect(game.locator('#gallery #solitaire .game-tile-link')).toBeVisible();
});

const { expect, test } = require('./fixtures');

const catalogSize = 34;
const batchSize = 9;

for (let start = 0; start < catalogSize; start += batchSize) {
  const end = Math.min(start + batchSize, catalogSize);

  test(`open catalog games ${start + 1}–${end} with shared navigation`, async ({ page, baseURL }) => {
    test.setTimeout(90_000);
    await page.goto('/retro-game-hub.html');
    const links = page.locator('#gallery .game-tile-link');
    await expect(links).toHaveCount(catalogSize);

    const games = await links.evaluateAll(anchors => anchors.map(anchor => ({
      url: anchor.href,
      name: anchor.getAttribute('aria-label'),
    })));
    expect(new Set(games.map(game => game.url)).size).toBe(catalogSize);

    for (const game of games.slice(start, end)) {
      await test.step(game.name, async () => {
        expect(new URL(game.url).origin).toBe(baseURL);
        const response = await page.goto(game.url, { waitUntil: 'domcontentloaded' });
        expect(response?.ok()).toBe(true);
        await expect(page.locator('#retro-arcade-header')).toBeVisible();
        await expect(page.getByRole('navigation', { name: 'Arcade navigation' })
          .getByRole('link', { name: 'Arcade Hub' })).toHaveAttribute('href', `${baseURL}/retro-game-hub.html`);

        if (new URL(game.url).searchParams.has('game')) {
          await expect(page.locator('h1#title')).toHaveText(game.name.replace(/^Play /, ''));
        }
      });
    }
  });
}

test('find Plinko by title and tags, play and return to the Hub', async ({ page, context, isMobile }) => {
  await page.goto('/retro-game-hub.html');
  await page.locator('#game-search').fill('  PLinK  ');
  const games = page.locator('#gallery .game-tile-link');
  await expect(games).toHaveCount(1);
  const filters = page.locator('#filter-disclosure');
  if (!await filters.evaluate(element => element.open)) await filters.locator('summary').click();
  await filters.locator('[data-val="puzzle"]').click();
  await expect(games).toHaveCount(0);
  await filters.locator('[data-val="puzzle"]').click();
  await filters.locator('[data-val="arcade"]').click();
  await filters.locator(isMobile ? '[data-val="mobile"]' : '[data-val="desktop"]').click();
  const opened = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Play Plinko', exact: true }).click();
  const game = await opened;
  await expect(game).toHaveURL(/\/minigame\/plinko\/index\.html$/);
  const board = game.locator('#board');
  if (isMobile) await board.tap();
  else await board.click();
  await expect(game.locator('#round')).toHaveText('2 / 5');
  await game.getByRole('navigation', { name: 'Arcade navigation' })
    .getByRole('link', { name: 'Arcade Hub' }).click();
  await expect(game.locator('#gallery .game-tile-link')).toHaveCount(catalogSize);
});

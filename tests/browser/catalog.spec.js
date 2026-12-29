const { expect, test } = require('./fixtures');

const catalogSize = 39;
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
        if (new URL(game.url).pathname==='/minigame/focus-garden/index.html') {
          await expect(page.locator('#board button')).toHaveCount(25);
          await expect(page.locator('#share')).toBeVisible();
        } else await expect(page.locator('#retro-arcade-header')).toBeVisible();
        await expect(page.getByRole('navigation', { name: 'Arcade navigation' })
          .getByRole('link', { name: 'Arcade Hub' })).toHaveJSProperty('href', `${baseURL}/retro-game-hub.html`);

        if (new URL(game.url).searchParams.has('game')) {
          await expect(page.locator('h1#title')).toHaveText(game.name.replace(/^Play /, ''));
        }
      });
    }
  });
}

test('find Plinko by title and tags, play and return to the Hub', async ({ page, context, isMobile }) => {
  await page.goto('/retro-game-hub.html');
  const tile = page.locator('#gallery #plinko');
  await expect(page.locator('#gallery .game-tile-link')).toHaveCount(catalogSize);
  await expect(tile).toHaveCount(1);
  await expect(tile.locator('h3')).toHaveText('Plinko');
  await expect(tile.locator('.game-tile-icon')).toHaveText('🟡');
  await expect(tile.locator('.game-tile-category')).toHaveText('arcade');
  await expect(tile.locator('.game-tile-description')).toContainText('five drops');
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
  const favorite = tile.locator('.game-favorite');
  if (isMobile) await favorite.tap();
  else await favorite.press('Enter');
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  const opened = context.waitForEvent('page');
  const play = page.getByRole('link', { name: 'Play Plinko', exact: true });
  if (isMobile) await play.tap();
  else await play.press('Enter');
  const game = await opened;
  await expect(game).toHaveURL(/\/minigame\/plinko\/index\.html$/);
  const board = game.locator('#board');
  if (isMobile) await board.tap();
  else await board.click();
  await expect(game.locator('#round')).toHaveText('2 / 5', { timeout: 10000 });
  await game.getByRole('navigation', { name: 'Arcade navigation' })
    .getByRole('link', { name: 'Arcade Hub' }).click();
  const returned = game.locator('#gallery .game-tile-link');
  await expect(returned).toHaveCount(catalogSize);
  expect(new Set(await returned.evaluateAll(links => links.map(a => a.href))).size).toBe(catalogSize);
  for (const view of ['favorites', 'recent']) {
    await game.locator('[data-library-view="' + view + '"]').click();
    await expect(returned).toHaveCount(1);
    await expect(returned).toHaveAccessibleName('Play Plinko');
  }
});

for (const width of [320, 390]) {
  test('Plinko enlarged text and Hub navigation at ' + width, async ({ page, isMobile }) => {
    test.skip(!isMobile);
    await page.setViewportSize({ width, height: 740 });
    const enlarge = async () => {
      await page.addStyleTag({ content: 'html { font-size: 125% !important }' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    };
    await page.goto('/minigame/plinko/index.html');
    await enlarge();
    const back = page.getByRole('link', { name: /Retro Game Hub/i }).first();
    for (const target of [back, page.locator('#sound'), page.locator('#action')]) {
      expect((await target.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    await back.tap();
    await expect(page).toHaveURL(/\/retro-game-hub\.html$/);
    await page.locator('#game-search').fill('plinko');
    await expect(page.locator('#gallery .game-tile-link')).toHaveCount(1);
    await enlarge();
    const tile = page.locator('#plinko');
    for (const target of [tile.locator('a'), tile.locator('button')]) {
      expect((await target.boundingBox()).height).toBeGreaterThanOrEqual(44);
      expect(await target.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    }
  });
}

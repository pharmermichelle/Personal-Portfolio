const { test, expect } = require('./fixtures');

const routes=[
  "brick-blitz/index.html",
  "neon-pong/index.html",
  "grass-snake/index.html",
  "claws-vs-paws/index.html",
  "Cut-the-Cheese/index.html",
  "Tide-Tetris/index.html",
  "Revive-nature/revive-index.html",
  "hockey_shooter/index.html",
  "hockey-gear-rush/index.html",
  "survive-2026/index.html",
  "acorn-ascent/index.html",
  "bugged-out/index.html",
  "coastline-cruiser/cruiser.html",
  "pound_cake/index.html",
  "clickgame.html",
  "whackgame.html",
  "ferret-life/index.html",
  "inbox-hero.html",
  "community-garden.html"
];
for (const route of routes) {
  test(`manual ad boundaries: ${route}`, async ({page}) => {
    await page.goto('/minigame/'+route);
    const expected=route.includes('pound_cake')?2:1;
    expect(await page.locator('[data-arcade-gameplay]').count()).toBeGreaterThan(0);
    await expect(page.locator('ins.adsbygoogle')).toHaveCount(expected);
    await expect(page.locator('[data-arcade-display-ad] ins.adsbygoogle')).toHaveCount(expected);
    await expect(page.locator('[data-arcade-gameplay] ins.adsbygoogle')).toHaveCount(0);
    await expect(page.locator('[data-arcade-gameplay] [data-arcade-display-ad]')).toHaveCount(0);
  });
}

// Standalone fiction retains its ad, but intentionally has no arcade markers.
test('standalone fiction ad stays outside story choices', async ({page})=>{
  await page.goto('/minigame/game.html');
  await expect(page.locator('.ad-section ins.adsbygoogle')).toHaveCount(1);
  await expect(page.locator('ins.adsbygoogle')).toHaveCount(1);
  await expect(page.locator('#game-grid ins.adsbygoogle')).toHaveCount(0);
  await expect(page.locator('[data-arcade-gameplay],[data-arcade-display-ad]')).toHaveCount(0);
});

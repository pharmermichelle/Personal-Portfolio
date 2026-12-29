const { test, expect } = require('./fixtures');
test('Revive Nature grants each biome finale once and restores all four completed biomes', async ({ page }) => {
  test.setTimeout(90_000);
  const now = Date.now();
  await page.clock.install({time:now});
  await page.clock.pauseAt(now+60000);
  const key = 'reviveNatureSave_v2';
  await page.goto('/minigame/Revive-nature/revive-index.html');
  await page.getByRole('button', { name: 'Buy & Start' }).first().click();
  await page.locator('#tutorial-skip').click();
  const biomes = await page.evaluate(key => {
    const checkpoint = JSON.parse(localStorage.getItem(key));
    const ids = Object.keys(BIOMES);
    checkpoint.ownedBiomes = ids;
    checkpoint.ownedPlots = ids.length;
    for (const id of ids) {
      const biome = generateBiomeState(id);
      for (const tile of biome.tiles) {
        Object.assign(tile.plant, { mature: true, health: 10 });
      }
      checkpoint.biomes[id] = biome;
    }
    Object.assign(state, checkpoint);
    saveGame();
    return ids;
  }, key);
  await page.reload();
  const checkpoint = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  for (const [index, id] of biomes.entries()) {
    if (index) {
      await page.locator('#completion-world').click();
      await page.locator(`[data-travel="${id}"]`).click();
    }
    const before = await checkpoint();
    const sale = await page.evaluate(id => state.biomes[id].tiles.reduce((sum, tile) =>
      sum + Math.round(PLANTS[tile.plant.id].baseSell * BIOMES[id].sellMultiplier), 0), id);
    for (let tile = 0; tile < 25; tile++) {
      await page.locator(`[data-tile-index="${tile}"]`).press('Enter');
      await page.clock.runFor(220);
    }
    await expect(page.getByRole('heading', { name: /REVIVED!/ })).toBeVisible();
    const after = await checkpoint();
    expect(after.money - before.money).toBe(sale + 120 + 180 + 240 + 320 + 750 + 500);
    expect(after.biomes[id]).toMatchObject({ restoredCount: 25, rewardMilestones: 5 });
  }
  await expect(page.getByRole('heading', { name: /NATURE HAS RETURNED/ })).toBeVisible();
  const lastBiome = biomes.at(-1);
  const sale = await page.evaluate(({ key, lastBiome }) => {
    const checkpoint = JSON.parse(localStorage.getItem(key));
    const id = BIOMES[lastBiome].plants[0];
    checkpoint.biomes[lastBiome].tiles[24].plant = { ...createPlant(id), mature: true, health: 10 };
    Object.assign(state, checkpoint);
    saveGame();
    return Math.round(PLANTS[id].baseSell * BIOMES[lastBiome].sellMultiplier);
  }, { key, lastBiome });
  await page.reload();
  const beforeReplant = await checkpoint();
  expect(Object.values(beforeReplant.biomes).map(biome => biome.restoredCount)).toEqual([25, 25, 25, 25]);
  await page.locator('[data-tile-index="24"]').press('Enter');
  await page.clock.runFor(220);
  await expect.poll(async () => (await checkpoint()).money - beforeReplant.money).toBe(sale);
  await expect(page.getByRole('heading', { name: /REVIVED!/ })).toHaveCount(0);
});

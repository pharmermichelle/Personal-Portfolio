const { test, expect } = require('./fixtures');

test('Community Garden restores a completed objective and can start a new garden', async ({ page }) => {
  await page.goto('/minigame/community-garden.html');
  async function earnPoints(clicks) {
    // Use the normal action handler for each choice while skipping repeated pointer gestures.
    await page.locator('#button-grid .good-button').first().evaluate((button, count) => {
      for (let click = 0; click < count; click++) button.click();
    }, clicks);
  }
  await earnPoints(100);
  await page.reload();
  await expect(page.locator('#resource-display')).toContainText('Points: 500');
  await earnPoints(134);
  await page.evaluate(() => {
    for (const [index, steps] of [6, 6, 7, 7, 8, 9, 9].entries()) {
      for (let step = 0; step < steps; step++) {
        document.querySelector(`#map-grid [data-index="${index}"]`).click();
      }
    }
  });
  await page.getByRole('button', { name: 'Plot 7: City Hall' }).click();
  const completion = page.locator('#garden-goal-status');
  await expect(completion).toHaveText(/Garden complete/);
  await page.reload();
  await expect(completion).toHaveText(/Garden complete/);
  const replay = page.getByRole('button', { name: 'Start a new garden' });
  page.once('dialog', dialog => dialog.dismiss());
  await replay.click();
  await expect(completion).toHaveText(/Garden complete/);
  page.once('dialog', dialog => dialog.accept());
  await replay.click();
  await expect(replay).toBeHidden();
  await expect(page.getByRole('button', { name: 'Plot 7: Empty soil' })).toBeVisible();
  await page.reload();
  await expect(replay).toBeHidden();
  await expect(page.locator('#resource-display')).toContainText('Points: 0');
});

test('Revive Nature grants each biome finale once and restores all four completed biomes', async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.install();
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

test('Revive Nature quick harvesting keeps the finale open and confirmed reset clears the save', async ({ page }) => {
  await page.clock.install();
  await page.goto('/minigame/Revive-nature/revive-index.html');
  await page.getByRole('button', { name: 'Buy & Start' }).first().click();
  await page.locator('#tutorial-skip').click();

  // Exercise the quick-harvest action inside the farmer's movement delay.
  await page.evaluate(() => {
    const biome = state.biomes[state.currentBiome];
    for (const tile of biome.tiles.slice(0, 24)) {
      tile.restored = true;
      tile.plant = null;
    }
    biome.restoredCount = 24;
    biome.rewardMilestones = 4;
    Object.assign(biome.tiles[24].plant, { mature: true, health: 10 });
    renderEverything();
    document.querySelector('[data-tile-index="24"]').click();
    document.querySelector('[data-quick="harvest"]').click();
  });
  await page.clock.runFor(400);
  await expect(page.getByRole('heading', { name: /REVIVED!/ })).toBeVisible();
  await page.locator('#completion-world').click();
  await expect(page.getByRole('heading', { name: 'WORLD MAP' })).toBeVisible();
  await page.locator('#close-modal').click();
  await page.locator('#reset-button').click();
  await page.locator('#close-modal').click();
  await expect(page.locator('#world-button')).toBeVisible();
  await page.locator('#reset-button').click();
  await page.locator('#confirm-reset').click();
  await expect(page.getByRole('button', { name: 'Buy & Start' }).first()).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('reviveNatureSave_v2'))).toBeNull();
});

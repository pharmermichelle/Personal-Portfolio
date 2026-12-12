const { expect, test } = require('./fixtures');

const routePath = '/minigame/ferret-life/index.html';
const key = 'retro-ferret-life-checkpoint-v1';

test('Ferret earns both room goals, restores the finale and replays', async ({ page, isMobile }) => {
  await page.clock.install();
  await page.route('**/minigame/ferret-life/main.js*', async route => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({ response, body: body + `
      window.ferretSpawnForQA = type => {
        // Use the actual spawner and pickup path. Place randomized items on
        // the starting tile so the test can focus on chapter progression.
        const random = Math.random;
        const values = [(type + .5) / 3, 2.5 / currentRoom.width, 2.5 / currentRoom.height];
        try {
          Math.random = () => values.shift() ?? random();
          spawnRandomItem();
        } finally {
          Math.random = random;
        }
        update();
      };
    ` });
  });
  await page.goto(routePath);
  await page.waitForFunction(() => Boolean(window.ferretSpawnForQA));
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
  const press = locator => isMobile ? locator.tap() : locator.click();
  const upgrades = page.locator('#upgradeHeader');
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

  for (const [room, label] of ['Move to Dining Room', 'Finish Chapter 1'].entries()) {
    await press(upgrades);
    const advance = page.getByRole('button', { name: label });
    await expect(advance).toBeDisabled();
    await press(upgrades);
    for (const [type, count] of [10, 5, 5].entries()) {
      for (let item = 0; item < count; item++) {
        await page.evaluate(type => window.ferretSpawnForQA(type), type);
        await press(upgrades);
        await press(upgrades);
      }
    }
    await press(upgrades);
    await expect(advance).toBeEnabled();
    await press(advance);
    if (room === 0) {
      expect(await save()).toMatchObject({ room: 1, stash: { apple: 10, yarn: 5, coin: 5 } });
      await page.reload();
      await page.waitForFunction(() => Boolean(window.ferretSpawnForQA));
      if (await upgrades.getAttribute('aria-expanded') === 'true') await press(upgrades);
    }
  }

  await expect(page.locator('#levelGoal')).toContainText('Chapter 1 complete');
  await page.reload();
  await expect(page.locator('#levelGoal')).toContainText('Chapter 1 complete');
  expect(await save()).toMatchObject({ chapterComplete: true, stash: { apple: 20, yarn: 10, coin: 10 } });
  if (await upgrades.getAttribute('aria-expanded') !== 'true') await press(upgrades);
  await press(page.getByRole('button', { name: 'Replay Chapter' }));
  expect(await save()).toMatchObject({ room: 0, chapterComplete: false, stash: { apple: 0, yarn: 0, coin: 0 } });
  await expect(page.getByRole('button', { name: 'Move to Dining Room' })).toBeDisabled();
});

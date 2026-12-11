const { test, expect } = require('./fixtures');

test('Hockey Gear Rush completes its first room and restores the next room', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await page.goto('/minigame/hockey-gear-rush/index.html');
  const next = page.locator('#tutorial-next');
  const activate = control => isMobile ? control.tap() : control.click();
  await expect(next).toBeFocused();
  for (let step = 1; step <= 4; step++) {
    await expect(page.locator('#tutorial-count')).toHaveText(`${step} of 4`);
    await activate(next);
  }
  await expect(page.locator('#tutorial')).toBeHidden();
  const targets = await page.locator('#target-list li span:first-of-type').allTextContents();
  expect(targets.length).toBeGreaterThan(0);
  for (const target of targets) {
    await activate(page.getByRole('button', { name: `Hockey equipment: ${target}`, exact: true }));
  }
  await expect(page.locator('#overlay-heading')).toContainText('Gear Found!');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('retro:gear-rush:locker-progress:v2')));
  expect(saved.unlocked).toBe(2);
  expect(saved.stars['1']).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('#tutorial')).toBeHidden();
  await expect(page.locator('#overlay-kicker')).toContainText('Room 2');
});

test('Hockey Gear Rush clears rooms 2–15 sequentially and replays the final room', async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await page.addInitScript(() => {
    const key = 'retro:gear-rush:locker-progress:v2';
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify({
        version: 2, unlocked: 2, stars: { 1: 3 }, bestTimes: { 1: 7 },
        matches: 1, cleanups: 0, collection: [],
      }));
    }
  });
  await page.goto('/minigame/hockey-gear-rush/index.html');
  await page.locator('#tutorial-skip').click();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const primary = page.locator('#overlay-primary');
  const results = page.locator('#overlay-kicker');
  async function clearRoom(room) {
    await expect(page.locator('#level-value')).toHaveText(`${room} / 15`);
    await primary.press('Enter');
    await page.clock.runFor(7200);
    const targets = await page.locator('#target-list li span:first-of-type').allTextContents();
    expect(targets.length).toBeGreaterThan(0);
    for (const target of targets) {
      await page.getByRole('button', { name: `Hockey equipment: ${target}`, exact: true }).press('Enter');
    }
    await expect(results).toHaveText(`Room ${room} Complete`);
  }

  for (let room = 2; room <= 15; room++) {
    await clearRoom(room);
    if (room < 15) await primary.press('Enter');
  }
  await page.locator('#overlay-secondary').press('Enter');
  await clearRoom(15);
  await page.reload();
  await expect(page.locator('#level-value')).toHaveText('15 / 15');
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('retro:gear-rush:locker-progress:v2')));
  expect(progress.unlocked).toBe(15);
  expect(progress.matches).toBe(16);
  expect(Object.values(progress.stars)).toEqual(Array(15).fill(3));
  expect(Object.keys(progress.bestTimes)).toHaveLength(15);
});

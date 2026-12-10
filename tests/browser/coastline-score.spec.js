const { test, expect } = require('./fixtures');

test('Coastline Cruiser saves qualifying initials and can replay after a collision', async ({ page, isMobile }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.once('dialog', dialog => dialog.accept(' qa '));
  await page.goto('/minigame/coastline-cruiser/cruiser.html');
  await page.evaluate(() => {
    score = 42;
    obstacles.push({ x: car.x, y: car.y, width: 40, height: 40, speed: 0, driftX: 0, img: images.crab });
  });
  await expect(page.locator('#highScoresList')).toHaveText('QA - 42');
  expect(errors).toEqual([]);
  await expect.poll(() => page.evaluate(() => resetBtn.visible)).toBe(true);
  const canvas = page.locator('#gameCanvas');
  const replay = await canvas.evaluate(element => ({
    x: element.clientLeft + (resetBtn.x + resetBtn.width / 2) * element.clientWidth / element.width,
    y: element.clientTop + (resetBtn.y + resetBtn.height / 2) * element.clientHeight / element.height,
  }));
  if (isMobile) await canvas.tap({ position: replay });
  else await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => gameOver)).toBe(false);
  await page.reload();
  await expect(page.locator('#highScoresList')).toHaveText('QA - 42');
  expect(errors).toEqual([]);
});

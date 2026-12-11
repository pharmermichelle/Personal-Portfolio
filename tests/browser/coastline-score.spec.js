const { test, expect } = require('./fixtures');

test('Coastline Cruiser saves qualifying initials and can replay after a collision', async ({ page, isMobile }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.once('dialog', dialog => dialog.accept(' qa '));
  await page.goto('/minigame/coastline-cruiser/cruiser.html');
  await page.evaluate(() => {
    car.lane = 0;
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
  await expect.poll(() => page.evaluate(() => ({ gameOver, lane: car.lane, score })))
    .toEqual({ gameOver: false, lane: 1, score: 0 });
  await page.reload();
  await expect(page.locator('#highScoresList')).toHaveText('QA - 42');
  expect(errors).toEqual([]);
});

test('Coastline keeps the finished score if replay starts before the initials prompt', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Uses the keyboard replay shortcut.');
  await page.clock.install();
  await page.goto('/minigame/coastline-cruiser/cruiser.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.evaluate(() => {
    score = 42;
    obstacles.push({ x: car.x, y: car.y, width: 40, height: 40, speed: 0, driftX: 0, img: images.crab });
  });
  await page.clock.runFor(45);
  await expect.poll(() => page.evaluate(() => resetBtn.visible)).toBe(true);
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => score)).toBe(0);
  page.once('dialog', dialog => dialog.accept('QA'));
  await page.clock.runFor(120);
  await expect(page.locator('#highScoresList')).toHaveText('QA - 42');
  const history = () => page.evaluate(() => window.RetroDeviceScoreHistory.read('coastline-cruiser').map(row => row.score));
  expect(await history()).toEqual([42]);
  await page.reload();
  expect(await history()).toEqual([42]);
});

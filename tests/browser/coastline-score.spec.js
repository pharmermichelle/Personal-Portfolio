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
});

test('Coastline earns a point through normal traffic, then crashes and replays', async ({ page, isMobile }) => {
  await page.clock.install();
  // All hazards use the center lane. The game still creates and advances them.
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto('/minigame/coastline-cruiser/cruiser.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 600));
  await expect.poll(() => page.evaluate(() => loadedImages >= totalImages)).toBe(true);

  const steer = async direction => {
    if (isMobile) await page.locator(`#${direction.toLowerCase()}Btn`).tap();
    else await page.keyboard.press(`Arrow${direction}`);
  };
  await steer('Left');
  for (let tick = 0; tick < 25 && !(await page.evaluate(() => score)); tick++) {
    await page.clock.runFor(400);
  }
  const earnedScore = await page.evaluate(() => score);
  expect(earnedScore).toBeGreaterThan(0);
  page.once('dialog', dialog => dialog.accept('RUN'));
  await steer('Right');
  for (let tick = 0; tick < 25 && !(await page.evaluate(() => gameOver)); tick++) {
    await page.clock.runFor(400);
  }
  expect(await page.evaluate(() => gameOver)).toBe(true);
  await page.clock.runFor(400);
  await expect(page.locator('#highScoresList')).toContainText('RUN - ');
  const saved = await page.locator('#highScoresList').textContent();
  if (isMobile) {
    const canvas = page.locator('#gameCanvas');
    const replay = await canvas.evaluate(element => ({
      x: element.clientLeft + (resetBtn.x + resetBtn.width / 2) * element.clientWidth / element.width,
      y: element.clientTop + (resetBtn.y + resetBtn.height / 2) * element.clientHeight / element.height,
    }));
    await canvas.tap({ position: replay });
  } else await page.keyboard.press('Enter');
  expect(await page.evaluate(() => ({ gameOver, score }))).toEqual({ gameOver: false, score: 0 });
  await page.reload();
  await expect(page.locator('#highScoresList')).toHaveText(saved);
});

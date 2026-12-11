const { test, expect } = require('./fixtures');

for (const width of [320, 390]) {
  test(`Survive 2026 allows touch scrolling through help at ${width}px`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Requires a touch profile.');
    await page.setViewportSize({ width, height: 600 });
    await page.goto('/minigame/survive-2026/index.html');
    const start = page.getByRole('button', { name: 'Start Surviving' });
    await expect(start).toBeInViewport({ ratio: 1 });
    await page.locator('#helpBtn').tap();
    const card = page.locator('#helpOverlay .card');
    await expect(card).toBeVisible();
    const bounds = await card.boundingBox();
    const session = await page.context().newCDPSession(page);
    const x = Math.round(bounds.x + bounds.width / 2);
    const y = Math.round(bounds.y + bounds.height - 40);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let offset = 30; offset <= 300; offset += 30) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x, y: y - offset }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => card.evaluate(element => element.scrollTop), { timeout: 2000 }).toBeGreaterThan(0);
    await page.locator('#closeHelpBtn').tap();
    await expect(card).toBeHidden();
    await start.tap();
    await expect(page.locator('#startOverlay')).toBeHidden();
    await expect(page.locator('#timeValue')).not.toHaveText('0.0s');
    await expect(page.locator('#gameCanvas')).toHaveCSS('touch-action', 'none');
  });
}

test('Survive 2026 ends on hazard collisions and starts a fresh run', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await page.addInitScript(() => { Math.random = () => 0.01; });
  await page.clock.install();
  await page.goto('/minigame/survive-2026/index.html');
  const start = page.locator('#startBtn');
  if (isMobile) await start.tap();
  else await start.click();
  const canvas = page.locator('#gameCanvas');
  await expect.poll(() => canvas.evaluate(element =>
    Math.abs(element.height - Math.floor(element.clientHeight * Math.min(devicePixelRatio, element.clientWidth <= 720 ? 1 : 2)))
  )).toBeLessThanOrEqual(2);
  const bounds = await canvas.boundingBox();
  // With this random stream, bills travel from the left toward the interior.
  const x = bounds.width / 2;
  const spawnY = bounds.height * 0.01;
  const angle = Math.atan2(bounds.height * 0.403 - spawnY, bounds.width * 0.3236 + 50) - 0.2695;
  const position = { x, y: spawnY + Math.tan(angle) * (x + 50) };
  if (isMobile) await canvas.tap({ position });
  else await canvas.click({ position });
  await page.clock.runFor(13_000);

  const result = page.locator('#gameOverOverlay');
  await expect(result).toBeVisible();
  await expect(page.locator('#gameOverSummary')).toContainText('You survived');
  await expect(page.locator('#finalStats')).toContainText(/Bad hits:\s*3/);
  const deviceRecord = () => page.evaluate(() =>
    JSON.parse(localStorage.getItem('retro-survive-2026-record-v1')));
  const history = () => page.evaluate(() => window.RetroDeviceScoreHistory.read('survive-2026'));
  const rows = await history();
  expect(rows).toHaveLength(1);
  const record = await deviceRecord();
  expect(rows[0].score).toBe(record.score);
  expect(record.version).toBe(1);
  expect(record.seconds).toBeGreaterThan(0);
  const replay = page.locator('#restartBtn');
  if (isMobile) await replay.tap();
  else await replay.click();
  await expect(result).toBeHidden();
  await page.clock.runFor(350);
  await expect(page.locator('#timeValue')).toHaveText(/^0\.[1-9]s$/);
  await page.reload();
  expect(await deviceRecord()).toEqual(record);
  expect(await history()).toEqual(rows);
});

test('Survive loads and draws a spawned item illustration on demand', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.01;
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (image instanceof HTMLImageElement && image.src.includes('/art-v9/icons/bill.webp')) {
        window.surviveBillDrawn = true;
      }
      return draw.call(this, image, ...args);
    };
  });
  await page.clock.install();
  await page.goto('/minigame/survive-2026/index.html');
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(entry => entry.name.includes('/art-v9/icons/')))).toBe(false);
  const request = page.waitForResponse(response => response.url().endsWith('/art-v9/icons/bill.webp'));
  const start = page.locator('#startBtn');
  if (isMobile) await start.tap();
  else await start.click();
  await page.clock.runFor(1300);
  expect((await request).ok()).toBe(true);
  await page.waitForFunction(() => window.surviveBillDrawn === true);
});

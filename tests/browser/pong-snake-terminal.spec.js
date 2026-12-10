const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await page.clock.install();
});

test('Neon Pong records a rally and a completed match, then rematches', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => { Math.random = () => 0.75; });
  await page.goto('/minigame/neon-pong/index.html');
  const start = page.locator('#start');
  const court = page.locator('#court');
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();

  const bounds = await court.boundingBox();
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = fraction => Math.round(bounds.y + bounds.height * fraction);
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y(0.5) }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y(0.69) }] });
    await page.clock.runFor(2200);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y(0.12) }] });
    await page.clock.runFor(100);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(x, y(0.69));
    await page.clock.runFor(2200);
    await page.mouse.move(x, y(0.12));
  }
  await expect.poll(async () => Number(await page.locator('#record').textContent())).toBeGreaterThan(0);

  await page.clock.runFor(32_000);
  await expect(page.locator('#overlay-title')).toHaveText(/CPU WINS|YOU WIN!/);
  const scores = await page.locator('#score-you, #score-cpu').allTextContents();
  expect(Math.max(...scores.map(Number))).toBe(7);
  const record = await page.locator('#record').textContent();
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#score-you, #score-cpu')).toHaveText(['0', '0']);
  await page.reload();
  await expect(page.locator('#record')).toHaveText(record);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('retro:neon-pong:stats:v1')).matches)).toBe(1);
});

test('Grass Snake eats bugs, collides with its tail, and keeps its device record', async ({ page, isMobile }) => {
  // The first two food placements land on consecutive cells ahead of the snake.
  await page.addInitScript(() => { Math.random = () => 0.52; });
  await page.goto('/minigame/grass-snake/index.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const start = page.locator('#start');
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();
  // Advance three cells before turning, so the terminal run lasts over one second.
  await page.clock.runFor(580);
  await expect(page.locator('#bugs')).toHaveText('2');

  for (const [direction, key] of [['up', 'ArrowUp'], ['left', 'ArrowLeft'], ['down', 'ArrowDown']]) {
    if (isMobile) await page.locator(`[data-dir="${direction}"]`).tap();
    else await page.keyboard.press(key);
    await page.clock.runFor(184);
  }
  await expect(page.locator('#overlay-title')).toHaveText('TAIL TANGLE!');
  await expect(page.locator('#overlay-copy')).toContainText('ate 2 bugs');
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('retro:grass-snake:device:v1')));
  expect(record).toMatchObject({ runs: 1, bugs: 2 });
  expect(record.bestSeconds).toBeGreaterThan(0);
  const best = await page.locator('#best').textContent();
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#bugs')).toHaveText('0');
  await page.reload();
  await expect(page.locator('#best')).toHaveText(best);
});

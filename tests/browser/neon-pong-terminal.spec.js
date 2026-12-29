const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await page.clock.install();
});

test('Neon Pong records a rally and a completed match, then rematches', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => { Math.random = () => 0.75; });
  await page.goto('/minigame/neon-pong/index.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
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

  for (let elapsed = 0; elapsed < 90_000 && !await page.locator('#overlay').isVisible(); elapsed += 5000) {
    await page.clock.runFor(5000);
  }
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

const { test, expect } = require('./fixtures');

test('Rink Putt fits mobile, rotates fallback play area and restores scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', {
      configurable: true, value: () => Promise.reject(new Error('Fullscreen unavailable'))
    });
  });
  await page.goto('/minigame/hockey_shooter/index.html');
  const stage = page.locator('#rink-stage');
  const canvas = page.locator('#game');
  const enter = page.locator('#rink-play-mode');
  const exit = page.locator('#rink-exit-mode');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await enter.click();
  await expect(stage).toHaveClass(/is-playing/);
  await expect(exit).toBeVisible();
  await expect.poll(async () => Math.abs((await stage.boundingBox()).y)).toBeLessThan(3);
  const box = await canvas.boundingBox();
  expect(box.height).toBeGreaterThan(box.width);
  expect(box.x).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width).toBeLessThanOrEqual(391);
  expect(await canvas.evaluate(el => getComputedStyle(el).touchAction)).toBe('none');
  const puck = await page.evaluate(() => ({ x: state.puck.x, y: state.puck.y, strokes }));
  const x = box.x + box.width * (1 - puck.y / 560);
  const y = box.y + box.height * puck.x / 980;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect.poll(() => page.evaluate(() => state.aiming)).toBe(true);
  await page.mouse.move(x, y - 25);
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => strokes)).toBe(puck.strokes + 1);
  await page.setViewportSize({ width: 740, height: 390 });
  await expect.poll(async () => { const b = await canvas.boundingBox(); return b.width > b.height; }).toBe(true);
  await exit.click();
  await expect(stage).not.toHaveClass(/is-playing/);
  await expect(enter).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.body).overflowY)).not.toBe('hidden');
});

test('Rink Putt arena scoreboard and touch-sized controls reflect original game state', async ({page}) => {
  await page.setViewportSize({width: 390,height: 740});
  await page.goto('/minigame/hockey_shooter/index.html');
  await expect(page.locator('#rink-level')).toHaveText('01 / 10');
  await expect(page.locator('#rink-strokes')).toHaveText('0');
  await page.locator('#btnWrist').click();
  await expect(page.locator('#btnWrist')).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(() => state.shotMode)).toBe('wrist');
  await page.locator('#rink-next').click();
  await expect(page.locator('#rink-level')).toHaveText('02 / 10');
  await page.locator('#rink-reset').click();
  await expect(page.locator('#btnPass')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#rink-strokes')).toHaveText('0');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

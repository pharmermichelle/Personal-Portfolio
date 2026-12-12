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
  for (const id of ['btnPass', 'btnWrist', 'btnSlap', 'btnClear']) {
    await expect(page.locator('#' + id)).toBeVisible();
  }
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

test('native fullscreen requests landscape and restores keyboard focus and ad placement', async ({ page }) => {
  await page.addInitScript(() => {
    let fullscreenElement = null;
    Object.defineProperty(document, 'fullscreenElement', { get: () => fullscreenElement });
    Element.prototype.requestFullscreen = async function () {
      fullscreenElement = this;
      document.dispatchEvent(new Event('fullscreenchange'));
    };
    document.exitFullscreen = async () => {
      fullscreenElement = null;
      document.dispatchEvent(new Event('fullscreenchange'));
    };
    window.orientationRequests = [];
    screen.orientation.lock = async value => window.orientationRequests.push(value);
    screen.orientation.unlock = () => window.orientationRequests.push('unlock');
  });
  await page.goto('/minigame/hockey_shooter/index.html');
  const enter = page.locator('#rink-play-mode');
  const exit = page.locator('#rink-exit-mode');
  const ad = page.getByRole('region', { name: 'Advertisement' });
  expect(await ad.evaluate(el => !el.closest('#rink-stage'))).toBe(true);
  await enter.press('Enter');
  await expect(exit).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.orientationRequests)).toEqual(['landscape']);
  await page.keyboard.press('4');
  await expect(page.locator('#btnWrist')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('n');
  await expect(page.locator('#rink-level')).toHaveText('02 / 10');
  await page.keyboard.press('r');
  await expect(page.locator('#rink-strokes')).toHaveText('0');
  await page.keyboard.press('Escape');
  await expect(enter).toBeFocused();
  await expect(enter).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => window.orientationRequests)).toEqual(['landscape', 'unlock']);
  expect((await ad.boundingBox()).y).toBeGreaterThan((await page.locator('#rink-stage').boundingBox()).y);
});

test('rotated fallback maps a touch drag to an original pass shot', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'A touch-enabled Chromium context is required');
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable'));
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/minigame/hockey_shooter/index.html');
  await page.locator('#rink-play-mode').tap();
  const canvas = page.locator('#game');
  await expect.poll(async () => {
    const box = await canvas.boundingBox();
    return box.height > box.width;
  }).toBe(true);
  await page.locator('#btnWrist').tap();
  await page.locator('#btnPass').tap();
  await expect(page.locator('#btnPass')).toHaveAttribute('aria-pressed', 'true');
  const before = await page.evaluate(() => [scrollX, scrollY, visualViewport.scale]);
  const point = await canvas.evaluate(el => {
    const box = el.getBoundingClientRect();
    return {
      // Start just beside the rendered puck, inside the larger touch target.
      x: Math.round(box.right - state.puck.y * box.width / el.height - 14),
      y: Math.round(box.top + state.puck.x * box.height / el.width),
    };
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await expect.poll(() => page.evaluate(() => state.aiming)).toBe(true);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#rink-strokes')).toHaveText('0');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: point.x, y: point.y - 25 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#rink-strokes')).toHaveText('1');
  expect(await page.evaluate(() => [scrollX, scrollY, visualViewport.scale])).toEqual(before);
  await page.locator('#rink-exit-mode').tap();
  await expect(page.locator('#rink-play-mode')).toBeFocused();
  await page.locator('#rink-play-mode').tap();
  await page.locator('#rink-exit-mode').tap();
  await expect(page.locator('#rink-play-mode')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#rink-play-mode')).toBeFocused();
});

test('manual landscape can scroll to Play and fit the available browser viewport', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Requires a touch-enabled browser');
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable'));
  });
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/minigame/hockey_shooter/index.html');
  await page.setViewportSize({ width: 740, height: 280 });
  const enter = page.locator('#rink-play-mode');
  await enter.scrollIntoViewIfNeeded();
  await expect(enter).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await enter.tap();
  const stage = page.locator('#rink-stage');
  await expect(stage).toHaveClass(/is-playing/);
  const rink = await page.locator('#game').boundingBox();
  expect(rink.y).toBeGreaterThanOrEqual(0);
  expect(rink.y + rink.height).toBeLessThanOrEqual(281);
  expect(rink.width / rink.height).toBeCloseTo(980 / 560, 2);
  const surface = await page.locator('.rink-surface').boundingBox();
  expect(rink.width).toBeCloseTo(Math.min(surface.width, surface.height * 980 / 560), 0);
  const bench = page.locator('.rink-bench');
  expect(await bench.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await page.locator('#btnSlap').tap();
  await expect(page.locator('#btnSlap')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#btnClear').tap();
  await expect(page.locator('#btnClear')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#rink-exit-mode').tap();
  await expect(enter).toBeFocused();
  await expect(stage).not.toHaveClass(/is-playing/);
});

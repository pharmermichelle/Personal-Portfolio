const { expect, test } = require('./fixtures');

test('Bugged Out maps the first tower spot on a scaled canvas and prevents overlapping waves', async ({ page, isMobile }) => {
  await page.clock.install();
  await page.goto('/minigame/bugged-out/index.html');
  const canvas = page.locator('#gameCanvas');
  const position = await canvas.evaluate(el => ({
    x: el.clientLeft + 150 * el.clientWidth / el.width,
    y: el.clientTop + 100 * el.clientHeight / el.height,
  }));
  if (isMobile) await canvas.tap({ position });
  else await canvas.click({ position });
  expect(await page.evaluate('towers.length')).toBe(1);
  const start = page.getByRole('button', { name: 'Start Wave' });
  await start.click();
  await page.clock.runFor(300);
  await expect(start).toBeHidden();
  expect(await page.evaluate('pendingSpawns')).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await expect(start).toBeVisible();
  expect(await page.evaluate('towers.length')).toBe(1);
  // A reload retries the saved build. Explicit reset is needed for the no-tower loss case.
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#bugged-reset').click();
  await expect(start).toBeVisible();
  expect(await page.evaluate('towers.length')).toBe(0);
  let loss;
  page.once('dialog', async dialog => {
    loss = dialog.message();
    await dialog.accept();
  });
  await start.click();
  await page.clock.runFor(45000);
  expect(loss).toBe('Game Over!');
  await expect(page.locator('#health')).toHaveText('Health: 🍓0/3');
  await expect(page.locator('#bugged-retry')).toBeVisible();
  await page.locator('#bugged-retry').click();
  await expect(start).toBeVisible();
  await expect(page.locator('#health')).toHaveText('Health: 🍓3/3');
});

test('Ferret Life moves with keyboard or touch and opens and closes the upgrade panel', async ({ page, context, isMobile }) => {
  await page.addInitScript(() => {
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...args) {
      if (args.length === 4 && args[0] === -24 && args[1] === -24) {
        const transform = this.getTransform();
        window.ferretPosition = [transform.e, transform.f];
      }
      return drawImage.call(this, img, ...args);
    };
  });
  await page.goto('/minigame/ferret-life/index.html');
  await expect.poll(() => page.evaluate(() => window.ferretPosition)).toBeTruthy();
  const first = await page.evaluate(() => window.ferretPosition[0]);
  if (isMobile) {
    const control = page.getByRole('button', { name: 'Move right' });
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
    await expect.poll(() => page.evaluate(() => window.ferretPosition[0])).toBeGreaterThan(first);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.keyboard.down('ArrowRight');
    await expect.poll(() => page.evaluate(() => window.ferretPosition[0])).toBeGreaterThan(first);
    await page.keyboard.up('ArrowRight');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const upgrades = page.getByRole('button', { name: /Upgrades/ });
  await upgrades.click();
  await expect(upgrades).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: 'Move to Next Room' })).toBeDisabled();
  await upgrades.click();
  await expect(upgrades).toHaveAttribute('aria-expanded', 'false');
});

test('Ferret Life collects the full room goal, deposits it, and enters Dining Room', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    // Control only the frame clock and the normal random item spawns.
    let frameQueue = [];
    window.requestAnimationFrame = callback => frameQueue.push(callback);
    window.advanceFerretFrames = count => {
      for (let frame = 0; frame < count; frame++) {
        const scheduled = frameQueue;
        frameQueue = [];
        scheduled.forEach(callback => callback(performance.now()));
      }
    };
    const random = Math.random;
    let draw = 0;
    Math.random = () => {
      if (!new Error().stack.includes('spawnRandomItem')) return random();
      const item = Math.floor(draw / 3);
      const value = [item < 10 ? 0.1 : item < 15 ? 0.45 : 0.8, 0.18, 0.27][draw % 3];
      draw++;
      return value;
    };
  });
  await page.goto('/minigame/ferret-life/index.html');
  await expect(page.locator('#levelName')).toContainText('Living Room');
  const upgrades = page.getByRole('button', { name: /Upgrades/ });
  const next = page.locator('#moveToNextLevelBtn');
  const activate = button => isMobile ? button.tap() : button.press('Enter');
  for (let deposit = 1; deposit <= 20; deposit++) {
    await page.evaluate(() => window.advanceFerretFrames(380));
    await activate(upgrades);
    await expect(page.locator('#levelGoal')).toContainText(`🍎 ${Math.min(10, deposit)}/10`);
    await expect(page.locator('#levelGoal')).toContainText(`🧶 ${Math.min(5, Math.max(0, deposit - 10))}/5`);
    await expect(page.locator('#levelGoal')).toContainText(`🪙 ${Math.max(0, deposit - 15)}/5`);
    if (deposit < 20) await expect(next).toBeDisabled();
  }
  if (!(await next.isVisible())) await activate(upgrades);
  await expect(next).toBeEnabled();
  await activate(next);
  await page.evaluate(() => window.advanceFerretFrames(2));
  await expect(page.locator('#levelName')).toContainText('Dining Room');
  await expect(page.locator('#levelGoal')).toContainText('🍎 10/10');
});

const {expect}=require('./fixtures');
module.exports=async function clearOpening(page,context,isMobile,width,routePath){
  if (!isMobile) await page.clock.install();
  await page.route('**/minigame/Cut-the-Cheese/game.js*', async route => {
    const response = await route.fetch();
    const original = await response.text();
    const anchor = original.lastIndexOf('})();');
    if (anchor === -1) throw new Error('Cheese scope was not found');
    // Read the normal launcher and grid to aim at an available group.
    const probe = `
      window.advanceCheeseClock = () => {
        const schedule = window.requestAnimationFrame;
        const render = drawBoard;
        try {
          // Skip rendering while advancing the same capped 50ms timer steps.
          window.requestAnimationFrame = () => {};
          drawBoard = () => {};
          for (let frame = 0; frame < 5000 && running; frame++) loop(lastTime + 50);
        } finally {
          window.requestAnimationFrame = schedule;
          drawBoard = render;
        }
      };
      window.cheeseShotSettled = () => !projectile;
      window.openingCheeseTarget = () => {
        const row = Math.max(...grid.map(piece => piece.row));
        const matches = grid.filter(piece => piece.row === row && piece.type === queue[0]);
        const target = matches[Math.floor(matches.length / 2)];
        const point = cellCenter(target.row, target.col);
        return {
          x: (W / 2 + (point.x - W / 2) * (KNIFE_Y - point.y) / (KNIFE_Y + 28 - point.y)) / W,
          y: point.y / H,
        };
      };
    `;
    await route.fulfill({ response, body: original.slice(0, anchor) + probe + original.slice(anchor) });
  });

  await page.goto(routePath);
  if (!isMobile) await page.clock.pauseAt(await page.evaluate(() => Date.now() + 300));
  const press = locator => isMobile ? locator.tap() : locator.click();
  await press(page.locator('#startBtn'));
  const canvas = page.locator('#gameCanvas');
  const touch = isMobile ? await context.newCDPSession(page) : null;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  for (let shot = 0; shot < 3; shot++) {
    const target = await page.evaluate(() => window.openingCheeseTarget());
    const position = await canvas.evaluate((element, { x, y }) => {
      const bounds = element.getBoundingClientRect();
      return { x: x * bounds.width - element.clientLeft, y: y * bounds.height - element.clientTop };
    }, target);
    if (touch) {
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox();
      const point = {
        x: Math.round(box.x + position.x),
        y: Math.round(box.y + position.y),
      };
      const viewport = () => page.evaluate(() => [scrollY, visualViewport.scale]);
      const before = await viewport();
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: point.x + 13, y: point.y + 22 }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      expect(await viewport()).toEqual(before);
      const fire = page.locator('#fireBtn');
      await fire.tap();
      await expect.poll(() => fire.isDisabled()).toBe(true);
      await page.waitForFunction(() => window.cheeseShotSettled());
    } else {
      await canvas.click({ position });
      await page.keyboard.press('Space');
    }
    if (!isMobile) await page.clock.runFor(1250);
  }

  await expect(page.locator('#prepInfo')).toContainText('Level 1 cleared!');
  await expect(page.locator('#startBtn')).toContainText('START LEVEL 2');
};

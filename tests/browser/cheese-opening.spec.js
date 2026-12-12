const { expect, test } = require('./fixtures');

const routePath = '/minigame/Cut-the-Cheese/index.html';

for (const width of [320, 390, 1280]) {
  test(`Cut the Cheese clears its opening board and restores Level 2 at ${width}px`, async ({ page, context, isMobile }) => {
    test.skip(isMobile !== (width < 1280), 'Use touch at phone widths and mouse/keyboard on desktop.');
    await page.setViewportSize({ width, height: 844 });
    test.setTimeout(60_000);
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
    await page.reload();
    await expect(page.locator('#startBtn')).toContainText('START LEVEL 2');
    await press(page.locator('#startBtn'));
    await page.evaluate(() => window.advanceCheeseClock());
    await expect(page.locator('#gameOverTitle')).toHaveText('Time’s up!');
    await press(page.locator('#restartBtn'));
    await expect(page.locator('#startBtn')).toContainText('START LEVEL 2');
  });
}

test('Cut the Cheese finishes Level 200, restores the finale, and keeps tools on replay', async ({ page, isMobile }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    if (!localStorage.getItem('retro-cut-cheese-highest-level-v1')) {
      localStorage.setItem('retro-cut-cheese-highest-level-v1', '200');
      localStorage.setItem('retro-cut-cheese-inventory-v1', JSON.stringify({ knife: 3, board: 2, parm: 1 }));
    }
  });
  await page.route('**/minigame/Cut-the-Cheese/game.js*', async route => {
    const response = await route.fetch();
    const original = await response.text();
    const anchor = original.lastIndexOf('})();');
    if (anchor === -1) throw new Error('Cheese scope was not found');
    const probe = `
      window.prepareFinalCheeseShot = () => {
        // Isolate the last match on the final board, exposing the normal
        // projectile collision, match scoring and completion transition.
        grid = [4,5].map(col => ({ row:0,col,type:"cheddar",id:"final-"+col }));
        queue = Array(5).fill("cheddar");
      };
    `;
    await route.fulfill({ response, body: original.slice(0, anchor) + probe + original.slice(anchor) });
  });
  await page.goto(routePath);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 300));
  const press = locator => isMobile ? locator.tap() : locator.click();
  await expect(page.locator('#startBtn')).toContainText('START LEVEL 200');
  await press(page.locator('#startBtn'));
  await page.evaluate(() => window.prepareFinalCheeseShot());
  await press(page.locator('#fireBtn'));
  await page.clock.runFor(1500);
  await expect(page.locator('#gameOverTitle')).toHaveText('Campaign complete!');
  const completed = await page.evaluate(() => window.CutCheeseBridge.snapshot());
  expect(completed).toMatchObject({ level: 200, campaignComplete: true, inventory: { knife: 3, board: 2, parm: 1 } });
  await page.reload();
  await expect(page.locator('#gameOverTitle')).toHaveText('Campaign complete!');
  await press(page.getByRole('button', { name: /Replay Level 200/ }));
  await expect(page.locator('#startBtn')).toContainText('START LEVEL 200');
  expect(await page.evaluate(() => window.CutCheeseBridge.snapshot())).toMatchObject({ level: 200, campaignComplete: true, inventory: completed.inventory });
  await page.evaluate(() => {
    localStorage.setItem('retro-cut-cheese-highest-level-v1', '201');
    localStorage.removeItem('retro-cut-cheese-complete-v1');
  });
  await page.reload();
  await expect(page.locator('#gameOverTitle')).toHaveText('Campaign complete!');
  expect(await page.evaluate(() => window.CutCheeseBridge.snapshot())).toMatchObject({ level: 200, campaignComplete: true, inventory: completed.inventory });
});

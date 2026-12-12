const { expect, test } = require('./fixtures');

const routePath = '/minigame/Cut-the-Cheese/index.html';

test('Cut the Cheese clears its real opening board and restores Level 2', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await page.clock.install();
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
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 300));
  const press = locator => isMobile ? locator.tap() : locator.click();
  await press(page.locator('#startBtn'));
  const canvas = page.locator('#gameCanvas');
  for (let shot = 0; shot < 3; shot++) {
    const target = await page.evaluate(() => window.openingCheeseTarget());
    const position = await canvas.evaluate((element, { x, y }) => {
      const bounds = element.getBoundingClientRect();
      return { x: x * bounds.width - element.clientLeft, y: y * bounds.height - element.clientTop };
    }, target);
    if (isMobile) await canvas.tap({ position });
    else await canvas.click({ position });
    await press(page.locator('#fireBtn'));
    await page.clock.runFor(1250);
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

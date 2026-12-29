const { expect, test } = require('./fixtures');

const routePath = '/minigame/Cut-the-Cheese/index.html';

for (const width of [320, 390, 1280]) {
  test(`Cut the Cheese clears its opening board and restores Level 2 at ${width}px`, async ({ page, context, isMobile }) => {
    test.skip(isMobile !== (width < 1280), 'Use touch at phone widths and mouse/keyboard on desktop.');
    await page.setViewportSize({ width, height: 844 });
    const press = locator => isMobile ? locator.tap() : locator.click();
    test.setTimeout(60_000);
    await require('./cheese-driver')(page,context,isMobile,width,routePath);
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

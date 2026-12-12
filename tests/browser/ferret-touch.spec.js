const { test, expect } = require('./fixtures');

for (const width of [320, 390]) {
  test(`Ferret board steering and external HUD at ${width}px`, async ({ page, context, isMobile }) => {
    test.skip(!isMobile, 'Uses Chromium touch input.');
    await page.setViewportSize({ width, height: 740 });
    await page.route('**/minigame/ferret-life/main.js*', async route => {
      const response = await route.fetch();
      // Advance real movement deterministically between browser input events.
      const source = (await response.text()).replace('requestAnimationFrame(gameLoop);', '');
      await route.fulfill({ response, body: source + `
        window.advanceFerret = ticks => {
          for (let n = 0; n < ticks; n++) {
            update();
            if (willCollide(player.x, player.y, player.w, player.h)) throw Error("Entered a solid");
          }
          draw();
          return [player.x + player.w / 2, player.y + player.h / 2];
        };
      ` });
    });
    await page.goto('/minigame/ferret-life/index.html');
    const board = page.locator('#gameCanvas');
    const advance = ticks => page.evaluate(n => window.advanceFerret(n), ticks);
    const point = async (x, y) => {
      const rect = await board.boundingBox();
      return { x: rect.x + x * rect.width / 768, y: rect.y + y * rect.height / 512 };
    };
    const tap = async (x, y) => {
      const p = await point(x, y);
      await page.touchscreen.tap(p.x, p.y);
    };
    const layout = async () => {
      expect(await page.evaluate(() => {
        const board = document.querySelector('#gameCanvas').getBoundingClientRect();
        return document.documentElement.scrollWidth <= innerWidth &&
          board.width <= innerWidth && board.height <= innerHeight &&
          ['#levelName', '#roomProgress', '#inventoryDisplay', '#actionFeed', '.ferret-touch-controls', '#upgradeHeader']
            .every(selector => {
              const r = document.querySelector(selector).getBoundingClientRect();
              return r.top >= board.bottom || r.left >= board.right;
            });
      })).toBe(true);
    };
    await board.scrollIntoViewIfNeeded();
    await tap(272, 144); // Apple center beside the plant.
    await advance(180);
    await expect(page.locator('#actionFeed')).toContainText('Picked up');
    await expect(page.locator('#inventoryDisplay')).toContainText('1 / 1 carried');
    await layout();

    // The loveseat blocks a direct walk to the other side.
    await tap(416, 152);
    const arrival = await advance(500);
    expect(Math.abs(arrival[0] - 416)).toBeLessThan(4);
    expect(Math.abs(arrival[1] - 152)).toBeLessThan(4);
    expect(await advance(20)).toEqual(arrival);
    await tap(352, 160); // Inside the loveseat.
    expect(await advance(20)).toEqual(arrival);
    await tap(152, 152);
    await tap(416, 64);
    expect((await advance(140))[1]).toBeLessThan(68);

    const cdp = await context.newCDPSession(page);
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const scroll = await page.evaluate(() => scrollY);
    await touch('touchStart', await point(416, 64));
    await touch('touchMove', await point(600, 100));
    const dragged = await advance(25);
    expect(dragged[0]).toBeGreaterThan(430);
    await touch('touchEnd');
    expect(await advance(40)).toEqual(dragged);
    expect(await page.evaluate(() => scrollY)).toBe(scroll);

    await tap(640, 64);
    await page.keyboard.down('ArrowLeft');
    const left = await advance(10);
    await page.keyboard.up('ArrowLeft');
    expect(left[0]).toBeLessThan(dragged[0]);
    expect(await advance(20)).toEqual(left);
    await tap(640, 64);
    const arrow = await page.locator('[data-move=ArrowDown]').boundingBox();
    await touch('touchStart', { x: arrow.x + 24, y: arrow.y + 24 });
    const down = await advance(10);
    await touch('touchEnd');
    expect(down[1]).toBeGreaterThan(left[1]);
    expect(await advance(20)).toEqual(down);
    await page.setViewportSize({ width: 740, height: width });
    await layout();
    await page.locator('#upgradeHeader').tap();
    await layout();
    await page.keyboard.press('Escape');
    await expect(page.locator('#upgradePanel')).toBeHidden();
  });
}

const { expect, test } = require('./fixtures');

const route = '/minigame/brick-blitz/index.html';

for (const width of [320, 390, 1280]) {
  test(`Brick Blitz steering and terminal states at ${width}px`, async ({ page, context, isMobile }) => {
    test.skip(isMobile !== (width < 1280), 'Match phone widths with touch and desktop with keyboard and mouse.');
    await page.setViewportSize({ width, height: 800 });
    await page.route('**' + route, async request => {
      const response = await request.fetch();
      const html = await response.text();
      const anchor = '})();\n</script>';
      await request.fulfill({ response, body: html.replace(anchor, `
        window.brickCheck = {
          paddle: () => paddleX,
          prepareBounce() {
            serveDelay = 0;
            Object.assign(ball, { x: paddleX, y: PADDLE_TOP - BALL - PADDLE_GRACE - 1, vx: 0, vy: 240 });
          },
          ballVelocity: () => ball.vy,
          miss() {
            serveDelay = 0;
            Object.assign(ball, { x: 20, y: H + BALL, vx: 0, vy: 120 });
          },
          lastBrick() {
            const brick = bricks[0];
            for (const other of bricks.slice(1)) other.hp = 0;
            brick.hp = 1;
            serveDelay = 0;
            Object.assign(ball, { x: brick.x + brick.w / 2, y: brick.y + brick.h + BALL + 1, vx: 0, vy: -240 });
          },
        };
        ${anchor}`) });
    });
    await page.clock.install();
    await page.goto(route);
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
    const action = page.locator('#main-button');
    const canvas = page.locator('#field');
    const paddle = () => page.evaluate(() => brickCheck.paddle());
    await action.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    if (isMobile) {
      const cdp = await context.newCDPSession(page);
      const point = (x, y) => [{ x: Math.round(box.x + box.width * x), y: Math.round(box.y + box.height * y) }];
      const before = await page.evaluate(() => [scrollX, scrollY, visualViewport.scale]);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(0.5, 0.55) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(0.75, 0.35) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.clock.runFor(40);
      expect(await paddle()).toBeGreaterThan(510);
      const primary = { ...point(0.71, 0.55)[0], id: 1 };
      const secondary = { ...point(0.18, 0.45)[0], id: 2 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [primary] });
      await page.clock.runFor(40);
      const primaryPosition = await paddle();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [primary, secondary] });
      await page.clock.runFor(40);
      expect(await paddle()).toBe(primaryPosition);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [
        { ...primary, x: point(0.8, 0.55)[0].x }, secondary,
      ] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
      await page.clock.runFor(40);
      expect(await paddle()).toBe(primaryPosition);

      expect(await page.evaluate(() => [scrollX, scrollY, visualViewport.scale])).toEqual(before);
    } else {
      await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.45);
      await page.clock.runFor(40);
      const mousePosition = await paddle();
      expect(mousePosition).toBeGreaterThan(490);
      await page.keyboard.down('ArrowLeft');
      await page.clock.runFor(100);
      await page.keyboard.up('ArrowLeft');
      expect(await paddle()).toBeLessThan(mousePosition);
    }

    await page.evaluate(() => brickCheck.prepareBounce());
    await page.clock.runFor(40);
    expect(await page.evaluate(() => brickCheck.ballVelocity())).toBeLessThan(0);
    const pause = page.locator('#pause');
    await pause.click();
    await expect(page.locator('#overlay-title')).toHaveText('PAUSED');
    await action.click();
    await expect(page.locator('#overlay')).toBeHidden();
    for (let life = 0; life < 3; life++) {
      await page.evaluate(() => brickCheck.miss());
      await page.clock.runFor(40);
    }
    await expect(page.locator('#overlay-title')).toHaveText('TRY AGAIN');
    await action.click();
    await expect(page.locator('#lives')).toHaveText('♥ ♥ ♥');
    await page.locator('#reset').click();
    await expect(page.locator('#overlay-title')).toHaveText('LEVEL 1 RESET');
    await action.click();
    await page.evaluate(() => brickCheck.lastBrick());
    await page.clock.runFor(40);
    await expect(page.locator('#overlay-title')).toHaveText('LEVEL 1 CLEAR!');
    await expect(page.locator('#score')).toHaveText('10');
    await action.click();
    await expect(page.locator('#level')).toHaveText('2 / 12');
    await page.reload();
    await expect(page.locator('#level')).toHaveText('2 / 12');
  });
}

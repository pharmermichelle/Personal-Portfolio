const { test, expect } = require('./fixtures');

const routePath = '/minigame/grass-snake/index.html';
const key = 'retro:grass-snake:device:v1';

for (const width of [320, 390, 1280]) {
  test(`Grass Snake ranks bugs, replays and saves its best at ${width}px`, async ({ page, context, isMobile }) => {
    test.skip(isMobile !== (width < 1280), 'Run phone widths with touch and desktop width with keyboard.');
    await page.setViewportSize({ width, height: 840 });
    await page.route('**/grass-snake/index.html', async route => {
      const response = await route.fetch();
      const original = await response.text();
      const anchor = original.lastIndexOf('})();');
      const controls = `
        window.snakeTest = {
          tick() { step(); hud(); },
          bug(x, y) { food = { x, y, kind: 0 }; },
          head() { return snake[0]; },
          async time(seconds) { elapsed = seconds * 1000; maybeCheckpoint(); await checkpointTask; }
        };
      `;
      await route.fulfill({ response, body: original.slice(0, anchor) + controls + original.slice(anchor) });
    });
    await page.clock.install();
    await page.goto(routePath);
    await page.evaluate(key => localStorage.setItem(key, JSON.stringify({ bestSeconds: 200, runs: 4, bugs: 51 })), key);
    await page.reload();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
    const start = page.locator('#start');
    const board = page.locator('#board');
    await expect(page.locator('#best')).toHaveText('0');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await page.evaluate(isMobile => {
      window.snakeClaims = [];
      window.retroArcadeSupabaseClient = {
        auth: { getSession: async () => ({ data: { session: isMobile ? null : {
          access_token: 'synthetic-test-token', user: { id: 'qa-snake', is_anonymous: false },
        } } }) },
        functions: { async invoke(_name, { body }) {
          window.snakeClaims.push(body);
          return { data: { attempt_id: 'qa-run', best_seconds: 160, completed_runs: 2,
            awarded_xp: Number(body.action === 'checkpoint') } };
        } },
      };
    }, isMobile);

    const tick = () => page.evaluate(() => snakeTest.tick());
    const cdp = isMobile ? await context.newCDPSession(page) : null;
    const move = async direction => {
      if (!cdp) {
        await page.keyboard.press(`Arrow${direction}`);
      } else {
        await board.scrollIntoViewIfNeeded();
        const box = await board.boundingBox();
        const x = Math.round(box.x + box.width / 2);
        const y = Math.round(box.y + box.height / 2);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{
          x: x - (direction === 'Left' ? 40 : 0),
          y: y + (direction === 'Down' ? 40 : direction === 'Up' ? -40 : 0),
        }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
      await tick();
    };
    const begin = async () => {
      await start.click();
      await expect(page.locator('#overlay')).toBeHidden();
      await expect(page.locator('#bugs')).toHaveText('0');
    };
    const eat = async count => {
      for (let x = 12; x < 12 + count; x++) {
        await page.evaluate(x => snakeTest.bug(x, 12), x);
        await tick();
        await expect(page.locator('#bugs')).toHaveText(String(x - 11));
      }
      await page.evaluate(() => snakeTest.bug(0, 0));
      await expect(page.locator('#bugs')).toHaveText(String(count));
    };
    const collide = async () => {
      for (const direction of ['Down', 'Left', 'Up']) await move(direction);
      await expect(page.locator('#overlay-title')).toHaveText('TAIL TANGLE!');
    };

    await begin();
    await eat(3);
    await page.evaluate(() => snakeTest.time(170));
    await collide();
    await expect(page.locator('#overlay-copy')).toContainText('Score: 3 bugs.');
    await expect(page.locator('#best')).toHaveText('3');
    if (!isMobile) {
      await expect.poll(() => page.evaluate(() => window.snakeClaims.map(({ action, seconds, bugs }) =>
        [action, seconds, bugs]))).toEqual([['start', undefined, undefined], ['checkpoint', 170, 3], ['complete', 170, 3]]);
      await expect(page.locator('#xp')).toHaveText('+1');
    }

    await begin();
    await eat(2);
    await page.evaluate(() => snakeTest.time(190));
    await collide();
    await expect(page.locator('#overlay-copy')).toContainText('Score: 2 bugs.');
    await expect(page.locator('#best')).toHaveText('3');
    await begin();
    const wrapped = await page.evaluate(() => {
      snakeTest.bug(0, 0);
      for (let steps = 0; steps < 13; steps++) snakeTest.tick();
      return snakeTest.head();
    });
    expect(wrapped).toEqual({ x: 0, y: 12 });
    await expect(page.locator('#bugs')).toHaveText('0');
    if (isMobile) {
      // Mix swipe and button input after replay, including a suppressed click.
      const down = page.locator('[data-dir=down]');
      await down.evaluate(button => button.addEventListener('click', event => event.stopImmediatePropagation(),
        { capture: true, once: true }));
      await down.tap();
      await tick();
      expect(await page.evaluate(() => snakeTest.head())).toEqual({ x: 0, y: 13 });
      await expect(page.locator('#bugs')).toHaveText('0');
    }
    await page.reload();
    await expect(page.locator('#best')).toHaveText('3');
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key)).toMatchObject({
      bestSeconds: 200, runs: 6, bugs: 56, bestBugs: 3,
    });
  });
}

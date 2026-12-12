const { expect, test } = require('./fixtures');

const route = '/minigame/brick-blitz/index.html';

async function openBrickBlitz(page) {
  // Install a test-only fixture inside the game's private closure.
  await page.route('**' + route, async request => {
    const response = await request.fetch();
    const html = await response.text();
    const anchor = '})();\n</script>';
    if (!html.includes(anchor)) throw new Error('Brick Blitz fixture anchor is missing');
    await request.fulfill({ response, body: html.replace(anchor, `
      window.brickFixture = {
        paddle: () => paddleX,
        miss() {
          serveDelay = 0;
          Object.assign(ball, { x: 20, y: H + BALL + 1, vx: 0, vy: 120 });
        },
        placeAtFinalBrick() {
          const finalBrick = bricks.find(brick => brick.hp === 1);
          for (const brick of bricks) if (brick !== finalBrick) brick.hp = 0;
          serveDelay = 0;
          Object.assign(ball, { x: finalBrick.x + finalBrick.w / 2, y: finalBrick.y + finalBrick.h + BALL + 1, vx: 0, vy: -240 });
        },
      };
      ${anchor}`) });
  });
  await page.goto(route);
}

test('Brick Blitz resumes without a held steering key after window blur', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Physical keyboard steering is covered in Desktop Chrome');
  await page.clock.install();
  await openBrickBlitz(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
  const action = page.locator('#main-button');
  await action.click();
  await page.keyboard.down('ArrowRight');
  await page.clock.runFor(100);
  const position = await page.evaluate(() => window.brickFixture.paddle());
  expect(position).toBeGreaterThan(350);
  // The browser can lose focus before the page receives the eventual keyup.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.locator('#overlay-title')).toHaveText('PAUSED');
  await action.click();
  await page.clock.runFor(100);
  expect(await page.evaluate(() => window.brickFixture.paddle())).toBe(position);
  await page.keyboard.up('ArrowRight');
});

test('Brick Blitz clears twelve seeded collisions, restores unlocks and replays', async ({ page, isMobile }) => {
  await page.clock.install();
  await openBrickBlitz(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
  const action = page.locator('#main-button');
  const title = page.locator('#overlay-title');
  const press = locator => isMobile ? locator.tap() : locator.click();
  await press(action);
  if (isMobile) {
    await page.getByRole('button', { name: 'Move paddle right, hold to keep moving' }).tap();
    expect(await page.evaluate(() => window.brickFixture.paddle())).toBeGreaterThan(350);
  }

  for (let life = 0; life < 3; life++) {
    await page.evaluate(() => window.brickFixture.miss());
    await page.clock.runFor(40);
  }
  await expect(title).toHaveText('TRY AGAIN');
  await press(action);
  await expect(page.locator('#lives')).toHaveText('♥ ♥ ♥');

  for (let stage = 1; stage <= 12; stage++) {
    await expect(page.locator('#level')).toHaveText(`${stage} / 12`);
    await page.evaluate(() => window.brickFixture.placeAtFinalBrick());
    await page.clock.runFor(40);
    await expect(title).toHaveText(stage === 12 ? 'ALL BRICKS CLEARED!' : `LEVEL ${stage} CLEAR!`);
    await press(action);
    if (stage < 12) await press(action);
  }
  await expect(page.locator('#level')).toHaveText('1 / 12');
  await press(action);
  await expect(page.locator('#score')).toHaveText('0');
  await page.reload();
  await expect(page.locator('#level')).toHaveText('12 / 12');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('retro:brick-blitz:progress:v1'))))
    .toMatchObject({ unlocked: 12, score: 120 });
});

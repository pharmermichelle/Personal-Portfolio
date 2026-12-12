const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await page.clock.install();
});

test('Neon Pong records a rally and a completed match, then rematches', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => { Math.random = () => 0.75; });
  await page.goto('/minigame/neon-pong/index.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const start = page.locator('#start');
  const court = page.locator('#court');
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();

  const bounds = await court.boundingBox();
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = fraction => Math.round(bounds.y + bounds.height * fraction);
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y(0.5) }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y(0.69) }] });
    await page.clock.runFor(2200);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y(0.12) }] });
    await page.clock.runFor(100);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(x, y(0.69));
    await page.clock.runFor(2200);
    await page.mouse.move(x, y(0.12));
  }
  await expect.poll(async () => Number(await page.locator('#record').textContent())).toBeGreaterThan(0);

  for (let elapsed = 0; elapsed < 90_000 && !await page.locator('#overlay').isVisible(); elapsed += 5000) {
    await page.clock.runFor(5000);
  }
  await expect(page.locator('#overlay-title')).toHaveText(/CPU WINS|YOU WIN!/);
  const scores = await page.locator('#score-you, #score-cpu').allTextContents();
  expect(Math.max(...scores.map(Number))).toBe(7);
  const record = await page.locator('#record').textContent();
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#score-you, #score-cpu')).toHaveText(['0', '0']);
  await page.reload();
  await expect(page.locator('#record')).toHaveText(record);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('retro:neon-pong:stats:v1')).matches)).toBe(1);
});

test('Grass Snake eats bugs, collides with its tail, and keeps its device record', async ({ page, isMobile }) => {
  // The first two food placements land on consecutive cells ahead of the snake.
  await page.addInitScript(() => { Math.random = () => 0.52; });
  await page.goto('/minigame/grass-snake/index.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await expect(page.locator('#overlay-copy')).toContainText('Swipe or tap an arrow');
  await expect(page.locator('#overlay-copy')).toContainText('Edges wrap around');
  const start = page.locator('#start');
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();
  // Advance three cells before turning, so the terminal run lasts over one second.
  await page.clock.runFor(580);
  await expect(page.locator('#bugs')).toHaveText('2');

  for (const [direction, key] of [['up', 'ArrowUp'], ['left', 'ArrowLeft'], ['down', 'ArrowDown']]) {
    if (isMobile) await page.locator(`[data-dir="${direction}"]`).tap();
    else await page.keyboard.press(key);
    await page.clock.runFor(184);
  }
  await expect(page.locator('#overlay-title')).toHaveText('TAIL TANGLE!');
  await expect(page.locator('#overlay-copy')).toContainText('ate 2 bugs');
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('retro:grass-snake:device:v1')));
  expect(record).toMatchObject({ runs: 1, bugs: 2 });
  expect(record.bestSeconds).toBeGreaterThan(0);
  const best = await page.locator('#best').textContent();
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#bugs')).toHaveText('0');
  await page.reload();
  await expect(page.locator('#best')).toHaveText(best);
});

async function installRewardFixture(page, gameId) {
  await page.waitForFunction(() => Boolean(window.retroArcadeSupabaseClient));
  await page.evaluate(id => {
    const client = window.retroArcadeSupabaseClient;
    client.auth.getSession = async () => ({
      data: { session: { access_token: 'fixture', user: { id: 'test-player' } } },
    });
    window.qaRewardCalls = [];
    client.functions = {
      async invoke(_name, { body }) {
        if (body.game_id !== id) throw new Error('Unexpected reward game');
        window.qaRewardCalls.push(body);
        return { data: {
          attempt_id: 'qa-attempt',
          awarded_xp: body.action === (id === 'neon-pong' ? 'complete' : 'checkpoint') ? 1 : 0,
          best_seconds: body.seconds || 0,
          completed_runs: 0,
        } };
      },
    };
  }, gameId);
}

test('Neon Pong scores the seventh point and submits the winning result once', async ({ page, isMobile }) => {
  // Seed the final point in the HTML fixture. The normal collision, scoreboard,
  // completion handler and reward client still run in the browser.
  await page.route('**/minigame/neon-pong/index.html', async route => {
    const response = await route.fetch();
    const html = await response.text();
    const setup = 'serve(Math.random()<.5?1:-1);state="running";';
    expect(html).toContain(setup);
    await route.fulfill({ response, body: html.replace(setup, 'yourScore=6;cpuScore=5;ball={x:670,y:20,vx:760,vy:0};serveWait=0;state="running";') });
  });
  await page.goto('/minigame/neon-pong/index.html');
  await installRewardFixture(page, 'neon-pong');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const start = page.locator('#start');
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#score-you')).toHaveText('6');
  await page.clock.runFor(500);
  await expect(page.locator('#overlay-title')).toHaveText('YOU WIN!');
  await expect(page.locator('#score-you')).toHaveText('7');
  await expect(page.locator('#wins')).toHaveText('1');
  await expect(page.locator('#overlay-copy')).toContainText('1 XP banked');
  await page.clock.runFor(1000);
  expect(await page.evaluate(() => window.qaRewardCalls.filter(call => call.action === 'complete')))
    .toEqual([expect.objectContaining({ attempt_id: 'qa-attempt', you: 7, cpu: 5, rally: 0 })]);
});

test('Grass Snake sends one checkpoint for the first XP milestone', async ({ page, isMobile }) => {
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto('/minigame/grass-snake/index.html');
  await installRewardFixture(page, 'grass-snake');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const start = page.locator('#start');
  if (isMobile) await start.tap();
  else await start.click();
  await expect(page.locator('#overlay')).toBeHidden();
  await page.clock.runFor(14_000);
  await expect(page.locator('#reward-status')).toContainText('1 Snake XP banked');
  expect(await page.evaluate(() => window.qaRewardCalls.filter(call => call.action === 'checkpoint')))
    .toEqual([expect.objectContaining({ attempt_id: 'qa-attempt', seconds: 10, bugs: 0 })]);
});

test('Neon Pong registers the CPU terminal point and persists the loss', async ({ page, isMobile }) => {
  await page.route('**/minigame/neon-pong/index.html', async route => {
    const response = await route.fetch();
    const html = await response.text();
    const setup = 'serve(Math.random()<.5?1:-1);state="running";';
    expect(html).toContain(setup);
    await route.fulfill({ response, body: html.replace(setup, 'cpuScore=6;ball={x:12,y:20,vx:-760,vy:0};serveWait=0;state="running";') });
  });
  await page.goto('/minigame/neon-pong/index.html');
  if (isMobile) await page.locator('#start').tap();
  else await page.locator('#start').click();
  await page.clock.runFor(500);
  await expect(page.locator('#overlay-title')).toHaveText('CPU WINS');
  await expect(page.locator('#score-cpu')).toHaveText('7');
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('retro:neon-pong:stats:v1'))))
    .toMatchObject({ matches: 1, wins: 0 });
});

test('Grass Snake swipes upward to collect a bug off its starting row', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Requires a touch profile.');
  // The first bug spawns two cells above the starting head.
  await page.addInitScript(() => { Math.random = () => 0.439; });
  await page.goto('/minigame/grass-snake/index.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.locator('#start').tap();
  await expect(page.locator('#overlay')).toBeHidden();
  const board = page.locator('#board');
  await board.scrollIntoViewIfNeeded();
  const bounds = await board.boundingBox();
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = Math.round(bounds.y + bounds.height / 2);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 65 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.clock.runFor(520);
  await expect(page.locator('#bugs')).toHaveText('1');
});

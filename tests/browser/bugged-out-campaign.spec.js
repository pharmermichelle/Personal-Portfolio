const { test, expect } = require('./fixtures');

const route = '/minigame/bugged-out/index.html';
const key = 'retro-bugged-out-checkpoint-v1';

async function clickSpot(page, x, y) {
  const canvas = page.locator('#gameCanvas');
  const position = await canvas.evaluate((element, { x, y }) => ({
    x: element.clientLeft + x * element.clientWidth / element.width,
    y: element.clientTop + y * element.clientHeight / element.height,
  }), { x, y });
  await canvas.click({ position });
}

test('Bugged Out reaches an unseeded defeat, retries, and earns a wave checkpoint', async ({ page }) => {
  test.setTimeout(90_000);
  const now = Date.now();
  await page.clock.install({time:now});
  await page.clock.pauseAt(now+60000);
  await page.goto(route);
  const start = page.locator('#startWaveBtn');
  page.on('dialog', dialog => dialog.dismiss());

  // With no defenses the real spawned bugs must reach the end of the path.
  await start.click();
  await page.clock.runFor(42_000);
  await expect(page.locator('#garden-result')).toContainText('Garden overrun · Final score 0');
  await page.locator('#bugged-retry').click();
  await expect(start).toBeVisible();
  await expect(page.locator('#wave')).toHaveText('Wave: 1');
  await expect(page.locator('#health')).toContainText('3/3');

  for (const [x, y] of [[150, 100], [300, 300], [500, 250], [650, 100]]) {
    await clickSpot(page, x, y);
  }
  await start.click();
  await page.clock.runFor(42_000);
  await expect(start).toBeVisible();
  await expect(page.locator('#wave')).toHaveText('Wave: 2');
  const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  expect(saved.score).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('#wave')).toHaveText('Wave: 2');
  await expect(page.locator('#score')).toHaveText(`Score: ${saved.score}`);
});

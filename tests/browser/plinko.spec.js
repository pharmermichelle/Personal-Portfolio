const { test, expect } = require('./fixtures');

async function openControlledBoard(page) {
  // Drive real physics at a repeatable launch velocity and frame rate.
  const start = Date.now();
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start + 60_000);
  await page.goto('/minigame/plinko/');
  await page.evaluate(() => { Math.random = () => 0.25; });
}

test('five landings score once each, replay and reload retain best', async ({ page }) => {
  await openControlledBoard(page);
  const board = page.locator('#board');
  let total = 0;
  for (let i = 1; i <= 5; i++) {
    await expect(page.locator('#round')).toHaveText(i + ' / 5');
    await board.click({ position: { x: 5 + i * 38, y: 50 } });
    await expect(board).toHaveAttribute('aria-disabled', 'true');
    await page.locator('#action').dispatchEvent('click');
    await page.clock.runFor(5000);
    await expect(page.locator('.hit')).toHaveCount(1, { timeout: 7000 });
    const points = Number(await page.locator('.hit text').textContent());
    expect([10, 30, 50, 100]).toContain(points);
    total += points;
    await expect(page.locator('#total')).toHaveText(String(total));
    await expect(page.getByRole('status')).toContainText('+' + points);
  }
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.locator('#total')).toHaveText('0');
  await expect(board).toBeEnabled();
  await page.reload();
  await expect(page.locator('#best')).toHaveText(String(total));
});

test('keyboard aim, release and mute', async ({ page }) => {
  await openControlledBoard(page);
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#board').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#ball')).toHaveAttribute('transform', 'translate(187 22)');
  await page.keyboard.press('Space');
  await page.clock.runFor(5000);
  await expect(page.locator('#round')).toHaveText('2 / 5');
  await page.keyboard.press('Enter');
  await page.clock.runFor(5000);
  await expect(page.locator('#round')).toHaveText('3 / 5');
});

test('touch release and rotation during play', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('/minigame/plinko/');
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const board = page.locator('#board');
    await expect(page.locator('#action')).toBeInViewport({ ratio: 1 });
    await board.tap({ position: { x: 6, y: 80 } });
    await expect(page.getByRole('status')).toContainText('Ball in play');
    await page.setViewportSize({ width: 800, height: width });
    await expect(board).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(800);
    await expect(page.locator('.hit')).toHaveCount(1);
  }
});

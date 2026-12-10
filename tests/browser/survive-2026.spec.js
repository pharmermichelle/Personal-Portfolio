const { test, expect } = require('./fixtures');

for (const width of [320, 390]) {
  test(`Survive 2026 allows touch scrolling through help at ${width}px`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Requires a touch profile.');
    await page.setViewportSize({ width, height: 600 });
    await page.goto('/minigame/survive-2026/index.html');
    const start = page.getByRole('button', { name: 'Start Surviving' });
    await expect(start).toBeInViewport({ ratio: 1 });
    await page.locator('#helpBtn').tap();
    const card = page.locator('#helpOverlay .card');
    await expect(card).toBeVisible();
    const bounds = await card.boundingBox();
    const session = await page.context().newCDPSession(page);
    const x = Math.round(bounds.x + bounds.width / 2);
    const y = Math.round(bounds.y + bounds.height - 40);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let offset = 30; offset <= 300; offset += 30) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x, y: y - offset }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => card.evaluate(element => element.scrollTop), { timeout: 2000 }).toBeGreaterThan(0);
    await page.locator('#closeHelpBtn').tap();
    await expect(card).toBeHidden();
    await start.tap();
    await expect(page.locator('#startOverlay')).toBeHidden();
    await expect(page.locator('#timeValue')).not.toHaveText('0.0s');
    await expect(page.locator('#gameCanvas')).toHaveCSS('touch-action', 'none');
  });
}

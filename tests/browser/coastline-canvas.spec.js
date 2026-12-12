const { test, expect } = require('./fixtures');

for (const width of [320, 390, 1280]) {
  test(`Coastline Cruiser keeps the full canvas in the viewport at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile !== (width < 400), 'Use the matching desktop or touch profile.');
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/minigame/coastline-cruiser/cruiser.html');
    const canvas = page.locator('#gameCanvas');
    await expect(canvas).toBeVisible();
    const bounds = await canvas.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    expect(bounds.width).toBeCloseTo(Math.min(width, 800), 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    if (isMobile) await page.getByRole('button', { name: 'Steer left' }).tap();
    else await page.keyboard.press('ArrowLeft');
    await expect.poll(() => page.evaluate(() => car.lane)).toBe(0);
  });
}

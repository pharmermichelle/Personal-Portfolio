const { test, expect } = require('./fixtures');
test('Survive loads and draws a spawned item illustration on demand', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.01;
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (image instanceof HTMLImageElement && image.src.includes('/art-v9/icons/bill.webp')) {
        window.surviveBillDrawn = true;
      }
      return draw.call(this, image, ...args);
    };
  });
  await page.clock.install();
  await page.goto('/minigame/survive-2026/index.html');
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(entry => entry.name.includes('/art-v9/icons/')))).toBe(false);
  const request = page.waitForResponse(response => response.url().endsWith('/art-v9/icons/bill.webp'));
  const start = page.locator('#startBtn');
  if (isMobile) await start.tap();
  else await start.click();
  await page.clock.runFor(1300);
  expect((await request).ok()).toBe(true);
  await page.waitForFunction(() => window.surviveBillDrawn === true);
});

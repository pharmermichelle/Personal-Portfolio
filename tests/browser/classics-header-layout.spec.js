const { test, expect } = require('./fixtures');

test('reserved header fits classic game in guest and account layouts', async ({ page, isMobile }) => {
  for (const width of isMobile ? [320, 390] : [1280]) {
    await page.setViewportSize({ width, height: 850 });
    for (const signedIn of [false, true]) {
      await page.goto('/minigame/retro-classics/index.html?game=simon');
      await page.evaluate(active => {
        if (active) localStorage.setItem('retro-browser-test-session', 'signed-in');
        else localStorage.removeItem('retro-browser-test-session');
      }, signedIn);
      await page.reload();
      const header = page.locator('#retro-arcade-header');
      await expect(header).toHaveAttribute('data-retro-arcade-header-reserved');
      await expect(header.locator(signedIn ? '#logout-button' : '#login-link')).toBeVisible();
      await expect(page.locator('[data-retro-arcade-header-slot]')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.getByRole('button', { name: 'Watch sequence' })).toBeEnabled();
    }
  }
});

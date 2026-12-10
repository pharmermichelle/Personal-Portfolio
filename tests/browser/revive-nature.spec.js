const { test, expect } = require('./fixtures');

test('Revive Nature opens the first-play tour, restores care progress, and reopens help', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/minigame/Revive-nature/revive-index.html');
  const buy = page.getByRole('button', { name: 'Buy & Start' }).first();
  if (isMobile) await buy.tap();
  else await buy.press('Enter');

  const tour = page.locator('.tutorial-step');
  await expect(tour).toHaveText(/step 1 of/i);
  await expect(page.locator('#tutorial-next')).toBeFocused();
  await page.locator('#tutorial-next').click();
  await expect(tour).toHaveText(/step 2 of/i);
  await page.locator('#tutorial-back').click();
  await expect(tour).toHaveText(/step 1 of/i);
  await page.locator('#tutorial-skip').click();

  const plot = page.locator('[data-tile-index="0"]');
  const health = plot.locator('.health-mini span');
  const initialHealth = await health.getAttribute('style');
  if (isMobile) await plot.tap();
  else await plot.press('Enter');
  await page.locator('[data-quick="water"]').click();
  await expect(health).not.toHaveAttribute('style', initialHealth);
  const wateredHealth = await health.getAttribute('style');
  await page.locator('#save-button').click();
  await page.reload();
  await expect(health).toHaveAttribute('style', wateredHealth);
  await expect(tour).toHaveCount(0);
  await page.getByRole('button', { name: 'How to play Revive Nature' }).click();
  await expect(tour).toHaveText(/step 1 of/i);
});

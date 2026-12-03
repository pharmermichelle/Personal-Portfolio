const { expect, test } = require('./fixtures');

test('play the template with its tutorial, shared navigation and restart', async ({ page, isMobile }) => {
  await page.goto('/minigame/_template/index.html');
  await page.getByText('How to play', { exact: true }).click();
  await expect(page.getByText('Start a practice round', { exact: false })).toBeVisible();
  const start = page.getByRole('button', { name: 'Start round' });
  const finish = page.getByRole('button', { name: 'Finish practice round' });
  const restart = page.getByRole('button', { name: 'Restart' });
  await expect(finish).toBeDisabled();
  if (isMobile) await start.tap();
  else await start.press('Enter');
  await expect(finish).toBeFocused();
  if (isMobile) await finish.tap();
  else await finish.press('Enter');
  await expect(page.getByRole('status')).toContainText('Round complete.');
  await restart.click();
  await expect(start).toBeFocused();
  await expect(page.getByRole('navigation', { name: 'Arcade navigation' })).toBeVisible();
});

test('keeps the template entry within the startup budget and exposes readiness', async ({ page, baseURL }) => {
  await page.goto('/minigame/_template/index.html');
  const performanceEntry = await page.evaluate((origin) => {
    const navigation = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource')
      .filter((entry) => new URL(entry.name).origin === origin);
    return {
      bytes: [navigation, ...resources].reduce((sum, entry) => sum + entry.transferSize, 0),
      readiness: performance.getEntriesByName('retro-game-playable', 'mark').length,
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  }, baseURL);
  expect(performanceEntry.readiness).toBe(1);
  expect(performanceEntry.bytes).toBeLessThanOrEqual(1_000_000);
  expect(performanceEntry.overflow).toBe(false);
  await expect(page.getByRole('button', { name: 'Start round' })).toBeEnabled();
});

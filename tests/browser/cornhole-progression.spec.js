const { expect, test } = require('./classics-fixtures');

test('Cornhole shows confirmed records and the next eligible opponent', async ({ page, openClassic }) => {
  await page.addInitScript(() => localStorage.setItem('retro-browser-test-session', 'signed-in'));
  await openClassic('cornhole', [0]);
  await expect(page.locator('[data-progression="daily_best"]')).toHaveText('3 / 5 wins');
  await expect(page.locator('[data-progression="lifetime_best"]')).toHaveText('5 / 5 wins');
  await expect(page.locator('[data-progression="daily_xp"]')).toHaveText('8');
  await expect(page.locator('[data-progression="run_xp"]')).toHaveText('0');
  await expect(page.getByText('Tournament XP total', { exact: true })).toBeVisible();
  await expect(page.getByText('XP today (UTC)', { exact: true })).toBeVisible();
  await expect(page.getByText(/Next unplayed opponent today: Tailgate Tiger/)).toBeVisible();
  await page.getByText('How to Earn XP', { exact: true }).click();
  await expect(page.getByRole('region', { name: 'Account progression' }).getByText(/1 XP per net point/)).toBeVisible();
});

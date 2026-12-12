const { expect, test } = require('./classics-fixtures');

for (const [mode, move] of [['cards', 'Higher'], ['rps', /Paper/]]) {
  test(`${mode} confirms the base, recovers replay XP and keeps the account record`, async ({ page, openClassic }) => {
    await page.addInitScript(() => localStorage.setItem('retro-browser-test-session', 'signed-in'));
    await openClassic(mode, [0]);
    const xpToday = page.locator('[data-progression="daily_xp"]');
    const runXP = page.locator('[data-progression="run_xp"]');
    const bestToday = page.locator('[data-progression="daily_best"]');

    async function play() {
      await page.getByRole('button', { name: 'Start game' }).click();
      for (let turn = 1; turn <= 10; turn++) {
        await page.getByRole('button', { name: move, exact: true }).click();
        await expect(page.locator('#round')).toHaveText(`${turn}/10`);
      }
    }

    await play();
    await expect(xpToday).toHaveText('2');
    await expect(runXP).toHaveText('2');
    await expect(bestToday).toHaveText('4');
    await page.getByRole('button', { name: 'New game' }).click();
    await play();
    await expect(page.locator('#xp-state')).toContainText('XP not confirmed');
    await expect(xpToday).toHaveText('2');
    await page.getByRole('button', { name: 'Check XP' }).click();
    await expect(xpToday).toHaveText('4');
    await expect(bestToday).toHaveText('8');
    await expect(page.locator('#xp-state')).toContainText('New daily record!');
    await page.reload();
    await expect(page.locator('[data-progression="lifetime_best"]')).toHaveText('8');
    await expect(runXP).toHaveText('0');
  });
}

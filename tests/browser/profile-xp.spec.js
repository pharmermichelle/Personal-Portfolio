const { expect, test } = require('./fixtures');

test('profile totals include XP beyond a shorter API page cap', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('retro-browser-test-session', 'signed-in');
    localStorage.setItem('retro-test-ledger-size', '260');
  });
  await page.goto('/retro-player-profile.html');
  await expect(page.locator('#xp-text')).toHaveText('520 XP total');
  await expect(page.locator('#level-up-ledger-status')).toHaveText('Current account level: 4 / 5 target.');
  await expect(page.getByText('Locked · Coming soon', {exact:true})).toHaveCount(4);
  const record = page.getByRole('row').filter({ hasText: 'Heads or Tails' });
  await expect(record.getByRole('cell', { name: /^(XP )?520 XP$/ })).toBeVisible();
});

test('the hub, game header and profile agree on a capped ledger', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('retro-browser-test-session', 'signed-in');
    localStorage.setItem('retro-test-ledger-size', '260');
  });
  await page.goto('/retro-game-hub.html');
  await expect(page.locator('#player-header-xp')).toContainText('520 total XP');

  await page.goto('/minigame/retro-classics/index.html?game=memory');
  await expect(page.locator('#retro-arcade-header').locator('#xp-total')).toHaveText('XP 520');

  await page.goto('/retro-player-profile.html');
  await expect(page.locator('#xp-text')).toHaveText('520 XP total');
});

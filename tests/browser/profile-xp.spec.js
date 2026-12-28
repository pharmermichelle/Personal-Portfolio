const { expect, test } = require('./fixtures');

test('profile totals include XP beyond a shorter API page cap', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('retro-browser-test-session', 'signed-in');
    localStorage.setItem('retro-test-ledger-size', '260');
  });
  await page.goto('/retro-player-profile.html');
  await expect(page.locator('#xp-text')).toHaveText('520 XP total');
  await page.locator('#tour-skip').click();
  await page.locator('.player-numbers a').first().click();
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

test('all 38 ledger IDs retain their own HQ totals across reload and reauthentication', async ({ page }) => {
  const source = require('node:fs').readFileSync('retro-player-profile.js', 'utf8');
  const games = JSON.parse(source.split('const GAMES = ')[1].split(';')[0]);
  expect(new Set(games.map(([,id]) => id)).size).toBe(38);
  const rows = games.map(([,game_id], i) => ({id:String(100+i),game_id,amount:i+1}));
  await page.goto('/retro-player-profile.html');
  await page.evaluate(rows => {
    localStorage.setItem('retro-test-ledger', JSON.stringify(rows));
    localStorage.setItem('retro-browser-test-session', 'signed-in');
  }, rows);
  const verify = async () => {
    await expect(page.locator('#xp-text')).toHaveText('741 XP total');
    await expect(page.locator('#game-records tr')).toHaveCount(38);
    expect(await page.locator('#game-records tr').evaluateAll(list =>
      list.map(row => [row.cells[0].textContent, row.cells[3].textContent])
    )).toEqual(games.map(([title], i) => [title, (i+1)+' XP']));
  };
  await page.reload();
  await verify();
  await page.reload();
  await verify();
  await page.evaluate(() => localStorage.removeItem('retro-browser-test-session'));
  await page.reload();
  await expect(page.locator('#game-records tr')).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('retro-browser-test-session', 'signed-in'));
  await page.reload();
  await verify();
});

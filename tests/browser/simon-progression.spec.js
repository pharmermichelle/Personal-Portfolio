const { expect, test } = require('./classics-fixtures');

async function clearRounds(page, finalRound) {
  for (let round = 1; round <= finalRound; round++) {
    await page.getByRole('button', { name: round === 11 ? 'Continue' : 'Watch sequence', exact: true }).click();
    await expect(page.locator('#status')).toHaveText('Watch carefully.');
    await page.clock.runFor(350 + round * 650);
    const red = page.getByRole('button', { name: 'Red', exact: true });
    await expect(red).toBeEnabled();
    for (let click = 0; click < round; click++) await red.dispatchEvent('click');
    if (round < finalRound) await expect(page.locator('#score')).toHaveText(String(round));
  }
}

test('account XP is confirmed through Continue, retry, reload and sign-out', async ({ page, openClassic }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('retro-simon-fixture-initialized')) {
      localStorage.setItem('retro-browser-test-session', 'signed-in');
      localStorage.setItem('retro-test-simon-drop-response', '11');
      sessionStorage.setItem('retro-simon-fixture-initialized', 'true');
    }
  });
  await page.clock.install();
  await openClassic('simon', [0]);
  const daily = page.locator('[data-progression="daily_xp"]');
  const run = page.locator('[data-progression="run_xp"]');
  await clearRounds(page, 11);
  await expect(page.getByRole('button', { name: 'Retry result' })).toBeVisible();
  await expect(daily).toHaveText('2');
  await expect(page.locator('#score')).toHaveText('10');
  await page.getByRole('button', { name: 'Retry result' }).click();
  await expect(daily).toHaveText('3');
  await expect(run).toHaveText('3');
  await expect(page.locator('[data-progression="lifetime_best"]')).toHaveText('11');
  await expect(page.locator('#retro-arcade-header').locator('#xp-total')).toHaveText('XP 5');

  await page.reload();
  await expect(daily).toHaveText('3');
  await expect(run).toHaveText('0');
  await expect(page.locator('#score')).toHaveText('0');
  await page.goto('/retro-game-hub.html');
  await expect(page.locator('#player-header-xp')).toContainText('5 total XP');
  await page.goto('/retro-player-profile.html');
  await expect(page.locator('#xp-text')).toHaveText('5 XP total');
  await page.goto('/minigame/retro-classics/index.html?game=simon');
  await page.getByRole('button', { name: 'Log Out', exact: true }).click();
  await page.clock.runFor(100);
  await expect(daily).toHaveText('—');
  await expect(page.locator('[data-progression="lifetime_best"]')).toHaveText('—');
});

test('a guest can continue past ten and keeps a local best without account XP', async ({ page, openClassic }) => {
  // Pause before navigation so worker load cannot advance the game between actions.
  const start = Date.now();
  await page.clock.install({time: start});
  await page.clock.pauseAt(start + 60_000);
  await openClassic('simon', [0]);
  await clearRounds(page, 11);
  await expect(page.locator('#score')).toHaveText('11');
  await expect(page.locator('#best')).toHaveText('11');
  await expect(page.locator('[data-progression="daily_xp"]')).toHaveText('—');
  await expect(page.locator('#xp-state')).toContainText('Device records only');
  await page.reload();
  await expect(page.locator('#best')).toHaveText('11');
  await expect(page.locator('#score')).toHaveText('0');
});

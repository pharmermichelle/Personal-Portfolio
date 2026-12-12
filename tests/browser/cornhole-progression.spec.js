const { expect, test } = require('./classics-fixtures');

test('Cornhole shows fixture account records and the next eligible opponent', async ({ page, openClassic }) => {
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

test('Cornhole replays an account checkpoint on an empty device and after reload', async ({ page, openClassic }) => {
  await page.addInitScript(() => {
    localStorage.setItem('retro-browser-test-session', 'signed-in');
    sessionStorage.setItem('retro-test-cornhole-resume', JSON.stringify({
      status: 'ok', run_id: '11111111-1111-4111-8111-111111111111', seq: 1, finished: false,
      history: [{ seq: 1, angle: 0, power: 0.5, result: { player_pts: 3, cpu_pts: 1, points_xp: 2 } }],
      lifetime_holes: 1,
    }));
  });
  await openClassic('cornhole', [0]);
  const resumed = page.getByText('Tournament resumed • 2 XP already banked in this tournament');
  await expect(resumed).toBeVisible();
  await expect(page.locator('.toss-action')).toHaveText('STOP AIM');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(resumed).toBeVisible();
  await expect(page.locator('.toss-action')).toHaveText('STOP AIM');
});

for (const win of [true, false]) {
  test(`Cornhole ${win ? 'wins all five matches' : 'recovers from one loss and ends on the second'} as a guest`, async ({ page, isMobile, openClassic }) => {
    test.setTimeout(120_000);
    await page.clock.install();
    await openClassic('cornhole', [win ? 99 : 0]);
    const press = locator => isMobile ? locator.tap() : locator.click();
    const action = page.locator('.toss-action');

    if (win) {
      for (const lesson of ['aim', 'power', 'map', 'path']) {
        await expect(page.locator('.corn-lesson-demo')).toBeVisible();
        await press(page.getByRole('button', { name: lesson === 'path' ? "Let's play" : 'Next', exact: true }));
      }
      await expect(action).toBeFocused();
      await press(page.getByRole('button', { name: 'How to play' }));
      await expect(page.locator('.corn-lesson-demo')).toBeVisible();
    }
    await press(page.getByRole('button', { name: 'Skip', exact: true }));
    await expect(action).toHaveText('STOP AIM');
    if (win) await expect(page.getByRole('button', { name: 'How to play' })).toBeFocused();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));

    for (let match = 1; match <= (win ? 5 : 2); match++) {
      for (let end = 1; end <= 2; end++) {
        for (let bag = 0; bag < 4; bag++) {
          await expect(action).toHaveText('STOP AIM');
          // Position the clock relative to the actual aim and power sweeps.
          // Normal click/tap handlers still calculate the score and throw.
          await page.evaluate(({ win, bag }) => {
            const period = Math.max(1500, 2900 - corn.wins * 190 - (bag * 113) % 340);
            tossStart = performance.now() - (win ? period / 4 : 0);
          }, { win, bag });
          const checkKeyboard = !isMobile && match === 1 && end === 1 && bag === 0;
          if (checkKeyboard) await page.getByRole('button', { name: 'Stop moving aim marker in the center gold zone' }).press('Enter');
          else await press(action);
          await page.evaluate(({ win, bag }) => {
            const period = Math.max(1350, 2400 - corn.wins * 170 - (bag * 91) % 310);
            tossStart = performance.now() - (win ? period * 0.3622 : 0);
          }, { win, bag });
          if (checkKeyboard) await page.getByRole('button', { name: 'Stop power marker and toss bag' }).press('Space');
          else await press(action);
          await expect(action).toHaveText('Bag in the air…');
          await page.clock.fastForward(850);
          await page.clock.fastForward(600);
          await page.clock.fastForward(850);
        }
        if (end === 1) {
          await expect(page.locator('.corn-progress')).toContainText(win ? 'You gain 12 points' : 'Opponent gains 12 points');
          await page.clock.fastForward(1650);
          await page.clock.fastForward(1650);
        }
      }
      if (match < (win ? 5 : 2)) {
        await expect(page.locator('.corn-progress')).toContainText(win ? 'Final score 24–0' : 'Final score 0–24');
        await press(page.getByRole('button', { name: win ? 'Next opponent' : 'Retry on lower route' }));
        await expect(page.locator('#round')).toHaveText(String(match + 1));
      }
    }

    const result = win ? 'Tournament champion' : 'You have been eliminated';
    await expect(page.locator('.corn-step-marker')).toContainText(result);
    await expect(page.locator('#best')).toHaveText(win ? '5' : '0');
    await page.reload();
    await page.clock.resume();
    await expect(page.locator('.corn-step-marker')).toContainText(result);
    await press(page.getByRole('button', { name: 'New game' }));
    await expect(action).toHaveText('STOP AIM');
    await expect(page.locator('#score')).toHaveText('0');
    await expect(page.locator('#best')).toHaveText(win ? '5' : '0');
  });
}

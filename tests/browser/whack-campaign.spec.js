const { test, expect } = require('./fixtures');

test('Whack-a-Bug explains scoring, completes a round, saves the best and replays', async ({ page, isMobile }) => {
  await page.clock.install();
  await page.goto('/minigame/whackgame.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const activate = control => isMobile ? control.tap() : control.press('Enter');
  const help = page.getByText('Scoring and controls', { exact: true });
  await activate(help);
  await expect(page.locator('.how-to details')).toContainText('legacy bugs are worth three');
  await activate(help);
  await page.evaluate(() => {
    const original = Math.random;
    const firstBug = [0, 0, 0.75];
    Math.random = () => firstBug.length ? firstBug.shift() : original();
  });
  await activate(page.locator('#start-btn'));
  await activate(page.getByRole('button', { name: 'Well 2' }));
  await expect(page.locator('#score')).toHaveText('0');
  await activate(page.getByRole('button', { name: 'Well 1' }));
  await expect(page.locator('#score')).toHaveText('3');
  await activate(page.getByRole('button', { name: 'Well 1' }));
  await expect(page.locator('#score')).toHaveText('3');
  await page.clock.runFor(20_100);
  await expect(page.locator('#whack-result-score')).toHaveText('Final score: 3. Best score: 3.');
  await expect(page.locator('#whack-result-title')).toBeFocused();
  await activate(page.locator('#whack-replay'));
  await expect(page.locator('#whack-result')).toBeHidden();
  await expect(page.locator('#score')).toHaveText('0');
  await page.reload();
  await expect(page.locator('#high-score-value')).toHaveText('3');
  await activate(help);
  await expect(page.locator('.how-to details')).toHaveAttribute('open', '');
});

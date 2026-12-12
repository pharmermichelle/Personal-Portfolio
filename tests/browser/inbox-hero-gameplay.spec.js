const { test, expect } = require('./fixtures');

test('Inbox Hero restores a guest run, reaches game over, and replays', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.clock.install();
  await page.goto('/minigame/inbox-hero.html');

  const message = page.locator('#message-box');
  const score = page.locator('#score');
  const approve = page.getByRole('button', { name: /approve/i });
  const remove = page.getByRole('button', { name: /delete/i });
  const restart = page.getByRole('button', { name: 'Start new run' });
  await expect(message).toContainText('Great job mods!');
  if (isMobile) await approve.tap();
  else await approve.press('Enter');
  await expect(score).toHaveText('Score: 10');

  await page.reload();
  await expect(score).toHaveText('Score: 10');
  await expect(page.locator('#inbox-save-status')).toContainText('Previous run restored');
  for (const remaining of [2, 1, 0]) {
    await expect(message).toContainText('Great job mods!');
    if (isMobile) await remove.tap();
    else await remove.press('Enter');
    await expect(page.locator('#lives')).toHaveText(`Lives: ${'❤️'.repeat(remaining)}${'🤍'.repeat(3 - remaining)}`);
    if (remaining) await page.clock.runFor(4000);
  }
  await expect(page.locator('#game-over')).toContainText('Game Over');
  await page.reload();
  await expect(page.locator('#game-over')).toContainText('Game Over');
  if (isMobile) await restart.tap();
  else await restart.press('Enter');
  await expect(page.locator('#game-over')).toBeEmpty();
  await expect(score).toHaveText('Score: 0');
  await expect(message).toContainText('Great job mods!');
});

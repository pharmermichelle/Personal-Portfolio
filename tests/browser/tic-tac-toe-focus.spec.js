const { test, expect } = require('./fixtures');

test('Tic-Tac-Toe keyboard focus follows legal moves, next board and replay', async ({ page }) => {
  await page.goto('/minigame/retro-classics/index.html?game=ttt');
  const cells = page.locator('#arena .board button');
  const playable = page.locator('#arena .board button:enabled');
  await cells.last().focus();
  for (let board = 1; board <= 5; board++) {
    for (let turn = 0; turn < 5; turn++) {
      await expect(playable.first()).toBeVisible();
      await page.keyboard.press(turn % 2 ? 'Space' : 'Enter');
      if (!await playable.count()) break;
      await expect(page.locator('#arena .board button:enabled:focus')).toHaveCount(1);
    }
    await expect(page.locator('#round')).toHaveText(board + '/5');
    if (board < 5) {
      await expect(page.getByRole('button', { name: 'Next board' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(cells.first()).toBeFocused();
    }
  }
  await expect(page.locator('#reset')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(playable).toHaveCount(9);
});

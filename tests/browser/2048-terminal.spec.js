const { expect, test } = require('./classics-fixtures');

const cases = [
  {
    name: '2048 win',
    board: [1024, 1024, 0, 0, ...Array(12).fill(0)],
    result: '2048 reached!',
    score: '2048',
  },
  {
    name: 'full board with no moves',
    board: [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 0, 4, 2, 4],
    result: 'No moves left.',
    score: '0',
  },
];

for (const { name, board, result, score } of cases) {
  test(`2048 verifies ${name}, locks the board and restarts`, async ({ page, isMobile, openClassic }) => {
    await openClassic('2048', [1]);
    // Start one move from the outcome. Movement, spawning and scoring still run through the UI.
    await page.evaluate(value => { tiles = value; render2048(); }, board);
    const move = 'Left';
    if (isMobile) await page.getByRole('button', { name: move }).tap();
    else await page.keyboard.press(`Arrow${move}`);
    await expect(page.locator('#status')).toContainText(result);
    await expect(page.locator('#score')).toHaveText(score);
    for (const direction of ['Left', 'Right', 'Up', 'Down']) {
      await expect(page.getByRole('button', { name: direction })).toBeDisabled();
    }
    await page.getByRole('button', { name: 'New game' }).click();
    await expect(page.locator('#status')).toHaveText('Ready to play.');
    await expect(page.locator('#score')).toHaveText('0');
    await expect(page.getByRole('button', { name: 'Left' })).toBeEnabled();
    if (score !== '0') {
      await page.reload();
      await expect(page.locator('#best')).toHaveText(score);
    }
  });
}

const { expect, test } = require('./classics-fixtures');

async function activate(button, isMobile) {
  if (isMobile) await button.tap();
  else await button.press('Enter');
}

test('Hangman completes five puzzles with a solved and a lost word, then replays', async ({ page, openClassic, isMobile }) => {
  await openClassic('hangman', [0]);
  await activate(page.locator('#hm-play'), isMobile);
  const advance = () => activate(page.getByRole('button', {name:'Next word'}), isMobile);
  const letter = name => page.getByRole('button', { name, exact: true });
  for (const name of 'PLANET') await activate(letter(name), isMobile);
  await expect(page.locator('#status')).toContainText('Solved!');
  await expect(page.locator('.hm-word')).toHaveText('PLANET');
  await advance();
  for (const [i,name] of [...'JQVWXK'].entries()) {
    await activate(letter(name), isMobile);
    await expect(page.locator('#hm-figure > *')).toHaveCount(i+1);
    await expect(page.locator('#hm-left')).toHaveText(String(5-i));
  }
  await expect(page.locator('#status')).toContainText('Out of guesses.');
  for (const answer of ['ROCKET', 'BAN', 'GARDEN']) {
    await advance();
    for (const name of answer) await activate(letter(name), isMobile);
  }
  await expect(page.locator('#round')).toHaveText('5/5');
  await expect(page.locator('#score')).toHaveText('4');
  await expect(page.locator('#status')).toContainText('Game complete!');
  await activate(page.getByRole('button', { name: 'New game' }), isMobile);
  await expect(page.locator('#round')).toHaveText('0/5');
  await expect(letter('A')).toBeEnabled();
  await expect(page.locator('#hm-left')).toHaveText('6');
  await expect(page.locator('#best')).toHaveText('4');
  await expect(page.locator('#hm-guide')).toBeHidden();
});

test('Minesweeper reaches a loss and a legitimate board clear, then resets', async ({ page, openClassic, isMobile }) => {
  await openClassic('mines', [0]);
  const cells = page.locator('.mines button');
  // With the fixed shuffle and Square 64 safe, mines occupy zero-based cells 1–10.
  await activate(cells.nth(63), isMobile);
  await activate(cells.nth(1), isMobile);
  await expect(page.locator('#status')).toContainText('Mine hit');
  await expect(cells.first()).toBeDisabled();
  const reset = page.getByRole('button', { name: 'New game' });
  await activate(reset, isMobile);
  await activate(cells.nth(63), isMobile);
  for (const index of [0, ...Array.from({ length: 53 }, (_, i) => i + 11)]) {
    if (await cells.nth(index).isEnabled()) await activate(cells.nth(index), isMobile);
  }
  await expect(page.locator('#status')).toContainText('All safe squares cleared!');
  await expect(page.locator('#score')).toHaveText('54');
  await activate(reset, isMobile);
  await expect(cells.nth(63)).toBeEnabled();
});

test('Four in a Row records a five-board loss series and resets the board', async ({ page, openClassic, isMobile }) => {
  await openClassic('four', [0]);
  const col = page.getByRole('button', { name: 'Drop disc in column 7' });
  for (let board = 1; board <= 5; board++) {
    const other = page.getByRole('button', { name: 'Drop disc in column 6' });
    for (let turn = 0; turn < 10; turn++) {
      if (await page.locator('#round').textContent() === `${board}/5`) break;
      await activate(await col.isEnabled() ? col : other, isMobile);
    }
    await expect(page.locator('#round')).toHaveText(`${board}/5`);
    await expect(col).toBeDisabled();
    if (board < 5) await activate(page.getByRole('button', { name: 'Next board' }), isMobile);
  }
  await expect(page.locator('#status')).toContainText('Game complete!');
  await activate(page.getByRole('button', { name: 'New game' }), isMobile);
  await expect(col).toBeEnabled();
});

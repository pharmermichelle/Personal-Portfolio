const { expect, test } = require('./classics-fixtures');

test('Memory Match completes, persists its device best, and restarts', async ({ page, openClassic }) => {
  await openClassic('memory', Array.from({ length: 15 }, (_, index) => 15 - index));
  const cards = page.locator('.memory button');
  await expect(cards).toHaveCount(16);
  for (let index = 0; index < 8; index++) {
    await cards.nth(index).click();
    await cards.nth(index + 8).click();
  }
  await expect(page.locator('#round')).toHaveText('8/8');
  await expect(page.locator('#status')).toContainText('Game complete!');
  await expect(page.locator('#best')).toHaveText('800');
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem('retro-device-scores-v1:memory-match')));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(800);
  expect(Number.isFinite(Date.parse(records[0].at))).toBe(true);
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.locator('#round')).toHaveText('0/8');
  await expect(page.locator('.memory .matched')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#best')).toHaveText('800');
  await page.getByRole('link', { name: 'View device score history for Memory Match' }).click();
  await expect(page.locator('#device-history-game')).toHaveValue('memory-match');
  const row = page.locator('#device-history-rows tr');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('800');
  await expect(row).toContainText('Device player');
  await expect(page.locator('#account-score-game')).toHaveValue('memory-match');
  await page.locator('#account-score-history summary').click();
  await expect(page.locator('#account-score-status')).toContainText('Sign in');
  await expect(page.locator('#account-score-rows tr')).toHaveCount(0);
});

test('2048 merges tiles with desktop keyboard or mobile touch and retains its best', async ({ page, isMobile, openClassic }) => {
  await openClassic('2048', [1]);
  if (isMobile) await page.getByRole('button', { name: 'Left' }).tap();
  else await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.tile2048').first()).toHaveText('4');
  await expect(page.locator('#score')).toHaveText('4');
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.locator('#score')).toHaveText('0');
  await page.reload();
  await expect(page.locator('#best')).toHaveText('4');
});

test('Simon Says increases sequence length and ends on a wrong input', async ({ page, openClassic }) => {
  await page.clock.install();
  await openClassic('simon', [0]);
  const watch = page.getByRole('button', { name: 'Watch sequence' });
  const red = page.getByRole('button', { name: 'Red', exact: true });
  await watch.click();
  await page.clock.runFor(1000);
  await red.click();
  await expect(page.locator('#score')).toHaveText('1');

  await watch.click();
  await page.clock.runFor(1650);
  await red.click();
  await expect(page.locator('#score')).toHaveText('1');
  await red.click();
  await expect(page.locator('#score')).toHaveText('2');

  await watch.click();
  await page.clock.runFor(2300);
  await page.getByRole('button', { name: 'Blue', exact: true }).click();
  await expect(page.locator('#status')).toContainText('Wrong color');
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem('retro-device-scores-v1:simon-says')));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(2);
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.locator('#score')).toHaveText('0');
});

test('Reaction Time rejects an early tap and finishes after five attempts', async ({ page, openClassic }) => {
  await page.clock.install();
  await openClassic('reaction', [0]);
  const start = page.getByRole('button', { name: 'Start attempt' });
  await start.click();
  await page.getByRole('button', { name: 'WAIT…', exact: true }).click();
  await expect(page.locator('#status')).toContainText('Too early!');
  await expect(page.locator('#score')).toHaveText('0');
  for (let attempt = 2; attempt <= 5; attempt++) {
    await start.click();
    await page.clock.runFor(1200);
    await page.getByRole('button', { name: 'TAP NOW!', exact: true }).click();
    await expect(page.locator('#round')).toHaveText(`${attempt}/5`);
  }
  await expect(page.getByRole('button', { name: 'Finished', exact: true })).toBeDisabled();
  await expect(page.locator('#status')).toContainText('Game complete!');
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(start).toBeEnabled();
});

test('Rock Paper Scissors scores a tie and win, then locks a finished match', async ({ page, openClassic }) => {
  await openClassic('rps', [0]);
  const rock = page.getByRole('button', { name: 'Rock' });
  const paper = page.getByRole('button', { name: 'Paper' });
  await rock.click();
  await expect(page.locator('#status')).toContainText('Tie.');
  for (let round = 2; round <= 10; round++) await paper.click();
  await expect(page.locator('#status')).toContainText('Game complete!');
  await expect(page.locator('#score')).toHaveText('9');
  await expect(paper).toBeDisabled();
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(rock).toBeEnabled();
});

test('Minesweeper protects the first reveal and clears flags on replay', async ({ page, openClassic }) => {
  await openClassic('mines', [0]);
  const cells = page.locator('.mines button');
  await expect(cells).toHaveCount(64);
  await cells.nth(27).click();
  await expect(cells.nth(27)).toBeDisabled();
  await expect(cells.nth(27)).not.toContainText('💣');
  await page.getByRole('button', { name: 'Mode: Reveal' }).click();
  await cells.filter({ hasText: '?' }).first().click();
  await expect(page.getByText('Flags: 1/10', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByText('Flags: 0/10', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mode: Reveal' })).toBeVisible();
  await expect(cells.nth(27)).toBeEnabled();
});

test('Word Scramble accepts keyboard submission and permits replay after five rounds', async ({ page, openClassic }) => {
  await openClassic('scramble', [0]);
  const input = page.getByRole('textbox', { name: 'Your unscrambled word' });
  await input.fill('ZZZZZZZZ');
  await input.press('Enter');
  await expect(page.locator('#status')).toContainText('2 guesses left');
  const skip = page.getByRole('button', { name: 'Skip', exact: true });
  for (let index = 0; index < 5; index++) await skip.click();
  await expect(page.locator('#round')).toHaveText('5/5');
  await expect(page.locator('#status')).toContainText('Game complete!');
  await expect(input).toHaveCount(0);
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(input).toBeEnabled();
});

test('Higher or Lower scores a ten-guess run and keeps the record on replay', async ({ page, openClassic }) => {
  await openClassic('cards', [0]);
  const higher = page.getByRole('button', { name: 'Higher', exact: true });
  await higher.click();
  await expect(page.locator('#score')).toHaveText('1');
  for (let round = 2; round <= 10; round++) await higher.click();
  await expect(page.locator('#round')).toHaveText('10/10');
  await expect(higher).toBeDisabled();
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(higher).toBeEnabled();
  await expect(page.locator('#best')).toHaveText('1');
});

test('Tic-Tac-Toe locks a won board and finishes a five-board series', async ({ page, openClassic }) => {
  await openClassic('ttt', [0]);
  const next = page.getByRole('button', { name: 'Next board' });
  for (let number = 1; number <= 5; number++) {
    for (const cell of [7, 8, 9]) {
      await page.getByRole('button', { name: `Cell ${cell}: empty`, exact: true }).click();
    }
    await expect(page.locator('#status')).toContainText('You win!');
    await expect(page.getByRole('button', { name: 'Cell 3: empty', exact: true })).toBeDisabled();
    await expect(page.locator('#round')).toHaveText(`${number}/5`);
    if (number < 5) await next.click();
  }
  await expect(page.locator('#score')).toHaveText('5');
  await expect(next).toHaveCount(0);
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByRole('button', { name: 'Cell 7: empty', exact: true })).toBeEnabled();
});

test('Five Dice Challenge holds dice and scores each category once', async ({ page, openClassic }) => {
  await openClassic('dice', [0]);
  const roll = page.getByRole('button', { name: 'Roll (3 left)', exact: true });
  const chance = page.getByRole('button', { name: /^Chance/ });
  await expect(chance).toBeDisabled();
  await roll.click();
  await page.getByRole('button', { name: 'Die 1: 1', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Die 1: 1, held', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await chance.click();
  for (const category of ['Three of a kind', 'Full house', 'Large straight', 'Five of a kind']) {
    await roll.click();
    await expect(chance).toBeDisabled();
    await page.getByRole('button', { name: new RegExp('^' + category) }).click();
  }
  await expect(page.locator('#score')).toHaveText('60');
  await expect(page.locator('#round')).toHaveText('5/5');
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(roll).toBeEnabled();
});

test('combined profile keeps local device scores distinct from empty verified account history', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('retro-browser-test-session','signed-in');
    localStorage.setItem('retro-device-scores-v1:memory-match',JSON.stringify([{id:'local-only',score:800,at:'2026-12-09T12:00:00Z'}]));
  });
  await page.goto('/retro-player-profile.html?game=memory-match#device-score-history');
  await expect(page.locator('#device-history-game')).toHaveValue('memory-match');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-rows tr')).toContainText('800');
  await expect(page.locator('#account-score-game')).toHaveValue('memory-match');
  await page.locator('#account-score-history summary').click();
  await expect(page.locator('#account-score-status')).toContainText('No verified account scores');
  await expect(page.locator('#account-score-rows tr')).toHaveCount(0);
});

test('standalone device history shows dated runs separately from legacy records', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('coastlineHighScores', JSON.stringify([{initials:'ABC',score:80}]));
    localStorage.setItem('retro-survive-2026-record-v1', JSON.stringify({version:1,score:120,seconds:30}));
    localStorage.setItem('retro-device-scores-v1:coastline-cruiser',JSON.stringify([{id:'cruiser-run',score:50,at:'2026-12-09T12:00:00Z'}]));
  });
  await page.goto('/retro-player-profile.html?game=coastline-cruiser#device-score-history');
  await expect(page.locator('#device-history-game')).toHaveValue('coastline-cruiser');
  await expect(page.locator('#device-history-legacy')).toContainText('80');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-rows tr')).toContainText('50');
  await page.locator('#device-history-game').selectOption('survive-2026');
  await expect(page.locator('#device-history-legacy')).toContainText('120');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(0);
});

test('Snake and Pong device records show the correct game and metric', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('retro:grass-snake:device:v1',JSON.stringify({bestSeconds:92,runs:3,bugs:7}));
    localStorage.setItem('retro:neon-pong:stats:v1',JSON.stringify({wins:1,bestRally:12,matches:2}));
    localStorage.setItem('retro-device-scores-v1:grass-snake',JSON.stringify([{id:'snake-test',score:87,at:'2026-12-09T12:00:00Z'}]));
    localStorage.setItem('retro-device-scores-v1:neon-pong',JSON.stringify([{id:'pong-test',score:11,at:'2026-12-09T12:00:00Z'}]));
  });
  await page.goto('/minigame/grass-snake/index.html');
  await page.getByRole('link',{name:'Device survival records'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('grass-snake');
  await expect(page.locator('#device-history-status')).toContainText('completed survival seconds');
  await expect(page.locator('#device-history-legacy')).toContainText('92');
  await expect(page.locator('#device-history-rows tr')).toContainText('87');
  await page.goto('/minigame/neon-pong/index.html');
  await page.getByRole('link',{name:'Device rally records'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('neon-pong');
  await expect(page.locator('#device-history-status')).toContainText('best rally lengths');
  await expect(page.locator('#device-history-legacy')).toContainText('12');
  await expect(page.locator('#device-history-rows tr')).toContainText('11');
});

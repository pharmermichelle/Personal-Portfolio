const { test, expect } = require('./fixtures');

test('Rink Putt completes ten seeded goal entries, restores strokes and cancels stale advances', async ({ page }) => {
  await page.clock.install();
  await page.goto('/minigame/hockey_shooter/index.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const status = page.locator('#rink-course-status');
  const level = page.locator('#rink-level');
  const help = page.locator('.rink-help summary');
  await help.press('Enter');
  await expect(page.locator('.rink-help')).toHaveAttribute('open', '');
  await expect(page.locator('.rink-help')).toContainText('all ten holes');
  await help.press('Enter');

  for (let hole = 1; hole <= 10; hole++) {
    await expect(level).toHaveText(`${String(hole).padStart(2, '0')} / 10`);
    // Isolate the scoring approach so the real physics loop scores each hole.
    await page.evaluate(() => {
      const goal = LEVELS[levelIndex].goal;
      Object.assign(state.puck, { x: goal.x + 1, y: goal.y + goal.h / 2, vx: 0, vy: 0 });
      strokes = levelIndex + 1;
    });
    await page.clock.runFor(60);
    if (hole < 10) await expect(status).toContainText(`Hole ${hole} completed in ${hole} strokes`);
    if (hole === 1) {
      await page.locator('#rink-reset').click();
      await page.clock.fastForward(1700);
      await expect(level).toHaveText('01 / 10');
      await page.locator('#rink-next').click();
      await page.clock.runFor(40);
    } else await page.clock.fastForward(1700);
  }
  await expect(status).toContainText('Device best total: 55 strokes');
  await expect(level).toHaveText('01 / 10');
  await page.reload();
  await expect(status).toContainText('All 10 holes completed');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('retro-rink-checkpoint-v1')).best))
    .toEqual(Array.from({ length: 10 }, (_, index) => index + 1));
  await expect(page.locator('#rink-strokes')).toHaveText('0');
});

test('Fallen Grid clears all sectors without carrying extra rows into the next clear', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await page.goto('/minigame/Tide-Tetris/index.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.evaluate(() => {
    window.qaCompleted = [];
    window.RetroLevelXP = { begin() {}, complete(level) { window.qaCompleted.push(level); } };
  });
  const instructions = page.locator('details.instructions summary');
  await instructions.press('Space');
  await expect(page.locator('details.instructions')).toHaveAttribute('open', '');
  await expect(page.locator('details.instructions')).toContainText('within each sector');
  await instructions.press('Space');

  async function dropInto(rows) {
    await page.evaluate(rows => {
      board = createMatrix(COLS, ROWS);
      for (let row = ROWS - rows; row < ROWS; row++) {
        board[row] = Array.from({ length: COLS }, (_, col) => col === 0 ? null : { type: 'garbage1', solid: true });
      }
      currentPiece = { x: 0, y: 2, matrix: Array.from({ length: Math.max(1, rows) }, () => [1]), shapeId: 'I' };
    }, rows);
    if (isMobile) await page.locator('#dropBtn').tap();
    else await page.locator('#dropBtn').press('Space');
  }

  // The first sector fills two rows, then four. Its three surplus rows should
  // increase total score without qualifying the next sector for XP.
  await dropInto(2);
  await dropInto(4);
  await dropInto(0);
  expect(await page.evaluate(() => ({ level, completed: window.qaCompleted })))
    .toEqual({ level: 2, completed: [1] });
  await page.evaluate(() => {
    board = createMatrix(COLS, ROWS);
    board[1][0] = { type: 'garbage1', solid: true };
    currentPiece = { x: 0, y: 0, matrix: [[1]], shapeId: 'I' };
    drop();
  });
  await expect(page.locator('#systemStatus')).toContainText('CRITICAL FAILURE');
  await page.locator('#restartBtn').click();
  expect(await page.evaluate(() => ({ level, linesCleared }))).toEqual({ level: 2, linesCleared: 6 });
  for (let sector = 2; sector <= 30; sector++) {
    await dropInto(3);
    expect(await page.evaluate(() => window.qaCompleted.at(-1))).toBe(sector);
  }
  await expect(page.locator('#systemStatus')).toContainText('ALL 30 SECTORS CLEARED');
  expect(await page.evaluate(() => window.qaCompleted)).toEqual(Array.from({ length: 30 }, (_, index) => index + 1));
  await page.reload();
  await expect(page.locator('#systemStatus')).toContainText('ALL 30 SECTORS CLEARED');
  await page.locator('#restartBtn').click();
  await expect(page.locator('#systemStatus')).toContainText('ALL 30 SECTORS CLEARED');
  await instructions.click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#newCampaignBtn').click();
  expect(await page.evaluate(() => ({ level, linesCleared }))).toEqual({ level: 1, linesCleared: 0 });
});

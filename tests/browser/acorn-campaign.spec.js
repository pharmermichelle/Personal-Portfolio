const { expect, test } = require('./fixtures');

test('Acorn Ascent solves all ten branches through the piece controls and can replay', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await page.goto('/minigame/acorn-ascent/');
  const board = page.locator('#gameCanvas');
  const level = page.locator('#level');
  const press = locator => isMobile ? locator.tap() : locator.click();

  for (let branch = 1; branch <= 10; branch++) {
    await expect(level).toHaveText(String(branch));
    // Read the generated solution as a guide. All placements still use the game controls.
    const plan = await page.evaluate(() => {
      const { size, shapes } = levelData();
      return shapes.map(shape => {
        let blocks = normalized(shape.initialBlocks);
        let rotations = 0;
        while (JSON.stringify(blocks) !== JSON.stringify(normalized(shape.solutionBlocks))) {
          if (++rotations === 4) throw new Error('Shape cannot rotate to its solution');
          blocks = rotateBlocks(blocks);
        }
        const { row, col } = shape.target;
        return {
          id: shape.id, rotations,
          x: (col + Math.floor(Math.max(...blocks.map(([, c]) => c)) / 2) + 0.5) / size,
          y: (row + Math.floor(Math.max(...blocks.map(([r]) => r)) / 2) + 0.5) / size,
        };
      });
    });
    for (const piece of plan) {
      await press(page.locator(`.piece-tile[data-shape-id="${piece.id}"]`));
      for (let step = 0; step < piece.rotations; step++) await press(page.locator('#rotate-btn'));
      const position = await board.evaluate((element, piece) => {
        const bounds = element.getBoundingClientRect();
        return { x: bounds.width * piece.x - element.clientLeft, y: bounds.height * piece.y - element.clientTop };
      }, piece);
      if (isMobile) await board.tap({ position });
      else await board.click({ position });
    }
    await expect(page.locator('#acorns')).toHaveText(String(branch));
    await page.clock.fastForward(1300);
    if (branch === 5) await page.reload();
  }

  await expect(page.locator('#final-screen')).toBeVisible();
  await page.reload();
  await expect(page.locator('#final-screen')).toBeVisible();
  await press(page.locator('#play-again-btn'));
  await expect(level).toHaveText('1');
  await expect(page.locator('#acorns')).toHaveText('0');
  await expect(page.locator('#final-screen')).toBeHidden();
});

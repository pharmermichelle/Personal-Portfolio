const { test, expect } = require('./fixtures');

test('draw, undo, keyboard selection and new deal confirmation', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/minigame/solitaire/');
  const stock = page.getByRole('button', { name: /Draw card/ });
  await expect(stock).toHaveAccessibleName('Draw card, 24 left');
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  if (isMobile) await stock.tap();
  else await stock.press('Enter');
  await expect(stock).toHaveAccessibleName('Draw card, 23 left');
  await page.getByRole('button', { name: /of .*, discard/ }).press('Space');
  await expect(page.locator('.selected')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.selected')).toHaveCount(0);
  await page.locator('#undo').click();
  await expect(stock).toHaveAccessibleName('Draw card, 24 left');
  const opening = await page.locator('#table').innerText();
  await stock.click();
  await page.locator('#new').click();
  await page.getByText('Restart this deal').click();
  await expect(page.locator('#undo')).toBeDisabled();
  expect(await page.locator('#table').innerText()).toBe(opening);
  await stock.click();
  await page.locator('#new').click();
  await page.getByText('Keep playing').click();
  await expect(stock).toHaveAccessibleName('Draw card, 23 left');
  await page.locator('#new').click();
  await page.getByText('Deal new cards').click();
  await expect(page.locator('#stats')).toHaveText('0 moves · 0/52');
});

test('complete a controlled deal through the card controls and replay', async ({ page }) => {
  test.setTimeout(90000);
  // Supply a Fisher-Yates sequence that exposes each suit in order.
  await page.addInitScript(() => {
    const order = [];
    for (let n = 1; n <= 7; n++) {
      const start = order.length;
      for (let i = n - 1; i >= 0; i--) order.push(start + i);
    }
    for (let i = 28; i < 52; i++) order.push(i);
    const deck = Array.from({ length: 52 }, (_, i) => i);
    const random = Math.random;
    Math.random = () => {
      if (!document.currentScript?.src.endsWith('/solitaire/rules.js') &&
          !document.currentScript?.src.endsWith('/solitaire/game.js')) return random();
      const i = deck.length - 1;
      if (i < 1) return random();
      const j = deck.indexOf(order.shift());
      deck[j] = deck[i];
      deck.pop();
      return (j + .5) / (i + 1);
    };
  });
  await page.goto('/minigame/solitaire/');
  const piles = page.locator('.pile');
  // Move the three of hearts onto the four of spades, then undo the reveal.
  await page.getByRole('button', { name: '3 of hearts, column 6', exact: true }).click();
  await page.getByRole('button', { name: '4 of spades, column 3', exact: true }).click();
  await expect(page.locator('#stats')).toHaveText('1 move · 0/52');
  await expect(piles.nth(8).locator('button')).toHaveCount(2);
  await expect(piles.nth(11).locator('button')).toHaveAccessibleName('4 of hearts, column 6');
  await page.locator('#undo').click();
  await expect(piles.nth(11).locator('.hidden')).toHaveCount(5);
  await page.locator('#hint').click();
  await expect(page.getByRole('status')).toContainText('A of spades');
  await page.keyboard.press('Escape');
  for (let card = 0; card < 52; card++) {
    if (card >= 28) await piles.nth(0).locator('button').click();
    const source = card < 28 ? 6 + Math.floor((Math.sqrt(8 * card + 1) - 1) / 2) : 1;
    await piles.nth(source).locator('button').last().click();
    await piles.nth(2 + Math.floor(card / 13)).locator('button').click();
  }
  await expect(page.getByRole('status')).toHaveText('You won in 76 moves!');
  await page.locator('#again').click();
  await expect(page.locator('#stats')).toHaveText('0 moves · 0/52');
});

test('draw-three resumes on the public route, undoes a batch and recycles', async ({ page }) => {
  await page.goto('/gamehub/solitaire/');
  await page.locator('#mode').click();
  await page.locator('#switch').click();
  const stock = page.locator('.pile').first().locator('button');
  await expect(stock).toHaveAccessibleName(/three cards, 24 left/);
  await stock.click();
  const board = await page.locator('#table').innerText();
  await page.reload();
  await expect(page.locator('#save-status')).toContainText('Resumed locally');
  expect(await page.locator('#table').innerText()).toBe(board);
  await expect(stock).toHaveAccessibleName(/three cards, 21 left/);
  await page.locator('#undo').click();
  await expect(stock).toHaveAccessibleName(/three cards, 24 left/);
  for (let i = 0; i < 8; i++) await stock.click();
  await expect(stock).toHaveAccessibleName('Recycle discard');
  await stock.click();
  await expect(stock).toHaveAccessibleName(/three cards, 24 left/);
  await page.locator('#mode').click();
  await page.locator('#switch').click();
  await expect(stock).toHaveAccessibleName('Draw card, 24 left');
  expect(await page.evaluate(() => localStorage.getItem('retro.solitaire.deal.v1'))).toBeNull();
});

test('draw-three win generates an accepted replay and a resumed deal never submits', async ({ page }) => {
  const { challenge } = require('../replay-fixture.cjs');
  const deal = challenge('solitaire');
  const stock = deal.opening.piles[0];
  for (let i = 0; i < stock.length; i += 3) [stock[i], stock[i+2]] = [stock[i+2], stock[i]];
  await page.route('**/retro-verified-run.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.verifiedRun = (_, install) => ({
      prepare() { queueMicrotask(() => install(${JSON.stringify(deal)})); },
      begin() {}, finish(actions) { window.submission = actions; }
    });`
  }));
  await page.goto('/minigame/solitaire/');
  await page.locator('#mode').click();
  await page.locator('#switch').click();
  await expect(page.locator('#mode')).toHaveText('Draw 3');
  const play = (end) => page.evaluate(end => {
    const top = n => document.querySelectorAll('.pile')[n].querySelector('button:last-child').click();
    for (let i = 0; i < end; i++) {
      if (i >= 28 && (i - 28) % 3 === 0) top(0);
      top(i < 28 ? 6 + Math.floor((Math.sqrt(8*i+1)-1)/2) : 1);
      top(2 + Math.floor(i/13));
    }
    return window.submission;
  }, end);
  const proof = await play(52);
  const { verify } = await import('../../supabase/functions/retro-rewards/replay.mjs');
  expect(verify('solitaire', deal, proof)).toBe(0);
  await page.locator('#again').click();
  await play(51);
  await page.reload();
  await expect(page.locator('#stats')).toContainText('51/52');
  await page.evaluate(() => {
    const piles = document.querySelectorAll('.pile');
    piles[1].querySelector('button').click();
    piles[5].querySelector('button').click();
  });
  await expect(page.locator('#won')).toBeVisible();
  expect(await page.evaluate(() => window.submission)).toBeUndefined();
});

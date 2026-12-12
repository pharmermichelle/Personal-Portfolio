const { test, expect } = require('./fixtures');

test('Lemon Pound Cake earns upgrades, restores the display, wins and replays', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  if (isMobile) await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.clock.install();
  await page.goto('/minigame/pound_cake/index.html');

  const start = page.locator('#startGameBtn');
  const win = page.locator('#winModal');
  async function activate(control) {
    if (isMobile) await control.tap();
    else await control.press('Enter');
  }

  await activate(start);
  await page.clock.runFor(9000);
  await activate(page.locator('#cake15'));
  await activate(page.locator('#case15'));
  await expect(page.locator('#chanceSummary')).toContainText('37%');

  await page.reload();
  await expect(page.locator('#chanceSummary')).toContainText('37%');
  await expect(page.locator('#cake15')).toBeDisabled();
  await expect(page.locator('#case15')).toBeDisabled();

  await activate(start);
  await page.clock.runFor(45_000);
  for (const id of ['cake50', 'cake100', 'case50', 'case100', 'table15', 'table50', 'table100']) {
    await activate(page.locator(`#${id}`));
  }
  await expect(win).toBeVisible();
  await expect(page.locator('#chanceSummary')).toContainText('100%');

  await page.reload();
  await expect(win).toBeVisible();
  await expect(start).toBeHidden();
  await activate(page.locator('#restartBtn'));
  await expect(win).toBeHidden();
  await expect(page.locator('#chanceSummary')).toContainText('20%');
  await expect(page.locator('#points')).toHaveText('0');
  await activate(start);
  await page.clock.runFor(3500);
  await expect(page.locator('#doubleTakes')).not.toHaveText('0');
});

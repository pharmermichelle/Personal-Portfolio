const { test, expect } = require('./fixtures');

test('Hockey Gear Rush completes its first room and restores the next room', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await page.goto('/minigame/hockey-gear-rush/index.html');
  const next = page.locator('#tutorial-next');
  const activate = control => isMobile ? control.tap() : control.click();
  await expect(next).toBeFocused();
  for (let step = 1; step <= 4; step++) {
    await expect(page.locator('#tutorial-count')).toHaveText(`${step} of 4`);
    await activate(next);
  }
  await expect(page.locator('#tutorial')).toBeHidden();
  const targets = await page.locator('#target-list li span:first-of-type').allTextContents();
  expect(targets.length).toBeGreaterThan(0);
  for (const target of targets) {
    await activate(page.getByRole('button', { name: `Hockey equipment: ${target}`, exact: true }));
  }
  await expect(page.locator('#overlay-heading')).toContainText('Gear Found!');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('retro:gear-rush:locker-progress:v2')));
  expect(saved.unlocked).toBe(2);
  expect(saved.stars['1']).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('#tutorial')).toBeHidden();
  await expect(page.locator('#overlay-kicker')).toContainText('Room 2');
});

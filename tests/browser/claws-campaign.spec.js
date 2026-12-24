const { test, expect } = require('./fixtures');

const routePath = '/minigame/claws-vs-paws/index.html';
const saveKey = 'claws-vs-paws-castle-clash-v1';

test('Claws vs. Paws wins and replays without rewards', async ({ page, isMobile }) => {
  test.setTimeout(60000);
  // Advance the real battle and visual updates using normal-sized simulation steps.
  // The fixture changes neither the generated opponents nor the combat state.
  await page.route('**' + routePath, async route => {
    const response = await route.fetch();
    const html = await response.text();
    const anchor = 'function updateBattle(dt)';
    if (!html.includes(anchor)) throw new Error('Claws battle fixture anchor is missing');
    const driver = `window.playClawsBattle = () => {
      for (let frame = 0; phase === 'battle' && frame < 18000; frame++) {
        updateBattle(1 / 60);
        advanceVisuals(1 / 60);
      }
      return phase;
    };\n`;
    await route.fulfill({ response, body: html.replace(anchor, driver + anchor) });
  });

  await page.goto(routePath);
  const press = target => isMobile ? target.tap() : target.click();
  const snapshot = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  await press(page.getByRole('button', { name: 'Got it!', exact: true }));
  await press(page.getByRole('button', { name: '🐾 Paw-some! Got It', exact: true }));
  await press(page.getByRole('button', { name: 'Close menu', exact: true }));

  await press(page.locator('#startBtn'));
  expect(await page.evaluate(() => window.playClawsBattle())).toBe('prepare');
  const earned = await snapshot();
  expect(earned).toMatchObject({ level: 2, winStreak: 1 });
  expect(earned.coins).toBeGreaterThan(24);

  await page.reload();
  await expect(page.locator('#startBtn')).toContainText('Start level 2');
  if (await page.locator('#drawerBackdrop').isVisible()) await press(page.locator('#closeDrawer'));
  await press(page.locator('#mapBtn'));
  const prior = page.getByRole('button', { name: 'Inspect Level 1 enemy stats' });
  // The desktop jump bar overlaps the prior node at the default viewport.
  if (isMobile) await prior.tap();
  else await prior.press('Enter');
  const guide = page.locator('#overlay:not([hidden]) #modalBtn');
  if (await guide.isVisible()) await press(guide);
  await press(page.locator('#trailPreviewAction'));
  await expect(page.locator('#startBtn')).toContainText('Replay level 1');
  await press(page.locator('#startBtn'));
  if (await page.getByRole('button', { name: /Start anyway/ }).isVisible()) {
    await press(page.getByRole('button', { name: /Start anyway/ }));
  }
  expect(await page.evaluate(() => window.playClawsBattle())).toBe('prepare');
  await expect(page.locator('#modalTitle')).toHaveText('Practice Purr-fected!');
  expect(await snapshot()).toEqual(earned);
});

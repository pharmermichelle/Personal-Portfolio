const { expect, test } = require('./fixtures');

const hub = '/retro-game-hub.html';
const coin = '/minigame/retro-classics/index.html?game=coin';
const brickBlitz = '/minigame/brick-blitz/';

async function signIn(page) {
  await page.goto(hub);
  await page.locator('#auth-open-btn').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Email address', { exact: true }).fill('player@example.test');
  await dialog.locator('#auth-password').fill('fixture-password');
  await dialog.getByRole('button', { name: 'Log In', exact: true }).click();
  await expect(page.locator('#player-header-name')).toHaveText('Test Player');
}

test('browse and search on the current viewport', async ({ page, isMobile }) => {
  await page.goto(hub);
  const browse = page.getByRole('searchbox');
  const filters = page.locator('#filter-disclosure');
  if (isMobile) {
    await expect(filters).not.toHaveAttribute('open', '');
    await filters.locator('summary').click();
  }
  await expect(filters).toHaveAttribute('open', '');
  const chance = filters.getByRole('button', { name: 'Chance', exact: true });
  await chance.click();
  await expect(chance).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name: 'Play Brick Blitz' })).toHaveCount(0);
  await browse.fill('Heads or Tails');
  await expect(page.getByRole('link', { name: 'Play Heads or Tails' })).toHaveCount(1);
  await expect(page.locator('#game-result-count')).toHaveText(/^1 of \d+ games$/);
  await browse.fill('does not match any game');
  await expect(page.getByRole('heading', { name: 'No games match those filters' })).toBeVisible();
  await page.getByRole('button', { name: 'Show all games' }).click();
  await expect(browse).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('launch a game and use the shared navigation and share dialog', async ({ page, baseURL }) => {
  await page.goto(hub);
  const [game] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('link', { name: 'Play Brick Blitz' }).click(),
  ]);
  await expect(game.getByRole('heading', { name: 'Brick Blitz' })).toBeVisible();
  const nav = game.getByRole('navigation', { name: 'Arcade navigation' });
  await expect(nav.getByRole('link', { name: 'Arcade Hub' })).toHaveAttribute('href', `${baseURL}${hub}`);
  await nav.getByRole('button', { name: 'Share' }).click();
  const share = game.getByRole('dialog', { name: 'Share this game' });
  await expect(share.getByLabel('Shareable game link')).toHaveValue(`${baseURL}${brickBlitz}index.html`);
  await share.getByRole('button', { name: 'Close' }).click();
  await expect(share).toBeHidden();
});

test('restore the signed-in session after reload and clear it on logout', async ({ page }) => {
  await signIn(page);
  await expect(page.locator('#player-header-xp')).toHaveText(/2 total XP/);
  await page.reload();
  await expect(page.locator('#player-header-name')).toHaveText('Test Player');
  await page.getByRole('button', { name: 'Log Out', exact: true }).click();
  await expect(page.locator('#auth-open-btn')).toBeVisible();
  await page.reload();
  await expect(page.locator('#player-header-card')).toBeHidden();
  await expect(page.locator('#auth-open-btn')).toBeVisible();
});

test('render a completed round and credit only the XP returned by the server', async ({ page }) => {
  await signIn(page);
  await page.goto(coin);
  const heads = page.getByRole('button', { name: 'Heads', exact: true });
  const round = page.locator('#round');
  const xp = page.locator('#xp-state');
  for (const [message, runXP] of [[/\+2 XP banked!/, '2'], [/No additional XP this game/, '0']]) {
    for (let turn = 1; turn <= 10; turn++) {
      await heads.click();
      await expect(round).toHaveText(`${turn}/10`);
    }
    await expect(page.locator('#status')).toHaveText(/Game complete! Final score: 10/);
    await expect(xp).toHaveText(message);
    await expect(page.locator('[data-progression="daily_best"]')).toHaveText('10');
    await expect(page.locator('[data-progression="lifetime_best"]')).toHaveText('10');
    await expect(page.locator('[data-progression="daily_xp"]')).toHaveText('2');
    await expect(page.locator('[data-progression="run_xp"]')).toHaveText(runXP);
    await expect(xp).toHaveText(/account best: 10\/10/);
    await page.getByRole('button', { name: 'New game' }).click();
  }
  await expect(round).toHaveText('0/10');
  await page.reload();
  await expect(page.locator('#best')).toHaveText('10');
});

test('load account cloud progress and restore the unlocked level on reload', async ({ page }) => {
  await signIn(page);
  await page.goto(brickBlitz);
  for (let visit = 0; visit < 2; visit++) {
    await expect(page.locator('#brick-cloud-status')).toHaveText('Saved to account');
    await expect(page.locator('#level')).toHaveText('4 / 12');
    await expect(page.getByRole('button', { name: /Start level 4/i })).toBeEnabled();
    if (visit === 0) await page.reload();
  }
});

test('choose the device progress and sync it to the account', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => {
    localStorage.setItem('retro:brick-blitz:progress:v1', JSON.stringify({ unlocked: 7, score: 500 }));
  });
  await page.goto(brickBlitz);
  const choice = page.getByRole('dialog', { name: 'Choose Brick Blitz progress' });
  await expect(choice).toContainText('Level 7 unlocked');
  await expect(choice).toContainText('Level 4 unlocked');
  await choice.getByRole('button', { name: 'Use device save (replace account)' }).click();
  await expect(page.locator('#brick-cloud-status')).toHaveText('Saved to account');
  await page.evaluate(() => localStorage.removeItem('retro:brick-blitz:progress:v1'));
  await page.reload();
  await expect(page.locator('#level')).toHaveText('7 / 12');
});

test('restore Whack-a-Bug account scores without replacing a guest score', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => localStorage.setItem('highScore', '17'));
  await page.goto('/minigame/whackgame.html');
  const conflict = page.getByRole('dialog', { name: 'Choose Whack-a-Bug progress' });
  await expect(conflict).toContainText('High score: 17');
  await expect(conflict).toContainText('High score: 23');
  await conflict.getByRole('button', { name: 'Use account save' }).click();
  await expect(page.locator('#high-score-value')).toHaveText('23');
  await expect(page.locator('#whack-save-status')).toHaveText('Saved to account');

  await page.reload();
  await expect(page.locator('#high-score-value')).toHaveText('23');
  await page.getByRole('button', { name: 'Log Out', exact: true }).click();
  await expect(page.locator('#high-score-value')).toHaveText('17');
  await expect(page.locator('#whack-sync-options')).toBeHidden();
});

test('explicitly import a Whack-a-Bug device score and restore the synced copy', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => localStorage.setItem('highScore', '31'));
  await page.goto('/minigame/whackgame.html');
  const conflict = page.getByRole('dialog', { name: 'Choose Whack-a-Bug progress' });
  await conflict.getByRole('button', { name: 'Use device save (replace account)', exact: true }).click();
  await expect(page.locator('#whack-save-status')).toHaveText('Saved to account');
  await page.reload();
  await expect(page.locator('#high-score-value')).toHaveText('31');
  await expect(page.locator('#whack-save-status')).toHaveText('Saved to account');
});

test('favorite games survive reload and can be removed without opening a game', async ({ page }) => {
  await page.goto(hub);
  await page.getByRole('button', { name: 'Add Brick Blitz to favorites', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Remove Brick Blitz from favorites', exact: true })).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await page.getByRole('button', { name: '★ Favorites', exact: true }).click();
  await expect(page.locator('#gallery .game-tile')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Play Brick Blitz', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Remove Brick Blitz from favorites', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No favorite games yet' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('recently opened games appear newest first and can be cleared', async ({ page }) => {
  await page.goto(hub);
  for (const game of ['Brick Blitz','Heads or Tails']) {
    const [opened] = await Promise.all([page.waitForEvent('popup'),page.getByRole('link',{name:'Play '+game,exact:true}).click()]);
    await opened.close();
  }
  await page.getByRole('button',{name:'Recently opened',exact:true}).click();
  await expect(page.locator('#gallery .game-tile h3')).toHaveText(['Heads or Tails','Brick Blitz']);
  await page.reload();
  await page.getByRole('button',{name:'Recently opened',exact:true}).click();
  await expect(page.locator('#gallery .game-tile')).toHaveCount(2);
  await page.getByRole('button',{name:'Clear recent games',exact:true}).click();
  await expect(page.getByRole('heading',{name:'No recently opened games yet'})).toBeVisible();
});

test('daily game spotlight rotates at UTC midnight and selects the correct game', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-09T23:59:00Z'));
  await page.goto(hub);
  const panel=page.locator('#daily-spotlight');
  await expect(panel.getByRole('heading')).toHaveText('Tic-Tac-Toe');
  await expect(panel.getByRole('link')).toHaveAttribute('href','minigame/retro-classics/index.html?game=ttt');
  await expect(panel.locator('#daily-spotlight-date')).toContainText('2026-12-09 UTC');
  await page.clock.setFixedTime(new Date('2026-12-10T00:01:00Z'));
  await page.reload();
  await expect(panel.getByRole('heading')).toHaveText('Brick Blitz');
  await expect(panel.getByRole('link')).toHaveAttribute('href','minigame/brick-blitz/index.html');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('daily spotlight launches the same game route as its catalog tile with a real clock',async ({page})=>{
  await page.goto(hub);
  const panel=page.locator('#daily-spotlight');
  const title=await panel.getByRole('heading').textContent();
  const href=await panel.getByRole('link').getAttribute('href');
  expect(href).toBeTruthy();
  await expect(page.getByRole('link',{name:'Play '+title,exact:true})).toHaveAttribute('href',href);
  const expected=new URL(href,page.url()).href;
  const [opened]=await Promise.all([page.waitForEvent('popup'),panel.getByRole('link').click()]);
  await expect(opened).toHaveURL(expected);
  await expect(opened.locator('body')).toBeVisible();
  await opened.close();
  await page.getByRole('button',{name:'Recently opened',exact:true}).click();
  await expect(page.locator('#gallery .game-tile h3').first()).toHaveText(title);
});


test('spotlight records the displayed launch when the clock crosses UTC midnight before refresh',async ({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-09T23:50:00Z'));
  await page.goto(hub);
  const panel=page.locator('#daily-spotlight'),link=panel.getByRole('link');
  await expect(panel.getByRole('heading')).toHaveText('Tic-Tac-Toe');
  await expect(link).toHaveAttribute('href','minigame/retro-classics/index.html?game=ttt');
  // Change Date without advancing the scheduled timeout; simulate a delayed refresh.
  await page.clock.setFixedTime(new Date('2026-12-10T00:00:01Z'));
  await expect(panel.getByRole('heading')).toHaveText('Tic-Tac-Toe');
  const expected=new URL(await link.getAttribute('href'),page.url()).href;
  const [opened]=await Promise.all([page.waitForEvent('popup'),link.click()]);
  await expect(opened).toHaveURL(expected);
  await opened.close();
  const recent=await page.evaluate(()=>JSON.parse(localStorage.getItem('retro-hub-personal-library-v1')).recent);
  expect(recent[0]).toBe('tic-tac-toe');
  await page.getByRole('button',{name:'Recently opened',exact:true}).click();
  await expect(page.locator('#gallery .game-tile h3').first()).toHaveText('Tic-Tac-Toe');
});

test('library controls preserve keyboard focus and clear history across reloads', async ({ page }, testInfo) => {
  const widths = testInfo.project.name === 'mobile' ? [320, 390] : [1280];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(hub);
    const all = page.getByRole('button', { name: 'All games', exact: true });
    const favorites = page.getByRole('button', { name: '★ Favorites', exact: true });
    const recent = page.getByRole('button', { name: 'Recently opened', exact: true });
    const play = page.getByRole('link', { name: 'Play Brick Blitz', exact: true });
    const add = page.getByRole('button', { name: 'Add Brick Blitz to favorites', exact: true });
    const remove = page.getByRole('button', { name: 'Remove Brick Blitz from favorites', exact: true });
    const clear = page.getByRole('button', { name: 'Clear recent games', exact: true });

    await play.focus();
    await page.keyboard.press('Tab');
    await expect(add).toBeFocused();
    await page.keyboard.press('Space');
    await expect(remove).toBeFocused();
    await expect(remove).toHaveAttribute('aria-pressed', 'true');
    await expect(remove).toHaveCSS('outline-style', 'solid');
    expect(await remove.evaluate(button => button.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);

    await favorites.focus();
    await page.keyboard.press('Enter');
    await expect(favorites).toHaveAttribute('aria-pressed', 'true');
    await remove.focus();
    await page.keyboard.press('Enter');
    await expect(favorites).toBeFocused();

    await all.press('Enter');
    await play.focus();
    const [opened] = await Promise.all([page.waitForEvent('popup'), page.keyboard.press('Enter')]);
    await expect(opened).toHaveURL(/\/minigame\/brick-blitz\/index\.html$/);
    await opened.close();
    await recent.press('Enter');
    await page.keyboard.press('Tab');
    await expect(clear).toBeFocused();
    await page.keyboard.press('Space');
    await expect(recent).toBeFocused();
    await page.reload();
    await recent.press('Enter');
    await expect(page.getByRole('heading', { name: 'No recently opened games yet' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('open spotlight refreshes after midnight without reloading the page', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-09T23:59:30Z') });
  await page.goto(hub);
  const panel = page.locator('#daily-spotlight');
  await expect(panel.getByRole('heading')).toHaveText('Tic-Tac-Toe');
  await page.clock.fastForward(31_000);
  await expect(panel.getByRole('heading')).toHaveText('Brick Blitz');
  await expect(panel.getByRole('link')).toHaveAttribute('href', 'minigame/brick-blitz/index.html');
});

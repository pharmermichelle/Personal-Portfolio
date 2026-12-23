const { test, expect } = require('./fixtures');
const route = '/minigame/neon-dispatch/index.html';

test('dispatch, combo, speed, mistakes, timeout, best and player boundaries', async ({page,isMobile}) => {
  await page.clock.install();
  await page.goto(route);
  await page.clock.pauseAt(new Date(Date.now()+2000));
  const stations = page.locator('.stations button');
  const text = id => page.locator('#'+id);
  const send = async i => {
    if (isMobile) await stations.nth(i).tap();
    else await page.keyboard.press(String(i+1));
  };
  const active = async () => ['●','▲','★'].indexOf(await text('mark').textContent());
  await expect(text('guide')).toBeVisible();
  await text('start').click();
  await expect(text('guide')).toBeHidden();
  for (let n=0;n<11;n++) {
    const i = await active();
    await send(i);
    await send(i);
    await page.clock.runFor(400);
  }
  await expect(text('score')).toHaveText('00650');
  await expect(text('combo')).toHaveText('×10');
  await expect(text('level')).toHaveText('03');
  await send(((await active())+1)%3);
  await expect(text('combo')).toHaveText('×0');
  await page.clock.runFor(400);
  await text('help').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.clock.runFor(4000);
  await expect(text('lives')).toHaveText('♥♥♡');
  await page.keyboard.press('p');
  await page.clock.runFor(2300);
  await expect(text('lives')).toHaveText('♥♡♡');
  await page.clock.runFor(3000);
  await expect(text('start')).toHaveText('Play again');
  await text('restart').click();
  await expect(text('score')).toHaveText('00000');
  await text('sound').click();
  await page.reload();
  await expect(text('best')).toHaveText('00650');
  await expect(text('sound')).toHaveText('Unmute');
  await expect(text('guide')).toBeHidden();
  await page.evaluate(() => window.retroArcadeSupabaseClient.auth.signInWithPassword());
  await expect(text('best')).toHaveText('00000');
  await send(0);
  await expect(text('best')).toHaveText('00010');
  await page.evaluate(() => window.retroArcadeSupabaseClient.auth.signOut());
  await expect(text('best')).toHaveText('00650');
  await expect(text('score')).toHaveText('00000');
});

test('Neon Dispatch opens from the clubhouse directory and fits phones', async ({page,isMobile}) => {
  test.skip(!isMobile);
  await page.goto('/arcade-floor.html');
  await page.locator('#games').click();
  await page.locator('[data-game="neon-dispatch"]').click();
  await page.locator('#play-button').click();
  await expect(page).toHaveURL(new RegExp(route+'$'));
  await page.locator('#skip').tap();
  for (const [width,height] of [[320,700],[360,800],[390,844],[800,360],[844,390]]) {
    await page.setViewportSize({width,height});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll('.stations button')].every(b=>b.offsetHeight>=44 && b.offsetWidth>=44))).toBe(true);
  }
  await page.getByRole('link',{name:'Clubhouse'}).click();
  await expect(page).toHaveURL(/arcade-floor.html$/);
});

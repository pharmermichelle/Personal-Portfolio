const {test,expect}=require('./fixtures');
const path='/minigame/clickgame.html';
const key='retro-wizard-mana-checkpoint-v1';
const seed=(page,patch)=>page.evaluate(({key,patch})=>localStorage.setItem(key,JSON.stringify({
  version:1,coins:0,totalManaCollected:0,golemCount:0,lastManaMilestone:0,
  surgeUntil:0,tomeUntil:0,cooldownUntil:0,...patch
})),{key,patch});

test('Wizard actual clicks, purchased golem and passive mana survive reload',async({page})=>{
  await page.goto(path);
  await page.locator('#click-btn').click();
  await page.reload();
  await expect(page.locator('#coin-count')).toHaveText('1');
  await seed(page,{coins:50,totalManaCollected:50});
  await page.reload();
  await page.locator('#upgrade-btn').click();
  await expect(page.locator('#cps')).toHaveText('1');
  await expect(page.locator('#golem-container img')).toHaveCount(1);
  await expect(page.locator('#upgrade-btn')).toContainText('75 mana');
  await expect.poll(async()=>Number(await page.locator('#coin-count').textContent())).toBeGreaterThan(0);
  const before=Number(await page.locator('#coin-count').textContent());
  await page.reload();
  await expect(page.locator('#cps')).toHaveText('1');
  await expect(page.locator('#golem-container img')).toHaveCount(1);
  await expect.poll(async()=>Number(await page.locator('#coin-count').textContent())).toBeGreaterThanOrEqual(before);
});

test('Wizard paid boost survives reload without extending its expiry',async({page})=>{
  await page.goto(path);
  await seed(page,{coins:200,totalManaCollected:200});
  await page.reload();
  await page.locator('#powerup-btn').click();
  await expect(page.locator('#coin-count')).toHaveText('100');
  const deadline=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).tomeUntil,key);
  await page.reload();
  await expect(page.locator('#powerup-btn')).toBeDisabled();
  await page.locator('#click-btn').click();
  await expect(page.locator('#coin-count')).toHaveText('102');
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).tomeUntil,key)).toBe(deadline);
  await seed(page,{coins:100,totalManaCollected:200,tomeUntil:Date.now()-1000,cooldownUntil:Date.now()+5000});
  await page.reload();
  await expect(page.locator('#powerup-btn')).toContainText('Cooling Down');
  await expect(page.locator('#powerup-btn')).toBeDisabled();
  await seed(page,{coins:100,totalManaCollected:200,tomeUntil:Date.now()-25000,cooldownUntil:Date.now()-15000});
  await page.reload();
  await expect(page.locator('#powerup-btn')).toBeEnabled();
  await page.locator('#click-btn').click();
  await expect(page.locator('#coin-count')).toHaveText('101');
});

test('Wizard milestone cannot be replayed by reloading',async({page})=>{
  await page.goto(path);
  await seed(page,{coins:499,totalManaCollected:499});
  await page.reload();
  await page.locator('#click-btn').click();
  await expect(page.locator('#coin-count')).toHaveText('500');
  await page.reload();
  await page.locator('#click-btn').click();
  await expect(page.locator('#coin-count')).toHaveText('502');
  const state=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  expect(state.lastManaMilestone).toBe(500);
  await seed(page,{...state,surgeUntil:Date.now()-1000});
  await page.reload();
  await page.locator('#click-btn').click();
  await expect(page.locator('#coin-count')).toHaveText('503');
});

test('Wizard restores victory and confirmed Play Again clears checkpoint',async({page})=>{
  await page.goto(path);
  await seed(page,{coins:100,totalManaCollected:10000,golemCount:10,lastManaMilestone:10000});
  await page.reload();
  await expect(page.locator('.victory-msg')).toBeVisible();
  await expect(page.locator('#golem-container img')).toHaveCount(10);
  page.once('dialog',d=>d.dismiss());
  await page.getByRole('button',{name:'Play Again'}).click();
  await expect(page.locator('.victory-msg')).toBeVisible();
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Play Again'}).click();
  await expect(page.locator('#cps')).toHaveText('0');
  await expect(page.locator('.victory-msg')).toHaveCount(0);
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
});

test('Wizard corrupt checkpoint starts fresh; storage failure does not stop gameplay',async({page})=>{
  await page.goto(path);
  await page.evaluate(k=>localStorage.setItem(k,'broken'),key);
  await page.reload();
  await expect(page.locator('#coin-count')).toHaveText('0');
  await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new Error('quota');};});
  await page.locator('#click-btn').click();
  await expect(page.locator('#coin-count')).toHaveText('1');
  await expect(page.locator('#wizard-save-status')).toContainText('Saving unavailable');
});

test('Wizard earns ten golems from an empty forge and starts over after victory', async ({ page }) => {
  test.setTimeout(60_000);
  await page.clock.install();
  await page.goto(path);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const collect = page.locator('#click-btn');
  const upgrade = page.locator('#upgrade-btn');
  for (let click = 0; click < 50; click++) await collect.press('Enter');
  await expect(page.locator('#coin-count')).toHaveText('50');

  for (let count = 1; count <= 10; count++) {
    if (count > 1) {
      const cost = Number((await upgrade.textContent()).match(/Cost: (\d+) mana/)[1]);
      const coins = Number(await page.locator('#coin-count').textContent());
      const cps = Number(await page.locator('#cps').textContent());
      await page.clock.runFor(Math.max(0, Math.ceil((cost - coins) / cps)) * 1000);
    }
    await upgrade.press('Enter');
    await expect(page.locator('#golem-container img')).toHaveCount(count);
  }
  const victory = page.getByRole('heading', { name: /Supreme Wizard/ });
  await expect(victory).toBeVisible();
  await page.reload();
  await expect(victory).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Play Again' }).click();
  await expect(victory).toHaveCount(0);
  await expect(page.locator('#coin-count')).toHaveText('0');
});

const {test,expect}=require('./fixtures');
test('Garden actions and expansion persist across reload',async({page})=>{
 await page.goto('/minigame/community-garden.html');
 await page.getByRole('button',{name:'Approve Message',exact:true}).click();
 await page.getByRole('button',{name:'Resolve Conflict',exact:true}).click();
 await page.getByRole('button',{name:/Spend 10 Points to Expand Garden/}).click();
 await page.reload();
 await expect(page.locator('#map-grid .map-tile')).toHaveCount(16);
 await expect(page.locator('#map-grid .map-tile').first()).toHaveText('🌱');
 await expect(page.locator('#resource-display')).toContainText('0');
 expect(await page.evaluate(()=>growthScore)).toBe(2);
});
test('Ferret restores banked inventory and ignores corrupt checkpoint',async({page})=>{
 await page.goto('/minigame/ferret-life/index.html');
 await page.evaluate(()=>localStorage.setItem('retro-ferret-life-checkpoint-v1',JSON.stringify({version:1,room:1,stash:{apple:10,yarn:5,coin:5},speed:1,capacity:3})));
 await page.reload();
 await expect(page.locator('#levelGoal')).toContainText('0/10');
 await expect(page.locator('#levelGoal')).toContainText('0/5');
 await page.evaluate(()=>localStorage.setItem('retro-ferret-life-checkpoint-v1','invalid'));
 await page.reload();
 await expect(page.locator('#levelGoal')).toContainText('0/10');
});

test('Ferret keeps legacy Living Room deposits eligible for the chapter goal', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('retro-ferret-life-checkpoint-v1',
    JSON.stringify({ version:1, room:0, stash:{ apple:10, yarn:5, coin:5 }, speed:1, capacity:3 })));
  await page.goto('/minigame/ferret-life/index.html');
  await page.locator('#upgradeHeader').click();
  await expect(page.getByRole('button', { name:'Move to Dining Room' })).toBeEnabled();
  await expect(page.locator('#levelGoal')).toContainText('10/10');
});

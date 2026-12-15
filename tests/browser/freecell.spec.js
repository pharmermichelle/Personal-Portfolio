const {test,expect}=require('./fixtures');
for(const width of [320,390,1024])test('FreeCell selection, undo, restart and victory at '+width,async({page,isMobile})=>{
  test.skip(isMobile!==(width<500));
  await page.setViewportSize({width,height:800});
  await page.goto('/minigame/freecell/index.html');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const cells=page.locator('.pile');
  await expect(cells).toHaveCount(16);
  const original=await page.locator('#table').innerText();
  const pick=async i=>{const b=cells.nth(i).locator('button').last();if(isMobile)await b.tap();else await b.click();};
  await pick(8);await pick(0);
  await expect(page.locator('#stats')).toContainText('1 move');
  await page.locator('#undo').click();
  expect(await page.locator('#table').innerText()).toBe(original);
  await pick(9);await pick(1);
  await page.locator('#restart').click();await page.locator('#confirm').click();
  await expect(page.locator('#undo')).toBeDisabled();
  expect(await page.locator('#table').innerText()).toBe(original);
  await page.evaluate(()=>{
    piles=Array.from({length:16},()=>[]);
    for(let i=0;i<4;i++)piles[4+i]=Array.from({length:13},(_,j)=>13*i+j);
    piles[8]=[piles[7].pop()];render('');
  });
  await pick(8);await pick(7);
  await expect(page.locator('#won')).toBeVisible();
  await page.locator('#again').click();
  await expect(page.locator('#stats')).toContainText('0/52');
});

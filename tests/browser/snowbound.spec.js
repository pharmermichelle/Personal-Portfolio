const {test,expect}=require('./fixtures');
test('Snowbound steering, pause, collision, replay',async({page,isMobile})=>{
  // Complete the steering assertions before a random first obstacle can arrive.
  const start=Date.now();
  await page.clock.install({time:start});
  await page.clock.pauseAt(start+60000);
  await page.setViewportSize({width:isMobile?320:960,height:780});
  await page.goto('/minigame/snowbound/index.html');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('#play').click();
  const b=await page.locator('canvas').boundingBox();
  await page.mouse.move(b.x+b.width*.9,b.y+100);
  await page.mouse.down();
  await page.clock.runFor(120);
  expect(await page.evaluate(()=>run.x)).toBeGreaterThan(190);
  await page.mouse.up();
  await page.keyboard.down('ArrowLeft');
  await page.clock.runFor(260);
  expect(await page.evaluate(()=>run.x)).toBeLessThan(180);
  await page.keyboard.up('ArrowLeft');
  await page.locator('#pause').click();
  await expect(page.locator('#play')).toHaveText('Resume');
  await page.evaluate(()=>Object.assign(run.rows[0],{at:run.travel,x:run.x,rock:true}));
  await page.locator('#play').click();
  await page.clock.runFor(50);
  await expect(page.locator('#title')).toHaveText('Rocky landing!');
  await page.locator('#play').click();
  expect(await page.evaluate(()=>!run.over&&run.travel<100)).toBe(true);
});

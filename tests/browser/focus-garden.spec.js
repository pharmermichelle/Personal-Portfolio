const {test,expect}=require('./fixtures');
const route='/minigame/focus-garden/index.html';
const key='focus-garden:device:v1';
const capture=async(page,name)=>{
  if(process.env.GARDEN_SHOTS)await page.screenshot({path:'docs/retro-game-hub/focus-garden/'+name+'.png',scale:'css',fullPage:true});
};
test('Pip learns, saves, undoes, resets and blooms',async({page,isMobile})=>{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  for(const width of isMobile?[320,390,430]:[1200]){
    await page.setViewportSize({width,height:isMobile?width===320?568:844:850});
    await page.goto(route);
    await expect(page.locator('#board button')).toHaveCount(25);
    await capture(page,'first-'+width);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const tile=await page.locator('#board button').first().boundingBox();
    expect(tile.width).toBeGreaterThanOrEqual(44);
    await expect(page.locator('#reset')).toBeInViewport({ratio:1});
  }
  const press=async selector=>isMobile?page.tap(selector):page.click(selector);
  await press('#audio');
  await press('#board button:nth-child(13)');
  await expect(page.locator('#moves')).toContainText('1 step');
  await page.reload();
  await expect(page.locator('#audio')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#message')).toContainText('One compost');
  await press('#reset');
  await press('dialog button:first-of-type');
  await expect(page.locator('#moves')).toContainText('1 step');
  await press('#reset');
  await press('dialog button:last-of-type');
  await expect(page.locator('#moves')).toContainText('0 steps');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('z');
  await press('#hint');
  await expect(page.locator('.suggest')).toHaveCount(0);
  await press('#hint');
  await expect(page.locator('.suggest')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('dialog')).toContainText('Golden bloom');
  if(isMobile)await capture(page,'bloom');
  await press('dialog button:first-of-type');
  await expect(page.locator('#name')).toHaveText('Daisy bend');
  await press('#map');
  await press('.grid button:nth-child(40)');
  if(!isMobile)await capture(page,'lantern');
  await press('#daily');
  await page.reload();
  await expect(page.locator('#name')).toHaveText('Daily garden');
  await press('#map');
  await expect(page.locator('.perfect')).toHaveCount(1);
  expect(errors).toEqual([]);
});
test('invalid trails and unavailable storage remain playable',async({page})=>{
  await page.addInitScript(k=>{
    localStorage.setItem(k,JSON.stringify({current:0,paths:{0:['left']},best:{0:['right']}}));
    Storage.prototype.setItem=()=>{throw Error('quota')};
  },key);
  await page.goto(route);
  await expect(page.locator('#progress')).toHaveText('0/40');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#save')).toHaveText('Session only');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('dialog')).toContainText('Golden bloom');
});
test('a swipe moves once, a tap follows, daily returns to the saved bed',async({page,isMobile})=>{
  await page.goto(route);
  const pip=await page.locator('.pip').boundingBox();
  const x=pip.x+pip.width/2,y=pip.y+pip.height/2;
  if(isMobile){
    const session=await page.context().newCDPSession(page);
    for(const [type,dx] of [['touchStart',0],['touchMove',36],['touchEnd',36]])
      await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y}]});
  }else{
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+40,y);await page.mouse.up();
  }
  await expect(page.locator('#moves')).toContainText('1 step');
  await page.waitForTimeout(200);
  await page.locator('#board button:nth-child(14)').click();
  await expect(page.locator('dialog')).toBeVisible();
  await page.locator('dialog').getByRole('button',{name:'Next bed'}).click();
  await page.keyboard.press('ArrowRight');
  await page.click('#daily');
  await page.reload();
  await page.click('#map');
  await page.locator('.grid button').nth(1).click();
  await expect(page.locator('#moves')).toContainText('1 step');
});
test('late-game trail, tutorial replay and reduced motion',async({page,isMobile})=>{
  await page.goto(route);
  await page.click('#map');
  await page.locator('.grid button').last().click();
  const moves=await page.evaluate(async()=>{
    const {solve,start}=await import('/minigame/focus-garden/engine.mjs');
    const {beds}=await import('/minigame/focus-garden/beds.mjs');
    return solve(start(beds[39].layout));
  });
  for(const [i,d] of moves.entries()){
    await page.keyboard.press('Arrow'+d[0].toUpperCase()+d.slice(1));
    if(i===6&&isMobile)await capture(page,'trail');
  }
  await expect(page.locator('dialog')).toContainText('Moonwalker');
  await page.keyboard.press('Escape');
  await page.click('#help');
  await page.getByRole('button',{name:'Try tutorial'}).click();
  await expect(page.locator('#message')).toContainText('Move Pip');
  expect(await page.locator('.pip svg').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});
test('daily completion survives reload and rotates on a new UTC day',async({page})=>{
  await page.clock.install({time:new Date('2027-01-02T08:00Z')});
  await page.goto(route);
  await page.click('#daily');
  const routeKeys=await page.evaluate(async()=>{
    const {solve,start,transform}=await import('/minigame/focus-garden/engine.mjs');
    const {beds}=await import('/minigame/focus-garden/beds.mjs');
    const day=Math.floor(Date.now()/86400000);
    return solve(start(transform(beds[5+day*13%35].layout,1+Math.floor(day/35)%7)));
  });
  for(const d of routeKeys)await page.keyboard.press('Arrow'+d[0].toUpperCase()+d.slice(1));
  await expect(page.locator('dialog')).toContainText('Golden bloom');
  await page.reload();
  await expect(page.locator('#hint')).toHaveText('Return');
  await page.clock.setFixedTime(new Date('2027-01-03T08:00Z'));
  await page.reload();
  await page.click('#daily');
  await expect(page.locator('#moves')).toContainText('0 steps');
  await page.click('#map');
  await expect(page.locator('dialog')).toContainText('1 daily');
});

const {test,expect}=require('./fixtures');
test('survival cards fit between navigation and ads, pause freezes active time',async({page})=>{
  test.setTimeout(60000);
  await page.route('**/survive-2026/main.js*',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('function update(dt) {',`
      window.advanceRun=seconds=>{
        while(state.running && state.elapsed<seconds) update(1/60);
        draw();
      };
      function update(dt) {`);
    await route.fulfill({response,body});
  });
  for(const [width,height] of [[320,480],[360,640],[390,844],[430,932],[640,320],[844,390]]){
    await page.setViewportSize({width,height});
    await page.goto('/minigame/survive-2026/index.html');
    const snap=async name=>{
      if(width===360 && process.env.CAPTURE && test.info().project.name==='desktop')await page.screenshot({path:'docs/retro-game-hub/midnight/'+name+'.png'});
    };
    const fit=async id=>{
      const button=page.locator(id);
      await expect(button).toBeVisible();
      expect(await button.evaluate(b=>{
        const card=b.closest('.card').getBoundingClientRect();
        const wrap=document.querySelector('#gameWrap').getBoundingClientRect();
        const ad=document.querySelector('[data-arcade-display-ad]').getBoundingClientRect();
        const r=b.getBoundingClientRect();
        return card.top>=Math.max(0,wrap.top) && card.bottom<=Math.min(innerHeight,ad.top,wrap.bottom)
          && r.left>=0 && r.right<=innerWidth && document.elementFromPoint(r.x+5,r.y+15)===b;
      }),id+' '+width).toBe(true);
    };
    await fit('#startBtn');
    await snap('after');
    await page.click('#openHelpBtn');
    await fit('#closeHelpBtn');
    await snap('tutorial');
    await page.click('#closeHelpBtn');
    await page.click('#startBtn');
    const field=await page.locator("#gameCanvas").boundingBox();
    await page.mouse.move(field.x+100,field.y+134);
    await page.mouse.down();
    await page.mouse.move(field.x+160,field.y+145,{steps:5});
    await page.mouse.up();
    await page.evaluate(()=>window.advanceRun(5));
    await snap('gameplay');
    await page.click('#helpBtn');
    await fit('#closeHelpBtn');
    const time=await page.locator('#timeValue').textContent();
    await page.waitForTimeout(180);
    await expect(page.locator('#timeValue')).toHaveText(time);
    await page.click('#closeHelpBtn');
    await page.evaluate(()=>window.advanceRun(600));
    await fit('#restartBtn');
    await snap('results');
    await page.click('#restartBtn');
    await expect(page.locator('#gameOverOverlay')).toBeHidden();
  }
});

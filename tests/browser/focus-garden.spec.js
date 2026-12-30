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
  await expect(page.locator(".grid [aria-current=step]")).toHaveAccessibleName(/Daisy bend, unplayed/);
  await expect(page.locator(".grid button").first()).toHaveAccessibleName(/First light, gold/);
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
    const {beds,dailyBed}=await import('/minigame/focus-garden/beds.mjs');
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
  await expect(page.locator('#message')).toContainText('Move Pip right onto the purple weed for compost');
  expect(await page.locator('.pip svg').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});
test('daily completion survives reload and rotates on a new UTC day',async({page})=>{
  await page.clock.install({time:new Date('2027-01-02T08:00Z')});
  await page.goto(route);
  await page.click('#daily');
  const routeKeys=await page.evaluate(async()=>{
    const {solve,start,transform}=await import('/minigame/focus-garden/engine.mjs');
    const {beds,dailyBed}=await import('/minigame/focus-garden/beds.mjs');
    const day=Math.floor(Date.now()/86400000);
    const {source,symmetry}=dailyBed(day);return solve(start(transform(source,symmetry)));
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

test('legacy par, blocked trail hint, mute and accessible feedback',async({page})=>{
  await page.addInitScript(k=>{
    if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({current:1,paths:{1:['right']},best:{}}));
    window.audioAttempts=0;
    window.AudioContext=class {constructor(){window.audioAttempts++}};
  },key);
  await page.goto(route);
  await expect(page.locator('#moves')).toContainText('Par 6');
  await page.keyboard.press('ArrowRight');
  await page.reload();
  await expect(page.locator('#moves')).toContainText('2 steps · Par 6');
  await expect(page.getByRole('group',{name:/row 2, column 4. 1 compost/})).toBeVisible();
  await expect(page.getByRole('button',{name:/Pip the snail/})).toHaveAccessibleDescription(/down to Soil/);
  await page.click('#map');
  await page.locator('.grid button').first().click();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.click('#hint');
  await expect(page.getByRole('status')).toContainText('Undo 1 step');
  expect(await page.evaluate(()=>window.audioAttempts)).toBe(0);
});

test('a living glade, shell and time of day persist',async({page,isMobile})=>{
  await page.goto(route);
  await page.evaluate(async k=>{
    const {solve,start}=await import('/minigame/focus-garden/engine.mjs');
    const {beds}=await import('/minigame/focus-garden/beds.mjs');
    const best=beds.slice(0,19).map(b=>solve(start(b.layout)));
    localStorage.setItem(k,JSON.stringify({revision:3,current:0,best,days:3,dailyGold:2}));
  },key);
  await page.reload();
  await page.click('#home');
  await expect(page.getByRole('img',{name:/19 flowers, 19 gold/})).toBeVisible();
  await page.click('#shell');
  await page.click('#light');
  await page.reload();
  await page.click('#home');
  await expect(page.locator('#shell')).toHaveText('Shell · Bluebell');
  await expect(page.locator('#light')).toHaveText('Dusk');
  await expect(page.locator('.rotor')).toHaveCSS('animation-name','none');
  if(isMobile)await capture(page,'glade');
  await page.click('#light');
  if(!isMobile)await capture(page,'dusk');
  await page.keyboard.press('Escape');
  if(!isMobile)await expect(page.locator('#home')).toBeFocused();
});

test('a chapter grows from actual solves, with no duplicate blooms',async({page})=>{
  await page.goto(route);
  const {fixture}=await import('../../tools/focus-garden/settlement.mjs');
  const service=fixture();
  const attempts=Array.from({length:10},(_,bed)=>service.issue('synthetic',bed));
  const trails=await page.evaluate(async()=>{
    const {solve,start}=await import('/minigame/focus-garden/engine.mjs');
    const {beds}=await import('/minigame/focus-garden/beds.mjs');
    const trails=[];
    const press=key=>document.dispatchEvent(new KeyboardEvent('keydown',{key}));
    for(let i=0;i<10;i++){
      const trail=solve(start(beds[i].layout));
      trails.push(trail);
      for(const d of trail)press('Arrow'+d[0].toUpperCase()+d.slice(1));
      if(i!==9)document.querySelector('dialog button').click();
    }
    return trails;
  });
  try{
    const receipts=trails.map((trail,i)=>service.settle('synthetic',attempts[i],trail));
    expect(receipts.map(r=>r.xp)).toEqual([0,0,0,0,0,0,0,0,0,2]);
    expect(receipts.flatMap(r=>r.badges).sort()).toEqual(['First Roots','Full Pockets','Golden Hand']);
  }finally{service.db.close()}
  await expect(page.locator('dialog')).toContainText('Seedlings complete');
  await expect(page.locator('dialog')).toContainText('Windmill');
  await page.keyboard.press('Escape');
  await page.click('#home');
  await expect(page.getByRole('img',{name:/10 flowers, 10 gold/})).toBeVisible();
  await expect(page.locator('dialog')).toContainText('Full pockets');
  await page.reload();
  await expect(page.locator('#progress')).toHaveText('10/40');
  await page.click('#reset');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#location')).toContainText('Pip at row');
  await expect(page.locator('#progress')).toHaveText('10/40');
});

test('rev 3 glade upgrades, recovers a corrupt slot and preserves future revisions',async({page})=>{
  await page.goto(route);
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({
    revision:3,paths:{0:['right']},best:{},current:0,night:false,shell:2,days:4
  })),key);
  await page.reload();
  await expect(page.locator('#moves')).toContainText('1 step');
  await page.click('#home');
  await expect(page.locator('#shell')).toHaveText('Shell · Berry');
  await expect(page.locator('#light')).toHaveText('Dusk');
  await page.click('#habitat');
  for(let i=0;i<3;i++)await page.click('#season');
  await page.click('#rain');
  await page.evaluate(k=>localStorage.setItem(k,'{'),key);
  await page.reload();
  await expect(page.locator('#message')).toContainText('Restored');
  await page.click('#home');
  await expect(page.locator('#rain')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#rain')).toContainText('Snow');
  await expect(page.locator('#scene svg')).toHaveAccessibleName(/Winter · Orchard/);
  await expect(page.locator('.shower')).toHaveCSS('animation-name','none');
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({revision:99,newFormat:true})),key);
  await page.reload();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#save')).toHaveText('Session only');
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).revision,key)).toBe(99);
});

test('last unsolved bed brings everyone home, then replay stays open',async({page,isMobile})=>{
  await page.goto(route);
  await page.evaluate(async k=>{
    const {solve,start}=await import('/minigame/focus-garden/engine.mjs');
    const {beds}=await import('/minigame/focus-garden/beds.mjs');
    const best=beds.map(b=>solve(start(b.layout)));
    delete best[0];
    localStorage.setItem(k,JSON.stringify({revision:4,current:0,best,days:5,dailyGold:5,season:2,habitat:1}));
  },key);
  await page.reload();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog')).toContainText('The garden lights up');
  await expect(page.locator('.visitor')).toHaveCount(1);
  await expect(page.locator('.glade')).toHaveAccessibleName(/40 flowers, 40 gold/);
  if(isMobile)await capture(page,'homecoming');
  await page.getByRole('button',{name:'Visit the glade'}).click();
  await expect(page.locator('#note')).toContainText('All five neighbors');
  await page.click('#rain');
  await page.click('#season');
  if(isMobile)await capture(page,'winter');
  await page.reload();
  await page.click('#reset');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog')).toContainText('Golden bloom!');
  await expect(page.getByRole('dialog')).not.toContainText('The garden lights up');
});

test('loaded garden survives disconnect, missing primary and stale tab writes',async({page,context})=>{
  await page.goto(route);
  await context.setOffline(true);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#save')).toHaveText('Saved here');
  await page.evaluate(k=>localStorage.removeItem(k),key);
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator('#message')).toContainText('Restored');
  await expect(page.locator('#moves')).toContainText('1 step');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#progress')).toHaveText('1/40');
  await page.reload();
  await expect(page.locator('#progress')).toHaveText('1/40');
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({revision:99,paths:{}})),key);
  await page.click('#reset');
  await expect(page.locator('#save')).toHaveText('Session only');
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).revision,key)).toBe(99);
});

test('directional hints finish all 40 beds at par and persist both secrets',async({page})=>{
  await page.goto(route);
  const stamps=await page.evaluate(async()=>{
    const {solve,start}=await import('/minigame/focus-garden/engine.mjs');
    const {beds}=await import('/minigame/focus-garden/beds.mjs');
    const stamps=[];
    for(const [i,bed] of beds.entries()){
      for(const direction of solve(start(bed.layout))){
        const hint=document.querySelector('#hint');
        hint.click();
        hint.click();
        const text=document.querySelector('#message').textContent;
        if(!text.startsWith('Try '+direction+' '))throw Error('Bed '+(i+1)+' '+text);
        const key='Arrow'+direction[0].toUpperCase()+direction.slice(1);
        document.dispatchEvent(new KeyboardEvent('keydown',{key}));
      }
      const dialog=document.querySelector('dialog[open]');
      if(i===19&&!dialog.querySelector('.pip-note')?.textContent.includes('Half the garden'))throw Error('Missing halfway note');
      if(dialog.textContent.includes('New journal stamp'))stamps.push(i+1);
      if(i<39)dialog.querySelector('button').click();
    }
    return stamps;
  });
  expect(stamps).toEqual([10,17,24,30,40]);
  await expect(page.locator('dialog')).toContainText('Northern lights');
  await page.reload();
  await page.click('#home');
  await expect(page.locator('#scene svg')).toHaveAccessibleName(/40 flowers, 40 gold/);
  await expect(page.locator('dialog')).toContainText('✓ Full pockets');
  await expect(page.locator('dialog')).toContainText('✓ Moonwalker');
  await page.keyboard.press("Escape");
  await page.click("#map");
  for(const badge of ["First roots","Golden hand","Full pockets","Moonwalker","Homecoming"])
    await expect(page.locator("dialog")).toContainText(badge+" ✓");
});

test('tutorial detours can still bloom and snow returns to rain in spring',async({page})=>{
  await page.goto(route);
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#message')).toContainText('Move right, then turn');
  for(const key of ['Right','Down','Right'])await page.keyboard.press('Arrow'+key);
  await expect(page.locator('dialog')).toContainText('4 steps');
  await page.keyboard.press('Escape');
  await page.click('#home');
  await page.click('#rain');
  for(const season of ['Summer','Autumn','Winter','Spring']){
    await page.click('#season');
    await expect(page.locator('#season')).toHaveText(season);
    await expect(page.locator('#rain')).toContainText(season==='Winter'?'Snow':'Rain');
  }
});

test('reused tiles keep correct directions, focus and mute across reload',async({page})=>{
  await page.goto(route);
  const pip=page.locator('#board .pip');
  await pip.focus();
  await page.keyboard.press('ArrowRight');
  await expect(pip).toBeFocused();
  await expect(page.locator('#board [aria-description]')).toHaveCount(1);
  await expect(page.locator('#board [data-retro-perf-action]')).toHaveCount(1);
  await page.keyboard.press('z');
  await expect(pip).toHaveAccessibleName(/row 3, column 2/);
  await page.click('#audio');
  await page.click('#audio');
  await expect(page.locator('#audio')).toHaveAttribute('aria-pressed','false');
  await page.reload();
  await expect(page.locator('#audio')).toHaveText('Sound off');
  await page.click('#hint');
  await page.click('#hint');
  await expect(page.locator('.suggest svg')).toHaveCSS('animation-name','none');
});

test('clean garden and original entry resume the same trail',async({page})=>{
  const path='/gamehub/focus-garden/?utm_source=facebook&probe=a%2Bb#garden';
  await page.goto(path);
  await expect(page.locator('#board button')).toHaveCount(25);
  for(const selector of ['link[rel=canonical]','meta[property="og:url"]','meta[name="twitter:url"]'])
    await expect(page.locator(selector)).toHaveAttribute(selector.startsWith('link')?'href':'content','https://michellew.io/gamehub/focus-garden/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://michellew.io/minigame/focus-garden/media/social.jpg');
  await page.keyboard.press('ArrowRight');
  await page.reload();
  expect(page.url().endsWith(path)).toBeTruthy();
  await expect(page.locator('#moves')).toContainText('1 step');
  await page.goto(route);
  await expect(page.locator('#moves')).toContainText('1 step');
  await page.keyboard.press('ArrowRight');
  await page.goto(path);
  await expect(page.locator('#progress')).toHaveText('1/40');
});

test('2027 coaching and a stable inline ad on the public route',async({page,isMobile})=>{
  await page.route('https://pagead2.googlesyndication.com/**',r=>r.fulfill({contentType:'application/javascript',body:'window.adsbygoogle ||= []'}));
  for(const width of isMobile?[320,390,430]:[1200]){
    await page.setViewportSize({width,height:width===320?568:844});
    await page.goto('/gamehub/focus-garden/');
    const ad=page.locator('[data-arcade-display-ad] ins');
    await expect(ad).toHaveCount(1);
    expect(await page.evaluate(()=>window.adsbygoogle.length)).toBe(1);
    const geometry=()=>page.evaluate(()=>['header','main','#board','.bar','#skip','aside'].map(s=>document.querySelector(s).getBoundingClientRect().toJSON()));
    const before=await geometry();
    expect(before[5].top).toBeGreaterThan(before[1].bottom);
    await ad.evaluate(el=>el.innerHTML='<iframe width="100%" height="50" style="border:0"></iframe>');
    expect(await geometry()).toEqual(before);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.click('#skip');
  await expect(page.locator('#message')).not.toContainText('2027');
  await page.click('#help');
  await page.getByText('Try tutorial').click();
  await expect(page.locator('#guidance.speech')).toContainText('purple weed for compost');
  await page.keyboard.press('Escape');
  await expect(page.locator('#message')).toContainText('2027');
  for(let i=0;i<2;i++){
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.pip-note')).toHaveCount(i===0?1:0);
    if(!i)await page.locator('dialog').getByText('Replay',{exact:true}).click();
  }
});

test('Pip welcomes, encourages a blocked move once and yields to hints',async({page,isMobile})=>{
  await page.goto('/gamehub/focus-garden/');
  const speech=page.locator('#guidance.speech');
  const close=page.getByRole('button',{name:'Dismiss Pip’s message'});
  await expect(speech).toContainText(/Welcome!.*purple weed for compost.*pink bud/);
  await expect(page.locator('dialog')).not.toBeVisible();
  if(isMobile)await close.tap();else await page.keyboard.press('Escape');
  await expect(page.locator('.pip')).toBeFocused();
  await expect(speech).toHaveCount(0);
  await page.click('#board button:first-child');
  await expect(speech).toContainText('Take your time');
  await expect(page.locator('#moves')).toContainText('0 steps');
  await page.click('#board button:first-child');
  await expect(speech).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#message')).toContainText('One compost');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('dialog .pip-note')).toContainText('personal goal');
  await page.getByRole('button',{name:'Next bed'}).last().click();
  await page.click('#map');
  await page.locator('.grid button').nth(2).click();
  await page.evaluate(async()=>{
    const {solve,start}=await import('/minigame/focus-garden/engine.mjs');
    const {beds}=await import('/minigame/focus-garden/beds.mjs');
    for(const d of solve(start(beds[2].layout))){
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'Arrow'+d[0].toUpperCase()+d.slice(1)}));
      if(document.querySelector('.speech'))break;
    }
  });
  await expect(speech).toContainText('Compost collected!');
  await page.click('#hint');
  await expect(speech).toHaveCount(0);
  await expect(page.locator('#message')).toContainText('Hint again');
});

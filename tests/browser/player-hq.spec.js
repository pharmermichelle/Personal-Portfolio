const {test,expect}=require('./fixtures');
const profile='/retro-player-profile.html';

test('HQ menu, legacy links and browser history',async({page,isMobile})=>{
  if(isMobile)await page.setViewportSize({width:320,height:740});
  for(const path of ['/retro-leaderboards.html','/retro-game-hub.html']){
    await page.goto(path);
    const opener=page.locator('.hq-bar button');
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#hq-menu a')).toHaveCount(8);
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
  }
  const games=await page.evaluate(()=>window.RetroGameCatalog.map(game=>game.id).sort());
  expect(new Set(games).size).toBe(38);
  await page.locator('.hq-bar button').click();
  await page.locator('#hq-menu [data-destination="profile"]').click();
  await page.locator('#tour-skip').click();
  await expect(page.locator('#profile')).toBeVisible();
  const favorites=await page.locator('#card-favorite option').evaluateAll(options=>
    options.map(option=>option.value).filter(Boolean).sort());
  expect(favorites).toEqual(games);
  await page.locator('.portrait').click();
  await expect(page.locator('#studio')).toBeVisible();
  await page.locator('#studio-switch a[href="#character-creator"]').click();
  await page.locator('.avatar-option').last().click();
  await expect(page.locator('#avatar-name')).toHaveText('Jelly Jolt');
  await page.goBack();
  await expect(page.locator('#studio')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#character-creator')).toBeVisible();
  await page.goto(profile+'#badges');
  await expect(page.locator('#trophy-room')).toBeVisible();
  await page.goto(profile+'#name-editor');
  await expect(page.locator('#username')).toBeVisible();
  await page.locator('#replay-guide').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#replay-guide')).toBeFocused();
});

test('HQ pages reflow at normal and double text size',async({page,isMobile})=>{
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  const issues=[];
  for(const width of isMobile?[320,390]:[1200]){
    await page.setViewportSize({width,height:800});
    for(const route of ['profile','studio','character-creator','wardrobe','trophy-room','game-stats','card-press','privacy']){
      await page.evaluate(hash=>{location.hash=hash;},route);
      await expect(page.locator('[data-page="'+route+'"]')).toBeVisible();
      for(const size of [100,200]){
        const result=await page.evaluate(size=>{
          document.documentElement.style.fontSize=size+'%';
          const elements=[...document.querySelectorAll('main a,main button,main select,main summary,.hq-bar a,.hq-bar button')];
          return [document.documentElement.scrollWidth,...elements.filter(e=>e.offsetWidth&&(e.offsetHeight<44||e.getBoundingClientRect().right>innerWidth+1)).map(e=>e.id||e.className||e.textContent.slice(0,15))];
        },size);
        if(result[0]>width||result.length>1)issues.push({width,route,size,result});
      }
    }
  }
  expect(issues).toEqual([]);
});

test('signed-in menu keeps the account, edits and privacy scoped to the player',async({page,isMobile})=>{
  const fs=require('node:fs'), path=require('node:path');
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('let rows = table ===',`if(table==='profiles'&&update){
      if(filters.get('id')!==account.id)throw Error('Wrong account');
      window.profileChanges.push(update);
      return resolve(ok([{id:account.id}]));
    }
    let rows = table ===`);
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.addInitScript(()=>{
    window.profileChanges=[];
    localStorage.setItem('retro-browser-test-session','signed-in');
  });
  if(isMobile)await page.setViewportSize({width:320,height:760});
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  const menu=async id=>{
    await page.locator('.hq-bar button').click();
    await page.locator('#hq-menu [data-destination="'+id+'"]').click();
    await expect(page.locator('[data-page="'+id+'"]')).toBeVisible();
  };
  await expect(page.locator('#display-name')).toHaveText('Test Player');
  await menu('privacy');
  await expect(page.locator('#profile-public')).toBeDisabled();
  await page.locator('#name-editor summary').click();
  await page.fill('#username','Moon_Crew');
  await page.click('#save-name');
  await expect(page.locator('#save-status')).toContainText('saved');
  await menu('studio');
  await page.locator('#studio-switch a[href="#character-creator"]').click();
  await page.locator('.avatar-option').last().click();
  await page.click('#save-profile');
  await expect(page.locator('#save-status')).toContainText('Avatar saved');
  await menu('profile');
  await expect(page.locator('#display-name')).toHaveText('Moon_Crew');
  expect(await page.evaluate(()=>window.profileChanges)).toEqual([{username:'Moon_Crew'},{avatar_key:'jelly-jolt'}]);
  await expect(page.locator('#xp-text')).toHaveText('2 XP total');
});

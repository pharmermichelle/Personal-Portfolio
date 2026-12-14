const {test,expect}=require('./fixtures');
const fs=require('node:fs');
const path=require('node:path');
const profile='/retro-player-profile.html';

async function signedIn(page){
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('earned_badges: []',"earned_badges: [{badge_id:'acorn-complete',earned_at:'2026-05-11T12:00Z'}]")
    .replace('const subscribers =', "window.logout=()=>{localStorage.removeItem(sessionKey);emit('SIGNED_OUT')};const subscribers =");
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
}

test('guide, private defaults and sealed challenges',async({page})=>{
  await page.goto(profile);
  await expect(page.locator('#tour-heading')).toBeFocused();
  await page.locator('#tour-next').press('Enter');
  await page.locator('#tour-back').press('Space');
  for(let i=0;i<7;i++)await page.locator('#tour-next').press('Enter');
  await page.reload();
  await expect(page.locator('#vault-total')).toContainText('0 / 159');
  await expect(page.locator('#guide')).not.toBeVisible();
  await expect(page.locator('#profile-public')).toBeDisabled();
  await page.locator('#vault-category').selectOption('Hidden');
  await expect(page.locator('#trophies article')).toHaveCount(4);
  await expect(page.locator('#trophies button')).toHaveCount(0);
  await page.locator('#replay-guide').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#replay-guide')).toBeFocused();
});

test('server badge, title and local pin survive reload and clear on sign out',async({page})=>{
  await signedIn(page);
  await page.locator('#vault-mode').selectOption('recent');
  await page.getByRole('button',{name:'Feature Oakward Bound',exact:true}).click();
  await page.locator('#vault-title').selectOption('acorn-complete');
  await page.reload();
  await expect(page.locator('#pins')).toContainText('Oakward Bound');
  await expect(page.locator('#identity-title')).toHaveText('Keeper of the Oak');
  await page.evaluate(()=>window.logout());
  await expect(page.locator('#identity-title')).toHaveText('Arcade Adventurer');
  await expect(page.locator('#pins')).not.toContainText('Oakward Bound');
});

test('identity controls reflow at enlarged sizes',async({page})=>{
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  for(const width of [320,390,1200]){
    await page.setViewportSize({width,height:760});
    for(const percent of [125,200]){
      const overflow=await page.evaluate(size=>{
        document.documentElement.style.fontSize=size+'%';
        if(document.documentElement.scrollWidth>innerWidth)return ['document',document.documentElement.scrollWidth];
        return [...document.querySelectorAll('.quest:not(dialog),.quest button,.quest select')].filter(el=>
          el.offsetWidth&&(el.getBoundingClientRect().right>innerWidth+1||el.offsetHeight<44)).map(el=>el.id);
      },percent);
      expect(overflow,width+' at '+percent).toEqual([]);
    }
  }
});

test('costumes fit every character and respect equipped account gear',async({page})=>{
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('player_inventory: []',"player_inventory: [{cosmetic_id:'gear-rush-l01'}]")
    .replace('equipped_cosmetics: []',"equipped_cosmetics: [{cosmetic_id:'gear-rush-l01',slot:'hat'}]");
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await expect(page.getByRole('combobox',{name:'Headwear'})).toBeDisabled();
  await page.locator('#costume-set').selectOption('mage');
  await expect(page.locator('#look svg')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#costume-set')).toHaveValue('mage');
  await expect(page.getByRole('combobox',{name:'Headwear'})).toBeDisabled();
  expect(await page.evaluate(()=>{
    for(const b of document.querySelectorAll('.avatar-option')){
      b.click();
      if(!document.querySelector('#look svg')||document.querySelector('#look').innerHTML.includes('undefined'))return false;
    }
    return document.querySelectorAll('.avatar-option').length===9;
  })).toBe(true);
});

test('card exports only opted fields, shares a PNG alone and never changes privacy',async({page,isMobile})=>{
  await signedIn(page);
  await expect(page.locator('#card-level')).toBeEnabled();
  await expect(page.locator('#card-name')).toBeDisabled();
  await page.locator('#card-create').press('Enter');
  await expect(page.locator('#card-save')).toBeEnabled({timeout:12000});
  const art=page.locator('#card-art');
  await expect(art).toBeVisible();
  await page.locator('#costume-set').selectOption('');
  await expect(art).toBeVisible();
  await page.locator('#costume-set').selectOption('knight');
  await expect(art).toBeHidden();
  const preview=page.locator('#card-create');
  await preview.evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));
  if(isMobile)await preview.tap();
  else await preview.click();
  await expect(art).toBeVisible();
  await expect(art).not.toHaveAccessibleName(/XP|player@example|Test Player|00000000/);
  await page.locator('#card-level').check();
  await expect(art).toBeHidden();
  for(const height of [1080,1920,1440]){
    await page.locator('#card-size').selectOption(String(height));
    await preview.press('Enter');
    await expect(art).toHaveAccessibleName(/Level 1 · 2 XP/);
    const download=page.waitForEvent('download');
    await page.locator('#card-save').click();
    const png=fs.readFileSync(await (await download).path());
    expect(png.toString('ascii',1,4)).toBe('PNG');
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([1080,height]);
  }
  await page.evaluate(()=>{
    Object.defineProperties(navigator,{
      canShare:{value:()=>true},share:{value:async data=>{window.shared=[Object.keys(data),data.files[0].type];}}
    });
  });
  await page.locator('#card-share').click();
  expect(await page.evaluate(()=>window.shared)).toEqual([['files'],'image/png']);
  await expect(page.locator('#profile-public')).toBeDisabled();
  await page.evaluate(()=>window.logout());
  await expect(art).toBeHidden();
  await expect(page.locator('#card-share')).toBeDisabled();
});

test('a legacy public flag can be cleared without publishing any field',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('profiles: { username:', 'profiles: { is_public:true, username:')
    .replace("let rows = table ===", `if(table==='profiles'&&update){
      window.privacyWrite={update,owner:filters.get('id')===account.id};
      return Promise.resolve(ok([update])).then(resolve,reject);
    }
    let rows = table ===`);
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile+'?public=true');
  await page.locator('#tour-skip').click();
  await expect(page.locator('#profile-public')).toBeDisabled();
  await page.locator('#private-only').click();
  await expect(page.locator('#privacy-status')).toHaveText('Private preference saved.');
  expect(await page.evaluate(()=>window.privacyWrite)).toEqual({update:{is_public:false},owner:true});
});

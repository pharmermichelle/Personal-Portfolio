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
  await expect(page.locator('#vault-total')).toContainText('0 / 155');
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
        return [...document.querySelectorAll('.quest:not(dialog),.quest button,.quest select')].filter(el=>
          el.offsetWidth&&(el.getBoundingClientRect().right>innerWidth+1||el.offsetHeight<44)).map(el=>el.id);
      },percent);
      expect(overflow,width+' at '+percent).toEqual([]);
    }
  }
});

const {test,expect}=require('./fixtures');
const fs=require('node:fs');
const path=require('node:path');

test('achievement discovery combines with library, search and tags',async({page,isMobile})=>{
  await page.goto('/retro-game-hub.html');
  const filter=page.locator('#goal-filter'),games=page.locator('#gallery .game-tile-link');
  const spotlight=await page.locator('#daily-spotlight-play').getAttribute('href');
  await expect(games).toHaveCount(38);
  await expect(page.locator('#goal-note')).toContainText('Sign in to earn');
  await expect(page.locator('#plinko .game-goals')).toHaveCount(0);
  await expect(page.locator('#memory-match .game-tile-link')).toHaveAccessibleDescription(/2 achievements.*Participation/);
  await expect(page.locator('#goals-acorn-ascent')).toContainText('verified skill');
  await expect(page.locator('#goals-cut-the-cheese')).not.toContainText('verified skill');
  if(isMobile)await filter.tap();else await filter.press('Space');
  await expect(filter).toHaveAttribute('aria-pressed','true');
  await expect(games).toHaveCount(21);
  const counts=await page.locator('.game-goals').evaluateAll(labels=>
    labels.map(label=>[label.dataset.game,Number(label.textContent.match(/(\d+) achievements/)[1])]));
  const special={'acorn-ascent':5,'cut-the-cheese':3,'simon-says':4,'heads-or-tails':4,'backyard-cornhole':4};
  expect(counts).toHaveLength(21);
  for(const [id,total] of counts)expect(total,id).toBe(special[id]??2);
  await expect(page.locator('#neon-dispatch')).toHaveCount(0);
  for(const width of isMobile?[320,390]:[1100]){
    await page.setViewportSize({width,height:800});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
      [...document.querySelectorAll('.game-goals')].every(e=>e.scrollWidth<=e.clientWidth))).toBe(true);
  }
  await page.fill('#game-search','memory match');
  const filters=page.locator('#filter-disclosure');
  if(!await filters.evaluate(e=>e.open))await filters.locator('summary').click();
  await filters.locator('[data-val="dice"]').click();
  await expect(games).toHaveCount(0);
  await page.locator('#reset-game-browse').click();
  await expect(filter).toHaveAttribute('aria-pressed','false');
  await expect(games).toHaveCount(38);
  await filter.click();
  await page.fill('#game-search','memory match');
  await expect(games).toHaveCount(1);
  await page.locator('#memory-match .game-favorite').click();
  await page.locator('[data-library-view="favorites"]').click();
  await expect(games).toHaveCount(1);
  await page.evaluate(()=>document.querySelector('#gallery').addEventListener('click',e=>e.preventDefault(),{once:true}));
  await games.first().click();
  await page.locator('[data-library-view="recent"]').click();
  await expect(games).toHaveCount(1);
  await expect(page.locator('#daily-spotlight-play')).toHaveAttribute('href',spotlight);
  await page.locator('#trophy-link').press('Enter');
  await expect(page).toHaveURL(/retro-player-profile.html#trophy-room$/);
  await expect(page.locator('#hq-title')).toHaveText('Trophy Room');
  await expect(page.locator('#trophy-room')).toBeVisible();
});

test('only signed-in account records populate tile progress',async({page})=>{
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('const account =','let account =')
    .replace('const subscribers =',`window.leave=()=>{localStorage.removeItem(sessionKey);emit('SIGNED_OUT')};
      window.switchPlayer=()=>{
        account={...account,id:'00000000-0000-4000-8000-000000000002'};
        emit('SIGNED_IN');
      };const subscribers =`)
    .replace("const ledgerSize =",`if(['xp_ledger','earned_badges'].includes(table)){
        if(filters.get('user_id')!==account.id)throw Error('Unscoped read');
        if(account.id.endsWith('002'))rows=[];
      }
      const ledgerSize =`)
    .replace('earned_badges: []',"earned_badges: [{badge_id:'cheese-ten-levels',earned_at:'2026-12-01T10:00Z'}]")
    .replace("game_id: 'heads-or-tails' }","game_id:'memory-match',source_key:'classic_daily_play_v1',source_ref:'memory-match:2026-12-01',created_at:'2026-12-01T10:00Z' }");
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  await page.goto('/retro-game-hub.html');
  await expect(page.locator('#goals-memory-match')).toContainText('1 / 2 achievements');
  await expect(page.locator('#goals-cut-the-cheese')).toContainText('1 / 3 achievements');
  await expect(page.locator('#player-header-xp')).toContainText('2 total XP');
  await page.locator('#goal-filter').click();
  await expect(page.locator('#goals-memory-match')).toContainText('1 / 2 achievements');
  await page.evaluate(()=>window.switchPlayer());
  await expect(page.locator('#goals-memory-match')).toContainText('0 / 2 achievements');
  await expect(page.locator('#goals-cut-the-cheese')).toContainText('0 / 3 achievements');
  await page.evaluate(()=>window.leave());
  await expect(page.locator('#goal-note')).toContainText('Guest');
  await expect(page.locator('.game-goals').filter({hasText:'/'})).toHaveCount(0);
});

const {test,expect}=require('./fixtures');
const fs=require('node:fs');
const path=require('node:path');
const profile='/retro-player-profile.html';

async function visit(page,route){
  await page.evaluate(hash=>{location.hash=hash;},route);
  await expect(page.locator('[data-page="'+route+'"]')).toBeVisible();
}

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
  await expect(page.locator('#vault-total')).toContainText('0 / 161');
  await expect(page.locator('#guide')).not.toBeVisible();
  await expect(page.locator('#profile-public')).toBeDisabled();
  await visit(page,'trophy-room');
  await page.locator('#vault-category').selectOption('Hidden');
  await expect(page.locator('#trophies article')).toHaveCount(4);
  await expect(page.locator('#trophies button')).toHaveCount(0);
  await visit(page,'privacy');
  await page.locator('#replay-guide').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#replay-guide')).toBeFocused();
});

test('server badge, title and local pin survive reload and clear on sign out',async({page})=>{
  await signedIn(page);
  await visit(page,'trophy-room');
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
  await visit(page,'studio');
  await expect(page.getByRole('combobox',{name:'Headwear'})).toBeDisabled();
  await page.locator('#costume-set').selectOption('mage');
  await page.locator('#save-look').click();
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
  await visit(page,'card-press');
  await expect(page.locator('#card-level')).toBeEnabled();
  await expect(page.locator('#card-name')).toBeDisabled();
  await page.locator('#card-create').press('Enter');
  await expect(page.locator('#card-save')).toBeEnabled({timeout:12000});
  const art=page.locator('#card-art');
  await expect(art).toBeVisible();
  await visit(page,'studio');
  await page.locator('#costume-set').selectOption('');
  await visit(page,'card-press');
  await expect(art).toBeVisible();
  await visit(page,'studio');
  await page.locator('#costume-set').selectOption('knight');
  await visit(page,'card-press');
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
    await page.locator('#card-scene').selectOption(height===1080?'grove':height===1920?'dusk':'vault');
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
  await page.goto(profile+'?public=true#privacy');
  await page.locator('#tour-skip').click();
  await expect(page.locator('#profile-public')).toBeDisabled();
  await page.locator('#private-only').click();
  await expect(page.locator('#privacy-status')).toHaveText('Private preference saved.');
  expect(await page.evaluate(()=>window.privacyWrite)).toEqual({update:{is_public:false},owner:true});
});

test('dated receipts unlock exactly the supported crests and ignore duplicate and generic credits', async({page})=>{
  await page.goto(profile);
  const result=await page.evaluate(()=>{
    const day='2026-11-26T14:00:00Z', next='2026-11-27T14:00:00Z';
    const badges=['acorn-complete','cheese-ten-levels','rank-1'].map(badge_id=>({badge_id,earned_at:day}));
    const gear=['gear-rush-l05','gear-rush-l10','gear-rush-l15','event-thanksgiving-2026-hat','hat-cheese-wedge']
      .map(cosmetic_id=>({cosmetic_id,awarded_at:day}));
    const rows=[];
    for(const created_at of [day,next]){
      const date=created_at.slice(0,10);
      for(const [game_id,source_key,source_ref] of [
        ['acorn-ascent','level-clear:acorn-ascent',created_at===day?'level-01':'level-10'],
        ['simon-says','simon_daily_round_v1','simon-says:'+date+':11'],
        ['heads-or-tails','coin_daily_best_v1','heads-or-tails:'+date+':7'],
        ['backyard-cornhole','cornhole_placement_v2',crypto.randomUUID()]
      ])rows.push({game_id,source_key,source_ref,created_at,id:String(rows.length+1),amount:1});
    }
    const generic={id:'9',created_at:day,game_id:'heads-or-tails',source_key:'classic_daily_play_v1',amount:792};
    const partial=window.arcadeEvidence([],[gear[0],gear[0]],[generic,generic]);
    const full=window.arcadeEvidence(badges,gear,[...rows.reverse(),generic,...rows]);
    return [partial.earned.size,partial.rules.get('hats').count,full.earned.size,full.earned.has('rank-1'),
      full.earned.get('first-game'),full.earned.get('level-up'),full.earned.get('return-acorn-ascent')];
  });
  const next=Date.parse('2026-11-27T14:00:00Z');
  expect(result).toEqual([0,1,21,false,Date.parse('2026-11-26T14:00:00Z'),next,next]);
});

test('account progress, one-time celebration and titles stay scoped on account change',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('const account =', 'let account =')
    .replace('const subscribers =',`window.switchAccount=()=>{
      account={...account,id:'00000000-0000-4000-8000-000000000002'};
      emit('SIGNED_IN');
    };const subscribers =`)
    .replace("let rows = table === 'game_saves' ? [] : data[table];",`
      let rows=table==='game_saves'?[]:data[table];
      if(table==='xp_ledger') rows=filters.get('user_id')?.endsWith('001')?
        [{id:'1',game_id:'acorn-ascent',source_key:'level-clear:acorn-ascent',source_ref:'level-10',
          amount:20,created_at:'2026-12-01T12:00Z'}]:[];
    `);
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await expect(page.locator('#badge-count')).toHaveText('3');
  await expect(page.locator('#trophies')).toContainText('In progress · 1 / 3');
  await expect(page.locator('#unlock-news')).toContainText('First Game');
  await expect(page.locator('#unlock-news')).toHaveCSS('animation-name','none');
  await page.getByRole('button',{name:'View in Trophy Room'}).click();
  await expect(page.locator('#trophies article')).toHaveCount(3);
  await page.locator('#vault-title').selectOption('trial-acorn-ascent');
  await page.reload();
  await expect(page.locator('#identity-title')).toHaveText('Crown Climber');
  await expect(page.locator('#unlock-news')).toBeEmpty();
  await page.evaluate(()=>{
    const key=Object.keys(localStorage).find(k=>k.startsWith('arcade.cabinet.'));
    localStorage.setItem(key,JSON.stringify({seen:true,pins:['rank-1'],title:'rank-1',earned:['rank-1']}));
  });
  await page.reload();
  await expect(page.locator('#badge-count')).toHaveText('3');
  await expect(page.locator('#pins')).not.toContainText('Arcade Royalty');
  await page.evaluate(()=>window.switchAccount());
  await expect(page.locator('#badge-count')).toHaveText('0');
  await expect(page.locator('#vault-title option')).toHaveCount(1);
  await expect(page.locator('#unlock-news')).toBeEmpty();
  await expect(page.locator('#profile-public')).toBeDisabled();
});

test('mastery needs distinct dated evidence and the exact Cornhole closing throw',async({page})=>{
  await page.goto(profile);
  const result=await page.evaluate(()=>{
    const first='2026-12-01T12:00:00.000123Z', second='2026-12-02T12:00:00.000123Z';
    const run=crypto.randomUUID(), other=crypto.randomUUID();
    let serial=0;
    const receipt=(game_id,source_key,source_ref,amount,created_at=first)=>
      ({game_id,source_key,source_ref,amount,created_at,id:String(++serial)});
    const pong=receipt('neon-pong','neon-pong:win','match',10);
    const snake=receipt('grass-snake','grass-snake:survival','second-00010',1);
    const coin=n=>receipt('heads-or-tails','coin_daily_best_v1','heads-or-tails:2026-12-01:'+n,1);
    const simon=(n,date)=>receipt('simon-says','simon_daily_round_v1','simon-says:'+date.slice(0,10)+':'+n,1,date);
    const place=(ref,n,date)=>receipt('backyard-cornhole','cornhole_placement_v2',ref,n,date);
    const close=(ref,n,date)=>receipt('backyard-cornhole','cornhole_points_v2',ref+':48',n,date);
    const branches=Array.from({length:5},(_,i)=>receipt('acorn-ascent','level-clear:acorn-ascent','level-0'+(i+1),2*(i+1)));
    const gold=place(run,10,first);
    const partial=[pong,snake,coin(7),simon(11,first),simon(12,first),simon(12,second),
      gold,gold,{...gold,id:'copy'},close(other,12,first),close(run,12,first.replace('123','124')),
      close(run,10,first),...branches.slice(0,4),branches[0]];
    const before=window.arcadeEvidence([],[],partial);
    const full=window.arcadeEvidence([],[{cosmetic_id:'cornhole-champion-shirt',awarded_at:first}],
      [...partial,coin(8),simon(20,second),place(other,10,second),close(run,11,first),
        place(crypto.randomUUID(),4,'2026-12-03T12:00:00Z'),branches[4]].reverse());
    const ids=['secret-violet','secret-jade','secret-pearl','secret-indigo','trial-heads-or-tails',
      'trial-backyard-cornhole','best-simon-says','best-backyard-cornhole'];
    return [ids.some(id=>before.earned.has(id)),ids.every(id=>full.earned.has(id)),
      before.rules.get('trial-heads-or-tails').count,full.earned.get('secret-indigo'),
      full.earned.has('trial-neon-pong'),full.earned.has('trial-grass-snake')];
  });
  expect(result).toEqual([false,true,7,Date.parse('2026-12-02T12:00:00.000123Z'),false,false]);
});

test('secret title, reveal, announcement and featured badge clear with the session',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('player_inventory: []',"player_inventory: [{cosmetic_id:'cornhole-champion-shirt',awarded_at:'2026-12-01T12:00Z'}]")
    .replace('const subscribers =', "window.logout=()=>{localStorage.removeItem(sessionKey);emit('SIGNED_OUT')};const subscribers =");
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await expect(page.locator('#unlock-news')).toContainText('Five to Glory');
  await visit(page,'trophy-room');
  await page.locator('#vault-category').selectOption('Hidden');
  await expect(page.locator('#trophies')).not.toContainText('Double Crown');
  await page.getByRole('button',{name:'Feature Five to Glory',exact:true}).click();
  await page.locator('#vault-title').selectOption('secret-pearl');
  await page.reload();
  await expect(page.locator('#identity-title')).toHaveText('Tournament Champion');
  await expect(page.locator('#pins')).toContainText('Five to Glory');
  await expect(page.locator('#unlock-news')).toBeEmpty();
  await page.locator('#vault-category').selectOption('Hidden');
  await page.evaluate(()=>window.logout());
  await expect(page.locator('#trophies')).not.toContainText('Five to Glory');
  await expect(page.locator('#pins')).not.toContainText('Five to Glory');
  await expect(page.locator('#vault-title option')).toHaveCount(1);
  await expect(page.locator('#profile-public')).toBeDisabled();
});

test('studio previews, mixes and saves only local layers',async({page,isMobile})=>{
  await page.setViewportSize({width:isMobile?320:390,height:760});
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('player_inventory: []',"player_inventory: [{cosmetic_id:'gear-rush-l01'}]");
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await visit(page,'studio');
  const set=page.locator('#costume-set');
  await page.locator('#style-gallery button').nth(1).click();
  await expect(set).toHaveValue('mage');
  await page.getByRole('button',{name:'Fox Scout palette'}).click();
  await expect(page.locator('#look svg')).toHaveCount(1);
  await page.locator('#favorite-look').click();
  await page.locator('#revert-look').click();
  await expect(set).toHaveValue('');
  await page.reload();
  await page.locator('#favorite-styles button').click();
  await expect(page.locator('#costume-dye')).toHaveValue('wild');
  await page.locator('#save-look').click();
  await page.locator('#shuffle-look').click();
  await page.reload();
  await expect(set).toHaveValue('mage');
  await expect(page.locator('#gear-progress')).toHaveJSProperty('value',1);
  await visit(page,'wardrobe');
  await page.locator('#gear-filter').selectOption('owned');
  await expect(page.locator('.gear-reward-card.is-locked:not([hidden])')).toHaveCount(0);
  await page.locator('#closet summary').click();
  await page.locator('#shuffle-owned').click();
  await expect(page.locator('#trial-label')).toContainText('Wear Rookie Rink Cap');
  await expect(page.locator('#costume-parts select').nth(2)).toBeEnabled();
  await page.locator('#dismiss-trial').click();
  await expect(page.locator('#profile-public')).toBeDisabled();
});

for(const [capsule,name,accent] of [
  ['aurora','Aurora Courier',[118,232,197]],
  ['deepsea','Deep Sea Adventurer',[99,232,232]],
  ['clockwork','Clockwork Inventor',[215,166,75]]
]){
test(name+' loads the production layers and exports the chosen look',async({page,isMobile})=>{
  if(isMobile)await page.setViewportSize({width:320,height:760});
  await signedIn(page);
  await visit(page,'studio');
  await page.locator('#previous-styles').click();
  await page.getByRole('button',{name,exact:true}).click();
  const layers=page.locator('#look image[href^="data:image/png"]');
  await expect(layers).toHaveCount(9);
  const slots=await page.evaluate(()=>window.retroWardrobe.slots);
  const expected=slots.map(slot=>{
    const png=fs.readFileSync(path.join(__dirname,'../../assets/wardrobe/'+capsule+'-'+slot.toLowerCase()+'.png'));
    expect(png.length).toBeLessThanOrEqual(96*1024);
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([720,976]);
    return 'data:image/png;base64,'+png.toString('base64');
  });
  expect(await layers.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')))).toEqual(expected);
  expect(await page.evaluate(()=>{
    const buttons=[...document.querySelectorAll('.avatar-option')];
    return buttons.length===9&&buttons.every(button=>{
      button.click();
      return document.querySelectorAll('#look image').length===9;
    });
  })).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('#save-look').click();
  for(const slot of slots){
    const field=page.getByRole('combobox',{name:slot,exact:true});
    await field.selectOption('mage');
    await expect(layers).toHaveCount(8);
    await field.selectOption(capsule);
    await expect(layers).toHaveCount(9);
  }
  await page.locator('#costume-set').selectOption('winter');
  await page.locator('#revert-look').click();
  await expect(layers).toHaveCount(9);
  await page.reload();
  await expect(layers).toHaveCount(9);
  if(isMobile)await page.setViewportSize({width:390,height:800});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.locator('#costume-set')).toHaveValue(capsule);
  if(capsule==='deepsea'||capsule==='clockwork'){
    for(const slot of ['Cloak','Visor','Companion'])
      await page.getByRole('combobox',{name:slot,exact:true}).selectOption(
        capsule==='clockwork'&&slot==='Companion'?'deepsea':'aurora');
    await page.locator('#save-look').click();
    await page.reload();
    await expect(layers).toHaveCount(9);
    const mixed=await layers.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
    expect(mixed.map((layer,i)=>layer===expected[i])).toEqual([true,false,true,true,true,false,true,false,true]);
  }
  await visit(page,'card-press');
  await page.locator('#card-favorite').selectOption('freecell');
  for(const height of [1080,1920,1440]){
    await page.locator('#card-size').selectOption(String(height));
    await page.locator('#card-create').press('Enter');
    await expect(page.locator('#card-save')).toBeEnabled({timeout:12000});
    await expect(page.locator('#card-art')).toHaveAccessibleName(/FreeCell/);
    // Check for the production artwork's accent color within the portrait.
    expect(await page.locator('#card-art').evaluate((c,[r,g,b])=>{
      const pixels=c.getContext('2d').getImageData(c.height===1920?260:150,252,c.height===1920?560:300,400).data;
      let matches=0;
      for(let i=0;i<pixels.length;i+=4)
        if(pixels[i]===r&&pixels[i+1]===g&&pixels[i+2]===b)matches++;
      return matches;
    },accent)).toBeGreaterThan(10);
    const download=page.waitForEvent('download');
    await page.locator('#card-save').click();
    const file=fs.readFileSync(await (await download).path());
    expect([file.readUInt32BE(16),file.readUInt32BE(20)]).toEqual([1080,height]);
  }
});

test(name+' keeps account headwear, shirt, pants and frame visible',async({page})=>{
  const gear=['hat','shirt','pants','frame'].map((slot,i)=>({slot,cosmetic_id:'gear-rush-l0'+(i+1)}));
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('player_inventory: []','player_inventory: '+JSON.stringify(gear))
    .replace('equipped_cosmetics: []','equipped_cosmetics: '+JSON.stringify(gear));
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await visit(page,'studio');
  await page.locator('#costume-set').selectOption(capsule);
  for(const name of ['Headwear','Jacket','Trousers','Frame'])
    await expect(page.getByRole('combobox',{name,exact:true})).toBeDisabled();
  await expect(page.locator('#look image')).toHaveCount(5);
  await expect(page.locator('#gear-progress')).toHaveJSProperty('value',4);
});
}

test('account participation counts once per session and day without proving skill',async({page})=>{
  await page.goto(profile);
  const result=await page.evaluate(()=>{
    const daily=['higher-or-lower','rock-paper-scissors','tic-tac-toe','five-dice-challenge',
      'memory-match','four-in-a-row','2048','minesweeper','word-scramble','hangman','reaction-time'];
    const levels=['cut-the-cheese','hockey-gear-rush','rink-putt','fallen-grid','brick-blitz'];
    const games=[...daily,...levels,'neon-pong'];
    const rows=[];
    const add=(day,game_id,source_key,source_ref,amount=2)=>rows.push({id:String(rows.length+1),
      created_at:'2026-12-0'+day+'T10:00Z',game_id,source_key,source_ref,amount});
    for(const day of [1,2]){
      for(const id of daily)add(day,id,'classic_daily_play_v1',id+':2026-12-0'+day);
      for(const id of levels)add(day,id,'level-clear:'+id,'level-00'+day,6);
      add(day,'neon-pong','neon-pong:score-3',crypto.randomUUID(),1);
    }
    const evaluate=arr=>window.arcadeEvidence([],[],arr);
    const first=evaluate(rows.slice(0,9));
    const all=evaluate([...rows,...rows].reverse());
    const invalid=evaluate([
      {...rows[0],amount:1},{...rows[1],game_id:'2048'},{...rows[2],created_at:'2026-12-03T00:00Z'},
      {...rows[3],game_id:'plinko',source_ref:'plinko:2026-12-01'},
      {...rows[11],source_ref:'level-201'}, {...rows[16],source_ref:'client-win'}
    ]);
    const repeat=evaluate([rows[11],rows[16],...[rows[11],rows[16]].map(r=>({...r,id:r.id+'b',created_at:'2026-12-02T12:00Z'}))]);
    const branch=n=>({game_id:'acorn-ascent',source_key:'level-clear:acorn-ascent',source_ref:'level-0'+n,
      amount:2*n,id:'branch'+n,created_at:'2026-12-0'+n+'T10:00Z'});
    const lower=evaluate([branch(4),{...branch(1),created_at:'2026-12-05T10:00Z'}]);
    return [all.rules.size,first.rules.get('arcade-explorer').count,all.earned.has('arcade-explorer'),
      games.every(id=>all.earned.has('debut-'+id)&&all.earned.has('return-'+id)),
      games.some(id=>all.earned.has('trial-'+id)||all.earned.has('best-'+id)),
      invalid.earned.size,repeat.earned.has('return-cut-the-cheese'),repeat.earned.has('return-neon-pong'),
      lower.earned.has('best-acorn-ascent'),evaluate([branch(4),branch(1)]).earned.get('best-acorn-ascent')];
  });
  expect(result).toEqual([66,9,true,true,false,0,false,false,false,Date.parse('2026-12-04T10:00Z')]);
});

test('reward trail follows account inventory and clears on logout',async({page,isMobile})=>{
  await page.setViewportSize({width:isMobile?320:390,height:760});
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('const subscribers =', "window.logout=()=>{localStorage.removeItem(sessionKey);emit('SIGNED_OUT')};const subscribers =")
    .replace('player_inventory: []',"player_inventory: [{cosmetic_id:'gear-rush-l05',awarded_at:'2026-12-01T10:00Z'}]")
    .replace("amount: 2, game_id: 'heads-or-tails'", "amount:2,game_id:'memory-match',source_key:'classic_daily_play_v1',source_ref:'memory-match:2026-12-01',created_at:'2026-12-01T10:00Z'");
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await expect(page.locator('#vault-summary')).toHaveText('2 of 66 supported crests · 1 titles');
  await expect(page.locator('#vault-history')).toContainText('Memory Match');
  await page.locator('#unlock-news').getByText('Dismiss').click();
  await expect(page.locator('#unlock-news')).toBeEmpty();
  await visit(page,'trophy-room');
  await page.locator('#vault-mode').selectOption('progress');
  const trophies=page.locator('#trophies');
  await expect(trophies).toContainText('In progress · 1 / 2');
  await expect(trophies.getByRole('link',{name:'Play Memory Match'})).toHaveAttribute('href',/game=memory$/);
  await visit(page,'wardrobe');
  await page.locator('#reward-trail').click();
  await page.locator('#vault-category').selectOption('Collection Completion');
  await expect(trophies).toContainText("Captain's Hockey Helmet · Owned");
  await expect(trophies).toContainText('Frozen Rink Hoodie · Locked');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.evaluate(()=>window.logout());
  await expect(page.locator('#vault-summary')).toHaveText('0 of 66 supported crests · 0 titles');
  await expect(page.locator('#vault-history')).not.toContainText('Memory Match');
  await expect(trophies).not.toContainText('· Owned');
});

test('official Double Take notifies once and shows the owned beret in Gear',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('earned_badges: []',"earned_badges: [{badge_id:'lemon-double-take',earned_at:'2026-12-29T09:00Z'}]")
    .replace('player_inventory: []',"player_inventory: [{cosmetic_id:'lemon-beret',awarded_at:'2026-12-29T09:00Z'}]");
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await expect(page.locator('#unlock-news')).toContainText('The Double Take');
  await visit(page,'trophy-room');
  const trophy=page.locator('#trophies article').filter({hasText:'The Double Take'});
  await expect(trophy).toContainText('Lemon Glaze Beret · Owned');
  await page.reload();
  await expect(page.locator('#badge-count')).toHaveText('1');
  await expect(page.locator('#unlock-news')).toBeEmpty();
  await visit(page,'wardrobe');
  const card=page.locator('#closet-items article').filter({hasText:'Lemon Glaze Beret'});
  await expect(card.getByRole('button',{name:'Wear'})).toBeEnabled();
  expect(await card.locator('svg path').count()).toBeGreaterThan(1);
});
test('official Midnight Survivor notifies once and shows the owned crown in Gear',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('earned_badges: []',"earned_badges: [{badge_id:'midnight-survivor',earned_at:'2026-12-29T09:00Z'}]")
    .replace('player_inventory: []',"player_inventory: [{cosmetic_id:'midnight-spark-crown',awarded_at:'2026-12-29T09:00Z'}]");
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await expect(page.locator('#unlock-news')).toContainText('Midnight Survivor');
  await visit(page,'trophy-room');
  const trophy=page.locator('#trophies article').filter({hasText:'Midnight Survivor'});
  if(process.env.CAPTURE && test.info().project.name==="mobile")await trophy.screenshot({path:"docs/retro-game-hub/midnight/achievement.png"});
  await expect(trophy).toContainText('Midnight Spark Crown · Owned');
  await page.reload();
  await expect(page.locator('#badge-count')).toHaveText('1');
  await expect(page.locator('#unlock-news')).toBeEmpty();
  await visit(page,'wardrobe');
  const card=page.locator('#closet-items article').filter({hasText:'Midnight Spark Crown'});
  await expect(card.getByRole('button',{name:'Wear'})).toBeEnabled();
  expect(await card.locator('svg path').count()).toBeGreaterThan(1);
});

test('My Closet filters earned pieces and switches a hat without losing inventory',async({page})=>{
  const mock=fs.readFileSync(path.join(__dirname,'supabase-mock.js'),'utf8')
    .replace('player_inventory: []',"player_inventory: [{cosmetic_id:'gear-rush-l01',awarded_at:new Date().toISOString()},{cosmetic_id:'shirt-acorn-ascent'}]");
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  await page.route('https://cdn.jsdelivr.net/**supabase-js**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.goto(profile);
  await page.locator('#tour-skip').click();
  await page.locator('#profile a[href="#wardrobe"]').click();
  const items=page.locator('#closet-items > :visible');
  await expect(items).toHaveCount(2);
  await page.locator('#gear-kind').selectOption('hat');
  await expect(items).toHaveCount(1);
  await expect(items).toContainText('New');
  await items.getByRole('button',{name:'Wear'}).click();
  await expect(page.locator('#wearing')).toContainText('Rookie Rink Cap');
  await items.getByRole('button',{name:'Remove'}).click();
  await expect(items.getByRole('button',{name:'Wear'})).toBeEnabled();
  await page.locator('#gear-filter').selectOption('locked');
  await expect(items.first()).toContainText('Locked');
  await expect(items.locator('button:visible')).toHaveCount(0);
});

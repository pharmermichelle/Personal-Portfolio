const {test,expect}=require('./fixtures');
const vm=require('node:vm');
const fs=require('node:fs');
const window={};
vm.runInNewContext(fs.readFileSync(__dirname+'/../../retro-game-catalog.js','utf8'),{window});
const games=window.RetroGameCatalog;
const local=new Set(['freecell','solitaire','plinko','snowbound','neon-dispatch']);

test('every tracked game routes account activity to its own HQ row',async({page})=>{
  const activity=games.filter(g=>!local.has(g.id)).map(({id},i)=>({
    game_id:id,visits:i+1,active_seconds:120,last_seen_at:'2026-01-01T00:00:00Z',
  }));
  await page.addInitScript(rows=>{
    localStorage.setItem('retro-browser-test-session','signed-in');
    localStorage.setItem('retro-test-records',JSON.stringify({game_activity:rows}));
  },activity);
  await page.goto('/retro-player-profile.html');
  const rows=page.locator('#game-records tr');
  await expect(rows).toHaveCount(activity.length);
  const visits=await rows.evaluateAll(rs=>Object.fromEntries(rs.map(r=>[r.querySelector('a').getAttribute('href'),Number(r.cells[1].textContent)])));
  for(const row of activity) expect(visits[games.find(g=>g.id===row.game_id).href],row.game_id).toBe(row.visits);
});

for(let i=0;i<games.length;i+=8){
  test('signed-in navigation and presence from catalog index '+i,async({page})=>{
    test.setTimeout(180000);
    await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
    for(const game of games.slice(i,i+8)) await test.step(game.id,async()=>{
      await page.goto('/'+game.href,{waitUntil:'domcontentloaded'});
      await expect(page.locator('#retro-arcade-header #xp-total')).toContainText('XP 2',{timeout:15000});
      if(!local.has(game.id)) await page.waitForFunction(()=>window.testVisits?.length,null,{timeout:10000});
      expect(await page.evaluate(()=>window.testVisits||[])).toEqual(local.has(game.id)?[]:[game.id]);
    });
  });
}

test('daily Classics map terminal scores to the right RPC and retain device bests',async({page})=>{
  test.setTimeout(180000);
  await page.addInitScript(()=>{
    localStorage.setItem('retro-browser-test-session','signed-in');
    window.dailyCalls=[];
    window.addEventListener('retro-arcade-auth-ready',()=>{
      const client=window.retroArcadeSupabaseClient;
      const rpc=client.rpc.bind(client);
      client.rpc=async(name,args)=>{
        if(name!=='retro_classic_daily_xp') return rpc(name,args);
        window.dailyCalls.push(args);
        return {data:{status:args.p_action==='start'?'started':'already_awarded',awarded_xp:0},error:null};
      };
    });
  });
  const daily=games.filter(g=>g.href.includes('retro-classics')&&!['simon-says','heads-or-tails','backyard-cornhole'].includes(g.id));
  expect(daily).toHaveLength(11);
  for(const game of daily) await test.step(game.id,async()=>{
    await page.goto('/'+game.href);
    await page.waitForFunction(()=>window.dailyCalls.length);
    // Exercise the final scoring boundary, leaving the server award tests to PostgreSQL.
    await page.evaluate(()=>{
      if(game==='2048'||game==='mines') finishSingle(1,'Result');
      else {round=max-1;add(1,'Result');}
    });
    await expect(page.locator('#xp-state')).toContainText('already earned');
    expect(await page.evaluate(()=>window.dailyCalls.filter(c=>c.p_action==='complete')))
      .toEqual([{p_action:'complete',p_game_id:game.id}]);
    await page.reload();
    await expect(page.locator('#best')).toHaveText('1');
    expect(await page.evaluate(()=>window.dailyCalls.some(c=>c.p_action==='complete'))).toBe(false);
  });
});

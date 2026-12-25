const {test,expect}=require('./fixtures');
const {fixture}=require('../replay-fixture.cjs');

for(const [game,path] of [
  ['claws-vs-paws','claws-vs-paws/index.html'],
  ['revive-nature','Revive-nature/revive-index.html'],
  ['survive-2026','survive-2026/index.html'],
  ['bugged-out','bugged-out/index.html'],
  ['coastline-cruiser','coastline-cruiser/cruiser.html']
]){
  test(game+' isolated objective reaches Player HQ',async({page,isMobile})=>{
    test.setTimeout(90000);
    const {db,invoke,ledger}=await fixture({fixedClock:true});
    const daily=['bugged-out','coastline-cruiser'].includes(game);
    const amount=daily?2:4;
    const results=[];
    try{

      await page.exposeFunction('testReplay',async body=>{
        if(body.proof)await db.query("update reward_attempts set created_at=public.fixture_now()-interval '30 minutes' where id=$1",[body.attempt_id]);
        const [status,data]=await invoke(body);
        if(body.proof)results.push([status,data.awarded_xp]);
        return {data,ledger:await ledger()};
      });
      await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
      const patch=(pattern,anchor,insert)=>page.route(pattern,async route=>{
        const response=await route.fetch();
        await route.fulfill({response,body:(await response.text()).replace(anchor,insert)});
      });

      const now=Date.now();
      await page.clock.install({time:now});
      await page.clock.pauseAt(now+60000);
      if(daily){
        await db.query("update game_xp_rules set enabled=true,verification_tier='objective_v1',base_xp=2,cap_xp=$2 where game_id=$1",[game,game==='bugged-out'?10:6]);
        await patch('**/retro-objectives.js','const review = false;', 'const review = true;');
      }
      if(game==='coastline-cruiser')await patch('**/coastline-cruiser/cruiser.js*',/requestAnimationFrame\(gameLoop\);/g,'');
      if(game==='claws-vs-paws')await patch('**/'+path,'function updateBattle(dt)',`
        window.runObjective=()=>{
          for(let i=0;i<18000&&phase==='battle';i++){updateBattle(1/60);advanceVisuals(1/60);}
          return save.level;
        };
        function updateBattle(dt)`);
      if(game==='survive-2026')await patch('**/survive-2026/main.js*','function update(dt) {',`
        window.runObjective=()=>{
          while(state.running&&state.elapsed<30){
            state.pointer.x=26+Math.floor(state.elapsed/3)%2*24;
            state.pointer.y=26;
            update(1/60);
          }
          return state.elapsed;
        };
        function update(dt) {`);
      const press=target=>isMobile?target.tap():target.click();
      await page.goto('/minigame/'+path);
      await page.clock.runFor(150);
      await expect.poll(()=>page.evaluate(()=>localStorage.getItem('retro-test-ledger'))).toBe('[]');
      if(game==='claws-vs-paws'){
        for(const name of ['Got it!','🐾 Paw-some! Got It','Close menu']){
          await press(page.getByRole('button',{name,exact:true}));
        }
        await press(page.locator('#startBtn'));
        expect(await page.evaluate(()=>window.runObjective())).toBe(2);
      }else if(game==='revive-nature'){
        await press(page.getByRole('button',{name:'Buy & Start'}).first());
        await press(page.locator('#tutorial-skip'));
        await page.evaluate(()=>{
          let time=performance.now();
          performance.now=()=>time+=150;
          for(let i=0;i<5;i++){
            selectedTileIndex=i;
            const p=state.biomes[state.currentBiome].tiles[i].plant;
            for(let k=0;k<15&&!p.mature;k++)quickCare(k<p.minWater?'water':'fertilizer');
            harvestPlant(i);
          }
        });
      }else if(game==='bugged-out'){
        const canvas=page.locator('#gameCanvas');
        for(const [x,y] of [[150,100],[300,300],[500,250],[650,100]]){
          const position=await canvas.evaluate((el,[x,y])=>({
            x:el.clientLeft+x*el.clientWidth/el.width,y:el.clientTop+y*el.clientHeight/el.height
          }),[x,y]);
          if(isMobile)await canvas.tap({position});
          else await canvas.click({position});
        }
        await press(page.locator('#startWaveBtn'));
        await page.clock.runFor(42000);
        await expect(page.locator('#wave')).toHaveText('Wave: 2');
      }else if(game==='coastline-cruiser'){
        const proof=(await require('../daily-proof.cjs').runs())[1][0];
        await page.evaluate(()=>Promise.all(obstacleTypes.map(o=>o.img.decode())));
        let lane=1;
        for(const [,n,,next] of proof.slice(1)){
          if(next!==lane){
            const direction=next>lane?'right':'left';
            await press(page.getByRole('button',{name:'Steer '+direction}));
            lane=next;
          }
          await page.evaluate(count=>{
            for(let i=0;i<count;i++)gameLoop((drivingFrames+1)*17);
          },n);
        }
        expect(await page.evaluate(()=>[gameOver,passes])).toEqual([false,10]);
      }else{
        await press(page.locator('#startBtn'));
        expect(await page.evaluate(()=>window.runObjective())).toBeGreaterThanOrEqual(30);
      }
      await expect.poll(()=>results.slice()).toEqual([[200,amount]]);
      await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP '+amount);
      await page.clock.resume();
      await page.reload();
      await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP '+amount);
      await page.goto('/retro-player-profile.html');
      await expect(page.locator('#xp-text')).toHaveText(amount+' XP total');
      const row=page.locator('#game-records tr').filter({has:page.locator('a[href="minigame/'+path+'"]')});
      await expect(row.locator('td').nth(3)).toHaveText(amount+' XP');
    }finally{await db.close();}
  });
}

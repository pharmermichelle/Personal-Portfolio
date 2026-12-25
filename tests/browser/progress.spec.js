const {test,expect}=require('./fixtures');
const {fixture}=require('../replay-fixture.cjs');

for(const [game,path,amount] of [
  ['ferret-life','ferret-life/index.html',15],
  ['ferret-life','ferret-life/index.html',0],
  ['whack-a-bug','whackgame.html',2],
  ['wizards-mana','clickgame.html',12],
  ['community-garden','community-garden.html',12],
]){
  test(game+(amount?' trusted actions reach HQ':' interrupted checkpoint stays local'),async ({page,isMobile})=>{
    test.setTimeout(120000);
    const backend=await fixture({fixedClock:true});
    const {db,invoke,ledger}=backend;
    let challenge;
    const receipts=[];
    try{
      await page.exposeFunction('testReplay',async body=>{
        if(body.action!=='start'){
          const elapsed=body.action==='hit'?challenge.targets[body.slot].at+100:
            game==='whack-a-bug'?20000:body.proof.at(-1)[0];
          await db.query("update reward_attempts set created_at=public.fixture_now()-$2*interval '1 millisecond' where id=$1",[body.attempt_id,elapsed]);
        }
        if(game==='ferret-life' && body.proof){
          expect(JSON.stringify(body).length).toBeLessThan(160000);
          const forged=structuredClone(body);
          forged.proof.find(e=>e[1]==='walk')[2][1]=3000;
          expect((await invoke(forged))[0]).toBe(400);
          const missing={...body,proof:body.proof.filter(e=>e[1]!=='deposit')};
          expect((await invoke(missing))[0]).toBe(400);
        }
        const [status,data]=await invoke(body);
        if(status!==200) throw Error(JSON.stringify(data));
        if(body.action==='start') challenge=data.challenge;
        if(body.action==='complete'){
          receipts.push(data.awarded_xp);
          expect((await invoke(body))[1].awarded_xp).toBe(0);
          expect((await invoke(body,'00000000-0000-4000-8000-000000000002'))[0]).toBe(409);
        }
        return {data,ledger:await ledger()};
      });
      await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
      const now=Date.now();
      await page.clock.install({time:now});
      await page.clock.pauseAt(now+60000);
      if(game==='ferret-life'){
        await page.route('**/ferret-life/main.js*',async route=>{
          const response=await route.fetch();
          const source=(await response.text()).replace('requestAnimationFrame(gameLoop);','');
          await route.fulfill({response,body:source+`
            // Use the game's pathfinder and normal physics without rendering every frame.
            let wall;
            window.playRoom=()=>{
              if(!house) throw Error('Missing challenge');
              wall??=performance.now();
              performance.now=()=>wall;
              for(let i=0;i<80000&&!roomGoalMet();i++){
                if(!route.length&&!player.inventory.length&&collectibles.length){
                  const target=collectibles.find(c=>roomCollected(c.type)<LEVELS[currentLevelIndex].goal[c.type])||collectibles[0];
                  route=pathTo({x:target.x,y:target.y});
                }
                wall+=1000/60;
                advanceVisit(1000/60);
                update();
                if(player.inventory.length&&!alertActive()){
                  // Equipment permits a manual deposit from anywhere.
                  document.getElementById('upgradeHeader').click();
                  closeUpgradePanel();
                  route=[];
                  upgradeSpeed();
                }
              }
              if(!roomGoalMet())throw Error('Incomplete room '+currentLevelIndex);
              return house.events.length;
            };
          `});
        });
      }
      await page.goto('/minigame/'+path);
      const press=el=>isMobile?el.tap():el.click();
      if(game==='whack-a-bug'){
        await expect(page.locator('#high-score-value')).toHaveText('23');
        await press(page.locator('#start-btn'));
      }
      await expect.poll(()=>page.evaluate(()=>localStorage.getItem('retro-test-ledger'))).toBe('[]');
      await page.clock.runFor(100);
      if(game==='whack-a-bug'){
        for(let i=0;i<5;i++){
          const target=challenge.targets[i];
          await press(page.locator('.hole').nth(target.lane));
          await page.clock.runFor(target.until-target.at);
        }
        await page.clock.runFor(20000-challenge.targets[4].until);
        await expect(page.locator('#whack-result')).toBeVisible();
        await expect(page.locator('#high-score-value')).toHaveText('23');
      }else if(game==='ferret-life'){
        for(let i=0;i<4;i++){
          if(i===2) await press(page.locator('#startKitchen'));
          expect(await page.evaluate(()=>window.playRoom())).toBeLessThan(8500);
          await press(page.locator('#upgradeHeader'));
          await press(page.locator('#ferretAdvance'));
          if(!amount){
            const key='retro-ferret-life-checkpoint-v1';
            const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
            const checkpoint=await save();
            expect(checkpoint).toMatchObject({version:3,room:1,furthestRoom:1});
            await page.reload();
            await expect(page.locator('#levelGoal')).toContainText('Dining Room');
            expect(await save()).toEqual(checkpoint);
            expect(await page.evaluate(()=>typeof window.playRoom)).toBe('function');
            await expect(page.evaluate(()=>window.playRoom())).rejects.toThrow('Missing challenge');
            expect(receipts).toEqual([]);
            expect(await ledger()).toEqual([]);
            return;
          }
          if(i===1) await expect.poll(()=>receipts.slice()).toEqual([5]);
        }
      }else if(game==='wizards-mana'){
        const click=page.locator('#click-btn');
        await press(click);
        // Generate ordinary clicks with controlled input spacing, then use live passive ticks.
        await page.evaluate(()=>{
          const clock=performance.now.bind(performance);
          let offset=0;
          performance.now=()=>clock()+offset;
          for(let n=0;n<49;n++){offset+=100;document.getElementById('click-btn').click();}
        });
        for(let n=1;n<=10;n++){
          await press(page.locator('#upgrade-btn'));
          await expect(page.locator('.golem-img')).toHaveCount(n);
          if(n===5) await expect.poll(()=>receipts.slice()).toEqual([4]);
          if(n===10) break;
          // A full second per tick, with the same cost curve as the displayed buttons.
          let cost=50;
          for(let i=0;i<n;i++)cost=Math.floor(cost*1.5);
          await page.clock.runFor(Math.ceil(cost/n)*1000);
        }
        await expect(page.locator('.victory-msg')).toBeVisible();
      }else{
        await press(page.locator('.good-button').first());
        await page.evaluate(()=>{
          let ms=performance.now();
          performance.now=()=>ms;
          window.act=button=>{ms+=125;button.click();};
          for(let i=1;i<50;i++)act(document.querySelector('.good-button'));
        });
        await expect.poll(()=>receipts.slice()).toEqual([4]);
        await page.evaluate(()=>{
          for(let i=50;i<240;i++)act(document.querySelector('.good-button'));
          [6,6,7,7,8,9,10].forEach((level,id)=>{
            for(let n=0;n<level;n++)act(document.querySelectorAll('.map-tile')[id]);
          });
        });
        await expect(page.locator('#kpi')).toContainText('✅ Thriving Community');
      }
      await expect.poll(()=>receipts.slice()).toEqual(amount===2?[2]:amount===15?[5,10]:[4,8]);
      await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP '+amount);
      await page.clock.resume();
      await page.reload();
      await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP '+amount);
      await page.goto('/retro-player-profile.html');
      await expect(page.locator('#xp-text')).toHaveText(amount+' XP total');
      const row=page.locator('#game-records tr').filter({has:page.locator('a[href="minigame/'+path+'"]')});
      await expect(row.locator('td').nth(3)).toHaveText(amount+' XP');
      expect((await ledger()).reduce((n,r)=>n+r.amount,0)).toBe(amount);
    }finally{await db.close();}
  });
}

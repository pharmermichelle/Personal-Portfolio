const {test,expect}=require('./classics-fixtures');
const {install,migrations}=require('../acceptance-db.cjs');

let db;
test.beforeAll(async({isMobile})=>{
  if(!isMobile)return;
  const fixture=await install();
  db=fixture.db;
  await fixture.apply(migrations);
  await db.exec('insert into auth.users values(auth.uid())');
});
test.afterAll(async()=>{await db?.close();});
test.beforeEach(async({page,isMobile})=>{
  test.skip(!isMobile,'Touch acceptance');
  await page.addInitScript(()=>{
    localStorage.setItem('retro-browser-test-session','signed-in');
    if(!localStorage.getItem('retro-test-ledger'))localStorage.setItem('retro-test-ledger','[]');
  });
});
// Mirror the ID ordering used by the real cursor-paginated ledger.
const ledger=async game=>(await db.query('select id,game_id,amount from xp_ledger where game_id=$1 order by id',[game])).rows;
async function hq(page,path,amount){
  await page.goto('/retro-player-profile.html');
  const row=page.locator('#game-records tr').filter({has:page.locator('a[href="'+path+'"]')});
  await expect(row.locator('td').nth(3)).toHaveText(amount+' XP');
  await expect(page.locator('#xp-text')).toHaveText(amount+' XP total');
}

for(const mode of ['2048','mines','scramble','hangman','reaction','dice','four','cards','rps','ttt']){
  test(mode+' touch completion, record reload and HQ',async({page,openClassic})=>{
    test.setTimeout(60000);
    await page.exposeFunction('dailyAcceptance',async({p_game_id:id,p_action:action})=>{
      if(action==='complete')await db.query("update retro_classics_private.daily_runs set started_at=now()-interval '11 seconds' where game_id=$1",[id]);
      const data=(await db.query('select retro_classic_daily_xp($1,$2) as result',[id,action])).rows[0].result;
      return {data,ledger:await ledger(id)};
    });
    if(mode==='reaction')await page.clock.install();
    if(mode==='four')await page.addInitScript(()=>{
      if(!localStorage.getItem('retro-classics-preview-best-four'))
        localStorage.setItem('retro-classics-preview-best-four','5');
    });
    await openClassic(mode,[0]);
    const tap=name=>page.getByRole('button',{name,exact:typeof name==='string'}).tap({timeout:4000});
    await expect(page.locator('#xp-state')).toContainText('Finish all rounds');
    switch(mode){
      case '2048':
        await tap(/Left/);
        await page.evaluate(()=>{
          for(let i=0;!done&&i<1500;i++)moveTile(['down','right','up','left'][i%4]);
          if(!done)throw Error('Board still active');
        });
        break;
      case 'mines':
        await page.locator('.mines button').nth(27).tap();
        await page.locator('.mines button').nth(await page.evaluate(()=>[...mineSet][0])).tap();
        break;
      case 'scramble':
        for(let i=0;i<5;i++){
          await page.getByLabel('Your unscrambled word').fill(await page.evaluate(()=>word));
          await tap('Submit');
        }
        break;
      case 'hangman':
        await page.locator('#hm-play').tap();
        for(let i=0;i<5;i++){
          if(i)await tap('Next word');
          for(const letter of new Set(await page.evaluate(()=>word)))await page.locator('.letters button').getByText(letter,{exact:true}).tap();
        }
        break;
      case 'reaction':
        for(let i=0;i<5;i++){
          await tap('Start attempt');
          await page.clock.runFor(1270);
          await tap('TAP NOW!');
        }
        break;
      case 'dice':
        for(const name of ['Chance','Three of a kind','Full house','Large straight','Five of a kind']){
          await tap('Roll (3 left)');await tap(new RegExp('^'+name));
        }
        break;
      case 'four':
      case 'ttt':
        for(let i=0;i<5;i++){
          if(i)await tap('Next board');
          if(mode==='ttt')for(const n of [7,8,9])await tap('Cell '+n+': empty');
          else {
            await tap('Drop disc in column 7');
            await page.evaluate(()=>{
              for(const col of [6,5,4,3,2,1])for(let n=0;n<6&&!done;n++)
                document.querySelectorAll('.four-controls button')[col].click();
            });
          }
        }
        break;
      default:
        for(let i=0;i<10;i++)await tap(mode==='cards'?'Higher':/Paper/);
    }
    await expect(page.locator('#xp-state')).toContainText('+2 XP');
    const best=await page.locator('#best').innerText();
    expect(Number(best)).toBeGreaterThan(0);
    if(mode==='four')expect(best).toBe('5');
    await page.reload();
    await expect(page.locator('#best')).toHaveText(best);
    await expect(page.locator('#xp-state')).toContainText('already earned');
    await hq(page,'minigame/retro-classics/index.html?game='+mode,2);
  });
}

// The local bridge replaces the network gateway. Run the real settlement RPCs
// against synthetic attempts with an aged server clock, never a live account.
async function attachAccount(page,id){
  await page.exposeFunction('testReplay',async body=>{
    expect(body.game_id).toBe(id);
    let data;
    if(body.action==='start'){
      data=(await db.query(`insert into reward_attempts(user_id,game_id,level_number,game_version,created_at)
        values(auth.uid(),$1,$2,'v1',now()-interval '90 seconds') returning id as attempt_id`,[id,body.level||1])).rows[0];
    }else{
      const [rpc,args]=id==='neon-pong'?['claim_pong_match',[body.you,body.cpu,body.rally,body.level]]:
        id==='grass-snake'?['claim_snake_checkpoint',[body.seconds,body.bugs,body.action==='complete']]:
        ['claim_cheese_level',[body.level]];
      data=(await db.query('select '+rpc+'(auth.uid(),$1,'+args.map((_,i)=>'$'+(i+2)).join(',')+') result',
        [body.attempt_id,...args])).rows[0].result;
    }
    return {data,ledger:await ledger(id)};
  });
}

test('Cheese opening touch clear reaches HQ',async({page,context})=>{
  test.setTimeout(60000);
  await attachAccount(page,'cut-the-cheese');
  await page.addInitScript(()=>{
    const original=window.fetch;
    window.fetch=async(url,options)=>{
      if(!String(url).endsWith('/functions/v1/retro-rewards'))return original(url,options);
      const {data,ledger}=await window.testReplay(JSON.parse(options.body));
      localStorage.setItem('retro-test-ledger',JSON.stringify(ledger));
      return new Response(JSON.stringify(data));
    };
  });
  const path='minigame/Cut-the-Cheese/index.html';
  await require('./cheese-driver')(page,context,true,page.viewportSize().width,'/'+path);
  await expect(page.locator('#cheeseRewardStatus')).toContainText('+6 arcade XP');
  await hq(page,path,6);
});

for(const id of ['neon-pong','grass-snake']){
  test(id+' touch start and gameplay report to HQ',async({page})=>{
    const path='minigame/'+id+'/index.html';
    const pong=id==='neon-pong';
    await attachAccount(page,id);
    if(!pong)await page.addInitScript(()=>window.addEventListener('retro-arcade-auth-ready',()=>{
      const auth=window.retroArcadeSupabaseClient.auth;
      const read=auth.getSession.bind(auth);
      auth.getSession=async()=>{
        const result=await read();
        if(result.data.session)result.data.session.access_token='isolated-fixture';
        return result;
      };
    }));
    await page.route('**/'+path,async route=>{
      const response=await route.fetch();
      const html=await response.text();
      const end=html.lastIndexOf('})();');
      const driver=pong?`
        window.runMatch=()=>{
          for(let i=0;i<30000&&state==='running';i++){
            pointerY=ball.y;update(1/120);
          }
          return yourScore;
        };`:`
        window.runMatch=()=>{
          const schedule=requestAnimationFrame;
          try{
            window.requestAnimationFrame=()=>{};
            for(let i=0;i<105;i++)frame(last+100);
          }finally{window.requestAnimationFrame=schedule;}
          return Math.floor(elapsed/1000);
        };`;
      await route.fulfill({response,body:html.slice(0,end)+driver+html.slice(end)});
    });
    await page.goto('/'+path);
    await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP 0');
    await page.locator('#start').tap();
    await expect(page.locator('#overlay')).toBeHidden();
    expect(await page.evaluate(()=>window.runMatch())).toBe(pong?7:10);
    const amount=pong?6:1;
    await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('retro-test-ledger'))[0]?.amount)).toBeTruthy();
    if(pong){
      const record=await page.locator('#record').innerText();
      expect(Number(record)).toBeGreaterThan(0);
      await page.reload();
      await expect(page.locator('#wins')).toHaveText('1');
      await expect(page.locator('#record')).toHaveText(record);
    }
    await hq(page,path,amount);
  });
}

test('Hockey Gear Rush retains locker records and unlock after reload',async({page})=>{
  const key='retro:gear-rush:locker-progress:v2';
  await page.goto('/minigame/hockey-gear-rush/index.html');
  await page.locator('#tutorial-skip').tap();
  await page.locator('#overlay-primary').tap();
  await page.waitForFunction(()=>Number(document.querySelector('#clock-value').textContent.split(':')[1])>=2);
  for(const name of await page.locator('#target-list li span:first-of-type').allTextContents()){
    await page.getByRole('button',{name:'Hockey equipment: '+name,exact:true}).dispatchEvent('click');
  }
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const saved=await read();
  expect(saved.unlocked).toBe(2);
  expect(saved.stars[1]).toBeGreaterThan(0);
  expect(saved.bestTimes[1]).toBeGreaterThan(0);
  expect(saved.collection.length).toBeGreaterThan(0);
  await page.reload();
  expect(await read()).toEqual(saved);
  await expect(page.locator('#level-value')).toHaveText('2 / 15');
  await page.locator('#level-back').tap();
  await expect(page.locator('#best-value')).toHaveText('0:'+String(Math.ceil(saved.bestTimes[1])).padStart(2,'0'));
  await expect(page.locator('#best-stars')).toHaveText('★'.repeat(saved.stars[1])+'☆'.repeat(3-saved.stars[1]));
});

test('Cornhole resumes guest tournament after one pair of throws',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.removeItem('retro-browser-test-session');
    localStorage.setItem('retro-cornhole-tutorial-v1','yes');
  });
  await page.goto('/minigame/retro-classics/index.html?game=cornhole');
  await page.getByRole('button',{name:'STOP AIM'}).tap({timeout:5000});
  await page.getByRole('button',{name:'TOSS NOW!'}).tap();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('retro-cornhole-guest-v2'))?.state.bags[1]===1);
  const before=await page.evaluate(()=>JSON.stringify(corn));
  await page.reload();
  await expect(page.locator('#status')).toContainText('Guest tournament resumed');
  expect(await page.evaluate(()=>JSON.stringify(corn))).toBe(before);
});

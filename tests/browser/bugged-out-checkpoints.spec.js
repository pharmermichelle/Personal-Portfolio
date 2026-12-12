const {test,expect}=require('./fixtures');
const route='/minigame/bugged-out/index.html';
const key='retro-bugged-out-checkpoint-v1';
const initial=()=>({version:1,wave:1,strawberries:3,score:0,upgradeTokens:0,spots:Array.from({length:7},(_,i)=>({locked:i>=4,level:0}))});
async function seed(page,patch={}){
  await page.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key,data:{...initial(),...patch}});
}
async function clickSpot(page,x,y){
  const canvas=page.locator('#gameCanvas');
  await canvas.scrollIntoViewIfNeeded();
  const point=await canvas.evaluate((el,{x,y})=>({x:el.clientLeft+x*el.clientWidth/el.width,y:el.clientTop+y*el.clientHeight/el.height}),{x,y});
  await canvas.click({position:point});
}
const state=page=>page.evaluate(()=>({wave,strawberries,score,upgradeTokens,inBuildPhase,levels:towerSpots.map(s=>towers.find(t=>t.x===s.x&&t.y===s.y)?.level||0),locked:towerSpots.map(s=>s.locked)}));

test('Bugged Out actual build clicks save placement, upgrade and unlocked spots',async({page})=>{
  await page.goto(route);
  await seed(page,{wave:3,strawberries:2,score:50,upgradeTokens:5});
  await page.reload();
  await clickSpot(page,150,100);
  await clickSpot(page,150,100);
  await clickSpot(page,400,100);
  await clickSpot(page,400,100);
  await page.reload();
  const restored=await state(page);
  expect(restored).toMatchObject({wave:3,strawberries:2,score:50,upgradeTokens:1,inBuildPhase:true,levels:[2,0,0,0,1,0,0],locked:[false,false,false,false,false,true,true]});
  expect(await page.evaluate(()=>({range:towers[0].range,fireRate:towers[0].fireRate}))).toEqual({range:120,fireRate:800});
});

test('Bugged Out reload during wave retries original build, not partial rewards',async({page})=>{
  await page.goto(route);
  await clickSpot(page,150,100);
  await page.locator('#startWaveBtn').click();
  await expect(page.locator('#startWaveBtn')).toBeHidden();
  await page.evaluate(()=>{score=20;upgradeTokens=2;strawberries=2;});
  await page.reload();
  expect(await state(page)).toMatchObject({wave:1,strawberries:3,score:0,upgradeTokens:0,inBuildPhase:true,levels:[1,0,0,0,0,0,0]});
  await expect(page.locator('#startWaveBtn')).toBeVisible();
});

test('Bugged Out completed-wave transition saves next wave and earned state',async({page})=>{
  await page.goto(route);
  await clickSpot(page,150,100);
  // Simulate the post-combat state; exercise the real animation-loop completion branch.
  await page.evaluate(()=>{wave=2;inBuildPhase=false;pendingSpawns=0;bugs=[];score=70;upgradeTokens=7;strawberries=2;});
  await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).wave,key)).toBe(2);
  await page.reload();
  expect(await state(page)).toMatchObject({wave:2,strawberries:2,score:70,upgradeTokens:7,inBuildPhase:true,levels:[1,0,0,0,0,0,0]});
  await expect(page.locator('#wave')).toHaveText('Wave: 2');
});

test('Bugged Out reset requires confirmation and removes saved progress',async({page})=>{
  await page.goto(route);
  await clickSpot(page,150,100);
  page.once('dialog',d=>d.dismiss());
  await page.locator('#bugged-reset').click();
  expect((await state(page)).levels[0]).toBe(1);
  page.once('dialog',d=>d.accept());
  await page.locator('#bugged-reset').click();
  await expect.poll(()=>page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
  expect((await state(page)).levels[0]).toBe(0);
});

test('Bugged Out invalid save falls back and storage failure allows play',async({page})=>{
  await page.goto(route);
  await seed(page,{wave:0});
  await page.reload();
  expect(await state(page)).toMatchObject({wave:1,score:0,strawberries:3});
  await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new Error('quota');};});
  await clickSpot(page,150,100);
  expect((await state(page)).levels[0]).toBe(1);
  await expect(page.locator('#bugged-save-status')).toContainText('Saving unavailable');
});

test('Bugged Out defeat retries the last stable checkpoint',async({page})=>{
  await page.goto(route);
  await clickSpot(page,150,100);
  page.on('dialog',d=>d.dismiss());
  await page.locator('#startWaveBtn').click();
  await page.evaluate(()=>{
    strawberries=1;
    score=20;
    upgradeTokens=2;
    const lost=new Bug();
    lost.pathIndex=path.length-1;
    lost.reachedEnd=true;
    bugs=[lost];
  });
  await expect(page.locator('#bugged-retry')).toBeVisible();
  const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('retro-device-scores-v1:bugged-out')));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(20);
  expect(Number.isFinite(Date.parse(records[0].at))).toBe(true);
  await page.locator('#bugged-retry').click();
  await expect(page.locator('#startWaveBtn')).toBeVisible();
  expect(await state(page)).toMatchObject({wave:1,strawberries:3,score:0,upgradeTokens:0,levels:[1,0,0,0,0,0,0]});
});

test('Bugged Out checkpoint is not a finished score and retry creates a distinct terminal result',async({page})=>{
  await page.goto(route);
  await seed(page,{wave:3,score:50,upgradeTokens:5,strawberries:2});
  await page.reload();
  expect(await page.evaluate(()=>localStorage.getItem('retro-device-scores-v1:bugged-out'))).toBeNull();
  page.on('dialog',d=>d.dismiss());
  for(let i=0;i<2;i++){
    await page.locator('#startWaveBtn').click();
    await page.evaluate(()=>{
      strawberries=1;
      score=70;
      const lost=new Bug();
      lost.pathIndex=path.length-1;lost.reachedEnd=true;bugs=[lost];
    });
    await expect(page.locator('#bugged-retry')).toBeVisible();
    if(i===0){await page.locator('#bugged-retry').click();await expect(page.locator('#startWaveBtn')).toBeVisible();}
  }
  const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('retro-device-scores-v1:bugged-out')));
  expect(records).toHaveLength(2);
  expect(new Set(records.map(r=>r.id)).size).toBe(2);
  expect(records.map(r=>r.score)).toEqual([70,70]);
  await page.getByRole('link',{name:'Device score history'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('bugged-out');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(2);
  await expect(page.locator('#device-history-status')).toContainText('retries can start from a saved wave');
});

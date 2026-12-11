const {test,expect}=require('./fixtures');
test('Rink saves completed holes and restores next hole, not manual skips',async({page})=>{
  await page.goto('/minigame/hockey_shooter/index.html');
  await page.evaluate(()=>{strokes=3;onGoalScored();onGoalScored();});
  const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('retro-device-stage-records-v1:rink-putt:1')));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(3);
  await page.reload();
  expect(await page.evaluate(()=>({levelIndex,best:best[0],strokes}))).toEqual({levelIndex:1,best:3,strokes:0});
  await page.evaluate(()=>nextLevel());
  await page.reload();
  expect(await page.evaluate(()=>levelIndex)).toBe(1);
});
test('Fallen Grid saves completed sector and retries its next checkpoint',async({page})=>{
  await page.goto('/minigame/Tide-Tetris/index.html');
  await page.evaluate(()=>{
    board=createMatrix(COLS,ROWS);
    board[ROWS-1]=Array.from({length:COLS},(_,i)=>i===0?null:{type:'garbage1',solid:true});
    linesCleared=2; score=200;
    currentPiece={x:0,y:ROWS-1,matrix:[[1]],shapeId:'I'};
    drop();
  });
  await page.reload();
  expect(await page.evaluate(()=>({level,linesCleared,score}))).toEqual({level:2,linesCleared:3,score:300});
  await page.evaluate(()=>{linesCleared=4;score=500;});
  await page.locator('#restartBtn').click();
  expect(await page.evaluate(()=>({level,linesCleared,score}))).toEqual({level:2,linesCleared:3,score:300});
  await page.locator('details.instructions summary').click();
  page.once('dialog',d=>d.accept());
  await page.locator('#newCampaignBtn').click();
  expect(await page.evaluate(()=>({level,linesCleared,score}))).toEqual({level:1,linesCleared:0,score:0});
});
 
test('invalid checkpoint data safely starts a fresh game',async({page})=>{
  await page.goto('/minigame/hockey_shooter/index.html');
  await page.evaluate(()=>localStorage.setItem('retro-rink-checkpoint-v1','{"version":1,"next":999,"best":[]}'));
  await page.reload();
  expect(await page.evaluate(()=>levelIndex)).toBe(0);
  await page.goto('/minigame/Tide-Tetris/index.html');
  await page.evaluate(()=>localStorage.setItem('retro-fallen-grid-checkpoint-v1','broken'));
  await page.reload();
  expect(await page.evaluate(()=>({level,score}))).toEqual({level:1,score:0});
});

test('Fallen Grid records a terminal attempt but not checkpoint reloads',async({page})=>{
  await page.goto('/minigame/Tide-Tetris/index.html');
  await page.evaluate(()=>{
    localStorage.setItem('retro-fallen-grid-checkpoint-v1',JSON.stringify({version:1,level:2,lines:3,score:300,complete:false}));
  });
  await page.reload();
  expect(await page.evaluate(()=>localStorage.getItem('retro-device-scores-v1:fallen-grid'))).toBeNull();
  await page.evaluate(()=>{score=500;endGame();endGame();});
  const results=await page.evaluate(()=>JSON.parse(localStorage.getItem('retro-device-scores-v1:fallen-grid')));
  expect(results).toHaveLength(1);
  expect(results[0].score).toBe(500);
  await page.locator('#restartBtn').click();
  expect(await page.evaluate(()=>score)).toBe(300);
  await page.evaluate(()=>{score=600;endGame();});
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('retro-device-scores-v1:fallen-grid')).map(r=>r.score))).toEqual([600,500]);
  await page.getByRole('link',{name:'Device score history'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('fallen-grid');
  await expect(page.locator('#device-history-status')).toContainText('terminal campaign points');
});

test('Rink history filters by hole and puts the fewest strokes first',async({page})=>{
  await page.goto('/minigame/hockey_shooter/index.html');
  await page.evaluate(()=>{
    RetroStageHistory.record('rink-putt',1,5,'first');
    RetroStageHistory.record('rink-putt',1,2,'second');
    RetroStageHistory.record('rink-putt',2,4,'third');
  });
  await page.getByRole('link',{name:'Device hole records'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('rink-putt');
  await expect(page.locator('#device-history-stage')).toHaveValue('1');
  await expect(page.locator('#device-history-rows tr').nth(0).locator('td').nth(1)).toHaveText('2');
  await expect(page.locator('#device-history-rows tr').nth(1).locator('td').nth(1)).toHaveText('5');
  await page.locator('#device-history-stage').selectOption('2');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-rows tr td').nth(1)).toHaveText('4');
  await page.locator('#device-history-game').selectOption('memory-match');
  await expect(page.locator('#device-history-stage-field')).toBeHidden();
});

test('Gear Rush room history renders tenths of a second and keeps rooms separate',async({page})=>{
  await page.goto('/minigame/hockey-gear-rush/index.html');
  await page.evaluate(()=>{
    localStorage.setItem('retro:gear-rush:locker-progress:v2',JSON.stringify({version:2,unlocked:1,bestTimes:{1:1},stars:{},matches:1,cleanups:0,collection:[]}));
    RetroStageHistory.record('hockey-gear-rush',1,123,'one');
    RetroStageHistory.record('hockey-gear-rush',1,95,'two');
    RetroStageHistory.record('hockey-gear-rush',2,151,'three');
  });
  if(await page.locator('#tutorial-skip').isVisible())await page.locator('#tutorial-skip').click();
  await page.getByRole('link',{name:'Device Rush room records'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('hockey-gear-rush');
  await expect(page.locator('#device-history-stage')).toHaveValue('1');
  await expect(page.locator('#device-history-stage-field label')).toHaveText('Choose a room');
  await expect(page.locator('#device-history-rows tr').nth(0).locator('td').nth(1)).toHaveText('9.5');
  await expect(page.locator('#device-history-rows tr').nth(1).locator('td').nth(1)).toHaveText('12.3');
  await expect(page.locator('#device-history-legacy')).toHaveText('');
  await expect(page.locator('#device-history-status')).toContainText('Only unassisted Rush clears');
  await page.locator('#device-history-stage').selectOption('2');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-rows tr td').nth(1)).toHaveText('15.1');
});

test('Cut the Cheese history displays fewest shots by level and discloses assistance',async({page})=>{
  await page.goto('/minigame/Cut-the-Cheese/index.html');
  await page.evaluate(()=>{
    RetroStageHistory.record('cut-the-cheese',1,9,'cheese-a');
    RetroStageHistory.record('cut-the-cheese',1,5,'cheese-b');
    RetroStageHistory.record('cut-the-cheese',2,8,'cheese-c');
  });
  await page.getByRole('link',{name:'Device level shot records'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('cut-the-cheese');
  await expect(page.locator('#device-history-stage')).toHaveValue('1');
  await expect(page.locator('#device-history-rows tr').nth(0).locator('td').nth(1)).toHaveText('5');
  await expect(page.locator('#device-history-rows tr').nth(1).locator('td').nth(1)).toHaveText('9');
  await expect(page.locator('#device-history-status')).toContainText('Tools and time extensions are allowed');
  await page.locator('#device-history-stage').selectOption('2');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-rows tr td').nth(1)).toHaveText('8');
});

test('Claws records a simulated victorious battle in its level history',async({page})=>{
  await page.goto('/minigame/claws-vs-paws/index.html?test=1');
  await page.getByRole('button',{name:'Got it!',exact:true}).click();
  await page.getByRole('button',{name:'🐾 Paw-some! Got It',exact:true}).click();
  await page.getByRole('button',{name:'Close menu',exact:true}).click();
  await page.locator('#startBtn').click();
  const records=await page.evaluate(()=>{
    window.__gameTest.tick(2);
    if(!window.__gameTest.simulateVictory())throw Error('Battle not active');
    return RetroStageHistory.read('claws-vs-paws',1);
  });
  expect(records).toHaveLength(1);
  expect(records[0].score).toBeGreaterThanOrEqual(20);
  await page.goto('/retro-player-profile.html?game=claws-vs-paws&stage=1#device-score-history');
  await expect(page.locator('#device-history-stage')).toHaveValue('1');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-status')).toContainText('excluding bonus missions');
});

test('Wizard forge tenth golem purchase records once and survives reload',async({page})=>{
  await page.clock.install();
  await page.addInitScript(()=>{
    if(sessionStorage.getItem('wizard-history-seeded'))return;
    sessionStorage.setItem('wizard-history-seeded','1');
    localStorage.setItem('retro-wizard-mana-checkpoint-v1',JSON.stringify({
      version:1,coins:5000,totalManaCollected:10000,golemCount:9,lastManaMilestone:10000,surgeUntil:0,tomeUntil:0,cooldownUntil:0
    }));
  });
  await page.goto('/minigame/clickgame.html');
  await expect(page.locator('#cps')).toHaveText('9');
  expect(await page.evaluate(()=>RetroStageHistory.read('wizards-mana',1))).toEqual([]);
  await page.locator('#upgrade-btn').click();
  await expect(page.locator('#cps')).toHaveText('10');
  const records=await page.evaluate(()=>RetroStageHistory.read('wizards-mana',1));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBeGreaterThanOrEqual(10000);
  await page.reload();
  await expect(page.locator('#cps')).toHaveText('10');
  expect(await page.evaluate(()=>RetroStageHistory.read('wizards-mana',1))).toEqual(records);
  await page.goto('/retro-player-profile.html?game=wizards-mana#device-score-history');
  await expect(page.locator('#device-history-game')).toHaveValue('wizards-mana');
  await expect(page.locator('#device-history-stage-field')).toBeHidden();
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-status')).toContainText('tenth golem purchase');
});

test('Revive Nature records new plot restoration milestones, not repeated harvests or reloads',async({page})=>{
  await page.goto('/minigame/Revive-nature/revive-index.html');
  await page.waitForFunction(()=>typeof BIOMES!=='undefined'&&Object.keys(BIOMES).length===4);
  await page.evaluate(()=>{
    startNewGame('pasture');
    const b=state.biomes.pasture;
    for(let i=0;i<5;i++){b.tiles[i].plant.mature=true;harvestPlant(i);}
    b.tiles[0].plant=createPlant(BIOMES.pasture.layouts[0][0]);b.tiles[0].plant.mature=true;
    harvestPlant(0);
  });
  const records=await page.evaluate(()=>RetroStageHistory.read('revive-nature',1));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(5);
  await page.reload();
  await page.waitForFunction(()=>typeof state!=='undefined'&&state?.biomes?.pasture?.restoredCount===5);
  expect(await page.evaluate(()=>RetroStageHistory.read('revive-nature',1))).toEqual(records);
  await page.goto('/retro-player-profile.html?game=revive-nature&stage=1#device-score-history');
  await expect(page.locator('#device-history-stage option:checked')).toHaveText('Pasture');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-status')).toContainText('newly restored plots');
});

test('Community Garden records new positive-decision goals but not restored growth',async({page})=>{
  await page.goto('/minigame/community-garden.html');
  for(let i=0;i<10;i++)await page.getByRole('button',{name:'Approve Message',exact:true}).click();
  const records=await page.evaluate(()=>RetroStageHistory.read('community-garden',1));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(10);
  await page.reload();
  expect(await page.evaluate(()=>RetroStageHistory.read('community-garden',1))).toEqual(records);
  await page.getByRole('button',{name:'Post Rude Comment',exact:true}).click();
  expect(await page.evaluate(()=>RetroStageHistory.read('community-garden',1))).toEqual(records);
  await page.getByRole('link',{name:'Device growth achievements'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('community-garden');
  await expect(page.locator('#device-history-stage-field')).toBeHidden();
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-status')).toContainText('positive decisions reach growth goals');
});

test('Ferret room transition records banked items once, not restored progress',async({page})=>{
  await page.addInitScript(()=>{
    if(sessionStorage.getItem('ferret-history-seeded'))return;
    sessionStorage.setItem('ferret-history-seeded','1');
    localStorage.setItem('retro-ferret-life-checkpoint-v1',JSON.stringify({version:1,room:0,stash:{apple:11,yarn:5,coin:5},speed:0,capacity:1}));
  });
  await page.goto('/minigame/ferret-life/index.html');
  await expect(page.locator('#moveToNextLevelBtn')).toBeEnabled();
  expect(await page.evaluate(()=>RetroStageHistory.read('ferret-life',1))).toEqual([]);
  await page.locator('#upgradeHeader').click();
  await page.locator('#moveToNextLevelBtn').click();
  const records=await page.evaluate(()=>RetroStageHistory.read('ferret-life',1));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(21);
  await page.reload();
  await expect(page.locator('#levelName')).toContainText('Dining Room');
  expect(await page.evaluate(()=>RetroStageHistory.read('ferret-life',1))).toEqual(records);
  await page.goto('/retro-player-profile.html?game=ferret-life#device-score-history');
  await expect(page.locator('#device-history-stage-field')).toBeHidden();
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-status')).toContainText('work in progress');
});

test('Whack a Bug records a finished round, not an abandoned round',async({page})=>{
  await page.clock.install();
  await page.goto('/minigame/whackgame.html');
  await expect(page.locator('#start-btn')).toBeEnabled();
  await page.locator('#start-btn').click();
  await page.clock.runFor(3000);
  await page.locator('#reset-btn').click();
  expect(await page.evaluate(()=>RetroDeviceScoreHistory.read('whack-a-bug'))).toEqual([]);
  await page.locator('#start-btn').click();
  await page.locator('.hole .bug, .hole .bug-red').first().click();
  const score=Number(await page.locator('#score').textContent());
  expect(score).toBeGreaterThan(0);
  await page.clock.runFor(21000);
  await expect(page.locator('#whack-result')).toBeVisible();
  const records=await page.evaluate(()=>RetroDeviceScoreHistory.read('whack-a-bug'));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(score);
  await page.reload();
  expect(await page.evaluate(()=>RetroDeviceScoreHistory.read('whack-a-bug'))).toEqual(records);
  await page.getByRole('link',{name:'Device round records'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('whack-a-bug');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
});

test('Inbox Hero records a resumed run on last life, not restored game over',async({page})=>{
  await page.addInitScript(()=>{
    if(sessionStorage.getItem('inbox-history-seeded'))return;
    sessionStorage.setItem('inbox-history-seeded','1');
    localStorage.setItem('retro-inbox-hero-checkpoint-v1',JSON.stringify({version:1,score:40,lives:1}));
  });
  await page.goto('/minigame/inbox-hero.html');
  await expect(page.locator('#score')).toHaveText('Score: 40');
  expect(await page.evaluate(()=>RetroDeviceScoreHistory.read('inbox-hero'))).toEqual([]);
  await page.evaluate(()=>{const wrong=['approve','delete','moderate'].find(a=>a!==currentMessage.type);handleAction(wrong);});
  await expect(page.locator('#score')).toHaveText('Score: 35');
  const records=await page.evaluate(()=>RetroDeviceScoreHistory.read('inbox-hero'));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(35);
  await page.reload();
  await expect(page.locator('#game-over')).toContainText('Game Over');
  expect(await page.evaluate(()=>RetroDeviceScoreHistory.read('inbox-hero'))).toEqual(records);
  await page.locator('#inbox-new-run').click();
  expect(await page.evaluate(()=>RetroDeviceScoreHistory.read('inbox-hero'))).toEqual(records);
  await page.getByRole('link',{name:'Device sorting records'}).click();
  await expect(page.locator('#device-history-game')).toHaveValue('inbox-hero');
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
});

test('Lemon Pound Cake records the final upgrade victory, not restored wins',async({page})=>{
  await page.addInitScript(()=>{
    if(sessionStorage.getItem('cake-history-seeded'))return;
    sessionStorage.setItem('cake-history-seeded','1');
    localStorage.setItem('retro-pound-cake-checkpoint-v1',JSON.stringify({version:1,points:30,doubleTakes:100,uninterestedPassers:42,gameWon:false,upgrades:{cake:3,case:3,table:2},purchased:{cake15:true,cake50:true,cake100:true,case15:true,case50:true,case100:true,table15:true,table50:true,table100:false}}));
  });
  await page.goto('/minigame/pound_cake/index.html');
  expect(await page.evaluate(()=>RetroStageHistory.read('lemon-pound-cake',1))).toEqual([]);
  await page.evaluate(()=>tryBuy('table100','table',3));
  await expect(page.locator('#finalUninterested')).toHaveText('42');
  const records=await page.evaluate(()=>RetroStageHistory.read('lemon-pound-cake',1));
  expect(records).toHaveLength(1);
  expect(records[0].score).toBe(42);
  await page.reload();
  await expect(page.locator('#finalUninterested')).toHaveText('42');
  await expect(page.locator('#startGameBtn')).toBeHidden();
  expect(await page.evaluate(()=>RetroStageHistory.read('lemon-pound-cake',1))).toEqual(records);
  await page.locator('#restartBtn').click();
  await expect(page.locator('#winModal')).toBeHidden();
  await expect(page.locator('#startGameBtn')).toBeVisible();
  await page.goto('/retro-player-profile.html?game=lemon-pound-cake#device-score-history');
  await expect(page.locator('#device-history-game')).toHaveValue('lemon-pound-cake');
  await expect(page.locator('#device-history-stage-field')).toBeHidden();
  await expect(page.locator('#device-history-rows tr')).toHaveCount(1);
  await expect(page.locator('#device-history-status')).toContainText('uninterested passers');
});

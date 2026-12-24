const {test,expect}=require('./fixtures');
test('Rink saves completed holes and restores next hole, not manual skips',async({page})=>{
  await page.goto('/minigame/hockey_shooter/index.html');
  await page.evaluate(()=>{strokes=3;onGoalScored();});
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

test('Rink skips an in-flight hole and reports only the scored hole to HQ', async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem('retro-browser-test-session','signed-in');
    window.attempts = [];
    const original = window.fetch;
    window.fetch = async (url,options) => {
      if (!String(url).endsWith('/functions/v1/retro-rewards')) return original(url,options);
      const {action,level,attempt_id} = JSON.parse(options.body);
      window.attempts.push([action,level,attempt_id ?? null]);
      if (action === 'start') {
        if (level === 1) await new Promise(resolve => { window.releaseHole = resolve; });
        return Response.json({attempt_id:'hole-'+level});
      }
      if (level !== 2 || attempt_id !== 'hole-2') return Response.json({}, {status:409});
      localStorage.setItem('retro-test-ledger',JSON.stringify([{id:'001',game_id:'rink-putt',amount:6}]));
      return Response.json({accepted:true,awarded_xp:6});
    };
  });
  await page.goto('/minigame/hockey_shooter/index.html');
  await page.waitForFunction(() => Boolean(window.releaseHole));
  await page.evaluate(() => {
    nextLevel();
    strokes=3;
    onGoalScored();
    onGoalScored();
    window.releaseHole();
  });
  await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP 6');
  expect(await page.evaluate(() => window.attempts.filter(([action])=>action==='complete')))
    .toEqual([['complete',2,'hole-2']]);
  await page.goto('/retro-player-profile.html');
  await expect(page.locator('#game-records tr').filter({hasText:'Rink Putt'}).locator('td').nth(3)).toHaveText('6 XP');
});

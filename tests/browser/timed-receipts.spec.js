const {test,expect}=require('./fixtures');

const games=[
  ['brick-blitz','brick-blitz/index.html','start();','clear();'],
  ['hockey-gear-rush','hockey-gear-rush/gear-rush.js','begin();','elapsed=7; finishRound();'],
  ['rink-putt','hockey_shooter/index.html'],
  ['fallen-grid','Tide-Tetris/index.html'],
];
for(const [id,asset,start,finish] of games){
  test(id+' sends the signed-in clear with the original attempt',async({page})=>{
    const attempts=[];
    await page.addInitScript(()=>{
      localStorage.setItem('retro-browser-test-session','signed-in');
      window.receipts=[];
      window.addEventListener('retro-level-xp',e=>window.receipts.push(e.detail));
    });
    await page.route('**/functions/v1/retro-rewards',async route=>{
      const body=route.request().postDataJSON();
      attempts.push(body);
      // A replay response must not invent any XP.
      await route.fulfill({json:body.action==='start'
        ?{attempt_id:'00000000-0000-4000-8000-000000000002'}
        :{accepted:true,awarded_xp:0}});
    });
    if(start) await page.route('**/minigame/'+asset+'*',async route=>{
      const response=await route.fetch();
      const text=await response.text();
      const anchor=text.lastIndexOf('})();');
      expect(anchor).toBeGreaterThan(0);
      const hooks='window.testStart=()=>{'+start+'};window.testClear=()=>{'+finish+'};';
      await route.fulfill({response,body:text.slice(0,anchor)+hooks+text.slice(anchor)});
    });
    await page.goto('/minigame/'+asset.split('/')[0]+'/index.html');
    await expect(page.locator('#retro-arcade-header #xp-total')).toContainText('XP 2',{timeout:15000});
    if(id==='brick-blitz') await expect(page.locator('#level')).toHaveText('4 / 12');
    if(start) await page.evaluate(()=>window.testStart());
    await page.waitForFunction(()=>receipts.some(r=>r.type==='ready'));
    await page.evaluate(game=>{
      if(window.testClear) window.testClear();
      else if(game==='rink-putt'){strokes=3;onGoalScored();}
      else {
        board=createMatrix(COLS,ROWS);
        board[ROWS-1]=Array.from({length:COLS},(_,i)=>i===0?null:{type:'garbage1',solid:true});
        linesCleared=2; score=200;
        currentPiece={x:0,y:ROWS-1,matrix:[[1]],shapeId:'I'};
        drop();
      }
    },id);
    await page.waitForFunction(()=>receipts.some(r=>r.type==='award'&&r.alreadyEarned&&r.amount===0));
    expect(attempts.filter(a=>a.action==='complete')).toEqual([expect.objectContaining({
      game_id:id,level:id==='brick-blitz'?4:1,attempt_id:'00000000-0000-4000-8000-000000000002',
    })]);
    if(id==="hockey-gear-rush"){
      await page.reload();
      await expect(page.locator("#level-selector-value")).toContainText("Room 2");
    }
  });
}

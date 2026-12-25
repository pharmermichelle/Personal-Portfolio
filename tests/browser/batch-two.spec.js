const {test, expect} = require('./fixtures');

test('Survive 2026 saves terminal records and retains the best on replay', async ({page,isMobile})=>{
  const key = 'retro-survive-2026-record-v1';
  // Exercise the actual spawn, collision, scoring and end-game loop without rendering every frame.
  await page.route('**/survive-2026/main.js*',async route=>{
    const response = await route.fetch();
    const script = await response.text();
    await route.fulfill({response,body:script.replace('function update(dt) {',`
      window.finishSurvival = () => {
        let seed = 1;
        const random = Math.random;
        try {
          Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
          for (let i=0; i<18000 && state.running; i++) update(1/60);
          return state.gameOver;
        } finally { Math.random = random; }
      };
      function update(dt) {`)});
  });
  const start = page.locator('#startBtn');
  const record = () => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto('/minigame/survive-2026/index.html');
  let previous = {score:0,seconds:0};
  for(let i=0;i<2;i++){
    if(isMobile) await start.tap(); else await start.click();
    await expect(page.locator('#startOverlay')).toBeHidden();
    expect(await page.evaluate(()=>window.finishSurvival())).toBe(true);
    await expect(page.locator('#finalStats')).toContainText('Device best score');
    const best = await record();
    expect(best.seconds).toBeGreaterThan(0);
    expect(best.score).toBeGreaterThan(0);
    expect(best.score).toBeGreaterThanOrEqual(previous.score);
    expect(best.seconds).toBeGreaterThanOrEqual(previous.seconds);
    previous = best;
    await page.reload();
    expect(await record()).toEqual(best);
  }
});

test('signed-in launches leave unrelated HQ XP unchanged', async ({page})=>{
  test.setTimeout(60000);
  const submissions = [];
  const {db,player,ledger,invoke}=await require('../replay-fixture.cjs').fixture();
  try {
    await db.query(`insert into xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
      values ($1,'heads-or-tails','fixture','prior',2,1)`,[player]);
    await page.exposeFunction('testReplay',async body=>{
      submissions.push(body);
      const [status,data]=await invoke(body);
      expect(status).toBe(200);
      return {data,ledger:await ledger()};
    });
    await page.addInitScript(()=>{
      localStorage.setItem('retro-browser-test-session','signed-in');
    });
    for(const path of ['claws-vs-paws/index.html','Revive-nature/revive-index.html',
      'survive-2026/index.html','bugged-out/index.html','coastline-cruiser/cruiser.html']){
      await page.goto('/minigame/'+path);
      await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP 2');
    }
    expect(submissions).toEqual(['claws-vs-paws','revive-nature','survive-2026','bugged-out','coastline-cruiser'].map(game_id=>({
      action:'start',version:'objective-v1',game_id
    })));
    expect(await ledger()).toEqual([{id:expect.any(String),game_id:'heads-or-tails',amount:2}]);
    await page.goto('/retro-player-profile.html');
    await page.reload();
    await expect(page.locator('#xp-text')).toHaveText('2 XP total');
    await expect(page.locator('#game-records tr')).toHaveCount(1);
    await expect(page.locator('#game-records tr')).toContainText('Heads or Tails');
  } finally { await db.close(); }
});

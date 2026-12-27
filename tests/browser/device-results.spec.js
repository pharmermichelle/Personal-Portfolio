const {test,expect}=require('./fixtures');

// Exercise the actual end handlers without playing through the entire campaign.
for(const [asset,anchor,body,key,field,value] of [
  ['claws-vs-paws/index.html','function endBattle(won)','enterBattle();endBattle(true);endBattle(true);',
    'claws-vs-paws-castle-clash-v1','level',2],
  ['survive-2026/main.js','function endGame()','resetGame();state.score=123;endGame();',
    'retro-survive-2026-record-v1','score',123],
  ['neon-pong/index.html','function scorePoint(player)','yourScore=6;scorePoint(true);',
    'retro:neon-pong:stats:v1','wins',1],
]){
  test(asset+' guest result survives refresh',async({page})=>{
    await page.route('**/minigame/'+asset+'*',async route=>{
      const response=await route.fetch();
      const source=await response.text();
      expect(source).toContain(anchor);
      await route.fulfill({response,body:source.replace(anchor,'window.testResult=()=>{'+body+'};'+anchor)});
    });
    await page.goto('/minigame/'+asset.split('/')[0]+'/index.html');
    await page.evaluate(()=>window.testResult());
    const saved=()=>page.evaluate(([k,f])=>JSON.parse(localStorage.getItem(k))?.[f],[key,field]);
    expect(await saved()).toBe(value);
    await page.reload();
    expect(await saved()).toBe(value);
  });
}

test('Revive Nature restores inventory from the device',async({page})=>{
  await page.goto('/minigame/Revive-nature/revive-index.html');
  await page.locator("[data-buy-start]").first().click();
  await page.evaluate(()=>{
    state.inventory.water=3;
    const tile=state.biomes[state.currentBiome].tiles[0];
    tile.plant={id:Object.keys(PLANTS)[0],mature:true};
    harvestPlant(0);
    harvestPlant(0);
  });
  await page.reload();
  await page.waitForFunction(()=>state!==null);
  expect(await page.evaluate(()=>state.inventory.water)).toBe(3);
  expect(await page.evaluate(()=>state.totalHarvests)).toBe(1);
});

test('Whack-a-Bug posts the final score before replay',async({page})=>{
  await page.goto('/minigame/whackgame.html');
  await page.locator('#start-btn').click();
  await page.evaluate(()=>{score=7;timeLeft=1;});
  await expect(page.locator('#whack-result-score')).toHaveText('Final score: 7. Best score: 7.');
  await page.reload();
  await expect(page.locator('#high-score-value')).toHaveText('7');
});

test('Snowbound restores a device distance',async({page})=>{
  await page.goto('/minigame/snowbound/index.html');
  await page.evaluate(()=>localStorage.setItem('snowbound.best','120'));
  await page.reload();
  await expect(page.locator('#best')).toHaveText('120 m');
});

test('Acorn restores a prior guest branch',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('acorn-ascent-progress-v2',
    JSON.stringify({level:2,acorns:2,complete:false})));
  await page.goto('/minigame/acorn-ascent/index.html');
  await page.waitForFunction(()=>currentLevel===2&&acornCount===2,null,{timeout:8000});
});

const {test,expect} = require('./fixtures');
const {fixture} = require('../replay-fixture.cjs');
const {PGlite} = require('@electric-sql/pglite');

for (const [game,path,amount] of [
  ['inbox-hero','inbox-hero.html',10],
  ['lemon-pound-cake','pound_cake/index.html',12],
]) {
  test(game+' daily replay through Player HQ', async ({page,isMobile}) => {
    test.setTimeout(120000);
    const backend = await fixture({fixedClock:true});
    const {db,invoke,ledger} = backend;
    let claim, reopened;
    try {
      await page.exposeFunction('testReplay', async body => {
        if (body.action==='complete') {
          claim = body;
          // Align SQL with accelerated gameplay, keeping the same UTC day.
          await db.query("update reward_attempts set created_at=public.fixture_now()-interval '15 minutes' where id=$1",[body.attempt_id]);
        }
        const [status,data] = await invoke(body);
        if (status !== 200) throw Error(JSON.stringify(data));
        return {data,ledger:await ledger()};
      });
      await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
      const now = Date.now();
      await page.clock.install({time:now});
      await page.clock.pauseAt(now+60000);
      await page.goto('/minigame/'+path);
      await expect.poll(()=>page.evaluate(()=>localStorage.getItem('retro-test-ledger'))).toBe('[]');
      await page.clock.runFor(100);
      const press = locator => isMobile ? locator.tap() : locator.click();
      if (game==='inbox-hero') {
        for(let i=0;i<10;i++){
          if (i) await page.clock.runFor(4000);
          const action = await page.evaluate(()=>currentMessage.type);
          await press(page.locator('button.'+action));
        }
      } else {
        await press(page.locator('#startGameBtn'));
        for(let i=0;i<90;i++){
          await page.clock.fastForward(10000);
          if(await page.evaluate(()=>{
            if(startModal.open) startGameBtn.click();
            for(const tier of tiers) if(!tier.button.disabled) tier.button.click();
            return gameWon;
          })) break;
        }
        expect(await page.evaluate(()=>getDoubleTakeChance())).toBe(100);
      }
      await expect.poll(async()=> (await ledger()).length).toBe(1);
      await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP '+amount);
      expect((await invoke(claim))[1].awarded_xp).toBe(0);
      expect((await invoke(claim,'00000000-0000-4000-8000-000000000002'))[0]).toBe(409);
      const [,second] = await invoke({action:'start',game_id:game,version:'replay-v1'});
      const retry = {...claim,attempt_id:second.attempt_id};
      expect((await invoke({...retry,proof:claim.proof.slice(0,-1)}))[0]).toBe(400);
      expect((await invoke(retry))[0]).toBe(409);
      await db.query("update reward_attempts set created_at=public.fixture_now()-interval '15 minutes' where id=$1",[second.attempt_id]);
      expect((await invoke(retry))[1].awarded_xp).toBe(0);
      expect(await ledger()).toHaveLength(1);
      await page.clock.resume();
      await page.goto('/retro-player-profile.html');
      await page.reload();
      await expect(page.locator('#xp-text')).toHaveText(amount+' XP total');
      await expect(page.locator('#game-records tr').filter({has:page.locator('a[href="minigame/'+path+'"]')}).locator('td').nth(3)).toHaveText(amount+' XP');
      reopened = new PGlite({loadDataDir:await db.dumpDataDir()});
      await reopened.exec('set role authenticated');
      expect((await reopened.query('select game_id,amount from xp_ledger')).rows).toEqual([{game_id:game,amount}]);
      await reopened.exec(`reset role;
        create or replace function auth.uid() returns uuid language sql as $$select '00000000-0000-4000-8000-000000000002'::uuid$$;
        set role authenticated`);
      expect((await reopened.query('select * from xp_ledger')).rows).toHaveLength(0);
    } finally {
      await reopened?.close();
      await db.close();
    }
  });
}

test('Whack timed round counts each target once and keeps the best without XP', async ({page,isMobile}) => {
  await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
  const now = Date.now();
  await page.clock.install({time:now});
  await page.clock.pauseAt(now+60000);
  await page.goto('/minigame/whackgame.html');
  const press = locator => isMobile ? locator.tap() : locator.click();
  await expect(page.locator('#high-score-value')).toHaveText('23');
  await press(page.locator('#start-btn'));
  for(let i=0;i<5;i++){
    const hole = page.locator('.hole:has(.bug,.bug-red)').first();
    await press(hole);
    await page.clock.runFor(1000);
  }
  await page.clock.runFor(15000);
  await page.clock.resume();
  await expect(page.locator('#whack-result-score')).toContainText(/Final score: (5|7|9|11|13|15)\. Best score: 23/);
  await page.reload();
  await expect(page.locator('#high-score-value')).toHaveText('23');
  await expect(page.locator('#retro-arcade-header #xp-total')).toHaveText('XP 2');
});

const { test, expect } = require('./fixtures');
const route = '/minigame/pound_cake/index.html';
const save = 'retro-pound-cake-checkpoint-v1';

function checkpoint(points, cake = 0, display = 0, table = 0) {
  const upgrades = { cake, case: display, table };
  const purchased = {};
  for (const [category, level] of Object.entries(upgrades)) {
    [15, 50, 100].forEach((suffix, i) => purchased[category + suffix] = i < level);
  }
  return { version: 1, points, doubleTakes: 12, uninterestedPassers: 7,
    gameWon: false, upgrades, purchased };
}

async function load(page, data) {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  await page.addInitScript(({ save, data }) => {
    if (data && !sessionStorage.seeded) {
      sessionStorage.seeded = 'yes';
      localStorage.setItem(save, JSON.stringify(data));
    }
    window.rolls = 0;
    Math.random = () => { window.rolls++; return 0; };
  }, { save, data });
  await page.goto(route);
}

test('guide, keyboard, responsive widths and hub', async ({ page }) => {
  await load(page);
  await expect(page.locator('#guideTitle')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#startGameBtn')).toBeFocused();
  for (const width of [320, 390, 430, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      startModal.scrollWidth <= startModal.clientWidth)).toBe(true);
  }
  await page.click('#next');
  await page.click('#back');
  for (let i = 0; i < 3; i++) await page.click('#next');
  await page.getByText('Finish', { exact: true }).click();
  await expect(page.locator('#help')).toBeFocused();
  for (const width of [320, 390, 430, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      Array.from(document.querySelectorAll('.compact-btn')).every(b => b.offsetHeight >= 44))).toBe(true);
  }
  await page.reload();
  await expect(page.locator('#startGameBtn')).toHaveText('Play');
  await page.click('#startGameBtn');
  await page.click('#arcade-link');
  await expect(page).toHaveURL(/retro-game-hub.html/);
});

test('help freezes rolls, movement, input and remaining spawn delay', async ({ page }) => {
  await load(page);
  await page.click('#startGameBtn');
  await page.clock.runFor(320);
  const snapshot = () => page.evaluate(() => [
    window.rolls, ...Array.from(document.querySelectorAll('.passer'), p => p.style.translate),
    localStorage.getItem('retro-pound-cake-checkpoint-v1')
  ]);
  const before = await snapshot();
  for (let i = 0; i < 3; i++) {
    await page.click('#help');
    await page.locator('.sheriff-tap-target').first().dispatchEvent('click');
    await page.clock.runFor(4000);
    expect(await snapshot()).toEqual(before);
    await page.keyboard.press('Escape');
  }
  await page.clock.runFor(192);
  await expect(page.locator('.passer')).toHaveCount(1);
  await page.clock.runFor(80);
  await expect(page.locator('.passer')).toHaveCount(2);
  const sheriff = page.locator('.sheriff-tap-target').first();
  await sheriff.press('Enter');
  await sheriff.press('Enter');
  await expect(page.locator('#points')).toHaveText('2');
  await page.clock.runFor(4500);
  await expect(page.locator('#suggestion')).toContainText('Cake');
  const paused = await snapshot();
  await page.locator('#cake15').dispatchEvent('click');
  await page.clock.runFor(5000);
  expect(await snapshot()).toEqual(paused);
  await page.click('#next');
  await expect(page.locator('#cake15')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#points')).toHaveText('1');
  await expect(page.locator('#tip')).toContainText('another category');
  await page.reload();
  await page.click('#startGameBtn');
  await page.clock.runFor(6000);
  await expect(page.locator('#startModal')).toBeHidden();
  await expect(page.locator('#tip')).not.toContainText('another category');
});

test('legacy checkpoint, eligibility, milestone, win, reload and restart', async ({ page }) => {
  await load(page, checkpoint(130, 2));
  await page.click('#startGameBtn');
  await expect(page.locator('#case50')).toBeDisabled();
  await page.click('#cake100');
  await expect(page.locator('#tip')).toContainText('Halfway');
  await page.reload();
  await page.click('#startGameBtn');
  await expect(page.locator('#tip')).not.toContainText('Halfway');
  await expect(page.locator('#points')).toHaveText('100');
  for (const row of ['case', 'table']) {
    for (const suffix of [15, 50, 100]) await page.click('#' + row + suffix);
  }
  await expect(page.locator('#winModal')).toBeVisible();
  await page.reload();
  await expect(page.locator('#finalUninterested')).toHaveText('7');
  await expect(page.locator("#chanceMeter")).toHaveJSProperty("value", 100);
  await page.click('#restartBtn');
  await page.clock.runFor(320);
  await expect(page.locator('.passer')).toHaveCount(1);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), save))
    .toEqual({ ...checkpoint(0), doubleTakes: 0, uninterestedPassers: 0 });
});

for (const storage of ['disabled', 'malformed']) {
  test(storage + ' storage still allows play', async ({ page }) => {
    await page.addInitScript(({ storage, save }) => {
      if (storage === 'disabled') Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Blocked', 'SecurityError'); }
      });
      else localStorage.setItem(save, '{');
    }, { storage, save });
    await load(page);
    await page.click('#startGameBtn');
    await page.clock.runFor(3000);
    await expect(page.locator('#points')).toHaveText('2');
  });
}

test('pause, replay the tutorial, reduced motion and accessible local records', async ({page})=>{
  await load(page,checkpoint(30,3,3,2));
  await page.click('#startGameBtn');
  await page.clock.runFor(320);
  await page.click('#pauseGame');
  const state=()=>page.evaluate(()=>[window.rolls,JSON.stringify([...passerLane.children].map(p=>p.style.translate))]);
  const paused=await state();
  await page.clock.runFor(30000);
  expect(await state()).toEqual(paused);
  await page.getByRole('button',{name:'Resume'}).click();
  await page.clock.runFor(320);
  expect(await state()).not.toEqual(paused);
  await page.click('#help');
  await expect(page.locator('#step')).toContainText('1 of 4');
  await page.getByRole('button',{name:'Skip'}).click();
  await page.click('#table100');
  await expect(page.locator('#resultStats')).toContainText('1 completed');
  expect(await page.locator('#winCard').evaluate(el=>el.getAnimations().length)).toBe(0);
  await page.reload();
  await expect(page.locator('#resultStats')).toContainText('1 completed');
  await page.keyboard.press('Escape');
  await page.click('#reviewResult');
  await expect(page.locator('#winTitle')).toBeFocused();
  await page.click('#restartBtn');
  await page.locator('summary').click();
  await expect(page.locator('.about')).toContainText('Afroman');
});

test('two seeded displays give one daily credit, a notification and persistent verified records',async({page})=>{
  test.setTimeout(120000);
  const {fixture}=require('../replay-fixture.cjs');
  let seed=0, previous;
  const {db,invoke,ledger}=await fixture({fixedClock:true,cakeSeed:()=>++seed});
  try {
    await page.exposeFunction('testLemonRecords',async()=> (await db.query('select * from lemon_records')).rows[0]??null);
    await page.exposeFunction('testReplay',async body=>{
      if(body.action==='complete'){
        await db.query("update reward_attempts set created_at=public.fixture_now()-interval '15 minutes' where id=$1",[body.attempt_id]);
        if(previous) expect((await invoke({...body,proof:previous}))[0]).toBe(400);
        previous=body.proof;
      }
      const [status,data]=await invoke(body);
      expect(status).toBe(200);
      return {data,ledger:await ledger()};
    });
    await page.addInitScript(()=>localStorage.setItem('retro-browser-test-session','signed-in'));
    const now=Date.now();
    await page.clock.install({time:now});
    await page.clock.pauseAt(now+60000);
    await page.goto(route);
    await expect.poll(()=>page.evaluate(()=>run?.actions[0])).toBe(1);
    await page.click('#startGameBtn');
    for (const n of [1,2]){
      if(n===2){
        await page.click('#restartBtn');
        await expect.poll(()=>page.evaluate(()=>run?.actions[0])).toBe(2);
      }
      for(let i=0;i<90;i++){
        await page.clock.fastForward(10000);
        if(await page.evaluate(()=>{
          if(startModal.open) startGameBtn.click();
          for(const tier of tiers) if(!tier.button.disabled) tier.button.click();
          return gameWon;
        }))break;
      }
      await expect(page.locator('#resultNote')).toContainText(n===1?'+12 XP':'The Double Take unlocked!');
      await expect(page.locator('#resultStats')).toContainText(n+' completed');
      const row=(await db.query('select * from lemon_records')).rows[0];
      expect(row.active_ms).toBeGreaterThan(30000*n);
      expect(row.best_misses).toBeLessThanOrEqual(await page.evaluate(()=>uninterestedPassers));
    }
    expect(await ledger()).toHaveLength(1);
    await page.reload();
    await expect(page.locator('#resultNote')).toContainText('2/2 verified');
    await expect(page.locator('#resultStats')).toContainText('2 completed');
    await page.evaluate(()=>window.retroArcadeSupabaseClient.auth.signOut());
    await expect(page.locator('#trophyLink')).toBeHidden();
    await page.evaluate(()=>window.retroArcadeSupabaseClient.auth.signInWithPassword());
    await expect(page.locator('#resultStats')).toContainText('Verified finishes · 2');
  } finally { await db.close(); }
});

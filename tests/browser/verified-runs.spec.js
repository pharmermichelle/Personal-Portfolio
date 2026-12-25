const { test, expect } = require('./fixtures');
const { fixture } = require('../replay-fixture.cjs');

let backend;
test.beforeAll(async () => { backend = await fixture(); });
test.afterAll(async () => { await backend?.db.close(); });

for (const game of ['solitaire','freecell','plinko','snowbound','neon-dispatch']) {
  test(game+' verified completion reaches Player HQ exactly once', async ({page,isMobile}) => {
    const claims = [];
    await page.exposeFunction('testReplay', async body => {
      if (body.action === 'complete') {
        claims.push(body);
        // Simulate elapsed server time for the accelerated browser clock.
        await backend.age(body.attempt_id);
      }
      const [status,data] = await backend.invoke(body);
      if (status !== 200) throw Error(game+' '+JSON.stringify(data));
      return {data,ledger:(await backend.ledger()).filter(row => row.game_id===game)};
    });
    const prior = {
      plinko: ['retro.plinko.best.v1','500'],
      snowbound: ['snowbound.best','2000'],
      'neon-dispatch': ['neon-dispatch:best:'+backend.player,'99999'],
    }[game];
    await page.addInitScript(record => {
      localStorage.setItem('retro-browser-test-session','signed-in');
      if (record && !localStorage.getItem('seeded')) {
        localStorage.setItem(...record);
        localStorage.setItem('seeded','yes');
      }
    }, prior ?? null);
    const now = Date.now();
    await page.clock.install({time:now});
    await page.clock.pauseAt(now+60000);
    await page.goto('/minigame/'+game+'/index.html');
    const header = page.locator('#retro-arcade-header #xp-total');
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('retro-test-ledger'))).toBe('[]');
    await page.clock.runFor(100);
    await expect(header).toHaveText('XP 0');
    const press = locator => isMobile ? locator.tap() : locator.click();
    if (game==='solitaire'||game==='freecell') {
      const free = game==='freecell';
      const pile = i => page.locator('.pile').nth(i).locator('button').last();
      await press(pile(free ? 8 : 0));
      if (free) await press(pile(0));
      await press(page.locator('#undo'));
      expect(claims).toHaveLength(0);
      // Use the same controls for the full deal without 100 viewport scrolls.
      await page.evaluate(free => {
        const click = i => [...document.querySelectorAll('.pile')[i].querySelectorAll('button')].at(-1).click();
        for(let card=0;card<52;card++) {
          const columns = free ? piles : game.piles;
          const from = columns.findIndex(p => p.at(-1)===card);
          if (from===0) click(0);
          click(from||1);
          click((free?4:2)+Math.floor(card/13));
        }
      }, free);
      await expect(page.locator('#won')).toBeVisible();
    } else if (game==='plinko') {
      for (let i=0;i<5;i++) {
        expect(claims).toHaveLength(0);
        await press(page.locator('#action'));
        await page.clock.runFor(6000);
      }
      await expect(page.locator('#action')).toHaveText('Play again');
    } else if (game==='snowbound') {
      await press(page.locator('#play'));
      await page.clock.runFor(4000);
      await press(page.locator('#pause'));
      await page.clock.runFor(12000);
      expect(claims).toHaveLength(0);
      await press(page.locator('#play'));
      await page.clock.runFor(11000);
      await expect(page.locator('#play')).toHaveText('Ski again');
    } else {
      await press(page.locator('#start'));
      await press(page.locator('.stations button').first());
      await page.clock.runFor(11000);
      await expect(page.locator('#status')).toContainText('Shift over');
    }
    const amount = game==='snowbound' ? 1 : 2;
    await expect(header).toHaveText('XP '+amount);
    expect(claims).toHaveLength(1);
    expect((await backend.invoke(claims[0]))[1].awarded_xp).toBe(0);
    expect((await backend.ledger()).filter(row=>row.game_id===game)).toHaveLength(1);
    if (game==='neon-dispatch') {
      // Starting again immediately must await the replacement challenge.
      await press(page.locator('#start'));
      await expect(page.locator('#start')).toHaveText('Pause');
      await press(page.locator('.stations button').first());
      await page.clock.runFor(11000);
      await expect.poll(()=>claims.length).toBe(2);
      expect(claims[1].attempt_id).not.toBe(claims[0].attempt_id);
      expect((await backend.ledger()).filter(row=>row.game_id===game)).toHaveLength(1);
    }
    if (prior) {
      expect(await page.evaluate(key=>localStorage.getItem(key),prior[0])).toBe(prior[1]);
      await expect(page.locator('#best')).toContainText(prior[1]);
    }
    await page.clock.resume();
    await page.goto('/retro-player-profile.html');
    const record = page.locator('#game-records tr').filter({has:page.locator('a[href="minigame/'+game+'/index.html"]')});
    await expect(record.locator('td').nth(3)).toHaveText(amount+' XP');
    await page.reload();
    await expect(page.locator('#xp-text')).toHaveText(amount+' XP total');
  });
}

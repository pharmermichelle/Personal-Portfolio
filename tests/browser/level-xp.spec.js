const { test, expect } = require('./fixtures');

// Exercise real page adapters while an abandoned start is still in flight.
// The fourth route (Rink Putt) uses its actual skip in level-checkpoints.
for (const [id, route, abandoned, target, amount] of [
  ['brick-blitz', 'brick-blitz', 3, 4, 6], // mock cloud save opens level 4
  ['fallen-grid', 'Tide-Tetris', 1, 2, 5],
  ['hockey-gear-rush', 'hockey-gear-rush', 2, 1, 5],
]) {
  test(id + ' reports only the current clear after overlapping starts', async ({ page, isMobile }) => {
    await page.addInitScript(({ id, abandoned, target, amount }) => {
      localStorage.setItem('retro-browser-test-session', 'signed-in');
      if (!location.pathname.startsWith('/minigame/')) return;
      localStorage.setItem('retro-test-ledger', '[]');
      window.claims = [];
      const original = window.fetch;
      window.fetch = async (url, options) => {
        if (!String(url).endsWith('/functions/v1/retro-rewards')) return original(url, options);
        const { game_id, action, level, attempt_id } = JSON.parse(options.body);
        if (action === 'start') {
          if (level === abandoned) await new Promise(resolve => { window.releaseStart = resolve; });
          if (level === target) await new Promise(resolve => { window.releaseTarget = resolve; });
          return Response.json({ attempt_id: id + level });
        }
        window.claims.push([game_id, action, level, attempt_id]);
        if (level !== target || attempt_id !== id + target) return Response.json({}, { status: 409 });
        localStorage.setItem('retro-test-ledger', JSON.stringify([{ id:'001', game_id, amount }]));
        return Response.json({ accepted:true, awarded_xp:amount });
      };
    }, { id, abandoned, target, amount });
    if (id === 'brick-blitz') {
      await page.route('**/minigame/brick-blitz/index.html', async route => {
        const response = await route.fetch();
        const anchor = '})();\n</script>';
        await route.fulfill({ response, body: (await response.text()).replace(anchor,
          'window.clearFixtureLevel = clear;'+anchor) });
      });
    }
    await page.goto('/minigame/' + route + '/index.html');
    const total = page.locator('#retro-arcade-header #xp-total');
    await expect(total).toHaveText('XP 0');
    const press = selector => isMobile ? page.locator(selector).tap() : page.locator(selector).click();
    if (id !== 'fallen-grid') {
      await page.evaluate(level => { void window.RetroLevelXP.begin(level); }, abandoned);
    }
    await page.waitForFunction(() => Boolean(window.releaseStart));
    if (id === 'brick-blitz') {
      await press('#main-button');
      await page.evaluate(() => window.clearFixtureLevel());
    } else if (id === 'fallen-grid') {
      await page.evaluate(() => { level = 2; startLevel(level); });
      await press('#leftBtn');
      await page.evaluate(() => {
        board = createMatrix(COLS, ROWS);
        board[ROWS-1] = Array.from({ length:COLS }, (_,i) => i ? { type:'garbage1', solid:true } : null);
        linesCleared = 5;
        currentPiece = { x:0, y:ROWS-1, matrix:[[1]], shapeId:'I' };
        drop();
      });
    } else {
      await press('#tutorial-skip');
      await press('#overlay-primary');
      await page.waitForFunction(() => Number(document.querySelector('#clock-value').textContent.split(':')[1]) >= 7);
      for (const name of await page.locator('#target-list li span:first-of-type').allTextContents()) {
        await page.getByRole('button', { name:'Hockey equipment: ' + name, exact:true }).dispatchEvent('click');
      }
    }
    await page.waitForFunction(() => Boolean(window.releaseTarget));
    expect(await page.evaluate(() => window.claims)).toEqual([]);
    await page.evaluate(() => window.releaseStart());
    await page.evaluate(() => window.releaseTarget());
    await expect(total).toHaveText('XP ' + amount);
    expect(await page.evaluate(() => window.claims)).toEqual([[id, 'complete', target, id + target]]);
    await page.goto('/retro-player-profile.html');
    await expect(page.locator('#game-records tr')).toHaveCount(1);
    await expect(page.locator('#game-records tr a')).toHaveAttribute('href', 'minigame/' + route + '/index.html');
    await expect(page.locator('#game-records tr td').nth(3)).toHaveText(amount + ' XP');
  });
}

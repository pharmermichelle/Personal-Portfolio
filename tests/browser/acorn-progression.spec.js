const { expect, test } = require('./fixtures');

test('Acorn progression counts verified first clears by UTC day and across history', async ({ page }) => {
  await page.clock.install();
  await page.route('**/minigame/acorn-ascent/main.js*', async route => {
    const response = await route.fetch();
    const script = await response.text();
    const harness = `
window.finishAcornTestBranch = () => {
  acornRewards.completed = async () => ({ awarded_xp: 2 });
  placedPieces = levelData().shapes.map(shape => ({
    shape, row: shape.target.row, col: shape.target.col, blocks: shape.solutionBlocks,
  }));
  checkWin();
};
`;
    await route.fulfill({ response, body: script + '\n' + harness });
  });
  await page.addInitScript(() => localStorage.setItem('retro-browser-test-session', 'signed-in'));
  await page.goto('/minigame/acorn-ascent/');
  await page.waitForFunction(() => Boolean(window.retroArcadeSupabaseClient));
  await page.evaluate(() => {
    const client = window.retroArcadeSupabaseClient;
    const from = client.from.bind(client);
    client.from = table => {
      const base = from(table);
      if (table !== 'xp_ledger') return base;
      const select = base.select.bind(base);
      base.select = columns => {
        if (!columns.includes('created_at')) return select(columns);
        let game;
        let owner;
        let nextPage = false;
        const today = new Date();
        const past = new Date(Date.now() - 86400000);
        const rows = [
          { id: '1', amount: 2, source_key: 'level-clear:acorn-ascent', source_ref: 'level-01', created_at: today },
          { id: '2', amount: 4, source_key: 'level-clear:acorn-ascent', source_ref: 'level-02', created_at: today },
          { id: '3', amount: 6, source_key: 'level-clear:acorn-ascent', source_ref: 'level-03', created_at: past },
        ];
        const query = {
          eq(field, value) { if (field === 'game_id') game = value; if (field === 'user_id') owner = value; return query; },
          order() { return query; },
          limit() { return query; },
          gt() { nextPage = true; return query; },
          then(resolve) { resolve({ data: owner && game === 'acorn-ascent' && !nextPage ? rows : [] }); },
        };
        return query;
      };
      return base;
    };
    window.dispatchEvent(new Event('retro-arcade-xp-updated'));
  });

  const record = key => page.locator(`[data-progression="${key}"]`);
  await expect(record('daily_best')).toHaveText('2 / 10 branches');
  await expect(record('lifetime_best')).toHaveText('3 / 10 branches');
  await expect(record('daily_xp')).toHaveText('6');
  await expect(record('run_xp')).toHaveText('—');
  await page.waitForFunction(() => acornRewards?.userId && !acornSaveInitializing);
  await page.clock.pauseAt(new Date(Date.now() + 500));
  await page.evaluate(() => window.finishAcornTestBranch());
  await expect(record('run_xp')).toHaveText('2');
  await page.clock.runFor(1300);
  await expect(record('run_xp')).toHaveText('—');
  await page.evaluate(() => window.retroArcadeSupabaseClient.auth.signOut());
  await expect(record('daily_best')).toHaveText('—');
  await expect(record('lifetime_best')).toHaveText('—');
});

test('Acorn records successful placements including undone moves and excludes hinted branches', async ({ page }) => {
  await page.clock.install();
  await page.goto('/minigame/acorn-ascent/');
  await page.waitForFunction(()=>typeof levelData==='function'&&!acornSaveInitializing);
  await page.clock.pauseAt(new Date(Date.now()+500));
  const count=await page.evaluate(()=>{
    const shapes=levelData().shapes;
    function place(shape){
      selection={shape,blocks:shape.solutionBlocks.map(b=>[...b])};
      if(!placeSelected({row:shape.target.row,col:shape.target.col}))throw Error('Placement rejected');
    }
    place(shapes[0]);undoPlacement();
    shapes.forEach(place);
    return shapes.length+1;
  });
  const rows=await page.evaluate(()=>RetroStageHistory.read('acorn-ascent',1));
  expect(rows).toHaveLength(1);
  expect(rows[0].score).toBe(count);
  await page.clock.runFor(1300);
  await page.evaluate(()=>{
    if(!revealHint())throw Error('Hint not revealed');
    for(const shape of levelData().shapes){
      selection={shape,blocks:shape.solutionBlocks.map(b=>[...b])};
      if(!placeSelected({row:shape.target.row,col:shape.target.col}))throw Error('Placement rejected');
    }
  });
  expect(await page.evaluate(()=>RetroStageHistory.read('acorn-ascent',2))).toEqual([]);
});

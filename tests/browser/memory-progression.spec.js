const { expect, test } = require('./classics-fixtures');

test('Memory Match shows confirmed daily and run XP without inventing account scores', async ({ page, openClassic }) => {
  await page.addInitScript(() => localStorage.setItem('retro-browser-test-session', 'signed-in'));
  await openClassic('memory', Array.from({ length: 15 }, (_, index) => 15 - index));
  await page.waitForFunction(() => Boolean(window.retroArcadeSupabaseClient));
  await page.evaluate(() => {
    const client = window.retroArcadeSupabaseClient;
    const originalFrom = client.from.bind(client);
    let awarded = false;
    const rpc = client.rpc.bind(client);
    client.rpc = async (name, args) => {
      if (name !== 'retro_classic_daily_xp') return rpc(name, args);
      if (args.p_action === 'start') return { data: { status: 'started', awarded_xp: 0 } };
      const amount = awarded ? 0 : 2;
      awarded = true;
      return { data: { status: amount ? 'awarded' : 'already_awarded', awarded_xp: amount } };
    };
    client.from = table => {
      const base = originalFrom(table);
      if (table !== 'xp_ledger') return base;
      const select = base.select.bind(base);
      base.select = columns => {
        if (!columns.includes('created_at')) return select(columns);
        const filters = new Map();
        let nextPage = false;
        const query = {
          eq(field, value) { filters.set(field, value); return query; },
          order() { return query; },
          limit() { return query; },
          gte() { return query; },
          lt() { return query; },
          gt() { nextPage = true; return query; },
          then(resolve) {
            const matching = filters.get('game_id') === 'memory-match' && filters.has('user_id');
            resolve({ data: matching && awarded && !nextPage ? [
              { id: '1', amount: 2, created_at: new Date().toISOString() },
            ] : [] });
          },
        };
        return query;
      };
      return base;
    };
    window.dispatchEvent(new Event('retro-arcade-xp-updated'));
  });
  const record = key => page.locator(`[data-progression="${key}"]`);
  await expect(record('daily_xp')).toHaveText('0');
  await expect(record('daily_best')).toHaveText('—');
  await expect(record('lifetime_best')).toHaveText('—');

  const cards = page.locator('.memory button');
  for (const earned of ['2', '0']) {
    for (let index = 0; index < 8; index++) {
      await cards.nth(index).click();
      await cards.nth(index + 8).click();
    }
    await expect(record('daily_xp')).toHaveText('2');
    await expect(record('run_xp')).toHaveText(earned);
    await page.getByRole('button', { name: 'New game' }).click();
  }
  await expect(record('run_xp')).toHaveText('—');
  await page.evaluate(() => window.retroArcadeSupabaseClient.auth.signOut());
  await expect(record('daily_xp')).toHaveText('—');
});

const { expect, test } = require('./classics-fixtures');

test('Memory Match restores the saved account board and retries its confirmed XP receipt', async ({ page, openClassic }) => {
  await page.addInitScript(() => {
    const sessionKey = 'retro-browser-test-session';
    if (!sessionStorage.getItem('fixture-initialized')) localStorage.setItem(sessionKey, 'signed-in');
    sessionStorage.setItem('fixture-initialized', 'true');
    window.addEventListener('retro-arcade-auth-ready', () => {
      const client = window.retroArcadeSupabaseClient;
      const original = client.rpc.bind(client);
      client.rpc = async (name, args) => {
        if (name !== 'retro_memory_progress') return original(name, args);
        const key = 'memory-private-fixture';
        const deck = Array.from({ length: 16 }, (_, i) => i % 8);
        let state = JSON.parse(localStorage.getItem(key) || 'null') || {
          board_id: null, revision: null, shown: [], matched: [], guesses: 0,
          daily_best: null, lifetime_best: null, daily_xp: 0, run_xp: null,
        };
        const action = args.p_action;
        if (action === 'new') {
          state = { ...state, board_id: 'account-board', revision: 0, shown: [], matched: [], guesses: 0, run_xp: null };
        } else if (action === 'flip') {
          state.revision++;
          state.shown.push(args.p_index);
          if (state.shown.length === 2) {
            state.guesses++;
            if (deck[state.shown[0]] === deck[state.shown[1]]) {
              state.matched.push(...state.shown);
              state.shown = [];
            }
          }
        } else if (action === 'hide') {
          state.revision++;
          state.shown = [];
        } else if (action === 'finish' && state.run_xp === null) {
          Object.assign(state, { revision: state.revision + 1, run_xp: 2, daily_xp: 2,
            daily_best: state.guesses, lifetime_best: state.guesses });
          localStorage.setItem(key, JSON.stringify(state));
          return { error: { message: 'Fixture response was lost after commit' } };
        }
        localStorage.setItem(key, JSON.stringify(state));
        return { data: { status: 'ok', ...state,
          cards: state.board_id ? deck.map((card, i) => state.matched.includes(i) || state.shown.includes(i) ? card : null) : null } };
      };
    });
  });
  await openClassic('memory', [0]);
  await page.getByRole('button', { name: 'Start account game' }).click();
  const card = (n, name) => page.getByRole('button', { name: `Card ${n}: ${name}`, exact: true });
  const stats = key => page.locator(`[data-progression="${key}"]`);
  await card(1, 'hidden').click();
  await expect(card(1, '🍒')).toBeVisible();
  await page.reload();
  await expect(card(1, '🍒')).toBeVisible();
  await card(2, 'hidden').click();
  await expect(page.getByRole('button', { name: 'Hide cards' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Hide cards' }).click();
  for (let i = 1; i <= 8; i++) {
    await card(i, 'hidden').click();
    await card(i + 8, 'hidden').click();
  }
  await page.getByRole('button', { name: 'Retry account sync' }).click();
  await expect(stats('run_xp')).toHaveText('2');
  await expect(stats('daily_xp')).toHaveText('2');
  await expect(stats('daily_best')).toHaveText('9');
  await expect(stats('lifetime_best')).toHaveText('9');
  await page.reload();
  await expect(stats('run_xp')).toHaveText('2');
  await page.evaluate(() => window.retroArcadeSupabaseClient.auth.signOut());
  await expect(stats('run_xp')).toHaveText('—');
  await expect(card(1, 'hidden')).toBeVisible();
  await page.evaluate(() => window.retroArcadeSupabaseClient.auth.signInWithPassword({}));
  await expect(stats('lifetime_best')).toHaveText('9');
  await expect(card(1, '🍒, matched')).toBeVisible();
});

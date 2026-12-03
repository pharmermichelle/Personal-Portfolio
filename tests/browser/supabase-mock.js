(() => {
  const account = {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'player@example.test',
  };
  const sessionKey = 'retro-browser-test-session';
  const session = () => localStorage.getItem(sessionKey) ? { user: account } : null;
  const subscribers = new Set();
  const emit = (event) => {
    for (const listener of subscribers) listener(event, session());
  };
  const ok = (data) => ({ data, error: null });
  const data = {
    earned_badges: [],
    game_activity: [],
    game_scores: [],
    thanksgiving_2026_activity: null,
    profiles: { username: 'Test Player', avatar_key: null },
    xp_ledger: [{ id: '0001', amount: 2, game_id: 'heads-or-tails' }],
    equipped_cosmetics: [],
    player_inventory: [],
    game_saves: {
      revision: 3,
      save_data: { schemaVersion: 1, payload: { unlocked: 4, score: 250 } },
    },
  };
  const whackSave = { revision: 1, save_data: { schemaVersion: 1, payload: { highScore: 23 } } };
  let completedRuns = 0;

  function simonResult(args) {
    const key = 'retro-test-simon-record';
    const record = JSON.parse(localStorage.getItem(key)) || { best: 0, xp: 0, runs: {} };
    const run = record.runs[args.p_run_id] || { xp: 0, cleared: 0 };
    const result = status => ({
      status, run_xp: run.xp, daily_best: record.best, lifetime_best: record.best,
      daily_xp: record.xp, base_earned: record.best >= 10,
    });
    if (args.p_action === 'record') return ok(result('ready'));
    if (args.p_action === 'prepare') return ok({
      ...result('ready'), sequence: Array(args.p_round).fill(0),
    });
    if (args.p_input.some(color => color !== 0)) return ok(result('lost'));
    if (args.p_round > run.cleared) {
      const award = args.p_round > record.best ? (args.p_round === 10 ? 2 : Number(args.p_round > 10)) : 0;
      run.cleared = args.p_round;
      run.xp += award;
      record.xp += award;
      record.best = Math.max(record.best, args.p_round);
      record.runs[args.p_run_id] = run;
      localStorage.setItem(key, JSON.stringify(record));
    }
    if (localStorage.getItem('retro-test-simon-drop-response') === String(args.p_round)) {
      localStorage.removeItem('retro-test-simon-drop-response');
      return { error: { message: 'Simulated lost response' } };
    }
    return ok(result('cleared'));
  }

  window.supabase = {
    createClient() {
      return {
        auth: {
          getSession: async () => ok({ session: session() }),
          onAuthStateChange(listener) {
            subscribers.add(listener);
            queueMicrotask(() => listener('INITIAL_SESSION', session()));
            return { data: { subscription: { unsubscribe: () => subscribers.delete(listener) } } };
          },
          async signInWithPassword() {
            localStorage.setItem(sessionKey, 'signed-in');
            emit('SIGNED_IN');
            return ok({ user: account, session: session() });
          },
          async signUp() {
            if (localStorage.getItem('retro-test-signup-confirmation') === 'required') {
              return ok({ user: account, session: null });
            }
            return this.signInWithPassword();
          },
          async signOut() {
            localStorage.removeItem(sessionKey);
            emit('SIGNED_OUT');
            return ok(null);
          },
        },
        from(table) {
          if (!Object.hasOwn(data, table)) throw new Error(`Unexpected test table: ${table}`);
          const filters = new Map();
          let update;
          let nextId = null;
          let limit;
          return {
            select() { return this; },
            eq(column, value) { filters.set(column, value); return this; },
            order() { return this; },
            limit(value) { limit = value; return this; },
            gt(column, value) { if (column === 'id') nextId = value; return this; },
            update(fields) { update = fields; return this; },
            async maybeSingle() {
              if (table !== 'game_saves') return ok(data[table]);
              const gameId = filters.get('game_id');
              if (filters.get('user_id') !== account.id || !['brick-blitz', 'whack-a-bug'].includes(gameId)) {
                throw new Error('Unexpected cloud save scope');
              }
              const cloudKey = 'retro-browser-test-cloud:' + gameId;
              const saved = JSON.parse(localStorage.getItem(cloudKey)) ?? (gameId === 'whack-a-bug' ? whackSave : data.game_saves);
              if (!update) return ok(saved);
              if (filters.get('revision') !== saved.revision || update.revision !== saved.revision + 1) {
                throw new Error('Expected cloud save revision check');
              }
              localStorage.setItem(cloudKey, JSON.stringify(update));
              return ok({ revision: update.revision });
            },
            then(resolve, reject) {
              let rows = table === 'game_saves' ? [] : data[table];
              const ledgerSize = Number(localStorage.getItem('retro-test-ledger-size'));
              if (table === 'xp_ledger' && ledgerSize > 0) {
                rows = Array.from({length: ledgerSize}, (_, i) => ({
                  id: String(i + 1).padStart(4, '0'), amount: 2, game_id: 'heads-or-tails',
                }));
              }
              if (table === 'xp_ledger') {
                const simonXP = JSON.parse(localStorage.getItem('retro-test-simon-record'))?.xp ?? 0;
                if (simonXP) rows = [...rows, { id: '9999', amount: simonXP, game_id: 'simon-says' }];
                rows = rows.filter(row => nextId === null || row.id > nextId).slice(0, Math.min(limit ?? 100, 100));
              }
              return Promise.resolve(ok(rows)).then(resolve, reject);
            },
          };
        },
        async rpc(name, args) {
          if (name === 'cornhole_resume') return ok({ status: 'empty', lifetime_holes: 0 });
          if (name === 'retro_cornhole_record') return ok({
            daily_best: 3, lifetime_best: 5, daily_xp: 8, run_xp: 0, next_stage: 4,
          });
          if (name === 'retro_coin_record') return ok({
            daily_best: completedRuns ? 10 : null,
            lifetime_best: completedRuns ? 10 : null,
            daily_xp: completedRuns ? 2 : 0,
          });
          if (name === 'retro_classic_match_progress') {
            const key = 'retro-test-match-' + args.p_game_id;
            const saved = JSON.parse(localStorage.getItem(key)) ?? { count: 0, best: null, xp: 0 };
            const summary = {
              daily_best: saved.best, lifetime_best: saved.best, daily_xp: saved.xp,
              base_earned: saved.count > 0, next_score: saved.count === 1 ? 6 : 10, run_xp: 0,
            };
            switch (args.p_action) {
              case 'record': return ok({ status: 'ready', ...summary });
              case 'start': return ok({ status: 'ready', current_card: 0, ...summary });
              case 'play': return ok({
                status: 'played', outcome: args.p_turn <= (saved.count === 0 ? 4 : 8) ? 'win' : 'loss',
                next_card: args.p_turn, opponent: 2,
              });
              case 'complete': {
                const requested = args.p_run_id !== saved.lastRun;
                const awarded = requested ? (saved.count < 2 ? 2 : 0) : saved.lastXP;
                if (requested) {
                  saved.best = saved.count ? 8 : 4;
                  saved.count++;
                  saved.xp += awarded;
                  saved.lastRun = args.p_run_id;
                  saved.lastXP = awarded;
                  localStorage.setItem(key, JSON.stringify(saved));
                }
                if (saved.count === 2 && requested) throw new Error('Simulated lost completion response');
                return ok({
                  status: 'complete', daily_best: saved.best, lifetime_best: saved.best,
                  daily_xp: saved.xp, base_earned: true, next_score: saved.count === 1 ? 6 : 10, run_xp: awarded,
                });
              }
            }
          }
          if (name === 'retro_simon_progress') return simonResult(args);
          if (name === 'record_game_presence') return ok({ status: 'ok' });
          if (name !== 'retro_coin_daily_xp') throw new Error(`Unexpected test RPC: ${name}`);
          switch (args.p_action) {
            case 'start': return ok({ status: 'started' });
            case 'flip': return ok({ status: 'ok', hit: 0 });
            case 'complete': return ok({ status: 'complete', awarded_xp: completedRuns++ === 0 ? 2 : 0, daily_best: 10 });
            default: throw new Error(`Unexpected coin action: ${args.p_action}`);
          }
        },
      };
    },
  };
})();

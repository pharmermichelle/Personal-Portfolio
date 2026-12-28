const { PGlite } = require('@electric-sql/pglite');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const player = '00000000-0000-4000-8000-000000000001';

// Valid, solvable openings with all 52 cards. Only the deal and random
// stream are controlled. Browser and gateway execute the production rules.
function challenge(game) {
  if(game==='coastline-cruiser')return {seed:1};
  if (['bugged-out','claws-vs-paws','revive-nature','survive-2026','whack-a-bug','community-garden','wizards-mana','ferret-life'].includes(game)) return {seed:7};
  if (game === 'lemon-pound-cake' || game === 'inbox-hero' || game === 'snowbound' || game === 'neon-dispatch') return { seed:1 };
  if (game === 'plinko') return { seeds:[7,13,17,29,41] };
  const free = game === 'freecell';
  const piles = Array.from({length:free ? 16 : 13}, () => []);
  const hidden = piles.map(() => 0);
  let card = 0;
  for (let p=free ? 8 : 6; p<piles.length; p++) {
    const n = free ? (p<12 ? 7 : 6) : p-5;
    for (let i=0;i<n;i++) piles[p].unshift(card++);
    hidden[p] = n-1;
  }
  if (free) return { opening:piles };
  while (card<52) piles[0].unshift(card++);
  return { opening:{piles,hidden,moves:0} };
}

async function fixture({fixedClock=false,cakeSeed}={}) {
  const {handleReplay} = await import('../supabase/functions/retro-rewards/replay.mjs');
  const db = new PGlite();
  const migration = name => fs.readFileSync('supabase/migrations/'+name+'.sql','utf8');
  let replaySql = migration('20261224000000_verified_arcade_runs')+'\n'+migration('20261225000000_progress_receipts')+'\n'+migration('20261226000000_objective_review')+'\n'+migration('20261227000000_objective_policies')+'\n'+migration('20261228000000_daily_objective_activation');
  // Keep accelerated daily rounds away from the real UTC midnight boundary.
  if (fixedClock) replaySql = replaySql.replaceAll('clock_timestamp()', 'public.fixture_now()');
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${player}');
    create function auth.uid() returns uuid language sql as $$select '${player}'::uuid$$;
    grant usage on schema auth to authenticated;
    ${migration('20261118184542_acorn_ascent_reusable_xp_and_cosmetic_rewards').split('CREATE TABLE IF NOT EXISTS public.cosmetic_catalog')[0]}
    ${migration('20261121185312_retro_universal_game_xp_rules_and_server_claims')}
    ${fixedClock ? `
      create function public.fixture_now() returns timestamptz language sql as
        $$select (current_date+1)::timestamp at time zone 'UTC' + interval '12 hours'$$;
      alter table reward_attempts alter column created_at set default public.fixture_now(),
        alter column expires_at set default public.fixture_now()+interval '30 minutes';
    ` : ''}
    ${replaySql}
    create table badge_catalog(badge_id text primary key,game_id text,title text,description text,icon_key text,xp_reward int);
    create table earned_badges(user_id uuid,badge_id text,primary key(user_id,badge_id));
    create table cosmetic_catalog(cosmetic_id text primary key,title text,description text,kind text,rarity text,game_id text,asset_key text,unlock_rule text,is_active boolean);
    create table player_inventory(user_id uuid,cosmetic_id text,source_key text,primary key(user_id,cosmetic_id));
    ${migration('20261229000000_lemon_double_take')}
    ${fixedClock ? migration('20261230000000_midnight_survivor').replaceAll('clock_timestamp()', 'public.fixture_now()') : migration('20261230000000_midnight_survivor')}
  `);
  const admin = {
    async rpc(name, args) {
      const {p_user,p_game,p_attempt,p_active_ms,p_challenge} = args;
      if(name==='claim_lemon_display'){
        try {
          return (await db.query('select claim_lemon_display($1,$2,$3,$4) as data',
            [p_user,p_attempt,p_active_ms,args.p_misses])).rows[0];
        } catch(error) { return {error}; }
      }
      if(name==='progress_event'||name==='objective_event'){
        try{
          return (await db.query(`select ${name}($1,$2,$3,$4,$5) as data`,
            [p_user,p_game,p_attempt,args.p_action,args.p_payload])).rows[0];
        }catch(error){return {error};}
      }
      if (name==='lock_plinko_drop') {
        try {
          return (await db.query('select lock_plinko_drop($1,$2,$3,$4) as data',
            [p_user,p_attempt,args.p_seq,args.p_aim])).rows[0];
        } catch (error) { return {error}; }
      }
      const start = name === 'start_arcade_replay';
      if (!start) assert.equal(name,'claim_arcade_replay');
      try {
        const {rows} = await db.query(start ?
          'select start_arcade_replay($1,$2,$3) as data' :
          'select claim_arcade_replay($1,$2,$3,$4) as data',
          start ? [p_user,p_game,p_challenge] : [p_user,p_game,p_attempt,p_active_ms]);
        return rows[0];
      } catch (error) { return {error}; }
    },
    from(table) {
      assert.equal(table,'reward_attempts');
      const where = {};
      return {
        select() { return this; },
        eq(key,value) { where[key]=value; return this; },
        async maybeSingle() {
          const {rows} = await db.query('select * from reward_attempts where id=$1 and game_id=$2 and user_id=$3 and game_version=$4',
            [where.id,where.game_id,where.user_id,where.game_version]);
          return {data:rows[0]};
        },
      };
    },
  };
  return {
    db, player,
    invoke: (body, owner=player) => handleReplay(admin,owner,body,game=>game==="lemon-pound-cake"&&cakeSeed?{seed:cakeSeed()}:challenge(game)),
    age: id => db.query("update reward_attempts set created_at=now()-interval '2 minutes' where id=$1",[id]),
    ledger: async () => (await db.query('select id,game_id,amount from xp_ledger where user_id=$1 order by id',[player])).rows,
  };
}
module.exports = { fixture, challenge };

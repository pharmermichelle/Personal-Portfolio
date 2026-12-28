// Optional offline audit. See docs/retro-game-hub/xp-integrity.md for setup.
const { PGlite } = require('@electric-sql/pglite');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const directory = 'supabase/migrations/';
function migration(prefix) {
  return fs.readFileSync(directory + fs.readdirSync(directory).find(f => f.startsWith(prefix)), 'utf8');
}

async function audit() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql as
      $$select coalesce(nullif(current_setting('fixture.player',true),''),'00000000-0000-4000-8000-000000000001')::uuid$$;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    insert into auth.users values(auth.uid());
    create table snake_run_records(user_id uuid primary key,best_seconds int,completed_runs int,updated_at timestamptz);
    create table earned_badges(user_id uuid,badge_id text,metadata jsonb,unique(user_id,badge_id));
    create table player_inventory(user_id uuid,cosmetic_id text,source_key text,unique(user_id,cosmetic_id));
    create table reward_attempts(id uuid primary key default gen_random_uuid(), user_id uuid default auth.uid(),
      game_id text, level_number int, game_version text default 'v1', redeemed_at timestamptz,
      created_at timestamptz default now(), expires_at timestamptz default now()+interval '1 hour');
    create schema retro_classics_private;
    create table retro_classics_private.daily_runs(user_id uuid, game_id text, play_day date,
      started_at timestamptz default now(), primary key(user_id,game_id,play_day));
  `);
  await db.exec(migration('20261118184542').split('CREATE TABLE IF NOT EXISTS public.reward_attempts')[0]);
  await db.exec(migration('20261121185312'));
  await db.exec(migration('20261122211700').split('ALTER TABLE')[0]);
  await db.exec(migration('20261123175457').match(/UPDATE public.game_xp_rules[^]*?reward_type='level';/)[0]);
  await db.exec(migration('20261129034809'));
  async function value(sql,args) {
    return Object.values((await db.query(sql,args)).rows[0])[0];
  }
  const count = id => value('select count(*) from xp_ledger where game_id=$1',[id]);
  for (const id of ['higher-or-lower','rock-paper-scissors','tic-tac-toe','five-dice-challenge',
    'memory-match','four-in-a-row','2048','minesweeper','word-scramble','hangman','reaction-time']) {
    const daily = action => value('select retro_classic_daily_xp($1,$2)',[id,action]);
    assert.equal((await daily('complete')).status,'start_required');
    assert.equal((await daily('start')).status,'started');
    assert.equal((await daily('complete')).status,'too_soon');
    await db.query("update retro_classics_private.daily_runs set started_at=now()-interval '11 seconds' where game_id=$1",[id]);
    assert.equal(await count(id),0);
    assert.equal((await daily('complete')).awarded_xp,2);
    assert.equal((await daily('complete')).awarded_xp,0);
    assert.equal(await count(id),1);
    console.log(id, 'daily OK');
  }
  for (const [id,max,base,step,cap] of [
    ['brick-blitz',12,3,1,12],['fallen-grid',30,4,1,18],
    ['rink-putt',10,5,1,15],['hockey-gear-rush',15,5,2,15],
  ]) {
    for (let level=1; level<=max; level++) {
      const start = () => value(`insert into reward_attempts(game_id,level_number,created_at)
        values($1,$2,now()-interval '1 minute') returning id`,[id,level]);
      const claim = attempt => value('select claim_catalog_level(auth.uid(),$1,$2,$3)',[attempt,id,level]);
      const attempt = await start();
      assert.equal(await count(id),level-1);
      assert.equal((await claim(attempt)).awarded_xp, Math.min(cap,base+(level-1)*step));
      await assert.rejects(claim(attempt),/Challenge unavailable/);
      assert.equal((await claim(await start())).awarded_xp,0);
      assert.equal(await count(id),level);
    }
    console.log(id,max,'levels OK');
  }
  await db.exec(migration('20261121172141'));
  await db.exec(migration('20261118184542').match(/CREATE OR REPLACE FUNCTION public.claim_verified_level[^]*?END; \$\$;/)[0]);
  await db.exec(migration('20261122204100').match(/CREATE TABLE IF NOT EXISTS public.pong_player_records[^]*?END;\s*\$function\$;/)[0]);
  await db.exec(migration('20261121230041').split('CREATE OR REPLACE FUNCTION')[0]);
  await db.exec(migration('20261123030613').match(/CREATE OR REPLACE FUNCTION public.claim_snake_checkpoint[^]*$/)[0]);
  await db.exec(migration('20261126141935'));
  const attempt = (id,level=1) => value(`insert into reward_attempts(game_id,level_number,created_at,game_version)
    values($1,$2,now()-interval '1 minute',case when $1='acorn-ascent' then 'v2' else 'v1' end) returning id`,[id,level]);
  for (const id of ['acorn-ascent','cut-the-cheese']) {
    const acorn = id==='acorn-ascent';
    for (const level of acorn ? Array.from({length:10},(_,i)=>i+1) : [1,10,11,200]) {
      const claim = token => value(acorn ? "select claim_verified_level(auth.uid(),$1,'acorn-ascent',$2)"
        : 'select claim_cheese_level(auth.uid(),$1,$2)',[token,level]);
      const before = await count(id);
      const token = await attempt(id,level);
      assert.equal(await count(id),before);
      assert.equal((await claim(token)).awarded_xp,acorn ? level*2 : Math.min(25,4+level*2));
      await assert.rejects(claim(token),/redeemed/);
      assert.equal((await claim(await attempt(id,level))).awarded_xp,0);
      assert.equal(await count(id),before+1);
    }
    console.log(id,'OK');
  }
  assert.equal(await value('select count(*) from earned_badges'),1);
  const pong = await attempt('neon-pong');
  assert.equal(await count('neon-pong'),0);
  const match = () => value('select claim_pong_match(auth.uid(),$1,7,4,12,1)',[pong]);
  assert.equal((await match()).awarded_xp,6);
  await assert.rejects(match(),/claimed/);
  const snake = await attempt('grass-snake');
  assert.equal(await count('grass-snake'),0);
  const checkpoint = () => value('select claim_snake_checkpoint(auth.uid(),$1,20,1,false)',[snake]);
  assert.equal((await checkpoint()).awarded_xp,2);
  assert.equal((await checkpoint()).awarded_xp,0);
  console.log('pong and snake OK');
  const run = await value('select gen_random_uuid()');
  const coin = (action,n=null) => value('select retro_coin_daily_xp($1,$2,$3,0)',[run,action,n]);
  await coin('start');
  assert.equal((await coin('complete')).status,'incomplete');
  assert.equal(await count('heads-or-tails'),0);
  for(let i=1;i<=10;i++) await coin('flip',i);
  await db.exec("update retro_classics_private.coin_runs set started_at=now()-interval '11 seconds'");
  assert.equal((await coin('complete')).awarded_xp,2);
  await coin('complete');
  assert.equal(await count('heads-or-tails'),1);
  console.log('coin OK');
  for(let i=1;i<=40;i++) {
    const progress = (action,input=null) => value('select retro_simon_progress($1,$2,$3,$4)',[action,run,i,input]);
    const {sequence} = await progress('prepare');
    await db.exec('update simon_private.runs set ready_at=now()');
    await progress('submit',sequence);
    await progress('submit',sequence);
    assert.equal(Number(await value("select coalesce(sum(amount),0) from xp_ledger where game_id='simon-says'")), i<10 ? 0 : i-8);
  }
  console.log('Simon OK');
  // Fixed CPU misses. Only the RNG dependency is stubbed.
  await db.exec(`create schema extensions;
    create function extensions.gen_random_bytes(integer) returns bytea language sql as
    $$select decode('63','hex')$$;`);
  await db.exec(migration('20261125224038').split('create or replace function public.cornhole_xp_throw')[0]);
  await db.exec(migration('20261125230054').split('insert into public.cosmetic_catalog')[0]);
  await db.exec(migration('20261126021925'));
  await value('select cornhole_xp_start($1)',[run]);
  for (let seq=1;seq<=4;seq++) {
    await db.exec("update retro_classics_private.cornhole_runs set last_at=now()-interval '2 seconds'");
    const toss = () => value('select cornhole_xp_throw($1,$2,0,72)',[run,seq]);
    assert.equal((await toss()).status,'ok');
    await toss();
    assert.equal(await count('backyard-cornhole'),seq===4 ? 1 : 0);
  }
  assert.equal(await value("select amount from xp_ledger where game_id='backyard-cornhole'"),12);
  console.log('cornhole OK');
  const totals = 'select game_id,sum(amount) as xp from xp_ledger group by game_id order by game_id';
  const expected = (await db.query(totals)).rows;
  assert.equal(expected.length,22);
  const snapshot = await db.dumpDataDir();
  await db.close();
  const reopened = new PGlite({loadDataDir:snapshot});
  await reopened.exec('set role authenticated');
  assert.deepEqual((await reopened.query(totals)).rows,expected);
  await reopened.exec("set fixture.player='00000000-0000-4000-8000-000000000002'");
  assert.deepEqual((await reopened.query(totals)).rows,[]);
  await reopened.exec('reset fixture.player');
  assert.deepEqual((await reopened.query(totals)).rows,expected);
  await reopened.close();
  console.log('22 persisted totals, owner-only reads OK');
}
audit().catch(error => { console.error(error.stack); process.exitCode=1; });

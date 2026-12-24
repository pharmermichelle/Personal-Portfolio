// In-memory PostgreSQL only. No external DB connection.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root=__dirname+'/../../';
const migration=name=>{
  const dir=root+'supabase/migrations/';
  const files=fs.readdirSync(dir).filter(f=>f.includes(name));
  assert.equal(files.length,1);
  return fs.readFileSync(dir+files[0],'utf8');
};
const daily=['higher-or-lower','rock-paper-scissors','tic-tac-toe','five-dice-challenge',
  'memory-match','four-in-a-row','2048','minesweeper','word-scramble','hangman','reaction-time'];

test('catalog receipts reach Trophy Room exactly once',async t=>{
  const {PGlite}=require('@electric-sql/pglite');
  const db=new PGlite();
  t.after(()=>db.close());
  const uid=crypto.randomUUID();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema extensions; create function extensions.gen_random_bytes(integer) returns bytea language sql as $$select decode('63','hex')$$;
    create table badge_catalog(badge_id text primary key,game_id text,title text,description text,icon_key text,xp_reward integer,is_active boolean);
    create table earned_badges(user_id uuid,badge_id text,metadata jsonb,primary key(user_id,badge_id));
    create schema auth; create table auth.users(id uuid primary key);
    insert into auth.users values ('${uid}');
    create function auth.uid() returns uuid language sql as $$select '${uid}'::uuid$$;
  `);
  await db.exec(migration('acorn_ascent_reusable'));
  await db.exec(migration('universal_game_xp'));
  await db.exec(migration('brick_blitz_xp').split('ALTER TABLE')[0]);
  const gear=migration('gear_rush_fifteen');
  await db.exec(gear.slice(gear.indexOf('UPDATE public.game_xp_rules'),gear.indexOf('DO $$')));
  await db.exec(migration('classics_daily_participation'));
  for(const name of ['cheese_ten_level','grass_snake_run_records','grass_snake_live','neon_pong_account','coin_daily_personal','cornhole_score_and','cornhole_resume_and','cornhole_daily_new']) await db.exec(migration(name));
  const snake=migration('retire_legacy_presence');
  await db.exec(snake.slice(snake.indexOf('CREATE OR REPLACE FUNCTION public.claim_snake_checkpoint')));
  await db.exec(migration('simon_daily_progression'));
  const query=async(sql,args=[])=> (await db.query(sql,args)).rows;
  const window={};
  vm.runInNewContext(fs.readFileSync(root+'retro-trophies.js','utf8'),{window});
  async function receipt(game,amount){
    const rows=await query('select * from xp_ledger where game_id=$1',[game]);
    assert.deepEqual(rows.map(r=>r.amount),[amount]);
    const {earned}=window.arcadeEvidence([],[],rows.concat(rows));
    assert(earned.has('debut-'+game));
    assert(!earned.has('return-'+game));
  }
  for(const game of daily) await t.test(game,async()=>{
    const rpc=async action=>(await query('select retro_classic_daily_xp($1,$2) r',[game,action]))[0].r;
    assert.equal((await rpc('complete')).status,'start_required');
    assert.equal((await rpc('start')).status,'started');
    assert.equal((await rpc('complete')).status,'too_soon');
    await query("update retro_classics_private.daily_runs set started_at=now()-interval '11 seconds' where game_id=$1",[game]);
    assert.equal((await rpc('complete')).awarded_xp,2);
    assert.equal((await rpc('start')).status,'already_awarded');
    assert.equal((await rpc('complete')).awarded_xp,0);
    await receipt(game,2);
  });
  for(const [game,xp] of Object.entries({'rink-putt':5,'fallen-grid':4,'brick-blitz':3,'hockey-gear-rush':5})){
    await t.test(game,async()=>{
      const attempt=async()=> (await query("insert into reward_attempts(user_id,game_id,level_number,game_version) values ($1,$2,1,'v1') returning id",[uid,game]))[0].id;
      const claim=async id=>(await query('select claim_catalog_level($1,$2,$3,1) r',[uid,id,game]))[0].r;
      const first=await attempt(), replay=await attempt();
      await assert.rejects(claim(first),/Challenge unavailable/);
      await query("update reward_attempts set created_at=now()-interval '30 seconds' where game_id=$1",[game]);
      assert.equal((await claim(first)).awarded_xp,xp);
      await assert.rejects(claim(first),/Challenge unavailable/);
      assert.equal((await claim(replay)).awarded_xp,0);
      await receipt(game,xp);
    });
  }
  for(const [game,sql,xp] of [
    ['acorn-ascent',"claim_verified_level($1,$2,'acorn-ascent',1)",2],
    ['cut-the-cheese','claim_cheese_level($1,$2,1)',6],
    ['grass-snake','claim_snake_checkpoint($1,$2,10,0,true)',1],
    ['neon-pong','claim_pong_match($1,$2,3,7,0,1)',1],
  ]) await t.test(game,async()=>{
    const [{id}]=await query("insert into reward_attempts(user_id,game_id,level_number,game_version,created_at) values ($1,$2,1,$3,now()-interval '30 seconds') returning id",[uid,game,game==='acorn-ascent'?'v2':'v1']);
    const claim=()=>query('select '+sql,[uid,id]);
    await claim();
    await assert.rejects(claim(),/redeemed|completed|claimed/);
    if(game==='grass-snake') assert.deepEqual(await query("select amount from xp_ledger where game_id='grass-snake'"),[{amount:xp}]);
    else await receipt(game,xp);
  });
  await t.test('heads-or-tails',async()=>{
    const id=crypto.randomUUID();
    const rpc=(action,n=null)=>query('select retro_coin_daily_xp($1,$2,$3,0)',[id,action,n]);
    await rpc('start');
    for(let n=1;n<=10;n++) await rpc('flip',n);
    await db.exec("update retro_classics_private.coin_runs set started_at=now()-interval '12 seconds'");
    await rpc('complete');
    await rpc('complete');
    const rows=await query("select * from xp_ledger where game_id='heads-or-tails'");
    assert.deepEqual(rows.map(r=>r.amount),[2]);
    assert(!window.arcadeEvidence([],[],rows).earned.has('debut-heads-or-tails'));
  });
  await t.test('simon-says',async()=>{
    const id=crypto.randomUUID();
    for(let round=1;round<=11;round++){
      const [{r}]=await query("select retro_simon_progress('prepare',$1,$2) r",[id,round]);
      await db.exec("update simon_private.runs set ready_at=now()-interval '1 second'");
      const submit=()=>query("select retro_simon_progress('submit',$1,$2,$3)",[id,round,r.sequence]);
      await submit();
      if(round===11) await submit();
    }
    const rows=await query("select * from xp_ledger where game_id='simon-says' order by amount");
    assert.deepEqual(rows.map(r=>r.amount),[1,2]);
    assert(window.arcadeEvidence([],[],rows).earned.has('debut-simon-says'));
  });
  await t.test('backyard-cornhole',async()=>{
    const id=crypto.randomUUID();
    await query('select cornhole_xp_start($1)',[id]);
    // Fixed CPU rolls of 99 miss every throw.
    for(let n=1;n<=40;n++){
      await db.exec("update retro_classics_private.cornhole_runs set last_at=now()-interval '2 seconds'");
      const toss=()=>query('select cornhole_xp_throw($1,$2,0,72)',[id,n]);
      await toss();
      await toss();
      if(n===3 || n===40){
        const [{r}]=await query("select cornhole_resume() r");
        assert.equal(r.status,'ok');
        assert.equal(r.run_id,id);
        assert.equal(r.history.length,n);
        assert.equal(r.finished,n===40);
      }
    }
    const rows=await query("select * from xp_ledger where game_id='backyard-cornhole'");
    assert.equal(rows.reduce((s,r)=>s+r.amount,0),130);
    assert(window.arcadeEvidence([],[],rows).earned.has('debut-backyard-cornhole'));
  });
  await t.test('presence accepts the 33 tracked routes without granting XP',async()=>{
    await db.exec(migration('game_activity_heartbeat').split('ALTER TABLE')[0]);
    const brick=migration('brick_blitz_xp');
    await db.exec(brick.slice(brick.indexOf('ALTER TABLE'),brick.indexOf('DO $body$')));
    const presence=id=>query("select record_game_presence($1,'start')",[id]);
    await assert.rejects(presence('2048'),/game_activity_game_id_check/);
    const before=await query('select count(*) from xp_ledger');
    await db.exec(migration('classics_activity_ids'));
    vm.runInNewContext(fs.readFileSync(root+'retro-game-catalog.js','utf8'),{window});
    for(const {id} of window.RetroGameCatalog){
      if(['freecell','snowbound','plinko','neon-dispatch','solitaire'].includes(id)) continue;
      await presence(id);
      await presence(id);
    }
    assert.equal((await query('select * from game_activity where visits=1')).length,33);
    assert.deepEqual(await query('select count(*) from xp_ledger'),before);
    await assert.rejects(presence('unknown'),/Unknown game identifier/);
  });
  await t.test('consent and game filters on the ledger leaderboard',async()=>{
    await db.exec(`
      create table profiles(id uuid,username text);
      create table leaderboard_preferences(user_id uuid,opted_in boolean);

      insert into leaderboard_preferences values ('${uid}',false);
    `);
    await db.exec(migration('leaderboard_null_limit'));
    const board=(metric,id)=>query("select metric_value::int from arcade_leaderboard($1,$2,20)",[metric,id]);
    assert.deepEqual(await board('xp',null),[]);
    await db.exec('update leaderboard_preferences set opted_in=true');
    const total=await query('select sum(amount)::int metric_value from xp_ledger');
    assert.deepEqual(await board('xp',null),total);
    for(const {game_id:id} of await query('select game_id from game_xp_rules where enabled')){
      const expected=await query('select sum(amount)::int metric_value from xp_ledger where game_id=$1',[id]);
      assert.deepEqual(await board('xp',id),expected,id);
    }
    assert.deepEqual(await board('snake_survival','grass-snake'),[{metric_value:10}]);
    for(const id of ['brick-blitz','rink-putt','fallen-grid','hockey-gear-rush'])
      assert.deepEqual(await board('level',id),[{metric_value:1}]);
  });
  await t.test('no daily or timed fallback for ineligible games',async()=>{
    vm.runInNewContext(fs.readFileSync(root+'retro-game-catalog.js','utf8'),{window});
    const credited=new Set((await query('select distinct game_id from xp_ledger')).map(r=>r.game_id));
    assert.equal(credited.size,22);
    assert.equal(window.RetroGameCatalog.length,38);
    for(const {id} of window.RetroGameCatalog.filter(g=>!credited.has(g.id))){
      await assert.rejects(query("select retro_classic_daily_xp($1,'start')",[id]),/Invalid classic request/);
      await assert.rejects(query('select claim_catalog_level($1,$2,$3,1)',[uid,crypto.randomUUID(),id]),/Unsupported award/);
    }
    await db.exec('set role anon');
    await assert.rejects(query('select * from xp_ledger'),/permission denied/);
    await assert.rejects(query("select retro_classic_daily_xp('2048','start')"),/permission denied/);
    await db.exec('reset role; set role authenticated');
    await assert.rejects(query("select claim_catalog_level($1,$2,'rink-putt',1)",[uid,crypto.randomUUID()]),/permission denied/);
  });
});

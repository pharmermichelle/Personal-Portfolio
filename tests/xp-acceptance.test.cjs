const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {install,migrations,owner}=require('./acceptance-db.cjs');
const baseline=migrations.filter(f=>f<'20261224');
const changes=migrations.slice(baseline.length);
const rules="select game_id,enabled,base_xp,step_xp,cap_xp,verification_tier from game_xp_rules order by 1";

test('ordered clean schema and populated main upgrade agree, rollback retains player evidence',async t=>{
  const {db,apply,rows}=await install(t);
  assert.equal(new Set(migrations.map(f=>f.slice(0,14))).size,migrations.length);
  await apply(baseline);
  const before=await rows(rules);
  await db.exec("begin");
  await apply(changes);
  const clean=await rows(rules);
  // A disabled generic row may have a separate, service-only claim function.
  const games=JSON.parse(fs.readFileSync('retro-player-profile.js','utf8').split('const GAMES = ')[1].split(';')[0]);
  const paths=new Set(clean.filter(r=>r.enabled).map(r=>r.game_id));
  const functions=await rows(`select proname,prosrc,has_function_privilege('authenticated',oid,'execute') as client,
    has_function_privilege('service_role',oid,'execute') as service from pg_proc where pronamespace='public'::regnamespace`);
  const endpoint=(name,client)=>{
    const fn=functions.find(f=>f.proname===name);
    assert.ok(fn,name);
    assert.equal(fn.client,client,name);
    if(!client)assert.ok(fn.service,name);
    return fn.prosrc;
  };
  for(const [id,name] of Object.entries({'acorn-ascent':'claim_verified_level','cut-the-cheese':'claim_cheese_level',
      'heads-or-tails':'retro_coin_daily_xp','simon-says':'retro_simon_progress','backyard-cornhole':'cornhole_xp_throw'})){
    endpoint(name,!['acorn-ascent','cut-the-cheese'].includes(id));
    paths.add(id);
  }
  const classic=endpoint('retro_classic_daily_xp',true);
  const replay=endpoint('claim_arcade_replay',false);
  const {replayGames}=await import('../supabase/functions/retro-rewards/replay.mjs');
  for(const [,id,path] of games){
    if(path.includes('retro-classics/')&&classic.includes("'"+id+"'"))paths.add(id);
    if(replayGames.includes(id)&&replay.includes("'"+id+"'"))paths.add(id);
  }
  for(const name of ['objective_event','progress_event','start_arcade_replay'])endpoint(name,false);
  assert.equal(paths.size,38);
  assert.deepEqual(paths,new Set(games.map(([,id])=>id)));
  for(const r of before.filter(r=>r.enabled))assert.deepEqual(clean.find(c=>c.game_id===r.game_id),r);
  await db.exec("rollback");
  assert.deepEqual(await rows(rules),before);
  assert.deepEqual(await rows("select proname from pg_proc where proname='objective_event'"),[]);
  await db.exec(`
    insert into auth.users values ('${owner}');
    insert into game_saves(user_id,game_id,save_data) values(auth.uid(),'ferret-life','{"chapter":1}');
    insert into game_scores(user_id,game_id,score) values(auth.uid(),'acorn-ascent',999999);
  `);
  for(const [game,version,claim,badge] of [
    ['acorn-ascent','v2',"claim_verified_level(auth.uid(),id,'acorn-ascent',level_number)",'acorn-complete'],
    ['cut-the-cheese','v1','claim_cheese_level(auth.uid(),id,level_number)','cheese-ten-levels']
  ]){
    for(const level of [1,2,3,4,5,6,7,8,9,9,10,10]){
      await db.exec(`insert into reward_attempts(user_id,game_id,game_version,level_number,created_at)
        values(auth.uid(),'${game}','${version}',${level},clock_timestamp()-interval '10 seconds');
        select ${claim} from reward_attempts where game_id='${game}' and redeemed_at is null;`);
      const earned=await rows(`select badge_id from earned_badges where badge_id='${badge}'`);
      assert.equal(earned.length,Number(level===10));
    }
  }
  const snapshot=()=>rows(`select ${['profiles','game_saves','game_scores','player_inventory','earned_badges','xp_ledger'].map(table=>
    '(select jsonb_agg(to_jsonb(r) order by to_jsonb(r)) from '+table+' r) as '+table).join(',')}`);
  const preserved=await snapshot();
  assert.ok(preserved[0].player_inventory.length>=2);
  await db.exec('begin');
  await apply(changes);
  assert.deepEqual(await rows(rules),clean);
  await db.exec('rollback');
  assert.deepEqual(await rows(rules),before);
  assert.deepEqual(await snapshot(),preserved);
  const daily = changes.filter(f=>f.startsWith('20261228'));
  await apply(changes.filter(f=>f<'20261228'));
  const previous=await rows(rules);
  await apply(daily);
  assert.deepEqual(previous.filter((r,i)=>JSON.stringify(r)!==JSON.stringify(clean[i])).map(r=>r.game_id),
    ['bugged-out','coastline-cruiser']);
  assert.deepEqual(await rows(rules),clean);
  assert.deepEqual(await snapshot(),preserved);
  await apply(changes.filter(f=>f>='20261229'));
  assert.deepEqual(await rows(rules),clean);
  assert.deepEqual(await rows("select * from arcade_leaderboard('xp')"),[]);
  await db.exec('insert into leaderboard_preferences(user_id,opted_in) values(auth.uid(),true)');
  const total=await rows('select sum(amount) as metric_value from xp_ledger');
  assert.deepEqual(await rows("select metric_value from arcade_leaderboard('xp')"),total);
  await db.exec("set role anon");
  await assert.rejects(db.exec("select objective_event(null,'bugged-out',null,'start','{}')"),/permission denied/);
  await db.exec("reset role; set role authenticated");
  await assert.rejects(db.exec("insert into xp_ledger(user_id,game_id,source_key,source_ref,amount) values(auth.uid(),'bugged-out','x','x',10)"),/permission denied|row-level security/);
  await db.exec("reset role");
  const run=await rows("select objective_event(auth.uid(),'bugged-out',null,'start','{}')->>'attempt_id' as id");
  await db.exec("update game_xp_rules set enabled=false where game_id='bugged-out'");
  await assert.rejects(db.exec(`select objective_event(auth.uid(),'bugged-out','${run[0].id}','complete','{}')`),/Disabled rule/);
  await db.exec("update game_xp_rules set enabled=true where game_id='bugged-out'");
  await apply(daily);
  assert.deepEqual(await rows(rules),clean);
  assert.deepEqual(await snapshot(),preserved);
});

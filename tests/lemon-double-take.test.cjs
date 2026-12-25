const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite');
const {pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');
const {install,migrations,owner}=require('./acceptance-db.cjs');

test('verified display settlement serializes retries, survives upgrades and protects the beret',async t=>{
  const {db,apply,rows}=await install(t);
  await apply(migrations.filter(f=>f<'20261229'));
  await db.exec('insert into auth.users values(auth.uid())');
  // Keep a stable synthetic UTC date, including jobs run at midnight.
  const clock=await rows("select pg_get_functiondef('claim_arcade_replay(uuid,text,uuid,integer)'::regprocedure) as sql");
  await db.exec(clock[0].sql.replaceAll('clock_timestamp()',"'2027-01-02 12:00:00+00'::timestamptz"));
  const start=async seed=>{
    const [{id}]=await rows(`select start_arcade_replay(auth.uid(),'lemon-pound-cake','{"seed":${seed}}') as id`);
    await db.query("update reward_attempts set created_at='2027-01-02 11:50+00',expires_at='2027-01-02 12:20+00' where id=$1",[id]);
    return id;
  };
  const old=await start(1);
  await rows(`select claim_arcade_replay(auth.uid(),'lemon-pound-cake','${old}',120000)`);
  await apply(migrations.filter(f=>f.startsWith('20261229')));
  const next=await start(2);
  const claim=id=>rows(`select claim_lemon_display(auth.uid(),'${id}',180000,17) as result`);
  await db.exec('set role authenticated');
  await assert.rejects(claim(next),/permission denied/);
  await assert.rejects(db.exec('update lemon_records set completed=2'),/permission denied/);
  await assert.rejects(db.exec("insert into player_inventory(user_id,cosmetic_id,source_key) values(auth.uid(),'lemon-beret','fake')"),/permission denied|policy/);
  assert.deepEqual(await rows('select completed from lemon_records'),[{completed:1}]);
  await db.exec('reset role');
  const results=await Promise.all([claim(next),claim(next),claim(old)]);
  assert.deepEqual(results.map(r=>r[0].result.status).sort(),['already_claimed','already_claimed','complete']);
  assert.ok(results.every(r=>r[0].result.awarded_xp===0));
  await claim(await start(3));
  assert.deepEqual(await rows('select completed,active_ms,best_misses from lemon_records'),[{completed:3,active_ms:360000,best_misses:17}]);
  assert.equal((await rows("select amount from xp_ledger where game_id='lemon-pound-cake'"))[0].amount,12);
  assert.equal((await rows("select * from xp_ledger where game_id='lemon-pound-cake'")).length,1);
  assert.equal((await rows("select * from earned_badges where badge_id='lemon-double-take'")).length,1);
  assert.equal((await rows("select * from player_inventory where cosmetic_id='lemon-beret'")).length,1);
  await db.exec("set role authenticated; insert into equipped_cosmetics(user_id,slot,cosmetic_id) values(auth.uid(),'hat','lemon-beret')");
  assert.equal((await rows("select * from equipped_cosmetics where slot='hat'"))[0].user_id,owner);
  const reopened=new PGlite({extensions:{pgcrypto},loadDataDir:await db.dumpDataDir()});
  t.after(()=>reopened.close());
  await reopened.exec('set role authenticated');
  assert.equal((await reopened.query('select completed from lemon_records')).rows[0].completed,3);
  assert.equal((await reopened.query("select * from earned_badges where badge_id='lemon-double-take'")).rows.length,1);
  assert.equal((await reopened.query("select cosmetic_id from equipped_cosmetics where slot='hat'")).rows[0].cosmetic_id,'lemon-beret');
  await db.exec(`reset role; create or replace function auth.uid() returns uuid language sql as $$select '00000000-0000-4000-8000-000000000002'::uuid$$; set role authenticated`);
  for (const table of ['lemon_records','earned_badges','player_inventory','equipped_cosmetics'])
    assert.deepEqual(await rows('select * from '+table),[]);
});

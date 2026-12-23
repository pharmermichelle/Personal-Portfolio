// Combined disabled install, retention boundaries and reverse teardown only.
const {db,setup,alice,bob}=require('./arcade-floor-social.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
  await setup({friends:true,safety:true,emotes:true,disabled:true});
  const rows=async sql=>(await db.query(sql)).rows;
  assert.deepEqual(await rows('select enabled from floor_private.settings'),[{enabled:false}]);
  for(const table of ['players','beta','reports','connections','blocks','emote_limits'])
    assert.equal((await rows('select * from floor_private.'+table)).length,0);
  const [job]=await rows('select * from cron.job');
  assert.equal(job.jobname,'arcade-floor-report-retention');
  assert.equal(job.schedule,'17 3 * * *');
  await db.exec(`insert into floor_private.reports(reporter,subject,reason,resolution,resolved,investigation_ref)
    values ('${alice}','${bob}','spam','resolve',now()-interval '90 days',null),
           ('${bob}','${alice}','harassment','dismiss',now()-interval '89 days',null),
           ('${bob}','${alice}','username','resolve',now()-interval '91 days','CASE_123'),
           ('${bob}','${alice}','exploit',null,null,null)`);
  await assert.rejects(db.transaction(tx=>tx.exec('set local role authenticated; '+job.command)),/permission denied/);
  await db.exec(job.command);
  assert.deepEqual((await rows('select reason from floor_private.reports order by reason')).map(x=>x.reason),
    ['exploit','harassment','username']);
  await db.exec('update floor_private.reports set investigation_ref=null');
  await db.exec(job.command);
  assert.equal((await rows('select * from floor_private.reports')).length,2);
  const doc=fs.readFileSync('docs/retro-game-hub/floor-social.md','utf8');
  const scripts=[...doc.matchAll(/```sql\n([\s\S]*?)```/g)].map(m=>m[1]).filter(sql=>sql.includes('drop function'));
  assert.equal(scripts.length,4);
  for(const sql of scripts.reverse()) await db.exec(sql);
  assert.deepEqual(await rows("select to_regnamespace('floor_private') as ns"),[{ns:null}]);
  assert.equal((await rows('select * from cron.job')).length,0);
  assert.equal((await rows('select * from profiles')).length,2);
  assert.equal((await rows('select * from player_inventory')).length,2);
  console.log('PASS disabled combined install, retention, hold release and reverse teardown');
})().catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(()=>db.close());

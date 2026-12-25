const test = require('node:test');
const assert = require('node:assert/strict');
const {PGlite} = require('@electric-sql/pglite');
const {fixture} = require('./replay-fixture.cjs');

test('Batch 2 cannot redeem client saves, repeat claims or transfer another account attempt', async t=>{
  const {db,player,invoke}=await fixture();
  t.after(()=>db.close());
  const other='00000000-0000-4000-8000-000000000002';
  await db.query('insert into auth.users values ($1)',[other]);
  // Distinct existing ledger markers catch both accidental writes and cross-account reads.
  await db.query(`insert into xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
    values ($1,'inbox-hero','fixture','one',10,1),($2,'lemon-pound-cake','fixture','two',12,1)`,[player,other]);
  const [,run]=await invoke({game_id:'inbox-hero',action:'start',version:'replay-v1'});
  for(const [game,proof] of Object.entries({
    'claws-vs-paws':{level:2,winStreak:1},
    'revive-nature':{restoredCount:25,rewardMilestones:5},
    'survive-2026':{score:1000,seconds:120},
    'bugged-out':{wave:6,pendingSpawns:0,strawberries:3},
    'coastline-cruiser':{score:1000,toothCount:9},
  })){
    const rule=await db.query('select enabled,base_xp,cap_xp,verification_tier from game_xp_rules where game_id=$1',[game]);
    const pending=['bugged-out','coastline-cruiser'].includes(game);
    assert.deepEqual(rule.rows,pending?[{enabled:false,base_xp:0,cap_xp:0,verification_tier:'pending_verifier'}]:
      [{enabled:true,base_xp:4,cap_xp:12,verification_tier:'objective_v1'}]);
    for(const owner of [player,other]){
      for(const action of ['start','complete','complete']){
        const [status]=await invoke({game_id:game,action,attempt_id:run.attempt_id,version:'replay-v1',proof},owner);
        assert.equal(status,400);
      }
      const args=[owner,game,run.attempt_id];
      await assert.rejects(db.query("select start_arcade_replay($1,$2,'{}')",args.slice(0,2)),/Unsupported challenge/);
      await assert.rejects(db.query('select claim_arcade_replay($1,$2,$3,120000)',args),/Invalid replay/);
      await assert.rejects(db.query('select claim_catalog_level($1,$3,$2,1)',args),/Unsupported award/);
    }
  }
  const restored=new PGlite({loadDataDir:await db.dumpDataDir()});
  t.after(()=>restored.close());
  for(const [id,amount] of [[player,10],[other,12],[player,10]]){
    await restored.exec(`reset role;
      create or replace function auth.uid() returns uuid language sql as $$select '${id}'::uuid$$;
      set role authenticated`);
    assert.deepEqual((await restored.query('select user_id,amount from xp_ledger')).rows,[{user_id:id,amount}]);
  }
});

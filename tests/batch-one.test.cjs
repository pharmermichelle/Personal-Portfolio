const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {fixture} = require('./replay-fixture.cjs');

test('local milestones and records cannot enter either XP gateway', async t => {
  const {db, invoke, ledger} = await fixture({fixedClock:true});
  t.after(()=>db.close());
  for(const [game,proof] of Object.entries({
    'whack-a-bug':{seconds:20,hits:5,highScore:15},
    'ferret-life':{chapterComplete:true,secondComplete:true},
    'wizards-mana':{golemCount:10},
    'community-garden':{growthScore:2,gridSize:4},
  })) {
    const rule = await db.query('select enabled,verification_tier from game_xp_rules where game_id=$1',[game]);
    assert.deepEqual(rule.rows,[{enabled:true,verification_tier:'progress_v1'}]);
    for (const action of ['start','complete','complete']) {
      assert.equal((await invoke({action,game_id:game,version:'replay-v1',proof}))[0],400);
    }
    await assert.rejects(db.query("select start_arcade_replay(auth.uid(),$1,'{}')",[game]),/Unsupported challenge/);
    await assert.rejects(db.query('select claim_catalog_level(auth.uid(),gen_random_uuid(),$1,1)',[game]),/Unsupported award/);
  }
  for (const id of ['inbox-hero','lemon-pound-cake']) {
    const [,run] = await invoke({action:'start',version:'replay-v1',game_id:id});
    await db.query('update game_xp_rules set enabled=false where game_id=$1',[id]);
    await db.query("update reward_attempts set created_at=public.fixture_now()-interval '2 minutes' where id=$1",[run.attempt_id]);
    await assert.rejects(db.query('select claim_arcade_replay(auth.uid(),$1,$2,60000)',[id,run.attempt_id]),/Daily reward unavailable/);
  }
  assert.deepEqual(await ledger(),[]);
});

test('daily runs reject fabricated wins and enforce the Inbox accuracy boundary', async () => {
  const {verify} = await import('../supabase/functions/retro-rewards/replay.mjs');
  const types = [...fs.readFileSync('minigame/inbox-hero.html','utf8').matchAll(/type: "(approve|moderate|delete)"/g)].map(m=>m[1]);
  assert.equal(types.length,36);
  const random = retroRunRandom(1);
  const actions = Array.from({length:10},()=>{
    const id = Math.floor(random()*36);
    return [id,types[id]];
  });
  const inbox = () => verify('inbox-hero',{seed:1},actions);
  for (let i=0;i<3;i++) {
    assert.equal(inbox(),36000);
    actions[i][1] = actions[i][1]==='approve'?'delete':'approve';
  }
  assert.throws(inbox);
  const cake = proof => verify('lemon-pound-cake',{seed:1},[1,...proof]);
  assert.throws(()=>cake([[1,'buy','cake']]));
  assert.throws(()=>cake([[1,'tap',1]]));
  assert.throws(()=>cake([[500,'tap',1]]));
  assert.throws(()=>cake([[112501,'buy','cake']]));
});

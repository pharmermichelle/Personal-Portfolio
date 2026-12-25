const {test} = require('node:test');
const assert = require('node:assert/strict');
const {fixture}=require('./replay-fixture.cjs');

test('service-only receipts, timing, concurrent retries, account ownership and caps',async t=>{
  const {db,invoke,player,ledger}=await fixture({fixedClock:true});
  t.after(()=>db.close());
  const other='00000000-0000-4000-8000-000000000002';
  await db.query('insert into auth.users values ($1)',[other]);
  const age=(id,ms)=>db.query("update reward_attempts set created_at=public.fixture_now()-$2*interval '1 millisecond' where id=$1",[id,ms]);
  let game_id;
  const request=(action,body={},owner)=>invoke({action,game_id,version:'progress-v1',...body},owner);
  const start=async()=>{
    const [status,r]=await request('start');
    assert.equal(status,200,JSON.stringify(r));
    return r;
  };
  for(game_id of ['whack-a-bug','wizards-mana','community-garden','ferret-life']){
    const {attempt_id}=await start();
    const data={attempt_id,score:99999,elapsed:900,completed:true,tier:2,proof:[[60000,'win',2]]};
    assert.equal((await request('complete',data,other))[0],409);
    assert.ok((await request('complete',data))[0]>=400);
  }
  assert.deepEqual(await ledger(),[]);
  game_id='whack-a-bug';
  for(let round=0;round<6;round++){
    const {attempt_id,challenge}=await start();
    const hit=slot=>request('hit',{attempt_id,slot,lane:challenge.targets[slot].lane});
    assert.equal((await hit(2))[1].accepted,false);
    for(let slot=0;slot<5;slot++){
      await age(attempt_id,challenge.targets[slot].at+20);
      assert.equal((await hit(slot))[1].accepted,true);
      assert.equal((await hit(slot))[1].accepted,false);
    }
    assert.equal((await request('complete',{attempt_id}))[0],409);
    await age(attempt_id,20000);
    const results=await Promise.all([1,2,3].map(()=>request('complete',{attempt_id})));
    assert.equal(results.reduce((sum,[,r])=>sum+r.awarded_xp,0),round<5?2:0);
  }
  assert.equal((await ledger()).length,5);
  for(game_id of ['community-garden','wizards-mana']){
    const {attempt_id}=await start();
    const proof=[];
    const add=(kind,id=0)=>proof.push([100*(proof.length+1),kind,id]);
    if(game_id==='community-garden'){
      for(let n=0;n<250;n++) add('action');
      [6,6,7,7,8,9,10].forEach((level,i)=>{for(let j=0;j<level;j++)add('upgrade',i);});
    }else{
      for(let n=0;n<10;n++){
        for(let j=0;j<50*1.5**n;j++)add('click');
        add('buy');
      }
    }
    const submit=()=>request('complete',{attempt_id,proof});
    assert.equal((await submit())[0],409);
    await age(attempt_id,proof.at(-1)[0]);
    const instant=proof.map(([,k,id])=>[1,k,id]);
    assert.equal((await request('complete',{attempt_id,proof:instant}))[0],400);
    const results=await Promise.all([submit(),submit()]);
    assert.equal(results.reduce((sum,[,r])=>sum+r.awarded_xp,0),12);
    const repeat=await start();
    await age(repeat.attempt_id,proof.at(-1)[0]);
    assert.equal((await request('complete',{attempt_id:repeat.attempt_id,proof}))[1].awarded_xp,0);
  }
  await db.exec('set role authenticated');
  await assert.rejects(db.query("select progress_event(auth.uid(),'ferret-life',null,'start','{}')"),/permission denied/);
  await db.exec('reset role');
  const {PGlite}=require('@electric-sql/pglite');
  const reopened=new PGlite({loadDataDir:await db.dumpDataDir()});
  t.after(()=>reopened.close());
  for(const [id,total] of [[player,34],[other,0],[player,34]]){
    await reopened.exec(`reset role; create or replace function auth.uid() returns uuid language sql as $$select '${id}'::uuid$$; set role authenticated`);
    assert.equal(Number((await reopened.query('select sum(amount) as total from xp_ledger')).rows[0].total),total);
  }
});

test('new attempts revoke old ones, expired and midnight-spanning rounds fail closed',async t=>{
  const {db,invoke,ledger}=await fixture({fixedClock:true});
  t.after(()=>db.close());
  const request=(action,data={})=>invoke({version:'progress-v1',game_id:'whack-a-bug',action,...data});
  const [,old]=await request('start');
  const [,fresh]=await request('start');
  assert.equal((await request('complete',old))[1].status,'closed');
  const hit={attempt_id:fresh.attempt_id,slot:0,lane:fresh.challenge.targets[0].lane};
  assert.equal((await request('hit',{...hit,lane:(hit.lane+1)%6}))[1].accepted,false);
  assert.equal((await request('hit',hit))[1].accepted,true);
  await db.query("update reward_attempts set created_at=public.fixture_now()-interval '2 minutes',expires_at=public.fixture_now()-interval '1 minute' where id=$1",[hit.attempt_id]);
  assert.equal((await request('complete',hit))[0],409);
  const [,cross]=await request('start');
  await db.query("update reward_attempts set created_at=public.fixture_now()-interval '1 day' where id=$1",[cross.attempt_id]);
  assert.equal((await request('complete',cross))[0],409);
  await db.query("update game_xp_rules set enabled=false where game_id='whack-a-bug'");
  assert.equal((await request('start'))[0],409);
  assert.deepEqual(await ledger(),[]);
});

test('replay rejects edited saves, acceleration, inventory inflation and impossible purchases',async()=>{
  const {verifyProgress}=await import('../supabase/functions/retro-rewards/progress.mjs');
  const fail=(game,...events)=>assert.throws(()=>verifyProgress(game,events,7));
  fail('wizards-mana',[200000,'buy',10]);
  fail('wizards-mana',[800000,'tick',1000]);
  fail('community-garden',[60000,'upgrade',0]);
  fail('community-garden',[60000,'action',8]);
  fail('ferret-life',[200000,'deposit',50]);
  fail('ferret-life',[200000,'room',3]);
  fail('ferret-life',[200000,'finish',1]);
  fail('ferret-life',[200000,'magnet',0]);
  const growth=Array.from({length:150},(_,i)=>[i*100,'action',0]);
  assert.equal(verifyProgress('community-garden',growth,7).tier,1);
});

test('Whack accepts delayed in-window hits and rejects expired targets, Ferret interruption invalidates the prior challenge',async t=>{
  const {db,invoke,ledger}=await fixture({fixedClock:true});
  t.after(()=>db.close());
  const request=async(game_id,action,body={})=>invoke({version:'progress-v1',game_id,action,...body});
  const game='whack-a-bug';
  const [,run]=await request(game,'start');
  async function hit(slot,delay){
    const {at,lane}=run.challenge.targets[slot];
    await db.query("update reward_attempts set created_at=public.fixture_now()-$2*interval '1 millisecond' where id=$1",[run.attempt_id,at+delay]);
    return (await request(game,'hit',{attempt_id:run.attempt_id,slot,lane}))[1].accepted;
  }
  const first=run.challenge.targets[0];
  assert.equal(await hit(0,first.until-first.at+1),false);
  for(let i=1;i<=5;i++)assert.equal(await hit(i,450),true);
  await db.query("update reward_attempts set created_at=public.fixture_now()-interval '21 seconds' where id=$1",[run.attempt_id]);
  assert.equal((await request(game,'complete',run))[1].awarded_xp,2);
  const [,old]=await request('ferret-life','start');
  const [,fresh]=await request('ferret-life','start');
  assert.notEqual(old.attempt_id,fresh.attempt_id);
  assert.equal((await request('ferret-life','complete',old))[1].status,'closed');
  assert.equal((await request('ferret-life','complete',{...fresh,proof:[[1000,'finish',1]]}))[0],400);
  assert.deepEqual((await ledger()).map(r=>r.amount),[2]);
});

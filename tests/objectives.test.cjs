const test=require('node:test');
const assert=require('node:assert/strict');
const {fixture}=require('./replay-fixture.cjs');
const {file,render}=require('./objective-sources.cjs');

test('combat and restoration sources match the shipped games',()=>{
  assert.equal(require('node:fs').readFileSync(file,'utf8'),render());
});

async function proofs(){
  const {campaign}=await import('../supabase/functions/retro-rewards/objective-rules.mjs');
  const c=campaign(retroRunRandom(7)),squad=['tabby'],battle=[['campaign']];
  const land=[['land','pasture']],arena=[['arena',800,600]];
  const tiers=[[],[],[]];
  for(const id of ['', 'fluffy','siamese']){
    if(id){assert.ok(c.recruit(id));squad.push(id);}
    battle.push(['level',c.level,[...squad],c.uid]);
    c.start(squad);
    for(let i=0;c.phase==='battle'&&i<20000;i++){
      const last=battle.at(-1);
      if(last[0]==='frame')last[1]++;
      else battle.push(['frame',1,1/60,3]);
      c.step(1/60,3);
      if(c.phase==='battle'&&i%60===59){
        for(const k of ['power','attack','spawn','lives']){
          if(c.boost('tabby',k)){battle.push(['boost','tabby',k]);break;}
        }
      }
    }
    assert.equal(c.phase,'win');
    tiers[0].push(structuredClone(battle));
    c.advance();
  }
  const {plants,biomes}=await import('../supabase/functions/retro-rewards/objective-rules.mjs');
  const rng=retroRunRandom(7),layouts=biomes.pasture.layouts;
  const layout=layouts[Math.floor(rng()*layouts.length)];
  for(let i=0;i<15;i++){
    const p=plants[layout[i]];
    const need=Math.max(10-Math.floor(rng()*4),p.minWater+p.minFertilizer);
    for(let k=0;k<need;k++)land.push(['care',i,k<p.minWater?'water':'fertilizer',land.length*150]);
    land.push(['restore',i,land.length*150]);
    if(i%5===4)tiers[1].push([...land]);
  }
  for(let i=0;i<30;i++){
    arena.push(['frame',180,1/60,26+i%2*24,26]);
    if(i%10===9){
      const proof=structuredClone(arena);
      proof.at(-1)[1]++;
      tiers[2].push(proof);
    }
  }
  return tiers;
}

test('approved rules, seeded replay, server time, concurrent receipts, persistence and RLS',async t=>{
  const {db,invoke,player,ledger}=await fixture({fixedClock:true});
  t.after(()=>db.close());
  const {objectiveGames,verifyObjective}=await import('../supabase/functions/retro-rewards/objectives.mjs');
  const other='00000000-0000-4000-8000-000000000002';
  await db.query('insert into auth.users values ($1)',[other]);
  const histories=await proofs();
  for(const [index,game_id] of objectiveGames.slice(0,3).entries()){
    const base={game_id,version:'objective-v1',action:'start'};
    assert.deepEqual((await db.query('select enabled,base_xp,cap_xp from game_xp_rules where game_id=$1',[game_id])).rows,[{enabled:true,base_xp:4,cap_xp:12}]);
    assert.equal((await db.query('select id from reward_attempts where game_id=$1',[game_id])).rows.length,0);

    const [first,second,third]=histories[index];
    for(const [i,p] of histories[index].entries())assert.equal(verifyObjective(game_id,p,7).tier,i+1);
    const start=async()=> (await invoke(base))[1].attempt_id;
    const old=await start(),attempt_id=await start();
    const body={...base,attempt_id,action:'complete',proof:first};
    assert.equal((await invoke({...body,attempt_id:old}))[1].awarded_xp,0);
    assert.equal((await invoke(body,other))[0],409);
    assert.equal((await invoke(body))[0],409);
    await db.query("update reward_attempts set created_at=public.fixture_now()-interval '10 minutes' where id=$1",[attempt_id]);
    for(const proof of [{tier:3,score:9999},first.slice(0,-1),[
      first[0],[['level',3,['tabby'],0],['restore',1,300],['frame',1801,1/60,26,26]][index]
    ]])assert.equal((await invoke({...body,proof}))[0],400);
    for(const proof of [first,second,third]){
      const replies=await Promise.all([1,2,3].map(()=>invoke({...body,proof,amount:999})));
      assert.equal(replies.reduce((n,[,r])=>n+r.awarded_xp,0),4);
    }
    assert.equal((await invoke(body))[1].awarded_xp,0);
    await db.query("update xp_ledger set created_at=created_at-interval '2 days' where game_id=$1",[game_id]);
    if(game_id==='survive-2026'){
      const attempt_id=await start();
      assert.ok(attempt_id);
      const proof=[['arena',800,600]];
      await import('../retro-objectives.js');
      const continuous=[proof[0]];
      for(let i=0;i<7201;i++)continuous.push(['frame',1,1/60,26+Math.floor(i/180)%2*24,26+i/100000]);
      const packed=await survivalProof(packObjective(continuous));
      assert.ok(packed.gzip.length<159000);
      const claim={...body,attempt_id,proof:packed};
      await db.query("update reward_attempts set created_at=public.fixture_now()-interval '3 minutes' where id=$1",[attempt_id]);
      assert.equal((await invoke({...claim,score:999}))[0],400);
      assert.equal((await invoke({...claim,proof:[proof[0],['frame',7201,1/60,26,26]]}))[0],400);
      const results=await Promise.all([invoke(claim),invoke(claim)]);
      assert.equal(results.filter(([,r])=>r.midnight).length,1);
      assert.ok(results.every(([,r])=>r.awarded_xp===0));
      assert.deepEqual((await db.query("select user_id from player_inventory where cosmetic_id='midnight-spark-crown'")).rows,[{user_id:player}]);
    }
    assert.equal(await start(),undefined);
    assert.deepEqual((await ledger()).filter(r=>r.game_id===game_id).map(r=>r.amount),[4,4,4]);
  }
  await db.exec('set role authenticated');
  await assert.rejects(db.query("select objective_event(auth.uid(),'survive-2026',null,'start','{}')"),/permission denied/);
  await db.exec('reset role');
  const {PGlite}=require('@electric-sql/pglite');
  const reopened=new PGlite({loadDataDir:await db.dumpDataDir()});
  t.after(()=>reopened.close());
  for(const [id,total] of [[player,36],[other,0],[player,36]]){
    await reopened.exec(`reset role; create or replace function auth.uid() returns uuid language sql as $$select '${id}'::uuid$$; set role authenticated`);
    assert.equal(Number((await reopened.query('select sum(amount) as total from xp_ledger')).rows[0].total),total);
  }
});

test('approved daily objectives reject invalid waves and hazards, and cap concurrent settlements per UTC day',async t=>{
  const source=require('./daily-sources.cjs');
  assert.ok(require('node:fs').readFileSync(source.file,'utf8')===source.render());
  const {db,invoke,ledger,player}=await fixture({fixedClock:true});
  t.after(()=>db.close());
  const other='00000000-0000-4000-8000-000000000002';
  await db.query('insert into auth.users values ($1)',[other]);
  const histories=await require('./daily-proof.cjs').runs();
  for(const [i,game_id] of ['bugged-out','coastline-cruiser'].entries()){
    const base={game_id,version:'objective-v1',action:'start'};
    const proofs=histories[i],cap=i?6:10;
    assert.equal(proofs.length,cap/2);
    assert.deepEqual((await db.query('select enabled,base_xp,cap_xp from game_xp_rules where game_id=$1',[game_id])).rows,[{enabled:true,base_xp:2,cap_xp:cap}]);
    const start=async()=> (await invoke(base))[1].attempt_id;
    const attempt_id=await start();
    const body={...base,attempt_id,action:'complete',proof:proofs[0]};
    assert.equal((await invoke(body,other))[0],409);
    assert.equal((await invoke(body))[0],409);
    await db.query("update reward_attempts set created_at=public.fixture_now()-interval '10 minutes' where id=$1",[attempt_id]);
    const invalid=i?[[['drive'],['frame',1500,1,1]],[['drive'],['frame',1,1,0],['frame',1500,1,2]]]:
      [proofs.at(-1).filter((e,j,a)=>j!==a.findLastIndex(f=>f[0]==='spawn')),
       [['garden'],['build',5],...body.proof.slice(1)],body.proof.filter(e=>e[0]!=='build')];
    for(const proof of [...invalid,{wave:5,score:500},body.proof.slice(0,-1)]){
      assert.equal((await invoke({...body,proof}))[0],400);
    }
    for(const proof of proofs){
      const replies=await Promise.all([1,2,3].map(()=>invoke({...body,proof,amount:999})));
      assert.equal(replies.reduce((sum,[,r])=>sum+r.awarded_xp,0),2);
    }
    assert.equal(await start(),undefined);
    assert.equal((await invoke(body))[1].awarded_xp,0);
    const total=async()=>(await ledger()).filter(r=>r.game_id===game_id).reduce((s,r)=>s+r.amount,0);
    assert.equal(await total(),cap);
    await db.exec("create or replace function public.fixture_now() returns timestamptz language sql as $$select (current_date+"+(i+2)+")::timestamp at time zone 'UTC' + interval '12 hours'$$");
    const next=await start();
    await db.query("update reward_attempts set created_at=public.fixture_now()-interval '1 day' where id=$1",[next]);
    assert.equal((await invoke({...body,attempt_id:next}))[0],409);
    await db.query("update reward_attempts set created_at=public.fixture_now()-interval '10 minutes' where id=$1",[next]);
    assert.equal((await invoke({...body,attempt_id:next}))[1].awarded_xp,0);
    const fresh=structuredClone(body.proof);
    if(i){
      fresh[1][1]--;
      fresh[2][1]++;
    }else fresh.splice(2,0,['frame',1,16]);
    assert.equal((await invoke({...body,proof:fresh,attempt_id:next}))[1].awarded_xp,2);
    assert.equal(await total(),cap+2);
    assert.equal((await db.query('select id from xp_ledger where user_id=$1',[other])).rows.length,0);
  }
  const {PGlite}=require('@electric-sql/pglite');
  const reopened=new PGlite({loadDataDir:await db.dumpDataDir()});
  t.after(()=>reopened.close());
  for(const [id,total] of [[player,20],[other,0],[player,20]]){
    await reopened.exec(`reset role; create or replace function auth.uid() returns uuid language sql as $$select '${id}'::uuid$$; set role authenticated`);
    assert.equal(Number((await reopened.query('select sum(amount) as total from xp_ledger')).rows[0].total),total);
  }
});

test('long histories preserve exact clock samples within the gateway limit',async()=>{
  await import('../retro-objectives.js');
  const {verifyObjective}=await import('../supabase/functions/retro-rewards/objectives.mjs');
  const proof=[['arena',800,600]];
  let seconds=0;
  for(let i=0;seconds<90;i++){
    const dt=(i%2?8.4:8.3)/1000;
    proof.push(['frame',1,dt,26+Math.floor(seconds/3)%2*24,26]);
    seconds+=dt;
  }
  const encoded=JSON.stringify(packObjective(proof));
  assert.ok(encoded.length<159800);
  assert.equal(verifyObjective('survive-2026',JSON.parse(encoded),7).tier,3);
  assert.throws(()=>verifyObjective('survive-2026',{dictionary:[],order:[1,2]},7));
});

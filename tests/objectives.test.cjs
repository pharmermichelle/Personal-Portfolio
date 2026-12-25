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

test('disabled rules, seeded replay, server time, concurrent receipts, persistence and RLS',async t=>{
  const {db,invoke,player,ledger}=await fixture({fixedClock:true});
  t.after(()=>db.close());
  const {objectiveGames,verifyObjective}=await import('../supabase/functions/retro-rewards/objectives.mjs');
  const other='00000000-0000-4000-8000-000000000002';
  await db.query('insert into auth.users values ($1)',[other]);
  const histories=await proofs();
  for(const [index,game_id] of objectiveGames.entries()){
    const base={game_id,version:'objective-v1',action:'start'};
    assert.equal((await invoke(base))[0],409);
    assert.equal((await db.query('select id from reward_attempts where game_id=$1',[game_id])).rows.length,0);
    await db.query("update game_xp_rules set enabled=true,verification_tier='objective_v1',base_xp=4,cap_xp=12 where game_id=$1",[game_id]);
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

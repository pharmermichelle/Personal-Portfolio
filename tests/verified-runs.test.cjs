const test = require('node:test');
const assert = require('node:assert/strict');
const {fixture,challenge} = require('./replay-fixture.cjs');

function solution(game) {
  const free = game === 'freecell';
  const state = challenge(game).opening;
  const piles = free ? state : state.piles;
  const actions = [];
  for(let i=0;i<52;i++) {
    const from = piles.findIndex(p => p.at(-1)===i);
    if (from===0) actions.push('draw');
    actions.push([from||1, from ? piles[from].length-1 : 0, (free?4:2)+Math.floor(i/13)]);
    piles[from].pop();
  }
  return actions;
}

test('five replay policies on the isolated ledger', async t => {
  const {db,invoke,age,ledger} = await fixture();
  t.after(()=>db.close());
  const {verify,issue} = await import('../supabase/functions/retro-rewards/replay.mjs');
  const {seeds} = challenge('plinko');
  const drops = seeds.map((seed,i) => {
    const random = retroRunRandom(seed), aim = 50*i+25;
    const ball = PlinkoPhysics.launch(aim,random);
    while(ball.y<344) PlinkoPhysics.advance(ball,random,()=>{});
    return [aim,Math.floor(ball.x/50)];
  });
  const random = retroRunRandom(1);
  const shift = [[0,200,0], ...Array.from({length:3},()=>[-1,3000,Math.floor(random()*3)])];
  const cases = {
    solitaire:solution('solitaire'), freecell:solution('freecell'),
    plinko:drops, 'neon-dispatch':shift, snowbound:[[1800,812]],
  };
  for(const [game_id,proof] of Object.entries(cases)) {
    await t.test(game_id,async () => {
      const start = {game_id,version:'replay-v1',action:'start'};
      const [status,{attempt_id,challenge:issued}] = await invoke(start);
      if (game_id==='plinko') assert.deepEqual(issued,{});
      assert.equal(status,200);
      async function commitDrops(id) {
        const release = (seq,aim) => invoke({...start,action:'drop',attempt_id:id,seq,aim});
        assert.equal((await release(1,100))[0],409);
        for (const [i,[aim]] of drops.entries()) {
          assert.equal((await release(i,aim))[1].seed,seeds[i]);
          assert.equal((await release(i,aim+1))[0],409);
          assert.equal((await release(i,aim))[1].seed,seeds[i]);
        }
      }
      if (game_id==='plinko') await commitDrops(attempt_id);
      const claim = {...start,action:'complete',attempt_id,proof};
      assert.equal((await invoke(claim,'00000000-0000-4000-8000-000000000002'))[0],409);
      const wrong = game_id==='plinko' ? 'freecell' : 'plinko';
      assert.equal((await invoke({...claim,game_id:wrong}))[0],409);
      if (game_id==='plinko') {
        const changed = structuredClone(proof);
        changed[2][1]=(changed[2][1]+1)%7;
        assert.equal((await invoke({...claim,proof:changed}))[0],400);
      }
      assert.equal((await invoke({...claim,proof:proof.slice(0,-1)}))[0],400);
      assert.equal((await invoke({...claim,proof:[...proof,proof.at(-1)]}))[0],400);
      assert.equal((await ledger()).filter(x=>x.game_id===game_id).length,0);
      const early = await invoke(claim);
      if (game_id==='freecell'||game_id==='solitaire') assert.equal(early[1].status,'too_soon');
      else assert.equal(early[0],409);
      await age(attempt_id);
      const receipts = await Promise.all([invoke(claim),invoke(claim)]);
      const expected = game_id==='snowbound' ? 1 : 2;
      assert.equal(receipts.reduce((sum,[,r])=>sum+r.awarded_xp,0),expected);
      assert.equal((await invoke(claim))[1].awarded_xp,0);
      const [,again] = await invoke(start);
      await age(again.attempt_id);
      if (game_id==='plinko') await commitDrops(again.attempt_id);
      assert.equal((await invoke({...claim,attempt_id:again.attempt_id}))[1].awarded_xp,0);
      assert.equal((await ledger()).filter(x=>x.game_id===game_id).length,1);
      assert.ok(issue(game_id));
    });
  }
  assert.throws(()=>verify('plinko',challenge('plinko'),[[1,0],...drops.slice(1)]));
  assert.throws(()=>verify('snowbound',challenge('snowbound'),[[1800,811]]));
  assert.throws(()=>verify('neon-dispatch',challenge('neon-dispatch'),[[0,3001,0],...shift.slice(1)]));
  assert.throws(()=>verify('freecell',challenge('freecell'),[[8,0,4]]));
  assert.throws(()=>verify('solitaire',challenge('solitaire'),[[7,0,2]]));
  const start = {game_id:'freecell',version:'replay-v1',action:'start'};
  const [,expired] = await invoke(start);
  await db.query("update reward_attempts set created_at=now()-interval '1 hour',expires_at=now()-interval '1 second' where id=$1",[expired.attempt_id]);
  assert.equal((await invoke({...start,action:'complete',attempt_id:expired.attempt_id,proof:cases.freecell}))[0],409);
  for(let n=0;n<12;n++) assert.equal((await invoke(start))[0],200);
  assert.equal((await invoke(start))[0],409);
  await db.exec('set role authenticated');
  await assert.rejects(db.query("select start_arcade_replay(auth.uid(),'freecell','{}')"),/permission denied/);
  await assert.rejects(db.query("select claim_arcade_replay(auth.uid(),'freecell',gen_random_uuid(),0)"),/permission denied/);
  await assert.rejects(db.query("select lock_plinko_drop(auth.uid(),gen_random_uuid(),0,100)"),/permission denied/);
  const original = await ledger();
  assert.equal(original.length,5);
  await db.exec('reset role');
  const {PGlite} = require('@electric-sql/pglite');
  const reopened = new PGlite({loadDataDir:await db.dumpDataDir()});
  t.after(()=>reopened.close());
  await reopened.exec('set role authenticated');
  assert.deepEqual((await reopened.query('select id,game_id,amount from xp_ledger order by id')).rows, original);
  await reopened.exec(`reset role;
    create or replace function auth.uid() returns uuid language sql as $$select '00000000-0000-4000-8000-000000000002'::uuid$$;
    set role authenticated`);
  assert.equal((await reopened.query('select * from xp_ledger')).rows.length,0);
});

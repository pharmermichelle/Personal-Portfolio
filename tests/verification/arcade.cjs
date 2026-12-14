// Run only against a fresh embedded PostgreSQL cluster on a private Unix socket.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {Client}=require('pg');
const {randomUUID}=require('node:crypto');
const a=randomUUID(),b=randomUUID();
const clients=[];
async function connect(){
  assert.match(process.env.PGHOST||'',/^\/tmp\/arcade-test\.[a-zA-Z0-9]+$/);
  const db=new Client({host:process.env.PGHOST,database:'postgres'});
  await db.connect();clients.push(db);return db;
}
async function test(){
  const {play:submit}=await import('../../supabase/functions/arcade-verify/gateway.mjs');
  const key=require('node:crypto').randomBytes(32).toString('hex');
  const play=(db,user,req)=>submit(db,user,req,key);
  const {games}=await import('../../supabase/functions/arcade-verify/rules.mjs');
  const admin=await connect(),one=await connect(),two=await connect();
  await admin.query('create role authenticated;create role anon;create schema auth;create table auth.users(id uuid primary key)');
  await admin.query('insert into auth.users values($1),($2)',[a,b]);
  await admin.query(fs.readFileSync('supabase/migrations/20261214170000_private_arcade_challenges.sql','utf8'));
  await admin.query('insert into arcade_verify.binding(secret,enabled) values($1,true)',[key]);
  for(const db of [one,two]){
    await db.query('set role authenticated');
    await assert.rejects(db.query('select * from arcade_verify.active'),{code:'42501'});
    await db.query('set role arcade_verify_worker');
    await assert.rejects(db.query('delete from arcade_verify.results'),{code:'42501'});
  }
  await admin.query('create role arcade_verify_login login noinherit in role arcade_verify_worker');
  if(process.argv[2]==='browser')return require('./browser.cjs')(admin,a,b,process.argv.slice(3),key);
  await one.query('set role anon');
  await assert.rejects(one.query('select * from arcade_verify.results'),{code:'42501'});
  await one.query('set role arcade_verify_worker');
  const snake=games['grass-snake'];
  const s={body:[299,298,297],direction:1,ms:0,score:0,food:300};
  snake(s,'R',190);
  assert.equal(s.score,1);
  s.food=301;snake(s,'R',377);
  s.food=0;snake(s,'ULD',929);
  assert.equal(s.result.cleared,false);assert.equal(s.score,2);
  const wrap={body:[23,22,21],direction:1,ms:0,score:0,food:44};
  assert.equal(snake(wrap,'R',190).body[0],0);
  const completed=[];
  for(const game of Object.keys(games)){
    if(process.argv.length>2 && !process.argv.slice(2).includes(game))continue;
    const start=()=>play(one,a,{game});
    let r=await start();
    assert.deepEqual(await start(),r);
    const request=input=>({game,challenge:r.challenge,sequence:r.sequence+1,input});
    await assert.rejects(play(one,a,{game,score:99999}),RangeError);
    await assert.rejects(play(one,b,request(game==='brick-blitz'?[350]:1)),RangeError);
    await assert.rejects(play(one,a,request(-9999)),RangeError);
    await assert.rejects(play(one,a,{...request(1),sequence:5}),RangeError);
    const advance=async(input)=>{
      const req=request(input);
      r=await play(one,a,req);
      assert.deepEqual(JSON.parse(JSON.stringify(r)),await play(two,a,req));
      return r.view;
    };
    if(game==='brick-blitz'){
      await assert.rejects(play(one,a,request([631])),RangeError);
      await assert.rejects(play(one,a,request(Array(121).fill(350))),RangeError);
      await admin.query("update arcade_verify.active set started=now()-interval '4 seconds' where challenge=$1",[r.challenge]);
      assert.equal((await advance(Array(120).fill(350))).ticks,120);
      const fixture={active:Array.from({length:36},(_,i)=>i===0),score:350,
        ball:{x:50,y:97,vx:70,vy:-265},lives:2,ticks:120,paddle:350,delay:0};
      await admin.query('update arcade_verify.active set state=$1 where challenge=$2',[fixture,r.challenge]);
      await assert.rejects(play(one,a,request([350,350])),RangeError);
      await advance([350]);
      assert.equal(r.receipt.score,360);
      assert.equal(r.receipt.outcome.cleared,true);
    }
    if(game==='2048'){
      assert.equal(r.view.tiles.filter(Boolean).length,2);
      await assert.rejects(play(one,a,request(4)),RangeError);
      await admin.query(`update arcade_verify.active set state=jsonb_set(state,'{tiles}',
        '[1024,1024,0,0,0,0,0,0,0,0,0,0,0,0,0,0]') where challenge=$1`,[r.challenge]);
      await advance(0);
      assert.equal(r.receipt.score,2048);
      assert.equal(r.receipt.outcome.win,true);
    }
    if(game==='five-dice-challenge'){
      await assert.rejects(play(one,a,request(32)),RangeError);
      for(let i=32;i<=36;i++){
        const first=await advance(0);
        assert.equal((await advance(1)).dice[0],first.dice[0]);
        await advance(0);
        await assert.rejects(play(one,a,request(0)),RangeError);
        if(i>32) await assert.rejects(play(one,a,request(32)),RangeError);
        await advance(i);
      }
      assert.equal(r.receipt.score,Object.values(r.view.used).reduce((a,b)=>a+b,0));
    }
    if(game==='grass-snake'){
      await assert.rejects(play(one,a,request('L')),RangeError);
      await assert.rejects(play(one,a,request('R'.repeat(257))),RangeError);
      // Set an isolated challenge fixture, then use the real server clock and collision checks.
      await admin.query(`update arcade_verify.active set started=now()-interval '2 seconds',
        state=jsonb_set(state,'{food}','300') where challenge=$1`,[r.challenge]);
      await advance('R');
      await admin.query("update arcade_verify.active set state=jsonb_set(state,'{food}','301') where challenge=$1",[r.challenge]);
      await advance('R');
      await admin.query("update arcade_verify.active set state=jsonb_set(state,'{food}','0') where challenge=$1",[r.challenge]);
      await advance('ULD');assert.equal(r.receipt.score,2);
    }
    if(game==='plinko'){
      for(const aim of [11,339,120,200,175]){
        await admin.query("update arcade_verify.active set started=started-interval '22 seconds' where challenge=$1",[r.challenge]);
        await advance(aim);
      }
      assert.equal(r.receipt.score,r.view.zones.reduce((n,i)=>n+[10,30,50,100,50,30,10][i],0));
    }
    if(game==='memory-match'){
      assert.deepEqual(r.view,{cards:16});
      const seen=new Map();
      for(let i=0;i<16;i++){
        const {symbol}=await advance(i);
        if(i===0) await assert.rejects(play(one,a,request(0)),RangeError);
        if(!seen.has(symbol))seen.set(symbol,[]);
        seen.get(symbol).push(i);
      }
      for(const [x,y] of seen.values()) if(!r.view.matched.includes(x)){await advance(x);await advance(y);}
      assert.equal(r.receipt.score,1000-25*r.view.attempts);
    }
    if(['tic-tac-toe','four-in-a-row'].includes(game)){
      while(!r.completed){
        const move=r.view.nextBoard?0:r.view.board.indexOf('');
        await advance(game==='four-in-a-row'?move%7:move);
      }
      assert.equal(r.view.rounds.length,5);
      assert.equal(r.receipt.score,r.view.rounds.filter(x=>x==='X').length);
    }
    if(game==='rock-paper-scissors'){
      let wins=0;
      for(let i=0;i<9;i++)if((await advance(0)).cpu===2)wins++;
      const req=request(0);
      const results=await Promise.all([play(one,a,req),play(two,a,req)]);
      assert.deepEqual(results[0],results[1]);
      r=results[0];assert.equal(r.receipt.score,wins+Number(r.view.cpu===2));
    }
    if(game==='higher-or-lower'){
      let wins=0;
      for(let i=0;i<10;i++){
        const prev=r.view.card;
        if((await advance(1)).card%13>prev%13) wins++;
      }
      assert.equal(r.receipt.score,wins);
    }
    if(game==='minesweeper'){
      await advance(64);await assert.rejects(play(one,a,request(0)),RangeError);
      await advance(64);await advance(0);assert.equal(r.view.open[0],0);
      while(!r.completed) await advance(Array.from({length:64},(_,i)=>i).find(i=>!(i in r.view.open)));
      assert.equal(r.receipt.score,Object.keys(r.view.open).length);
    }
    if(game==='word-scramble'){
      for(let i=0;i<5;i++)await advance(0);
      assert.equal(r.receipt.score,0);
    }
    if(game==='hangman'){
      while(!r.completed)await advance([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c=>!r.view.used.includes(c)));
      assert.equal(r.view.round,5);
    }
    assert.ok(r.completed && r.receipt.personalBest);
    await assert.rejects(play(one,a,request(0)),RangeError);
    completed.push(game);
  }
  assert.ok(completed.length);
  const {rows}=await admin.query('select owner,game from arcade_verify.results');
  assert.equal(rows.length,completed.length);
  assert.ok(rows.every(row=>row.owner===a));
  for(const table of ['active','results','budget']){
    assert.equal((await one.query('select * from arcade_verify.'+table)).rowCount,0);
  }
  await one.query('begin');
  await one.query("select set_config('arcade_verify.owner',$1,true)",[b]);
  assert.equal((await one.query('select * from arcade_verify.results')).rowCount,0);
  await assert.rejects(one.query("insert into arcade_verify.results(id,owner,game,category,score,outcome) values(gen_random_uuid(),$1,'x','x',0,'{}')",[a]),{code:'42501'});
  await one.query('rollback');
  await assert.rejects(one.query('select secret from arcade_verify.binding'),{code:'42501'});
  const fake=await connect();
  await fake.query('set session authorization authenticated');
  await assert.rejects(fake.query('set role arcade_verify_worker'),{code:'42501'});
  await assert.rejects(fake.query('select arcade_verify.bound_owner()'),{code:'42501'});
  await one.query('begin');
  const {rows:[{xid}]}=await one.query('select pg_current_xact_id()::text xid');
  const proof=require('node:crypto').createHmac('sha256',key).update('v1:'+a+':'+xid).digest('hex');
  const bind=owner=>one.query("select set_config('arcade_verify.owner',$1,true),set_config('arcade_verify.proof',$2,true)",[owner,proof]);
  await bind(a);
  assert.equal((await one.query('select * from arcade_verify.results')).rowCount,completed.length);
  await bind(b);
  assert.equal((await one.query('select arcade_verify.bound_owner() as id')).rows[0].id,null);
  await one.query('commit');
  await one.query('begin');
  await bind(a);
  assert.equal((await one.query('select * from arcade_verify.results')).rowCount,0);
  await one.query('rollback');
  await admin.query('update arcade_verify.binding set enabled=false');
  await assert.rejects(play(one,a,{game:'memory-match'}),{code:'42501'});
  await admin.query('update arcade_verify.binding set enabled=true');
  assert.equal((await one.query('select * from arcade_verify.results')).rowCount,0);
  await admin.query('insert into arcade_verify.budget values($1,now(),59,59)',[b]);
  const race=await Promise.allSettled([play(one,b,{game:'hangman'}),play(two,b,{game:'memory-match'})]);
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
  assert.equal((await admin.query('select starts from arcade_verify.budget where owner=$1',[b])).rows[0].starts,60);
  await admin.query('update arcade_verify.budget set starts=0 where owner=$1',[b]);
  const old=await play(one,b,{game:'plinko'});
  await admin.query("update arcade_verify.active set started=now()-interval '2 hours' where owner=$1",[b]);
  await assert.rejects(play(two,b,{game:'plinko',challenge:old.challenge,sequence:1,input:80}),RangeError);
  await admin.query('update arcade_verify.budget set actions=4096 where owner=$1',[b]);
  await assert.rejects(play(two,b,{game:'word-scramble'}),RangeError);
  console.log('PASS',completed,'owner isolation, retries, concurrency, expiry, tamper rejection');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>Promise.all(clients.map(c=>c.end())));

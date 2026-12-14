// Real page -> intercepted loopback request -> Edge handler -> disposable PG.
// Only auth and transport are fixtures. No project URLs or credentials.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {chromium}=require('playwright');
const {Pool}=require('pg');
module.exports=async(admin,a,b,only)=>{
 const {handler}=await import('../../supabase/functions/arcade-verify/http.mjs');
 const pool=new Pool({user:'arcade_verify_login',max:1});
 const tokens=[randomUUID(),randomUUID()];
 const auth={getUser:async token=>({data:{user:{id:[a,b][tokens.indexOf(token)],role:'authenticated'}},error:!tokens.includes(token)})};
 const api=handler(auth,pool);
 const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM});
 try{
 for(const mode of only.length?only:['ttt','memory','snake','four','rps','cards','dice','mines','hangman','scramble']){
  const page=await browser.newPage({viewport:{width:mode==='ttt'?320:390,height:840},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(5000);
  const errors=[],timings=[];
  page.on('pageerror',e=>errors.push(e.message)&&console.log(e.message));
  await page.addInitScript(tokens=>{
   let index=0;
   const session=()=>index<0?null:{user:{id:'test-'+index},access_token:tokens[index]};
   const observers=new Set();
   window.change=i=>{index=i;for(const cb of observers)cb(i<0?'SIGNED_OUT':'SIGNED_IN',session());};
   window.retroArcadeSupabaseClient={supabaseUrl:location.origin,
    auth:{getSession:async()=>({data:{session:session()}}),
     onAuthStateChange(fn){observers.add(fn);return {data:{subscription:{unsubscribe:()=>observers.delete(fn)}}};}},
    rpc:async()=>({data:{status:'fixture'}}),
    functions:{async invoke(name,options){
      if(name!=='arcade-verify')return {error:Error('XP disabled in fixture')};
      const r=await fetch('/verify',{method:'POST',headers:options.headers,body:JSON.stringify(options.body),signal:options.signal});
      if(!r.ok)throw Error('Unconfirmed');
      return {data:await r.json()};
    }}};
  },tokens);
  let latest,interrupt=false;
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!=='http://localhost')return route.abort();
    if(u.pathname==='/verify'){
      const start=performance.now();
      const res=await api(new Request(u,{headers:req.headers(),body:req.postData(),method:'POST'}));
      timings.push(performance.now()-start);
      if(res.status!==200)throw Error('handler '+res.status+' '+mode);
      latest=await res.json();
      if(interrupt){interrupt=false;return route.abort();}
      return route.fulfill({json:latest});
    }
    if(u.pathname==='/minigame/verification-review.js')return route.fulfill({path:'.'+u.pathname});
    if(req.resourceType()!=='document')return route.abort();
    const path=mode==='snake'?'grass-snake':'retro-classics';
    let body=fs.readFileSync('minigame/'+path+'/index.html','utf8');
    if(mode==='snake'){
      const end=body.lastIndexOf('})();');
      body=body.slice(0,end)+'window.tick=async d=>{turnTo(...d);step();hud();await hunt?.queue;};'+body.slice(end);
    }
    return route.fulfill({body,contentType:'text/html'});
  });
  const confirmed=()=>page.waitForFunction(()=>/Test challenge active|Verified in test/.test(document.querySelector('#verification')?.textContent));
  const click=async selector=>{
    await page.locator(selector).first().tap();
    await confirmed();
  };
  await page.goto('http://localhost/minigame/review/index.html?verify=local&game='+mode);
  if(mode==='snake'){
    await page.clock.install();
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+300));
    await page.locator('#start').click();
    await confirmed();
    await admin.query("update arcade_verify.active set started=now()-interval '3 min' where challenge=$1",[latest.challenge]);
    // Follow a Hamiltonian cycle until two real server placements are eaten.
    const cycle=[];
    for(let y=0;y<24;y++)for(let col=0;col<23;col++)cycle.push(24*y+(y%2?23-col:1+col));
    for(let y=23;y>=0;y--)cycle.push(24*y);
    let head=299;
    const tick=async next=>{
      await page.evaluate(d=>window.tick(d),[next%24-head%24,Math.floor(next/24)-Math.floor(head/24)]);
      head=next;
    };
    for(let n=0;n<1200 && latest.view.bugs<2;n++)await tick(cycle[(cycle.indexOf(head)+1)%576]);
    assert.ok(latest.view.bugs>=2);
    const body=latest.view.body;
    const x=head%24,y=Math.floor(head/24);
    const dx=x-body[1]%24,dy=y-Math.floor(body[1]/24);
    const side=dy? (x<23?1:-1):(y<23?24:-24);
    for(const pos of [head+side,body[1]+side,body[1]]){if(latest.completed)break;await tick(pos);}
    assert.equal(latest.receipt.score,latest.view.bugs);
  }else{
    await confirmed();
    if(mode==='memory'){
      const card=i=>'button[aria-label^="Card '+(i+1)+':"]';
      assert.deepEqual(latest.view,{cards:16});
      await click(card(0));
      assert.equal(latest.view.visible.length,1);
      await page.reload();await confirmed();
      assert.equal(latest.view.visible.length,1);
      const seen=new Map();
      for(let i=0;i<16;i++){
        if(i)await click(card(i));
        const v=latest.view;
        if(!seen.has(v.symbol))seen.set(v.symbol,[]);
        seen.get(v.symbol).push(i);
        if(i%2 && !v.matched.includes(i))await click('button:has-text("Hide cards")');
      }
      for(const [x,y] of seen.values())if(!latest.view.matched.includes(x)){await click(card(x));await click(card(y));}
      assert.equal(latest.receipt.outcome.perfect,latest.view.attempts===8);
    }else if(mode==='mines'){
      await click('[data-square="0"]');
      assert.equal(latest.view.open[0],0);
      assert.equal(latest.view.mines,undefined);
      while(!latest.completed)await click('[data-cell-state="covered"]');
    }else if(mode==='hangman'){
      while(!latest.completed)await click('.letters button:enabled');
    }else if(mode==='scramble'){
      await page.locator('input[aria-label="Your unscrambled word"]').fill('X');
      await click('button:has-text("Submit")');
      assert.equal(latest.view.errors,1);
      for(let i=0;i<5;i++)await click('button:has-text("Skip")');
    }else if(mode==='dice'){
      for(let i=0;i<5;i++){
        await click('button:has-text("Roll (")');
        if(i===0){
          const kept=latest.view.dice[0];
          await click('.dice button');
          await click('button:has-text("Roll (")');
          assert.equal(latest.view.dice[0],kept);
        }
        await click('.categories button:enabled');
      }
    }else if(mode==='rps'||mode==='cards'){
      for(let n=0;n<10;n++)await click('#arena button');
    }else{
      const button=mode==='four'?'.four-controls button:enabled':'.board button:enabled';
      interrupt=true;
      await page.locator(button).first().tap();
      await click('#verification button:has-text("Retry")');
      assert.equal(latest.sequence,1);
      await page.reload();await confirmed();
      assert.equal(latest.sequence,1);
      for(let n=0;n<120 && !latest.completed;n++){
        if(latest.view.nextBoard)await click('button:has-text("Next board")');
        await click(button);
      }
      assert.equal(latest.view.rounds.length,5);
    }
    assert.equal(await page.locator('#score').textContent(),String(latest.receipt.score));
  }
  assert.ok(latest.completed);
  assert.equal((await admin.query('select score from arcade_verify.results where owner=$1 and id=$2',[a,latest.challenge])).rows[0].score,latest.receipt.score);
  await page.evaluate(()=>window.change(1));
  assert.match(await page.locator('#verification').textContent(),/Unverified/);
  if(mode!=='snake')assert.equal(await page.locator('#score').textContent(),'0');
  assert.deepEqual(errors,[]);
  console.log(mode,timings.length,'requests, median handler ms',timings.sort((x,y)=>x-y)[Math.floor(timings.length/2)].toFixed(2));
  await page.close();
 }
 console.log((await admin.query('select game,pg_column_size(active) as active_bytes, pg_column_size(results) as receipt_bytes from arcade_verify.active join arcade_verify.results using(owner,game)')).rows);
 }finally{await browser.close();await pool.end();}
};

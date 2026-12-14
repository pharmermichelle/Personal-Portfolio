// Explicitly opt-in only. Real test tokens never enter the intercepted browser.
// This exercises hosted Auth and the function, not the site's login UI.
const assert=require('node:assert/strict');
const browser=require('./browser.cjs');
async function acceptance(){
  const {REF,VERIFY_APPROVED_REF,PUBLISHABLE_KEY,TEST_TOKEN_A,TEST_TOKEN_B,EXPIRED_TOKEN}=process.env;
  assert.ok(REF && REF===VERIFY_APPROVED_REF && /^[a-z0-9]{20}$/.test(REF) && REF!=='dxemotgroklcjsbunspg');
  assert.ok(PUBLISHABLE_KEY?.startsWith('sb_publishable_') && TEST_TOKEN_A && TEST_TOKEN_B && EXPIRED_TOKEN);
  for(const field of ["TEST_TOKEN_A","TEST_TOKEN_B","EXPIRED_TOKEN","VERIFY_POOL_URL","VERIFY_BINDING_KEY","SUPABASE_ACCESS_TOKEN","PGPASSWORD"])delete process.env[field];
  const base='https://'+REF+'.supabase.co';
  const accounts=[TEST_TOKEN_A,TEST_TOKEN_B];
  async function send(token,body){
    return fetch(base+(body?'/functions/v1/arcade-verify':'/auth/v1/user'),{
      redirect:'error',method:body?'POST':'GET',body,
      headers:{apikey:PUBLISHABLE_KEY,authorization:'Bearer '+token,
        origin:'http://localhost:8181','content-type':'application/json'},
      signal:AbortSignal.timeout(10000)
    });
  }
  const ids=new Set();
  for(const token of accounts){
    const response=await send(token);
    assert.ok(response.ok);
    const user=await response.json();
    assert.ok(user.id && !user.is_anonymous && user.role==='authenticated');
    ids.add(user.id);
  }
  assert.equal(ids.size,2);
  const start=JSON.stringify({game:'tic-tac-toe'});
  assert.ok([401,403].includes((await send(EXPIRED_TOKEN,start)).status));
  assert.ok([401,403].includes((await send('invalid',start)).status));
  let last;
  const proxy=aliases=>async req=>{
    const token=accounts[aliases.indexOf(req.headers.get('authorization').slice(7))];
    assert.ok(token);
    const body=await req.text();
    const r=await send(token,body);
    if(!r.ok)return r;
    const state=await r.clone().json();
    if(!state.sequence){
      assert.ok(!state.state && !state.view.deck);
      // Same move against another owner's challenge must be refused.
      const foreign=await send(TEST_TOKEN_B,JSON.stringify({game:state.game,challenge:state.challenge,sequence:1,input:0}));
      assert.equal(foreign.status,400);
    }
    if(state.completed){
      const retry=await send(token,body);
      assert.ok(retry.ok && (await retry.json()).receipt.id===state.receipt.id);
      last=state.game;
    }
    return r;
  };
  await browser(null,null,null,['ttt','memory'],null,proxy);
  assert.equal(last,'memory-match');
}
acceptance().catch(()=>{console.error('Isolated acceptance incomplete. Check project, synthetic sessions and restricted service health.');process.exitCode=1;});

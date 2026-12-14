import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handler} from '../../supabase/functions/arcade-verify/http.mjs';

test('reject identity injection and untrusted sessions before database checkout',async()=>{
  let opened=0;
  const auth={async getUser(token){
    return {data:{user:{role:token==='wrong'?'anon':'authenticated',is_anonymous:token==='guest',id:'account-a'}},
      error:token==='expired'};
  }};
  const run=handler(auth,{async connect(){opened++;throw Error('No database');}});
  const post=(body,token)=>run(new Request('https://localhost/',{method:'POST',
    headers:token?{authorization:'Bearer '+token}:{},body:JSON.stringify(body)}));
  for(const token of [null,'wrong','guest','expired'])
    assert.equal((await post({game:'plinko'},token)).status,401);
  for(const extra of [{user_id:'account-b'},{score:500},{xp:25},{seed:0},{won:true}])
    assert.equal((await post({game:'plinko',...extra},'valid')).status,400);
  assert.equal((await post({game:'x'.repeat(1025)},'valid')).status,413);
  assert.equal(opened,0);
  assert.equal((await post({game:'plinko'},'valid')).status,503);
  assert.equal(opened,1);
});

test('pool refuses privileged, inherited or unexpected login roles',async()=>{
  for(const override of [{rolsuper:true},{rolbypassrls:true},{rolinherit:true},{limited:false},{rolname:'postgres'}]){
    let queries=0;
    const run=handler({getUser:async()=>({data:{user:{role:'authenticated',id:'fixture'}}})},
      {connect:async()=>({query:async()=>{queries++;return {rows:[{rolname:'arcade_verify_login',limited:true,...override}]}},release(){}})});
    const r=await run(new Request('https://localhost/',{method:'POST',headers:{authorization:'Bearer fixture'},body:'{"game":"memory-match"}'}));
    assert.equal(r.status,503);
    assert.equal(await r.text(),'');
    assert.equal(queries,1);
  }
});

test('loopback review is opt-in and accepts one exact origin',async()=>{
  const origin='http://localhost:8181';
  const preflight=new Request('https://localhost/',{method:'OPTIONS',headers:{origin}});
  assert.equal((await handler({},{})(preflight)).status,403);
  const accepted=await handler({},{},origin)(preflight);
  assert.equal(accepted.status,204);
  assert.equal(accepted.headers.get('access-control-allow-origin'),origin);
  assert.throws(()=>handler({},{},'http://localhost.example:8181'),RangeError);
});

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

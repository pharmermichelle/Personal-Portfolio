// Local Node 24 only. Use two disposable Studio users. Never print credentials.
import assert from 'node:assert/strict';
const base='http://127.0.0.1:54321';
const key=process.env.LOCAL_ANON;
const claims=JSON.parse(Buffer.from(key.split('.')[1],'base64url'));
assert(claims.role==='anon'&&!claims.ref&&['supabase-demo','supabase','supabase-local'].includes(claims.iss));
async function api(route,token,body){
  const res=await fetch(base+route,{redirect:'error',signal:AbortSignal.timeout(8000),
    method:body?'POST':'GET',headers:{apikey:key,Authorization:'Bearer '+(token||key),'Content-Type':'application/json'},
    body:body&&JSON.stringify(body)});
  if(!res.ok)throw Error(route+' returned '+res.status);
  return res.status===204?null:res.json();
}
async function login(letter){
  return api('/auth/v1/token?grant_type=password',null,{email:'retro-'+letter+'@example.invalid',password:process.env['LOCAL_'+letter.toUpperCase()]});
}
function privateJoin(token,id){
  return new Promise((resolve,reject)=>{
    const ws=new WebSocket('ws://127.0.0.1:54321/realtime/v1/websocket?apikey='+encodeURIComponent(key)+'&vsn=1.0.0');
    const timer=setTimeout(()=>finish(Error('Realtime timeout')),10000);
    function finish(err){clearTimeout(timer);ws.close();if(err)reject(err);else resolve()}
    ws.onerror=()=>finish(Error('Realtime transport failure'));
    ws.onopen=()=>ws.send(JSON.stringify({topic:'realtime:floor:'+id+':probe',event:'phx_join',ref:'1',join_ref:'1',
      payload:{access_token:token,config:{private:true,broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[]}}}));
    ws.onmessage=({data})=>{
      const msg=JSON.parse(data);
      if(msg.event!=='phx_reply'||msg.ref!=='1')return;
      const denied=msg.payload.status==='error'&&/not authorized|unauthorized|not allowed|permission denied/i.test(JSON.stringify(msg.payload.response));
      finish(denied?null:Error('Expected explicit private channel authorization denial'));
    };
  });
}
const sessions=[];
try{
  for(const name of ['a','b'])sessions.push(await login(name));
  const [a,b]=sessions;
  assert(a.user.id!==b.user.id);
  for(const s of sessions){
    const token=s.access_token;
    assert((await api('/auth/v1/user',token)).id===s.user.id);
    assert(await api('/rest/v1/rpc/arcade_floor_eligible',token,{})===false);
    const rows=await api('/rest/v1/xp_ledger?select=user_id,amount',token);
    assert(rows.every(row=>row.user_id===s.user.id));
    if(s===a)assert(rows.length>0,'Complete a verified run with A first');
    else assert(rows.length===0,'Use a fresh B');
    await privateJoin(token,s.user.id);
    await privateJoin(token,s===a?b.user.id:a.user.id);
  }
  console.log('PASS two identities, ledger isolation and four disabled-channel denials');
}finally{
  await Promise.all(sessions.map(s=>api('/auth/v1/logout',s.access_token,{})));
}

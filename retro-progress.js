// Only action histories can be resumed. Neither this cache nor the game save
// authorizes a reward. The gateway replays from zero and SQL owns the ledger.
window.arcadeProgress = (game, install, fresh) => {
  const round = game==='whack-a-bug';
  let client, owner, run, generation=0, touched=false;
  const key = () => 'retro-proof-v1:'+game+':'+owner;
  async function request(action,extra,account=owner){
    if (!account || !client?.functions) return;
    const {data} = await client.auth.getSession();
    if(owner!==account || data.session?.user?.id!==account) return;
    const result = await client.functions.invoke('retro-rewards',{
      body:{version:'progress-v1',game_id:game,action,...extra}
    });
    if(!result.error && owner===account) return result.data;
  }
  function stop(){
    generation++;
    run=null;
  }
  async function start(){
    stop();
    const serial=generation;
    if(!owner) return;
    let timer;
    try{
      const response=await Promise.race([request('start',{}),
        new Promise(resolve=>{timer=setTimeout(resolve,4000);})]);
      if(serial!==generation || !response?.attempt_id) return;
      run={id:response.attempt_id,events:[],start:performance.now(),tier:0};
      install?.(response.challenge);
      return response.challenge;
    } catch { /* Device gameplay stays available. */ }
    finally {clearTimeout(timer);}
  }
  function save(){
    if(round || !owner || !run || game==='ferret-life') return;
    try{
      localStorage.setItem(key(),JSON.stringify({...run,offset:performance.now()-run.start,at:Date.now()}));
    }catch{}
  }
  function connect(){
    if(client || !window.retroArcadeSupabaseClient) return;
    client=window.retroArcadeSupabaseClient;
    client.auth.onAuthStateChange((_,session)=>{
      const next=session?.user?.id??null;
      if(owner===next) return;
      stop();
      owner=next;
      if(!owner || round || touched) return;
      if(!fresh()){
        if(game!=='ferret-life') try{
          const previous=JSON.parse(localStorage.getItem(key()));
          if(previous?.id && Array.isArray(previous.events) && previous.events.length<=9000)
            run={...previous,start:performance.now()-previous.offset-Math.max(0,Date.now()-previous.at)};
        }catch{}
        return;
      }
      const serial=generation;
      queueMicrotask(()=>{if(serial===generation && !touched) start();});
    });
  }
  window.addEventListener('retro-arcade-auth-ready',connect);
  window.addEventListener('pagehide',save);
  connect();
  function record(kind,id=0){
    touched=true;
    if(!run){ stop(); return; }
    if(run.events.length>=9000){stop(); return;}
    run.events.push([Math.floor(performance.now()-run.start),kind,id]);
  }
  async function claim(tier,proof){
    const current=run;
    if(!current || current.tier>=tier || (current.failed===tier && performance.now()<current.retry)) return;
    current.tier=tier;
    const body={attempt_id:current.id,proof:proof??current.events.slice()};
    try{
      const receipt=await request('complete',body);
      if(current!==run) return;
      if(receipt?.status==='complete'){
        window.dispatchEvent(new Event('retro-arcade-xp-updated'));
        if(tier===2 || round) stop();
        return;
      }
    } catch { /* Local saves remain independent of network delivery. */ }
    if(current.tier===tier){
      current.tier=tier-1;
      current.failed=tier;
      current.retry=performance.now()+30000;
    }
  }
  return {start,stop,record,claim,
    hit(slot,lane){
      if(!run) return Promise.resolve(false);
      return request('hit',{attempt_id:run.id,slot,lane}).then(r=>!!r?.accepted,()=>false);
    }
  };
};

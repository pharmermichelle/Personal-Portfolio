// Review only. Browser fixtures replace this constant in their isolated response.
// The independent SQL gate remains closed even if a browser changes this script.
window.objectiveRun = game => {
  const enabled = false;
  if (!enabled) return null;
  let client, owner, attempt, events, random, origin, lastTier=0;
  const base={game_id:game,version:'objective-v1'};
  function clear(){ attempt=null; events=null; random=null; lastTier=0; }
  async function send(body,account){
    const {data}=await client.auth.getSession();
    if(!account || owner!==account || data.session?.user?.id!==account) return;
    const result=await client.functions.invoke('retro-rewards',{body:{...base,...body}});
    if(!result.error && owner===account) return result.data;
  }
  function connect(){
    if(client || !window.retroArcadeSupabaseClient) return;
    client=window.retroArcadeSupabaseClient;
    client.auth.onAuthStateChange((_,session)=>{
      const next=session?.user?.id??null;
      if(next===owner)return;
      clear();
      owner=next;
      if(next)queueMicrotask(async()=>{
        try{
          const run=await send({action:'start'},next);
          if(!run?.attempt_id || next!==owner)return;
          attempt=run.attempt_id;
          random=retroRunRandom(run.challenge.seed);
          origin=performance.now();
        }catch{ /* Offline play remains local. */ }
      });
    });
  }
  connect();
  window.addEventListener('retro-arcade-auth-ready',connect);
  return {
    begin(first){
      if(!attempt || events){clear();return;}
      events=[first];
    },
    clear,
    random:()=>events?random():Math.random(),
    add(...event){if(events)events.push(event);},
    elapsed:()=>Math.floor(performance.now()-origin),
    frame(dt,...input){
      if(dt<=0)return;
      if(!events)return;
      const last=events.at(-1);
      if(last[0]==='frame' && last[2]===dt && input.every((v,i)=>v===last[i+3])) last[1]++;
      else events.push(['frame',1,dt,...input]);
    },
    async claim(tier){
      if(!events || tier<=lastTier || tier>3)return;
      lastTier=tier;
      try{
        const result=await send({action:'complete',attempt_id:attempt,proof:structuredClone(events)},owner);
        if(result?.awarded_xp) window.dispatchEvent(new Event('retro-arcade-xp-updated'));
      }catch{ /* Claims never control game state. */ }
    }
  };
};

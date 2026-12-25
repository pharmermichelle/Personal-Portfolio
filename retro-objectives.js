// Daily proposals use a browser fixture override and a separate SQL rule.
// The independent SQL gate remains closed even if a browser changes this script.
// Repeated frame durations vary with the display clock. Dictionary coding keeps
// the exact float values so long battles replay without rounding simulation time.
globalThis.packObjective = events => {
  if(events.length<500)return structuredClone(events);
  const dictionary=[],ids=new Map(),order=[];
  for(const event of events){
    const key=JSON.stringify(event);
    if(!ids.has(key)){
      ids.set(key,dictionary.length);
      dictionary.push(event.slice());
    }
    order.push(ids.get(key));
  }
  return {dictionary,order};
};

globalThis.objectiveRun = game => {
  const review = false;
  const enabled = review || ['claws-vs-paws','revive-nature','survive-2026'].includes(game);
  const limit=game==='bugged-out'?5:3;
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
      if(next)queueMicrotask(()=>prepare(next));
    });
  }
  let pending=Promise.resolve();
  async function prepare(account){
    try{
      const run=await send({action:'start'},account);
      if(!run?.attempt_id || account!==owner)return;
      attempt=run.attempt_id;
      random=retroRunRandom(run.challenge.seed);
      origin=performance.now();
    }catch{ /* Offline play remains local. */ }
  }
  connect();
  window.addEventListener('retro-arcade-auth-ready',connect);
  return {
    begin(first){
      if(!attempt || events){clear();return;}
      events=[first];
    },
    clear,
    retry(){
      if(!owner || lastTier>=limit)return;
      const account=owner;
      clear();
      pending.then(()=>{if(account===owner) return prepare(account);});
    },
    random:()=>events?random():Math.random(),
    add(...event){if(events)events.push(event);},
    elapsed:()=>Math.floor(performance.now()-origin),
    frame(dt,...input){
      if(dt<=0)return;
      if(!events || lastTier>=limit || events.length>=60000)return;
      const last=events.at(-1);
      if(last[0]==='frame' && last[2]===dt && input.every((v,i)=>v===last[i+3])) last[1]++;
      else events.push(['frame',1,dt,...input]);
    },
    async claim(tier){
      if(!events || tier<=lastTier || tier>limit)return;
      lastTier=tier;
      try{
        const body={action:'complete',attempt_id:attempt,proof:packObjective(events)};
        if(JSON.stringify(body).length>159800)return;
        const account=owner;
        const request=pending.then(()=>send(body,account));
        pending=request.catch(()=>{});
        const result=await request;
        if(result?.awarded_xp) window.dispatchEvent(new Event('retro-arcade-xp-updated'));
      }catch{ /* Claims never control game state. */ }
    }
  };
};

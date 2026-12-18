// Staging only. Never forward a production player's token to a development server.
if (['localhost','127.0.0.1'].includes(location.hostname) &&
    new URLSearchParams(location.search).get('verify')==='local') {
  window.reviewChallenge=(game,anchor,onChange)=>{
    const panel=document.createElement('div');
    panel.id='verification';
    panel.setAttribute('role','status');
    anchor.after(panel);
    let version=0, owner, last, subscription;
    function status(message,retry,offline){
      panel.replaceChildren(message);
      for(const [label,action] of [['Retry',retry],['Play locally',offline]]){
        if(!action)continue;
        const button=document.createElement('button');
        button.textContent=label;
        button.onclick=action;
        panel.append(' ',button);
      }
    }
    function clear(){
      version++;owner=last=null;
      subscription?.unsubscribe();
      subscription=null;
      status('Local play · Unverified');
    }
    async function send(input,restart=false){
      const generation=version;
      const client=window.retroArcadeSupabaseClient;
      if(!client || !['localhost','127.0.0.1'].includes(new URL(client.supabaseUrl).hostname))
        throw Error('Isolated account required');
      if(!subscription){
        subscription=client.auth.onAuthStateChange((event,session)=>{
          if(generation!==version)return;
          if(event==='SIGNED_OUT'||(owner && session?.user?.id!==owner)){
            clear();onChange();
          }
        }).data.subscription;
      }
      const session=async()=>{
        const {data,error}=await client.auth.getSession();
        const user=data?.session?.user;
        if(error || generation!==version || !user?.id || user.is_anonymous ||
           !data.session.access_token || (owner && user.id!==owner))throw Error('Session changed');
        owner=user.id;
        return data.session.access_token;
      };
      const token=await session();
      if(generation!==version)throw Error('Session changed');
      const body={game};
      if(restart && last) body.restart=last.challenge;
      else if(input!==undefined){
        body.challenge=last.challenge;body.sequence=last.sequence+1;body.input=input;
      }
      const {data,error}=await client.functions.invoke('arcade-verify',{
        body,headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(6000)
      });
      await session();
      if(error || generation!==version || !data?.challenge || data.game!==game ||
         typeof data.completed!=='boolean' || !Number.isInteger(data.sequence) || !data.view ||
         (body.restart && (data.challenge===body.restart || data.sequence!==0)) ||
         (body.challenge && (data.challenge!==body.challenge || data.sequence!==body.sequence)) ||
         (data.completed && (data.receipt?.id!==data.challenge || !Number.isInteger(data.receipt.score))))
        throw Error('No confirmation');
      last=data;
      return data;
    }
    return {clear,status,send};
  };
}

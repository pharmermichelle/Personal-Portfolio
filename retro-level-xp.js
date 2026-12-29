/* Retro Games Hub: opt-in level XP adapter, version 1.
 * Game scripts must call begin(level) when actual play starts, and complete(level)
 * only after genuine success. Client events are NOT proof for leaderboards.
 * Server owns level limits, timer checks, awards, dedupe, and user identity.
 */
(function(global){
 "use strict";
 const script=document.currentScript;
 const gameId=script?.dataset?.gameId;
 if(!gameId||global.RetroLevelXP)return;
 let rewards=null,client=null,identity=null,active=null,requested=null;
 let beginTask=null,finishTask=null,initializing=false;
 let authRevision=0;
 function emit(type,detail){
   global.dispatchEvent(new CustomEvent("retro-level-xp",{
     detail:{gameId,type,...detail}
   }));
 }
 function init(){
   if(initializing||!global.RetroRewards||!global.retroArcadeSupabaseClient)return;
   initializing=true;
   client=global.retroArcadeSupabaseClient;
   rewards=global.RetroRewards.create({
     gameId,version:"v1",
     onUpdate:info=>{
       if(info.type==="award"){
         const amount=Number(info.awarded_xp)||0;
         if(amount)global.dispatchEvent(new Event("retro-arcade-xp-updated"));
         emit("award",{level:info.level,amount,alreadyEarned:!amount});
       }
       if(info.type==="ready")emit("ready",{level:info.level});
     },
     onError:message=>emit("error",{message})
   });
   function identityChange(user){
     const id=user?.id||null;
     if(identity!==id){
       // Retain startup requests during initial session discovery only.
       if(identity)requested=null;
       identity=id;active=null;beginTask=null;finishTask=null;
     }
     rewards.setClient(client,user||null);
     if(identity&&requested!==null)void start(requested);
   }
   client.auth.onAuthStateChange((_evt,session)=>{
     const revision=++authRevision;
     setTimeout(()=>{if(revision===authRevision)identityChange(session?.user||null);},0);
   });
   void client.auth.getSession().then(({data})=>{if(!authRevision)identityChange(data?.session?.user||null);})
     .catch(()=>emit("error",{message:"Account unavailable; guest play continues."}));
 }
 async function start(level){
   if(!Number.isInteger(level)||level<1||level>500)return;
   requested=level;
   if(!rewards||!identity){init();return;}
   // A quick win must finish its claim before the next reward attempt begins.
   // RetroRewards supports only one active attempt per game/client.
   if(finishTask)try{await finishTask;}catch(_error){}
   if(!identity||requested!==level)return;
   if(active===level&&beginTask)return beginTask;
   active=level;
   beginTask=rewards.begin(level,true);
   return beginTask;
 }
 async function complete(level){
   if(!Number.isInteger(level)||level<1||level>500)return;
   if(requested===level)requested=null;
   if(!rewards||!identity){
     emit("guest",{level});
     return {type:"guest"};
   }
   if(active!==level){emit("error",{message:"This level had no signed-in reward attempt."});return;}
   if(finishTask)return finishTask;
   const userAtClear=identity;
   const pending=beginTask;
   const claim=(async()=>{
     if(pending)await pending;
     if(!identity||identity!==userAtClear||pending!==beginTask)return;
     const result=await rewards.completed(level,[]);
     if(active===level&&pending===beginTask){active=null;beginTask=null;}
     return result;
   })();
   finishTask=claim;
   try{return await claim;}
   finally{if(finishTask===claim)finishTask=null;}
 }
 global.RetroLevelXP={begin:start,complete,getGameId:()=>gameId};
 global.addEventListener("retro-arcade-auth-ready",init);
 if(global.retroArcadeSupabaseClient)init();
})(window);

/* Private account history: existing verified rows only, never device scores or XP. */
(function(root){
 "use strict";
 function createReader(client,onState){
  let owner=null,revision=0;
  function setOwner(id){owner=typeof id==="string"&&id?id:null;++revision;onState({status:owner?"idle":"signed-out",rows:[]});}
  async function load(gameId){
   const token=++revision,account=owner;
   if(!account){onState({status:"signed-out",rows:[]});return;}
   onState({status:"loading",rows:[]});
   try{
    const {data,error}=await client.from("game_scores").select("id,score,created_at").eq("user_id",account).eq("game_id",gameId).eq("is_verified",true).order("score",{ascending:false}).order("created_at",{ascending:true}).order("id",{ascending:true}).limit(10);
    if(token!==revision||owner!==account)return;
    if(error)throw error;
    if(!Array.isArray(data))throw Error("Invalid score response");
    // A missing, boolean or blank score is not a verified zero. Some database
    // clients return integral numeric columns as strings; accept digits only.
    const rows=data.slice(0,10).filter(r=>r&&
      (typeof r.score==="number"||(typeof r.score==="string"&&/^\d+$/.test(r.score)))&&
      Number.isSafeInteger(Number(r.score))&&Number(r.score)>=0&&
      typeof r.created_at==="string"&&Number.isFinite(Date.parse(r.created_at)))
      .map(r=>({score:Number(r.score),at:r.created_at}));
    onState({status:"ready",rows});
   }catch{if(token===revision&&owner===account)onState({status:"error",rows:[]});}
  }
  function cancel(){++revision;onState({status:owner?"idle":"signed-out",rows:[]});}
  return {setOwner,load,cancel};
 }
 function mount({client,games,doc=root.document,search=root.location?.search||""}){
  const panel=doc.getElementById("account-score-history"),select=doc.getElementById("account-score-game"),status=doc.getElementById("account-score-status"),body=doc.getElementById("account-score-rows"),refresh=doc.getElementById("account-score-refresh");
  if(!panel||!select||!status||!body||!refresh)return null;
  const ids=new Set();
  for(const [title,id] of games){ids.add(id);const option=doc.createElement("option");option.value=id;option.textContent=title;select.append(option);}
  const requested=new URLSearchParams(search).get("game");if(ids.has(requested))select.value=requested;
  let currentOwner=null;
  const reader=createReader(client,state=>{
   body.replaceChildren();refresh.disabled=!currentOwner||state.status==="loading";
   const messages={idle:"Open this panel or refresh to see your verified account scores.","signed-out":"Sign in to see your own verified account scores.",loading:"Loading your verified scores…",error:"Verified scores are unavailable. Try again."};
   status.textContent=state.status==="ready"?(state.rows.length?state.rows.length+" verified score records. Times shown in your local timezone.":"No verified account scores recorded for this game yet. Device bests and XP do not count as verified scores."):messages[state.status];
   for(const [i,row] of state.rows.entries()){const tr=doc.createElement("tr");[String(i+1),row.score.toLocaleString(),new Date(row.at).toLocaleString()].forEach((value,j)=>{const td=doc.createElement("td");td.dataset.label=["RANK","SCORE","DATE / TIME"][j];td.textContent=value;tr.append(td);});body.append(tr);}
  });
  function load(){if(panel.open&&currentOwner&&ids.has(select.value))void reader.load(select.value);}
  panel.addEventListener("toggle",()=>{if(panel.open)load();else reader.cancel();});
  select.addEventListener("change",load);refresh.addEventListener("click",load);
  return {setAccount(user){const next=user&&!user.is_anonymous&&typeof user.id==="string"?user.id:null;if(next===currentOwner)return;currentOwner=next;reader.setOwner(next);load();}};
 }
 const api=Object.freeze({createReader,mount});if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.RetroAccountScoreHistory=api;
})(typeof window!=="undefined"?window:globalThis);

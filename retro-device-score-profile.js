(() => {
 "use strict";
 const api=window.RetroDeviceScoreHistory;
 const $=id=>document.getElementById(id);
 const select=$("device-history-game"),body=$("device-history-rows"),status=$("device-history-status"),legacy=$("device-history-legacy");
 if(!select||!body||!status||!legacy)return;
 if(!api){status.textContent="Device history is unavailable.";return;}
 for(const [id,label] of Object.entries(api.games)){const opt=document.createElement("option");opt.value=id;opt.textContent=label;select.append(opt);}
 const params=new URLSearchParams(location.search),requested=params.get("game");
 const stageApi=window.RetroStageHistory,stageField=$("device-history-stage-field"),stageSelect=$("device-history-stage");
 let stageGame=null;
 if(api.supported(requested))select.value=requested;
 function render(){
  const id=select.value,d=stageApi?.descriptor(id);
  stageField.hidden=!d||d.count===1;
  if(d)stageField.querySelector("label").textContent="Choose a "+d.label.toLowerCase();
  if(stageGame!==id){
   stageGame=id;stageSelect.replaceChildren();
   if(d){for(let n=1;n<=d.count;n++){const o=document.createElement("option");o.value=String(n);o.textContent=d.names?.[n-1]||d.label+" "+n;stageSelect.append(o);}
    const n=Number(params.get("stage"));stageSelect.value=String(id===requested&&stageApi.validStage(id,n)?n:1);
   }
  }
  const stage=Number(stageSelect.value);
  const rows=d?stageApi.read(id,stage):api.read(id);
  const best=d?stageApi.legacyBest(id,stage):(api.legacyBest(id)??window.RetroStandaloneHistory?.legacyBest(id)??null);
  body.replaceChildren();
  legacy.textContent=best===null?"":"Existing device best: "+best.toLocaleString()+" (date and player not recorded"+(id==="simon-says"?"; guest runs only":"")+").";
  status.textContent=rows.length?rows.length+" completed result"+(rows.length===1?"":"s")+" saved on this browser. Times shown in your local timezone.":"No dated completed results yet. Play a full game to start your history.";
  if(id==="backyard-cornhole")status.textContent+=" Scores are tournament matches won.";
  if(id==="simon-says")status.textContent+=" Scores are rounds cleared in finished runs.";
  if(id==="grass-snake")status.textContent+=" Scores are completed survival seconds.";
  if(id==="neon-pong")status.textContent+=" Scores are best rally lengths in completed matches, across CPU difficulties.";
  if(id==="bugged-out")status.textContent+=" Scores are final garden-defense points; retries can start from a saved wave.";
  if(id==="fallen-grid")status.textContent+=" Scores are terminal campaign points; retries can start from a saved sector.";
  if(id==="brick-blitz")status.textContent+=" Scores are points earned in successful individual level clears across all levels, not accumulated progress.";
  if(d){const order=d.higher?"Most ":"Fewest ",stageName=d.names?.[stage-1]||d.label+" "+stage;status.textContent+=d.count===1?" "+order.toLowerCase()+" "+d.unit+" first.":" "+stageName+": "+order.toLowerCase()+d.unit+" first. Other "+d.label.toLowerCase()+"s have separate records.";}
  if(id==="hockey-gear-rush")status.textContent+=" Only unassisted Rush clears are included. Existing mixed-mode best times stay in the game.";
  if(id==="acorn-ascent")status.textContent+=" Successful placements and re-placements count, even if undone later. Only completed branches without revealed hints are included.";
  if(id==="cut-the-cheese")status.textContent+=" Completed board clears only, levels 1–200. Tools and time extensions are allowed, and boards may vary; these are personal device records, not competitive rankings.";
  if(id==="claws-vs-paws")status.textContent+=" Successful campaign and practice battles only, excluding bonus missions. Simulation time includes game speed; squad upgrades and boosts can affect results.";
  if(id==="wizards-mana")status.textContent+=" Total mana collected at the tenth golem purchase, including passive generation. Lower totals indicate less surplus mana. Restored victories are not dated records.";
  if(id==="revive-nature")status.textContent+=" Dated achievements at 5, 10, 15, 20 and 25 newly restored plots per biome. Harvesting an already restored plot or loading saved progress does not create an achievement.";
  if(id==="community-garden")status.textContent+=" Dated achievements when positive decisions reach growth goals of 10, 25, 50, 75 or 100. Previously saved growth and spending points do not create records.";
  if(id==="ferret-life")status.textContent+=" Banked apples, yarn and coins at the Living Room exit into the Dining Room. The game is a work in progress; no later room completion is available. Restoring a room or spending items does not create records.";
  if(id==="whack-a-bug")status.textContent+=" Final points from completed 20-second rounds. Red bugs count for three points. Device scores are not verified XP receipts.";
  if(id==="inbox-hero")status.textContent+=" Final points when all three lives are lost, including resumed device runs. Correct actions earn ten points; mistakes cost five. XP proof sets are separate.";
  if(id==="lemon-pound-cake")status.textContent+=" Uninterested passers at the first 100% double-take victory, including resumed runs. Fewer is better; restoring a won display does not add a result.";
  const labels=["RANK","SCORE","PLAYER","DATE / TIME"];
  rows.forEach((row,i)=>{
   const tr=document.createElement("tr");
   [String(i+1),d?.scale?(row.score/d.scale).toFixed(1):row.score.toLocaleString(),"Device player",new Date(row.at).toLocaleString()].forEach((value,j)=>{
    const td=document.createElement("td");td.dataset.label=labels[j];td.textContent=value;tr.append(td);
   });
   body.append(tr);
  });
 }
 select.addEventListener("change",render);
 stageSelect.addEventListener("change",render);
 window.addEventListener("storage",render);
 window.addEventListener("pageshow",render);
 render();
})();

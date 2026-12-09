/* Daily discovery only: no bonus XP, completion claims, or account writes. */
(function(root){
"use strict";
const epoch=Date.UTC(2026,11,9),dayMs=86400000;
const rotation=Object.freeze(["tic-tac-toe","brick-blitz","memory-match","grass-snake","simon-says","rink-putt","2048","neon-pong","five-dice-challenge","reaction-time","four-in-a-row","word-scramble","fallen-grid","hockey-gear-rush","hangman","minesweeper","rock-paper-scissors","higher-or-lower","backyard-cornhole","heads-or-tails"]);
function pick(games,now=Date.now()){
 if(!Number.isFinite(now)||!Array.isArray(games))return null;
 const byId=new Map(games.filter(g=>g?.platform?.includes("mobile")&&g.platform.includes("desktop")).map(g=>[g.id,g]));
 const day=Math.floor((now-epoch)/dayMs);
 const start=((day%rotation.length)+rotation.length)%rotation.length;
 for(let n=0;n<rotation.length;n++){
  const game=byId.get(rotation[(start+n)%rotation.length]);
  if(game)return {game,date:new Date(epoch+day*dayMs).toISOString().slice(0,10),nextAt:epoch+(day+1)*dayMs};
 }
 return null;
}
const api={pick,rotation};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.RetroDailySpotlight=api;
})(typeof window!=="undefined"?window:globalThis);

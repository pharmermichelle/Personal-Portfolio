/* Optional catalog for standalone device histories. Existing records stay separate. */
(function(root){
"use strict";
const games=[["coastline-cruiser","Coastline Cruiser"],["survive-2026","Survive 2026"],["grass-snake","Grass Snake: Bug Hunt"],["neon-pong","Neon Pong"],["bugged-out","Bugged Out!"],["fallen-grid","Fallen Grid"],["brick-blitz","Brick Blitz"],["rink-putt","Rink Putt"],["hockey-gear-rush","Hockey Gear Rush"],["acorn-ascent","Acorn Ascent"],["cut-the-cheese","Cut the Cheese"],["claws-vs-paws","Claws vs. Paws"],["wizards-mana","Wizard’s Mana Forge"],["revive-nature","Revive Nature"],["community-garden","Community Garden"],["ferret-life","Ferret Life"],["whack-a-bug","Whack-a-Bug"],["inbox-hero","Inbox Hero"],["lemon-pound-cake","Lemon Pound Cake"]];
function legacyBest(id,s){
 try{
  s=s??root.localStorage;
  if(id==="whack-a-bug"){
   const raw=s.getItem("highScore"),n=Number(raw);
   return raw?.trim()&&Number.isSafeInteger(n)&&n>=0&&n<=1e9?n:null;
  }
  if(id==="coastline-cruiser"){
   const rows=JSON.parse(s.getItem("coastlineHighScores")||"[]");
   if(!Array.isArray(rows))return null;
   const scores=rows.filter(r=>r&&typeof r.initials==="string"&&/^[A-Z]{1,3}$/.test(r.initials)&&Number.isSafeInteger(r.score)&&r.score>=0).map(r=>r.score);
   return scores.length?Math.max(...scores):null;
  }
  if(id==="grass-snake"||id==="neon-pong"){
   const snake=id==="grass-snake",r=JSON.parse(s.getItem(snake?"retro:grass-snake:device:v1":"retro:neon-pong:stats:v1")||"null");
   const value=snake?r?.bestSeconds:r?.bestRally;
   return Number.isSafeInteger(value)&&value>=0&&value<=1e9?value:null;
  }
  if(id==="survive-2026"){
   const r=JSON.parse(s.getItem("retro-survive-2026-record-v1")||"null");
   return r?.version===1&&Number.isSafeInteger(r.score)&&r.score>=0&&r.score<=100000000? r.score:null;
  }
 }catch{}
 return null;
}
function newRun(){try{return root.crypto.randomUUID()}catch{return null;}}
const api={games,legacyBest,newRun};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else {root.RetroExtraScoreGames=games;root.RetroStandaloneHistory=api;}
})(typeof window!=="undefined"?window:globalThis);

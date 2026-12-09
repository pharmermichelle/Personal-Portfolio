/* Device-only completed-run history. Never used for XP or public rankings. */
(function(root){
 "use strict";
 const games=Object.freeze({"heads-or-tails":"Heads or Tails","higher-or-lower":"Higher or Lower","rock-paper-scissors":"Rock Paper Scissors","tic-tac-toe":"Tic-Tac-Toe","five-dice-challenge":"Five Dice Challenge","memory-match":"Memory Match","four-in-a-row":"Four in a Row","2048":"2048","minesweeper":"Minesweeper","word-scramble":"Word Scramble","hangman":"Hangman","reaction-time":"Reaction Time","backyard-cornhole":"Backyard Cornhole","simon-says":"Simon Says"});
 const modes=Object.freeze({"heads-or-tails":"coin","higher-or-lower":"cards","rock-paper-scissors":"rps","tic-tac-toe":"ttt","five-dice-challenge":"dice","memory-match":"memory","four-in-a-row":"four","2048":"2048","minesweeper":"mines","word-scramble":"scramble","hangman":"hangman","reaction-time":"reaction","backyard-cornhole":"cornhole-tournament-v1","simon-says":"simon"});
 const supported=id=>Object.hasOwn(games,id);
 const key=id=>"retro-device-scores-v1:"+id;
 const validScore=n=>Number.isSafeInteger(n)&&Math.abs(n)<=1000000000;
 const validDate=s=>typeof s==="string"&&s.length<=30&&Number.isFinite(Date.parse(s));
 function normalize(rows){
  if(!Array.isArray(rows))return [];
  const unique=new Set();
  return rows.filter(r=>r&&typeof r.id==="string"&&r.id.length>0&&r.id.length<=80&&validScore(r.score)&&validDate(r.at))
   .filter(r=>{if(unique.has(r.id))return false;unique.add(r.id);return true;})
   .map(r=>({id:r.id,score:r.score,at:r.at}))
   .sort((a,b)=>b.score-a.score||Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id)).slice(0,10);
 }
 function read(id,storage){
  if(!supported(id))return [];
  try{return normalize(JSON.parse((storage??root.localStorage).getItem(key(id))||"[]"));}catch{return [];}
 }
 function record(id,score,runId,storage,at=new Date().toISOString()){
  if(!supported(id)||!validScore(score)||typeof runId!=="string"||!runId||runId.length>80||!validDate(at))return false;
  try{
   const store=storage??root.localStorage;
   const rows=read(id,store);
   if(rows.some(r=>r.id===runId))return true;
   store.setItem(key(id),JSON.stringify(normalize([...rows,{id:runId,score,at}])));
   return true;
  }catch{return false;}
 }
 function legacyBest(id,storage){
  if(!supported(id))return null;
  try{const raw=(storage??root.localStorage).getItem("retro-classics-preview-best-"+modes[id]);if(raw===null||raw.trim()==="")return null;const n=Number(raw);return validScore(n)&&n>=0?n:null;}catch{return null;}
 }
 const api=Object.freeze({games,supported,read,record,legacyBest});
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 else root.RetroDeviceScoreHistory=api;
})(typeof window!=="undefined"?window:globalThis);

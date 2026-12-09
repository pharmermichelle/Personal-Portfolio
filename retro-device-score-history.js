/* Local completed runs only; not XP or verified rankings. */
(function(root){
"use strict";
const catalog=[["heads-or-tails","Heads or Tails","coin"],["higher-or-lower","Higher or Lower","cards"],["rock-paper-scissors","Rock Paper Scissors","rps"],["tic-tac-toe","Tic-Tac-Toe","ttt"],["five-dice-challenge","Five Dice Challenge","dice"],["memory-match","Memory Match","memory"],["four-in-a-row","Four in a Row","four"],["2048","2048","2048"],["minesweeper","Minesweeper","mines"],["word-scramble","Word Scramble","scramble"],["hangman","Hangman","hangman"],["reaction-time","Reaction Time","reaction"],["backyard-cornhole","Backyard Cornhole","cornhole-tournament-v1"],["simon-says","Simon Says","simon"]];
const games=Object.freeze(Object.fromEntries(catalog)),modes=Object.fromEntries(catalog.map(([id,,mode])=>[id,mode])),supported=id=>Object.hasOwn(games,id),key=id=>"retro-device-scores-v1:"+id;
const valid=r=>r&&typeof r.id==="string"&&r.id.length>0&&r.id.length<=80&&Number.isSafeInteger(r.score)&&Math.abs(r.score)<=1e9&&typeof r.at==="string"&&r.at.length<=30&&Number.isFinite(Date.parse(r.at));
function normalize(rows){
 const seen=new Set();
 return (Array.isArray(rows)?rows:[]).filter(r=>valid(r)&&!seen.has(r.id)&&seen.add(r.id)).map(({id,score,at})=>({id,score,at})).sort((a,b)=>b.score-a.score||Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id)).slice(0,10);
}
function read(id,s){try{return supported(id)?normalize(JSON.parse((s??root.localStorage).getItem(key(id))||"[]")):[];}catch{return [];}}
function record(id,score,runId,s,at=new Date().toISOString()){
 const row={id:runId,score,at};if(!supported(id)||!valid(row))return false;
 try{s=s??root.localStorage;const rows=read(id,s);if(!rows.some(r=>r.id===runId))s.setItem(key(id),JSON.stringify(normalize([...rows,row])));return true;}catch{return false;}
}
function legacyBest(id,s){try{if(!supported(id))return null;const raw=(s??root.localStorage).getItem("retro-classics-preview-best-"+modes[id]);const n=Number(raw);return raw?.trim()&&Number.isSafeInteger(n)&&n>=0&&n<=1e9?n:null;}catch{return null;}}
const api=Object.freeze({games,supported,read,record,legacyBest});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.RetroDeviceScoreHistory=api;
})(typeof window!=="undefined"?window:globalThis);

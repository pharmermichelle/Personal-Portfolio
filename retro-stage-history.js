/* Local per-stage records. Lower values are better; never used for XP or public ranking. */
(function(root){
"use strict";
const descriptors=Object.freeze({"lemon-pound-cake":Object.freeze({count:1,label:"Display",unit:"uninterested passers",min:0,max:10000000}),"ferret-life":Object.freeze({count:1,label:"Living Room",unit:"banked items",min:20,max:3000000,higher:true}) ,"community-garden":Object.freeze({count:1,label:"Garden",unit:"growth",min:10,max:100,higher:true,values:Object.freeze([10,25,50,75,100])}),"rink-putt":Object.freeze({count:10,label:"Hole",unit:"strokes",min:1,max:1000000}),"hockey-gear-rush":Object.freeze({count:15,label:"Room",unit:"seconds",min:1,max:99999,scale:10}),"acorn-ascent":Object.freeze({count:10,label:"Branch",unit:"placements",min:1,max:1000000}),"cut-the-cheese":Object.freeze({count:200,label:"Level",unit:"shots",min:1,max:1000000}),"claws-vs-paws":Object.freeze({count:999,label:"Level",unit:"battle seconds",min:1,max:1000000,scale:10}),"wizards-mana":Object.freeze({count:1,label:"Forge",unit:"mana channeled",min:1,max:Number.MAX_SAFE_INTEGER}),"revive-nature":Object.freeze({count:4,label:"Biome",unit:"plots restored",min:5,max:25,step:5,higher:true,names:Object.freeze(["Pasture","Lakeside","Desert","Forested Mountain"])})});
const descriptor=id=>Object.hasOwn(descriptors,id)?descriptors[id]:null;
const validStage=(id,stage)=>Number.isInteger(stage)&&stage>=1&&stage<=(descriptor(id)?.count||0);
const key=(id,stage)=>"retro-device-stage-records-v1:"+id+":"+stage;
function validRow(id,r){
 const d=descriptor(id);
 return d&&r&&typeof r.id==="string"&&r.id.length>0&&r.id.length<=80&&Number.isSafeInteger(r.score)&&r.score>=d.min&&r.score<=d.max&&(!d.step||r.score%d.step===0)&&(!d.values||d.values.includes(r.score))&&typeof r.at==="string"&&r.at.length<=30&&Number.isFinite(Date.parse(r.at));
}
function normalize(id,rows){
 const seen=new Set();
 return (Array.isArray(rows)?rows:[]).filter(r=>validRow(id,r)&&!seen.has(r.id)&&seen.add(r.id)).map(({id,score,at})=>({id,score,at})).sort((a,b)=>(descriptor(id).higher?b.score-a.score:a.score-b.score)||Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id)).slice(0,10);
}
function read(id,stage,s){
 if(!validStage(id,stage))return [];
 try{return normalize(id,JSON.parse((s??root.localStorage).getItem(key(id,stage))||"[]"));}catch{return [];}
}
function record(id,stage,score,runId,s,at=new Date().toISOString()){
 const row={id:runId,score,at};if(!validStage(id,stage)||!validRow(id,row))return false;
 try{s=s??root.localStorage;const raw=s.getItem(key(id,stage));let rows;try{rows=normalize(id,JSON.parse(raw||"[]"));}catch{rows=[];}if(!rows.some(r=>r.id===runId))s.setItem(key(id,stage),JSON.stringify(normalize(id,[...rows,row])));return true;}catch{return false;}
}
function legacyBest(id,stage,s){
 if(id!=="rink-putt"||!validStage(id,stage))return null;
 try{
  const r=JSON.parse((s??root.localStorage).getItem("retro-rink-checkpoint-v1")||"null");
  if(r?.version!==1||!Number.isInteger(r.next)||r.next<0||r.next>=10||!Array.isArray(r.best)||r.best.length!==10||!r.best.every(n=>n===null||(Number.isSafeInteger(n)&&n>=1&&n<=1000000)))return null;
  return r.best[stage-1];
 }catch{return null;}
}
function newRun(){try{return root.crypto.randomUUID()}catch{return null;}}
function rushTime(seconds,mode,assisted){if(mode!=="rush"||assisted||!Number.isFinite(seconds)||seconds<=0||seconds>=10000)return null;const n=Math.round(seconds*10);return n>=1&&n<=99999?n:null;}
function battleTime(seconds,won,bonus){if(!won||bonus||!Number.isFinite(seconds)||seconds<=0)return null;const n=Math.round(seconds*10);return n>=1&&n<=1000000?n:null;}
const api={descriptor,validStage,read,record,legacyBest,newRun,rushTime,battleTime};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.RetroStageHistory=api;
})(typeof window!=="undefined"?window:globalThis);

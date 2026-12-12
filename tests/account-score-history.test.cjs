const test=require("node:test");
const assert=require("node:assert/strict");
const {createReader}=require("../retro-account-score-history.js");
const rows=[{id:"a",score:4,created_at:"2026-12-09T00:00:00Z"},{id:"b",score:3,created_at:"2026-12-09T01:00:00Z"}];
function stub(responder){
 const calls=[];const client={from(table){calls.push(["from",table]);const q={};for(const method of ["select","eq","order"])q[method]=(...args)=>{calls.push([method,...args]);return q;};q.limit=n=>{calls.push(["limit",n]);return responder();};return q;}};
 return {calls,client};
}
test("private account game query is verified-only, sorted and limited to ten",async()=>{
 const {calls,client}=stub(async()=>({data:rows}));const states=[];const reader=createReader(client,s=>states.push(s));
 await reader.load("tic-tac-toe");assert.equal(calls.length,0);
 reader.setOwner("owner-a");await reader.load("tic-tac-toe");
 assert.deepEqual(calls,[["from","game_scores"],["select","id,score,created_at"],["eq","user_id","owner-a"],["eq","game_id","tic-tac-toe"],["eq","is_verified",true],["order","score",{ascending:false}],["order","created_at",{ascending:true}],["order","id",{ascending:true}],["limit",10]]);
 assert.deepEqual(states.at(-1),{status:"ready",rows:rows.map(r=>({score:r.score,at:r.created_at}))});
});
test("logout clears immediately and discards stale private rows",async()=>{
 let resolve;const {client}=stub(()=>new Promise(r=>resolve=r));const states=[];const reader=createReader(client,s=>states.push(s));
 reader.setOwner("owner-a");const pending=reader.load("2048");reader.setOwner(null);
 assert.deepEqual(states.at(-1),{status:"signed-out",rows:[]});
 resolve({data:rows});await pending;assert.deepEqual(states.at(-1),{status:"signed-out",rows:[]});
});
test("switching accounts cannot display a previous account response",async()=>{
 const pending=[];const {client}=stub(()=>new Promise(r=>pending.push(r)));const states=[];const reader=createReader(client,s=>states.push(s));
 reader.setOwner("owner-a");const first=reader.load("2048");reader.setOwner("owner-b");const second=reader.load("2048");pending[1]({data:[]});await second;pending[0]({data:rows});await first;
 assert.deepEqual(states.at(-1),{status:"ready",rows:[]});
});
test("new game selection wins over old requests",async()=>{
 const pending=[];const {client}=stub(()=>new Promise(r=>pending.push(r)));const states=[];const reader=createReader(client,s=>states.push(s));
 reader.setOwner("owner-a");const first=reader.load("2048");const second=reader.load("simon-says");pending[1]({data:[]});await second;pending[0]({data:rows});await first;
 assert.deepEqual(states.at(-1),{status:"ready",rows:[]});
});
test("query error and canceled request do not leave stale scores",async()=>{
 const {client}=stub(async()=>({error:{message:"failed"}}));const states=[];const reader=createReader(client,s=>states.push(s));reader.setOwner("owner-a");await reader.load("2048");assert.deepEqual(states.at(-1),{status:"error",rows:[]});reader.cancel();assert.deepEqual(states.at(-1),{status:"idle",rows:[]});
});


test("verified account history rejects missing, coerced and malformed scores while retaining real zero",async()=>{
 const data=[null,undefined,false,true,""," ",[],{},"1e2",0].map((score,i)=>({id:"r"+i,score,created_at:"2026-12-09T00:00:00Z"}));
 const {client}=stub(async()=>({data}));const states=[];const reader=createReader(client,s=>states.push(s));
 reader.setOwner("owner-a");await reader.load("2048");
 assert.deepEqual(states.at(-1),{status:"ready",rows:[{score:0,at:"2026-12-09T00:00:00Z"}]});
});
test("verified history accepts digit-only integral strings and rejects unsafe values",async()=>{
 const data=["12","0","-1","1.5",Number.MAX_SAFE_INTEGER+1,Infinity,3].map((score,i)=>({id:"r"+i,score,created_at:"2026-12-09T00:00:00Z"}));
 data.push({score:8,created_at:"invalid-date"});
 const {client}=stub(async()=>({data}));const states=[];const reader=createReader(client,s=>states.push(s));
 reader.setOwner("owner-a");await reader.load("2048");
 assert.deepEqual(states.at(-1).rows.map(r=>r.score),[12,0,3]);
});

const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const history=require("../retro-device-score-history.js");
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}};
const date=i=>new Date(Date.UTC(2026,11,9,0,0,i)).toISOString();
test("stores at most ten completed scores per game and orders descending",()=>{
 const s=memory();for(let i=0;i<15;i++)assert.equal(history.record("tic-tac-toe",i,"run-"+i,s,date(i)),true);
 assert.deepEqual(history.read("tic-tac-toe",s).map(r=>r.score),[14,13,12,11,10,9,8,7,6,5]);
 assert.deepEqual(history.read("memory-match",s),[]);
});
test("same run is not duplicated, ties retain earliest date, and zero is valid",()=>{
 const s=memory();history.record("2048",0,"a",s,date(0));history.record("2048",5,"b",s,date(2));history.record("2048",5,"c",s,date(1));history.record("2048",99,"b",s,date(3));
 assert.deepEqual(history.read("2048",s).map(r=>r.id),["c","b","a"]);
});
test("legacy best is separate, untimestamped, and never fabricated",()=>{
 const s=memory();assert.equal(history.legacyBest("tic-tac-toe",s),null);
 s.setItem("retro-classics-preview-best-ttt","4");assert.equal(history.legacyBest("tic-tac-toe",s),4);assert.deepEqual(history.read("tic-tac-toe",s),[]);
});
test("bad inputs and unavailable storage never break gameplay",()=>{
 const s=memory();s.setItem("retro-device-scores-v1:2048","broken");
 assert.deepEqual(history.read("2048",s),[]);
 assert.equal(history.record("2048",NaN,"a",s),false);assert.equal(history.record("cornhole",10,"a",s),false);
 const blocked={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
 assert.equal(history.record("2048",5,"a",blocked),false);
 assert.deepEqual(history.read("2048",blocked),[]);
});
test("Classics hooks only completed rounds and initializes distinct run IDs",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../minigame/retro-classics/index.html"),"utf8");
 assert.match(html,/if\(round===max\)\{recordHistory\(\);/);
 assert.match(html,/function finishSingle\(points,msg\).*recordHistory\(\);/);
 assert.match(html,/function reset\(\)\{startHistoryRun\(\);/);
 assert.match(html,/retro-player-profile\.html\?game=/);
});

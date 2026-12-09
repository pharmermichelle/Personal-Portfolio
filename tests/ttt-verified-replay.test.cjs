"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {VERSION,verifySeries}=require("../tools/verified-scores/ttt-series.cjs");
const win=[0,1,2],winDraws=[2,1],loss=[0,1,8],lossDraws=[2,1,1],draw=[0,2,3,7,8],drawDraws=[3,0,0,0];
const fixture=()=>({payload:{version:VERSION,boards:[win,loss,draw,win,win].map(b=>b.slice()),claimedScore:3},trusted:[winDraws,lossDraws,drawDraws,winDraws,winDraws].map(b=>b.slice())});
test("recomputes wins, losses and draws across exactly five boards",()=>{
 const {payload,trusted}=fixture();
 assert.deepEqual(verifySeries(payload,trusted),{ok:true,gameId:"tic-tac-toe",version:VERSION,score:3,results:["X","O","draw","X","X"]});
});
test("rejects fabricated score and wrong version",()=>{
 const {payload,trusted}=fixture();
 assert.equal(verifySeries({...payload,claimedScore:5},trusted).reason,"score_mismatch");
 assert.equal(verifySeries({...payload,claimedScore:6},trusted).reason,"score_range");
 assert.equal(verifySeries({...payload,version:"old"},trusted).reason,"version");
});
test("requires complete five-board transcript and ignores player-supplied opponent draws",()=>{
 const {payload,trusted}=fixture();
 assert.equal(verifySeries({...payload,boards:payload.boards.slice(0,4)},trusted).reason,"series_length");
 assert.equal(verifySeries({...payload,trustedOpponentDraws:trusted},undefined).reason,"series_length");
 assert.equal(verifySeries({...payload,boards:[[],...payload.boards.slice(1)]},trusted).reason,"board_length");
});
test("rejects illegal, occupied, out of bounds and post-terminal moves",()=>{
 const {payload,trusted}=fixture();
 for(const invalid of [[0,0,2],[0,3,2],[0,9,2],[0,1.5,2]]){
  assert.equal(verifySeries({...payload,boards:[invalid,...payload.boards.slice(1)]},trusted).reason,"illegal_move");
 }
 assert.equal(verifySeries({...payload,boards:[[0,1,2,8],...payload.boards.slice(1)]},trusted).reason,"trailing_move");
 assert.equal(verifySeries({...payload,boards:[[0,1],...payload.boards.slice(1)]},trusted).reason,"incomplete_board");
});
test("rejects truncated, extra or impossible trusted opponent events",()=>{
 const {payload,trusted}=fixture();
 for(const invalid of [[2],[8,1],[-1,1],[2,1.5]]){
  assert.equal(verifySeries(payload,[invalid,...trusted.slice(1)]).reason,"opponent_transcript");
 }
 assert.equal(verifySeries(payload,[[2,1,0],...trusted.slice(1)]).reason,"trailing_opponent_draw");
});
test("zero wins remains a valid completed series",()=>{
 const payload={version:VERSION,boards:Array.from({length:5},()=>loss.slice()),claimedScore:0};
 assert.equal(verifySeries(payload,Array.from({length:5},()=>lossDraws.slice())).score,0);
});

test("rejects malformed payload shapes and forged opponent outcomes",()=>{
 const {payload,trusted}=fixture();
 for(const bad of [null,undefined,[],{},42,"score"]){
  assert.equal(verifySeries(bad,trusted).ok,false);
 }
 for(const claimedScore of [NaN,Infinity,-1,2.5,"3",null]){
  assert.equal(verifySeries({...payload,claimedScore},trusted).reason,"score_range");
 }
 for(const bad of [null,{},[],[null],["0"],[0.5],[true]]){
  const forged=[bad,...trusted.slice(1)];
  assert.equal(verifySeries(payload,forged).ok,false);
 }
 // An alternate opponent choice may yield a different legal game, but it
 // must never be accepted without its matching, independently owned record.
 assert.equal(verifySeries(payload,[[0,1],...trusted.slice(1)]).ok,false);
});

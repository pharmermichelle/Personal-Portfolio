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


const {createAttemptStore}=require("../tools/verified-scores/ttt-attempt.cjs");
const alice={id:"alice"},bob={id:"bob"};
function attemptFixture(options={}){
 let time=1000,serial=0,draws=0;
 const store=createAttemptStore({now:()=>time,nonce:()=>"nonce-"+(++serial),draw:()=>[2,1][draws++%2],...options});
 return {store,advance:ms=>{time+=ms;},drawCount:()=>draws};
}
function finishWins(store,session,id){
 let result,seq=0;
 for(let n=0;n<5;n++)for(const cell of [0,1,2])result=store.move(session,id,++seq,cell);
 return result;
}
test("server-owned attempt computes five wins, with no client score or draw input",()=>{
 const {store,drawCount}=attemptFixture();
 const start=store.begin(alice,VERSION);
 assert.equal(start.ok,true);assert.equal(start.sequence,0);
 assert.equal(Object.hasOwn(start,"owner"),false);assert.equal(Object.hasOwn(start,"draws"),false);
 const final=finishWins(store,alice,start.id);
 assert.equal(final.terminal,true);assert.equal(final.score,5);assert.equal(final.completedBoards,5);
 assert.equal(drawCount(),10);
 assert.deepEqual(store.move(alice,start.id,15,2),final);
 assert.equal(store.move(alice,start.id,16,0).reason,"terminal");
});
test("attempt requires authentication and binds opaque identity and game version",()=>{
 const {store}=attemptFixture();
 for(const session of [null,{}, {id:"anon",is_anonymous:true}])assert.equal(store.begin(session,VERSION).reason,"authentication");
 assert.equal(store.begin(alice,"bad-version").reason,"version");
 const start=store.begin(alice,VERSION);
 assert.equal(store.begin(alice,VERSION).reason,"active_attempt");
 assert.equal(store.move(bob,start.id,1,0).reason,"unavailable");
 assert.equal(store.move(alice,"guessed-nonce",1,0).reason,"unavailable");
 assert.equal(store.move(null,start.id,1,0).reason,"authentication");
 assert.equal(store.move(alice,start.id,1,0).ok,true);
});
test("duplicate, out-of-order and occupied moves cannot reroll or mutate receipts",()=>{
 const {store,drawCount}=attemptFixture(),id=store.begin(alice,VERSION).id;
 assert.equal(store.move(alice,id,2,0).reason,"sequence");
 assert.equal(store.move(alice,id,1,9).reason,"invalid_move");
 const first=store.move(alice,id,1,0);
 assert.equal(first.opponentCell,3);first.board[0]="forged";
 const retry=store.move(alice,id,1,0);
 assert.equal(retry.board[0],"X");assert.equal(drawCount(),1);
 assert.equal(store.move(alice,id,1,2).reason,"sequence");
 assert.equal(store.move(alice,id,2,3).reason,"occupied");
 assert.equal(drawCount(),1);
 assert.equal(store.move(alice,id,2,1).ok,true);assert.equal(drawCount(),2);
 assert.equal(store.move(alice,id,1,0).reason,"sequence");
});
test("expired attempts cannot continue; per-account start budget is independent",()=>{
 const h=attemptFixture({ttlMs:100,maxPerWindow:1,windowMs:1000});
 const id=h.store.begin(alice,VERSION).id;
 h.advance(100);
 assert.equal(h.store.move(alice,id,1,0).reason,"unavailable");
 assert.equal(h.store.begin(alice,VERSION).reason,"rate_limit");
 assert.equal(h.store.begin(bob,VERSION).ok,true);
 h.advance(900);
 const fresh=h.store.begin(alice,VERSION);
 assert.equal(fresh.ok,true);assert.notEqual(fresh.id,id);
 assert.equal(h.store.move(alice,id,1,0).reason,"unavailable");
});
test("invalid trusted opponent draw never consumes a move",()=>{
 let draws=0;
 const {store}=attemptFixture({draw:()=>draws++===0?999:2});
 const id=store.begin(alice,VERSION).id;
 assert.equal(store.move(alice,id,1,0).reason,"opponent_source");
 const result=store.move(alice,id,1,0);
 assert.equal(result.ok,true);assert.equal(result.sequence,1);assert.equal(result.opponentCell,3);
});
test("attempt store fails closed at its in-memory capacity",()=>{
 const {store}=attemptFixture({maxAttempts:1});
 assert.equal(store.begin(alice,VERSION).ok,true);
 assert.equal(store.begin(bob,VERSION).reason,"capacity");
});


test("attempt model independently verifies a mixed series of wins, losses and draws",()=>{
 const {payload,trusted}=fixture(),values=trusted.flat(),results=[];
 const {store}=attemptFixture({draw:()=>values.shift()});
 const id=store.begin(alice,VERSION).id;
 let seq=0,receipt;
 for(const board of payload.boards){
   for(const cell of board){receipt=store.move(alice,id,++seq,cell);assert.equal(receipt.ok,true)}
   results.push(receipt.result);
 }
 assert.deepEqual(results,["X","O","draw","X","X"]);assert.equal(receipt.terminal,true);
 assert.equal(receipt.score,3);assert.equal(values.length,0);
});
test("expired nonce cannot be reissued within the lifetime of the store",()=>{
 const h=attemptFixture({ttlMs:10,nonce:()=>"repeated"});
 const id=h.store.begin(alice,VERSION).id;h.advance(10);
 assert.equal(h.store.move(alice,id,1,0).reason,"unavailable");
 assert.equal(h.store.begin(alice,VERSION).reason,"nonce");
 assert.equal(h.store.begin(bob,VERSION).reason,"nonce");
});
test("nonce history is bounded and invalid nonce sources fail closed",()=>{
 const h=attemptFixture({maxNonceHistory:1,ttlMs:1});
 assert.equal(h.store.begin(alice,VERSION).ok,true);h.advance(1);
 assert.equal(h.store.begin(bob,VERSION).reason,"capacity");
 for(const nonce of [()=>"",()=>"x".repeat(129),()=>{throw Error("entropy")}])
   assert.equal(attemptFixture({nonce}).store.begin(alice,VERSION).reason,"nonce");
});
test("invalid limits, backward clocks and entropy errors cannot progress an attempt",()=>{
 for(const ttlMs of [0,-1,NaN,Infinity,1.2])assert.throws(()=>createAttemptStore({ttlMs}),/Invalid attempt limits/);
 let time=100,draws=0;
 const {store}=attemptFixture({now:()=>time,draw:()=>{if(draws++===0)throw Error("entropy");return 2}});
 const id=store.begin(alice,VERSION).id;
 time=99;assert.equal(store.move(alice,id,1,0).reason,"clock");
 time=NaN;assert.equal(store.move(alice,id,1,0).reason,"clock");
 time=101;assert.equal(store.move(alice,id,1,0).reason,"opponent_source");
 assert.equal(store.move(alice,id,1,0).sequence,1);
});

test("only the owner can recover an interrupted attempt or terminal receipt",()=>{
 const h=attemptFixture({ttlMs:100}),{store}=h;
 const start=store.begin(alice,VERSION);
 const id=start.id;
 assert.equal(store.status(null,id).reason,"authentication");
 assert.equal(store.status(bob,id).reason,"unavailable");
 assert.equal(store.status(alice,id).lastReceipt,null);
 const first=store.move(alice,id,1,0);
 const recovered=store.status(alice,id);
 assert.deepEqual(recovered.lastReceipt,first);
 recovered.board[0]="forged";
 recovered.lastReceipt.board[0]="forged";
 assert.equal(store.status(alice,id).board[0],"X");
 assert.equal(store.status(alice,id).lastReceipt.board[0],"X");
 assert.equal(h.drawCount(),1);

 const final=finishWins(store,alice,id);
 const terminal=store.status(alice,id);
 assert.equal(terminal.terminal,true);
 assert.equal(terminal.completedBoards,5);
 assert.deepEqual(terminal.lastReceipt,final);
 assert.equal(store.status(bob,id).reason,"unavailable");
 h.advance(100);
 assert.equal(store.status(alice,id).reason,"unavailable");
});

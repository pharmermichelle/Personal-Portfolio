const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../minigame/pound_cake/main.js"), "utf8");
function functionSource(name, next) {
  const start = source.indexOf("function " + name + "(");
  const end = source.indexOf("\nfunction " + next + "(", start);
  assert.ok(start >= 0 && end > start, name + " source exists");
  return source.slice(start, end);
}
const restart = functionSource("restartGame", "tryBuy");
const spawn = functionSource("spawnLoop", "checkWin");

test("restart invalidates stale spawn callbacks and starts exactly one fresh loop", () => {
  const callbacks = [];
  let spawns = 0;
  const ctx = {
    spawnGeneration: 0, cakeStartGeneration: 0, verifiedCakeRun: null, gameStarted: true, gameWon: false,
    points: 30, doubleTakes: 5, uninterestedPassers: 2,
    upgrades: { cake: 2, case: 1, table: 1 },
    purchased: { cake15: true, case15: true },
    statusText: { textContent: "" },
    updateUI() {}, hideWinModal() {},
    startCakeRound() { spawns++; callbacks.push(() => { if (ctx.spawnGeneration === 1) spawns++; }); },
    createPasser() { spawns++; },
    setTimeout(fn) { callbacks.push(fn); },
    Math
  };
  vm.createContext(ctx);
  vm.runInContext(restart + "\n" + spawn, ctx);
  vm.runInContext("spawnLoop()", ctx);
  assert.equal(spawns, 1);
  const stale = callbacks.shift();
  vm.runInContext("restartGame()", ctx);
  assert.equal(spawns, 2);
  stale();
  assert.equal(spawns, 2, "old scheduled callback must not create a passer");
  assert.equal(ctx.spawnGeneration, 1);
  assert.equal(ctx.points, 0);
  callbacks.shift()();
  assert.equal(spawns, 3, "new run continues spawning");
});

test("finished or unstarted games do not schedule new passers", () => {
  const ctx = {
    spawnGeneration: 0, gameStarted: false, gameWon: false,
    createPasser() { throw Error("unexpected passer"); },
    setTimeout() { throw Error("unexpected timer"); },
    Math
  };
  vm.createContext(ctx);
  vm.runInContext(spawn, ctx);
  vm.runInContext("spawnLoop()", ctx);
  ctx.gameStarted = true;
  ctx.gameWon = true;
  vm.runInContext("spawnLoop()", ctx);
});

const moveSource=functionSource("cakeMove","scheduleVerifiedPasser");
const scheduleStart=source.indexOf("function scheduleVerifiedPasser(");
const scheduleEnd=source.indexOf("\nasync function startCakeRound(",scheduleStart);
assert.ok(scheduleStart>=0&&scheduleEnd>scheduleStart);
const scheduleSource=source.slice(scheduleStart,scheduleEnd);
function recoveryHarness(replies,options={}){
 const calls=[],applied=[],timers=[],created=[],status={textContent:""};
 const run={step:0,queue:Promise.resolve()};
 let fallbacks=0;
 const context={
  verifiedCakeRun:run,gameWon:false,cakeXpStatus:status,
  cakeRpc:async(r,step,action,target)=>{
   calls.push({step,action,target});
   assert.ok(replies.length,"unexpected RPC");
   return replies.shift();
  },
  setTimeout(fn,ms){timers.push(ms);if(options.defer)options.defer.push(fn);else fn();},
  spawnLoop(){fallbacks++;},
  createPasser(proof){created.push(proof);},
  performance:{now:()=>1000},Date,Math,Number,Error,Promise
 };
 vm.createContext(context);
 vm.runInContext(moveSource+"\n"+scheduleSource,context);
 return {run,context,calls,applied,timers,created,status,fallbacks:()=>fallbacks,
  async move(action,target){context.cakeMove(run,action,target,(receipt,actual)=>applied.push({receipt,actual}));await run.queue;}};
}
test("early resolve retries the same step and advances only for an accepted receipt",async()=>{
 const h=recoveryHarness([{status:"too_soon"},{status:"too_soon"},{status:"played",points:1}]);
 await h.move("resolve",4);
 assert.deepEqual(h.calls,[{step:1,action:"resolve",target:4},{step:1,action:"resolve",target:4},{step:1,action:"resolve",target:4}]);
 assert.equal(h.run.step,1);assert.equal(h.applied.length,1);
 assert.deepEqual(h.timers,[150,150]);assert.equal(h.fallbacks(),0);
});
test("late sheriff tap resolves the same passer at the same step instead of stalling",async()=>{
 const h=recoveryHarness([{status:"too_late"},{status:"played",points:0}]);
 await h.move("tap",7);
 assert.deepEqual(h.calls,[{step:1,action:"tap",target:7},{step:1,action:"resolve",target:7}]);
 assert.equal(h.run.step,1);assert.equal(h.applied[0].actual,"resolve");
});
test("spawn cooldown retries, then creates a single passer without a premature next-spawn timer",async()=>{
 const h=recoveryHarness([{status:"spawn_too_soon"},{status:"played",passer:1,sheriff:false,server_now:"2026-12-09T18:00:00Z",resolve_at:"2026-12-09T18:00:04Z",next_spawn:"2026-12-09T18:00:04.200Z",points:0}]);
 h.context.scheduleVerifiedPasser(h.run);await h.run.queue;
 assert.deepEqual(h.calls,[{step:1,action:"spawn",target:0},{step:1,action:"spawn",target:0}]);
 assert.equal(h.created.length,1);assert.equal(h.created[0].nextSpawnAt,5200);
 assert.deepEqual(h.timers,[150]);assert.equal(h.run.step,1);
});
test("unexpected pending passer or exhausted timing retries falls back exactly once without advancing",async()=>{
 for(const replies of [[{status:"passer_pending"}],Array.from({length:20},()=>({status:"spawn_too_soon"}))]){
  const h=recoveryHarness(replies);await h.move("spawn",0);
  assert.equal(h.run.step,0);assert.equal(h.fallbacks(),1);assert.equal(h.applied.length,0);
  assert.equal(h.context.verifiedCakeRun,null);
  assert.match(h.status.textContent,/Continue on this device/);
 }
});
test("restart during a timing retry cannot advance the abandoned run",async()=>{
 const deferred=[];
 const h=recoveryHarness([{status:"too_soon"}],{defer:deferred});
 const done=h.move("resolve",9);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(deferred.length,1);
 h.context.verifiedCakeRun={step:0};deferred.shift()();
 await done;
 assert.equal(h.calls.length,1);assert.equal(h.run.step,0);
 assert.equal(h.applied.length,0);assert.equal(h.fallbacks(),0);
});
test("passer callback is single-flight and schedules next spawn only after accepted resolution",()=>{
 const start=source.indexOf("  let resolutionPending = false;");
 const end=source.indexOf("\n  if (proof) setTimeout(",start);
 assert.ok(start>=0&&end>start);
 const run={},calls=[],timers=[];
 const ctx={proof:{run,id:8,nextSpawnAt:5200},reacted:false,generation:1,spawnGeneration:1,verifiedCakeRun:run,gameWon:false,points:2,performance:{now:()=>5100},
  cakeMove(r,a,t,apply){calls.push({r,a,t,apply});},
  rewardDoubleTake(){ctx.reacted=true;},markUninterested(){ctx.reacted=true;},
  updateUI(){},setTimeout(fn,ms){timers.push(ms);},scheduleVerifiedPasser(){}};
 vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
 ctx.verifyPasser("tap");ctx.verifyPasser("resolve");ctx.verifyPasser("tap");
 assert.equal(calls.length,1);assert.deepEqual(timers,[]);
 calls[0].apply({status:"played",points:4},"tap");
 assert.equal(ctx.points,4);assert.deepEqual(timers,[100]);
 ctx.verifyPasser("resolve");assert.equal(calls.length,1);
});


const rpcStart=source.indexOf("async function cakeRpc(");
const rpcEnd=source.indexOf("\nfunction cakeMove(",rpcStart);
assert.ok(rpcStart>=0&&rpcEnd>rpcStart);
const rpcSource=source.slice(rpcStart,rpcEnd);
function rpcHarness({session,rpc}={}){
  const calls=[],authCalls=[];
  const run={id:"run-one",player:"player-one",generation:3};
  const ctx={cakeStartGeneration:3,verifiedCakeRun:run};
  run.client={
    auth:{getSession:async()=>{authCalls.push(1);return session?session(ctx):{data:{session:{user:{id:run.player}}}};}},
    rpc:async(name,params)=>{calls.push({name,...params});return rpc?rpc(ctx,calls.length):{data:{status:"played"}};}
  };
  vm.createContext(ctx);vm.runInContext(rpcSource,ctx);
  return {run,ctx,calls,authCalls,move:(step=1)=>ctx.cakeRpc(run,step,step===0?"start":"spawn",0)};
}
test("transient transport failure retries exactly the same proof payload",async()=>{
  const h=rpcHarness({rpc:(_,n)=>n===1?Promise.reject(Error("network")):{data:{status:"played"}}});
  assert.equal((await h.move()).status,"played");
  assert.equal(h.calls.length,2);assert.deepEqual(h.calls[0],h.calls[1]);
});
test("restart while an RPC is in flight prevents stale retries and receipt acceptance",async()=>{
  for(const reply of [{error:{message:"network"}},{data:{status:"played"}}]){
    let release;
    const h=rpcHarness({rpc:()=>new Promise(resolve=>{release=resolve;})});
    const pending=h.move();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(h.calls.length,1);
    h.ctx.cakeStartGeneration++;h.ctx.verifiedCakeRun=null;
    release(reply);
    await assert.rejects(pending,/round abandoned/);
    assert.equal(h.calls.length,1);
  }
});
test("restart during session lookup prevents even the first stale start RPC",async()=>{
  let release;
  const h=rpcHarness({session:()=>new Promise(resolve=>{release=resolve;})});
  h.ctx.verifiedCakeRun=null;
  const pending=h.move(0);
  await new Promise(resolve=>setImmediate(resolve));
  h.ctx.cakeStartGeneration++;
  release({data:{session:{user:{id:h.run.player}}}});
  await assert.rejects(pending,/round abandoned/);
  assert.equal(h.calls.length,0);
});
test("anonymous or switched account cannot submit a proof RPC",async()=>{
  for(const user of [{id:"player-one",is_anonymous:true},{id:"other-player"}]){
    const h=rpcHarness({session:()=>({data:{session:{user}}})});
    await assert.rejects(h.move(),/account changed/);
    assert.equal(h.calls.length,0);
  }
});
test("device-only fallback invalidates an active proof without a new generation",async()=>{
  const h=rpcHarness();h.ctx.verifiedCakeRun=null;
  await assert.rejects(h.move(),/round abandoned/);
  assert.equal(h.calls.length,0);assert.equal(h.authCalls.length,0);
});


test("a successful proof receipt is discarded after logout or an account switch",async()=>{
  for(const next of [null,{id:"other-player"},{id:"player-one",is_anonymous:true}]){
    let user={id:"player-one"};
    const h=rpcHarness({session:()=>({data:{session:user?{user}:null}}),rpc:()=>{user=next;return {data:{status:"complete",awarded_xp:12}}}});
    await assert.rejects(h.move(),/account changed/);
    assert.equal(h.calls.length,1);
    assert.equal(h.authCalls.length,2);
  }
});
test("restart while validating the returned receipt discards it without another RPC",async()=>{
  let release,checks=0;
  const h=rpcHarness({session:()=>++checks===1?{data:{session:{user:{id:"player-one"}}}}:new Promise(resolve=>{release=resolve;})});
  const pending=h.move();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.calls.length,1);assert.equal(typeof release,"function");
  h.ctx.cakeStartGeneration++;h.ctx.verifiedCakeRun=null;
  release({data:{session:{user:{id:"player-one"}}}});
  await assert.rejects(pending,/round abandoned/);
  assert.equal(h.calls.length,1);
});

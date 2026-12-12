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

test("all 14 canonical Classics games have independent history",()=>{
 const s=memory();assert.equal(Object.keys(history.games).length,14);
 assert.equal(history.record("backyard-cornhole",5,"corn-1",s,date(1)),true);
 assert.equal(history.record("simon-says",40,"simon-1",s,date(2)),true);
 assert.equal(history.record("backyard-cornhole",5,"corn-1",s,date(3)),true);
 assert.equal(history.read("backyard-cornhole",s).length,1);
 assert.equal(history.read("simon-says",s)[0].score,40);
 s.setItem("retro-classics-preview-best-cornhole-tournament-v1","3");
 s.setItem("retro-classics-preview-best-simon","9");
 assert.equal(history.legacyBest("backyard-cornhole",s),3);
 assert.equal(history.legacyBest("simon-says",s),9);
});
test("special game hooks record terminal results, not restored or unfinished rounds",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../minigame/retro-classics/index.html"),"utf8");
 const simon=fs.readFileSync(path.join(__dirname,"../minigame/retro-classics/simon-progression.js"),"utf8");
 assert.match(html,/function cornFinish\(\).*historyApi\?\.record\(gameIds\.cornhole,corn\.wins,cornRunId\)/);
 assert.match(html,/onComplete:\(value,runId\)=>historyApi\?\.record\(gameIds\.simon,value,runId\)/);
 assert.match(simon,/if \(current.phase === "finished"\) \{\s*try \{ onComplete\?\.\(current.cleared, current.id\)/);
});

test("optional standalone catalog uses the same bounded storage without changing default Classics",()=>{
 const vm=require("node:vm");
 const code=fs.readFileSync(path.join(__dirname,"../retro-device-score-history.js"),"utf8");
 const extra=fs.readFileSync(path.join(__dirname,"../retro-standalone-score-games.js"),"utf8");
 const store=memory(),window={localStorage:store,crypto:{randomUUID:()=>"new-run"}};
 vm.runInNewContext(extra,{window});vm.runInNewContext(code,{window});
 const api=window.RetroDeviceScoreHistory;
 assert.equal(Object.keys(api.games).length,33);
 assert.equal(Object.keys(history.games).length,14);
 assert.equal(api.record("coastline-cruiser",30,"c1",store,date(0)),true);
 assert.equal(api.record("coastline-cruiser",99,"c1",store,date(1)),true);
 assert.equal(api.read("coastline-cruiser",store)[0].score,30);
 assert.equal(api.record("survive-2026",120,"s1",store,date(2)),true);
 assert.equal(api.read("survive-2026",store)[0].score,120);
 assert.equal(api.legacyBest("survive-2026",store),null);
 assert.equal(window.RetroStandaloneHistory.newRun(),"new-run");
});
test("standalone legacy bests retain existing scores, never manufacture dated history",()=>{
 const extra=require("../retro-standalone-score-games.js");
 const s=memory();
 s.setItem("coastlineHighScores",JSON.stringify([{initials:"ABC",score:50},{initials:"XYZ",score:100},{initials:"bad",score:1000}]));
 s.setItem("retro-survive-2026-record-v1",JSON.stringify({version:1,score:240,seconds:30}));
 assert.equal(extra.legacyBest("coastline-cruiser",s),100);
 assert.equal(extra.legacyBest("survive-2026",s),240);
 assert.equal(extra.legacyBest("unknown",s),null);
 s.setItem("coastlineHighScores","invalid");
 assert.equal(extra.legacyBest("coastline-cruiser",s),null);
});
test("standalone hooks are bound to completed runs and use canonical profile links",()=>{
 const cruiser=fs.readFileSync(path.join(__dirname,"../minigame/coastline-cruiser/cruiser.js"),"utf8");
 const survive=fs.readFileSync(path.join(__dirname,"../minigame/survive-2026/main.js"),"utf8");
 assert.match(cruiser,/if \(gameOver\) \{\s*if\(historyRunId\)window\.RetroDeviceScoreHistory\?\.record\("coastline-cruiser",score,historyRunId\)/);
 assert.match(survive,/function endGame\(\) \{\s*saveRecord\(\);\s*if\(historyRunId\)window\.RetroDeviceScoreHistory\?\.record\("survive-2026"/);
 assert.match(survive,/function startGame\(\) \{\s*if \(state\.running\) return;\s*resetGame\(\);\s*historyRunId/);
 assert.match(survive,/retro-player-profile\.html\?game=survive-2026#device-score-history/);
});

test("Snake and Pong record different units and retain their original local bests",()=>{
 const extra=require("../retro-standalone-score-games.js");
 const s=memory();
 s.setItem("retro:grass-snake:device:v1",JSON.stringify({bestSeconds:92,runs:3,bugs:7}));
 s.setItem("retro:neon-pong:stats:v1",JSON.stringify({wins:1,bestRally:12,matches:2}));
 assert.equal(extra.legacyBest("grass-snake",s),92);
 assert.equal(extra.legacyBest("neon-pong",s),12);
 assert.equal(extra.games.length,19);
});
test("Snake/Pong history uses terminal run metrics rather than XP or imported account records",()=>{
 const snake=fs.readFileSync(path.join(__dirname,"../minigame/grass-snake/index.html"),"utf8");
 const pong=fs.readFileSync(path.join(__dirname,"../minigame/neon-pong/index.html"),"utf8");
 assert.match(snake,/function end\(cleared=false\)\{\s*if\(state!=="running"\)return;\s*state="over";const seconds=Math.floor\(elapsed\/1000\);\s*if\(historyRunId\)window\.RetroDeviceScoreHistory\?\.record\("grass-snake",seconds,historyRunId\)/);
 assert.match(pong,/function finish\(won\)\{state="over";if\(historyRunId\)window\.RetroDeviceScoreHistory\?\.record\("neon-pong",matchBest,historyRunId\)/);
 assert.match(snake,/retro-player-profile\.html\?game=grass-snake#device-score-history/);
 assert.match(pong,/retro-player-profile\.html\?game=neon-pong#device-score-history/);
});

test("Bugged Out checkpoint is never an invented historical best",()=>{
 const extra=require("../retro-standalone-score-games.js"),s=memory();
 s.setItem("retro-bugged-out-checkpoint-v1",JSON.stringify({version:1,score:400,wave:3,strawberries:2}));
 assert.equal(extra.legacyBest("bugged-out",s),null);
 const html=fs.readFileSync(path.join(__dirname,"../minigame/bugged-out/index.html"),"utf8");
 const game=fs.readFileSync(path.join(__dirname,"../minigame/bugged-out/main.js"),"utf8");
 assert.match(html,/retro-player-profile\.html\?game=bugged-out#device-score-history/);
 assert.match(game,/gameOver = true;\s*if\(historyRunId\)window\.RetroDeviceScoreHistory\?\.record\("bugged-out",score,historyRunId\)/);
});

test("Grid and Brick progress is not a historical best",()=>{
 const extra=require("../retro-standalone-score-games.js"),s=memory();
 s.setItem("retro-fallen-grid-checkpoint-v1",JSON.stringify({version:1,level:2,lines:3,score:300,complete:false}));
 s.setItem("retro:brick-blitz:progress:v1",JSON.stringify({unlocked:5,score:1500}));
 assert.equal(extra.legacyBest("fallen-grid",s),null);
 assert.equal(extra.legacyBest("brick-blitz",s),null);
 const grid=fs.readFileSync(path.join(__dirname,"../minigame/Tide-Tetris/game.js"),"utf8");
 const brick=fs.readFileSync(path.join(__dirname,"../minigame/brick-blitz/index.html"),"utf8");
 assert.match(grid,/function endGame\(\) \{\s*gameOver = true;\s*recordTerminalScore\(\)/);
 assert.match(grid,/if\(level>=LEVEL_COUNT\)\{\s*gameOver=true;\s*recordTerminalScore\(\)/);
 assert.match(grid,/historyRunId=gridCheckpoint\?\.complete\?null:window\.RetroStandaloneHistory\?\.newRun\(\)/);
 assert.match(brick,/function clear\(\)\{\s*if\(historyRunId\)\{window\.RetroDeviceScoreHistory\?\.record\("brick-blitz",score,historyRunId\);historyRunId=null;/);
});

test("Rink stage records sort lowest strokes first, isolate holes, and retain ten",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 for(let i=1;i<=12;i++)assert.equal(stage.record("rink-putt",1,i,"r"+i,s,date(i)),true);
 assert.deepEqual(stage.read("rink-putt",1,s).map(r=>r.score),[1,2,3,4,5,6,7,8,9,10]);
 assert.equal(stage.record("rink-putt",1,99,"r1",s,date(2)),true);
 assert.equal(stage.read("rink-putt",1,s)[0].score,1);
 assert.equal(stage.record("rink-putt",2,2,"other",s,date(0)),true);
 assert.equal(stage.read("rink-putt",2,s).length,1);
 assert.equal(stage.record("rink-putt",11,1,"bad",s,date(1)),false);
 assert.equal(stage.record("rink-putt",1,0,"bad",s,date(1)),false);
 assert.deepEqual(stage.read("rink-putt",0,s),[]);
});
test("Rink checkpoint best is separate from dated history",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 s.setItem("retro-rink-checkpoint-v1",JSON.stringify({version:1,next:1,best:[3,...Array(9).fill(null)]}));
 assert.equal(stage.legacyBest("rink-putt",1,s),3);
 assert.equal(stage.legacyBest("rink-putt",2,s),null);
 assert.deepEqual(stage.read("rink-putt",1,s),[]);
 const blocked={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
 assert.equal(stage.record("rink-putt",1,3,"x",blocked,date(1)),false);
});

test("Rush records use tenths of seconds and exclude assisted, relaxed and cleanup play",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 assert.equal(stage.rushTime(12.34,"rush",false),123);
 assert.equal(stage.rushTime(12.36,"rush",false),124);
 for(const [seconds,mode,assisted] of [[0,"rush",false],[Infinity,"rush",false],[12,"rush",true],[12,"relaxed",false],[12,"cleanup",false]])assert.equal(stage.rushTime(seconds,mode,assisted),null);
 assert.equal(stage.record("hockey-gear-rush",15,123,"a",s,date(1)),true);
 assert.equal(stage.record("hockey-gear-rush",15,100,"b",s,date(2)),true);
 assert.deepEqual(stage.read("hockey-gear-rush",15,s).map(r=>r.score),[100,123]);
 assert.deepEqual(stage.read("hockey-gear-rush",14,s),[]);
 assert.equal(stage.record("hockey-gear-rush",16,100,"x",s,date(1)),false);
 s.setItem("retro:gear-rush:locker-progress:v2",JSON.stringify({version:2,bestTimes:{15:1}}));
 assert.equal(stage.legacyBest("hockey-gear-rush",15,s),null);
});
test("Gear Rush recording occurs after cleanup exclusion and uses the Rush eligibility helper",()=>{
 const game=fs.readFileSync(path.join(__dirname,"../minigame/hockey-gear-rush/gear-rush.js"),"utf8");
 assert.match(game,/historyTime=window\.RetroStageHistory\?\.rushTime\(elapsed,chosenMode,assisted\)/);
 assert.match(game,/if\(historyRunId&&Number.isSafeInteger\(historyTime\)\)window\.RetroStageHistory\?\.record\("hockey-gear-rush",level,historyTime,historyRunId\)/);
 assert.match(game,/historyRunId=window\.RetroStageHistory\?\.newRun\(\)/);
});

test("Acorn branch placement records are sorted independently and do not import progress",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 assert.equal(stage.record("acorn-ascent",1,4,"a",s,date(1)),true);
 assert.equal(stage.record("acorn-ascent",1,3,"b",s,date(2)),true);
 assert.deepEqual(stage.read("acorn-ascent",1,s).map(r=>r.score),[3,4]);
 assert.deepEqual(stage.read("acorn-ascent",2,s),[]);
 assert.equal(stage.record("acorn-ascent",11,9,"invalid",s,date(1)),false);
 s.setItem("acorn-ascent-progress-v2",JSON.stringify({level:4,acorns:4,complete:false}));
 assert.equal(stage.legacyBest("acorn-ascent",1,s),null);
});
test("Acorn placement increments only on valid placement and hint revelation excludes a clear",()=>{
 const game=fs.readFileSync(path.join(__dirname,"../minigame/acorn-ascent/main.js"),"utf8");
 assert.match(game,/placedPieces.push\(\{ shape: selection.shape,.*\}\);\s*placementCount\+\+/);
 assert.match(game,/hintedShapes.add\(next.id\);\s*revealedHint=true;/);
 assert.match(game,/if\(historyRunId&&!revealedHint\)window\.RetroStageHistory\?\.record\("acorn-ascent",currentLevel\+1,placementCount,historyRunId\)/);
 assert.match(game,/placementCount=0;revealedHint=false;/);
});

test("Cheese level shot records are bounded and ranked independently",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 assert.equal(stage.record("cut-the-cheese",200,7,"a",s,date(1)),true);
 assert.equal(stage.record("cut-the-cheese",200,5,"b",s,date(2)),true);
 assert.deepEqual(stage.read("cut-the-cheese",200,s).map(r=>r.score),[5,7]);
 assert.deepEqual(stage.read("cut-the-cheese",199,s),[]);
 assert.equal(stage.record("cut-the-cheese",201,1,"x",s,date(1)),false);
 assert.equal(stage.record("cut-the-cheese",1,0,"x",s,date(1)),false);
 s.setItem("retro-cut-cheese-highest-level-v1","12");
 assert.equal(stage.legacyBest("cut-the-cheese",1,s),null);
});
test("Cheese records are made on board clear, not timeout, and a fresh board gets a fresh ID",()=>{
 const game=fs.readFileSync(path.join(__dirname,"../minigame/Cut-the-Cheese/game.js"),"utf8");
 assert.match(game,/function advanceLevelIfNeeded\(\) \{\s*if\(grid.length\)return;\s*const finished=level;\s*if\(historyRunId\)\{window\.RetroStageHistory\?\.record\("cut-the-cheese",finished,shots,historyRunId\)/);
 assert.match(game,/function resetLevelBoard\(\)\{\s*historyRunId=window\.RetroStageHistory\?\.newRun\(\)/);
 assert.doesNotMatch(game.slice(game.indexOf('function endGame('),game.indexOf('function setAimFromPoint(')),/RetroStageHistory/);
});

test("Claws battle timing records only victorious nonbonus battles",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 assert.equal(stage.battleTime(12.34,true,false),123);
 assert.equal(stage.battleTime(12.36,true,false),124);
 for(const [seconds,won,bonus] of [[0,true,false],[Infinity,true,false],[10,false,false],[10,true,true]])assert.equal(stage.battleTime(seconds,won,bonus),null);
 assert.equal(stage.record("claws-vs-paws",999,123,"a",s,date(1)),true);
 assert.equal(stage.record("claws-vs-paws",999,100,"b",s,date(2)),true);
 assert.deepEqual(stage.read("claws-vs-paws",999,s).map(r=>r.score),[100,123]);
 assert.deepEqual(stage.read("claws-vs-paws",998,s),[]);
 assert.equal(stage.record("claws-vs-paws",1000,100,"invalid",s,date(1)),false);
 assert.equal(stage.legacyBest("claws-vs-paws",1,s),null);
});
test("Claws battle records are created before campaign, replay or bonus state changes",()=>{
 const game=fs.readFileSync(path.join(__dirname,"../minigame/claws-vs-paws/index.html"),"utf8");
 assert.match(game,/function enterBattle\(\).*resetBattle\(\);historyRunId=window\.RetroStageHistory\?\.newRun\(\);phase='battle'/);
 assert.match(game,/const historyTime=window\.RetroStageHistory\?\.battleTime\(time,won,!!activeBonus\)/);
 assert.match(game,/record\('claws-vs-paws',battleLevel\(\),historyTime,historyRunId\)/);
 assert.match(game,/function resetBattle\(\)\{historyRunId=null;/);
});

test("Wizard forge efficiency ranks lower mana first and excludes restored checkpoints",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 assert.equal(stage.record("wizards-mana",1,7000,"a",s,date(1)),true);
 assert.equal(stage.record("wizards-mana",1,6500,"b",s,date(2)),true);
 assert.deepEqual(stage.read("wizards-mana",1,s).map(r=>r.score),[6500,7000]);
 assert.equal(stage.record("wizards-mana",2,6000,"invalid",s,date(1)),false);
 s.setItem("retro-wizard-mana-checkpoint-v1",JSON.stringify({version:1,golemCount:10,totalManaCollected:6000}));
 assert.equal(stage.legacyBest("wizards-mana",1,s),null);
 const game=fs.readFileSync(path.join(__dirname,"../minigame/clickgame.js"),"utf8");
 assert.match(game,/golemCount\+\+;[\s\S]*?if\(golemCount===10\)\{[\s\S]*?record\("wizards-mana",1,totalManaCollected,runId\)/);
 const boot=game.slice(game.indexOf("  restore();"),game.indexOf('  toggleBtn.addEventListener'));
 assert.doesNotMatch(boot,/RetroStageHistory/);
});

test("Revive restoration achievements rank actual five-plot milestones by biome",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 assert.equal(stage.record("revive-nature",1,5,"a",s,date(1)),true);
 assert.equal(stage.record("revive-nature",1,25,"b",s,date(2)),true);
 assert.equal(stage.record("revive-nature",1,10,"c",s,date(3)),true);
 assert.deepEqual(stage.read("revive-nature",1,s).map(r=>r.score),[25,10,5]);
 assert.deepEqual(stage.read("revive-nature",2,s),[]);
 assert.equal(stage.record("revive-nature",1,7,"bad",s,date(1)),false);
 assert.equal(stage.record("revive-nature",5,25,"bad",s,date(1)),false);
 assert.equal(stage.descriptor("revive-nature").names[3],"Forested Mountain");
 const game=fs.readFileSync(path.join(__dirname,"../minigame/Revive-nature/revive-game.js"),"utf8");
 assert.match(game,/if \(!tile.restored\) \{\s*tile.restored = true;\s*biomeState.restoredCount \+= 1;\s*completedBiome = biomeState.restoredCount === 25;\s*if \(biomeState.restoredCount % 5 === 0\) \{/);
 assert.match(game,/record\("revive-nature",stage,biomeState.restoredCount,runId\)/);
});

test("Garden records only configured growth milestones, highest first",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 for(const n of [10,25,50,75,100])assert.equal(stage.record("community-garden",1,n,"garden"+n,s,date(1)),true);
 assert.deepEqual(stage.read("community-garden",1,s).map(r=>r.score),[100,75,50,25,10]);
 for(const n of [0,9,11,20,101])assert.equal(stage.record("community-garden",1,n,"invalid",s,date(1)),false);
 const game=fs.readFileSync(path.join(__dirname,"../minigame/community-garden.html"),"utf8");
 assert.match(game,/growthScore\+\+;\s*if\(KPIs.includes\(growthScore\)\)/);
 assert.match(game,/record\("community-garden",1,growthScore,runId\)/);
});

test("Ferret room unlock history records real banked totals, not saved room progress",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 assert.equal(stage.record("ferret-life",1,20,"a",s,date(1)),true);
 assert.equal(stage.record("ferret-life",1,24,"b",s,date(2)),true);
 assert.deepEqual(stage.read("ferret-life",1,s).map(r=>r.score),[24,20]);
 assert.equal(stage.record("ferret-life",1,19,"invalid",s,date(1)),false);
 assert.equal(stage.record("ferret-life",2,30,"invalid",s,date(1)),false);
 s.setItem("retro-ferret-life-checkpoint-v1",JSON.stringify({version:1,room:1,stash:{apple:10,yarn:5,coin:5},speed:0,capacity:1}));
 assert.equal(stage.legacyBest("ferret-life",1,s),null);
 const game=fs.readFileSync(path.join(__dirname,"../minigame/ferret-life/main.js"),"utf8");
 assert.match(game,/currentLevelIndex < LEVELS.length - 1 && globalStash.apple >= goal.apple && globalStash.yarn >= goal.yarn && globalStash.coin >= goal.coin/);
 assert.match(game,/record\("ferret-life",1,globalStash.apple\+globalStash.yarn\+globalStash.coin,runId\)/);
});

test("Whack device round scores remain separate from old best and account proof",()=>{
 const extra=require("../retro-standalone-score-games.js"),s=memory();
 s.setItem("highScore","17");assert.equal(extra.legacyBest("whack-a-bug",s),17);
 s.setItem("highScore","-1");assert.equal(extra.legacyBest("whack-a-bug",s),null);
 const game=fs.readFileSync(path.join(__dirname,"../minigame/whackgame.js"),"utf8");
 assert.match(game,/function startGame\(\) \{\s*historyRunId=window\.RetroStandaloneHistory\?\.newRun\(\)/);
 assert.match(game,/if \(timeLeft <= 0\) \{[\s\S]*?record\("whack-a-bug",score,historyRunId\)/);
 assert.match(game,/function resetGame\(\) \{\s*historyRunId=null;/);
});

test("Inbox history is recorded only on the last-life transition",()=>{
 const extra=require("../retro-standalone-score-games.js"),s=memory();
 s.setItem("retro-inbox-hero-checkpoint-v1",JSON.stringify({version:1,score:50,lives:0}));
 assert.equal(extra.legacyBest("inbox-hero",s),null);
 const game=fs.readFileSync(path.join(__dirname,"../minigame/inbox-hero.html"),"utf8");
 assert.match(game,/if \(lives === 0\) \{\s*const historyId=window\.RetroStandaloneHistory\?\.newRun\(\);\s*if\(historyId\)window\.RetroDeviceScoreHistory\?\.record\("inbox-hero",score,historyId\)/);
});

test("Lemon Pound Cake ranks fewer uninterested passers first, including zero",()=>{
 const stage=require("../retro-stage-history.js"),s=memory();
 for(const [n,id] of [[115,"a"],[0,"b"],[42,"c"]])assert.equal(stage.record("lemon-pound-cake",1,n,id,s,date(1)),true);
 assert.deepEqual(stage.read("lemon-pound-cake",1,s).map(r=>r.score),[0,42,115]);
 assert.equal(stage.record("lemon-pound-cake",1,-1,"invalid",s,date(1)),false);
 assert.equal(stage.record("lemon-pound-cake",2,1,"invalid",s,date(1)),false);
 s.setItem("retro-pound-cake-checkpoint-v1",JSON.stringify({version:1,gameWon:true,uninterestedPassers:42}));
 assert.equal(stage.legacyBest("lemon-pound-cake",1,s),null);
 const game=fs.readFileSync(path.join(__dirname,"../minigame/pound_cake/main.js"),"utf8");
 assert.match(game,/function checkWin\(\) \{\s*if \(gameWon\) return;\s*if \(getDoubleTakeChance\(\) >= 100\) \{\s*gameWon = true;\s*const historyId=window\.RetroStageHistory\?\.newRun\(\);\s*if\(historyId\)window\.RetroStageHistory\?\.record\("lemon-pound-cake",1,uninterestedPassers,historyId\)/);
});


test("transient storage read failures never overwrite an existing score history",()=>{
 const stage=require("../retro-stage-history.js");
 for(const [api,args] of [[history,["2048"]],[stage,["rink-putt",1]]]){
  const saved=memory();
  assert.equal(api.record(...args,7,"old-run",saved,date(0)),true);
  let writes=0;
  const unavailable={getItem(){throw Error("temporary read failure")},setItem(k,v){writes++;saved.setItem(k,v);}};
  assert.equal(api.record(...args,3,"new-run",unavailable,date(1)),false);
  assert.equal(writes,0);
  assert.equal(api.read(...args,saved)[0].id,"old-run");
 }
});
test("corrupt history is recoverable on a later successful write",()=>{
 const stage=require("../retro-stage-history.js");
 for(const [api,args,key] of [[history,["2048"],"retro-device-scores-v1:2048"],[stage,["rink-putt",1],"retro-device-stage-records-v1:rink-putt:1"]]){
  const s=memory();s.setItem(key,"not json");
  assert.equal(api.record(...args,3,"new-run",s,date(1)),true);
  assert.equal(api.read(...args,s)[0].score,3);
 }
});


test("Classics deferred history records early completions with their original timestamp",()=>{
 const vm=require("node:vm");
 const html=fs.readFileSync(path.join(__dirname,"../minigame/retro-classics/index.html"),"utf8");
 assert.match(html,/<script defer src="..\/..\/retro-device-score-history\.js\?v=4"><\/script>/);
 const line=html.split("\n").find(s=>s.startsWith("const historyApi="));
 assert.ok(line,"history adapter must exist");
 const handlers=[],writes=[],window={},document={readyState:"loading",addEventListener(name,cb,opts){assert.equal(name,"DOMContentLoaded");assert.equal(opts.once,true);handlers.push(cb)}};
 let now=Date.parse("2026-12-09T21:00:00Z");
 class Clock extends Date { constructor(){super(now)} }
 const api=vm.runInNewContext(line+"\nhistoryApi",{window,document,Date:Clock});
 api.record("tic-tac-toe",3,"early");assert.equal(writes.length,0);assert.equal(handlers.length,1);
 now+=10000;window.RetroDeviceScoreHistory={record(...args){writes.push(args)}};
 handlers.shift()();
 assert.deepEqual(writes[0],["tic-tac-toe",3,"early",undefined,"2026-12-09T21:00:00.000Z"]);
 api.record("tic-tac-toe",4,"later");
 assert.deepEqual(writes[1],["tic-tac-toe",4,"later",undefined,"2026-12-09T21:00:10.000Z"]);
 assert.equal(handlers.length,0);
});

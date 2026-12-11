const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','retro-game-hub.html'),'utf8');
const start=html.indexOf('const GAMES = [');
const end=html.indexOf('// --- Modern library browse:',start);
const source=html.slice(start,end);
const ids=[...source.matchAll(/(?:["']?id["']?)\s*:\s*["']([^"']+)["']/g)].map(m=>m[1]);
test('current catalog contains 33 unique game IDs, including 14 Retro Classics',()=>{
 assert.equal(ids.length,33,'Update docs/retro-game-hub/game-matrix.md when catalog changes');
 assert.equal(new Set(ids).size,ids.length,'Duplicate catalog game ID');
 assert.equal(ids.includes('choose-your-adventure'),false);
 assert.equal(ids.includes('brick-blitz'),true);
 assert.equal(ids.includes('simon-says'),true);
});
test('catalog documentation count stays synchronized',()=>{
 const docs=fs.readFileSync(path.join(__dirname,'..','docs/retro-game-hub/game-matrix.md'),'utf8');
 assert.match(docs,/\*\*33 titles\*\*/);
 assert.match(docs,/14 modes.*19 standalone/);
 assert.doesNotMatch(docs,/\| Choose Your Adventure \|/);
});

test('device history contains exactly the public game catalog IDs',()=>{
 const vm=require('node:vm');
 const window={};
 for(const name of ['retro-standalone-score-games.js','retro-device-score-history.js']){
   vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),{window});
 }
 assert.deepEqual(Object.keys(window.RetroDeviceScoreHistory.games).sort(),[...ids].sort());
});


test('all 33 canonical games persist and reload independent device results',()=>{
 const vm=require('node:vm'),saved=new Map();
 const storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
 function boot(){
  const window={localStorage:storage};
  for(const name of ['retro-standalone-score-games.js','retro-device-score-history.js','retro-stage-history.js']){
   vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),{window});
  }
  return {flat:window.RetroDeviceScoreHistory,stage:window.RetroStageHistory};
 }
 const first=boot(),expected=new Map(),at='2026-12-09T12:00:00Z';
 for(const [i,id] of ids.entries()){
  const d=first.stage.descriptor(id);
  const score=d?d.min:i+1;
  const run='run-'+id;
  const args=d?[id,1]:[id],api=d?first.stage:first.flat;
  assert.equal(api.read(...args).length,0,id+' starts empty');
  assert.equal(api.record(...args,score,run,storage,at),true,id+' records');
  assert.equal(api.record(...args,score,run,storage,at),true,id+' exact retry');
  expected.set(id,{score,run});
 }
 const next=boot();
 for(const id of ids){
  const d=next.stage.descriptor(id),args=d?[id,1]:[id],api=d?next.stage:next.flat;
  const rows=api.read(...args),want=expected.get(id);
  assert.equal(rows.length,1,id+' has exactly one result after reload');
  assert.equal(rows[0].id,want.run,id+' isolated run');
  assert.equal(rows[0].score,want.score,id+' preserved metric');
  assert.equal(rows[0].at,at);
  if(d&&d.count>1)assert.equal(api.read(id,2).length,0,id+' stage isolation');
  if(d)assert.equal(next.flat.read(id).length,0,id+' does not mix flat and stage history');
 }
 assert.equal(saved.size,33,'One isolated storage key per tested game');
});

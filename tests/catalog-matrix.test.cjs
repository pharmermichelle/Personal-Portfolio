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

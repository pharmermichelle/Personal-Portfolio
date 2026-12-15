const assert=require('node:assert/strict');
const {deal,move,legal,capacity,finished}=require('../minigame/freecell/rules.js');
const d=deal();
assert.deepEqual(d.slice(8).map(p=>p.length),[7,7,7,7,6,6,6,6]);
assert.equal(new Set(d.flat()).size,52);
const p=Array.from({length:16},(_,i)=>[i]);
p[8]=[6,18,4];p[9]=[20];
assert.equal(legal(p,8,0,9),false);
p[0]=[];p[10]=[];
assert.equal(capacity(p,10),2);
assert.equal(capacity(p,9),4);
assert.equal(legal(p,8,0,10),false);
assert.equal(legal(p,8,0,0),false);
assert.ok(move(p,8,0,9));
assert.deepEqual(p[9],[20,6,18,4]);
p[8]=[5,4];assert.equal(legal(p,8,0,10),false);
const end=Array.from({length:16},()=>[]);
for(let c=0;c<52;c++){
 end[8]=[c];
 assert.equal(finished(end),false);
 assert.ok(move(end,8,0,4+Math.floor(c/13)));
}
assert.ok(finished(end));
assert.equal(move(end,4,12,8),false);

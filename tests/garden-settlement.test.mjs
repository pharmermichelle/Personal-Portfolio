import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fixture} from '../tools/focus-garden/settlement.mjs';
import {beds,dailyBed} from '../minigame/focus-garden/beds.mjs';
import {solve,start,transform} from '../minigame/focus-garden/engine.mjs';
const moves=i=>solve(start(beds[i].layout));

if(!isMainThread){
  const {file,id}=workerData;
  const f=fixture(file);
  parentPort.postMessage(f.settle('A',id,moves(9)));
  f.db.close();
}else{
  test('real campaign trails in reverse order, all milestones and lifetime cap',()=>{
    const {issue,settle,db}=fixture();
    const badges=[],credited=[];
    for(let i=39;i>=0;i--){
      const path=moves(i),id=issue('A',i),r=settle('A',id,path);
      assert.deepEqual(settle('A',id,path),r);
      if(r.xp)credited.push([i,r.xp]);
      badges.push(...r.badges);
      assert.equal(settle('A',issue('A',i),path).xp,0);
    }
    assert.deepEqual(credited,[[30,2],[24,2],[17,2],[10,2],[0,2]]);
    assert.deepEqual(badges.sort(),['First Roots','Full Pockets','Golden Hand','Homecoming','Moonwalker']);
    assert.equal(db.prepare('SELECT sum(xp) n FROM ledger').get().n,10);
    db.close();
  });
  test('expiry, invalid evidence, sign-out, UTC rollover and 245 daily gardens',()=>{
    let now=Date.UTC(2027,0,3,23,59);
    const {issue,settle,db}=fixture(':memory:',()=>now);
    const id=issue('A',0),daily=issue('A',-1);
    for(const path of [[],['right'],[1],['up','down'],[...moves(0),'left'],Array(25).fill('right'),{xp:10}])
      assert.throws(()=>settle('A',id,path));
    for(const who of ['B','',null])assert.throws(()=>settle(who,id,moves(0)));
    now+=60000;
    assert.throws(()=>settle('A',daily,moves(0)),/Expired/);
    now+=1800000;
    assert.throws(()=>settle('A',id,moves(0)),/Expired/);
    for(let n=0;n<245;n++,now+=86400000){
      const {source,symmetry}=dailyBed(Math.floor(now/86400000));
      const path=solve(start(transform(source,symmetry)));
      for(let j=0;j<2;j++)assert.equal(settle('A',issue('A',-1),path).xp,0);
    }
    assert.equal(db.prepare('SELECT count(*) n FROM daily').get().n,245);
    for(const table of ['best','ledger'])assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0);
    db.close();
  });
  test('rollback, independent connections racing a chapter, restart and changed retry',async t=>{
    const dir=mkdtempSync(join(tmpdir(),'garden-')),file=join(dir,'test.db');
    t.after(()=>rmSync(dir,{recursive:true,force:true}));
    const f=fixture(file);
    for(let i=0;i<9;i++)f.settle('A',f.issue('A',i),moves(i));
    const ids=[f.issue('A',9),f.issue('A',9)];
    f.db.exec("CREATE TRIGGER fault BEFORE UPDATE ON attempts BEGIN SELECT RAISE(ABORT,'fault'); END");
    assert.throws(()=>f.settle('A',ids[0],moves(9)),/fault/);
    assert.equal(f.db.prepare('SELECT count(*) n FROM best').get().n,9);
    f.db.exec('DROP TRIGGER fault');
    f.db.close();
    const results=await Promise.all(ids.map(id=>new Promise((resolve,reject)=>{
      new Worker(new URL(import.meta.url),{workerData:{file,id}}).once('message',resolve).once('error',reject);
    })));
    assert.equal(results[0].xp+results[1].xp,2);
    const reopened=fixture(file);
    assert.deepEqual(reopened.settle('A',ids[0],moves(9)),results[0]);
    assert.throws(()=>reopened.settle('A',ids[0],['left']),/Changed/);
    assert.equal(reopened.db.prepare('SELECT sum(xp) n FROM ledger').get().n,2);
    reopened.db.close();
  });
}

if(isMainThread)test('Homecoming grants one persistent, removable crown without gold or bonus XP',async t=>{
  const {crownId}=await import('../tools/focus-garden/crown.mjs');
  const dir=mkdtempSync(join(tmpdir(),'garden-hat-')),file=join(dir,'test.db');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  let f=fixture(file);
  for(let i=1;i<40;i++)f.settle('A',f.issue('A',i),moves(i));
  assert.throws(()=>f.wear('A',crownId),/Not owned/);
  // Only final legal moves are sent. The detour is longer than par.
  const path=['up','right','down','right'],id=f.issue('A',0);
  f.db.exec("CREATE TRIGGER fault BEFORE UPDATE ON attempts BEGIN SELECT RAISE(ABORT,'fault'); END");
  assert.throws(()=>f.settle('A',id,path),/fault/);
  assert.equal(f.wardrobe('A').owned,null);
  f.db.exec('DROP TRIGGER fault');
  const r=f.settle('A',id,path);
  assert.deepEqual(r.badges,['Homecoming']);
  assert.equal(r.cosmetic,crownId);
  assert.equal(r.xp,2);
  assert.deepEqual(f.settle('A',id,path),r);
  assert.equal(f.settle('A',f.issue('A',0),moves(0)).cosmetic,undefined);
  assert.equal(f.db.prepare('SELECT sum(xp) n FROM ledger').get().n,10);
  assert.equal(f.db.prepare('SELECT count(*) n FROM hats').get().n,1);
  assert.deepEqual(f.wardrobe('A'),{owned:crownId,hat:null});
  f.wear('A',crownId);
  f.db.close();
  f=fixture(file);
  assert.equal(f.wardrobe('A').hat,crownId);
  assert.equal(f.wardrobe('B').owned,null);
  assert.throws(()=>f.wear('B',crownId),/Not owned/);
  assert.throws(()=>f.wear('A','fake'),/Unknown/);
  f.wear('A',null);
  f.db.close();
  f=fixture(file);
  assert.deepEqual(f.wardrobe('A'),{owned:crownId,hat:null});
  f.db.close();
});

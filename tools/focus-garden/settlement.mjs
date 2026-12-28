// Offline acceptance only. The fixture owns authentication, time and attempts.
// No browser imports, HTTP endpoint, production credentials or account writes.
import {crownId} from './crown.mjs';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {beds,chapters,dailyBed} from '../../minigame/focus-garden/beds.mjs';
import {start,step,solve,complete,transform,directions} from '../../minigame/focus-garden/engine.mjs';

const utc=ms=>Math.floor(ms/86400000);
export function fixture(file=':memory:',clock=Date.now){
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY, owner TEXT, bed INTEGER,
      issued INTEGER, version INTEGER, proof TEXT, receipt TEXT);
    CREATE TABLE IF NOT EXISTS best(owner TEXT,bed INTEGER,moves INTEGER,gold INTEGER,PRIMARY KEY(owner,bed));
    CREATE TABLE IF NOT EXISTS daily(owner TEXT,day INTEGER,PRIMARY KEY(owner,day));
    CREATE TABLE IF NOT EXISTS badges(owner TEXT,name TEXT,PRIMARY KEY(owner,name));
    CREATE TABLE IF NOT EXISTS hats(owner TEXT PRIMARY KEY, item TEXT NOT NULL,
      worn INTEGER NOT NULL DEFAULT 0 CHECK(worn IN (0,1)));
    CREATE TABLE IF NOT EXISTS ledger(owner TEXT,chapter INTEGER CHECK(chapter BETWEEN 1 AND 5),
      xp INTEGER CHECK(xp=2),PRIMARY KEY(owner,chapter));`);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const one=(sql,...args)=>db.prepare(sql).get(...args);
  function issue(owner,bed){
    if(typeof owner!=='string'||!owner.trim()||!Number.isInteger(bed)||bed< -1||bed>=beds.length)throw Error('Invalid challenge');
    const id=randomUUID();
    run('INSERT INTO attempts VALUES(?,?,?,?,1,NULL,NULL)',id,owner,bed,clock());
    return id;
  }
  function settle(owner,id,path){
    if(!Array.isArray(path)||path.length>24||!path.length||
       Array.from(path).some(d=>typeof d!=='string'||!Object.hasOwn(directions,d)))throw Error('Invalid moves');
    db.exec('BEGIN IMMEDIATE');
    try{
      const a=one('SELECT * FROM attempts WHERE owner=? AND id=?',owner,id);
      const proof=JSON.stringify(path);
      if(!a||a.version!==1)throw Error('Unknown attempt');
      if(a.receipt){
        if(a.proof!==proof)throw Error('Changed retry');
        db.exec('COMMIT');
        return JSON.parse(a.receipt);
      }
      const now=clock(),day=utc(now),daily=a.bed===-1;
      if(now<a.issued||now-a.issued>=1800000||(daily&&utc(a.issued)!==day))throw Error('Expired');
      const challenge=dailyBed(day);
      const layout=daily?transform(challenge.source,challenge.symmetry):beds[a.bed].layout;
      let state=start(layout),pockets=false;
      const par=solve(state).length;
      for(const move of path){
        state=step(state,move);
        if(!state)throw Error('Illegal trail');
        pockets ||= state.compost>=2;
      }
      if(!complete(state))throw Error('Incomplete');
      const gold=path.length===par;
      if(daily)run('INSERT OR IGNORE INTO daily VALUES(?,?)',owner,day);
      else run(`INSERT INTO best VALUES(?,?,?,?) ON CONFLICT(owner,bed) DO UPDATE SET
        moves=min(moves,excluded.moves),gold=max(gold,excluded.gold)`,owner,a.bed,path.length,+gold);
      const receipt={id,xp:0,badges:[]};
      function grant(name){
        if(run('INSERT OR IGNORE INTO badges VALUES(?,?)',owner,name).changes)receipt.badges.push(name);
      }
      if(pockets)grant('Full Pockets');
      if(gold&&layout.includes('M')&&!state.cells.includes('M'))grant('Moonwalker');
      if(!daily){
        const {n,g}=one('SELECT count(*) n,sum(gold) g FROM best WHERE owner=?',owner);
        if(n)grant('First Roots');
        if(g>=5)grant('Golden Hand');
        if(n===beds.length){
          grant('Homecoming');
          if(run('INSERT OR IGNORE INTO hats(owner,item) VALUES(?,?)',owner,crownId).changes)
            receipt.cosmetic=crownId;
        }
        const i=chapters.findIndex(([lo,hi])=>a.bed>=lo&&a.bed<hi);
        const [lo,hi]=chapters[i];
        if(one('SELECT count(*) n FROM best WHERE owner=? AND bed>=? AND bed<?',owner,lo,hi).n===hi-lo)
          receipt.xp=2*run('INSERT OR IGNORE INTO ledger VALUES(?,?,2)',owner,i+1).changes;
      }
      run('UPDATE attempts SET proof=?,receipt=? WHERE id=?',proof,JSON.stringify(receipt),id);
      db.exec('COMMIT');
      return receipt;
    }catch(error){db.exec('ROLLBACK');throw error}
  }
  function wardrobe(owner){
    const row=one('SELECT item,worn FROM hats WHERE owner=?',owner);
    return {owned:row?.item??null,hat:row?.worn?row.item:null};
  }
  function wear(owner,item){
    if(item!==null&&item!==crownId)throw Error('Unknown hat');
    if(!run('UPDATE hats SET worn=? WHERE owner=? AND item=?',+(item!==null),owner,crownId).changes)
      throw Error('Not owned');
    return wardrobe(owner);
  }
  return {issue,settle,wardrobe,wear,db};
}

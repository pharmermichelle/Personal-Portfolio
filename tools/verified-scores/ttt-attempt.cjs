"use strict";
// Offline reference model only. The caller must supply a trusted server session
// identity, not a client-provided player ID. No database, API or score writes.
const crypto=require("node:crypto");
const {VERSION,verifySeries}=require("./ttt-series.cjs");
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function outcome(board){
  for(const [a,b,c] of lines)if(board[a]&&board[a]===board[b]&&board[a]===board[c])return board[a];
  return board.every(Boolean)?"draw":null;
}
const fail=reason=>({ok:false,reason});
function makeState(){return {attempts:new Map(),starts:new Map(),usedNonces:new Set(),latestTime:-1};}
const digest=id=>crypto.createHash("sha256").update(id).digest("hex");
function createAttemptStore({now=Date.now,draw=crypto.randomInt,nonce=crypto.randomUUID,ttlMs=15*60*1000,maxPerWindow=5,windowMs=60*60*1000,maxAttempts=1000,maxNonceHistory=10000}={},state=makeState()){
  if (![ttlMs,maxPerWindow,windowMs,maxAttempts,maxNonceHistory].every(n=>Number.isSafeInteger(n)&&n>0)) throw new TypeError("Invalid attempt limits");
  const {attempts,starts,usedNonces}=state;
  function readTime(){
    let time;try{time=now()}catch{return null;}
    if(!Number.isSafeInteger(time)||time<0||time<state.latestTime||time>Number.MAX_SAFE_INTEGER-ttlMs)return null;
    state.latestTime=time;return time;
  }
  const ownerOf=session=>session&&!session.is_anonymous&&typeof session.id==="string"&&session.id.length>0&&session.id.length<=128?session.id:null;
  function sweep(time){
    for(const [id,a] of attempts)if(a.expires<=time)attempts.delete(id);
    for(const [owner,times] of starts){
      const live=times.filter(t=>time-t<windowMs);
      if(live.length)starts.set(owner,live);else starts.delete(owner);
    }
  }
  function begin(session,version){
    const owner=ownerOf(session);
    if(!owner)return fail("authentication");
    if(version!==VERSION)return fail("version");
    const time=readTime();if(time===null)return fail("clock");sweep(time);
    if([...attempts.values()].some(a=>a.owner===owner&&!a.done))return fail("active_attempt");
    const times=starts.get(owner)||[];
    if(times.length>=maxPerWindow)return fail("rate_limit");
    if(attempts.size>=maxAttempts||(!starts.has(owner)&&starts.size>=maxAttempts))return fail("capacity");
    if(usedNonces.size>=maxNonceHistory)return fail("capacity");
    let id;try{id=nonce()}catch{return fail("nonce");}
    if(typeof id!=="string"||!id||id.length>128)return fail("nonce");
    const key=digest(id);
    if(usedNonces.has(key))return fail("nonce");
    const a={owner,expires:time+ttlMs,seq:0,boards:[],draws:[],board:Array(9).fill(""),moves:[],opponent:[],results:[],done:false,last:null};
    // Nonce tombstones prevent expired attempts from reusing the same identifier.
    // Capacity exhaustion fails closed.
    usedNonces.add(key);attempts.set(key,a);starts.set(owner,[...times,time]);
    return {ok:true,id,version:VERSION,expiresAt:a.expires,sequence:0,board:a.board.slice()};
  }
  function status(session,id){
    const owner=ownerOf(session);
    if(!owner)return fail("authentication");
    if(typeof id!=="string"||!id||id.length>128)return fail("unavailable");
    const time=readTime();if(time===null)return fail("clock");
    const a=attempts.get(digest(id));
    if(!a||a.owner!==owner||a.expires<=time)return fail("unavailable");
    return {
      ok:true,version:VERSION,expiresAt:a.expires,sequence:a.seq,
      board:a.board.slice(),completedBoards:a.results.length,terminal:a.done,
      lastReceipt:a.last?structuredClone(a.last.receipt):null,
    };
  }
  function move(session,id,sequence,cell){
    const owner=ownerOf(session);
    if(!owner)return fail("authentication");
    if(typeof id!=="string"||!id||id.length>128)return fail("unavailable");
    const time=readTime();if(time===null)return fail("clock");sweep(time);
    const a=attempts.get(digest(id));
    if(!a||a.owner!==owner)return fail("unavailable");
    if(!Number.isInteger(sequence)||sequence<1||sequence>25||!Number.isInteger(cell)||cell<0||cell>8)return fail("invalid_move");
    // An exact last-step retry returns a detached copy of the same receipt.
    if(sequence===a.seq&&a.last?.cell===cell)return structuredClone(a.last.receipt);
    if(sequence!==a.seq+1)return fail("sequence");
    if(a.done)return fail("terminal");
    if(a.board[cell])return fail("occupied");
    const board=a.board.slice();board[cell]="X";
    let result=outcome(board),opponentCell=null,index=null;
    if(!result){
      const legal=board.flatMap((v,i)=>v?[]:[i]);try{index=draw(legal.length)}catch{return fail("opponent_source");}
      if(!Number.isInteger(index)||index<0||index>=legal.length)return fail("opponent_source");
      opponentCell=legal[index];board[opponentCell]="O";result=outcome(board);
    }
    a.seq=sequence;a.board=board;a.moves.push(cell);
    if(index!==null)a.opponent.push(index);
    let receipt={ok:true,sequence,board:board.slice(),opponentCell,result,completedBoards:a.results.length};
    if(result){
      a.boards.push(a.moves);a.draws.push(a.opponent);a.results.push(result);
      receipt.completedBoards=a.results.length;
      if(a.results.length===5){
        const score=a.results.filter(v=>v==="X").length;
        const verified=verifySeries({version:VERSION,boards:a.boards,claimedScore:score},a.draws);
        a.done=true;
        receipt=verified.ok?{...receipt,terminal:true,score:verified.score}:fail("verification");
      }else{
        a.board=Array(9).fill("");a.moves=[];a.opponent=[];
        receipt.nextBoard=a.board.slice();
      }
    }
    a.last={cell,receipt:structuredClone(receipt)};
    return receipt;
  }
  return Object.freeze({begin,move,status});
}
module.exports={createAttemptStore,makeState};

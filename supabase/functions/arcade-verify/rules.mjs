import { bricks } from './bricks.mjs';
import { randomInt } from 'node:crypto';
import { drop } from './plinko.mjs';

export function requireValid(value) {
  if (!value) throw new RangeError('Invalid challenge or move');
}
function range(n,size) {
  requireValid(Number.isInteger(n) && n>=0 && n<size);
}

function spawn(body,rank) {
  const occupied=new Set(body), empty=[];
  for(let i=0;i<576;i++) if(!occupied.has(i)) empty.push(i);
  return empty.length?empty[rank??randomInt(empty.length)]:null;
}

// One server-drawn rank among the next board's empty cells lets a pickup
// render immediately. The server still computes the actual cell from the path.
function snake(s,input,elapsed) {
  if(input===undefined){
    s.body=[299,298,297];
    s.direction=1;
    s.ms=0;
    s.food=spawn(s.body);
    s.rank=randomInt(572);
  } else {
    requireValid(typeof input==='string');
    for(const [i,letter] of [...input].entries()){
      const d='URDL'.indexOf(letter);
      requireValid(d>=0 && Math.abs(d-s.direction)!==2);
      s.direction=d;
      s.ms+=Math.max(112,190-3*s.score);
      requireValid(s.ms<=elapsed);
      const head=s.body[0];
      const x=(head%24+[0,1,0,-1][d]+24)%24;
      const y=(Math.floor(head/24)+[-1,0,1,0][d]+24)%24;
      const next=y*24+x, eat=next===s.food;
      if(!eat) s.body.pop();
      if(s.body.includes(next)){
        requireValid(i===input.length-1);
        s.result={category:'bugs',cleared:false,ticksMs:s.ms};
        break;
      }
      s.body.unshift(next);
      if(eat){
        requireValid(i===input.length-1);
        s.score++;
        s.food=spawn(s.body,s.rank);
        s.rank=s.body.length<575?randomInt(575-s.body.length):null;
        if(s.food===null) s.result={category:'bugs',cleared:true,ticksMs:s.ms};
      }
    }
  }
  return {body:s.body,food:s.food,direction:s.direction,bugs:s.score,rank:s.rank};
}

function plinko(s,input,elapsed) {
  let replay;
  if(input===undefined){s.zones=[];s.ready=0;}
  else {
    range(input-11,329);
    requireValid(typeof input==='number' && elapsed>=s.ready);
    const {zone,points,steps,launch,kicks}=drop(input);
    replay={launch,kicks,steps};
    s.ready=elapsed+Math.ceil(steps*1000/120);
    s.zones.push(zone);
    s.score+=points;
    if(s.zones.length===5) s.result={category:'five-drops',zones:s.zones};
  }
  return {zones:s.zones,total:s.score,replay,nextDropAfterMs:s.ready-elapsed};
}

function shuffle(size) {
  const deck=Array.from({length:size},(_,i)=>i);
  for(let i=size-1;i>0;i--){
    const j=randomInt(i+1);
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}

function memory(s,input) {
  if(input===undefined){
    s.deck=shuffle(16).map(i=>i%8);
    s.matched=[];s.first=null;s.attempts=0;
    return {cards:16};
  }
  range(input,16);
  requireValid(input!==s.first && !s.matched.includes(input) && s.attempts<256);
  const symbol=s.deck[input];
  const exposed=s.first===null?[input]:[s.first,input];
  if(s.first===null) s.first=input;
  else {
    s.attempts++;
    if(symbol===s.deck[s.first]) s.matched.push(s.first,input);
    s.first=null;
    if(s.matched.length===16) {
      s.score=Math.max(1,1000-25*s.attempts);
      s.result={category:'pairs',attempts:s.attempts,perfect:s.attempts===8};
    }
  }
  const visible=[...new Set([...s.matched,...exposed])].map(i=>[i,s.deck[i]]);
  return {index:input,symbol,matched:s.matched,attempts:s.attempts,visible};
}

// Both classics use five boards. Server selects the CPU move after X commits.
function winner(board,width,length){
  for(let i=0;i<board.length;i++){
    if(!board[i]) continue;
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
      const end=i%width+dx*(length-1);
      if(end<0 || end>=width) continue;
      let n=1;
      while(n<length && board[i+n*(dy*width+dx)]===board[i]) n++;
      if(n===length) return board[i];
    }
  }
  return board.every(Boolean)?'draw':null;
}
function boardGame(four) {
  const width=four?7:3, size=four?42:9;
  const outcome=b=>winner(b,width,four?4:3);
  return (s,input)=>{
    if(input===undefined){s.rounds=[];s.board=Array(size).fill('');return {board:s.board};}
    range(input,four?7:9);
    if(s.reset){s.board=Array(size).fill('');s.reset=false;}
    const board=s.board;
    function landing(column){
      if(!four) return board[column]?-1:column;
      for(let i=35+column;i>=0;i-=7) if(!board[i]) return i;
      return -1;
    }
    const move=landing(input);
    requireValid(move>=0);
    board[move]='X';
    let result=outcome(board);
    if(!result){
      const legal=Array.from({length:four?7:9},(_,i)=>landing(i)).filter(i=>i>=0);
      let cpu;
      if(four){
        for(const mark of ['O','X']){
          cpu=legal.find(i=>{
            const copy=board.slice();copy[i]=mark;
            return outcome(copy)===mark;
          });
          if(cpu!==undefined) break;
        }
      }
      board[cpu??legal[randomInt(legal.length)]]='O';
      result=outcome(board);
    }
    if(result){
      s.rounds.push(result);
      if(result==='X') s.score++;
      s.reset=true;
      if(s.rounds.length===5) s.result={category:'boards',rounds:s.rounds};
    }
    return {board,rounds:s.rounds,wins:s.score,nextBoard:s.reset===true};
  };
}

function gestures(s,input){
  if(input===undefined){s.round=0;s.winningMoves=0;return {round:0};}
  range(input,3);
  const cpu=randomInt(3);
  if((input-cpu+3)%3===1){s.score++;s.winningMoves|=1<<input;}
  if(++s.round===10) s.result={category:'gestures',allGestures:s.winningMoves===7};
  return {cpu,wins:s.score,round:s.round};
}

function cards(s,input){
  if(input===undefined){
    s.deck=shuffle(52);
    s.current=s.deck.pop();s.round=0;s.streak=0;s.best=0;
  }else{
    requireValid(input===1 || input===-1);
    const next=s.deck.pop();
    const correct=Math.sign(next%13-s.current%13)===input;
    s.current=next;
    s.streak=correct?s.streak+1:0;
    s.best=Math.max(s.best,s.streak);
    if(correct) s.score++;
    if(++s.round===10) s.result={category:'predictions',longestStreak:s.best};
  }
  return {card:s.current,correct:s.score,round:s.round};
}

const wordBank=["ARCADE","PLANET","PUZZLE","ROCKET","BANANA","GARDEN","TIGER","CASTLE","PENCIL","OCEAN","SOCCER","FOREST","TURTLE","PIXEL","COMET","GUITAR","RAINBOW","ORANGE","HARBOR","COOKIE"];
function words(hangman){
  function deal(s){
    const word=s.words[s.round];
    s.used='';s.errors=0;
    if(!hangman){
      for(let i=0;i<20;i++){
        s.puzzle=shuffle(word.length).map(n=>word[n]).join('');
        if(s.puzzle!==word) return;
      }
      s.puzzle=word.slice(1)+word[0];
    }
  }
  return (s,input)=>{
    let answer;
    if(input===undefined){
      s.words=shuffle(wordBank.length).slice(0,5).map(i=>wordBank[i]);
      s.round=0;s.clean=0;
      deal(s);
    }else{
      const word=s.words[s.round];
      let solved;
      if(hangman){
        requireValid(typeof input==='string' && /^[A-Z]$/.test(input) && !s.used.includes(input));
        s.used+=input;
        if(!word.includes(input)) s.errors++;
        solved=[...word].every(c=>s.used.includes(c));
      }else{
        requireValid(input===0 || (typeof input==='string' && /^[A-Z]{1,20}$/.test(input)));
        solved=input===word;
        if(!solved) s.errors++;
      }
      if(solved || input===0 || s.errors===(hangman?6:3)){
        answer=word;
        if(solved){s.score++;if(!s.errors)s.clean++;}
        if(++s.round===5) s.result={category:'words',clean:s.clean};
        else deal(s);
      }
    }
    const puzzle=s.result?null:hangman?[...s.words[s.round]].map(c=>s.used.includes(c)?c:'_').join(''):s.puzzle;
    return {round:s.round,used:s.used,errors:s.errors,puzzle,answer,score:s.score};
  };
}

function adjacent(i){
  const cells=[];
  for(let j=0;j<64;j++) if(j!==i && Math.abs(j%8-i%8)<=1 &&
      Math.abs(Math.floor(j/8)-Math.floor(i/8))<=1) cells.push(j);
  return cells;
}

// 0..63 reveal, 64..127 toggle flag. A first reveal protects all neighbours.
function mines(s,input){
  if(input===undefined){s.flags=[];s.open={};}
  else {
    range(input,128);
    const cell=input%64;
    requireValid(!Object.hasOwn(s.open,cell));
    if(input>=64){
      if(s.flags.includes(cell)) s.flags=s.flags.filter(i=>i!==cell);
      else {requireValid(s.flags.length<10);s.flags.push(cell);}
    }else{
      requireValid(!s.flags.includes(cell));
      s.mines??=shuffle(64).filter(i=>i!==cell && !adjacent(cell).includes(i)).slice(0,10);
      if(s.mines.includes(cell)) s.result={category:'safe-cells',win:false};
      else {
        const queue=[cell];
        while(queue.length){
          const i=queue.pop();
          if(Object.hasOwn(s.open,i)||s.flags.includes(i)) continue;
          const near=adjacent(i);
          s.open[i]=near.filter(j=>s.mines.includes(j)).length;
          if(!s.open[i]) queue.push(...near);
        }
        s.score=Object.keys(s.open).length;
        if(s.score===54) s.result={category:'safe-cells',win:true};
      }
    }
  }
  return {flags:s.flags,open:s.open,mines:s.result?s.mines:undefined};
}

function diceScores(d){
 const count=Array(7).fill(0);for(const v of d)count[v]++;
 const groups=count.slice(1).filter(Boolean).sort((a,b)=>b-a),sum=d.reduce((a,b)=>a+b,0),straight=count.slice(1,6).every(Boolean)||count.slice(2,7).every(Boolean);
 return {"Chance":sum,"Three of a kind":groups[0]>=3?sum:0,"Full house":groups[0]===3&&groups[1]===2?25:0,"Large straight":straight?40:0,"Five of a kind":groups[0]===5?50:0};
}

// 0..30 are hold masks, 32..36 select an unused scoring category.
function dice(s,input){
  if(input===undefined){s.dice=Array(5).fill(0);s.rolls=0;s.used={};}
  else {
    range(input,37);
    if(input<32){
      requireValid(input!==31 && s.rolls<3 && (s.rolls>0 || input===0));
      s.dice=s.dice.map((v,i)=>input&(1<<i)?v:randomInt(6)+1);
      s.rolls++;
    }else{
      const [label,points]=Object.entries(diceScores(s.dice))[input-32];
      requireValid(s.rolls && !Object.hasOwn(s.used,label));
      s.score+=points;s.used[label]=points;
      if(Object.keys(s.used).length===5) s.result={category:'dice',categories:s.used};
      else {s.rolls=0;s.dice.fill(0);}
    }
  }
  return {dice:s.dice,rolls:s.rolls,used:s.used,score:s.score};
}

const directions=['left','right','up','down'];
function mergeLine(a){const v=a.filter(Boolean),out=[];let gain=0;for(let i=0;i<v.length;i++){if(v[i]===v[i+1]){out.push(v[i]*2);gain+=v[i]*2;i++}else out.push(v[i])}while(out.length<4)out.push(0);return {out,gain}}
function slideTiles(b,dir){let next=b.slice(),gain=0;for(let i=0;i<4;i++){let ids=Array.from({length:4},(_,j)=>dir==="left"||dir==="right"?i*4+j:j*4+i);if(dir==="right"||dir==="down")ids.reverse();const m=mergeLine(ids.map(k=>b[k]));gain+=m.gain;ids.forEach((k,j)=>next[k]=m.out[j])}return {next,gain,changed:next.some((v,i)=>v!==b[i])}}
function tiles(s,input){
  function spawn(){
    const free=s.tiles.flatMap((v,i)=>v?[]:[i]);
    if(free.length) s.tiles[free[randomInt(free.length)]]=randomInt(10)===0?4:2;
  }
  if(input===undefined){s.tiles=Array(16).fill(0);spawn();spawn();}
  else {
    range(input,4);
    const move=slideTiles(s.tiles,directions[input]);
    requireValid(move.changed);
    s.tiles=move.next;s.score+=move.gain;spawn();
    const win=s.tiles.includes(2048);
    if(win || !directions.some(dir=>slideTiles(s.tiles,dir).changed))
      s.result={category:'tiles',win,highest:Math.max(...s.tiles)};
  }
  return {tiles:s.tiles,score:s.score};
}

export const games=Object.freeze({
  'grass-snake':snake,plinko,'brick-blitz':bricks,
  'memory-match':memory,'tic-tac-toe':boardGame(false),
  'four-in-a-row':boardGame(true),'rock-paper-scissors':gestures,'higher-or-lower':cards,
  minesweeper:mines,hangman:words(true),'word-scramble':words(false),
  'five-dice-challenge':dice,'2048':tiles
});

// Reconstruct a fresh run from movement segments, never from device inventory.
import {LEVELS} from '../../../minigame/ferret-life/levels.js';
import {place,treasureTypes} from '../../../minigame/ferret-life/treasure.js';
import {nooks,newVisit,warning,entry,exit,duration} from '../../../minigame/ferret-life/visitor.js';

function check(value){
  if(!value) throw Error('Invalid house replay');
}
function overlap(x,y,w,h,r){
  return x<r.x+r.w && x+w>r.x && y<r.y+r.h && y+h>r.y;
}
function geometry({room}){
  const walls=room.decorations.map(({x,y})=>({x:x*64,y:y*64,w:64,h:64}));
  room.tiles.forEach((row,y)=>row.forEach((t,x)=>{
    if(t===1) walls.push({x:x*64,y:y*64,w:64,h:64});
  }));
  function free(x,y,w=48,h=48){
    return x>=0 && y>=0 && x+w<=room.width*64 && y+h<=room.height*64 &&
      !walls.some(r=>overlap(x,y,w,h,r));
  }
  const sites=[{x:128,y:128}];
  for(const p of sites){
    for(const [dx,dy] of [[0,-64],[0,64],[-64,0],[64,0]]){
      const x=p.x+dx,y=p.y+dy;
      if(!sites.some(s=>s.x===x && s.y===y) &&
         free(Math.min(x,p.x),Math.min(y,p.y),48+Math.abs(dx),48+Math.abs(dy))) sites.push({x,y});
    }
  }
  return {free,sites:sites.filter(p=>!overlap(p.x,p.y,48,48,room.cageRect))};
}
const rooms=LEVELS.map(geometry);
const counts=()=>({apple:0,yarn:0,coin:0});

export function verifyHouse(actions,seed){
  const random=retroRunRandom(seed), visitor=retroRunRandom(seed^12345);
  const player={x:128,y:128};
  const loose=[[{x:256,y:128,type:'apple'},{x:384,y:256,type:'yarn'},{x:512,y:192,type:'coin'}]];
  const deposits=LEVELS.map(counts), stash=counts(), bag=[];
  let room=0, unlocked=0, tier=0, capacity=1, speed=1, magnet=0, cooldown=0;
  let ms=0, lastSpawn=0, frames=0, active=0, visit=newVisit(visitor);
  const goal=()=>treasureTypes.every(t=>deposits[room][t]>=LEVELS[room].goal[t]);
  const spawn=type=>place(loose[room],player,rooms[room].sites,random,type);
  function advance(t,n){
    const delta=t-visit.elapsed;
    check(Number.isFinite(t) && delta>=0 && delta<=250*n+0.01);
    active+=delta;
    check(active<=ms+500);
    visit.elapsed=t;
  }
  function exposed(){
    const r=LEVELS[room].room;
    return !visit.caught && visit.elapsed>=entry && visit.elapsed<exit &&
      !overlap(player.x,player.y,48,48,r.cageRect) &&
      !nooks[r.name].some(([x,y])=>Math.floor((player.x+24)/64)===x && Math.floor((player.y+24)/64)===y);
  }
  function step(x,y){
    check(!exposed() && rooms[room].free(x,y));
    player.x=x;
    player.y=y;
    if(magnet>0){
      magnet--;
      for(const item of loose[room]){
        const dx=x-item.x,dy=y-item.y,d=Math.hypot(dx,dy);
        if(d>0 && d<150 && bag.length<capacity){
          const nx=item.x+dx/d*2,ny=item.y+dy/d*2;
          if(rooms[room].free(Math.min(item.x,nx),Math.min(item.y,ny),48+Math.abs(nx-item.x),48+Math.abs(ny-item.y))){
            item.x=nx; item.y=ny;
          }
        }
      }
    }
    loose[room]=loose[room].filter(item=>{
      if(bag.length>=capacity || Math.hypot(x-item.x,y-item.y)>=32) return true;
      bag.push(item.type);
      return false;
    });
  }
  for(const [at,kind,value] of actions){
    check(Number.isInteger(at) && at>=ms && at<=7200000 && tier<2);
    ms=at;
    if(kind==='walk'){
      const [n,x,y,t]=value;
      check(Number.isInteger(n) && n>0 && (frames+=n)<=250000 && frames<=ms*0.24+10);
      const px=player.x,py=player.y;
      check(Number.isFinite(x) && Number.isFinite(y));
      const dx=(x-px)/n,dy=(y-py)/n;
      check(Math.max(Math.abs(dx),Math.abs(dy))<=speed+1e-6);
      check(Math.hypot(dx,dy)<=speed+1e-6 ||
        (Math.abs(Math.abs(dx)-speed)<1e-6 && Math.abs(Math.abs(dy)-speed)<1e-6));
      check(t<duration);
      // A compressed step group may not skip an entire observation window.
      check(!(visit.elapsed<entry && t>=exit));
      advance(t,n);
      for(let i=1;i<=n;i++) step(i===n?x:px+i*dx,i===n?y:py+i*dy);
    }else if(kind==='caught'){
      advance(value,1);
      check(exposed());
      visit.caught=true;
      bag.length=0;
      const cage=LEVELS[room].room.cageRect;
      player.x=cage.x+8; player.y=cage.y+8;
    }else if(kind==='exit'){
      advance(value,1);
      check(value>=duration);
      visit=newVisit(visitor);
      visit.elapsed+=duration;
    }else if(kind==='spawn'){
      check(ms-lastSpawn>=5500);
      lastSpawn=ms;
      spawn();
    }else if(kind==='deposit'){
      check(visit.elapsed< -warning && bag.length>0);
      for(const type of bag){deposits[room][type]++;stash[type]++;}
      bag.length=0;
    }else if(kind==='speed'){
      const cost=[3,6,10][(speed-1)*2];
      check(stash.apple>=cost);
      stash.apple-=cost;
      speed+=0.5;
    }else if(kind==='capacity'){
      check(stash.coin>=2);
      stash.coin-=2;
      capacity++;
    }else if(kind==='magnet'){
      check(stash.yarn>=10 && stash.coin>=5 && !magnet && ms>=cooldown);
      stash.yarn-=10;stash.coin-=5;
      magnet=180;cooldown=ms+10000;
    }else if(kind==='room'){
      check(!bag.length && Number.isInteger(value) && value>=0 && value<4);
      if(value>unlocked){
        check(room===unlocked && value===room+1 && goal() && (value!==2 || tier===1));
        unlocked=value;
      }
      room=value;
      player.x=player.y=128;
      if(!loose[room]){loose[room]=[];treasureTypes.forEach(spawn);}
    }else{
      check(kind==='finish' && value===tier+1 && room===tier*2+1 && goal());
      tier++;
    }
  }
  check(tier>0 && actions.at(-1)[1]==='finish' && frames<=active*0.24+100);
  return {tier,ms};
}

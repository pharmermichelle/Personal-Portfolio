import { randomInt } from 'node:crypto';
import { drop } from './plinko.mjs';

export function requireValid(value) {
  if (!value) throw new RangeError('Invalid challenge or move');
}
function range(n,size) {
  requireValid(Number.isInteger(n) && n>=0 && n<size);
}

function spawn(body) {
  const occupied=new Set(body), empty=[];
  for(let i=0;i<576;i++) if(!occupied.has(i)) empty.push(i);
  return empty.length?empty[randomInt(empty.length)]:null;
}

// Each letter is one actual tick. Stop at the first pickup so the next bug
// is unknown until the server commits the preceding path.
function snake(s,input,elapsed) {
  if(input===undefined){
    s.body=[299,298,297];
    s.direction=1;
    s.ms=0;
    s.food=spawn(s.body);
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
        s.food=spawn(s.body);
        if(s.food===null) s.result={category:'bugs',cleared:true,ticksMs:s.ms};
      }
    }
  }
  return {body:s.body,food:s.food,direction:s.direction,bugs:s.score};
}

function plinko(s,input,elapsed) {
  if(input===undefined){s.zones=[];s.ready=0;}
  else {
    range(input-11,329);
    requireValid(typeof input==='number' && elapsed>=s.ready);
    const {zone,points,steps}=drop(input);
    s.ready=elapsed+Math.ceil(steps*1000/120);
    s.zones.push(zone);
    s.score+=points;
    if(s.zones.length===5) s.result={category:'five-drops',zones:s.zones};
  }
  return {zones:s.zones,total:s.score,nextDropAfterMs:s.ready-elapsed};
}

export const games=Object.freeze({
  'grass-snake':snake,plinko
});

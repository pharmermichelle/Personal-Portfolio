import '../../../retro-run-random.js';
import '../../../minigame/survive-2026/main.js';
import {campaign,biomes,plants} from './objective-rules.mjs';

export const objectiveGames=['claws-vs-paws','revive-nature','survive-2026'];
function check(ok){if(!ok) throw Error('Invalid objective');}

function land([,id],events,random){
  check(typeof id==='string' && Object.hasOwn(biomes,id));
  const b=biomes[id];
  const tiles=b.layouts[Math.floor(random()*b.layouts.length)].map(key=>({
    ...plants[key],health:Math.floor(random()*4),water:0,fertilizer:0
  }));
  let cash=500,count=0,ms=0;
  for(const event of events){
    const [op,index,type,time]=event;
    const at=op==='restore'?type:time;
    check(Number.isInteger(at)&&at>=ms+80&&Number.isInteger(index)&&count<15);
    ms=at;
    const tile=tiles[index];
    check(tile);
    if(op==='restore'){
      check(event.length===3&&tile.health===10);
      cash+=Math.round(tile.baseSell*b.sellMultiplier);
      tiles[index]=null;
      if(++count%5===0) cash+=[120,180,240][count/5-1];
    }else{
      check(event.length===4&&op==='care'&&['water','fertilizer'].includes(type)&&tile.health<10);
      cash-=b[type+'Price'];
      check(cash>=0);
      tile[type]++;
      if(tile.health<9||(tile.water>=tile.minWater&&tile.fertilizer>=tile.minFertilizer))tile.health++;
    }
  }
  check(events.at(-1)[0]==='restore'&&count%5===0);
  return {tier:count/5,ms};
}

function simulation(first,events,random){
  const battle=first[0]==='campaign';
  const [,width,height]=first;
  if(!battle)check([width,height].every(n=>Number.isFinite(n)&&n>=200&&n<=2560));
  const c=battle?campaign(random):null;
  const arena=battle?null:globalThis.survivalEngine({width,height,random});
  const owned=new Set(['tabby']);
  let seconds=0,frames=0,tier=0,active=false,travel=0,lastX,lastY;
  for(const event of events){
    const [op,n,dt,x,y]=event;
    if(c&&op==='level'){
      check(!active&&tier<3&&n===tier+1&&event.length===4&&x===c.uid);
      check(Array.isArray(dt)&&dt.length>=1&&dt.length<=5&&new Set(dt).size===dt.length);
      for(const id of dt){
        check(typeof id==='string'&&(owned.has(id)||c.recruit(id)));
        owned.add(id);
      }
      c.start(dt);
      active=true;
      continue;
    }
    if(c&&op==='boost'){
      check(active&&event.length===3&&typeof n==='string'&&owned.has(n)&&
        ['attack','power','spawn','lives'].includes(dt)&&c.boost(n,dt));
      continue;
    }
    check(op==='frame'&&Number.isInteger(n)&&n>0&&(frames+=n)<=60000);
    check(Number.isFinite(dt)&&dt>0&&dt<=(battle ? .055 : .032));
    if(c)check(active&&event.length===4&&[1,2,3].includes(x));
    else check(event.length===5&&[x,y].every(Number.isFinite)&&x>=0&&x<=width&&y>=0&&y<=height);
    for(let i=0;i<n;i++){
      seconds+=dt;
      if(c){
        const result=c.step(dt,x);
        if(result==='battle')continue;
        check(result==='win'&&i===n-1);
        tier++;
        active=false;
        c.advance();
      }else{
        const {state,update}=arena;
        check(seconds-dt<90);
        if(lastX!==undefined)travel+=Math.hypot(x-lastX,y-lastY);
        state.pointer.x=lastX=x;
        state.pointer.y=lastY=y;
        const before=Math.floor(state.elapsed/10);
        update(dt);
        check(state.running);
        if(Math.floor(state.elapsed/10)>before){
          check(travel>=12);
          travel=0;
        }
        tier=Math.floor(state.elapsed/30);
      }
    }
  }
  check(!active&&tier>0&&(battle||seconds-30*tier<.0321));
  return {tier,ms:Math.floor(seconds*1000)};
}

export function verifyObjective(game,proof,seed){
  check(Array.isArray(proof)&&proof.length>1&&proof.length<=12000&&proof.every(Array.isArray));
  const [first,...events]=proof;
  const index=objectiveGames.indexOf(game);
  check(first[0]===['campaign','land','arena'][index]&&first.length===index+1);
  const random=globalThis.retroRunRandom(seed);
  return index===1?land(first,events,random):simulation(first,events,random);
}

export async function objectiveRequest(admin,owner,body,issue){
  const {game_id:game,action,attempt_id:id}=body;
  if(body.version!=='objective-v1')return [400,{error:'Invalid version'}];
  let payload;
  if(action==='start')payload=issue(game);
  else if(action==='complete'&&typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id)){
    const {data}=await admin.from('reward_attempts').select('replay_challenge,redeemed_at,expires_at')
      .eq('id',id).eq('user_id',owner).eq('game_id',game).eq('game_version','objective-v1').maybeSingle();
    if(!data||Date.parse(data.expires_at)<=Date.now())return [409,{error:'Unavailable'}];
    if(data.redeemed_at)return [200,{status:'closed',awarded_xp:0}];
    try{payload=verifyObjective(game,body.proof,data.replay_challenge.seed);}
    catch{return [400,{error:'Invalid proof'}];}
  }else return [400,{error:'Invalid action'}];
  const {data,error}=await admin.rpc('objective_event',{p_user:owner,p_game:game,
    p_attempt:id&&action==='complete'?id:null,p_action:action,p_payload:payload});
  return error?[409,{error:'Objective unavailable'}]:[200,data];
}

import '../../../retro-run-random.js';
import {verifyHouse} from './house.mjs';

export const progressGames=['whack-a-bug','wizards-mana','community-garden','ferret-life'];

function requirePlay(ok) {
  if (!ok) throw Error('Invalid progress');
}

// Ignore scores, device checkpoints, clock dates and requested reward amounts.
export function verifyProgress(game,proof,seed) {
  requirePlay(Array.isArray(proof) && proof.length>0 && proof.length<=9000);
  if(game==='ferret-life') return verifyHouse(proof,seed);
  let ms=0, tier=0, tokens=12;
  let coins=0, total=0, golems=0, cost=50, surge=0, tome=0, milestone=0;
  let firstTick, lastTick, ticks=0;
  let growth=0, resources=0, size=3;
  const tiles=Array(9).fill(-1);
  const structures=Array(11).fill(0);
  for(const event of proof){
    requirePlay(Array.isArray(event) && event.length===3 && tier<2);
    const [at,kind,id]=event;
    requirePlay(Number.isInteger(at) && at>=ms && at<=7200000);
    tokens=Math.min(12,tokens+(at-ms)*0.012);
    ms=at;
    if(kind!=='tick') requirePlay(--tokens>=0);
    if(game==='wizards-mana'){
      if(kind==='click'){
        const gain=(ms<surge?2:1)*(ms<tome?2:1);
        total+=gain;
        coins+=gain;
        if(Math.floor(total/500)>milestone){
          milestone=Math.floor(total/500);
          surge=ms+15000;
        }
      } else if(kind==='tick'){
        requirePlay(golems>0);
        firstTick??=ms;
        requirePlay((lastTick===undefined || ms-lastTick>=800) && ms-firstTick>=ticks*1000-100);
        lastTick=ms;
        ticks++;
        coins+=golems;
        total+=golems;
      } else if(kind==='tome'){
        requirePlay(coins>=100 && (!tome || ms>=tome+10000));
        coins-=100;
        tome=ms+15000;
      } else {
        requirePlay(kind==='buy' && coins>=cost);
        coins-=cost;
        cost=Math.floor(cost*1.5);
        golems++;
        tier=golems===10?2:golems>=5?1:0;
      }
    } else {
      requirePlay(game==='community-garden');
      if(kind==='action'){
        requirePlay(Number.isInteger(id) && id>=0 && id<6);
        if(id<3){
          growth++;
          resources+=5;
          const empty=tiles.indexOf(-1);
          if(empty!==-1){tiles[empty]=0; structures[0]++;}
        } else {
          resources=Math.max(0,resources-5);
          const live=tiles.findIndex(t=>t>=0);
          if(live!==-1){
            structures[tiles[live]]--;
            tiles[live]=-2;
          }
        }
      } else if(kind==='expand'){
        requirePlay(resources>=10 && size<128);
        resources-=10;
        tiles.push(...Array(2*size+1).fill(-1));
        size++;
      } else {
        requirePlay(kind==='upgrade' && Number.isInteger(id) && tiles[id]>=0 && tiles[id]<10);
        const price=5*(tiles[id]+1);
        requirePlay(resources>=price);
        resources-=price;
        structures[tiles[id]]--;
        tiles[id]++;
        structures[tiles[id]]++;
      }
      if(growth>=50) tier=1;
      if(growth>=100 && [2,2,1,1,1].every((n,i)=>structures[6+i]>=n)) tier=2;
    }
  }
  requirePlay(tier>0 && ms>0);
  return {tier,ms};
}

function schedule(seed){
  const random=retroRunRandom(seed);
  const targets=[];
  for(let at=0;at<20000;){
    let lane;
    do lane=Math.floor(random()*6); while(lane===targets.at(-1)?.lane);
    const until=Math.min(20000,at+500+Math.round(random()*500));
    targets.push({at,until,lane,red:random()<0.5});
    at=until;
  }
  return {targets};
}

export async function progressRequest(admin,owner,body,issue){
  const {game_id:game,action,attempt_id:id}=body;
  if(body.version!=='progress-v1') return [400,{error:'Invalid version'}];
  let payload={};
  if(action==='start'){
    const {seed}=issue(game);
    payload=game==='whack-a-bug'?schedule(seed):{seed};
  } else {
    if(typeof id!=='string'||!/^[a-f0-9-]{36}$/i.test(id)) return [400,{error:'Missing attempt'}];
    if(action==='hit' && game==='whack-a-bug' && Number.isInteger(body.slot) && Number.isInteger(body.lane)){
      payload={slot:body.slot,lane:body.lane};
    } else if(action==='complete'){
      if(game!=='whack-a-bug'){
        const {data}=await admin.from('reward_attempts').select('replay_challenge,redeemed_at,expires_at')
          .eq('id',id).eq('user_id',owner).eq('game_id',game).eq('game_version','progress-v1').maybeSingle();
        if(!data || Date.parse(data.expires_at)<=Date.now()) return [409,{error:'Unavailable'}];
        if(data.redeemed_at) return [200,{status:'closed',awarded_xp:0}];
        try { payload=verifyProgress(game,body.proof,data.replay_challenge.seed); }
        catch { return [400,{error:'Invalid proof'}]; }
      }
    } else return [400,{error:'Unknown action'}];
  }
  const {data,error}=await admin.rpc('progress_event',{p_user:owner,p_game:game,
    p_attempt:action==='start'?null:id,p_action:action,p_payload:payload});
  return error?[409,{error:'Progress unavailable'}]:[200,data];
}

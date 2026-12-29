import {garden,traffic} from './daily-rules.mjs';

function check(ok){if(!ok)throw Error('Invalid daily objective');}

export function waves(events){
  const g=garden();
  let tier=0,ms=0,active=false,spawned=0,start=0,frames=0;
  for(const event of events){
    const [op,n,dt]=event;
    check(tier<5);
    const wave=tier+1,regular=5+wave*2,total=regular+Number(wave===5);
    if(op==='build'){
      check(event.length===2&&Number.isInteger(n)&&g.build(n));
    }else if(op==='start'){
      check(event.length===1&&!active);
      active=true;
      spawned=0;
      start=ms;
    }else if(op==='spawn'){
      const boss=spawned===regular;
      const due=spawned*600+(boss?1000:0);
      check(event.length===1&&active&&spawned<total&&Math.abs(ms-start-due)<=100);
      g.spawn(wave,boss);
      spawned++;
    }else{
      check(op==='frame'&&event.length===3&&Number.isInteger(n)&&n>0&&(frames+=n)<=30000);
      check(Number.isFinite(dt)&&dt>=4&&dt<=100);
      for(let i=0;i<n;i++){
        ms+=dt;
        const state=g.step(dt);
        check(state!=='lost');
        if(active&&spawned===total&&state==='empty'){
          tier++;
          active=false;
          g.finish();
        }
      }
    }
  }
  check(tier>0&&!active&&events.at(-1)[0]==='frame');
  return {tier,ms:Math.floor(ms)};
}

export function drive(events,random){
  const t=traffic(random);
  let frames=0,lane=1,steered=false,tier=0,at=0;
  for(const event of events){
    const [op,n,dt,next]=event;
    check(event.length===4&&op==='frame'&&dt===1&&Number.isInteger(n)&&n>0&&frames+n<=9000);
    check([0,1,2].includes(next)&&Math.abs(lane-next)<=1);
    if(lane!==next)steered=true;
    lane=next;
    for(let i=0;i<n;i++){
      check(tier<3&&t.step(lane));
      frames++;
      if(t.passes>=[10,25,50][tier]){
        check(steered);
        at=frames;
        tier++;
        steered=false;
      }
    }
  }
  check(tier>0&&at===frames);
  return {tier,ms:Math.floor(frames*1000/60)};
}

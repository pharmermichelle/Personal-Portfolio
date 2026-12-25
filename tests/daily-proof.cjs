// Controlled 60 Hz fixture. Steer before contact using only visible hazards.
async function runs(seed=1){
  await import('../retro-run-random.js');
  const {traffic,garden}=await import('../supabase/functions/retro-rewards/daily-rules.mjs');
  const t=traffic(retroRunRandom(seed)), g=garden();
  const drive=[['drive']], waves=[['garden']], road=[],plot=[];
  function frame(events,dt,...args){
    const last=events.at(-1);
    if(last[0]==='frame'&&last[3]===args[0])last[1]++;
    else events.push(['frame',1,dt,...args]);
  }
  let lane=1;
  for(let i=0;i<10000&&t.passes<50;i++){
    const safe=[100,350,625].map(x=>{
      for(let n=1;n<=180;n++)for(const h of t.hazards){
        const y=h.y+h.speed*n,scale=1+y/800;
        const left=h.x+h.speed*n*h.driftX-(h.decorSize?15:0);
        if(y<=(h.decorSize?424:400)&&y+scale*(h.decorSize||h.height)+(h.decorSize?15:0)>250&&
          left<x+160&&left+scale*(h.decorSize||h.width)+(h.decorSize?30:0)>x)return n;
      }
      return 181;
    });
    if(safe[lane]<35||i%200===0&&safe[1]===181){
      const best=Math.max(...safe);
      const next=[lane+1,lane-1,lane,0,2].find(l=>safe[l]===best);
      lane+=Math.sign(next-lane);
    }
    frame(drive,1,lane);
    if(!t.step(lane))throw Error('collision '+i+' '+t.passes);
    if(t.passes>=[10,25,50][road.length])road.push(structuredClone(drive));
  }
  function build(i){if(!g.build(i))throw Error('bad build '+i);waves.push(['build',i]);}
  [0,1,2,3].forEach(build);
  for(let w=1;w<=5;w++){
    if(w===2)[1,1,2,2,0,0,3].forEach(build);
    if(w===3)[3,6,6,6,6].forEach(build);
    waves.push(['start']);
    const total=5+w*2;
    for(let i=0;i<4000;i++){
      if((i%36===0&&i<total*36)||(w===5&&i===total*36+60)){
        waves.push(['spawn']);g.spawn(w,i>=total*36);
      }
      frame(waves,1000/60);
      const state=g.step(1000/60);
      if(state==='lost')throw Error('lost '+w);
      if(state==='empty'&&i>=total*36+(w===5?60:0)){
        g.finish();plot.push(structuredClone(waves));break;
      }
    }
  }
  return [plot,road];
}
module.exports={runs};

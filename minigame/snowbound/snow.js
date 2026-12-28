'use strict';
const el=id=>document.getElementById(id);
const canvas=el('snow'), ctx=canvas.getContext('2d');
ctx.scale(2,2);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const navy='#153559',white='#fff',ice='#acd8ed',red='#f4494c';
let run=new Slope(), playing=false, last, frame, drag, best=0;
const keys=new Set();
try{best=Number(localStorage.getItem('snowbound.best'))||0;}catch{}
el('best').textContent=best+' m';
function oval(color,x,y,w,h){
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
  ctx.fill();
}
function poly(color,...pts){
  ctx.fillStyle=color;
  ctx.beginPath();
  for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
  ctx.fill();
}
function scenery(x,y,rock){
  oval('#a4cee5',x-4,y+2,19,5);
  if(rock){
    poly('#53628e',x-15,y+3,x-10,y-11,x+3,y-17,x+13,y-9,x+14,y+4);
    poly('#8599bf',x-15,y+3,x-10,y-11,x+3,y-17,x-3,y);
    poly(white,x-12,y-8,x+1,y-19,x+11,y-11,x+2,y-12,x-3,y-7);
    return;
  }
  ctx.fillStyle=navy;
  ctx.fillRect(x-4,y-14,8,18);
  for(let i=0;i<3;i++){
    const w=18-3*i,b=y-5-11*i;
    poly(i?'#187888':'#114964',x-w,b,x,b-24,x+w,b,x,b+3);
    poly(i===2?white:'#cef9fd',x-w+2,b-5,x,b-26,x+w-2,b-5,x+2,b-10,x-6,b-6);
  }
}
function skier(){
  ctx.save();
  ctx.translate(run.x,185);
  oval('#93bfdc',-4,4,13,6);
  ctx.rotate(-.26*(run.lean||0));
  for(const s of [-1,1]){
    ctx.fillStyle=navy;
    ctx.fillRect(s*5-2,-12,4,26);
    ctx.fillRect(s*13,-17,1,15);
    oval('#ffaf32',s*5,10,2,3);
    oval(navy,s*11,-3,3,4);
  }
  oval(red,0,-4,10,9);
  const wave=reduced.matches?0:4*Math.sin(run.travel/12);
  poly('#ffa92e',0,-8,-16+wave,-22,-11+wave,-25,4,-10);
  oval(navy,0,-12,9,9);
  oval('#ff6947',0,-16,8,6);
  oval(white,0,-22,3,3);
  oval('#55f0ee',0,-10,7,3);
  ctx.restore();
}
function beast({x,gap,time}){
  const y=185-gap;
  oval(ice,x,y+8,25,9);
  oval('#877dd2',x,y,22,18);
  for(const s of [-1,1]){
    poly(navy,x+s*9,y-12,x+s*20,y-25,x+s*18,y);
    oval(white,x+s*22,y+5+(reduced.matches?0:s*6*Math.sin(time*13)),7,10);
  }
  oval(white,x,y-4,19,17);
  oval(navy,x,y,14,10);
  for(const s of [-1,1]){
    oval('#ffda65',x+s*6,y-3,3,3);
    poly(white,x+s*4,y+6,x+s*8,y+6,x+s*6,y+1);
  }
}
function draw(){
  ctx.fillStyle='#e6f7ff';
  ctx.fillRect(0,0,360,560);
  for(let i=0;i<65;i++)oval(i%3?white:ice,i*97%360,(i*137-run.travel%560+560)%560,2,1);
  for(const p of run.trail){
    for(const s of [-5,5])oval('#bcdff2',p.x+s,185+p.at-run.travel,1.6,5);
  }
  for(let y=55-run.travel%94;y<630;y+=94){
    scenery(0,y);
    scenery(360,y+40);
  }
  for(const row of run.rows)scenery(row.x,185+row.at-run.travel,row.rock);
  ctx.fillStyle='#75ccea';
  ctx.fillRect(0,0,360,33);
  oval('#fff4bb',203,21,16,16);
  for(let x=-40;x<410;x+=70){
    poly('#719cc6',x-55,40,x,6,x+54,40);
    poly(white,x-28,23,x,6,x+30,25,x+7,19,x,24,x-9,18);
  }
  if(run.beast)beast(run.beast);
  skier();
  el('distance').textContent=run.metres+' m';
  const msg=run.beast?'Weave! Beast chase · '+Math.ceil(9-run.beast.time)+' s':'';
  if(el('notice').textContent!==msg)el('notice').textContent=msg;
}
let verified = false, remainder = 0, nextSeed;
const proof = [];
const rewards = verifiedRun('snowbound', ({seed}) => {
  nextSeed = seed;
  if (!run.over) { run = new Slope(retroRunRandom(seed)); draw(); }
});
function stop(){
  if(!playing)return;
  playing=false;
  cancelAnimationFrame(frame);
  keys.clear();
  drag=null;
  run.target=run.x;
  if(run.over){
    if (verified) void rewards.finish(proof);
    void rewards.prepare();
  }
  if(run.over && run.metres>best){
    best=run.metres;
    el('best').textContent=best+' m';
    try{localStorage.setItem('snowbound.best',String(best));}catch{}
  }
  el('notice').textContent='';
  el('title').textContent=run.over||'Paused';
  el('info').textContent=run.metres+' m · '+(run.over?'Ready for another descent?':'Your tracks are waiting.');
  el('play').textContent=run.over?'Ski again':'Resume';
  el('panel').hidden=false;
  el('pause').disabled=true;
  el('play').focus({preventScroll:true});
}
function tick(now){
  let dt=Math.min(.05,(now-last)/1000);
  last=now;
  const dir=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a'));
  if (verified) {
    // Record changes to steering rather than video frames. Pauses add no ticks.
    remainder += dt;
    while (remainder >= 1/60 && !run.over) {
      const input = dir<0 ? -1 : dir>0 ? -2 : Math.round(Math.max(0,Math.min(360,run.target))*10);
      if (input>=0) run.target=input/10;
      if (proof.at(-1)?.[0]===input) proof.at(-1)[1]++;
      else proof.push([input,1]);
      run.step(1/60,dir);
      remainder -= 1/60;
    }
  } else while(dt>0){
    const step=Math.min(dt,1/60);
    run.step(step,dir);
    dt-=step;
  }
  draw();
  if(run.over)stop();
  else frame=requestAnimationFrame(tick);
}
el('play').onclick=()=>{
  if(playing || rewards.defer(el('play').onclick))return;
  if(run.over || !run.travel){
    verified = rewards.begin();
    if (run.over) run = new Slope(verified ? retroRunRandom(nextSeed) : Math.random);
    remainder = 0;
    proof.length = 0;
  }
  el('panel').hidden=true;
  el('pause').disabled=false;
  playing=true;
  last=performance.now();
  frame=requestAnimationFrame(tick);
};
el('pause').onclick=stop;
window.addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(key==='p'&&!e.repeat)stop();
  if(playing && ['arrowleft','arrowright','a','d'].includes(key)){
    e.preventDefault();
    keys.add(key);
  }
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function steer(e){
  if(drag!==e.pointerId)return;
  const rect=canvas.getBoundingClientRect();
  run.target=(e.clientX-rect.left)*360/rect.width;
}
canvas.onpointerdown=e=>{
  if(!playing||!e.isPrimary)return;
  drag=e.pointerId;
  canvas.setPointerCapture(drag);
  steer(e);
};
canvas.onpointermove=steer;
canvas.onlostpointercapture=e=>{
  if(e.pointerId===drag){drag=null;run.target=run.x;}
};
draw();
performance.mark('retro-game-playable');

const test=require('node:test'),assert=require('node:assert/strict'),Slope=require('../minigame/snowbound/slope.js');
test('collision, distance, pursuit and escape',()=>{
  const run=new Slope(()=>.5);
  for(let i=0;i<100;i++)run.step(1/60);
  assert.equal(run.over,'Pine tumble!');
  for(const weave of [true,false]){
    const hill=new Slope(()=>0);
    for(let i=0;i<1400&&!hill.over;i++)hill.step(1/60,weave?(i%100<50?1:-1):0);
    if(weave)assert.ok(!hill.over&&hill.chaseAt>400&&hill.metres>360);
    else assert.equal(hill.over,'Bear hug!');
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {beds} from '../minigame/focus-garden/beds.mjs';
import {directions,step,solve,start,replay,complete,transform} from '../minigame/focus-garden/engine.mjs';

test('40 distinct beds and all 280 reflected or rotated variants reach the same par',()=>{
  assert.equal(beds.length,40);
  const seen=new Set();
  for(const [i,{layout}] of beds.entries()){
    const par=solve(start(layout)).length;
    assert.ok(par>0&&par<=16);
    for(let orientation=0;orientation<8;orientation++){
      const plan=transform(layout,orientation);
      if(!orientation)assert.ok(!seen.has(plan));
      seen.add(plan);
      const route=solve(start(plan));
      assert.equal(route.length,par);
      assert.ok(complete(replay(plan,route)));
      assert.ok(!complete(replay(plan,route.slice(0,-1))));
      assert.equal(replay(plan,[...route,'right']),null);
      const state=start(plan);
      let s=state,visited='';
      for(const key of route){
        visited+=plan[s.at+directions[key]];
        s=step(s,key);
      }
      if(!orientation)for(const k of 'ADM~')if(plan.includes(k))assert.ok(visited.includes(k),'bed '+(i+1)+' '+k);
    }
  }
});
test('compost, edges, irreversible leaves and impossible trails',()=>{
  const s=start(beds[0].layout);
  assert.equal(step(s,'left'),null);
  const w=step(s,'right');
  assert.equal(w.compost,1);
  assert.equal(step(w,'left'),null);
  assert.equal(step(w,'right').compost,0);
  assert.equal(step(start('....S/BW.../...../...../.....'),'right'),null);
  assert.equal(solve(start('SB#W#/#####/#####/#####/#####')),null);
  assert.equal(replay(beds[0].layout,['constructor']),null);
});
test('acorns cannot crush plants, water drains, mushroom ends close',()=>{
  assert.equal(step(start('SAWB./...../...../...../.....'),'right'),null);
  assert.equal(step(start('SA.WB/...../...../...../.....'),'right').cells[2],'A');
  assert.ok(!step(start('SD~~W/B..../...../...../.....'),'right').cells.includes('~'));
  const trip=step(start('SM..W/B..../...../...../....M'),'right');
  assert.equal(trip.at,24);
  assert.equal(trip.cells[1],'+');
  assert.ok(!trip.cells.includes('M'));
});

test('each day in the 245-day rotation is solvable and repeats exactly',async()=>{
  const {dailyBed}=await import('../minigame/focus-garden/beds.mjs');
  const unique=new Set();
  for(let d=21000;d<21245;d++){
    const challenge=dailyBed(d);
    assert.deepEqual(dailyBed(d+245),challenge);
    const plan=transform(challenge.source,challenge.symmetry);
    unique.add(plan);
    assert.ok(complete(replay(plan,solve(start(plan)))));
  }
  assert.equal(unique.size,245);
});

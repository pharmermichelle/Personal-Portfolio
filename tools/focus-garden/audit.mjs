import {beds} from '../../minigame/focus-garden/beds.mjs';
import {start,step,solve,complete,directions} from '../../minigame/focus-garden/engine.mjs';

console.log('| Bed | Par | Shortest paths | All finishes | Wrong turns | Events | Shape |');
console.log('|---|---:|---:|---:|---:|---|---|');
for(const [i,{layout,name}] of beds.entries()){
  const initial=start(layout), route=solve(initial);
  let shortest=0,finishes=0,wrong=0;
  function walk(s,n){
    if(complete(s)){
      finishes++;
      if(n===route.length)shortest++;
      return true;
    }
    let wins=false;
    for(const k in directions){
      const next=step(s,k);
      if(next&&walk(next,n+1))wins=true;
    }
    return wins;
  }
  walk(initial,0);
  let s=initial,events='',shape='',mirror=false;
  for(const [j,k] of route.entries()){
    for(const d in directions){
      const alt=step(s,d);
      if(alt&&d!==k&&!solve(alt))wrong++;
    }
    const symbol=s.cells[s.at+directions[k]];
    if(symbol!=='.')events+=symbol;
    if(j){
      const keys=Object.keys(directions);
      const turn=(4+keys.indexOf(k)-keys.indexOf(route[j-1]))%4;
      if(!shape.replaceAll('F','')&&turn===3)mirror=true;
      shape+=(mirror?'FLUR':'FRUL')[turn];
    }
    s=step(s,k);
  }
  console.log('| '+[i+1+' '+name,route.length,shortest,finishes,wrong,events,shape].join(' | ')+' |');
}

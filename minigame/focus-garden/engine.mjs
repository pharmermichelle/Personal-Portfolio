// Five rows, five columns. The immutable trail makes every search finite.
export const directions = {up:-5, right:1, down:5, left:-1};
export function start(layout) {
  const cells = layout.replaceAll('/', '');
  if (!/^[.SWB#A~DM]{25}$/.test(cells) || cells.split('S').length!==2 ||
      ![0,2].includes(cells.split('M').length-1) || !cells.includes('B')) throw Error('Invalid bed');
  return {cells:cells.replace('S','.'), at:cells.indexOf('S'), compost:0};
}
export const complete = s => !s.cells.includes('B');
function neighbor(i, d) {
  const j = i + d;
  return j>=0 && j<25 && (Math.abs(d)===5 || Math.floor(i/5)===Math.floor(j/5)) ? j : -1;
}
export function step(state, key) {
  const delta = directions[key];
  if (!Number.isInteger(delta) || complete(state)) return null;
  let at = neighbor(state.at, delta);
  const cells = [...state.cells];
  const target = cells[at];
  if (!target || '#+~'.includes(target) || (target==='B' && !state.compost)) return null;
  let compost = state.compost;
  cells[state.at] = '+';
  if (target==='A') {
    const beyond = neighbor(at, delta);
    if (cells[beyond]!=='.') return null;
    cells[beyond]='A';
  }
  if (target==='W') compost++;
  if (target==='B') compost--;
  if (target==='D') cells.forEach((tile,i)=>{ if(tile==='~') cells[i]='.'; });
  if (target==='M') {
    cells[at]='+';
    at=cells.indexOf('M');
  }
  cells[at]='.';
  return {cells:cells.join(''),at,compost};
}
export function replay(layout, moves) {
  let state=start(layout);
  for (const key of moves) {
    state=step(state,key);
    if (!state) return null;
  }
  return state;
}
// Shortest route from the current position, including altered obstacle positions.
export function solve(initial) {
  const queue=[[initial,[]]];
  const seen=new Set();
  for(let index=0;index<queue.length;index++){
    const [s,path]=queue[index];
    if(complete(s))return path;
    const id=s.cells+':'+s.at+':'+s.compost;
    if(seen.has(id))continue;
    seen.add(id);
    for(const key of Object.keys(directions)){
      const next=step(s,key);
      if(next)queue.push([next,[...path,key]]);
    }
  }
  return null;
}
export function transform(layout, symmetry){
  const cells=layout.replaceAll('/','');
  return [...cells].map((_,i)=>{
    let x=i%5,y=Math.floor(i/5);
    if(symmetry&1)x=4-x;
    if(symmetry&2)y=4-y;
    return cells[symmetry&4 ? x*5+y : y*5+x];
  }).join('');
}

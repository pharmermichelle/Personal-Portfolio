'use strict';
// 0–3 reserve cells, 4–7 foundations, 8–15 tableau. Suits alternate color.
const FreeCell = (() => {
  const suit = c => Math.floor(c / 13);
  const fits = (a,b) => a % 13 + 1 === b % 13 && suit(a) % 2 !== suit(b) % 2;
  function deal() {
    const deck = Array.from({length:52},(_,i)=>i);
    for (let i=51;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    const piles=Array.from({length:16},()=>[]);
    deck.forEach((card,i)=>piles[8+i%8].push(card));
    return piles;
  }
  function capacity(piles,to) {
    const free=piles.slice(0,4).filter(p=>!p.length).length;
    const empty=piles.filter((p,i)=>i>=8 && i!==to && !p.length).length;
    return (1+free)*2**empty;
  }
  function legal(piles,from,index,to) {
    if (from===to || (from>=4 && from<8) || index<0 || !piles[from] || !piles[to]) return false;
    const run=piles[from].slice(index), dest=piles[to], card=run[0];
    if (!run.length) return false;
    if (to<4) return !dest.length && run.length===1;
    if (to<8) return run.length===1 && suit(card)===to-4 && card%13===dest.length;
    return run.length<=capacity(piles,to) && (!dest.length || fits(card,dest.at(-1))) &&
      run.every((c,i)=>!i || fits(c,run[i-1]));
  }
  function move(piles,from,index,to) {
    if (!legal(piles,from,index,to)) return false;
    piles[to].push(...piles[from].splice(index));
    return true;
  }
  const finished=piles=>piles.slice(4,8).every(p=>p.length===13);
  return {deal,suit,capacity,legal,move,finished};
})();
if (typeof module!=='undefined') module.exports=FreeCell;
if (typeof window === "undefined") globalThis.FreeCell = FreeCell;

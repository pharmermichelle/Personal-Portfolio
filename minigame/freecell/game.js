'use strict';
const $=id=>document.getElementById(id);
const suits=['spades','hearts','clubs','diamonds'], glyphs='♠♥♣♦';
const ranks=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'];
const name=c=>ranks[c%13]+' of '+suits[FreeCell.suit(c)];
const label=p=>p<4?'free cell '+(p+1):p<8?suits[p-4]+' foundation':'column '+(p-7);
const historyStack=[];
let opening,piles,selection;
function render(message,focus){
  const count=piles.slice(4,8).reduce((n,p)=>n+p.length,0);
  const won=FreeCell.finished(piles);
  $('stats').textContent=historyStack.length+(historyStack.length===1?' move · ':' moves · ')+count+'/52';
  $('undo').disabled=!historyStack.length;
  $('won').hidden=!won;
  $('message').textContent=won?'You won in '+historyStack.length+' moves!':message;
  $('table').replaceChildren();
  piles.forEach((pile,p)=>{
    const column=document.createElement('div');
    column.className='pile';
    const target=selection && FreeCell.legal(piles,...selection,p);
    const first=p<8?Math.max(0,pile.length-1):0;
    for(let i=first;i<Math.max(pile.length,1);i++){
      const c=pile[i],top=i>=pile.length-1;
      const b=document.createElement('button');
      const on=selection?.[0]===p && i>=selection[1];
      b.className='card'+(on?' selected':'')+(target&&top?' target':'');
      b.setAttribute('aria-label',(c===undefined?'Empty':name(c))+', '+label(p)+(target&&top?', move here':''));
      if(c===undefined){
        b.classList.add('empty');
        b.textContent=p<4?'◇':p<8?glyphs[p-4]:'·';
      }else{
        if(FreeCell.suit(c)%2)b.classList.add('red');
        b.textContent=ranks[c%13]+glyphs[FreeCell.suit(c)];
        if(!top)b.classList.add('covered');
        else{
          const suit=document.createElement('span');
          suit.textContent=glyphs[FreeCell.suit(c)];
          b.append(suit);
        }
      }
      if(p===8&&top)b.dataset.retroPerfAction='';
      b.setAttribute('aria-pressed',String(!!on));
      b.onclick=()=>choose(p,i);
      column.append(b);
    }
    $('table').append(column);
  });
  if(won)$('again').focus();
  else if(focus!==undefined)$('table').children[focus].lastChild.focus({preventScroll:true});
}
const proof = [];
const rewards = verifiedRun('freecell', ({opening: deal}) => {
  opening = deal;
  start(false);
});
function choose(p,i){
  rewards.begin();
  const card=piles[p][i];
  if(selection && FreeCell.legal(piles,...selection,p)){
    historyStack.push(piles.map(pile=>pile.slice()));
    proof.push([...selection,p]);
    FreeCell.move(piles,...selection,p);
    if (FreeCell.finished(piles)) void rewards.finish(proof);
    selection=null;
    return render('Moved to '+label(p)+'.',p);
  }
  if(selection?.[0]===p && selection[1]===i){
    selection=null;
    return render('Selection cleared.',p);
  }
  if(card===undefined || (p>=4&&p<8) || !piles.some((_,to)=>FreeCell.legal(piles,p,i,to))){
    $('message').textContent='No legal move there. Try another card or undo.';
    return;
  }
  selection=[p,i];
  render(name(card)+' selected. Choose a highlighted destination.',p);
}
function start(fresh){
  proof.length=0;
  if(fresh){
    opening=FreeCell.deal();
    void rewards.prepare();
  }
  piles=opening.map(p=>p.slice());
  selection=null;
  historyStack.length=0;
  render('Select a card or run, then its destination.');
}
$('undo').onclick=()=>{proof.pop();piles=historyStack.pop();selection=null;render('Last move undone.',8);};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && selection && !document.querySelector('dialog').open){
    const [p]=selection;selection=null;render('Selection cleared.',p);
  }
});
const dialog=document.querySelector('dialog');
for(const id of ['restart','new']){
  $(id).onclick=()=>{
    if(!historyStack.length)return start(id==='new');
    $('confirm').textContent=id==='new'?'Deal new cards':'Restart deal';
    $('ask').textContent=id==='new'?'Replace this deal?':'Return to the opening cards?';
    dialog.returnValue='';
    dialog.onclose=()=>{if(dialog.returnValue==='yes')start(id==='new');};
    dialog.showModal();
  };
}
$('again').onclick=()=>start(true);
start(true);
performance.mark('retro-game-playable');

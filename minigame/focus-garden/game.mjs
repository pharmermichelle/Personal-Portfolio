import {gifts,landscape,shells,seasons,habitats,fieldNote,chapterNote} from './glade.mjs';
import {beds,dailyBed,chapters} from './beds.mjs';
import {start,step,solve,replay,complete,transform,directions} from './engine.mjs';
import {art} from './art.mjs';

const $=id=>document.getElementById(id);
const dialog=document.querySelector('dialog');
const board=$('board');
const key='focus-garden:device:v1';
const day=Math.floor(Date.now()/86400000);
const challenge=dailyBed(day);
const daily=transform(challenge.source,challenge.symmetry);
const pars=[];
function target(i){
  return pars[i]??=solve(start(layout(i))).length;
}
const record={revision:4,season:0,habitat:0,rain:false,legacy:{},shell:0,night:true,dailyGold:0,dailyPar:null,twins:false,current:0,paths:{},best:{},runs:0,hints:0,sound:false,days:0,lastDay:null,secret:false};
const layout=i=>i===-1?daily:record.legacy[i]?beds[i].original:beds[i].layout;
const validPath=(i,path)=>Array.isArray(path)&&path.length<=24&&path.every(d=>typeof d==='string')&&replay(layout(i),path);
let notice='',readOnly=false;
const backup=key+':recovery';
let loadedRaw;
function readSlot(raw){
  if(raw===null)return null;
  const value=JSON.parse(raw);
  if(!value||typeof value!=='object'||Array.isArray(value)||(!value.paths&&!value.best&&!(value.revision>record.revision)))
    throw Error('Unrecognized garden');
  return value;
}
try{
  let saved;
  loadedRaw=localStorage.getItem(key);
  try{saved=readSlot(loadedRaw)}catch{saved=null}
  if(!saved){
    saved=readSlot(localStorage.getItem(backup));
    if(!saved&&loadedRaw!==null)throw Error('No backup');
    if(saved)notice='Restored your last good garden. Move to save it again.';
  }
  if(saved?.revision>record.revision){
    readOnly=true;
    notice='This garden needs a newer build. Changes stay in this session.';
    saved=null;
  }
  if(saved){
    for(const prop of ['runs','hints','days','dailyGold'])if(Number.isSafeInteger(saved[prop])&&saved[prop]>=0)record[prop]=saved[prop];
    for(const prop of ['secret','sound','twins'])record[prop]=saved[prop]===true;
    if(Number.isInteger(saved.returnTo)&&beds[saved.returnTo])record.returnTo=saved.returnTo;
    if(Number.isInteger(saved.shell)&&shells[saved.shell])record.shell=saved.shell;
    if(Number.isInteger(saved.season)&&seasons[saved.season])record.season=saved.season;
    if(Number.isInteger(saved.habitat)&&habitats[saved.habitat])record.habitat=saved.habitat;
    record.rain=saved.rain===true;
    record.night=saved.night!==false;
    record.dailyPar=saved.dailyPar===day?day:null;
    record.lastDay=saved.lastDay===day?day:null;
    for(let i=-1;i<beds.length;i++){
      if(i===-1&&saved.date!==day)continue;
      const path=saved.paths?.[i],best=saved.best?.[i];
      // A previously attempted bed stays on its original geometry and par.
      if(beds[i]?.original&&(saved.legacy?.[i]||!saved.revision)&&(path?.length||best?.length||saved.legacy?.[i]))record.legacy[i]=true;
      if(validPath(i,path))record.paths[i]=path;
      const result=validPath(i,best);
      if(result&&complete(result))record.best[i]=best;
    }
    if(Number.isInteger(saved.current)&&((saved.current===-1&&saved.date===day)||beds[saved.current]))record.current=saved.current;
  }
}catch{
  readOnly=true;
  notice='Could not read the save. Playing without overwriting it.';
}
function save(){
  try{
    if(readOnly)throw Error('Session only');
    // A stale tab must not replace another tab's newer progress or save format.
    if(localStorage.getItem(key)!==loadedRaw){
      readOnly=true;
      throw Error('Garden changed in another tab');
    }
    const snapshot=JSON.stringify({...record,date:day});
    localStorage.setItem(key,snapshot);
    loadedRaw=snapshot;
    try{localStorage.setItem(backup,snapshot)}catch{ /* Keep the last available recovery slot. */ }
    $('save').textContent='Saved here';
  }catch{$('save').textContent='Session only'}
}
let audio,activeTone;
function silence(){
  if(activeTone){
    const {osc,volume}=activeTone,now=audio.currentTime;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(0,now,.004);
    osc.stop(now+.02);
    activeTone=null;
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
function sound(kind){
  if(!record.sound||!window.AudioContext)return;
  try{
    audio??=new AudioContext();
    silence();
    audio.resume().catch(()=>{record.sound=false;syncAudio()});
    const osc=audio.createOscillator(),volume=audio.createGain(),time=audio.currentTime;
    const [from,to,duration]=({W:[430,830,.13],B:[480,1240,.25],D:[680,380,.19],A:[180,75,.14],M:[760,220,.23],win:[390,1560,.55]})[kind]||[190,340,.08];
    osc.frequency.setValueAtTime(from,time);
    osc.frequency.exponentialRampToValueAtTime(to,time+duration);
    volume.gain.setValueAtTime(0,time);
    volume.gain.linearRampToValueAtTime(.032,time+.008);
    volume.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(volume).connect(audio.destination);
    activeTone={osc,volume};
    osc.onended=()=>{osc.disconnect();volume.disconnect();if(activeTone?.osc===osc)activeTone=null};
    osc.start();osc.stop(time+duration);
  }catch{record.sound=false}
}
const labels={S:'Pip the snail',W:'Weed',B:'Bud',F:'Flower','#':'Stone',A:'Acorn',D:'Dewdrop','~':'Water',M:'Mushroom','+':'Leaf trail','.':'Soil'};
const guide={
  S:'Move Pip one square at a time. Leaves block the way back. Plan an exit before each turn.',
  W:'Pull a purple weed to collect one compost.',
  B:'Spend one compost by stepping onto a bud. Bloom every pot.',
  A:'Push an acorn straight onto empty soil.',
  D:'Collect a drop to drain all blue water into walkable soil.',
  M:'Enter a mushroom to emerge at its twin. Both vanish.'
};
const items=keys=>keys.map(k=>`<div class="item">${art(k)}<span>${guide[k]}</span></div>`).join('');
function modal(title,html,actions){
  $('title').textContent=title;
  $('content').innerHTML=html;
  for(const [label,fn] of actions){
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>{dialog.close();fn?.()};
    $('content').append(button);
  }
  dialog.showModal();
  dialog.scrollTop=0;
}
const count=()=>beds.filter((_,i)=>record.best[i]).length;
const medals=()=>beds.filter((_,i)=>record.best[i]?.length===target(i)).length;
const chapter=i=>i<10?'Seedlings':i<17?'Oak grove':i<24?'Rain pools':i<30?'Fairy rings':'Moon meadow';
let coaching=true;
const seenTips=new Set();
const welcome='Welcome! Pick the purple weed for compost. Then feed the pink bud.';
const compostTips=[
  'One step closer! Take a breath and look for the pink bud.',
  'A little care adds up. Which bud will you tend first?',
  'Give yourself time to trace a path to the next flower.',
  'Keep going at your own pace. Every flower starts small.',
  'Your goal is growing. Look for a route to the next bud.'
];
const reflections=[
  'Pick a goal you care about. What’s one small step you can take today?',
  'Some roots grow quietly. Give your goal time, too.',
  'A bend in the trail still gets you closer. Try a different way toward your goal.',
  'You made room for another flower. What could you make time for this week?',
  'You kept going. Think of one thing that feels easier now.'
];

// Share the status area with hints. Never cover a cell, take focus or start a timer.
function announce(text,bubble=false){
  const dismiss=$('dismiss');
  if(!bubble&&document.activeElement===dismiss)board.querySelector('.pip')?.focus({preventScroll:true});
  dismiss.hidden=!bubble;
  $('guidance').classList.toggle('speech',bubble);
  if($('message').textContent!==text)$('message').textContent=text;
}
function tip(id,text){
  if(current<0||!coaching||seenTips.has(id))return;
  seenTips.add(id);
  announce('Pip: '+text,true);
}
$('dismiss').onclick=()=>{
  announce(instruction());
  board.querySelector('.pip').focus({preventScroll:true});
};
let current,par,state,path,flowers,helpStep=0,usedHint=false;
function load(i){
  current=record.current=i;
  path=record.paths[i]||[];
  par=target(i);
  helpStep=0;
  usedHint=false;
  render();
}
const greetings={
  1:'Pip spotted a bend. Turn after the weed to reach the pot.',
  5:'Pip can carry two compost. Gather both before you plant.',
  10:'A wren dropped its lunch. '+guide.A,
  17:'Frog tracks vanish at the pool. '+guide.D,
  24:'Follow the moth. '+guide.M,
  30:'An owl calls from the far bank. Drain the pool and find the mushroom exit.'
};
function instruction(){
  if(complete(state))return 'All pots are blooming! Replay or visit your next garden.';
  if(current===0&&coaching){
    if(!path.length)return 'Pip’s 2027 trail · Move Pip right. Tap the purple weed or press →.';
    if(state.compost&&state.at===12)return 'Pip: One compost! Take your time. Move right to feed the pink bud.';
  }
  if(coaching&&path.length===1&&current===0&&!state.compost)return 'Pip: Move right, then turn toward the weed. Undo is okay!';
  if(!path.length){
    if(current===-1)return 'Today’s trail · '+new Date(day*86400000).toISOString().slice(0,10)+' UTC. Match par for a daily star.';
    if(greetings[current]&&!record.legacy[current])return greetings[current];
  }
  if(!Object.keys(directions).some(k=>step(state,k)))return 'No open path. Undo a step to try another route.';
  return state.compost?'Feed a pink bud. Your leaves block the way back.':'Find a purple weed for compost. Bloom every pot.';
}
// Keep immutable stamps off the live board. Clone only when a cell changes.
const stamps=new Map();
function paintCell(button,stamp){
  if(button.dataset.stamp===stamp)return;
  if(!stamps.has(stamp)){
    const template=document.createElement('template');
    template.innerHTML=art(stamp);
    stamps.set(stamp,template.content.firstElementChild);
  }
  button.replaceChildren(stamps.get(stamp).cloneNode(true));
  button.dataset.stamp=stamp;
}
const wide=matchMedia('(min-width:761px)');
function legend(){
  if(!wide.matches)return;
  const plan=layout(current);
  const keys=['S','W','B',...['A','D','M'].filter(k=>plan.includes(k))];
  if($('legend').dataset.keys===keys.join(''))return;
  $('legend').innerHTML=items(keys);
  $('legend').dataset.keys=keys.join('');
}
wide.addEventListener('change',legend);
function render(text,changed=-1){
  const plan=layout(current);
  document.body.dataset.season=current<0?'daily':chapter(current);
  state=start(plan);
  flowers=new Set();
  for(const d of path){
    const dest=state.at+directions[d];
    if(state.cells[dest]==='B')flowers.add(dest);
    state=step(state,d);
  }
  const finished=complete(state);
  $('chapter').textContent=current<0?'Daily · UTC':chapter(current)+' · '+(current+1)+'/40';
  $('name').textContent=current<0?'Daily garden':beds[current].name;
  const total=plan.split('B').length-1;
  $('counts').innerHTML=`<span aria-label="${state.compost} compost">${art('W')}${state.compost}</span><span aria-label="${flowers.size} of ${total} blooms">${art('F')}${flowers.size}/${total}</span>`;
  document.body.dataset.shell=shells[record.shell];
  $('home').textContent='Pip’s glade · '+medals()+' ★';
  $('progress').textContent=count()+'/40';
  $('moves').textContent=path.length+(path.length===1?' step':' steps')+' · Par '+par+(record.best[current]?' · Best '+record.best[current].length:'');
  $('undo').disabled=!path.length||finished;
  $('hint').textContent=finished?(current===39?'Journal':current<0?'Return':'Next bed'):'Hint';
  $('reset').textContent=finished?'Replay':'Restart';
  $('skip').hidden=current!==0||finished||!coaching;
  announce(text||instruction());
  if(!text&&current===0&&!path.length&&!record.best[0])tip('welcome',welcome);
  board.setAttribute('aria-label',`Garden. Pip at row ${Math.floor(state.at/5)+1}, column ${state.at%5+1}. ${state.compost} compost. ${flowers.size} of ${total} blooms. Arrow keys move.`);
  legend();
  const wasFocused=board.contains(document.activeElement);
  const options=Object.keys(directions).filter(k=>step(state,k));
  const order=state.at+directions[current===0&&!path.length?'right':options[0]];
  const cells=Array.from(board.children);
  [...state.cells].forEach((tile,i)=>{
    const button=cells[i]||document.createElement('button');
    button.removeAttribute('aria-description');
    button.removeAttribute('data-mood');
    button.removeAttribute('data-direction');
    button.removeAttribute('data-retro-perf-action');
    const kind=i===state.at?'S':flowers.has(i)?'F':tile;
    const direction=options.find(k=>state.at+directions[k]===i);
    button.className=({'#':'stone','+':'trail','~':'water',S:'pip'})[kind]||'';
    if(flowers.has(i))button.classList.add('bloom');
    if(direction)button.classList.add('legal');
    if(i===changed)button.classList.add('fresh');
    if(i===order)button.setAttribute('data-retro-perf-action','');
    const stamp=kind==='#'?'#RT#R'[(i*3+Math.floor(i/5)+current+1)%5]:kind;
    paintCell(button,stamp);
    button.tabIndex=i===state.at?0:-1;
    if(i===state.at)button.setAttribute('aria-description',options.map(d=>d+' to '+labels[state.cells[i+directions[d]]]).join(', '));
    button.setAttribute('aria-label',`${labels[kind]}, row ${Math.floor(i/5)+1}, column ${i%5+1}`+(direction?', move '+direction:''));
    button.onclick=event=>{
      if(event.detail&&performance.now()<suppressUntil)return;
      if(direction)move(direction);
      else if(kind==='S')react('happy','Pip gives a little wave. Try an outlined square.');
      else react('oops',kind==='B'&&!state.compost?'Pull a weed first to make compost.':guide[kind]||labels[kind]+'. Choose an outlined neighbor.');
    };
    if(!cells[i])board.append(button);
  });
  const optionsText=board.children[state.at].getAttribute('aria-description');
  $('location').textContent=board.getAttribute('aria-label')+' '+optionsText;
  if(wasFocused)board.children[state.at].focus({preventScroll:true});
  syncAudio();
}
function next(){
  if(current===39)return journal();
  const target=current===-1?record.returnTo??0:current+1;
  load(target);save();
}
function react(mood,text){
  if(text){
    announce(text);
    if(mood==='oops'&&current>=0&&!complete(state))tip('blocked'+current,text+' Take your time. A different turn can help.');
  }
  const pip=board.querySelector('.pip');
  pip.dataset.mood=mood;
  pip.onanimationend=e=>{if(e.target===pip)delete pip.dataset.mood};
}
function move(d){
  if(complete(state))return;
  const result=step(state,d);
  if(!result){
    const tile=state.cells[state.at+directions[d]];
    const reason={'+':'Leaves close that path.',B:'Pull a weed first.',A:'An acorn needs empty soil.', '~':'Find the drop to drain this pool.'};
    react('oops',reason[tile]||'Blocked. Choose an outlined square.');
    return;
  }
  const target=state.cells[state.at+directions[d]];
  path.push(d);
  record.paths[current]=path;
  helpStep=0;
  const done=complete(result);
  sound(done?'win':target);
  if(!done){
    save();
    render(({D:'Water drained! The blue squares are open.',M:'Under the roots and out the other side!',A:'Acorn rolled one space.',B:'A bloom! Find the remaining pots.'})[target],result.at);
    const pip=board.children[state.at];
    pip.dataset.direction=d;
    react(target==='.'?'travel':'happy');
    if(target==='W'&&current>0&&current%4===2&&!record.best[current]&&Object.keys(directions).some(k=>step(state,k))){
      tip('compost'+current,'Compost collected! '+compostTips[Math.floor(current/4)%compostTips.length]);
    }
    return;
  }
  const oldGold=medals();
  const previous=record.best[current];
  if(!previous||previous.length>path.length)record.best[current]=[...path];
  record.runs++;
  if(current===-1&&record.lastDay!==day){record.days++;record.lastDay=day}
  const newStar=current===-1&&path.length===par&&record.dailyPar!==day;
  if(newStar){record.dailyGold++;record.dailyPar=day}
  const twins=!record.twins&&path.some((_,n)=>replay(layout(current),path.slice(0,n)).compost>=2);
  if(twins)record.twins=true;
  const secret=!record.secret&&layout(current).includes('M')&&!result.cells.includes('M')&&path.length===par;
  if(secret)record.secret=true;
  save();render('',result.at);
  const stamp=current>=0&&!previous&&finishedChapter(chapters.find(([a,b])=>current>=a&&current<b));
  const gift=gifts.find(([n])=>oldGold<n&&medals()>=n);
  const finale=current>=0&&!previous&&count()===beds.length;
  // One note per clear, using earned progress so replays stay quiet.
  const note=finale?'Homecoming! You restored the garden. Look how far you’ve come!'
    :current>=0&&!previous&&count()===1?'Your first flower! Choose a personal goal and tend it one small step at a time.'
    :current>=0&&!previous&&count()===20?'Half the garden restored! Your patience grew twenty flowers.'
    :stamp?'Another chapter in bloom! Look how far you’ve come, one trail at a time!'
    :gift?['Your first golden bloom! Small steps today, beautiful things tomorrow.',
      'Five golden blooms! Patience pays off.', 'New year. New roots. New possibilities.',
      'Twenty golden blooms! Look how far you’ve come!', 'Every bed shines. You grew at your own pace.'][gifts.indexOf(gift)]
    :current>=0&&!previous&&count()%3===0?reflections[(count()/3-1)%reflections.length]
    :'';
  const celebration=finale||stamp||gift?
    gardenScene():art('F').replace('<svg ','<svg class="stamp" ');
  const ending='<p>Forty trails lead home. Pip hangs a tiny lamp at the gate. Under it, a sign reads “Come in, there’s room to grow.”</p>';
  modal(finale?'The garden lights up':path.length===par?'Golden bloom!':'Garden in bloom',
    (note?`<p class="pip-note">Pip: ${note}</p>`:'')+celebration+(finale?ending:'')+`<p>${path.length} steps · Par ${par} · ${count()} of 40 beds</p>`+
    (gift?'<p>New in Pip’s glade · '+gift[1]+'!</p>':'')+
    (newStar?'<p>Daily star · '+record.dailyGold+' perfect days</p>':'')+
    (twins?'<p>Secret found · Full pockets! Pip carried two compost.</p>':'')+
    (previous?'<p>'+(previous.length>path.length?'New best! Saved '+(previous.length-path.length)+' steps.':'Personal best · '+previous.length+' steps')+'</p>':'')+
    (stamp?'<p>New journal stamp · '+chapter(current)+' complete! '+chapterNote(chapters.findIndex(([a,b])=>current>=a&&current<b))+'</p>':'')+
    (secret?'<p>Secret found · Moonwalker — a perfect mushroom crossing!</p>':'')+
    (path.length>par?'<p>Progress, not perfection. Match par for gold.</p>':'<p>You found a shortest trail.</p>'),
    finale?[['Visit the glade',glade],['Daily garden',()=>$('daily').click()],['Journal',journal],['Stay']]:
    [[$('hint').textContent,next],['Replay',restart],['Glade',glade],['Stay']]);
}
function restart(){delete record.paths[current];load(current);save()}
$('reset').onclick=()=>{
  if(!path.length||complete(state))restart();
  else modal('Restart this bed?','<p>Only this trail will be cleared. Your best stays.</p>',[['Keep playing'],['Restart bed',restart]]);
};
$('undo').onclick=()=>{path.pop();helpStep=0;save();render()};
$('hint').onclick=()=>{
  if(complete(state))return next();
  const route=solve(state);
  if(!route){
    let undo=1;
    while(undo<path.length&&!solve(replay(layout(current),path.slice(0,-undo))))undo++;
    const advice='This trail is blocked. Undo '+undo+' step'+(undo===1?'':'s')+' to find a new route.';
    announce(advice);
    tip('rewind'+current,advice+' You can keep what worked.');
    return;
  }
  if(!helpStep++){
    if(!usedHint){record.hints++;usedHint=true;save()}
    let cursor=state;
    let clue=state.compost?'Save an exit beside each pot.':'Plan a route from weed to pot.';
    for(const key of route){
      const kind=cursor.cells[cursor.at+directions[key]];
      if('ADM'.includes(kind)){
        clue={A:'Leave an empty square beyond the acorn.',D:'Drain the pool before crossing.',M:'Check the exit at the other mushroom.'}[kind];
        break;
      }
      cursor=step(cursor,key);
    }
    if(current===5&&!record.legacy[current]&&state.compost<2&&!flowers.size)
      clue='You can gather both weeds before feeding a bud.';
    if(route.length===1)clue='One more step. Look for the last pink bud.';
    announce(clue+' Hint again for one step.');
  }else{
    const i=state.at+directions[route[0]];
    board.children[i].classList.add('suggest');
    announce('Try '+route[0]+' onto '+labels[state.cells[i]].toLowerCase()+'.');
  }
};

function finishedChapter([from,to]){
  return beds.slice(from,to).every((_,i)=>record.best[i+from]);
}
function gardenScene(){
  const ranks=beds.map((_,i)=>!record.best[i]?0:record.best[i].length===target(i)?2:1);
  return landscape(ranks,record.dailyGold,record.night,{...record,stamps:chapters.map(finishedChapter)});
}
function glade(){
  const nextGift=gifts.find(([n])=>medals()<n);
  modal('Pip’s glade',`
    <p>${count()} flower${count()===1?"":"s"} · ${medals()} gold · ${record.dailyGold} daily star${record.dailyGold===1?"":"s"}</p>
    <div id="scene"></div>
    <p class="note" id="note" role="status"></p>
    <div class="climate"><button id="habitat"></button><button id="season"></button><button id="rain">Rain</button></div>
    <p>${nextGift?nextGift[1]+' at '+nextGift[0]+' gold. Match par on different beds.':'All five garden treasures found!'}</p>
    <p>${record.twins?'✓ Full pockets':'? Carry two compost'} · ${record.secret?'✓ Moonwalker':'? A perfect mushroom crossing'}</p>
    <div class="wardrobe"><span id="portrait">${art('S')}</span><button id="shell"></button><button id="light"></button></div>`,[['Back to trail']]);
  function paint(){
    document.body.dataset.shell=shells[record.shell];
    $('scene').innerHTML=gardenScene();
    $('note').textContent=fieldNote(chapters.map(finishedChapter),record.night,record.habitat);
    $('season').textContent=seasons[record.season];
    $('habitat').textContent=habitats[record.habitat];
    $('rain').setAttribute('aria-pressed',String(record.rain));
    $('rain').textContent=(record.season===3?'Snow':'Rain')+(record.rain?' ✓':'');
    $('shell').textContent='Shell · '+shells[record.shell];
    $('light').textContent=record.night?'Sunrise':'Dusk';
  }
  $('season').onclick=()=>{record.season=(record.season+1)%seasons.length;paint();save()};
  $('habitat').onclick=()=>{record.habitat=1-record.habitat;paint();save()};
  $('rain').onclick=()=>{record.rain=!record.rain;paint();save()};
  $('shell').onclick=()=>{record.shell=(record.shell+1)%shells.length;paint();save();sound('W')};
  $('light').onclick=()=>{record.night=!record.night;paint();save()};
  paint();
}
$('home').onclick=glade;
function journal(){
  const collected=chapters.filter(finishedChapter).length;
  const collection=chapters.map((range,i)=>art(['B','A','D','M','F'][i]).replace('<svg ',finishedChapter(range)?'<svg ':'<svg class="waiting" ')).join('');
  modal('Garden journal',`<div id="collection">${collection}</div>
    <p>${collected}/5 chapter stamps · Complete each chapter to fill your garden journal.</p><p>${count()}/40 beds · ${medals()} golden blooms · ${record.runs} clear${record.runs===1?"":"s"} · ${record.days} daily garden${record.days===1?"":"s"} · ${record.hints} hint session${record.hints===1?"":"s"}</p>
    <p>${count()?'First roots ✓':'First roots · Bloom one bed'} · ${medals()>=5?'Golden hand ✓':'Golden hand · Reach par on five beds'} · ${record.secret?'Moonwalker ✓':'Hidden · Follow the mushrooms'}</p>
    <p>${record.twins?'Full pockets ✓':'Hidden · Carry two compost'} · ${count()===beds.length?'Homecoming ✓':'Homecoming · Bloom all 40 beds'}</p>
    <p>✓ Complete · ★ Par. Choose any bed to practice.</p><div class="grid"></div>`,[['Back']]);
  beds.forEach((b,i)=>{
    const button=document.createElement('button'),best=record.best[i];
    const perfect=best?.length===target(i);
    if(i===current)button.setAttribute('aria-current','step');
    button.className=perfect?'perfect':best?'done':'';
    button.textContent=(i+1)+(perfect?'★':best?'✓':'');
    button.setAttribute('aria-label',(i+1)+' '+b.name+(perfect?', gold':best?', complete':', unplayed')+(best?', best '+best.length:'')+', par '+target(i));
    button.onclick=()=>{dialog.close();load(i);save()};
    dialog.querySelector('.grid').append(button);
  });
}
$('map').onclick=journal;
$('daily').onclick=()=>{
  if(current>=0)record.returnTo=current;
  load(-1);save();
};
$('skip').onclick=()=>{coaching=false;render();board.querySelector('.pip').focus()};
$('help').onclick=()=>modal('Pip’s field guide',items(Object.keys(guide))+
  '<p>Tap an outlined tile, swipe on the board or use arrow keys. Z undoes a step. Hint gives a clue, then a direction. Par is the fewest steps. You can use Undo and Hint and still earn gold.</p><p>The daily garden changes at midnight UTC on reload. Progress stays on this browser.</p>',
  [['Resume'],['Try tutorial',()=>{coaching=true;load(0);restart();announce('Pip: Move Pip right onto the purple weed for compost. Then feed the pink bud.',true)}]]);
function syncAudio(){
  $('audio').textContent=record.sound?'Sound on':'Sound off';
  $('audio').setAttribute('aria-pressed',String(record.sound));
}
$('audio').onclick=()=>{record.sound=!record.sound;if(record.sound)sound('W');else silence();syncAudio();save()};
document.addEventListener('keydown',e=>{
  if(dialog.open||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
  if(e.key==='Escape'&&!$('dismiss').hidden){$('dismiss').click();return}
  if(e.key==='z'||e.key==='Z')$('undo').click();
  const d=e.key.replace('Arrow','').toLowerCase();
  if(Object.hasOwn(directions,d)){e.preventDefault();move(d)}
});
let drag,suppressUntil=0;
board.onpointerdown=e=>{suppressUntil=0;drag=[e.clientX,e.clientY,e.pointerId]};
board.onpointercancel=()=>{drag=null};
board.onpointerup=e=>{
  if(!drag||drag[2]!==e.pointerId)return;
  const x=e.clientX-drag[0],y=e.clientY-drag[1];
  drag=null;
  if(Math.max(Math.abs(x),Math.abs(y))<22)return;
  suppressUntil=performance.now()+160;
  move(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'));
};
load(record.current);
if(notice)announce(notice);
$('save').textContent=readOnly?'Session only':'On this device';
performance.mark('retro-game-playable');

// Keep the device-only game's navigation lightweight. Never share tracking or save data.
document.getElementById('share').onclick=async event=>{
  const button=event.currentTarget;
  const url=document.querySelector('link[rel="canonical"]').href;
  try{
    if(navigator.share)return await navigator.share({title:document.title,url});
    await navigator.clipboard.writeText(url);
    button.textContent='Copied';
    setTimeout(()=>button.textContent='Share',1800);
  }catch(error){
    if(error.name!=='AbortError')window.prompt('Copy this garden link',url);
  }
};

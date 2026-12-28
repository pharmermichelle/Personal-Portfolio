window.createIdentity = (games,studio,cards) => {
  const $ = id => document.getElementById(id);
  const definitions = window.arcadeCatalog(games);
  let catalog=definitions;
  let {earned,rules} = window.arcadeEvidence([],[],[]);
  let key, prefs = {}, loaded=false, revision = 0, page = 0;
  const option = (select, text, value = text) => $(select).add(new Option(text,value));
  const node = (tag,text) => Object.assign(document.createElement(tag),{textContent:text});
  const steps = [
    ['Choose your hero','Choose Character in Avatar Studio to meet the cast. Preview any character before saving it.'],
    ['Dress for the quest','Use Outfits for free looks and Gear for account rewards.'],
    ['Collect your crests','Earn official badges in supported games. Sealed challenges await verification.'],
    ['Follow your progress','Your level comes from account XP. Open My Stats for game records and personal bests.'],
    ['Build a Trophy Room','Filter your collection, pick a title and feature up to six earned badges.'],
    ['Make a player card','Choose the details you want on your card. Sharing an image never publishes your profile.'],
    ['Keep control','Profiles are private by default. Public profiles are unavailable. Leaderboard participation is a separate choice.']
  ];
  let index = 0;
  function guide(step) {
    index = step;
    $('tour-count').textContent='FIELD GUIDE   /   '+(step+1)+' of '+steps.length;
    $('tour-heading').textContent=steps[step][0];
    $('tour-copy').textContent=steps[step][1];
    $('tour-back').disabled=!step;
    $('tour-next').textContent=step===steps.length-1?'Finish':'Next';
    if (!$('guide').open) $('guide').showModal();
    $('tour-heading').focus();
  }
  function persist(){
    try { if(key) localStorage.setItem(key,JSON.stringify(prefs)); }
    catch { $('vault-note').textContent='Storage unavailable. Choices last for this visit.'; }
  }
  function finish(){
    prefs.seen=true;
    persist();
    $('guide').close();
    ($('replay-guide').getClientRects().length?$('replay-guide'):$('hq-title')).focus({preventScroll:true});
  }
  $('tour-skip').onclick=finish;
  $('guide').oncancel=e=>{e.preventDefault();finish();};
  $('tour-back').onclick=()=>guide(index-1);
  $('tour-next').onclick=()=>index===steps.length-1?finish():guide(index+1);
  $('replay-guide').onclick=()=>guide(0);
  for(const field of ['category','rarity']){
    for(const value of new Set(catalog.map(b=>b[field]))) option('vault-'+field,value);
  }
  const owned=()=>catalog.filter(b=>earned.has(b.id)).sort((a,b)=>earned.get(b.id)-earned.get(a.id));
  const featured=()=>owned().filter(b=>prefs.pins?.includes(b.id)).slice(0,6);
  const reward=b=>b.title||rules.get(b.id)?.title;
  const titled=()=>owned().filter(reward);
  const title=()=>titled().find(b=>b.id===prefs.title);
  // Only account inventory can mark equipment owned. These associations
  // describe existing unlocks, including items that are themselves prerequisites.
  let inventoryIds=new Set();
  const links=new Map([
    ['acorn-complete',['shirt-acorn-ascent']],
    ['midnight-survivor',['midnight-spark-crown']],
    ['lemon-double-take',['lemon-beret']],
    ['cheese-ten-levels',['hat-cheese-wedge']],
    ['level-up',['level-shirt-05']],
    ['kit',['gear-rush-l05','gear-rush-l10','gear-rush-l15']],
    ['autumn',['event-thanksgiving-2026-hat']],
    ['secret-pearl',['cornhole-champion-shirt']]
  ]);
  const itemName=id=>window.RetroGearWearables?.get(id)?.title ||
    (id==='shirt-acorn-ascent'?'Squirrel Summit Tee':'Big Cheese Wedge Hat');
  const visible=b=>b.category!=='Hidden'||earned.has(b.id);
  const gameFor=b=>games.find(([,id])=>['debut-','return-','trial-','best-'].some(prefix=>prefix+id===b.id)
    ||(b.id==='acorn-complete'&&id==='acorn-ascent')||(b.id==='cheese-ten-levels'&&id==='cut-the-cheese'));
  function showMode(mode){
    $('vault-mode').value=mode;
    $('vault-category').value=$('vault-rarity').value='';
    page=0;render();$('vault-total').focus();
  }
  $('reward-trail').onclick=()=>showMode('rewards');
  function overview(){
    const recent=owned();
    $('vault-summary').textContent=earned.size+' of '+rules.size+' supported crests · '+titled().length+' titles';
    $('vault-meter').max=rules.size;
    $('vault-meter').value=earned.size;
    const history=$('vault-history');
    history.replaceChildren();
    for(const b of recent.slice(0,3)){
      const row=node('p',b.glyph+' '+b.name);
      row.append(node('small',new Date(earned.get(b.id)).toLocaleDateString()));
      history.append(row);
    }
    if(!recent.length)history.textContent=loaded?'Earn your first crest to start your history.':'Sign in to see your unlocks.';
    const next=catalog.filter(b=>visible(b)&&!earned.has(b.id)&&rules.has(b.id)&&b.id!=='autumn')
      .map(b=>({b,r:rules.get(b.id)})).filter(({r})=>r.count<r.target)
      .sort((a,b)=>b.r.count/b.r.target-a.r.count/a.r.target)[0];
    const goal=$('vault-next-goal');
    goal.replaceChildren();
    if(loaded&&next){
      const {b,r}=next;
      goal.textContent='Next up · '+b.name+' · '+r.count+' / '+r.target;
      const button=node('button','See goals');
      button.onclick=()=>showMode(r.count?'progress':'goals');
      goal.append(button);
    }
  }
  function gearPreview(b,badge){
    for(const id of links.get(b.id)||[]){
      const row=node('div','');
      row.className='vault-gear';
      const item=window.RetroGearWearables?.get(id);
      if(item){
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 180 244');
        svg.setAttribute('aria-hidden','true');
        svg.innerHTML=window.RetroGearWearables.artwork(id);
        row.append(svg);
      }else if(id==='shirt-acorn-ascent'){
        const img=new Image();
        img.alt='';img.loading='lazy';img.src='images/rewards/acorn-ascent-squirrel-tee.webp';
        row.append(img);
      }else row.append(node('span','🧀'));
      const state=!loaded?'Sign in to check':inventoryIds.has(id)?'Owned':'Locked';
      const requirement=b.id==='kit'?' · Room '+Number(id.slice(-2)):b.id==='autumn'?' · 2026 event ended':'';
      row.append(node('span',itemName(id)+' · '+state+requirement));
      badge.append(row);
    }
    if(links.has(b.id)){
      const link=node('a','View wardrobe');
      link.href='#wardrobe';
      badge.append(link);
    }
  }
  function celebrate(){
    if(!key||!loaded)return;
    const fresh=owned().filter(b=>!prefs.announced?.includes(b.id));
    if(!fresh.length)return;
    prefs.announced=owned().map(b=>b.id);
    persist();
    const b=fresh[0], view=node('button','View in Trophy Room');
    view.onclick=()=>{
      location.hash='trophy-room';
      showMode('recent');
      $('unlock-news').replaceChildren();
    };
    const heading=node('strong',b.glyph+' '+b.name+' · '+b.rarity);
    const dismiss=node('button','Dismiss');
    dismiss.onclick=()=>{$('unlock-news').replaceChildren();$('identity-title').focus();};
    const extra=reward(b)?' Title unlocked · '+reward(b)+'.':'';
    $('unlock-news').replaceChildren(heading,node('p',b.goal+extra+(fresh.length>1?' Plus '+(fresh.length-1)+' more crests.':'')),view,dismiss);
  }
  function showcase(){
    overview();
    const pins=featured();
    $('pins').replaceChildren(...pins.map(b=>node('span',b.glyph+' '+b.name)));
    if(!pins.length) $('pins').textContent='Choose up to six in the Trophy Room.';
    $('vault-title').replaceChildren();
    option('vault-title','Arcade Adventurer','');
    for(const b of titled()) option('vault-title',reward(b),b.id);
    $('vault-title').value=title()?.id||'';
    $('identity-title').textContent=title()?reward(title()):'Arcade Adventurer';
    cards.update({title:$('identity-title').textContent,badges:featured().length?featured():null});
  }
  $('vault-title').onchange=e=>{prefs.title=e.target.value;persist();showcase();};
  function render(){
    const list=$('trophies'), mode=$('vault-mode').value;
    const pool=mode==='recent'?owned():mode==='featured'?featured():catalog;
    const rows=pool.filter(b=>['category','rarity'].every(f=>!$('vault-'+f).value||$('vault-'+f).value===b[f])
      &&(mode!=='locked'||!earned.has(b.id))
      &&(mode!=='goals'||(b.id!=='autumn'&&visible(b)&&rules.has(b.id)&&!earned.has(b.id)))
      &&(mode!=='progress'||(visible(b)&&rules.get(b.id)?.count&&!earned.has(b.id)))
      &&(mode!=='rewards'||(visible(b)&&(links.has(b.id)||reward(b)))));
    if(mode==='progress'||mode==='goals')rows.sort((a,b)=>{
      const ratio=id=>rules.get(id).count/rules.get(id).target;
      return ratio(b.id)-ratio(a.id);
    });
    const size=8;
    page=Math.min(page,Math.max(0,Math.ceil(rows.length/size)-1));
    $('vault-total').textContent=earned.size+' / '+catalog.length+' collected · '+rows.length+' shown by filter';
    $('vault-page').textContent=(page+1)+' / '+Math.max(1,Math.ceil(rows.length/size));
    $('vault-prev').disabled=!page;
    $('vault-next').disabled=(page+1)*size>=rows.length;
    list.replaceChildren();
    if(!rows.length)list.append(node('p','No matching crests yet. Try another filter.'));
    for(const b of rows.slice(page*size,page*size+size)){
      const badge=document.createElement('article'), has=earned.has(b.id);
      badge.dataset.earned=has;
      badge.dataset.rarity=b.rarity;
      const crest=node('span',b.glyph);
      crest.className='crest';crest.setAttribute('aria-hidden','true');
      badge.append(crest,node('small',b.rarity+' · '+b.category),node('h3',b.name),node('p',b.goal));
      const rule=rules.get(b.id);
      if(!has && b.category==='Hidden'){
        badge.append(node('strong','Locked · Sealed challenge'));
        list.append(badge);continue;
      }
      if(rule)badge.append(node('p',rule.detail));
      if(rule?.participation)badge.append(node('small','Timed participation'));
      gearPreview(b,badge);
      if(reward(b))badge.append(node('p','Title · '+reward(b)));
      if(has){
        badge.append(node('strong','Earned · '+new Date(earned.get(b.id)).toLocaleDateString()));
      }else if(!rule){
        const reason=b.id==='display'?'Requires six server-issued badges.':
          b.category==='Leaderboard Milestones'?'No verified placement history.':
          b.category==='Personal Bests'?'No verified improvement history.':'No qualifying account receipt yet.';
        badge.append(node('strong','Not yet available · '+reason));
      }else if(!loaded){
        badge.append(node('strong','Locked · Requires account verification'));
      }else{
        const state=rule.count?'In progress':'Locked';
        badge.append(node('strong',state+(rule.target>1?' · '+rule.count+' / '+rule.target:'')));
        if(rule.target>1){
          const meter=document.createElement('progress');
          meter.max=rule.target;meter.value=rule.count;meter.style.maxWidth='100%';
          meter.setAttribute('aria-label',b.name);
          badge.append(meter);
        }
      }
      const game=gameFor(b);
      if(!has&&rule&&game){
        const play=node('a','Play '+game[0]);
        play.href=game[2];
        badge.append(play);
      }
      if(has){
        const pin=node('button','');
        function sync(){
          const on=featured().includes(b);
          pin.textContent=on?'Unfeature':'Feature';
          pin.setAttribute('aria-label',pin.textContent+' '+b.name);
          pin.setAttribute('aria-pressed',String(on));
        }
        sync();
        pin.onclick=()=>{
          const ids=featured().map(x=>x.id);
          if(!ids.includes(b.id)&&ids.length>=6){$('vault-note').textContent='Unfeature a badge to make room.';return;}
          prefs.pins=ids.includes(b.id)?ids.filter(id=>id!==b.id):ids.concat(b.id);
          persist();showcase();sync();
          if(mode==='featured'){render();$('vault-mode').focus();}
        };
        badge.append(pin);
      }
      list.append(badge);
    }
  }
  for(const id of ['vault-mode','vault-category','vault-rarity'])$(id).onchange=()=>{page=0;render();};
  for(const [id,delta] of [['vault-prev',-1],['vault-next',1]])$(id).onclick=()=>{
    page+=delta;render();$('vault-total').focus();
  };
  async function account(id){
    const version=++revision;
    $('guide').close();
    cards.reset();
    inventoryIds.clear();
    studio.restore([],()=>{});
    ({earned,rules}=window.arcadeEvidence([],[],[]));
    catalog=definitions;
    $('unlock-news').replaceChildren();
    key=null;prefs={};loaded=false;page=0;
    showcase();render();
    try{
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('arcade-identity:'+ (id||'guest')));
      if(version!==revision)return;
      key='arcade.cabinet.v1.'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      const saved=JSON.parse(localStorage.getItem(key)||'{}');
      prefs={announced:Array.isArray(saved.announced)?saved.announced:[],seen:saved.seen===true,pins:Array.isArray(saved.pins)?saved.pins:[],title:saved.title,look:saved.look,favorites:saved.favorites};
    }catch{ $('vault-note').textContent='Local preferences unavailable.'; }
    showcase();render();
    studio.restore(prefs.look,(look,favorites)=>{prefs.look=look;prefs.favorites=favorites;persist();},prefs.favorites);
    celebrate();
    if(!prefs.seen)guide(0);
  }
  function rewards(receipts,inventory,ledger){
    inventoryIds=new Set(inventory.map(i=>i.cosmetic_id));
    ({earned,rules}=window.arcadeEvidence(receipts,inventory,ledger));
    catalog=definitions.map(b=>{
      const rule=rules.get(b.id);
      if(rule?.participation&&b.id.startsWith('debut-'))
        return {...b,goal:'Earn your first signed-in participation credit in this game.'};
      return {...b,...rule?.reveal};
    });
    loaded=true;
    showcase();render();celebrate();
    return earned.size;
  }
  return {account,rewards};
};

window.createIdentity = (games,studio,cards) => {
  const $ = id => document.getElementById(id);
  const definitions = window.arcadeCatalog(games);
  let catalog=definitions;
  let {earned,rules} = window.arcadeEvidence([],[],[]);
  let key, prefs = {}, loaded=false, revision = 0, page = 0;
  const option = (select, text, value = text) => $(select).add(new Option(text,value));
  const node = (tag,text) => Object.assign(document.createElement(tag),{textContent:text});
  const steps = [
    ['Choose your hero','Meet the cast in Character Creator. Preview any character before saving it.'],
    ['Dress for the quest','Try a look in the wardrobe. Locked gear stays locked until your account earns it.'],
    ['Collect your crests','Earn official badges in supported games. Sealed challenges await verification.'],
    ['Follow your progress','Your level comes from account XP. Check Scores for recorded games and personal bests.'],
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
    $('replay-guide').focus({preventScroll:true});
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
  function celebrate(){
    if(!key||!loaded)return;
    const fresh=owned().filter(b=>!prefs.announced?.includes(b.id));
    if(!fresh.length)return;
    prefs.announced=owned().map(b=>b.id);
    persist();
    const b=fresh[0], view=node('button','View in Trophy Room');
    view.onclick=()=>{
      $('vault-mode').value='recent';
      $('vault-category').value=$('vault-rarity').value='';
      page=0;render();$('vault-total').focus();
      $('unlock-news').replaceChildren();
    };
    const heading=node('strong',b.glyph+' '+b.name+' · '+b.rarity);
    $('unlock-news').replaceChildren(heading,node('p',b.goal+(fresh.length>1?' Plus '+(fresh.length-1)+' more crests.':'')),view);
  }
  function showcase(){
    const pins=featured();
    $('pins').replaceChildren(...pins.map(b=>node('span',b.glyph+' '+b.name)));
    if(!pins.length) $('pins').textContent='Feature up to six earned crests here.';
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
      &&(mode!=='locked'||!earned.has(b.id)));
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
      if(reward(b))badge.append(node('p','Title · '+reward(b)));
      if(has){
        badge.append(node('strong','Earned · '+new Date(earned.get(b.id)).toLocaleDateString()));
      }else if(!rule){
        const reason=b.id==='arcade-explorer'?'Requires ten supported games.':
          b.id==='display'?'Requires six server-issued badges.':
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
    ({earned,rules}=window.arcadeEvidence(receipts,inventory,ledger));
    catalog=definitions.map(b=>({...b,...rules.get(b.id)?.reveal}));
    loaded=true;
    showcase();render();celebrate();
    return earned.size;
  }
  return {account,rewards};
};

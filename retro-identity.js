window.createIdentity = (games,studio,cards) => {
  const $ = id => document.getElementById(id);
  const catalog = window.arcadeCatalog(games);
  const earned = new Map();
  let key, prefs = {}, level, revision = 0, page = 0;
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
  const title=()=>owned().find(b=>b.id===prefs.title)?.title||'Arcade Adventurer';
  function showcase(){
    const pins=featured();
    $('pins').replaceChildren(...pins.map(b=>node('span',b.glyph+' '+b.name)));
    if(!pins.length) $('pins').textContent='Feature up to six earned crests here.';
    $('vault-title').replaceChildren();
    option('vault-title','Arcade Adventurer','');
    for(const b of owned()) option('vault-title',b.title,b.id);
    $('vault-title').value=owned().some(b=>b.id===prefs.title)?prefs.title:'';
    $('identity-title').textContent=title();
    cards.update({title:title(),badges:featured().length?featured():null});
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
      if(b.id==='level-up')badge.append(node('p',level?'Current account level: '+level+' / 5 target.':'Sign in to view your level.'));
      if(b.title)badge.append(node('p','Title · '+b.title));
      const time=earned.get(b.id);
      badge.append(node('strong',has?'Earned'+(time?' · '+new Date(time).toLocaleDateString():''):
        b.official?'Locked · Account badge':'Locked · Pending verification'));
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
    earned.clear();key=null;prefs={};level=null;page=0;
    showcase();render();
    try{
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('arcade-identity:'+ (id||'guest')));
      if(version!==revision)return;
      key='arcade.cabinet.v1.'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      const saved=JSON.parse(localStorage.getItem(key)||'{}');
      prefs={seen:saved.seen===true,pins:Array.isArray(saved.pins)?saved.pins:[],title:saved.title,look:saved.look};
    }catch{ $('vault-note').textContent='Local preferences unavailable.'; }
    showcase();render();
    studio.restore(prefs.look,look=>{prefs.look=look;persist();});
    if(!prefs.seen)guide(0);
  }
  function rewards(receipts,current){
    level=current;earned.clear();
    for(const b of catalog.filter(b=>b.official)){
      const row=receipts.find(r=>r.badge_id===b.id);
      if(row)earned.set(b.id,Date.parse(row.earned_at)||0);
    }
    showcase();render();
  }
  return {account,rewards};
};

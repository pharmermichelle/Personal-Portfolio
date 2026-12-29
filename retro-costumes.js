// Free profile-only layers. These IDs never enter the account inventory.
window.costumeStudio = refresh => {
  const {sets,slots,capsules}=window.retroWardrobe;
  const $=id=>document.getElementById(id);
  const styles=[...sets,...capsules.map(c=>[c.id,c.name])];
  const dye=$('costume-dye');
  dye.add(new Option('Original colors',''));
  const swatches=document.createElement('div');
  swatches.id='swatches';
  dye.parentElement.after(swatches);
  for(const [id,name,color,trim] of sets){
    dye.add(new Option(name,id));
    const swatch=document.createElement('button');
    swatch.type='button';
    swatch.title=name;
    swatch.setAttribute('aria-label',name+' palette');
    swatch.style.background='linear-gradient(135deg,'+color+' 65%,'+trim+' 65%)';
    swatch.onclick=()=>{dye.value=id;change();};
    swatches.append(swatch);
  }
  const paths={
    hood:'M41 46Q90-35 139 46L90 27Z',hat:'M27 43L65 30L84 5L124 10L99 18L120 30L151 43Z',
    helm:'M40 47Q47 4 90 10Q136 5 140 47L100 38L90 54L80 38Z',
    cap:'M42 37Q76-13 130 28L157 39H42Z',tricorn:'M25 16L66 29L90 8L114 29L155 16L131 44H49Z',
    ears:'M42 46L36 4L75 26H105L144 4L138 46Z',crown:'M43 40L36 10L68 25L90 4L111 25L144 10L137 40Z',
    cape:'M53 106L17 217L90 195L162 217L127 106Z',
    wings:'M90 153L5 74Q0 136 29 151L12 160L72 186H108L168 160L151 151Q180 136 175 74Z',
    jets:'M28 106H62V183L45 218L28 183ZM118 106H152V183L135 218L118 183Z',
    staff:'M140 213L145 112L134 98L150 80L164 99L153 112L148 213Z',
    wand:'M135 171L151 123L138 109L151 108L160 92L165 109L176 115L160 123L143 171Z',
    shield:'M121 138L148 126L174 138L169 173L148 192L126 173Z',
    stick:'M140 132H148L156 219L172 224L170 234L147 228Z',
    flag:'M140 179V77L176 88L146 106V179Z',
    fox:'M9 215L6 186L22 196L40 186L38 215L24 229Z',
    orb:'M5 206A18 18 0 1 0 41 206A18 18 0 1 0 5 206',
    bot:'M5 194H19V184H26V194H43V222H5Z',
    dragon:'M5 224L8 199L17 201L18 181L29 194L40 190L42 214L31 226Z'
  };
  const select=document.getElementById('costume-set');
  const parts=slots.map(label=>{
    const field=document.createElement('label'), input=document.createElement('select');
    field.append(label,input);
    document.getElementById('costume-parts').append(field);
    return input;
  });
  let save=()=>{}, saved=[], favorites=[], page=0;
  const choices=()=>[...parts.map(input=>input.value),dye.value];
  const normalize=values=>[...parts,dye].map((input,i)=>
    Array.isArray(values)&&Array.from(input.options).some(o=>o.value===values[i])?values[i]:'');
  const same=(a,b)=>a.every((v,i)=>v===b[i]);
  const full=id=>[...slots.map(()=>id),''];
  function change(){
    const look=choices();
    select.value=parts.every(input=>input.value===look[0])?look[0]:'mix';
    $('look-status').textContent=same(look,saved)?'Current look':'Preview · Save to keep this look';
    refresh();
  }
  function apply(values){
    [...parts,dye].forEach((input,i)=>input.value=values[i]);
    change();
  }
  for(const input of [select,...parts]){
    input.add(new Option('Original',''));
    for(const [id,name] of styles)input.add(new Option(name,id));
    input.onchange=change;
  }
  dye.onchange=change;
  select.add(new Option('Custom mix','mix'));
  select.lastChild.disabled=true;
  select.onchange=()=>apply(full(select.value));
  $('save-look').onclick=()=>{
    saved=choices();
    save(saved,favorites);
    $('look-status').textContent='Look selected for this browser';
  };
  $('revert-look').onclick=()=>apply(saved);
  $('favorite-look').onclick=()=>{
    const look=choices(), index=favorites.findIndex(f=>same(f,look));
    if(index>=0)favorites.splice(index,1);
    else if(favorites.length<6)favorites.push(look);
    else {
      $('look-status').textContent='Six favorites saved. Select a favorite and unstar it to make space.';
      return;
    }
    save(saved,favorites);
    refresh();
  };
  $('shuffle-look').onclick=()=>{
    const pick=()=>sets[Math.floor(Math.random()*sets.length)][0];
    apply([...slots.map(pick),pick()]);
  };
  const pages=Math.ceil(styles.length/4);
  $('previous-styles').onclick=()=>{page=(page+pages-1)%pages;refresh();};
  $('next-styles').onclick=()=>{page=(page+1)%pages;refresh();};
  function gallery(render){
    const look=choices();
    Array.from(swatches.children).forEach((button,i)=>{
      const active=dye.value===sets[i][0];
      button.setAttribute('aria-pressed',String(active));
      button.textContent=active?'✓':'';
    });
    const favorite=favorites.some(f=>same(f,look));
    $('favorite-look').setAttribute('aria-pressed',String(favorite));
    $('favorite-look').textContent=favorite?'♥ Unstar':'♡ Favorite';
    $('style-page').textContent='Free · '+(page+1)+' / '+pages;
    function tile(name,values){
      const button=document.createElement('button');
      button.type='button';
      button.innerHTML=render(values);
      button.append(name);
      button.setAttribute('aria-pressed',String(same(look,values)));
      button.onclick=()=>{apply(values);$('save-look').focus({preventScroll:true});};
      return button;
    }
    $('style-gallery').replaceChildren(...styles.slice(page*4,page*4+4).map(([id,name])=>tile(name,full(id))));
    $('favorite-styles').replaceChildren(...favorites.map((f,i)=>tile('Look '+(i+1),f)));
    if(!favorites.length)$('favorite-styles').textContent='Tap ♡ Favorite to pin your first mix.';
  }
  function restore(values,commit,pins){
    save=commit;
    page=0;
    saved=normalize(values);
    favorites=Array.isArray(pins)?pins.slice(0,6).filter(Array.isArray).map(normalize):[];
    apply(saved);
  }
  // Embed same-origin PNGs so exported SVG portraits remain self-contained.
  const images=new Map();
  function png(id,slot){
    const key=id+'-'+slot.toLowerCase();
    if(!images.has(key)){
      images.set(key,'');
      fetch('assets/wardrobe/'+key+'.png',{credentials:'omit',redirect:'error'})
        .then(async response=>{
          const file=await response.blob();
          if(!response.ok||file.type!=='image/png'||file.size>98304)throw Error();
          const reader=new FileReader();
          reader.onload=()=>{images.set(key,reader.result);refresh();};
          reader.readAsDataURL(file);
        }).catch(()=>{$('look-status').textContent='A style image is unavailable. Reload to retry.';});
    }
    return images.get(key)?'<image width="180" height="244" href="'+images.get(key)+'"/>':'';
  }
  function dress(svg,occupied,values=choices(),preview=false){
    let back='',front='';
    const blocked={Headwear:occupied.hat,Jacket:occupied.shirt,Trousers:occupied.pants,Frame:occupied.frame};
    const palette=sets.find(s=>s[0]===values[slots.length]);
    parts.forEach((input,i)=>{
      const slot=slots[i];
      if(!preview)input.disabled=!!blocked[slot];
      if(blocked[slot])return;
      const capsule=capsules.find(c=>c.id===values[i]);
      if(capsule){
        const layer=png(capsule.id,slot);
        if(i<2)back+=layer;else front+=layer;
        return;
      }
      const set=sets.find(s=>s[0]===values[i]);
      if(!set)return;
      const [id,,,,hat,cloak,prop,pet]=set;
      const [,,color,trim]=palette||set;
      const shape=k=>'<path d="'+paths[k]+'"/>';
      const layers=[
        '<rect x="4" y="4" width="172" height="236" rx="24" fill="#171431"/><circle cx="90" cy="100" r="76"/><path stroke="'+trim+'" d="M9 176H171M9 195H171M9 218H171M90 176L20 240M90 176L160 240"/>',
        shape(cloak),
        shape(hat)+'<circle cx="90" cy="29" r="7" fill="'+trim+'"/>',
        '<path d="M60 124L90 132L120 124L128 158L117 181H63L52 158Z"/><path fill="'+trim+'" d="'+
          (id==='knight'||id==='robot'?'M54 139L90 151L126 139L123 155L90 172L57 155Z':'M67 129L90 145L113 129L90 157Z')+'"/>',
        '<path d="M59 183H120V209H96L90 193L84 209H59Z"/><path stroke="'+trim+'" d="M62 202H81M98 202H117"/>',
        '<rect x="44" y="58" width="92" height="26" rx="12" fill-opacity=".38"/><path stroke="'+trim+'" d="M55 76L66 64M65 76L76 64"/>',
        shape(prop),shape(pet)+'<path stroke="#15112e" stroke-width="5" d="M16 205V211M30 205V211"/>',
        '<rect x="4" y="4" width="172" height="236" rx="16" fill="none" stroke="'+trim+'"/><path d="M8 26L24 8H8ZM172 218L156 236H172Z"/>'
      ];
      const layer='<g fill="'+color+'" stroke="#291943" stroke-width="3" stroke-linejoin="round">'+layers[i]+'</g>';
      if(i<2)back+=layer;else front+=layer;
    });
    return svg.replace('>','>'+back).replace('</svg>',front+'</svg>');
  }
  return {restore,dress,gallery};
};

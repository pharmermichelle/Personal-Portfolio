// Free profile-only layers. These IDs never enter the account inventory.
window.costumeStudio = refresh => {
  const sets = [
    ['ranger','Trail Ranger','#59c39e','#ffd695','hood','cape','staff','fox'],
    ['mage','Prism Mage','#906ee8','#8ffaff','hat','wings','wand','orb'],
    ['knight','Sun Knight','#e49b41','#fff3bc','helm','cape','shield','dragon'],
    ['arcade','Neon Racer','#e64596','#79ffff','cap','wings','stick','orb'],
    ['robot','Circuit Pilot','#567bd9','#8effaf','helm','jets','wand','bot'],
    ['orbit','Star Captain','#775baf','#ffda8a','helm','jets','flag','bot'],
    ['pirate','Coral Corsair','#cc5168','#ffe899','tricorn','cape','flag','fox'],
    ['rink','Ice Comet','#269eca','#e7fcff','cap','jets','stick','bot'],
    ['wild','Fox Scout','#d76b40','#fff1bf','ears','cape','staff','fox'],
    ['haunt','Moon Specter','#7252bc','#ccff7a','hood','wings','wand','dragon'],
    ['winter','Snow Festival','#357ab6','#efffff','hat','wings','flag','orb'],
    ['silly','Banana Baron','#f5bd35','#fffcb6','crown','cape','shield','dragon']
  ];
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
  const slots=['Backdrop','Cloak','Headwear','Jacket','Trousers','Visor','Prop','Companion','Frame'];
  const select=document.getElementById('costume-set');
  const parts=slots.map(label=>{
    const field=document.createElement('label'), input=document.createElement('select');
    field.append(label,input);
    document.getElementById('costume-parts').append(field);
    return input;
  });
  let save=()=>{};
  const choices=()=>parts.map(input=>input.value);
  const change=()=>{
    select.value=choices().every(id=>id===parts[0].value)?parts[0].value:'mix';
    save(choices());refresh();
  };
  for(const input of [select,...parts]){
    input.add(new Option('Original',''));
    for(const [id,name] of sets)input.add(new Option(name,id));
    input.onchange=change;
  }
  select.add(new Option('Custom mix','mix'));
  select.lastChild.disabled=true;
  select.onchange=()=>{parts.forEach(input=>input.value=select.value);change();};
  function restore(values,commit){
    save=commit;
    parts.forEach((input,i)=>input.value=sets.some(s=>s[0]===values?.[i])?values[i]:'');
    select.value=choices().every(id=>id===parts[0].value)?parts[0].value:'mix';
    refresh();
  }
  function dress(svg,occupied){
    let back='',front='';
    const blocked={Headwear:occupied.hat,Jacket:occupied.shirt,Trousers:occupied.pants,Frame:occupied.frame};
    parts.forEach((input,i)=>{
      input.disabled=!!blocked[slots[i]];
      const set=sets.find(s=>s[0]===input.value);
      if(!set||input.disabled)return;
      const [id,,color,trim,hat,cloak,prop,pet]=set;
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
  return {restore,dress};
};

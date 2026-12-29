// Render only selected fields. Never capture the page, account object or a profile URL.
window.cardPress = (games,portrait) => {
  const $=id=>document.getElementById(id);
  const canvas=$('card-art'),ctx=canvas.getContext('2d');
  const controls=$('card-options'),note=$('card-status');
  const options=['name','title','level','played','badges','best','year'];
  const names=new Map(games.map(([name,id])=>[id,name]));
  for(const [name,id] of games)$('card-favorite').add(new Option(name,id));
  let data={},version=0,file;
  function invalidate(){
    version++;file=null;
    canvas.hidden=true;
    canvas.removeAttribute('aria-label');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    $('card-save').disabled=$('card-share').disabled=true;
    note.textContent='Preview your selections before sharing.';
  }
  function update(changes){
    // Returning from a download refreshes game stats. Only a changed, selected
    // field should invalidate an already reviewed image.
    const dirty=Object.keys(changes).some(id=>$('card-'+id).checked&&
      JSON.stringify(data[id])!==JSON.stringify(changes[id]));
    Object.assign(data,changes);
    for(const field of options){
      const control=$('card-'+field);
      control.disabled=!data[field];
      if(control.disabled)control.checked=false;
    }
    if(dirty)invalidate();
  }
  function reset(){
    invalidate();data={};controls.reset();update({});
  }
  controls.onchange=invalidate;
  function line(text,x,y,size,color='#fff5da',width=920){
    ctx.fillStyle=color;ctx.textAlign='center';
    ctx.font='bold '+size+'px Georgia, serif';
    ctx.fillText(text,x,y,width);
  }
  async function print(){
    invalidate();
    const token=version;
    note.textContent="Drawing character…";
    const chosen=id=>$('card-'+id).checked&&data[id];
    const h=Number($('card-size').value);
    const name=chosen('name')||'Arcade Hero';
    const favorite=names.get($('card-favorite').value);
    const records=[chosen('level'),favorite&&'Favorite · '+favorite,chosen('played'),chosen('best'),chosen('year')].filter(Boolean);
    const badges=chosen('badges')||[];
    const title=chosen('title')||'';
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(portrait());
    try{
      await img.decode();
      if(token!==version)return;
      canvas.width=1080;canvas.height=h;
      const gold='#f7cf79',mint='#85f4e2';
      const bg=ctx.createLinearGradient(0,0,1080,h);
      const scene=$('card-scene').value;
      const colors=scene==='grove'?['#082334','#124648','#081f2e']:
        scene==='dusk'?['#321945','#943957','#24163e']:['#251549','#182043','#401946'];
      colors.forEach((color,i)=>bg.addColorStop([0,.55,1][i],color));
      ctx.fillStyle=bg;ctx.fillRect(0,0,1080,h);
      if(scene!=='vault'){
        ctx.save();
        ctx.fillStyle='#fff2be';
        ctx.beginPath();ctx.arc(915,146,48,0,Math.PI*2);ctx.fill();
        for(let i=1;i<=70;i++)ctx.fillRect(55+i*197%960,240+i*97%(h-310),3,3);
        ctx.fillStyle='#0b1338aa';
        for(let i=0;i<18;i++){
          const x=i*65;
          ctx.beginPath();ctx.moveTo(x-110,h);
          ctx.lineTo(x,h-120-i*173%230);ctx.lineTo(x+130,h);ctx.fill();
          if(scene==='grove'){
            for(let j=0;j<3;j++){
              ctx.beginPath();ctx.moveTo(x-48,h-150-j*38);
              ctx.lineTo(x,h-255-j*38);ctx.lineTo(x+48,h-150-j*38);ctx.fill();
            }
          }
        }
        ctx.restore();
      }
      ctx.strokeStyle=gold;
      for(const i of [24,38]){
        ctx.lineWidth=i===24?6:2;ctx.strokeRect(i,i,1080-i*2,h-i*2);
      }
      for(const x of [44,1036])for(const y of [44,h-44])line('✦',x,y+15,48,gold);
      line('✧   RETRO GAME HUB   ✧',540,99,34,mint);
      line(name,540,178,68,gold);
      line(title,540,229,38);
      const portraitHeight=h===1080?400:h===1920?780:585;
      const center=252+portraitHeight/2;
      const x=records.length&&h!==1920?300:540;
      const radius=Math.min(360,portraitHeight*.46);
      ctx.save();ctx.translate(x,center);ctx.strokeStyle='#ca9be8';
      for(let i=0;i<16;i++){
        ctx.rotate(Math.PI/8);ctx.beginPath();ctx.moveTo(0,-radius);ctx.lineTo(0,radius);ctx.stroke();
        ctx.beginPath();ctx.arc(0,-radius,6,0,Math.PI*2);ctx.fillStyle=gold;ctx.fill();
      }
      ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fillStyle='#301b50';ctx.fill();ctx.stroke();ctx.restore();
      const w=portraitHeight*180/244;
      ctx.drawImage(img,x-w/2,252,w,portraitHeight);
      const story=h===1920;
      records.forEach((text,i)=>{
        const px=story?540:774, py=story?1100+i*78:center+(i-(records.length-1)/2)*76;
        ctx.fillStyle='#100f2d';ctx.fillRect(px-(story?435:224),py-35,story?870:448,64);
        line(text,px,py+9,story?38:32,mint,story?820:420);
      });
      const bottom=story?1500:portraitHeight+306;
      if(badges.length){
        line('◆   HALL OF HONOR   ◆',540,bottom,32,gold);
        badges.forEach((b,i)=>line(b.glyph+'   '+b.name,badges.length===1?540:300+480*(i%2),
          bottom+63+Math.floor(i/2)*65,36,'#fff4df',435));
      }else line('✦     ✧     ✦',540,bottom+55,48,gold);
      line('michellew.io',540,h-75,32,mint);
      canvas.setAttribute('aria-label',[name,title,...records,...badges.map(b=>b.name),'Retro Game Hub · michellew.io'].filter(Boolean).join(', '));
      canvas.hidden=false;
      note.textContent='Preparing PNG…';
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(token!==version)return;
      if(!blob)throw Error();
      file=new File([blob],'arcade-hero.png',{type:'image/png'});
      $('card-save').disabled=$('card-share').disabled=false;
      note.textContent='Ready · 1080 × '+h+' PNG. Only the image is shared.';
    }catch{if(token===version)note.textContent='Card unavailable. Please try again.';}
  }
  function download(){
    if(!file)return;
    const link=document.createElement('a');
    link.download=file.name;link.href=URL.createObjectURL(file);link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  $('card-create').onclick=print;
  $('card-save').onclick=download;
  $('card-share').onclick=async()=>{
    if(!file)return;
    const token=version;
    try{
      if(navigator.share&&navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file]});return;
      }
    }catch(error){if(error.name==='AbortError'||token!==version)return;}
    note.textContent='Direct sharing unavailable. Downloading your PNG.';
    download();
  };
  reset();
  return {reset,update,invalidate};
};

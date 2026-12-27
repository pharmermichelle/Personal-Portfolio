// Run from the repository root. .nojekyll means Pages serves the committed files.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(file,'utf8');
const window={};
vm.runInNewContext(read('retro-game-catalog.js'),{window});
const outputs=build(window.RetroGameCatalog,read,fs.existsSync);
for(const [file,body] of Object.entries(outputs)){
  if(process.argv.includes('--check')){
    if(!fs.existsSync(file)||read(file)!==body)throw Error('Stale '+file+' — run node tools/gamehub/build.cjs');
  }else{
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,body);
  }
}

function build(games,read,exists){
  const site='https://michellew.io', outputs={}, selectors=new Map();
  const pages=[{id:'',title:'Retro Game Hub',href:'retro-game-hub.html',publicHref:'/gamehub/'},...games];
  function emit(file,body){
    const clean=body.replace(/[ \t]+$/gm,'').trimEnd()+'\n';
    if(outputs[file]&&outputs[file]!==clean)throw Error('Conflicting output '+file);
    outputs[file]=clean;
  }
  const seen=new Set();
  for(const g of games){
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(g.id)||seen.has(g.id)||g.publicHref!=='/gamehub/'+g.id+'/')throw Error('Check slug '+g.id);
    seen.add(g.id);
    const [,mode]=g.href.split('?game=');
    if(mode)selectors.set(mode,g.publicHref);
  }
  function classic(html,mode,title){
    // The route, not a tracking parameter, selects the game. Preserve every
    // other byte of the URL and reuse a single runtime across classic games.
    return html.replace('<html ',`<html data-classic="${mode}" `)
      .replace(/<title>.*?<\/title>/i,`<title>${title} · Hope &amp; Hotfixes</title>`)
      .replaceAll('new URLSearchParams(location.search).get("game")','document.documentElement.dataset.classic')
      .replace('link.getAttribute("href")==="?game="+initialMode','link.dataset.mode===initialMode')
      .replace(/href="\?game=([\w-]+)"/g,(_,key)=>{
        if(!selectors.has(key))throw Error('Unmapped classic '+key);
        return `data-mode="${key}" href="${selectors.get(key)}"`;
      })
      .replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>{
        emit('gamehub/classics.css',css);
        return '<link rel="stylesheet" href="/gamehub/classics.css">';
      })
      .replace(/<script>([\s\S]*?)<\/script>/g,(tag,js)=>{
        if(!js.includes('const gameIds='))return tag;
        // Dynamic imports resolve against the extracted script URL.
        emit('gamehub/classics.js',js.replaceAll('import("./','import("/minigame/retro-classics/'));
        return '<script src="/gamehub/classics.js"></script>';
      });
  }
  const escape=v=>v.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  for(const g of pages){
    const [file,mode]=g.href.split('?game=');
    const canonical=site+g.publicHref;
    let html=read(file);
    if(mode)html=classic(html,mode,escape(g.title));
    let base=`<base href="/${file}">`;
    if(!g.id)html=html.replace('href="#browse-heading"','href="/gamehub/#browse-heading"');
    // Local SVG <use> references must resolve against this document.
    if(g.id==='neon-dispatch'||g.id==='focus-garden'){
      base='';
      html=html.replace(/(src|href)="([\w.-]+\.(?:css|js|svg|mjs))"/g,`$1="/${file.slice(0,file.lastIndexOf('/')+1)}$2"`);
    }
    html=html.replaceAll('../../retro-game-hub.html','/gamehub/')
      .replace(/<link\b[^>]*rel="canonical"[^>]*>|<meta\b[^>]*(?:property="og:url"|name="twitter:url")[^>]*>/gi,'');
    const tags=[`<link rel="canonical" href="${canonical}">`,`<meta property="og:url" content="${canonical}">`,`<meta name="twitter:url" content="${canonical}">`];
    const image=html.match(/property="og:image" content="([^"]+)"/i)?.[1] ||
      site+'/'+(g.id==='survive-2026'?'images/survive-2026.jpg':g.img&&exists(g.img)&&!/\.svg$/i.test(g.img)?g.img:'images/retro-game-hub-social.jpg');
    if(image.startsWith(site+'/')&&!exists(image.slice(site.length+1)))throw Error('Missing social image '+image);
    const metadata={'og:type':'website','og:title':g.title,'twitter:title':g.title,'og:description':g.desc,'twitter:description':g.desc,'og:image':image,'twitter:image':image,'twitter:card':'summary_large_image'};
    for(const [key,value] of Object.entries(metadata)){
      if(value&&!html.includes('"'+key+'"'))tags.push(`<meta ${key.startsWith('og:')?'property':'name'}="${key}" content="${escape(value)}">`);
    }
    html=html.replace(/<head>/i,'<head>\n'+base).replace(/<\/head>/i,tags.join('\n')+'\n</head>');
    if(!html.includes('href="'+canonical+'"'))throw Error('Missing canonical '+file);
    emit(g.publicHref.slice(1)+'index.html',html);
  }
  const rows=pages.map(g=>site+'/'+g.href+','+site+g.publicHref+',routing');
  if(!seen.has('focus-garden'))rows.push(site+'/minigame/focus-garden/index.html,'+site+'/gamehub/focus-garden/,separate-launch');
  emit('docs/retro-game-hub/public-urls.csv','legacy,public,gate\n'+rows.join('\n'));
  return outputs;
}

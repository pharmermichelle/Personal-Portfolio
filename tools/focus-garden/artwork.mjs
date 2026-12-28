// Offline marketing exports. Run from the repository root with Playwright installed.
import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {art} from '../../minigame/focus-garden/art.mjs';
import {landscape} from '../../minigame/focus-garden/glade.mjs';

const media='minigame/focus-garden/media/';
const launch='docs/retro-game-hub/focus-garden/launch/';
const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM});
const page=await browser.newPage();
await page.route('**/*',route=>route.abort());
function badge(title,icon,base,ribbon){
  const sprout=art(icon).replace('<svg ', '<svg x="27" y="22" width="106" height="106" ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 170" role="img" aria-label="${title}">
  <path d="M43 87L24 161L50 150L67 166L83 102L96 166L113 150L139 161L117 87" fill="${ribbon}" stroke="#173b37" stroke-width="5"/>
  <circle cx="80" cy="76" r="71" fill="#ffda7d" stroke="#173b37" stroke-width="6"/>
  <circle cx="80" cy="76" r="60" fill="${base}" stroke="#173b37" stroke-width="3"/>
  ${sprout}
  <g fill="#fff3ae"><path d="M37 24L41 35L52 39L41 43L37 54L33 43L22 39L33 35Z"/>
  <path d="M117 91L121 102L132 106L121 110L117 121L113 110L102 106L113 102Z"/></g>
</svg>`;
}
const designs=[
 ['first-roots','First roots','B','#9ed7ba','#ee8661'],
 ['golden-hand','Golden hand','F','#30675d','#ffb63c'],
 ['full-pockets','Full pockets','W','#f4c47a','#cd96ee'],
 ['moonwalker','Moonwalker','M','#484279','#7788ed'],
 ['homecoming','Homecoming','S','#85d4e0','#fc786d']
];
const stamps=[];
for(const [id,...args] of designs){
  const svg=badge(...args);
  await writeFile(media+id+'.svg',svg+'\n');
  stamps.push(`<figure>${svg}<figcaption>${args[0]}</figcaption></figure>`);
}
const bg=landscape(Array.from({length:40},(_,i)=>i%3?1:2),12,true,{season:0,habitat:1,stamps:Array(5).fill(true)});
const css=`body{margin:0;background:#102c32;color:#fff6d7;font-family:"DejaVu Sans",sans-serif;overflow:hidden}
main{width:1200px;height:630px;position:relative;overflow:hidden}
.glade{position:absolute;width:100%;bottom:-60px;left:0}
.tint{position:absolute;inset:0;background:linear-gradient(90deg,#102c32 0%,#102c32eb 29%,#102c3280 52%,transparent 71%)}
.copy{position:absolute;top:94px;left:78px}
small{color:#ffda7a;font-weight:bold;letter-spacing:5px;font-size:23px}
h1{font:bold 144px/.9 "Liberation Serif",serif;letter-spacing:-7px;margin:34px 0;text-shadow:0 7px #09222d}
h1 span{color:#ffda7a}
p{font-weight:bold;font-size:31px}
.pip,.bloom{position:absolute;width:428px;right:98px;bottom:36px;filter:drop-shadow(0 8px 0 #0c232c66)}
.bloom{width:154px;right:22px;bottom:22px}
.strip{display:flex;align-items:center;justify-content:space-evenly;height:100vh}
figure{margin:0;width:175px;text-align:center;font-weight:bold;font-size:19px}
figcaption{margin-top:14px}
.portrait{width:1080px;height:1920px;background:linear-gradient(#102c32,#202552)}
.portrait .glade{bottom:-160px;width:2260px;left:-570px}
.portrait .tint{background:linear-gradient(#102c32 0%,#102c32f0 33%,transparent 68%)}
.portrait .copy{top:210px;left:95px}
.portrait h1{font-size:220px}
.portrait p{font-size:47px;max-width:880px}
.portrait .pip{width:720px;right:154px;bottom:236px}
.portrait .bloom{bottom:210px;width:256px;right:40px}`;
async function render(file,width,height,html){
  await page.setViewportSize({width,height});
  await page.setContent('<style>'+css+'</style>'+html);
  await page.screenshot({path:file,...(file.endsWith('.jpg')?{quality:93}:{})});
}
function card(scale=1,portrait=false){
  return `<main class="${portrait?'portrait':''}" style="transform-origin:0 0;transform:scale(${scale})">
  ${bg}<div class="tint"></div><div class="copy"><small>HOPE &amp; HOTFIXES</small><h1>Focus<br><span>Garden</span></h1>
  <p>${portrait?'Guide Pip through 40 puzzles. Grow a glade of your own.':'Every step grows a leaf.'}</p></div>
  <div class="pip">${art('S')}</div><div class="bloom">${art('F')}</div></main>`;
}
try{
  await render(media+'social.jpg',1200,630,card());
  await render(media+'thumbnail.png',600,315,card(.5));
  await render(launch+'story.jpg',1080,1920,card(1,true));
  await render(launch+'badges.png',1120,290,'<div class="strip">'+stamps.join('')+'</div>');
}finally{await browser.close()}

// Snapshot the actual small and full portrait renderers without starting Auth.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {layer,title} from './crown.mjs';

const source=readFileSync('retro-player-profile.js','utf8');
const portraits=source.slice(source.indexOf('const avatars = ['),source.indexOf('function outfitAvatarSVG'));
assert(portraits.includes('function avatarSVG')&&!portraits.includes('PROJECT_URL'));
const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM});
try{
  const page=await browser.newPage({viewport:{width:1170,height:580}});
  await page.route('**/*',route=>route.abort());
  await page.setContent(`<style>
    body{background:#19243e;color:#fff2c6;font:15px system-ui;text-align:center;margin:20px}
    main{display:grid;grid-template-columns:repeat(9,1fr);align-items:end}
    div{display:grid;justify-items:center;gap:10px}
    svg{max-width:100%}
    h1{font:34px Georgia;margin:12px}
  </style><h1>${title}</h1><p>Homecoming  ·  40 campaign beds  ·  Any move count</p><main></main>`);
  await page.addScriptTag({content:portraits+';window.models=avatars;window.draw=avatarSVG;'});
  await page.addScriptTag({path:'retro-player-avatar.js'});
  const result=await page.evaluate(({layer,title})=>{
    let checks=0;
    const widths=[[32,32],[36,36],[40,40],[44,44],[48,48],[52,52],[56,56],[70,73],[109,148],[162,220],[200,236],[265,316],[180,244]];
    for(const avatar of window.models){
      const col=document.createElement('div');
      col.textContent=avatar.name;
      document.querySelector('main').append(col);
      for(const [width,height] of widths){
        const source=height<=56?window.RetroHubAvatars.render(avatar.key):window.draw(avatar,height<=73?'small':undefined);
        const box=document.createElement('section');
        box.innerHTML=source.replace('</svg>',layer+'</svg>');
        const svg=box.firstElementChild,hat=svg.lastElementChild;
        svg.setAttribute('width',width);
        svg.setAttribute('height',height);
        box.setAttribute('role','img');
        box.setAttribute('aria-label',avatar.name+' wearing '+title);
        document.body.append(box);
        const a=svg.getBoundingClientRect(),b=hat.getBoundingClientRect();
        // Zorp Scout's upper eye begins at y=37. At 32px this leaves 4.85px for the hat.
        const eye=new DOMPoint(90,37).matrixTransform(svg.getScreenCTM());
        if(b.bottom>=eye.y||b.top<a.top||b.bottom>a.bottom||b.left<a.left||b.right>a.right||b.width<10||b.height<4)
          throw Error(avatar.name+' failed crown fit at '+width+' × '+height);
        checks++;
        if([40,48,56,73,148].includes(height))col.append(box);
        else box.remove();
      }
    }
    return checks;
  },{layer,title});
  assert.equal(result,117);
  console.log(result,'isolated avatar fits');
  await page.locator('body').screenshot({path:process.argv[2]||'crown-check.png'});
}finally{await browser.close()}

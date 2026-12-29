import {layer} from './crown.mjs';
// Private campaign artwork and unregistered wardrobe concept.
import {chromium} from '@playwright/test';
import {art} from '../../minigame/focus-garden/art.mjs';
import {landscape} from '../../minigame/focus-garden/glade.mjs';
const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM});
try{
  const page=await browser.newPage({viewport:{width:1080,height:1080}});
  await page.route('**/*',route=>route.abort());
  const output='docs/retro-game-hub/focus-garden/launch/';
  const scene=landscape(Array.from({length:40},(_,i)=>i%4?1:2),7,true,{habitat:1,stamps:[true,true]});
  await page.setContent(`<style>
  body{margin:0;background:#202450;color:#fffbdd;text-align:center;font:bold 32px system-ui}
  header{margin-top:68px;color:#abebc5;letter-spacing:8px}
  h1{font:900 129px/1 Georgia;margin:42px auto 24px;letter-spacing:-6px}
  h2{font:italic bold 78px Georgia;margin:0;color:#ffd16c}
  .glade{position:absolute;bottom:0;left:0;width:100%}
  .pip{width:468px;position:absolute;bottom:55px;left:290px;filter:drop-shadow(0 12px 0 #11293455)}
  footer{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#153c32;padding:14px 42px;border-radius:50px}
  </style><header>HOPE &amp; HOTFIXES</header><h1>Focus Garden</h1><h2>Grow Your Goal</h2>${scene}<div class="pip">${art('S')}</div><footer>40 puzzles · One little snail</footer>`);
  await page.screenshot({path:output+'grow-your-goal.jpg',quality:94});
  await page.setViewportSize({width:640,height:360});
  await page.setContent(`<body style="margin:0"><svg viewBox="0 0 320 180">
  <rect width="320" height="180" fill="#203347"/>
  <svg x="0" y="0" width="320" height="130" viewBox="0 -20 180 86">${layer}</svg><text x="160" y="152" fill="#ffe9b5" font-family="Georgia" font-size="17" text-anchor="middle">Golden Sunflower Crown</text></svg>`);
  await page.screenshot({path:output+'crown-concept.png'});
}finally{await browser.close()}

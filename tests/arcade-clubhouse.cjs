// Run from repo root. Intercept every request, including auth, analytics and game launches.
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const origin='http://localhost';
const floor=origin+'/arcade-floor.html';
const games=JSON.parse(fs.readFileSync('arcade-floor.js','utf8').match(/const GAMES=(\[[\s\S]*?\]);/)[1]);

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM||'/usr/bin/chromium'});
 try{
  const p=await browser.newPage({hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(3500);
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),file=u.pathname.slice(1);
   if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('supabase-js'))return r.fulfill({path:'tests/browser/supabase-mock.js'});
   if(u.origin!==origin||file.includes('analytics'))return r.abort();
   if(file.startsWith('minigame/')&&r.request().isNavigationRequest())return r.fulfill({body:'Game',contentType:'text/html'});
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort();
  });
  // Drive just the room loop with deterministic frames. Keep browser input and dialogs native.
  await p.addInitScript(()=>{
   let next,now=performance.now();
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn.name==='step'?(next=fn,1):raf(fn);
   window.framesForWalk=n=>{while(n--)next(now+=40);};
  });
  const frames=(n=240)=>p.evaluate(n=>window.framesForWalk(n),n);
  const dialog=p.locator('#preview');
  const cabinets=p.locator('.arcade-cabinet');
  assert.equal(new Set(games.map(g=>g.href)).size,19);
  for(const g of games)assert(fs.existsSync(g.href),g.href);
  for(const [width,height] of [[320,740],[390,844],[1440,900]]){
   await p.setViewportSize({width,height});
   await p.goto(floor);
   assert.equal(await cabinets.count(),games.length);
   assert.equal(await p.textContent('#cabinet-count'),String(games.length));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    [...document.querySelectorAll('.dock button')].every(b=>b.offsetHeight>=44)));
   for(const id of ['friends','emotes']){
    await p.tap('#'+id);
    await p.tap('#privacy [data-close]');
   }
   await cabinets.nth(3).tap();
   await frames(4);
   assert(await dialog.isHidden());
   await p.tap('#cancel-walk');
   await frames();
   assert(await dialog.isHidden());
   await cabinets.nth(3).tap();
   await p.keyboard.down('w');
   await frames(3);
   await p.keyboard.up('w');
   await frames();
   assert(await dialog.isHidden());
   await p.tap('#games');
   await p.locator('#game-list button').first().tap();
   await p.keyboard.press('Escape');
   await frames();
   assert(await dialog.isHidden());
   await p.tap('#in');
   assert.equal(await p.textContent('#fit'),'120%');
   await p.tap('#fit');
   await cabinets.nth(3).tap();
   await frames(3);
   await cabinets.nth(2).tap();
   await frames();
   assert(await dialog.isVisible());
   assert.equal(await p.textContent('#game-title'),games[2].name);
   assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().right<=innerWidth));
   await p.tap('#preview [data-close]');
   console.log('PASS',width,'reflow, solo, tap, zoom, cancel, retarget and back');
  }
  for(const [i,g] of games.entries()){
   await cabinets.nth(i).press('Enter');
   await frames();
   assert(await dialog.isVisible(),g.name);
   assert.equal(await p.textContent('#game-title'),g.name);
   assert.equal(await p.textContent('#game-description'),g.desc);
   await p.locator('#game-image').evaluate(img=>img.decode());
   assert.equal(p.url(),floor);
   await p.keyboard.press('Escape');
  }
  for(const seat of await p.locator('.lounge-seat').all()){
   await seat.press('Enter');
   await frames();
   assert(await p.isVisible('#stand-button'),await seat.getAttribute('aria-label'));
   await p.locator('#stand-button').press('Enter');
  }
  console.log('PASS lounge routing and standing');
  await p.locator('#games').press('Enter');
  await p.locator('#game-list button').first().press('Enter');
  await frames();
  await p.locator('#play-button').press('Enter');
  await p.waitForURL(origin+'/'+games[0].href);
  assert.deepEqual(errors,[]);
  console.log('PASS all 19 walks, keyboard previews, artwork and explicit launch');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

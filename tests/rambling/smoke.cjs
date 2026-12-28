// Run from the repository root with node tests/rambling/smoke.cjs.
const {chromium,expect}=require('@playwright/test');
const http=require('node:http'),fs=require('node:fs'),assert=require('node:assert/strict');
const types={html:'text/html',js:'application/javascript',css:'text/css',png:'image/png',webmanifest:'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const path=req.url==='/rambling/'?'rambling/index.html':req.url.slice(1);
  if(!/^rambling\/[\w.-]+$/.test(path)||!fs.existsSync(path)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',types[path.split('.').pop()]);
  fs.createReadStream(path).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 const url='http://127.0.0.1:'+server.address().port+'/rambling/';
 const browser=await chromium.launch({executablePath:process.env.RETRO_TEST_CHROMIUM});
 try{
  const page=await browser.newPage({viewport:{width:390,height:810}});
  const errors=[];
  page.on('request',req=>{if(!req.url().startsWith(url)&&!req.url().startsWith('blob:'))errors.push(req.url())});
  page.on('pageerror',err=>{errors.push(err);console.error(err)});
  page.on('dialog',dialog=>dialog.accept());
  page.setDefaultTimeout(6000);
  const rows=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rambling.entries.v1')));
  const click=id=>page.locator('#'+id).click();
  const nav=name=>page.locator('[data-view="'+name+'View"]').click();
  await page.goto(url);
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  assert.deepEqual(await page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).map(r=>r.scope)),[url]);
  await page.context().setOffline(true);
  await page.reload();
  await click('newEntryBtn');
  await page.fill('#titleInput','An evening by the sea');
  await page.fill('#bodyInput','The tide went out just before sunset. We followed the sandpipers all the way to the lighthouse.');
  await click('favoriteBtn');
  await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:async({text})=>window.shared=text}));
  await click('moreBtn');await click('shareBtn');
  assert.match(await page.evaluate(()=>window.shared),/sandpipers/);
  await expect.poll(async()=>(await rows())[0]?.body).toContain('sandpipers');
  await page.goBack();
  await expect(page.locator('#libraryView')).toBeVisible();
  await click('templatesBtn');
  await page.locator('#templateGrid button').first().click();
  await page.locator('#guidedForm textarea').first().fill('A walk before breakfast');
  await click('guidedDoneBtn');
  await nav('library');
  await page.fill('#searchInput','breakfast');
  await expect(page.locator('#entryList .entry-card')).toHaveCount(1);
  await page.fill('#searchInput','');
  await nav('lookBack');
  await page.click('[data-look="favorite"]');
  await expect(page.locator('#lookBackResult')).toContainText('evening');
  await nav('library');
  if(process.env.RAMBLING_CAPTURE){
    await page.setViewportSize({width:1100,height:770});
    await page.screenshot({path:'images/productivity/rambling.jpg',quality:90});
  }
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:800});
    for(const view of ['templates','lookBack','prompts','settings','library']){
      await nav(view);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),view+' '+width);
    }
  }
  await page.setViewportSize({width:320,height:720});
  await nav('settings');
  await page.locator('#settingsView .rambling-select-button').press('Enter');
  await page.getByRole('button',{name:/Extra large/}).click();
  await nav('library');
  await click('newSketchBtn');
  await page.fill('#sketchTitle','Waves');
  const canvas=page.locator('#sketchCanvas');
  await canvas.scrollIntoViewIfNeeded();
  const {x,y}=await canvas.boundingBox();
  await page.mouse.move(x+20,y+20);await page.mouse.down();await page.mouse.move(x+90,y+80,{steps:5});await page.mouse.up();
  await click('sketchDoneBtn');
  await click('themeBtn');
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/dark/);
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--editor-size')),'23px');
  const before=await rows();
  assert.equal(before.length,3);
  assert(before.find(e=>e.type==='Sketch').sketchData.startsWith('data:image/'));
  await nav('settings');
  const download=page.waitForEvent('download');
  await click('exportBtn');
  const file=await (await download).path();
  assert.deepEqual(JSON.parse(fs.readFileSync(file)).entries,before);
  await nav('library');
  await page.getByText('Waves',{exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('canvas').getContext('2d').getImageData(55,50,1,1).data[0]<200);
  await click('deleteSketch');
  assert.equal((await rows()).length,2);
  await nav('settings');
  await click('importBtn');
  await page.fill('#importText','{"entries":[{}]}');
  await click('confirmImportBtn');
  assert.equal((await rows()).length,2);
  await page.setInputFiles('#backupFile',file);
  await click('confirmImportBtn');
  await expect(page.locator('#importDialog')).toBeHidden();
  assert.deepEqual(await rows(),before);
  await nav('prompts');await click('writePromptBtn');
  assert((await page.inputValue('#bodyInput')).trim());
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError')}});
  await page.fill('#bodyInput','Offline changes');
  await expect(page.locator('#saveState')).toHaveText('Not saved');
  await expect(page.locator('#storageError')).toBeVisible();
  assert.deepEqual(errors,[]);
  console.log('PASS offline, scope, writing, autosave, back, guided fields, favorites, look back, search, layout, sketch, theme, deletion, backup, restore, prompt, quota');
 }finally{await browser.close();server.close()}
});

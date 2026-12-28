const {test,expect}=require('./fixtures');
const {execFileSync}=require('node:child_process');
const window={};
require('node:vm').runInNewContext(require('node:fs').readFileSync('retro-game-catalog.js','utf8'),{window});
const games=window.RetroGameCatalog;

test('static aliases match sources, clean library and manifest identity',async({page,baseURL})=>{
  execFileSync(process.execPath,['tools/gamehub/build.cjs','--check']);
  await page.goto('/gamehub/?utm_source=facebook#browse-heading');
  await page.reload();
  const links=page.locator('#gallery .game-tile-link');
  await expect(links).toHaveCount(games.length);
  const targets=await links.evaluateAll(nodes=>nodes.map(n=>n.href));
  for(const game of games)expect(targets).toContain(baseURL+game.publicHref);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://michellew.io/gamehub/');
  const manifest=await (await page.request.get('/arcade-app/manifest.webmanifest')).json();
  expect(manifest.id).toBe('/retro-game-hub.html');
  expect(manifest.scope).toBe('/gamehub/');
  for(const shortcut of manifest.shortcuts)expect(shortcut.url.startsWith(manifest.scope)).toBe(true);
  expect(manifest.start_url).toBe('/gamehub/');
});

for(const game of games){
  test('legacy, clean navigation and refresh for '+game.id,async({page,baseURL,isMobile})=>{
    // Full matrix once plus a touch sample of both standalone and shared engines.
    test.skip(isMobile&&!['focus-garden','survive-2026','2048','neon-dispatch'].includes(game.id));
    test.setTimeout(60000);
    const failures=[];
    page.on('response',r=>{
      if(r.url().startsWith(baseURL+'/')&&r.status()>=400&&['script','stylesheet','document'].includes(r.request().resourceType()))failures.push(r.url());
    });
    const expected=baseURL+game.publicHref;
    for(const legacy of [true,false]){
      const path=legacy?'/'+game.href:game.publicHref;
      const url=baseURL+path+(path.includes('?')?'&':'?')+'utm_source=facebook&probe=a%2Bb&probe=c#bookmark';
      for(const reload of legacy?[false]:[false,true]){
        const response=reload?await page.reload():await page.goto(url);
        expect(response.status()).toBe(200);
        expect(page.url()).toBe(url);
        if(game.id==='focus-garden'){
          await expect(page.locator('#arcade-link')).toHaveJSProperty('href',baseURL+(legacy?'/retro-game-hub.html':'/gamehub/'));
          await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.shared=data.url}}));
          await page.locator('#share').click();
          expect(await page.evaluate(()=>window.shared)).toBe('https://michellew.io/gamehub/focus-garden/');
        }else{
        const header=page.locator('#retro-arcade-header');
        await expect(header).toBeVisible();
        await expect(header.locator('#share-link')).toHaveValue(expected);
        await expect(header.locator('#arcade-link')).toHaveAttribute('href',baseURL+(legacy?'/retro-game-hub.html':'/gamehub/'));
        }
        if(game.href.includes('?game='))await expect(page.locator('h1#title')).toHaveText(game.title);
        if(!legacy){
          for(const selector of ['link[rel=canonical]','meta[property="og:url"]','meta[name="twitter:url"]'])
            await expect(page.locator(selector)).toHaveAttribute(selector.startsWith('link')?'href':'content','https://michellew.io'+game.publicHref);
          const image=await page.locator('meta[property="og:image"]').getAttribute('content');
          expect(new URL(image).origin).toBe('https://michellew.io');
          expect((await page.request.get(new URL(image).pathname)).ok()).toBeTruthy();
        }
      }
    }
    expect(failures).toEqual([]);
  });
}

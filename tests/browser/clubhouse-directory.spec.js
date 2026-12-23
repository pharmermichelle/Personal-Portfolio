const {test,expect}=require('./fixtures');
const floor='/arcade-floor.html';

test('clubhouse directory fits, filters, shares favorites and returns from a game',async({page,baseURL,isMobile})=>{
  test.setTimeout(60000);
  await page.goto(floor);
  const menu=page.locator('#games');
  await expect(menu).toContainText('38');
  await menu.click();
  const cards=page.locator('#game-list [data-game]');
  await expect(cards).toHaveCount(38);
  const games=await page.evaluate(()=>window.RetroGameCatalog);
  expect(new Set(games.map(g=>g.href)).size).toBe(38);
  expect(await cards.evaluateAll(nodes=>nodes.map(el=>el.dataset.game).sort())).toEqual(games.map(g=>g.id).sort());
  const daily=await page.evaluate(()=>RetroDailySpotlight.pick(RetroGameCatalog).game.title);
  await expect(page.locator('#daily-pick')).toContainText(daily);
  for(const [width,height] of isMobile?[[320,740],[390,844],[430,932]]:[[1440,900]]){
    await page.setViewportSize({width,height});
    await expect(page.locator('.directory-ad')).toBeVisible();
    expect(await page.locator('#catalog').evaluate(el=>{
      const ad=el.querySelector('aside'),rect=ad.getBoundingClientRect();
      return el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth &&
        getComputedStyle(ad).pointerEvents==='none' && !document.querySelector('ins.adsbygoogle') &&
        [...el.querySelectorAll('button:not([hidden]),input,select,a')].every(item=>{
          const b=item.getBoundingClientRect();
          return b.height>=44 && b.left>=0 && b.right<=innerWidth &&
            (innerWidth>850?b.right+24<=rect.left||!item.closest('.directory-results'):b.bottom+24<=rect.top);
        });
    })).toBe(true);
  }
  const view=page.locator('#game-view');
  await view.selectOption('cabinets');
  await expect(cards).toHaveCount(19);
  await page.locator('#clear-filters').click();
  await page.locator('#game-genre').selectOption('memory');
  await page.locator('#game-device').selectOption('mobile');
  await page.locator('#find-game').fill('sIMOn');
  await expect(cards).toHaveCount(1);
  await page.locator('[data-star="simon-says"]').click();
  await page.locator('#clear-filters').click();
  await view.selectOption('favorites');
  await expect(cards).toHaveCount(1);
  await cards.click();
  await expect(page.locator('#game-title')).toHaveText('Simon Says');
  await page.locator('#preview [data-close]').click();
  await view.selectOption('recent');
  await expect(cards).toHaveCount(0);
  await view.selectOption('favorites');
  await cards.click();
  await page.locator('#play-button').click();
  await expect(page).toHaveURL(baseURL+'/minigame/retro-classics/index.html?game=simon');
  await page.locator('#arcade-link').click();
  await expect(page).toHaveURL(baseURL+floor);
  await menu.click();
  await view.selectOption('recent');
  await expect(cards).toHaveText(/Simon Says/);
  await page.locator('#catalog [data-close]').click();
  await page.locator('.club-menu summary').click();
  for(const [name,href] of [['Player HQ','retro-player-profile.html'],['Trophy Room','retro-player-profile.html#trophy-room'],['Leaderboards','retro-leaderboards.html']]){
    await expect(page.getByRole('link',{name,exact:true})).toHaveJSProperty('href',baseURL+'/'+href);
  }
  await page.getByRole('button',{name:'Settings'}).click();
  await page.locator('#forget-games').click();
  await page.locator('#club-settings [data-close]').click();
  await page.locator('.club-menu summary').click();
  await page.getByRole('link',{name:'Traditional library'}).click();
  await expect(page.locator('#daily-spotlight-title')).toHaveText(daily);
  await page.locator('[data-library-view="favorites"]').click();
  await expect(page.locator('#gallery .game-tile-link')).toHaveCount(1);
  await page.locator('[data-library-view="recent"]').click();
  await expect(page.locator('#gallery .game-tile-link')).toHaveCount(0);
});

test('all directory-only previews launch the exact catalog URL',async({page,baseURL})=>{
  test.setTimeout(60000);
  await page.goto(floor);
  await page.locator('#games').click();
  // A 204 leaves the document in place while still exercising the real Play Now handler.
  await page.route('**/minigame/**',route=>route.fulfill({status:204}));
  const games=await page.evaluate(()=>RetroGameCatalog.filter(g=>
    document.querySelector('[data-game="'+g.id+'"] small').textContent==='Preview game'));
  expect(games).toHaveLength(19);
  for(const game of games){
    await page.locator('[data-game="'+game.id+'"]').click();
    await expect(page.locator('#game-title')).toHaveText(game.title);
    const response=page.waitForResponse(r=>r.request().isNavigationRequest());
    await page.locator('#play-button').click({noWaitAfter:true});
    expect((await response).url()).toBe(baseURL+'/'+game.href);
    await page.locator('#preview [data-close]').click();
  }
});

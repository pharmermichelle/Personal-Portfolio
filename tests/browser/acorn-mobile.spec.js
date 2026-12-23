const {test,expect}=require('./fixtures');
const route='/minigame/acorn-ascent/';
const piece=n=>'.piece-tile[data-shape-id="'+(n-1)+'"]';

test('Acorn tutorial, branch clear, save, help and restart',async({page,isMobile})=>{
  if(isMobile)await page.setViewportSize({width:390,height:844});
  await page.goto(route);
  const board=page.locator('#gameCanvas');
  const activate=selector=>isMobile?page.locator(selector).tap():page.locator(selector).click();
  await expect(page.locator('#lesson')).toBeVisible();
  for(let i=1;i<=3;i++){
    await expect(page.locator('#lesson-text')).toContainText(i+' / 3');
    await activate('#lesson-next');
  }
  await expect(page.locator('#lesson')).toBeHidden();
  await expect(page.locator('#pieces-panel button').first()).toBeFocused();
  if(isMobile){
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await expect(page.locator('#pieces-panel')).toBeInViewport({ratio:1});
  }
  await expect(page.getByRole('link',{name:'Arcade Hub'})).toBeVisible();
  await activate('#help-btn');
  await expect(page.getByRole('dialog')).toContainText('Rotate');
  await page.keyboard.press('Escape');
  await expect(page.locator('#help-btn')).toBeFocused();
  async function place(n,row,col){
    const tile=page.locator(piece(n));
    const width=await board.evaluate(b=>b.clientWidth);
    const position={x:width*(col+.5)/3,y:width*(row+.5)/3};
    if(isMobile){
      await tile.tap();
      await board.tap({position});
    }else await tile.dragTo(board,{targetPosition:position});
  }
  await place(1,1,0);
  await expect(page.locator('#pieces-count')).toHaveText('1 / 3');
  await activate('#undo-btn');
  await expect(page.locator('#pieces-count')).toHaveText('0 / 3');
  await place(1,1,0);
  await activate('#restart-button');
  await activate('#resume-btn');
  await expect(page.locator('#pieces-count')).toHaveText('1 / 3');
  await activate('#restart-button');
  await activate('#confirm-restart');
  await expect(page.locator('#pieces-count')).toHaveText('0 / 3');
  await place(1,1,0);
  await place(2,0,1);
  await place(3,2,1);
  await expect(page.locator('#level')).toHaveText('2');
  await page.reload();
  await expect(page.locator('#lesson')).toBeHidden();
  await expect(page.locator('#level')).toHaveText('2');
  await expect(page.locator('#acorns')).toHaveText('1');
});

test('Acorn keyboard placement, paused hint and rotation',async({page})=>{
  await page.clock.install();
  await page.goto(route);
  await page.locator('#lesson-skip').press('Enter');
  const key=k=>page.keyboard.press(k);
  await page.locator(piece(1)).press('Enter');
  await expect(page.locator('#gameCanvas')).toBeFocused();
  await key('ArrowDown');
  await key('Enter');
  await expect(page.locator('#pieces-count')).toHaveText('1 / 3');
  await key('Enter');
  await key('Escape');
  await expect(page.locator('#pieces-count')).toHaveText('1 / 3');
  await page.locator('#hint-btn').click();
  await page.locator('#pause-btn').click();
  await key('r');
  await page.clock.fastForward(5000);
  expect(await page.evaluate(()=>Boolean(hintTarget))).toBe(true);
  await key('p');
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.clock.fastForward(4300);
  expect(await page.evaluate(()=>Boolean(hintTarget))).toBe(false);
  await page.locator('#hint-ad-btn').click();
  await expect(page.locator('#game-message')).toContainText('extra hint is free');
  await page.locator('#restart-button').click();
  await page.locator('#confirm-restart').click();
  await expect(page.locator('#hint-btn')).toBeDisabled();
  await page.evaluate(()=>applyAcornSave({level:2,acorns:2,complete:false}));
  await page.locator(piece(1)).press('Enter');
  const blocks=await page.evaluate(()=>rotateBlocks(selection.blocks));
  await key('r');
  expect(await page.evaluate(()=>selection.blocks)).toEqual(blocks);
});

test('Acorn final branch controls fit narrow, landscape and enlarged views',async({page,isMobile})=>{
  await page.goto(route);
  await page.locator('#lesson-skip').click();
  await page.evaluate(()=>applyAcornSave({level:9,acorns:9,complete:false}));
  await expect(page.locator('.piece-tile')).toHaveCount(9);
  for(const [width,height] of isMobile?[[320,700],[360,800],[390,844],[844,390]]:[[1280,900]]){
    await page.setViewportSize({width,height});
    for(const size of [100,200]){
      const issues=await page.evaluate(size=>{
        document.documentElement.style.fontSize=size+'%';
        const small=[...document.querySelectorAll('.game-header button,.piece-tile,.board-tools button')]
          .filter(el=>el.offsetWidth<44||el.offsetHeight<44||el.scrollWidth>el.clientWidth+1);
        return [document.documentElement.scrollWidth-innerWidth,...small.map(el=>el.id||el.textContent)];
      },size);
      expect(issues,width+'px at '+size+'%').toEqual([0]);
    }
  }
});

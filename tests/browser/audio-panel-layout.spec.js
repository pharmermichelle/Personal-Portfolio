const {test,expect}=require('./fixtures');
for(const width of [320,390,740]){
 test('compact themed audio panel at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.goto('/minigame/retro-classics/index.html?game=simon');
  const summary=page.getByText('Arcade audio',{exact:true});
  const mute=page.getByRole('button',{name:'Mute arcade audio',exact:true});
  await expect(summary).toBeVisible();
  const b=await summary.boundingBox(),m=await mute.boundingBox();
  expect(b.height).toBeGreaterThanOrEqual(44);
  expect(m.height).toBeGreaterThanOrEqual(44);
  expect(b.x+b.width).toBeLessThanOrEqual(m.x+1);
  await expect(page.getByLabel('Effects volume',{exact:true})).toBeHidden();
  await summary.click();
  await expect(page.getByLabel('Effects volume',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await mute.click();
  await expect(page.getByRole('button',{name:'Unmute arcade audio',exact:true})).toHaveAttribute('aria-pressed','true');
  await summary.click();
  await expect(page.getByLabel('Effects volume',{exact:true})).toBeHidden();
 });
}

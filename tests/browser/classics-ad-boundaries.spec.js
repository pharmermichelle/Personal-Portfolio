const { test, expect } = require('./fixtures');

const modes=['coin','cards','rps','ttt','cornhole','dice','memory','four','simon','2048','mines','scramble','hangman','reaction'];
for (const mode of modes) {
  test(`Classics ${mode}: gameplay and manual display inventory remain separate`, async ({page}) => {
    await page.goto('/minigame/retro-classics/index.html?game='+mode);
    const play=page.locator('#arcade-gameplay');
    const ad=page.locator('#arcade-display-ad');
    await expect(play).toBeVisible();
    await expect(play.locator('#arena')).toBeVisible();
    if (mode !== "hangman") await expect(page.locator("#hm-guide, .hm-title, .hm-sheet")).toHaveCount(0);
    await expect(play.locator('#reset')).toHaveCount(1);
    await expect(play.locator('#tile-save-panel')).toHaveCount(1);
    await expect(play.locator('ins.adsbygoogle')).toHaveCount(0);
    await expect(ad.locator('ins.adsbygoogle')).toHaveCount(1);
    await expect(ad.locator('ins.adsbygoogle')).toHaveAttribute('data-ad-slot','8767009395');
    expect(await page.locator('ins.adsbygoogle').count()).toBe(1);
    const bounds=await page.evaluate(()=>{
      const p=document.querySelector('#arcade-gameplay').getBoundingClientRect();
      const a=document.querySelector('#arcade-display-ad').getBoundingClientRect();
      return {gap:a.top-p.bottom, width:document.documentElement.scrollWidth, viewport:document.documentElement.clientWidth};
    });
    expect(bounds.gap).toBeGreaterThanOrEqual(16);
    expect(bounds.width).toBeLessThanOrEqual(bounds.viewport+1);
  });
}

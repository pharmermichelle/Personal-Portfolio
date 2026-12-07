const { test, expect } = require('./fixtures');

for (const width of [320, 390, 740]) {
  test(`2048 keeps the board and four directional controls together at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:width===740?390:740});
    await page.goto('/minigame/retro-classics/index.html?game=2048');
    const board=page.locator('.grid2048');
    const controls=page.locator('.tile-controls2048');
    await expect(board.locator('.tile2048')).toHaveCount(16);
    await expect(controls.getByRole('button')).toHaveCount(4);
    async function checkGap() {
      const b=await board.boundingBox(), c=await controls.boundingBox();
      expect(b).not.toBeNull(); expect(c).not.toBeNull();
      expect(c.y-(b.y+b.height)).toBeGreaterThanOrEqual(0);
      expect(c.y-(b.y+b.height)).toBeLessThanOrEqual(16);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    }
    await checkGap();
    // Simulate a tall surrounding arena: the board and controls must not drift apart.
    await page.locator('#arena').evaluate(el=>el.style.minHeight='1000px');
    await checkGap();
    await page.locator('#arena').evaluate(el=>el.style.removeProperty('min-height'));
    const dir=await page.evaluate(()=>['left','up','down','right'].find(d=>slideTiles(tiles,d).changed));
    const labels={left:'← Left',up:'↑ Up',down:'↓ Down',right:'→ Right'};
    expect(dir).toBeTruthy();
    await controls.getByRole('button',{name:labels[dir],exact:true}).click();
    await expect(page.locator('#status')).toHaveText('Keep merging tiles.');
    await checkGap();
    await expect(page.getByRole('button',{name:'Save progress',exact:true})).toBeVisible();
  });
}

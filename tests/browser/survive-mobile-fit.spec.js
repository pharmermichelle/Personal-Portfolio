const { test, expect } = require('./fixtures');

for (const route of ['/minigame/survive-2026/index.html', '/gamehub/survive-2026/']) for (const viewport of [{ width: 360, height: 640 }, { width: 740, height: 360 }]) {
  test(`Survive tutorial stays inside playfield at ${viewport.width}x${viewport.height} (${route})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto(route);
    await expect(page.locator('#retro-arcade-header')).toBeVisible();
    // Reproduce a populated header and tall advertisement without contacting ad services.
    await page.evaluate(() => {
      const header = document.querySelector('#retro-arcade-header').shadowRoot;
      header.querySelector('#player-text').textContent = 'Synthetic player';
      header.querySelector('#player-level').textContent = 'LV 3';
      header.querySelector('#xp-total').textContent = 'XP 243';
      document.querySelector('[data-arcade-display-ad]').style.minHeight = '170px';
    });
    async function fits(selector) {
      const result = await page.locator(selector).evaluate(el => {
        const r = el.getBoundingClientRect(), g = document.querySelector('#gameWrap').getBoundingClientRect();
        return { inside: r.top >= g.top - 1 && r.bottom <= g.bottom + 1 &&
          r.left >= g.left - 1 && r.right <= g.right + 1, height: r.height };
      });
      expect(result.inside).toBe(true);
      expect(result.height).toBeGreaterThanOrEqual(44);
    }
    const title = await page.locator('#startOverlay .heroTitle').boundingBox();
    const arena = await page.locator('#gameWrap').boundingBox();
    expect(title.y).toBeGreaterThanOrEqual(arena.y - 1);
    expect(title.y + title.height).toBeLessThanOrEqual(arena.y + arena.height + 1);
    await fits('#startBtn');
    await fits('#openHelpBtn');
    await page.locator('#openHelpBtn').click();
    await expect(page.locator('#helpOverlay')).toBeVisible();
    await fits('#closeHelpBtn');
    const scroll = await page.locator('#helpOverlay .overlayDetails').evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return { visible: el.clientHeight, offset: el.scrollTop, total: el.scrollHeight };
    });
    expect(scroll.visible).toBeGreaterThan(0);
    if (scroll.total > scroll.visible) expect(scroll.offset).toBeGreaterThan(0);
    await page.locator('#closeHelpBtn').click();
    await page.locator('#startBtn').click();
    await expect(page.locator('#startOverlay')).toBeHidden();
    await page.locator('#gameCanvas').dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: 150, clientY: 200 });
    await page.locator('#gameCanvas').dispatchEvent('pointerup', { pointerId: 1, pointerType: 'touch' });
    await expect(page.locator('#timeValue')).not.toHaveText('0.0s');
  });
}

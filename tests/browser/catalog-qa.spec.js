const { test, expect } = require('./fixtures');

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 320, height: 640 },
  { width: 390, height: 844 },
]) {
  test(`survey catalog startup and layout at ${viewport.width}px`, async ({ page, baseURL, isMobile }, info) => {
    test.skip(isMobile !== (viewport.width < 400), 'Use the matching desktop or touch browser profile.');
    test.setTimeout(180_000);
    await page.setViewportSize(viewport);
    await page.goto('/retro-game-hub.html');
    const links = page.locator('#gallery .game-tile-link');
    await expect(links).toHaveCount(33);
    const routes = await links.evaluateAll(anchors => anchors.map(anchor => anchor.href));
    const evidence = [];
    let faults = [];
    page.on('pageerror', error => faults.push(error.message));
    page.on('response', response => {
      const url = new URL(response.url());
      if (url.origin === baseURL && response.status() >= 400) {
        faults.push(`${response.status()} ${url.pathname}`);
      }
    });
    for (const route of routes) {
      faults = [];
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#retro-arcade-header')).toBeVisible();
      const layout = await page.evaluate(() => ({
        viewportWidth: innerWidth,
        overflow: document.documentElement.scrollWidth - innerWidth,
        heading: document.querySelector('h1')?.textContent.trim(),
        images: [...document.images].filter(image => image.complete && image.naturalWidth).map(image => ({
          path: new URL(image.currentSrc).pathname,
          width: image.naturalWidth,
          height: image.naturalHeight,
        })),
        loadedLocalBytes: performance.getEntriesByType('resource')
          .filter(resource => new URL(resource.name).origin === location.origin)
          .reduce((bytes, resource) => bytes + resource.encodedBodySize, 0),
      }));
      const url = new URL(route);
      evidence.push({
        route: url.pathname + url.search,
        status: response.status(),
        ...layout,
        faults: [...new Set(faults)],
      });
    }
    await info.attach('catalog-evidence', { body: JSON.stringify(evidence, null, 2), contentType: 'application/json' });
    expect(evidence.filter(row => row.status !== 200 || row.faults.length)).toEqual([]);
  });
}

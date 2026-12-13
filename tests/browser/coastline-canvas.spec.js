const { test, expect } = require('./fixtures');

for (const width of [320, 390, 1280]) {
  test(`Coastline Cruiser keeps the full canvas in the viewport at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile !== (width < 400), 'Use the matching desktop or touch profile.');
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/minigame/coastline-cruiser/cruiser.html');
    const canvas = page.locator('#gameCanvas');
    await expect(canvas).toBeVisible();
    const bounds = await canvas.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    expect(bounds.width).toBeCloseTo(Math.min(width, 800), 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    if (isMobile) await page.getByRole('button', { name: 'Steer left' }).tap();
    else await page.keyboard.press('ArrowLeft');
    await expect.poll(() => page.evaluate(() => car.lane)).toBe(0);
  });
}

for (const width of [320, 390, 1280]) {
  test(`Coastline distinguishes clear passes from visible contact at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile !== (width < 400), 'Use the matching desktop or touch profile.');
    await page.setViewportSize({ width, height: 800 });
    await page.clock.install();
    await page.goto('/minigame/coastline-cruiser/cruiser.html');
    await page.evaluate(() => Promise.all([
      ...obstacleTypes.map(o => o.img), images.buggy1, images.buggy2, images.buggy3,
      ...images.backgroundBeach, ...images.backgroundVendor,
    ].map(img => img.decode())));
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
    if (isMobile) await page.getByRole('button', { name: 'Steer right' }).tap();
    else await page.keyboard.press('ArrowRight');
    const failures = await page.evaluate(() => {
      if (car.lane !== 2) throw Error('Steering failed');
      const failures = [];
      const hazards = [
        ...obstacleTypes,
        { name: 'palm', img: images.backgroundBeach[0], decorSize: 40 },
        { name: 'vendor', img: images.backgroundVendor[0], decorSize: 60 },
      ];
      for (toothCount of [0, 4, 9]) {
        for (const type of hazards) {
          const o = { ...type, y: 295 };
          const w = (o.decorSize || o.width) * (1 + o.y / canvas.height * 0.5);
          for (const side of [-1, 1]) {
            // Overlap the old rectangles by 20px, entirely in buggy padding.
            o.x = side < 0 ? car.x - w + 20 : car.x + car.width - 20;
            if (!checkCollision(car, hazardBounds(o)) || hitsBuggy(o)) {
              failures.push([toothCount, type.name, side, 'near miss']);
            }
            o.x -= side * 45;
            if (!hitsBuggy(o)) failures.push([toothCount, type.name, side, 'side hit']);
          }
          o.x = car.x + (car.width - w) / 2;
          if (!hitsBuggy(o)) failures.push([toothCount, type.name, 'direct hit']);
        }
      }
      toothCount = 0;
      // The trash sprite has clear side margins even inside the buggy's wheel line.
      const trash = { ...obstacleTypes.find(o => o.name === 'trash'), y: 300 };
      trash.x = car.x - hazardBounds(trash).width + 37;
      if (hitsBuggy(trash)) failures.push('trash right padding');
      trash.x = car.x + car.width - 37;
      if (hitsBuggy(trash)) failures.push('trash left padding');
      return failures;
    });
    expect(failures).toEqual([]);
  });
}

const { test, expect } = require('./fixtures');

for (const width of [320, 390, 1280]) {
  test(`Coastline boardwalk scrolls with fixtures and resets at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile !== (width < 400), 'Use the matching device profile.');
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.clock.install();
    await page.goto('/minigame/coastline-cruiser/cruiser.html');
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
    const bounds = await page.locator('#gameCanvas').boundingBox();
    expect(bounds.width).toBeCloseTo(Math.min(width, 800), 0);

    const result = await page.evaluate(() => {
      resetGame();
      const strip = () => {
        drawRoad();
        return Array.from(ctx.getImageData(400, 0, 1, canvas.height).data);
      };
      const start = strip();
      let wraps = 0;
      let drift = 0;
      for (const [name, elapsed] of [['trash', 0], ['speaker', 5400]]) {
        drivingFrames = elapsed;
        const type = obstacleTypes.find(t => t.name === name);
        const o = { ...type, x: 360, y: -type.height, driftX: 0,
          speed: type.speed * trafficDifficulty().speed };
        obstacles = [o];
        const foot = () => o.y + hazardBounds(o).height;
        const seam = planks.reduce((best, p) =>
          Math.abs(p.y - foot()) < Math.abs(best.y - foot()) ? p : best);
        const offset = seam.y - foot();
        while (foot() < 360) {
          const first = planks[0];
          const old = seam.y;
          advanceBoardwalk();
          updateObstacles();
          if (first !== planks[0]) wraps++;
          if (seam.y <= old || seam.y - old > 2) throw Error('Plank jumped');
          drift = Math.max(drift, Math.abs(seam.y - foot() - offset));
        }
      }
      const moved = strip();
      resetGame();
      return { drift, wraps, changed: moved.some((v, i) => v !== start[i]),
        opaque: moved.every((v, i) => i % 4 !== 3 || v === 255),
        reset: strip().every((v, i) => v === start[i]) };
    });
    expect(result.drift).toBeLessThan(1);
    expect(result.wraps).toBeGreaterThan(30);
    expect(result).toMatchObject({ changed: true, opaque: true, reset: true });

    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await page.evaluate(() => {
      const before = planks[1].y;
      advanceBoardwalk();
      drawRoad();
      return reducedMotion.matches && planks[1].y > before && ctx.globalAlpha === 1;
    })).toBe(true);
  });
}

test('overlapping fixtures cannot bunch or split the plank texture', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The canvas simulation is viewport-independent.');
  await page.goto('/minigame/coastline-cruiser/cruiser.html');
  await page.evaluate(() => {
    resetGame();
    for (let tick = 0; tick < 6000; tick++) {
      drivingFrames++;
      const { speed, spacing } = trafficDifficulty();
      if (tick % spacing === 0) {
        const type = obstacleTypes.find(t => t.name === (tick % 140 ? 'trash' : 'speaker'));
        obstacles.push({ ...type, x: 390, y: -type.height, speed: type.speed * speed, driftX: 0 });
      }
      advanceBoardwalk();
      updateObstacles();
      const edges = [0, ...planks.filter(p => p.y > 0).map(p => p.y), canvas.height];
      for (let i = 1; i < edges.length; i++) {
        const gap = edges[i] - edges[i - 1];
        if (gap > 30 || (i > 1 && i < edges.length - 1 && gap < 12)) {
          throw Error(`Unexpected plank gap at tick ${tick}: ${gap}`);
        }
      }
    }
  });
});

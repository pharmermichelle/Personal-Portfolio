const { test, expect } = require('./fixtures');

test('Coastline rejects traffic that closes all escape routes or requires rapid taps', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto('/minigame/coastline-cruiser/cruiser.html');
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
  const results = await page.evaluate(() => {
    const blocker = (lane, frame) => ({
      x: lanes[lane] + 40, y: car.y - frame * 20, width: 20, height: 20, speed: 20, driftX: 0,
    });
    const leftDrift = { x: 260, y: -40, width: 40, height: 40, speed: 1, driftX: -0.5 };
    const center = { x: 390, y: -40, width: 40, height: 40, speed: 1, driftX: 0 };
    const vendor = { x: 625, y: -50, speed: 1, driftX: 0.25, decorSize: 60 };
    obstacles = [leftDrift, center];
    const decorationRejected = !canSpawnHazard(vendor);
    obstacles = [leftDrift];
    vendorDecor = [vendor];
    const centerRejected = !canSpawnHazard(center);
    const safeWithoutCenter = hasSafeRoute([leftDrift, vendor]);
    const rushed = [blocker(1, 50), blocker(2, 50), blocker(0, 67), blocker(1, 67)];
    const spaced = [blocker(1, 50), blocker(2, 50), blocker(0, 120), blocker(1, 120)];

    // Exercise the actual spawner against active hazards that seal the road.
    obstacles = [{ x: 0, y: car.y, width: canvas.width, height: 40, speed: 0, driftX: 0 }];
    vendorDecor = [];
    spawnObstacle();
    const refusedSpawn = obstacles.length === 1;
    const edge = hazardBounds({ x: car.x - 55, y: 300, width: 40, height: 40 });
    const touching = checkCollision(car, edge);
    const overlap = checkCollision(car, { ...edge, x: edge.x + 1 });
    const tooSoon = hasSafeRoute([blocker(1, 35)], 1);
    const enoughTime = hasSafeRoute([blocker(1, 50)], 1);
    return { touching, overlap, tooSoon, enoughTime, decorationRejected, centerRejected, safeWithoutCenter, refusedSpawn,
      rushed: hasSafeRoute(rushed), spaced: hasSafeRoute(spaced) };
  });
  expect(results).toEqual({
    touching: false, overlap: true, tooSoon: false, enoughTime: true,
    decorationRejected: true, centerRejected: true, safeWithoutCenter: true, refusedSpawn: true,
    rushed: false, spaced: true,
  });
  await expect(page.getByRole('heading', { name: 'Top scores on this browser' })).toBeVisible();
});

test('seeded Coastline waves leave a playable route at every difficulty', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Physics is independent of viewport.');
  await page.clock.install();
  await page.goto('/minigame/coastline-cruiser/cruiser.html');
  const result = await page.evaluate(() => {
    let seed = 166;
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    // Independent oracle: advance actual hazards and allow one adjacent tap
    // every 36 ticks, with no input during the initial reaction period.
    function survives(wave) {
      let states = new Map([[car.lane, 37]]);
      for (let tick = 1; wave.length; tick++) {
        for (const o of wave) {
          o.y += o.speed;
          o.x += o.driftX * o.speed;
        }
        wave = wave.filter(o => o.y <= canvas.height);
        const next = new Map();
        for (const [from, ready] of states) {
          for (let lane = 0; lane < lanes.length; lane++) {
            if (lane !== from && (tick < ready || Math.abs(lane - from) !== 1)) continue;
            const player = { x: lanes[lane], y: car.y, width: car.width, height: car.height };
            if (wave.some(o => checkCollision(player, hazardBounds(o)))) continue;
            next.set(lane, Math.min(next.get(lane) ?? Infinity, lane === from ? ready : tick + 36));
          }
        }
        if (!next.size) return false;
        states = next;
      }
      return true;
    }
    const counts = [];
    beachDecor = [];
    vendorDecor = [];
    for (const elapsed of [0, 2700, 5400]) {
      drivingFrames = elapsed;
      const difficulty = trafficDifficulty();
      let accepted = 0;
      for (let run = 0; run < 24; run++) {
        obstacles = [];
        car.lane = run % 3;
        for (let i = 0; i < 6; i++) {
          const before = obstacles.length;
          spawnObstacle();
          if (obstacles.length > before) {
            accepted++;
            if (!survives(obstacles.map(o => ({ ...o })))) throw Error('Accepted an inescapable wave');
          }
          for (let tick = 0; tick < difficulty.spacing; tick++) updateObstacles();
        }
      }
      counts.push({ ...difficulty, accepted });
    }
    return counts;
  });
  expect(result.map(r => r.speed)).toEqual([1, 1.25, 1.5]);
  expect(result.map(r => r.spacing)).toEqual([108, 89, 70]);
  for (const difficulty of result) expect(difficulty.accepted).toBeGreaterThan(48);
});

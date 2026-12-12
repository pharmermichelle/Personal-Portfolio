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
    return { decorationRejected, centerRejected, safeWithoutCenter, refusedSpawn,
      rushed: hasSafeRoute(rushed), spaced: hasSafeRoute(spaced) };
  });
  expect(results).toEqual({
    decorationRejected: true, centerRejected: true, safeWithoutCenter: true, refusedSpawn: true,
    rushed: false, spaced: true,
  });
  await expect(page.getByRole('heading', { name: 'Top scores on this browser' })).toBeVisible();
});

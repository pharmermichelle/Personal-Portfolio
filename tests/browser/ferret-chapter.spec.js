const { expect, test } = require('./fixtures');

const routePath = '/minigame/ferret-life/index.html';
const key = 'retro-ferret-life-checkpoint-v1';

test('Ferret earns both room goals, restores the finale and replays', async ({ page, isMobile }) => {
  await page.clock.install();
  await page.route('**/minigame/ferret-life/main.js*', async route => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({ response, body: body + `
      window.ferretSpawnForQA = type => {
        const random = Math.random;
        try {
          Math.random = () => (type + .5) / 3;
          spawnRandomItem();
        } finally {
          Math.random = random;
        }
        // Skip movement time between a real spawned item and the cage.
        const item = collectibles.at(-1);
        player.x = item.x;
        player.y = item.y;
        update();
        player.x = currentRoom.cageRect.x;
        player.y = currentRoom.cageRect.y;
        update();
      };
      window.ferretCheckSpawnGeometry = () => {
        // Make a barrier with a 40px opening. The far side is open floor,
        // but a 48px ferret cannot cross the opening.
        collectibles = [];
        solidRects = [
          { x: 320, y: 0, w: 64, h: 128 },
          { x: 320, y: 168, w: 64, h: currentRoom.height * TILE_SIZE - 168 },
          { x: 192, y: 192, w: 64, h: 64 },
        ];
        spawnSites = undefined;
        const sites = reachableSpawnSites();
        const random = Math.random;
        try {
          for (let index = 0; index < sites.length; index++) {
            Math.random = () => (index + .5) / sites.length;
            spawnRandomItem();
            if (collectibles.at(-1).x !== sites[index].x || collectibles.at(-1).y !== sites[index].y) {
              throw Error('Spawner chose an unexpected site');
            }
            collectibles = [];
          }
        } finally {
          Math.random = random;
        }
        return { count: sites.length, invalid: sites.filter(site =>
          site.x >= 320 || willCollide(site.x, site.y, player.w, player.h)) };
      };
    ` });
  });
  await page.goto(routePath);
  await page.waitForFunction(() => Boolean(window.ferretSpawnForQA));
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
  const press = locator => isMobile ? locator.tap() : locator.click();
  const upgrades = page.locator('#upgradeHeader');
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

  await expect(page.locator('#inventoryDisplay')).toContainText('0 / 1 carried');

  for (const [room, label] of ['Move to Dining Room', 'Finish Chapter 1'].entries()) {
    await press(upgrades);
    const advance = page.getByRole('button', { name: label });
    await expect(advance).toBeDisabled();
    await press(upgrades);
    for (const [type, count] of [10, 5, 5].entries()) {
      for (let item = 0; item < count; item++) {
        await page.evaluate(type => window.ferretSpawnForQA(type), type);
      }
    }
    await press(upgrades);
    await expect(advance).toBeEnabled();
    if (room === 0) {
      await press(page.getByRole('button', { name: 'Upgrade', exact: true }).nth(0));
      await press(page.getByRole('button', { name: 'Upgrade', exact: true }).nth(1));
      await expect(page.locator('#inventoryDisplay')).toContainText('0 / 2 carried');
      await expect(advance).toBeEnabled();
      expect(await save()).toMatchObject({
        stash: { apple: 7, yarn: 5, coin: 3 },
        roomDeposits: [{ apple: 10, yarn: 5, coin: 5 }, { apple: 0, yarn: 0, coin: 0 }],
      });
      await page.reload();
      await press(upgrades);
      await expect(advance).toBeEnabled();
    }
    await press(advance);
    if (room === 0) {
      expect(await save()).toMatchObject({ room: 1, stash: { apple: 7, yarn: 5, coin: 3 } });
      await page.reload();
      await page.waitForFunction(() => Boolean(window.ferretSpawnForQA));
      if (await upgrades.getAttribute('aria-expanded') === 'true') await press(upgrades);
    }
  }

  await expect(page.locator('#levelGoal')).toContainText('Chapter 1 complete');
  await page.reload();
  await expect(page.locator('#levelGoal')).toContainText('Chapter 1 complete');
  expect(await save()).toMatchObject({ chapterComplete: true, stash: { apple: 17, yarn: 10, coin: 8 } });
  if (await upgrades.getAttribute('aria-expanded') !== 'true') await press(upgrades);
  await press(page.getByRole('button', { name: 'Continue Exploring' }));
  expect(await save()).toMatchObject({ room: 1, chapterComplete: true });
  await press(upgrades);
  await press(page.getByRole('button', { name: 'Replay Chapter' }));
  expect(await save()).toMatchObject({ room: 0, chapterComplete: false, stash: { apple: 0, yarn: 0, coin: 0 } });
  await expect(page.getByRole('button', { name: 'Move to Dining Room' })).toBeDisabled();
  expect((await save()).roomDeposits).toEqual(Array(2).fill({ apple: 0, yarn: 0, coin: 0 }));
  const geometry = await page.evaluate(() => window.ferretCheckSpawnGeometry());
  expect(geometry.count).toBeGreaterThan(0);
  expect(geometry.invalid).toEqual([]);
});

test('Ferret migrates Dining Room progress per treasure without discarding equipment or stash', async ({ page }) => {
  await page.goto(routePath);
  await page.evaluate(key => localStorage.setItem(key, JSON.stringify({
    version: 1, room: 1, speed: 2, capacity: 4, chapterComplete: false,
    stash: { apple: 8, yarn: 10, coin: 7 },
    roomStartStash: { apple: 10, yarn: 5, coin: 5 },
  })), key);
  await page.reload();
  await expect(page.locator('#levelName')).toContainText('Dining Room');
  await expect(page.locator('#inventoryDisplay')).toContainText('0 / 4 carried');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key)).toEqual({
    version: 2, room: 1, speed: 2, capacity: 4, chapterComplete: false,
    stash: { apple: 8, yarn: 10, coin: 7 },
    roomDeposits: [{ apple: 10, yarn: 5, coin: 5 }, { apple: 0, yarn: 5, coin: 2 }],
  });
});

test('Ferret touch navigation avoids furniture and keeps the board clear', async ({ page, isMobile, context }) => {
  test.skip(!isMobile, 'Touch profile');
  await page.clock.install();
  await page.route('**/minigame/ferret-life/main.js*', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: await response.text() + `
      window.stepFerret = frames => {
        while (frames-- > 0) {
          update();
          if (willCollide(player.x, player.y, player.w, player.h)) throw Error("Collision");
        }
        return [player.x + 24, player.y + 24];
      };` });
  });
  await page.goto(routePath);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
  const step = frames => page.evaluate(n => window.stepFerret(n), frames);
  const canvas = page.locator('#gameCanvas');
  const cdp = await context.newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await canvas.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const box = await canvas.boundingBox();
    const point = (x, y) => ({ x: box.x + x * box.width / 768, y: box.y + y * box.height / 512 });
    const tap = async (x, y) => {
      await touch('touchStart', point(x, y));
      await touch('touchEnd');
    };
    if (width === 320) {
      await tap(280, 152);
      await step(150);
      await expect(page.locator('#actionFeed')).toContainText('Picked up');
      await expect(page.locator('#inventoryDisplay')).toContainText('1 / 1');
      await tap(410, 410);
      await step(10);
      await tap(416, 152); // opposite side of the loveseat
      const [x, y] = await step(500);
      expect(Math.abs(x - 416)).toBeLessThanOrEqual(3);
      expect(Math.abs(y - 152)).toBeLessThanOrEqual(3);
      expect(await step(20)).toEqual([x, y]);
      await tap(150, 152);
      await touch('touchStart', point(x, y));
      await touch('touchMove', point(x, 40));
      expect((await step(20))[1]).toBeLessThan(y);
      await touch('touchEnd');
      const stopped = await step(0);
      expect(await step(30)).toEqual(stopped);
      await tap(416, 40);
      await page.keyboard.down('ArrowLeft');
      expect((await step(10))[0]).toBeLessThan(stopped[0]);
      await page.keyboard.up('ArrowLeft');
      await tap(416, 40);
      const arrow = page.locator('[data-move="ArrowRight"]');
      await arrow.scrollIntoViewIfNeeded();
      const rect = await arrow.boundingBox();
      await touch('touchStart', { x: rect.x + 24, y: rect.y + 24 });
      const before = await step(0);
      expect((await step(10))[0]).toBeGreaterThan(before[0]);
      await touch('touchEnd');
      const released = await step(0);
      expect(await step(10)).toEqual(released);
    }
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    const status = await page.locator('#ferretStatus').boundingBox();
    const board = await canvas.boundingBox();
    expect(status.y >= board.y + board.height || status.x >= board.x + board.width).toBeTruthy();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

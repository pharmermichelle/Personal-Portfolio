const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page }) => {
  await page.route('**/minigame/ferret-life/main.js*', async route => {
    const response = await route.fetch();
    const source = (await response.text()).replace('requestAnimationFrame(gameLoop);', '');
    await route.fulfill({ response, body: source + `
      let time = 0;
      window.humanQA = {
        tick(ms) {
          time += ms;
          gameLoop(time);
        },
        start(ms = -8000) {
          visit = { elapsed: ms, caught: false };
          grace = 0;
          collectibles = [];
          boardVisible = true;
          updateAlert();
          draw();
        },
        bag() {
          player.capacity = 3;
          player.inventory = ["apple", "coin", "yarn"];
          updateInventoryDisplay();
        },
        state() {
          return { ...visit, grace, bag: [...player.inventory], cage: isInCage(player),
            hidden: sheltered(), bank: { ...globalStash }, room: currentLevelIndex };
        },
      };
      window.scenario = source => eval(source);
    ` });
  });
  await page.goto('/minigame/ferret-life/index.html');
  await page.waitForFunction(() => window.humanQA);
});

test('Human schedule, entrance, observation, exit and resume grace', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Clock logic is shared');
  const check = expression => page.evaluate(s => window.scenario(s), expression);
  expect(await check(`Array.from({length: 100}, () => -newVisit().elapsed)
    .every(t => t >= 60000 && t <= 90000)`)).toBe(true);
  await check('humanQA.start(-8001); advanceVisit(1)');
  await expect(page.locator('#visitorMessage')).toHaveText('Footsteps! Human incoming!');
  await expect(page.locator('#visitTime')).toHaveText('8s');
  await check('advanceVisit(7999)');
  await expect(page.locator('#visitTime')).toHaveText('1s');
  await check('advanceVisit(1)');
  await expect(page.locator('#visitorMessage')).toHaveText('Human entering!');
  await check('humanQA.tick(0); advanceVisit(2499); window.dispatchEvent(new Event("blur")); humanQA.tick(9000)');
  expect(await check('visit.elapsed')).toBe(2499);
  await check('window.dispatchEvent(new Event("focus")); humanQA.tick(1); humanQA.tick(100)');
  expect(await check('visit.caught')).toBe(false);
  await check('const modal = document.createElement("dialog"); document.body.append(modal); modal.showModal(); humanQA.tick(100); modal.close()');
  expect(await check('visit.elapsed')).toBe(2499);
  await check('humanQA.tick(1); Object.defineProperty(document, "hidden", {configurable:true, value:true}); humanQA.tick(100); delete document.hidden');
  expect(await check('visit.elapsed')).toBe(2499);
  await check('humanQA.tick(1); sharePanel.hidden = false; humanQA.tick(100); sharePanel.hidden = true');
  expect(await check('visit.elapsed')).toBe(2499);
  await check('player.x = 200; player.y = 136; advanceVisit(2000); advanceVisit(1)');
  await expect(page.locator('#visitorMessage')).toHaveText('Human watching!');
  await check('advanceVisit(2500)');
  await expect(page.locator('#visitorMessage')).toHaveText('Human leaving!');
  await check('advanceVisit(2000)');
  await expect(page.locator('#humanAlert')).toBeHidden();
  expect(await check('-visit.elapsed + duration')).toBeGreaterThanOrEqual(60000);
  expect(await check('-visit.elapsed + duration')).toBeLessThanOrEqual(90000);
});

test('Human confiscates only carried treasure and blocks deposit shortcuts', async ({ page }) => {
  const check = expression => page.evaluate(s => window.scenario(s), expression);
  await check(`globalStash.apple = 3; humanQA.bag(); depositInventory(); upgradeSpeed(); saveFerretProgress();
    humanQA.bag(); humanQA.start();`);
  const checkpoint = await check('localStorage.getItem(FERRET_SAVE_KEY)');
  await page.locator('#upgradeHeader').click();
  await expect(page.locator('#depositLock')).toBeVisible();
  await check('humanQA.tick(120); visitRoom(1)');
  expect(await check('humanQA.state()')).toMatchObject({ elapsed: -8000, room: 0, bag: ['apple','coin','yarn'] });
  await page.keyboard.press('Escape');
  await check('advanceVisit(2000); advanceVisit(8000)');
  await page.keyboard.press('e');
  await page.keyboard.press('Escape');
  expect(await check('player.inventory.length')).toBe(3);
  await check('advanceVisit(2000); advanceVisit(2500); draw()');
  expect(await check('humanQA.state()')).toMatchObject({
    caught: true, bag: [], cage: true, bank: { apple: 1, yarn: 1, coin: 1 },
  });
  expect(await check('localStorage.getItem(FERRET_SAVE_KEY)')).toBe(checkpoint);
  await expect(page.locator('#visitorMessage')).toContainText('Busted!');
  await check('advanceVisit(4500); humanQA.bag()');
  await page.locator('#upgradeHeader').click();
  expect(await check('player.inventory.length')).toBe(0);
  await check('closeUpgradePanel(); humanQA.start(2200)');
  await page.reload();
  await expect(page.locator('#humanAlert')).toBeHidden();
  expect(await check('globalStash.apple')).toBe(2);
});

test('Cage and designated nooks protect all four rooms and defer cage banking', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Shared geometry');
  await page.evaluate(() => window.scenario(`
    for (let room = 0; room < LEVELS.length; room++) {
      gotoLevel(room);
      humanQA.start();
      humanQA.bag();
      for (const [x, y] of nooks[currentRoom.name]) {
        const target = { x: x * TILE_SIZE + 8, y: y * TILE_SIZE + 8 };
        if (!pathTo(target).length) throw Error("Unreachable hiding place");
        Object.assign(player, target);
        visit.elapsed = entry;
        advanceVisit(10);
        if (!sheltered() || visit.caught || player.inventory.length !== 3) throw Error("Unsafe nook");
      }
      player.x = currentRoom.cageRect.x;
      player.y = currentRoom.cageRect.y;
      update();
      advanceVisit(100);
      if (visit.caught || player.inventory.length !== 3) throw Error("Cage during alert");
      advanceVisit(duration - visit.elapsed);
      if (player.inventory.length || roomDeposits[room].apple !== 1) throw Error("Cage banking");
    }
  `));
});

for (const width of [320, 390]) {
  test(`Human warning and touch escape at ${width}px`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Touch profile');
    await page.setViewportSize({ width, height: 740 });
    for (let room = 0; room < 4; room++) {
      await page.evaluate(i => window.scenario('gotoLevel(' + i + '); humanQA.start(); humanQA.bag()'), room);
      await page.locator('#hideNow').tap();
      const result = await page.evaluate(() => window.scenario(`
        advanceVisit(8000); advanceVisit(2500);
        if (visit.caught || !route.length) throw Error("Slow escape interrupted");
        for (let n = 0; n < 480 && route.length; n++) update();
        advanceVisit(10);
        humanQA.state()
      `));
      expect(result).toMatchObject({ hidden: true, caught: false, bag: ['apple','coin','yarn'] });
      await expect(page.locator('#hideState')).toContainText('Safely hidden');
      const board = await page.locator('#gameCanvas').boundingBox();
      const warning = await page.locator('#humanAlert').boundingBox();
      expect(warning.y).toBeGreaterThanOrEqual(board.y + board.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}

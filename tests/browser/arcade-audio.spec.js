const { expect, test } = require('./fixtures');

async function recordAudio(page) {
  await page.addInitScript(() => {
    const state = window.testAudio = { contexts: 0, buses: [], notes: [], hidden: false };
    Object.defineProperty(document, 'hidden', { get: () => state.hidden });
    function node() {
      return {
        gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect(target) { this.connected = target; return target; },
        disconnect() { this.connected = null; },
      };
    }
    window.AudioContext = class extends EventTarget {
      constructor() {
        super();
        this.destination = 'speaker';
        this.state = 'running';
        state.contexts++;
      }
      get currentTime() { return performance.now() / 1000; }
      createGain() {
        const gain = node();
        state.buses.push(gain);
        return gain;
      }
      createOscillator() {
        const oscillator = node();
        oscillator.frequency = { value: 0 };
        oscillator.start = () => state.notes.push({ frequency: oscillator.frequency.value, type: oscillator.type });
        oscillator.stop = () => {};
        return oscillator;
      }
    };
  });
}

const audioMenu = page => page.getByText('Arcade audio', { exact: true });
const activeMusic = page => page.evaluate(() => window.testAudio.buses.slice(1)
  .filter(bus => bus.connected === 'speaker').map(bus => bus.gain.value));

test('audio preferences persist across arcade pages and playback waits for interaction', async ({ page }) => {
  await recordAudio(page);
  const scoreRequests = [];
  page.on('request', request => {
    if (request.url().includes('retro-arcade-soundtracks.js')) scoreRequests.push(request.url());
  });
  await page.goto('/retro-game-hub.html');
  await expect(audioMenu(page)).toBeVisible();
  expect(scoreRequests).toHaveLength(0);
  expect(await page.evaluate(() => window.testAudio.contexts)).toBe(0);
  await audioMenu(page).click();
  const menu = page.getByRole('combobox', { name: 'Soundtrack', exact: true });
  await expect(menu.locator('option')).toHaveText(['Pixel Rodeo', 'Neon Overdrive', 'Heavy Pixel', 'Arcade Origins']);
  await menu.selectOption('heavy-pixel');
  await page.getByLabel('Music volume', { exact: true }).fill('32');
  await page.getByLabel('Effects volume', { exact: true }).fill('81');
  await page.getByLabel('Music', { exact: true }).check();
  await expect.poll(() => activeMusic(page)).toEqual([.32]);
  expect(scoreRequests).toHaveLength(1);
  await expect(page.getByLabel('Sound effects', { exact: true })).not.toBeChecked();
  await page.getByLabel('Sound effects', { exact: true }).check();
  expect(await page.evaluate(() => window.testAudio.buses[0].gain.value)).toBe(.81);
  await page.goto('/minigame/brick-blitz/');
  await expect(audioMenu(page)).toBeVisible();
  expect(await page.evaluate(() => window.testAudio.contexts)).toBe(0);
  await audioMenu(page).click();
  await expect.poll(() => activeMusic(page)).toEqual([.32]);
  await expect(page.getByRole('combobox', { name: 'Soundtrack', exact: true })).toHaveValue('heavy-pixel');
  await expect(page.getByLabel('Sound effects', { exact: true })).toBeChecked();
  await page.locator('#sound').click();
  await expect(page.getByLabel('Sound effects', { exact: true })).not.toBeChecked();
  await expect(page.getByLabel('Music', { exact: true })).toBeChecked();
  await page.goto('/projects.html');
  await expect(audioMenu(page)).toHaveCount(0);
  expect(await page.evaluate(() => window.RetroArcadeAudio)).toBeUndefined();
});

test('shuffle keeps one music track and audio pauses for ads and backgrounding', async ({ page }) => {
  await recordAudio(page);
  await page.goto('/minigame/claws-vs-paws/');
  await audioMenu(page).click();
  await page.getByLabel('Music', { exact: true }).check();
  await page.getByLabel('Sound effects', { exact: true }).check();
  const initial = await page.evaluate(() => window.testAudio.buses.length);
  await page.getByRole('combobox', { name: 'Soundtrack', exact: true }).selectOption('arcade-origins');
  await expect.poll(() => activeMusic(page)).toEqual([.45]);
  await expect.poll(() => page.evaluate(() => window.testAudio.buses.length)).toBeGreaterThan(initial);
  await page.getByLabel('Shuffle soundtracks', { exact: true }).check();
  await expect.poll(() => activeMusic(page)).toEqual([.45]);
  const connectedBus = () => page.evaluate(() => window.testAudio.buses.findLastIndex(
    (bus, index) => index > 0 && bus.connected === 'speaker'));
  const shuffled = await connectedBus();
  await expect.poll(connectedBus, { timeout: 7000 }).toBeGreaterThan(shuffled);
  await expect.poll(() => activeMusic(page)).toEqual([.45]);

  await page.evaluate(() => {
    window.RETRO_REWARDED_AD_UNIT_PATH = '/123/test-fixture';
    const listeners = new Map();
    const slot = { addService() {} };
    window.googletag = {
      apiReady: true, cmd: { push: command => command() },
      enums: { OutOfPageFormat: { REWARDED: 'rewarded' } },
      defineOutOfPageSlot: () => slot, enableServices() {}, destroySlots() {},
      pubads: () => ({
        addEventListener: (name, listener) => listeners.set(name, listener),
        removeEventListener: name => listeners.delete(name),
      }),
      display() { listeners.get('rewardedSlotReady')({ slot, makeRewardedVisible: () => true }); },
    };
    window.closeFixtureAd = () => listeners.get('rewardedSlotClosed')({ slot });
    window.fixtureReward = window.RetroRewardedAds.watch();
  });
  await expect.poll(() => activeMusic(page)).toEqual([]);
  expect(await page.evaluate(() => window.testAudio.buses[0].gain.value)).toBe(0);
  await page.evaluate(() => {
    window.testAudio.hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    window.closeFixtureAd();
  });
  expect(await page.evaluate(async () => (await window.fixtureReward).granted)).toBe(false);
  await expect.poll(() => activeMusic(page)).toEqual([]);
  await page.evaluate(() => {
    window.testAudio.hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => activeMusic(page)).toEqual([.45]);
  expect(await page.evaluate(() => window.testAudio.buses[0].gain.value)).toBe(.7);
  expect(await page.evaluate(() => window.testAudio.contexts)).toBe(1);
});

test('native Web Audio decodes existing game effects only after opt-in', async ({ page }) => {
  const sampleRequests = [];
  page.on('request', request => {
    if (request.url().endsWith('.wav')) sampleRequests.push(request.url());
  });
  await page.goto('/minigame/hockey_shooter/');
  await expect(audioMenu(page)).toBeVisible();
  expect(sampleRequests).toHaveLength(0);
  await audioMenu(page).click();
  await page.getByLabel('Sound effects', { exact: true }).check();
  await expect.poll(() => page.evaluate(() => window.RetroArcadeAudio.effectsOutput?.context.state)).toBe('running');
  await page.evaluate(() => window.RetroArcadeAudio.sample('sounds/puck-hit_pass.wav'));
  expect(sampleRequests).toHaveLength(1);
  await page.evaluate(() => window.RetroArcadeAudio.sample('sounds/puck-hit_pass.wav'));
  expect(sampleRequests).toHaveLength(1);
});

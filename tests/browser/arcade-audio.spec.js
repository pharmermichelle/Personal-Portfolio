const { expect, test } = require('./fixtures');

async function recordAudio(page) {
  await page.addInitScript(() => {
    const state = window.testAudio = { contexts: 0, buses: [], notes: [], sources: [], hidden: false };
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
      decodeAudioData() { return Promise.resolve({duration: 70}); }
      createBufferSource() {
        const source = Object.assign(new EventTarget(), node(), {playbackRate: { value: 1 }});
        const end = () => { source.onended?.(); source.dispatchEvent(new Event('ended')); };
        let timer;
        source.start = () => { state.sources.push({loop: source.loop, end: source.loopEnd}); if (!source.loop) timer = setTimeout(end, 400); };
        source.stop = () => { clearTimeout(timer); queueMicrotask(end); };
        return source;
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
    if (request.url().includes('/retro-audio-assets/music/')) scoreRequests.push(request.url());
  });
  await page.goto('/retro-game-hub.html?audio-preview=1');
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
  expect(await page.evaluate(() => window.testAudio.sources[0])).toEqual({loop: true, end: 60});
  await expect(page.getByLabel('Sound effects', { exact: true })).not.toBeChecked();
  await page.getByLabel('Sound effects', { exact: true }).check();
  expect(await page.evaluate(() => window.testAudio.buses[0].gain.value)).toBe(.81);
  await page.getByRole('button', { name: 'Mute arcade audio', exact: true }).click();
  await expect.poll(() => activeMusic(page)).toEqual([]);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Unmute arcade audio', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Unmute arcade audio', exact: true }).click();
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
  await page.goto('/minigame/claws-vs-paws/?audio-preview=1');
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
    if (request.url().endsWith('/puck-hit_pass.wav')) sampleRequests.push(request.url());
  });
  await page.goto('/minigame/hockey_shooter/?audio-preview=1');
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

test('audio rollout is off by default and native playback falls back to MP3', async ({ page }) => {
  const formats = [];
  await page.route('**/retro-audio-assets/music/*.ogg', route => route.abort());
  page.on('response', response => {
    if (response.ok() && response.url().endsWith('.mp3')) formats.push(response.url());
  });
  await page.goto('/retro-game-hub.html');
  await expect(audioMenu(page)).toHaveCount(0);
  await page.goto('/retro-game-hub.html?audio-preview=1');
  await audioMenu(page).click();
  await page.getByLabel('Music', { exact: true }).check();
  await expect.poll(() => formats.length).toBe(1);
  expect(formats[0]).toContain('pixel-rodeo.mp3');
});

test('confirmed reward cues deduplicate and priority suppresses ordinary XP', async ({ page }) => {
  await recordAudio(page);
  const paths = [];
  page.on('request', request => {
    if (request.url().includes('/retro-audio-assets/sfx/')) paths.push(new URL(request.url()).pathname);
  });
  await page.goto('/retro-game-hub.html?audio-preview=1');
  await audioMenu(page).click();
  await page.getByLabel('Sound effects', { exact: true }).check();
  await page.evaluate(() => {
    const audio = window.RetroArcadeAudio;
    audio.cue('daily-record', 'round-11');
    audio.cue('xp-earned', 'round-11');
    audio.cue('daily-record', 'round-11');
  });
  await expect.poll(() => paths.filter(path => path.endsWith('/daily-record.wav')).length).toBe(1);
  expect(paths.some(path => path.endsWith('/xp-earned.wav'))).toBe(false);
});

test('only a fresh authoritative badge result plays the achievement cue', async ({ page }) => {
  await page.goto('/retro-game-hub.html?audio-preview=1');
  await page.addScriptTag({ url: '/retro-rewards.js' });
  const receipts = await page.evaluate(async () => {
    const seen = [];
    window.RetroArcadeAudio = { cue: (name, id) => seen.push([name, id]) };
    const reward = window.RetroRewards.create({ gameId: 'acorn-ascent', version: 'v2' });
    reward.setClient({}, { id: 'fixture-user' });
    reward.request = async () => ({ badge_id: 'acorn-complete', badge_earned: false });
    reward.active = 10;
    reward.attempt = 'old';
    await reward.completed(10, []);
    reward.request = async () => ({ badge_id: 'acorn-complete', badge_earned: true });
    reward.active = 10;
    reward.attempt = 'new';
    await reward.completed(10, []);
    localStorage.setItem('retro:reward-pending:fixture-user:acorn-ascent:v1', JSON.stringify({ level: 10, attempt_id: 'restored' }));
    await reward.retryPending();
    return seen;
  });
  expect(receipts).toEqual([['achievement-unlocked', 'fixture-user:acorn-complete']]);
});

test('Simon uses a distinct matching tone for each cue and input with shared effect preferences', async ({ page }, testInfo) => {
  await recordAudio(page);
  await page.addInitScript(() => {
    let index = 0;
    crypto.getRandomValues = array => {
      for (let i = 0; i < array.length; i++) array[i] = index++ % 4;
      return array;
    };
  });
  await page.goto('/minigame/retro-classics/index.html?game=simon&audio-preview=1');
  await audioMenu(page).click();
  await page.getByLabel('Sound effects', { exact: true }).check();
  await page.getByLabel('Effects volume', { exact: true }).fill('35');
  const notes = () => page.evaluate(() => window.testAudio.notes
    .filter(note => note.type === 'triangle').map(note => note.frequency));
  const frequencies = [262, 330, 392, 523];
  const colors = ['Red', 'Blue', 'Green', 'Purple'];
  const expected = [];
  const watch = page.getByRole('button', { name: 'Watch sequence' });
  for (let round = 1; round <= colors.length; round++) {
    await watch.click();
    await expect(page.locator('#status')).toHaveText('Repeat the sequence.');
    expected.push(...frequencies.slice(0, round));
    expect(await notes()).toEqual(expected);
    for (const color of colors.slice(0, round)) {
      const button = page.getByRole('button', { name: color, exact: true });
      if (testInfo.project.use.hasTouch) await button.tap();
      else { await button.focus(); await page.keyboard.press('Enter'); }
    }
    expected.push(...frequencies.slice(0, round));
    await expect(watch).toBeEnabled();
    expect(await notes()).toEqual(expected);
  }
  expect(await page.evaluate(() => window.testAudio.buses[0].gain.value)).toBe(.35);
  await page.getByRole('button', { name: 'Mute arcade audio', exact: true }).click();
  await watch.click();
  await expect(page.locator('#status')).toHaveText('Repeat the sequence.');
  await page.getByRole('button', { name: 'Red', exact: true }).click();
  expect(await notes()).toEqual(expected);
});

test('Simon effects work without the global rollout or any audio asset requests', async ({ page }, testInfo) => {
  await recordAudio(page);
  await page.addInitScript(() => {
    localStorage.setItem('retro-arcade-audio-v1', JSON.stringify({
      music: true, effects: true, effectsVolume: 30,
    }));
    crypto.getRandomValues = array => array.fill(0);
  });
  const assets = [];
  page.on('request', request => {
    if (/retro-audio-assets|retro-arcade-soundtracks/.test(request.url())) assets.push(request.url());
  });
  await page.goto('/minigame/retro-classics/index.html?game=simon');
  await audioMenu(page).click();
  await expect(page.getByLabel('Effects volume', { exact: true })).toHaveValue('30');
  await expect(page.getByLabel('Music', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Watch sequence' }).click();
  await expect(page.locator('#status')).toHaveText('Repeat the sequence.');
  const red = page.getByRole('button', { name: 'Red', exact: true });
  if (testInfo.project.use.hasTouch) await red.tap();
  else { await red.focus(); await page.keyboard.press('Enter'); }
  expect(await page.evaluate(() => window.testAudio.notes)).toEqual([
    { frequency: 262, type: 'triangle' }, { frequency: 262, type: 'triangle' },
  ]);
  expect(await page.evaluate(() => window.testAudio.sources)).toEqual([]);
  await page.getByRole('button', { name: 'Mute arcade audio', exact: true }).click();
  await page.getByRole('button', { name: 'Watch sequence' }).click();
  await expect(page.locator('#status')).toHaveText('Repeat the sequence.');
  expect(await page.evaluate(() => window.testAudio.notes.length)).toBe(2);
  expect(assets).toEqual([]);
});

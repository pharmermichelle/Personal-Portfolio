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
test('Simon effects work without the global rollout or any audio asset requests', async ({ page }, testInfo) => {
  await recordAudio(page);
  await page.addInitScript(() => {
    localStorage.setItem('retro-arcade-audio-v1', JSON.stringify({
      music: true, effects: true, effectsVolume: 30,
    }));
    window.simonTestColor = 0;
    crypto.getRandomValues = array => array.fill(window.simonTestColor);
  });
  const assets = [];
  page.on('request', request => {
    if (/retro-audio-assets|retro-arcade-soundtracks/.test(request.url())) assets.push(request.url());
  });
  await page.goto('/minigame/retro-classics/index.html?game=simon');
  await audioMenu(page).click();
  await expect(page.getByLabel('Effects volume', { exact: true })).toHaveValue('30');
  await expect(page.getByLabel('Music', { exact: true })).toHaveCount(0);
  const colors = ['Red', 'Blue', 'Green', 'Purple'];
  const frequencies = [262, 330, 392, 523];
  for (const [index, color] of colors.entries()) {
    if (index) await page.getByRole('button', { name: 'New game' }).click();
    await page.evaluate(value => { window.simonTestColor = value; }, index);
    await page.getByRole('button', { name: 'Watch sequence' }).click();
    await expect(page.locator('#status')).toHaveText('Repeat the sequence.');
    const cue = page.getByRole('button', { name: color, exact: true });
    if (testInfo.project.use.hasTouch) await cue.tap();
    else await cue.press('Enter');
  }
  expect(await page.evaluate(() => window.testAudio.notes)).toEqual(
    frequencies.flatMap(frequency => Array.from({ length: 2 }, () => ({ frequency, type: 'triangle' }))),
  );
  expect(await page.evaluate(() => window.testAudio.sources)).toEqual([]);
  const volume = page.getByLabel('Effects volume', { exact: true });
  await volume.press('End');
  await expect(volume).toHaveValue('100');
  expect(await page.evaluate(() => window.testAudio.buses[0].gain.value)).toBe(1);
  await page.getByRole('button', { name: 'Mute arcade audio', exact: true }).click();
  expect(await page.evaluate(() => window.testAudio.buses[0].gain.value)).toBe(0);
  await page.getByRole('button', { name: 'Watch sequence' }).click();
  await expect(page.locator('#status')).toHaveText('Repeat the sequence.');
  expect(await page.evaluate(() => window.testAudio.notes.length)).toBe(8);
  expect(assets).toEqual([]);
});

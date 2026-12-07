const { expect, test } = require('./fixtures');

const routes = [
  '/minigame/brick-blitz/index.html',
  '/minigame/neon-pong/index.html',
  '/minigame/grass-snake/index.html',
  '/minigame/Cut-the-Cheese/index.html',
  '/minigame/hockey_shooter/index.html',
];
async function mockAudio(page) {
  await page.addInitScript(() => {
    window.testAudio = { notes: [], contexts: 0 };
    const gainNode = () => ({
      gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect(target) { return target; }, disconnect() {},
    });
    window.AudioContext = class extends EventTarget {
      constructor() { super(); this.destination = {}; this.state = 'running'; window.testAudio.contexts++; }
      get currentTime() { return performance.now() / 1000; }
      createGain() { return gainNode(); }
      createOscillator() {
        const osc = gainNode(); osc.frequency = { value: 0 };
        osc.start = () => window.testAudio.notes.push(osc.frequency.value);
        osc.stop = () => {};
        return osc;
      }
    };
  });
}
test('shared effects preference follows players across supported game routes; music stays disabled', async ({ page }) => {
  test.setTimeout(90000);
  await mockAudio(page);
  const music = [];
  page.on('request', request => { if (/retro-audio-assets|retro-arcade-soundtracks/.test(request.url())) music.push(request.url()); });
  for (const [index, route] of routes.entries()) {
    await page.goto(route);
    const toggle = page.locator('[data-retro-effects-toggle]').first();
    await expect(page.getByText('Arcade audio', { exact: true })).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-pressed', index === 0 ? 'false' : 'true');
    if (index === 0) await toggle.click();
    else await page.getByText('Arcade audio', { exact: true }).click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => window.RetroArcadeAudio.settings.effects)).toBe(true);
    await page.evaluate(() => window.RetroArcadeAudio.tone({ frequency: 440 }));
    expect(await page.evaluate(() => window.testAudio.notes.includes(440))).toBe(true);
    await expect(page.getByLabel('Music', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Mute arcade audio', exact: true }).click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    const count = await page.evaluate(() => window.testAudio.notes.length);
    await page.evaluate(() => window.RetroArcadeAudio.tone({ frequency: 440 }));
    expect(await page.evaluate(() => window.testAudio.notes.length)).toBe(count);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  }
  await page.reload();
  await expect(page.locator('[data-retro-effects-toggle]').first()).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/minigame/claws-vs-paws/index.html');
  // Finish the actual first-visit tutorial and campaign drawer before using header controls.
  await page.getByRole('button',{name:'Got it!',exact:true}).click();
  await page.getByRole('button',{name:'🐾 Paw-some! Got It',exact:true}).click();
  await page.getByRole('button',{name:'Close menu',exact:true}).click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#drawerBackdrop')).toBeHidden();
  await expect(page.getByText('Arcade audio', { exact: true })).toBeVisible();
  await expect(page.locator('#audioEffectsBtn')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#soundToggle')).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Mute arcade audio',exact:true}).click();
  await expect(page.locator('#soundToggle')).toHaveAttribute('aria-pressed','false');
  await page.locator('#soundToggle').click();
  await expect(page.getByRole('button',{name:'Mute arcade audio',exact:true})).toBeVisible();
  await page.getByText('Arcade audio',{exact:true}).click();
  await page.getByLabel('Sound effects',{exact:true}).uncheck();
  expect(await page.evaluate(()=>window.RetroArcadeAudio.settings.effects)).toBe(false);
  await page.goto('/minigame/brick-blitz/index.html');
  await expect(page.locator('[data-retro-effects-toggle]').first()).toHaveAttribute('aria-pressed','false');
  await page.goto('/minigame/retro-classics/index.html?game=2048');
  await expect(page.getByText('Arcade audio', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => Boolean(window.RetroArcadeAudio))).toBe(false);
  expect(music).toEqual([]);
});

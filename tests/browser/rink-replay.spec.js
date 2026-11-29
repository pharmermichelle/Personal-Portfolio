const { expect, test } = require('./fixtures');

// Test-only clock and RNG around the real physics loop, using the first hole only.
const harness = `
window.RinkProof = ({ seed, cadence, offset, transcript }) => {
  let rng = seed >>> 0;
  const originalRandom = Math.random;
  Math.random = () => {
    rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  try {
    state.phase = "play";
    levelIndex = 0;
    resetLevel(0);
    let waiting = 0;
    let tick = 0;
    let frame = 0;
    const shots = [];
    const goal = LEVELS[0].goal;
    while (tick < 3600 && state.phase !== "scored") {
      waiting += cadence[frame++ % cadence.length];
      while (waiting >= 1 && tick < 3600 && state.phase !== "scored") {
        waiting--;
        const next = transcript?.[shots.length];
        if (next?.[0] < tick) throw new Error("Replay skipped a shot");
        if (next?.[0] === tick || (!transcript && speed(state.puck) < .1 && strokes < 24)) {
          if (speed(state.puck) >= .1) throw new Error("Replay shot while the puck is moving");
          const mode = strokes === 0 ? "clear" : strokes === 1 ? "slap" : "wrist";
          const shot = SHOTS[mode];
          const p = state.puck;
          const angle = Math.atan2(goal.y + goal.h / 2 + offset - p.y, goal.x + 25 - p.x);
          const [dirx, diry] = next ? next.slice(2) : [Math.cos(angle), Math.sin(angle)];
          if (next && (next[1] !== mode || Math.abs(Math.hypot(dirx, diry) - 1) > 1e-9)) {
            throw new Error("Invalid replay shot");
          }
          shots.push([tick, mode, dirx, diry]);
          if (shot.needsSkill) {
            startSkillCheck({dirx, diry, v: shot.maxPower, S: shot, mode});
            resolveSkill();
          } else launchShot(dirx, diry, shot.maxPower, shot, mode);
        }
        update(1 / 120);
        tick++;
      }
    }
    return { scored: state.phase === "scored", tick, strokes, shots,
      goalie: [goalie.x, goalie.y, goalie.dir] };
  } finally {
    Math.random = originalRandom;
  }
};
`;

test('first-hole Rink Putt replay produces the same goal tick and strokes at different frame cadences', async ({ page }) => {
  await page.clock.install();
  await page.route('**/minigame/hockey_shooter/script.js*', async route => {
    const response = await route.fetch();
    const source = await response.text();
    await route.fulfill({ response, body: source.replace(/^requestAnimationFrame\(loop\);/m, '') + '\n' + harness });
  });
  await page.goto('/minigame/hockey_shooter/');
  await page.waitForFunction(() => typeof window.RinkProof === 'function');
  const fixture = await page.evaluate(() => {
    for (const offset of [-53, 53, -58, 58, -40, 40]) {
      const result = window.RinkProof({ seed: 7, cadence: [2], offset });
      if (result.scored) return { offset, result };
    }
    return null;
  });
  expect(fixture).not.toBeNull();
  const second = await page.evaluate(transcript => window.RinkProof({ seed: 7, cadence: [1, 4, 3, 2, 5], transcript }), fixture.result.shots);
  expect(second).toMatchObject({ scored: true, strokes: 9, tick: 485 });
  expect(second).toEqual(fixture.result);
  expect(second.strokes).toBe(second.shots.length);
});

test('Rink Putt pointer and touch release use the same delayed skill timing', async ({ page, context, isMobile }) => {
  const inputs = `
let fixtureRelease;
canvas.addEventListener("pointerup", event => {
  const bounds = canvas.getBoundingClientRect();
  fixtureRelease = {
    dx: state.puck.x - (event.clientX - bounds.left) * canvas.width / bounds.width,
    dy: state.puck.y - (event.clientY - bounds.top) * canvas.height / bounds.height,
  };
});
window.RinkInputProof = {
  release: () => fixtureRelease,
  start() {
    levelIndex = 0;
    state.phase = "play";
    resetLevel(0);
    armShot("slap");
    const box = canvas.getBoundingClientRect();
    const screen = (x, y) => ({
      x: box.left + x * box.width / canvas.width,
      y: box.top + y * box.height / canvas.height,
    });
    const puck = state.puck;
    return [screen(puck.x, puck.y), screen(puck.x - 34, puck.y + 18)];
  },
  delay() { for (let i = 0; i < 15; i++) update(1 / 120); },
  snapshot() { return { active: state.skill.active, position: state.skill.pos, strokes, vx: state.puck.vx, vy: state.puck.vy }; },
};
`;
  await page.route('**/minigame/hockey_shooter/script.js*', async route => {
    const response = await route.fetch();
    const source = await response.text();
    await route.fulfill({ response, body: source.replace(/^requestAnimationFrame\(loop\);/m, '') + '\n' + inputs });
  });
  await page.goto('/minigame/hockey_shooter/');
  await page.locator('#game').scrollIntoViewIfNeeded();
  const [puck, release] = await page.evaluate(() => window.RinkInputProof.start());
  if (isMobile) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [puck] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [release] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(puck.x, puck.y);
    await page.mouse.down();
    await page.mouse.move(release.x, release.y);
    await page.mouse.up();
  }
  const snapshot = () => page.evaluate(() => window.RinkInputProof.snapshot());
  await expect.poll(snapshot).toMatchObject({ active: true, strokes: 0, position: 0 });
  const { dx, dy } = await page.evaluate(() => window.RinkInputProof.release());
  // Touch events can be quantized against the emulated viewport. Validate
  // the delivered pull direction and apply the same physics to that pull.
  expect(dx).toBeGreaterThan(20);
  expect(dx).toBeLessThan(50);
  expect(dy).toBeLessThan(0);
  expect(dy).toBeGreaterThan(-35);
  await page.evaluate(() => window.RinkInputProof.delay());
  const timing = Math.sin(15 * 6.5 / 120);
  expect((await snapshot()).position).toBeCloseTo(timing);
  if (isMobile) await page.touchscreen.tap(puck.x, puck.y);
  else await page.mouse.click(puck.x, puck.y);
  const shot = await snapshot();
  expect(shot).toMatchObject({ active: false, strokes: 1 });
  const angle = Math.atan2(dy, dx) + Math.PI / 15 * timing;
  const speed = Math.min(470, Math.hypot(dx, dy) * 10.5);
  expect(shot.vx).toBeCloseTo(speed * Math.cos(angle), 5);
  expect(shot.vy).toBeCloseTo(speed * Math.sin(angle), 5);
});

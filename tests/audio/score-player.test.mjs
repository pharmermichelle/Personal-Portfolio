import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const source = readFileSync(resolve('retro-arcade-score-player.js'), 'utf8');
const scoreSource = readFileSync(resolve('retro-arcade-soundtracks.js'), 'utf8');
// Import as data URLs to run the browser-targeted module under Node without rewriting production files.
const scoreUrl = 'data:text/javascript;base64,' + Buffer.from(scoreSource).toString('base64');
const playerUrl = 'data:text/javascript;base64,' + Buffer.from(source.replace(
  "'./retro-arcade-soundtracks.js'", JSON.stringify(scoreUrl)
)).toString('base64');
const { createScorePlayer } = await import(playerUrl);
class Param {
  setValueAtTime() {}
  setTargetAtTime() {}
  exponentialRampToValueAtTime() {}
}
class Node {
  constructor() { this.gain = new Param(); this.frequency = new Param(); }
  connect() {}
  start() {}
  stop() {}
}
class FakeContext {
  state = 'running';
  currentTime = 0;
  destination = new Node();
  createGain() { return new Node(); }
  createOscillator() { return new Node(); }
  close() { return Promise.resolve(); }
}
test('rejects unknown tracks without starting audio', async () => {
  const player = createScorePlayer({ AudioContextClass: FakeContext });
  await assert.rejects(player.play('unknown'), RangeError);
  assert.equal(player.playing, false);
});
test('plays original score and stops without leaving active state', async () => {
  const player = createScorePlayer({ AudioContextClass: FakeContext });
  await player.play('pixel-rodeo');
  assert.equal(player.playing, true);
  assert.equal(player.track, 'pixel-rodeo');
  player.setVolume(0.4);
  player.setMuted(true);
  player.stop();
  assert.equal(player.playing, false);
  await player.dispose();
});
test('rejects invalid volume and permits replay after disposal', async () => {
  const player = createScorePlayer({ AudioContextClass: FakeContext });
  assert.throws(() => player.setVolume(NaN), RangeError);
  await player.play('heavy-pixel');
  await player.dispose();
  await player.play('arcade-origins');
  assert.equal(player.playing, true);
  await player.dispose();
});

test('stop cancels a pending asynchronous audio unlock', async () => {
  let release;
  class SuspendedContext extends FakeContext {
    state = 'suspended';
    resume() { return new Promise(resolve => { release = resolve; }); }
  }
  const player = createScorePlayer({ AudioContextClass: SuspendedContext });
  const starting = player.play('pixel-rodeo');
  player.stop();
  release();
  await starting;
  assert.equal(player.playing, false);
  await player.dispose();
});
test('a later track wins over an earlier pending audio unlock', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  class SuspendedContext extends FakeContext {
    state = 'suspended';
    resume() { return gate; }
  }
  const player = createScorePlayer({ AudioContextClass: SuspendedContext });
  const first = player.play('pixel-rodeo');
  const second = player.play('neon-overdrive');
  release();
  await Promise.all([first, second]);
  assert.equal(player.track, 'neon-overdrive');
  assert.equal(player.playing, true);
  await player.dispose();
});

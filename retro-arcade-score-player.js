/* Opt-in original score synthesizer. No autoplay, storage, or global audio overrides. */
import { scores } from './retro-arcade-soundtracks.js';

const midiHz = note => 440 * 2 ** ((note - 69) / 12);
export function createScorePlayer({ AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  let context = null;
  let timer = null;
  let generation = 0;
  let active = false;
  let gain = null;
  let track = null;
  let step = 0;
  let nextAt = 0;
  let muted = false;
  let volume = 0.18;
  function stop() {
    active = false;
    generation++;
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if (gain && context) gain.gain.setTargetAtTime(0, context.currentTime, 0.012);
  }
  function note(pitch, when, duration, voice, level) {
    if (!pitch || !context || !gain) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = voice;
    oscillator.frequency.setValueAtTime(midiHz(pitch), when);
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.exponentialRampToValueAtTime(level, when + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(envelope);
    envelope.connect(gain);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.02);
  }
  function schedule(token) {
    if (!active || token !== generation || !context) return;
    const score = scores[track];
    while (nextAt < context.currentTime + 0.15) {
      const beat = score.beat;
      note(score.melody[step % score.melody.length], nextAt, beat * 0.85, score.voice, 0.13);
      if (step % 4 === 0) note(score.bass[Math.floor(step / 4) % score.bass.length], nextAt, beat * 3.5, 'sine', 0.09);
      step++;
      nextAt += beat;
    }
    timer = setTimeout(() => schedule(token), 40);
  }
  async function play(name) {
    if (!Object.hasOwn(scores, name)) throw new RangeError('Unknown soundtrack');
    if (!AudioContextClass) throw new Error('Web Audio is unavailable');
    stop();
    const token = generation;
    if (!context) context = new AudioContextClass();
    if (context.state === 'suspended') await context.resume();
    if (token !== generation) return;
    if (!gain) {
      gain = context.createGain();
      gain.connect(context.destination);
    }
    gain.gain.setValueAtTime(muted ? 0 : volume, context.currentTime);
    track = name;
    step = 0;
    nextAt = context.currentTime + 0.04;
    active = true;
    schedule(token);
  }
  function setVolume(value) {
    if (!Number.isFinite(value)) throw new RangeError('Invalid volume');
    volume = Math.max(0, Math.min(1, value));
    if (gain && context) gain.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.015);
  }
  function setMuted(value) {
    muted = Boolean(value);
    if (gain && context) gain.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.015);
  }
  async function dispose() {
    stop();
    if (context) await context.close();
    context = null;
    gain = null;
  }
  return { play, stop, dispose, setVolume, setMuted, get playing() { return active; }, get track() { return track; } };
}

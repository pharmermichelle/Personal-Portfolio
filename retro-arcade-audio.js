/* Arcade-only Web Audio engine and settings. */
(() => {
  'use strict';
  // Production effects-only entry point; full soundtrack engine remains in PR #39.
  const capability = document.currentScript?.dataset.capability;
  const gameEffects = capability === 'game-effects';
  const externalEffects = capability === 'external-effects';
  if (window.RetroArcadeAudio || (!gameEffects && !externalEffects && capability !== 'simon-effects')) return;
  const tracks = ['pixel-rodeo', 'neon-overdrive', 'heavy-pixel', 'arcade-origins'];
  const key = 'retro-arcade-audio-v1';
  const defaults = { music: false, effects: false, musicVolume: 45, effectsVolume: 70, track: 'pixel-rodeo', shuffle: false, muted: false };
  const volume = (value, fallback) => Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
  function preferences(raw) {
    const value = raw ?? {};
    return {
      music: value.music === true, effects: value.effects === true, shuffle: value.shuffle === true, muted: value.muted === true,
      musicVolume: volume(value.musicVolume, defaults.musicVolume),
      effectsVolume: volume(value.effectsVolume, defaults.effectsVolume),
      track: tracks.includes(value.track) ? value.track : defaults.track,
    };
  }

  let settings = defaults;
  function readSettings() {
    try { settings = preferences(JSON.parse(localStorage.getItem(key))); } catch { settings = defaults; }
  }
  readSettings();
  let context, fxBus, pendingResume;
  let activated = false, adVisible = window.retroArcadeRewardedVisible === true, pagePaused = false;
  let effectsVersion = 0;
  const samples = new Map(), playing = new Set();
  const paused = () => document.hidden || pagePaused || adVisible || location.hash === '#google_vignette';
  const playable = () => activated && !settings.muted && !paused() && context?.state === 'running';
  const canPlayEffects = () => playable() && settings.effects && settings.effectsVolume > 0;

  function playTone(bus, { frequency, duration = .1, level = .05, type = 'square' }, at = context.currentTime) {
    const note = context.createOscillator();
    const envelope = context.createGain();
    note.type = type;
    note.frequency.value = frequency;
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(level, at + Math.min(.008, duration / 2));
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    note.connect(envelope).connect(bus);
    note.onended = () => { note.disconnect(); envelope.disconnect(); };
    note.start(at);
    note.stop(at + duration);
  }

  async function sample(path, { rate = 1, level = 1 } = {}) {
    if (!gameEffects || !canPlayEffects()) return;
    const version = effectsVersion;
    const url = new URL(path, location.href);
    if (url.origin !== location.origin) return;
    if (!samples.has(url.href)) {
      samples.set(url.href, fetch(url).then(response => {
        if (!response.ok) throw new Error('Audio asset unavailable');
        return response.arrayBuffer();
      }).then(bytes => context.decodeAudioData(bytes)).catch(error => {
        samples.delete(url.href); throw error;
      }));
    }
    const buffer = await samples.get(url.href);
    if (!canPlayEffects() || version !== effectsVersion) return;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer; source.playbackRate.value = rate; gain.gain.value = level;
    source.connect(gain).connect(fxBus);
    playing.add(source);
    source.addEventListener('ended', () => {
      playing.delete(source); source.disconnect(); gain.disconnect();
    }, { once: true });
    source.start();
    return source;
  }

  function updatePlayback() {
    if (fxBus) fxBus.gain.value = canPlayEffects() ? settings.effectsVolume / 100 : 0;
    if (!canPlayEffects()) {
      effectsVersion++;
      for (const source of playing) { try { source.stop(); } catch {} }
      playing.clear();
    }
  }

  function unlock() {
    if (externalEffects) return; // Game retains its own audio graph; share preferences only.
    if (!activated || settings.muted || paused() || !settings.effects) return;
    try {
      if (!context) {
        const AudioEngine = window.AudioContext || window.webkitAudioContext;
        if (!AudioEngine) return;
        context = new AudioEngine();
        fxBus = context.createGain();
        fxBus.gain.value = 0;
        fxBus.connect(context.destination);
        context.addEventListener('statechange', updatePlayback);
      }
      if (context.state === 'running') updatePlayback();
      else if (!pendingResume) pendingResume = context.resume().then(updatePlayback).catch(() => {}).finally(() => { pendingResume = null; });
    } catch { /* Browser audio is optional. */ }
  }

  function sync(previous) {
    unlock();
    updatePlayback();
    window.dispatchEvent(new Event('retro-arcade-audio-settings'));
  }

  function configure(changes) {
    const previous = settings;
    settings = preferences({ ...settings, ...changes });
    try { localStorage.setItem(key, JSON.stringify(settings)); } catch {}
    sync(previous);
  }

  function gesture(event) {
    if (!event.isTrusted) return;
    activated = true;
    if (!playable()) unlock();
  }
  for (const type of ['pointerup', 'click', 'keydown']) window.addEventListener(type, gesture, { capture: true, passive: true });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    const previous = settings;
    readSettings();
    sync(previous);
  });
  function lifecycle() { updatePlayback(); if (!paused()) unlock(); }
  document.addEventListener('visibilitychange', lifecycle);
  window.addEventListener('hashchange', lifecycle);
  window.addEventListener('pagehide', () => { pagePaused = true; lifecycle(); });
  window.addEventListener('pageshow', () => { pagePaused = false; lifecycle(); });
  window.addEventListener('retro-arcade-rewarded-visibility', event => { adVisible = event.detail === true; lifecycle(); });

  window.RetroArcadeAudio = Object.freeze({
    get settings() { return { ...settings }; },
    configure,
    sample,
    cue() { /* Generic sampled fanfares belong to the unreleased full-audio engine. */ },
    get effectsOutput() { return canPlayEffects() ? { context, bus: fxBus } : null; },
    tone(options) { if (canPlayEffects()) playTone(fxBus, options); },
  });

  function mount() {
    const root = document.getElementById('retro-arcade-header')?.shadowRoot;
    const anchor = root?.querySelector('.bar') ?? document.querySelector('[data-retro-audio]');
    if (!anchor) return;
    const shell = document.createElement('div');
    const ui = shell.attachShadow({ mode: 'open' });
    ui.innerHTML = `<style>
      :host{display:block;color:#f1f5ff;font:600 14px system-ui,sans-serif}
      details{position:relative;background:#11263f;border-bottom:1px solid #426482;padding:0 12px}
      summary{width:max-content;max-width:100%;padding:12px 0;cursor:pointer;min-height:20px}
      section{width:min(100%,26rem);display:grid;gap:6px;padding:0 0 12px}
      label{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}
      input[type=range]{width:min(50%,13rem);min-height:32px}
      input[type=checkbox]{width:22px;height:22px}select{min-height:44px;max-width:56%;font:inherit}
      .quick{display:flex;justify-content:flex-end;background:#11263f;padding:0 12px}
      .mute{min-height:44px;padding:0 10px;background:transparent;color:inherit;border:0;font:inherit;cursor:pointer}
      :focus-visible{outline:2px solid #ffdd7f;outline-offset:2px}
    </style>
    <div class="quick"><button type="button" class="mute" aria-pressed="false">Mute arcade audio</button></div>
    <details><summary>Arcade audio</summary><section aria-label="Arcade audio settings">
      
      <label>Sound effects <input type="checkbox" name="effects"></label>
      <label>Effects volume <input type="range" name="effectsVolume" min="0" max="100"></label>
      
    </section></details>`;
    const controls = ui.querySelectorAll('input, select');
    const mute = ui.querySelector('.mute');
    mute.addEventListener('click', () => configure({ muted: !settings.muted }));
    function render() {
      mute.setAttribute('aria-pressed', String(settings.muted));
      mute.textContent = settings.muted ? 'Unmute arcade audio' : 'Mute arcade audio';
      for (const control of controls) {
        if (control.type === 'checkbox') control.checked = settings[control.name];
        else control.value = settings[control.name];
      }
      for (const button of document.querySelectorAll('[data-retro-effects-toggle]')) {
        const enabled = settings.effects && !settings.muted;
        button.setAttribute('aria-pressed', String(enabled));
        const label = enabled ? 'Sound on' : 'Sound off';
        button.setAttribute('aria-label', label);
        button.textContent = button.dataset.retroEffectsToggle === 'icon' ? (enabled ? '🔊' : '🔇') : label;
      }
    }
    for (const control of controls) {
      control.addEventListener(control.type === 'range' ? 'input' : 'change', () => {
        const value = control.type === 'checkbox' ? control.checked : control.type === 'range' ? control.valueAsNumber : control.value;
        configure(control.name === 'track' ? { track: value, shuffle: false } : { [control.name]: value });
      });
    }
    document.addEventListener('click', event => {
      if (!event.target.closest?.('[data-retro-effects-toggle]')) return;
      const enabled = settings.effects && !settings.muted;
      configure(enabled ? { effects: false } : { effects: true, muted: false });
    });
    window.addEventListener('retro-arcade-audio-settings', render);
    anchor.after(shell);
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();

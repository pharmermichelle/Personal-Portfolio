/* Arcade-only Web Audio engine and settings. */
(() => {
  'use strict';
  if (window.RetroArcadeAudio) return;
  const base = new URL('./', document.currentScript.src);
  const tracks = {
    'pixel-rodeo': 'Pixel Rodeo',
    'neon-overdrive': 'Neon Overdrive',
    'heavy-pixel': 'Heavy Pixel',
    'arcade-origins': 'Arcade Origins',
  };
  const key = 'retro-arcade-audio-v1';
  const defaults = { music: false, effects: false, musicVolume: 45, effectsVolume: 70, track: 'pixel-rodeo', shuffle: false };
  const volume = (value, fallback) => Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
  function preferences(raw) {
    const value = raw ?? {};
    return {
      music: value.music === true, effects: value.effects === true, shuffle: value.shuffle === true,
      musicVolume: volume(value.musicVolume, defaults.musicVolume),
      effectsVolume: volume(value.effectsVolume, defaults.effectsVolume),
      track: Object.hasOwn(tracks, value.track) ? value.track : defaults.track,
    };
  }

  let settings = defaults;
  function readSettings() {
    try { settings = preferences(JSON.parse(localStorage.getItem(key))); } catch { settings = defaults; }
  }
  readSettings();
  let context, fxBus, musicBus, soundtrack, scoreRequest, activeTrack, timer, position, nextNote, pendingResume;
  let activated = false, adVisible = window.retroArcadeRewardedVisible === true, pagePaused = false;
  const samples = new Map();
  const paused = () => document.hidden || pagePaused || adVisible || location.hash === '#google_vignette';
  const playable = () => activated && !paused() && context?.state === 'running';
  const canPlayEffects = () => playable() && settings.effects && settings.effectsVolume > 0;
  const canPlayMusic = () => playable() && settings.music && settings.musicVolume > 0;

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

  function stopMusic() {
    clearInterval(timer);
    timer = null;
    musicBus?.disconnect();
    musicBus = null;
    activeTrack = null;
  }

  function choose(exclude) {
    if (!settings.shuffle) return settings.track;
    const choices = Object.keys(tracks).filter(id => id !== exclude);
    return choices[Math.floor(Math.random() * choices.length)];
  }

  function schedule() {
    if (!canPlayMusic()) { stopMusic(); return; }
    if (position === soundtrack[activeTrack].melody.length && settings.shuffle) {
      if (context.currentTime >= nextNote) startMusic(choose(activeTrack));
      return;
    }
    if (nextNote < context.currentTime) nextNote = context.currentTime + .02;
    const score = soundtrack[activeTrack];
    while (nextNote < context.currentTime + .13) {
      if (position === score.melody.length) {
        if (settings.shuffle) return;
        position = 0;
      }
      const step = score.melody[position];
      const duration = score.beat * .92;
      if (step) playTone(musicBus, { frequency: 440 * 2 ** ((step - 69) / 12), type: score.voice, level: .065, duration }, nextNote);
      if (position % 4 === 0) {
        const bass = score.bass[Math.floor(position / 4) % score.bass.length];
        playTone(musicBus, { frequency: 440 * 2 ** ((bass - 69) / 12), type: 'triangle', level: .07, duration }, nextNote);
      }
      position++;
      nextNote += score.beat;
    }
  }

  function startMusic(id) {
    stopMusic();
    activeTrack = id;
    position = 0;
    nextNote = context.currentTime + .02;
    musicBus = context.createGain();
    musicBus.gain.value = settings.musicVolume / 100;
    musicBus.connect(context.destination);
    timer = setInterval(schedule, 45);
  }

  function updatePlayback() {
    if (fxBus) fxBus.gain.value = canPlayEffects() ? settings.effectsVolume / 100 : 0;
    if (!canPlayMusic()) { stopMusic(); return; }
    if (musicBus) { musicBus.gain.value = settings.musicVolume / 100; return; }
    if (soundtrack) { startMusic(choose()); return; }
    scoreRequest ??= import(new URL('retro-arcade-soundtracks.js?v=1', base)).then(({ scores }) => {
      soundtrack = scores;
      updatePlayback();
    }).catch(() => { scoreRequest = null; });
  }

  function unlock() {
    if (!activated || paused() || (!settings.music && !settings.effects)) return;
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
    if (previous.track !== settings.track || previous.shuffle !== settings.shuffle) stopMusic();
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
    get effectsOutput() { return canPlayEffects() ? { context, bus: fxBus } : null; },
    tone(options) {
      if (canPlayEffects()) playTone(fxBus, options);
    },
    async sample(path, { rate = 1, level = 1 } = {}) {
      if (!canPlayEffects()) return;
      const pathUrl = new URL(path, location.href);
      if (pathUrl.origin !== location.origin) return;
      if (!samples.has(pathUrl.href)) {
        samples.set(pathUrl.href, fetch(pathUrl).then(response => {
          if (!response.ok) throw new Error('Audio sample unavailable');
          return response.arrayBuffer();
        }).then(bytes => context.decodeAudioData(bytes)).catch(error => {
          samples.delete(pathUrl.href);
          throw error;
        }));
      }
      const buffer = await samples.get(pathUrl.href);
      if (!canPlayEffects()) return;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      gain.gain.value = level;
      source.connect(gain).connect(fxBus);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start();
    },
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
      :focus-visible{outline:2px solid #ffdd7f;outline-offset:2px}
    </style>
    <details><summary>Arcade audio</summary><section aria-label="Arcade audio settings">
      <label>Music <input type="checkbox" name="music"></label>
      <label>Music volume <input type="range" name="musicVolume" min="0" max="100"></label>
      <label>Sound effects <input type="checkbox" name="effects"></label>
      <label>Effects volume <input type="range" name="effectsVolume" min="0" max="100"></label>
      <label>Soundtrack <select name="track"></select></label>
      <label>Shuffle soundtracks <input type="checkbox" name="shuffle"></label>
    </section></details>`;
    const soundtrackMenu = ui.querySelector('select');
    for (const [id, title] of Object.entries(tracks)) soundtrackMenu.add(new Option(title, id));
    const controls = ui.querySelectorAll('input, select');
    function render() {
      for (const control of controls) {
        if (control.type === 'checkbox') control.checked = settings[control.name];
        else control.value = settings[control.name];
      }
      for (const button of document.querySelectorAll('[data-retro-effects-toggle]')) {
        button.setAttribute('aria-pressed', String(settings.effects));
        const label = settings.effects ? 'Sound on' : 'Sound off';
        button.setAttribute('aria-label', label);
        button.textContent = button.dataset.retroEffectsToggle === 'icon' ? (settings.effects ? '🔊' : '🔇') : label;
      }
    }
    for (const control of controls) {
      control.addEventListener(control.type === 'range' ? 'input' : 'change', () => {
        const value = control.type === 'checkbox' ? control.checked : control.type === 'range' ? control.valueAsNumber : control.value;
        configure(control.name === 'track' ? { track: value, shuffle: false } : { [control.name]: value });
      });
    }
    document.addEventListener('click', event => {
      if (event.target.closest?.('[data-retro-effects-toggle]')) configure({ effects: !settings.effects });

    });
    window.addEventListener('retro-arcade-audio-settings', render);
    anchor.after(shell);
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();

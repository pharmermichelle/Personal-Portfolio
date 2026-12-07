/* Arcade-only Web Audio engine and settings. */
(() => {
  'use strict';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  let preview = window.RETRO_ARCADE_AUDIO_PREVIEW === true;
  if (local) {
    try {
      if (new URLSearchParams(location.search).get('audio-preview') === '1') sessionStorage.setItem('retro-audio-preview', '1');
      preview ||= sessionStorage.getItem('retro-audio-preview') === '1';
    } catch {}
  }
  const fullAudio = preview || window.RETRO_ARCADE_AUDIO_ENABLED === true;
  const simonEffects = document.currentScript.dataset.capability === 'simon-effects';
  const gameEffects = document.currentScript.dataset.capability === 'game-effects';
  if (window.RetroArcadeAudio || (!fullAudio && !simonEffects && !gameEffects)) return;
  if (preview) document.documentElement.dataset.retroAudioPreview = '';
  const base = new URL('./', document.currentScript.src);
  const tracks = {
    'pixel-rodeo': 'Pixel Rodeo',
    'neon-overdrive': 'Neon Overdrive',
    'heavy-pixel': 'Heavy Pixel',
    'arcade-origins': 'Arcade Origins',
  };
  const assets = new URL('retro-audio-assets/', base);
  let manifestRequest;
  function manifest() {
    manifestRequest ??= fetch(new URL('audio-manifest.json', assets)).then(response => {
      if (!response.ok) throw new Error('Audio manifest unavailable');
      return response.json();
    }).catch(error => { manifestRequest = null; throw error; });
    return manifestRequest;
  }
  const key = 'retro-arcade-audio-v1';
  const defaults = { music: false, effects: false, musicVolume: 45, effectsVolume: 70, track: 'pixel-rodeo', shuffle: false, muted: false };
  const volume = (value, fallback) => Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
  function preferences(raw) {
    const value = raw ?? {};
    return {
      music: value.music === true, effects: value.effects === true, shuffle: value.shuffle === true, muted: value.muted === true,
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
  let musicLoad, musicSource, effectsVersion = 0, pendingCue, activeCueSource, activeCuePriority = 0, lastClick = -Infinity;
  const heard = new Set();
  const priorities = {
    'ui-click': 1, 'countdown-tick': 1, 'game-start': 2, 'game-over': 2, success: 2, error: 2,
    'xp-earned': 3, 'daily-record': 4, 'level-up': 5, 'wearable-unlocked': 6,
    'achievement-unlocked': 6, 'leaderboard-first': 6,
  };
  const paused = () => document.hidden || pagePaused || adVisible || location.hash === '#google_vignette';
  const playable = () => activated && !settings.muted && !paused() && context?.state === 'running';
  const canPlayEffects = () => playable() && settings.effects && settings.effectsVolume > 0;
  const canPlayMusic = () => fullAudio && playable() && settings.music && settings.musicVolume > 0;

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
    musicLoad?.abort();
    musicLoad = null;
    if (musicSource) {
      musicSource.onended = null;
      musicSource.stop();
      musicSource.disconnect();
      musicSource = null;
    }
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
      if (context.currentTime >= nextNote) void startTrack(choose(activeTrack));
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

  function startSynth(id) {
    stopMusic();
    activeTrack = id;
    position = 0;
    nextNote = context.currentTime + .02;
    musicBus = context.createGain();
    musicBus.gain.value = settings.musicVolume / 100;
    musicBus.connect(context.destination);
    timer = setInterval(schedule, 45);
  }

  async function decode(url, signal) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Audio asset unavailable');
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async function startTrack(id) {
    stopMusic();
    const request = new AbortController();
    musicLoad = request;
    const current = () => musicLoad === request && canPlayMusic();
    try {
      const track = (await manifest()).music.find(item => item.id === id);
      if (!current()) return;
      let buffer;
      for (const path of track.sources) {
        try { buffer = await decode(new URL(path, assets), request.signal); break; }
        catch { if (!current()) return; }
      }
      if (!buffer) throw new Error('No compatible recording');
      if (!current()) return;
      const source = context.createBufferSource();
      const volume = context.createGain();
      volume.gain.value = settings.musicVolume / 100;
      volume.connect(context.destination);
      musicBus = volume;
      musicSource = source;
      source.buffer = buffer;
      source.loop = !settings.shuffle;
      source.loopStart = track.loopStartSeconds;
      source.loopEnd = Math.min(buffer.duration, track.loopEndSeconds);
      source.connect(volume);
      source.onended = () => {
        if (musicSource !== source) return;
        musicSource = null;
        source.disconnect();
        if (canPlayMusic()) void startTrack(choose(id));
      };
      if (source.loop) source.start();
      else source.start(0, source.loopStart, source.loopEnd - source.loopStart);
    } catch {
      if (!current()) return;
      try {
        scoreRequest ??= import(new URL('retro-arcade-soundtracks.js?v=1', base));
        soundtrack = (await scoreRequest).scores;
        if (current()) startSynth(id);
      } catch { scoreRequest = null; }
    } finally {
      if (musicLoad === request) musicLoad = null;
    }
  }

  function updatePlayback() {
    if (fxBus) fxBus.gain.value = canPlayEffects() ? settings.effectsVolume / 100 : 0;
    if (!canPlayEffects()) {
      effectsVersion++;
      pendingCue = null;
      activeCueSource?.stop();
      activeCueSource = null;
      activeCuePriority = 0;
    }
    if (!canPlayMusic()) { stopMusic(); return; }
    if (musicBus) { musicBus.gain.value = settings.musicVolume / 100; return; }
    if (!musicLoad) void startTrack(choose());
  }

  function unlock() {
    if (!activated || settings.muted || paused() || (!(fullAudio && settings.music) && !settings.effects)) return;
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

  const quietForFanfares = () => activeCuePriority < 3 && (pendingCue?.priority ?? 0) < 3;
  async function sample(path, { rate = 1, level = 1, shouldPlay = quietForFanfares } = {}) {
    if ((!fullAudio && !gameEffects) || !canPlayEffects()) return;
    const version = effectsVersion;
    const pathUrl = new URL(path, location.href);
    if (pathUrl.origin !== location.origin) return;
    if (!samples.has(pathUrl.href)) {
      samples.set(pathUrl.href, decode(pathUrl).catch(error => {
        samples.delete(pathUrl.href);
        throw error;
      }));
    }
    const buffer = await samples.get(pathUrl.href);
    if (!canPlayEffects() || version !== effectsVersion || !shouldPlay()) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level;
    source.connect(gain).connect(fxBus);
    source.addEventListener('ended', () => { source.disconnect(); gain.disconnect(); }, { once: true });
    source.start();
    return source;
  }

  function cue(id, eventId) {
    if (!fullAudio || !canPlayEffects() || !Object.hasOwn(priorities, id)) return;
    const priority = priorities[id];
    if (eventId) {
      const receipt = id + ':' + eventId;
      if (heard.has(receipt)) return;
      if (heard.size >= 200) heard.delete(heard.values().next().value);
      heard.add(receipt);
    }
    if (priority < activeCuePriority || (pendingCue && priority < pendingCue.priority)) return;
    const cueRequest = { priority };
    pendingCue = cueRequest;
    const current = () => pendingCue === cueRequest && canPlayEffects();
    void manifest().then(pack => {
      if (!current()) return;
      const path = pack.sfx.find(item => item.id === id)?.source;
      if (!path) return;
      return sample(new URL(path, assets), { shouldPlay: () => {
        if (!current()) return false;
        activeCueSource?.stop();
        activeCueSource = null;
        activeCuePriority = priority;
        return true;
      }});
    }).then(source => {
      if (!source) return;
      if (!current()) { source.stop(); return; }
      activeCueSource = source;
      source.addEventListener('ended', () => {
        if (activeCueSource === source) { activeCueSource = null; activeCuePriority = 0; }
      }, { once: true });
    }).catch(() => {}).finally(() => { if (pendingCue === cueRequest) pendingCue = null; });
  }

  window.RetroArcadeAudio = Object.freeze({
    get settings() { return { ...settings }; },
    configure,
    sample,
    cue,
    get effectsOutput() { return canPlayEffects() && quietForFanfares() ? { context, bus: fxBus } : null; },
    tone(options) { if (canPlayEffects() && quietForFanfares()) playTone(fxBus, options); },
  });

  window.addEventListener('retro-level-xp', event => {
    const result = event.detail;
    if (result?.type === 'award' && result.amount > 0) cue('xp-earned', result.gameId + ':' + result.level);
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
      ${fullAudio ? `<label>Music <input type="checkbox" name="music"></label>
      <label>Music volume <input type="range" name="musicVolume" min="0" max="100"></label>` : ""}
      <label>Sound effects <input type="checkbox" name="effects"></label>
      <label>Effects volume <input type="range" name="effectsVolume" min="0" max="100"></label>
      ${fullAudio ? `<label>Soundtrack <select name="track"></select></label>
      <label>Shuffle soundtracks <input type="checkbox" name="shuffle"></label>` : ""}
    </section></details>`;
    const soundtrackMenu = ui.querySelector('select');
    if (soundtrackMenu) for (const [id, title] of Object.entries(tracks)) soundtrackMenu.add(new Option(title, id));
    const controls = ui.querySelectorAll('input, select');
    const mute = ui.querySelector('.mute');
    mute.addEventListener('click', () => configure({ muted: !settings.muted }));
    if (preview) {
      const select = document.createElement('select');
      select.setAttribute('aria-label', 'Preview effect');
      for (const id of Object.keys(priorities)) select.add(new Option(id, id));
      const play = document.createElement('button');
      play.type = 'button';
      play.textContent = 'Play selected effect';
      play.addEventListener('click', () => cue(select.value));
      ui.querySelector('section').append(select, play);
    }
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
      if (event.target.closest?.('[data-retro-effects-toggle]')) {
        const enabled = settings.effects && !settings.muted;
        configure(enabled ? { effects: false } : { effects: true, muted: false });
      }
      if (event.isTrusted && event.composedPath().some(node => node.matches?.('button, summary, [role="button"]')) &&
        performance.now() - lastClick >= 150) {
        lastClick = performance.now();
        cue('ui-click');
      }

    });
    window.addEventListener('retro-arcade-audio-settings', render);
    anchor.after(shell);
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();

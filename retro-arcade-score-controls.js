/* Optional soundtrack controls; never starts music without a user click. */
import { createScorePlayer } from './retro-arcade-score-player.js';

const audio = window.RetroArcadeAudio;
const anchor = document.querySelector('[data-retro-score-controls]');
if (anchor && audio) {
  const player = createScorePlayer();
  let playbackRequest = 0;
  const names = {
    'pixel-rodeo': 'Pixel Rodeo',
    'neon-overdrive': 'Neon Overdrive',
    'heavy-pixel': 'Heavy Pixel',
    'arcade-origins': 'Arcade Origins',
  };
  const root = anchor.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host{display:block;font:600 14px system-ui;color:#fff8ff}
    .panel{background:#211449;border:1px solid #71649a;border-radius:12px;padding:12px;display:grid;gap:10px}
    label{display:flex;gap:10px;align-items:center;justify-content:space-between}
    button,select{min-height:44px;background:#34245f;color:#fff8ff;border:1px solid #b8a3eb;border-radius:9px;padding:6px 12px;font:inherit}
    input{accent-color:#4eeaff;min-height:44px;max-width:50%}
    button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #ffdc75;outline-offset:2px}
  </style><div class="panel" aria-label="Arcade music">
    <label>Original soundtrack <select aria-label="Soundtrack"></select></label>
    <label>Music volume <input type="range" min="0" max="100" aria-label="Music volume"></label>
    <button type="button">Play soundtrack</button><span role="status" aria-live="polite"></span>
  </div>`;
  const select = root.querySelector('select');
  for (const [id, label] of Object.entries(names)) select.add(new Option(label, id));
  const volume = root.querySelector('input');
  const button = root.querySelector('button');
  const status = root.querySelector('[role=status]');
  const paused = () => document.hidden || window.retroArcadeRewardedVisible === true || location.hash === '#google_vignette';
  function sync() {
    const settings = audio.settings;
    select.value = names[settings.track] ? settings.track : 'pixel-rodeo';
    volume.value = settings.musicVolume;
    player.setVolume(settings.musicVolume / 100 * 0.25);
    player.setMuted(settings.muted);
    if (settings.muted || paused()) { playbackRequest++; player.stop(); button.textContent = 'Play soundtrack'; }
  }
  select.addEventListener('change', () => {
    audio.configure({ track: select.value });
    playbackRequest++;
    player.stop();
    button.textContent = 'Play soundtrack';
  });
  volume.addEventListener('input', () => audio.configure({ musicVolume: Number(volume.value) }));
  button.addEventListener('click', async () => {
    if (player.playing) {
      playbackRequest++;
      player.stop();
      button.textContent = 'Play soundtrack';
      status.textContent = 'Music stopped.';
      return;
    }
    if (paused()) return;
    const request = ++playbackRequest;
    try {
      audio.configure({ muted: false, track: select.value });
      await player.play(select.value);
      if (request !== playbackRequest || !player.playing) return;
      button.textContent = 'Stop soundtrack';
      status.textContent = 'Playing ' + names[select.value] + '.';
    } catch {
      status.textContent = 'Music unavailable on this device.';
    }
  });
  window.addEventListener('retro-arcade-audio-settings', sync);
  window.addEventListener('storage', event => { if (event.key === 'retro-arcade-audio-v1') sync(); });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('retro-arcade-rewarded-visibility', sync);
  window.addEventListener('pagehide', () => {
    playbackRequest++;
    player.stop();
    button.textContent = 'Play soundtrack';
    void player.dispose();
  });
  sync();
}

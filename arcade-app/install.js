(() => {
  const path = location.pathname;
  if (!path.startsWith('/gamehub/') && !['/retro-game-hub.html','/retro-player-profile.html'].includes(path)) return;
  const button = document.getElementById('install-arcade');
  const help = document.getElementById('install-arcade-help');
  const update = document.getElementById('arcade-update');
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  document.body.classList.add('arcade-installed');
  let prompt, registration, applying = false;
  if (button) button.hidden = standalone();
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
  });
  window.addEventListener('appinstalled', () => { if (button) button.hidden = true; if (help) help.hidden = true; button?.setAttribute('aria-expanded', 'false'); });
  button?.addEventListener('click', async () => {
    if (prompt) {
      const current = prompt;
      prompt = undefined;
      try { await current.prompt(); return; } catch { /* Show instructions below. */ }
    }
    if (!help) return;
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const steps = apple
      ? ['Open this page in Safari.', 'Tap Share → Add to Home Screen.', 'Launch Arcade from your home screen.']
      : ['Open in Chrome or Edge.', 'Tap ⋮ (browser menu) → Install app or Add to Home screen.', 'In a social app? Open in your regular browser first.'];
    const list = document.createElement('ul');
    for (const step of steps) {
      const item = document.createElement('li');
      item.textContent = step;
      list.append(item);
    }
    const note = document.createElement('p');
    note.className = 'arcade-install-note';
    note.textContent = 'Already installed? Launch Arcade from your home screen.';
    help.replaceChildren(list, note);
    help.hidden = false;
    button?.setAttribute('aria-expanded', 'true');
  });
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/arcade-sw.js', {scope:'/gamehub/', updateViaCache:'none'}).then(result => {
    registration = result;
    const reveal = () => { if (update && navigator.serviceWorker.controller) update.hidden = false; };
    if (result.waiting) reveal();
    result.addEventListener('updatefound', () => {
      const worker = result.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed') reveal(); });
    });
  }).catch(() => {});
  update?.addEventListener('click', () => {
    if (!registration?.waiting) return;
    applying = true;
    registration.waiting.postMessage({ type: 'activate-update' });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (applying) location.reload(); });
})();

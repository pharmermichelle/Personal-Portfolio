(() => {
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
  window.addEventListener('appinstalled', () => { if (button) button.hidden = true; if (help) help.hidden = true; });
  button?.addEventListener('click', async () => {
    if (prompt) {
      const current = prompt;
      prompt = undefined;
      try { await current.prompt(); return; } catch { /* Show instructions below. */ }
    }
    help.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? 'Open this page in Safari. Tap Share, then Add to Home Screen.'
      : 'Open this page in Chrome, Edge, or another supported browser. Choose Install app or Add to Home screen in its menu. If you are in an in-app browser, open the page in your regular browser first.';
    help.hidden = false;
  });
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/arcade-sw.js').then(result => {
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

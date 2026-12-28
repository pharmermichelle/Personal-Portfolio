// Public information pages only. Never include this loader in an app shell.
(() => {
  if (location.origin !== 'https://michellew.io' ||
      !['/projects.html','/projects/rambling/','/projects/rambling/index.html','/projects/clearledger/','/projects/clearledger/index.html'].includes(location.pathname) ||
      location.search || window.top !== window.self) return;
  const slot = document.querySelector('.public-sponsor ins.adsbygoogle');
  if (!slot) return;
  const load = () => {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + slot.dataset.adClient;
    script.onload = () => (window.adsbygoogle = window.adsbygoogle || []).push({});
    document.head.append(script);
  };
  if (!window.IntersectionObserver) return load();
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      load();
    }
  }, {rootMargin:'300px'});
  observer.observe(slot);
})();

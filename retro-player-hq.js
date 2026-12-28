(() => {
  const host = document.querySelector('[data-hub-nav]');
  const locationId = host.dataset.hubNav;
  const routes = new Map([
    ['games', 'Games'], ['scores', 'Scores'], ['profile', 'My Profile'],
    ['wardrobe', 'My Closet'], ['studio', 'Avatar Studio'], ['trophy-room', 'Trophy Room'],
    ['game-stats', 'My Stats'], ['card-press', 'Player Cards'], ['privacy', 'Settings & Privacy']
  ]);
  const url = id => id === 'games' ? 'retro-game-hub.html' :
    id === 'scores' ? 'retro-leaderboards.html' :
    (locationId === 'profile' ? '' : 'retro-player-profile.html') + '#' + id;
  const link = id => {
    const a = document.createElement('a');
    a.href = url(id);
    a.dataset.destination = id;
    a.textContent = routes.get(id);
    return a;
  };
  host.innerHTML = `
    <nav class="hq-bar" aria-label="Arcade shortcuts">
      <button aria-label="Open arcade menu" aria-expanded="false" aria-haspopup="dialog" aria-controls="hq-menu">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
      </button>
    </nav>
    <dialog id="hq-menu" aria-labelledby="hq-menu-label">
      <div><strong id="hq-menu-label">Arcade menu</strong><button aria-label="Close arcade menu" autofocus>×</button></div>
      <nav aria-label="Player HQ"></nav>
    </dialog>`;
  const menu = host.querySelector('dialog');
  const trigger = host.querySelector('.hq-bar button');
  const bar = trigger.parentElement;
  bar.append(link('games'), link('scores'));
  const home = link('profile');
  home.textContent = 'HQ';
  home.setAttribute('aria-label','Player HQ home');
  bar.append(home);
  for (const id of routes.keys()) menu.querySelector('nav').append(link(id));
  trigger.onclick = () => {
    menu.showModal();
    trigger.setAttribute('aria-expanded','true');
  };
  menu.onclick = event => {
    if (event.target.closest('a,button')) menu.close();
  };
  menu.onclose = () => {
    trigger.setAttribute('aria-expanded','false');
    if (document.activeElement === document.body) trigger.focus({preventScroll:true});
  };
  const mark = current => {
    for (const a of host.querySelectorAll('a')){
      if (a.dataset.destination === current) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
  };
  if (locationId !== 'profile') return mark(locationId);

  // Keep one account session and intact draft controls across hash routes.
  const title = document.getElementById('hq-title');
  const studio = document.getElementById('studio-switch');
  const aliases = new Map([['badges','trophy-room'],['settings','privacy'],['stats','game-stats'],
    ['cards','card-press'],['avatar-studio','studio'],['main','profile']]);
  function route(changed){
    const hash = location.hash.slice(1);
    const target = document.getElementById(aliases.get(hash) || hash);
    const page = target?.closest('[data-page]') || document.getElementById('profile');
    const id = page.dataset.page;
    const inStudio = ['studio','wardrobe','character-creator'].includes(id);
    const section = inStudio && id !== 'wardrobe' ? 'studio' : id;
    for (const panel of document.querySelectorAll('[data-page]')) panel.hidden = panel !== page;
    studio.hidden = !inStudio;
    for (const a of studio.querySelectorAll('a')){
      if (a.hash === '#'+id) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    mark(section);
    title.textContent = routes.get(section);
    document.title = title.textContent + ' · Player HQ | Retro Game Hub';
    const status = document.getElementById('save-status');
    status.hidden = id !== 'privacy' && id !== 'character-creator';
    if (id === 'privacy') document.getElementById('name-editor').after(status);
    else document.getElementById('character-creator').append(status);
    const nested = target && page.contains(target) && page !== target;
    if (nested && target.closest('details')) target.closest('details').open = true;
    if (changed && !document.querySelector('dialog[open]')) title.focus({preventScroll:true});
    if (nested) target.scrollIntoView({behavior:'instant'});
    else if (changed || hash) window.scrollTo({top:0,behavior:'instant'});
  }
  window.addEventListener('hashchange',()=>route(true));
  route(false);
})();

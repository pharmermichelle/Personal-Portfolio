(() => {
  const el = id => document.getElementById(id);
  const buttons = [...document.querySelectorAll('.stations button')];
  const symbols = ['●', '▲', '★'];
  const names = ['Circle', 'Triangle', 'Star'];
  const colors = ['#51fbe3', '#ff79bc', '#ffda64'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let random = Math.random;
  const pick = () => Math.floor(random() * 3);
  const proof = [];
  const rewards = verifiedRun('neon-dispatch', ({seed}) => {
    random = retroRunRandom(seed);
    next = pick();
    update();
  });
  const digits = n => String(n).padStart(5, '0');
  const prefix = 'neon-dispatch:';
  const saved = new Map();
  function read(key) {
    try { return localStorage.getItem(prefix + key) ?? saved.get(key); }
    catch { return saved.get(key); }
  }
  function store(key, value) {
    saved.set(key, value);
    try { localStorage.setItem(prefix + key, value); } catch { /* Session only. */ }
  }

  // A tiny skyline built from SVG blocks, independent of the playfield.
  function block(x, y, width, height, fill) {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    for (const [key,value] of Object.entries({x,y,width,height,fill})) rect.setAttribute(key,value);
    el('city').append(rect);
  }
  for (let i=0; i<35; i++) block(i*17, (i*47)%84, 3, 3, '#fff6be');
  for (let i=0; i<20; i++) {
    const y = 72 + i*37%69;
    block(i*30+9,y-15,3,16,'#231845');
    block(i*30,y,32,153-y,'#211844');
    block(i*30+2,y+4,23,149-y,'url(#windows)');
  }

  let audio, muted = read('mute') === 'yes';
  function tone(freq, end) {
    if (muted || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq,t);
      osc.frequency.exponentialRampToValueAtTime(end,t+.13);
      gain.gain.setValueAtTime(.14,t);
      gain.gain.exponentialRampToValueAtTime(.001,t+.18);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t+.19);
    } catch { /* Gameplay also works without audio output. */ }
  }
  function soundLabel() {
    el('sound').textContent = muted ? 'Unmute' : 'Mute';
    el('sound').setAttribute('aria-pressed', muted);
  }
  el('sound').onclick = () => {
    muted = !muted;
    store('mute', muted ? 'yes' : 'no');
    soundLabel();
    tone(440,880);
  };

  let player = 'guest', best, score, lives, streak, delivered, current, next;
  let state, phase, elapsed, last, frame, destination, result;
  const level = () => Math.min(10, 1 + Math.floor(delivered/5));
  const duration = () => phase === 'exit' ? 350 : 3000 * .85 ** (level()-1);
  const bestKey = () => 'best:' + player;
  function update() {
    el('score').textContent = digits(score);
    el('best').textContent = digits(best);
    el('combo').textContent = '×' + Math.min(streak,10);
    el('lives').textContent = '♥'.repeat(lives) + '♡'.repeat(3-lives);
    el('lives').setAttribute('aria-label', lives + ' lives');
    el('level').textContent = String(level()).padStart(2,'0');
    el('next').textContent = symbols[next];
    el('next').style.color = colors[next];
    el('mark').textContent = symbols[current];
    el('label').setAttribute('fill',colors[current]);
    el('start').textContent = {ready:'Start shift', play:'Pause', paused:'Resume', over:'Play again'}[state];
    el('status').textContent = state === 'ready' ? 'Tap the matching shape or press 1–3.' :
      state === 'over' ? 'Shift over · ' + score + ' points' :
      state === 'paused' ? 'Paused' : phase === 'exit' ? result : 'Route ' + names[current] + ' · ' + (current+1);
    buttons.forEach((button,i) => button.classList.toggle('hit', phase==='exit' && destination===i));
  }
  function draw() {
    const p = Math.min(1,elapsed/duration());
    let x = 300, y = 50 + 164*p;
    if (phase === 'exit') {
      x += (destination-1)*200*Math.min(1,p*2);
      y = 214 + 220*(destination===1 ? p : Math.max(0,p*2-1));
    }
    if (reduced.matches) y = phase==='exit' ? 320 : 115;
    el('parcel').setAttribute('transform','translate('+x+' '+y+')');
    el('parcel').style.visibility = state==='over' || destination===-1 ? 'hidden' : 'visible';
    const left = phase==='exit' ? 0 : 1-p;
    el('time').style.transform = 'scaleX('+left+')';
    el('time').style.background = left<.25 ? colors[1] : colors[0];
    if (!reduced.matches) el('rollers').setAttribute('stroke-dashoffset',-p*164);
  }
  function reset() {
    cancelAnimationFrame(frame);
    random = Math.random;
    proof.length = 0;
    void rewards.prepare();
    score = delivered = streak = elapsed = 0;
    lives = 3;
    current = 0;
    next = pick();
    destination = null;
    phase = 'in';
    state = 'ready';
    best = Number(read(bestKey())) || 0;
    el('guide').hidden = !!read('tutorial');
    update();
    draw();
  }
  function dismiss() {
    store('tutorial','done');
    el('guide').hidden = true;
  }
  function toggle() {
    if (state==='over') reset();
    if (state==='ready' && rewards.defer(toggle)) return;
    if (state==='play') {
      state = 'paused';
      cancelAnimationFrame(frame);
    } else {
      dismiss();
      rewards.begin();
      state = 'play';
      tone(330,660);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    update();
  }
  function resolve(i) {
    proof.push([i, i===-1 ? duration() : elapsed, current]);
    phase = 'exit';
    destination = i;
    elapsed = 0;
    if (i===current) {
      delivered++;
      const points = 10*Math.min(++streak,10);
      score += points;
      result = '+'+points + (delivered%5===0 && delivered<=45 ? ' · Speed up!' : ' · Delivered!');
      if (score>best) {
        best = score;
        store(bestKey(),String(best));
      }
      tone(440,660+points*5);
    } else {
      streak = 0;
      lives--;
      result = (i===-1 ? 'Too late' : 'Wrong station')+' · −1 heart';
      tone(220,65);
    }
    update();
    draw();
  }
  function tick(now) {
    elapsed += Math.max(0,now-last);
    last = now;
    if (elapsed>=duration()) {
      if (phase==='in') resolve(-1);
      else if (!lives) {
        state = 'over';
        if (delivered) void rewards.finish(proof);
        update();
        draw();
        return;
      } else {
        phase = 'in';
        destination = null;
        current = next;
        next = pick();
        elapsed = 0;
        update();
      }
    }
    draw();
    frame = requestAnimationFrame(tick);
  }
  function route(i) {
    if (state==='ready' && rewards.defer(() => route(i))) return;
    if (state==='ready') toggle();
    if (state!=='play' || phase!=='in') return;
    const now = performance.now();
    elapsed += now-last;
    resolve(elapsed >= duration() ? -1 : i);
    last = now;
  }
  buttons.forEach((button,i) => button.onclick = () => route(i));
  el('start').onclick = toggle;
  el('restart').onclick = () => { reset(); toggle(); };
  el('skip').onclick = () => { dismiss(); el('start').focus(); };
  const help = document.querySelector('dialog');
  function pause() { if (state==='play') toggle(); }
  el('help').onclick = () => { pause(); help.showModal(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur',pause);
  document.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || help.open ||
        !document.querySelector('main').contains(e.target) && e.target!==document.body) return;
    if (/^[123]$/.test(e.key)) route(Number(e.key)-1);
    if (e.key.toLowerCase()==='p' && ['paused','play'].includes(state)) toggle();
  });
  window.addEventListener('retro-arcade-auth-ready', () => {
    window.retroArcadeSupabaseClient.auth.onAuthStateChange((event,session) => {
      const id = session?.user?.id || 'guest';
      if (id!==player) { player = id; reset(); }
    });
  });
  soundLabel();
  reset();
  requestAnimationFrame(() => performance.mark('retro-game-playable'));
})();

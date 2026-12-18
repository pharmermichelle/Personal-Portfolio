'use strict';

const byId = id => document.getElementById(id);
const board = byId('board');
const action = byId('action');
const sound = byId('sound');
const statusLine = document.querySelector('[role=status]');
const values = [10, 30, 50, 100, 50, 30, 10];
const colors = ['#86afff', '#62eee9', '#ff93ce', '#ffe460'];
const rounds = 5;
const saveKey = 'retro.plinko.best.v1';
let best = 0;
let total = 0;
let drops = 0;
let aim = 175;
let active = false;
let audio;

function storageUnavailable() {
  byId('save').textContent = 'Saving unavailable · best for this session only';
}

try {
  const saved = Number(localStorage.getItem(saveKey));
  if (Number.isInteger(saved) && saved > 0 && saved <= rounds * 100) best = saved;
} catch { storageUnavailable(); }

const pegs = [];
for (let row = 0; row < 8; row++) {
  for (let x = row % 2 ? 50 : 25; x < 350; x += 50) {
    pegs.push({ x: Math.max(30, Math.min(320, x)), y: 68 + row * 35 });
  }
}
byId('pegs').innerHTML = pegs.map(({ x, y }) =>
  `<circle cx="${x}" cy="${y}" r="5" fill="#edffff" stroke="#4786ce" stroke-width="2"/>`
).join('');
byId('zones').innerHTML = values.map((points, i) =>
  `<g transform="translate(${50 * i} 0)">
    <rect x="2" y="344" width="46" height="54" rx="7" fill="${colors[Math.min(i, 6-i)]}"/>
    <text x="25" y="385">${points}</text>
  </g>`
).join('');

function tone(hz, duration = .08) {
  if (!audio || sound.getAttribute('aria-pressed') === 'true') return;
  const wave = audio.createOscillator();
  const gain = audio.createGain();
  wave.frequency.value = hz;
  gain.gain.value = .065;
  gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + duration);
  wave.connect(gain).connect(audio.destination);
  wave.start();
  wave.stop(audio.currentTime + duration);
}

sound.onclick = () => {
  const muted = sound.getAttribute('aria-pressed') === 'false';
  sound.setAttribute('aria-pressed', muted);
  sound.textContent = muted ? 'Sound off' : 'Sound on';
  if (muted) audio?.suspend();
  else audio?.resume();
};

function move(x, y = 22) {
  byId('ball').setAttribute('transform', `translate(${x} ${y})`);
}

function render() {
  byId('round').textContent = Math.min(drops + 1, rounds) + ' / ' + rounds;
  byId('total').textContent = total;
  byId('best').textContent = best;
  action.textContent = active ? 'Dropping…' : drops === rounds ? 'Play again' : 'Drop ball';
  action.setAttribute('aria-disabled', active);
  board.setAttribute('aria-disabled', active || drops === rounds);
}

function land(x) {
  const index = Math.floor(x / 50);
  const points = values[index];
  byId('zones').children[index].classList.add('hit');
  move(index * 50 + 25, 355);
  tone(600 + points * 5, .4);
  total += points;
  drops++;
  active = false;
  if (total > best) {
    best = total;
    try { localStorage.setItem(saveKey, best); } catch { storageUnavailable(); }
  }
  const result = '+' + points + ' points · ' + total + ' total';
  statusLine.textContent = drops === rounds ? 'Game over! ' + result : result;
  render();
  if (drops === rounds && document.activeElement === board) action.focus();
}

// Fixed substeps keep collisions consistent across display refresh rates.
const step = 1 / 120;
function advance(ball,kicks) {
  ball.vy += 880 * step;
  ball.x += ball.vx * step;
  ball.y += ball.vy * step;
  if (ball.x < 11 || ball.x > 339) {
    ball.x = Math.max(11, Math.min(339, ball.x));
    ball.vx *= -.67;
  }
  for (const peg of pegs) {
    const dx = ball.x - peg.x;
    const dy = ball.y - peg.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= 16) continue;
    const nx = dx / distance;
    const ny = dy / distance;
    ball.x = peg.x + nx * 16;
    ball.y = peg.y + ny * 16;
    const speed = ball.vx * nx + ball.vy * ny;
    if (speed >= 0) continue;
    ball.vx -= 1.54 * speed * nx;
    ball.vy -= 1.54 * speed * ny;
    // Break a perfectly balanced impact at the crown of a peg.
    if (Math.abs(ball.vx) < 15) ball.vx = kicks?.shift() ?? (Math.random() < .5 ? -30 : 30);
    if (speed < -65) tone(850 - peg.y * 1.6);
  }
}

let generation=0, local=false;
const review=window.reviewChallenge?.('plinko',statusLine,()=>{
  generation++;local=true;active=false;total=drops=0;
  document.querySelector('.hit')?.classList.remove('hit');
  statusLine.textContent='Account changed. New local round.';
  setAim(175);render();
});
async function loadChallenge(restart=false){
  const token=++generation;
  active=true;render();review.status('Connecting…');
  try{
    const r=await review.send(undefined,restart);
    if(token!==generation)return;
    total=r.view.total;drops=r.view.zones.length;
    review.status('Test challenge active');
    statusLine.textContent=drops?'Resumed test round.':'Aim for 100 points!';
  }catch{
    if(token!==generation)return;
    local=true;review.clear();
  }
  active=false;render();
}

async function drop() {
  if (active || drops === rounds) return;
  active = true;
  if (sound.getAttribute('aria-pressed') === 'false') {
    try {
      audio ??= new AudioContext();
      audio.resume();
    } catch { sound.disabled = true; }
  }
  tone(330);
  document.querySelector('.hit')?.classList.remove('hit');
  statusLine.textContent = 'Round ' + (drops + 1) + ' · Ball in play';
  render();
  move(aim);
  const token=generation;
  let response;
  if(review&&!local){
    try{
      response=await review.send(aim);
      if(token!==generation)return;
    }catch{
      if(token!==generation)return;
      local=true;review.clear();
    }
  }
  const replay=response?.view.replay;
  const ball = { x: aim, y: 22, vx: replay?.launch ?? Math.random() * 24 - 12, vy: 0 };
  let steps=0;
  let last = performance.now();
  let elapsed = 0;
  function frame(now) {
    if(token!==generation)return;
    elapsed += Math.min(.05, (now - last) / 1000);
    last = now;
    while (elapsed >= step) {
      advance(ball,replay?.kicks);steps++;
      elapsed -= step;
      if (ball.y >= 344) {
        land(ball.x);
        if(response){
          if(steps!==replay.steps || replay.kicks.length || response.view.zones[drops-1]!==Math.floor(ball.x/50)
              || total!==response.view.total || (response.completed && total!==response.receipt.score)){
            local=true;review.clear();
          }else if(response.completed)review.status('Verified in test · '+total+' points');
        }
        return;
      }
    }
    move(ball.x, ball.y);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function setAim(x) {
  aim = Math.max(11, Math.min(339, Math.round(x)));
  move(aim);
}

board.onclick = event => {
  if (active || drops === rounds) return;
  const rect = board.querySelector('svg').getBoundingClientRect();
  if (event.detail) setAim((event.clientX - rect.left) * 350 / rect.width);
  drop();
};

action.onclick = () => {
  if(active)return;
  if (drops !== rounds) return drop();
  total = drops = 0;
  document.querySelector('.hit').classList.remove('hit');
  setAim(175);
  if(review&&!local)return loadChallenge(true);
  statusLine.textContent = 'Aim for 100 points!';
  render();
};

document.addEventListener('keydown', event => {
  if (event.target.closest('a, #sound, #retro-arcade-header') || active || drops === rounds) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    setAim(aim + (event.key === 'ArrowLeft' ? -12 : 12));
    statusLine.textContent = 'Aim · ' + Math.round(aim / 3.5) + '% from left';
  } else if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    if (!event.repeat) drop();
  }
});

move(aim);
render();
if(review)void loadChallenge();
performance.mark('retro-game-playable');

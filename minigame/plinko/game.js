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

const { pegs, step, advance, launch } = PlinkoPhysics;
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


const proof = [];
const rewards = verifiedRun('plinko', () => {});
function land(x) {
  const index = Math.floor(x / 50);
  const points = values[index];
  byId('zones').children[index].classList.add('hit');
  move(index * 50 + 25, 355);
  tone(600 + points * 5, .4);
  total += points;
  drops++;
  proof.push([aim,index]);
  if (drops === rounds) void rewards.finish(proof);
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

async function drop() {
  if (active || drops === rounds || rewards.defer(drop)) return;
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
  const seed = rewards.begin() ? await rewards.release(drops,aim) : undefined;
  const random = seed === undefined ? Math.random : retroRunRandom(seed);
  const ball = launch(aim,random);
  let last = performance.now();
  let elapsed = 0;
  function frame(now) {
    elapsed += Math.min(.05, (now - last) / 1000);
    last = now;
    while (elapsed >= step) {
      advance(ball,random,tone);
      elapsed -= step;
      if (ball.y >= 344) return land(ball.x);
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
  if (drops !== rounds) return drop();
  total = drops = 0;
  proof.length = 0;
  void rewards.prepare();
  document.querySelector('.hit').classList.remove('hit');
  setAim(175);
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
performance.mark('retro-game-playable');

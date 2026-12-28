'use strict';
// Both the board and reward gateway simulate the same fixed-step collisions.
globalThis.PlinkoPhysics = (() => {
const pegs = [];
for (let row = 0; row < 8; row++) {
  for (let x = row % 2 ? 50 : 25; x < 350; x += 50) {
    pegs.push({ x: Math.max(30, Math.min(320, x)), y: 68 + row * 35 });
  }
}
// Fixed substeps keep collisions consistent across display refresh rates.
const step = 1 / 120;
function advance(ball, random, tone) {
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
    if (Math.abs(ball.vx) < 15) ball.vx = random() < .5 ? -30 : 30;
    if (speed < -65) tone(850 - peg.y * 1.6);
  }
}


function launch(aim, random) {
  return { x: aim, y: 22, vx: random() * 24 - 12, vy: 0 };
}
return { pegs, step, launch, advance };
})();

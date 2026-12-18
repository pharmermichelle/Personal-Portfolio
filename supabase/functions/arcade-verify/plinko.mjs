import { randomInt } from 'node:crypto';
const values = [10, 30, 50, 100, 50, 30, 10];
const pegs = [];
for (let row = 0; row < 8; row++) {
  for (let x = row % 2 ? 50 : 25; x < 350; x += 50) {
    pegs.push({ x: Math.max(30, Math.min(320, x)), y: 68 + row * 35 });
  }
}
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
    if (!distance) throw new RangeError("Degenerate impact");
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
    if (Math.abs(ball.vx) < 15) {
      ball.vx = randomInt(2) === 0 ? -30 : 30;
      kicks.push(ball.vx);
    }
  }
}

// Server draws the launch velocity only after the aim has been committed.
export function drop(x){
  const ball={x,y:22,vx:randomInt(2**32)/2**32*24-12,vy:0};
  const launch=ball.vx,kicks=[];
  for(let steps=1;steps<=2400;steps++){
    advance(ball,kicks);
    if(ball.y>=344){
      const zone=Math.floor(ball.x/50);
      if(!Number.isFinite(values[zone])) break;
      return {zone,points:values[zone],steps,launch,kicks};
    }
  }
  throw new RangeError('Unresolved drop');
}

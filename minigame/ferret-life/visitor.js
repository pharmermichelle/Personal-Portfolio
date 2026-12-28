// Floor tiles next to furniture, never inside its collision rectangle.
export const nooks = {
  living: [[3, 2], [3, 4], [6, 4], [8, 2]],
  dining: [[2, 3], [4, 2], [6, 5], [8, 2]],
  kitchen: [[1, 4], [4, 2], [5, 5], [8, 2]],
  bedroom: [[1, 3], [4, 3], [5, 5], [8, 3]],
};

export const warning = 8000;
export const entry = 2500;
export const exit = 5000;
export const duration = 7000;

export function newVisit(random = Math.random) {
  return { elapsed: -(60000 + random() * 30000), caught: false };
}

const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)");

export function drawNooks(ctx, room, size) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 18px system-ui";
  for (const [col, row] of nooks[room]) {
    const x = col * size, y = row * size;
    ctx.fillStyle = "#d5f1ce";
    ctx.fillRect(x + 3, y + 3, size - 6, size - 6);
    ctx.strokeStyle = "#235347";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 3]);
    ctx.strokeRect(x + 3, y + 3, size - 6, size - 6);
    ctx.fillStyle = "#183e34";
    ctx.fillText("HIDE", x + size / 2, y + size - 10);
  }
  ctx.restore();
}

// The west doorway opens onto a clear strip of floor in all four rooms.
export function drawVisitor(ctx, visit) {
  const t = visit.elapsed;
  if (t < 0 || t >= duration) return;
  const progress = Math.min(1, t / entry, (duration - t) / (duration - exit));
  const walking = !reduced.matches && progress < 1;
  const stride = walking ? Math.sin(t / 105) : 0;
  ctx.save();
  ctx.translate(78 + 72 * (reduced.matches ? 1 : progress), 242 - Math.abs(stride) * 3);
  ctx.globalAlpha = reduced.matches ? 1 : Math.min(1, progress * 4);
  if (t >= exit) ctx.scale(-1, 1);
  function oval(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function limb(x, y, dx, dy, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  oval(0, 10, 28, 7, "#58342640");
  for (const side of [-1, 1]) {
    const step = side * stride * 10;
    limb(side * 6, -21, step, 26, "#3b5366");
    oval(side * 6 + step + 3, 6, 9, 5, "#55372e");
    limb(side * 14, -46, side * 4 - step, 21, "#af5439");
    oval(side * 18 - step, -23, 5, 6, "#e7aa79");
  }
  oval(0, -36, 18, 23, "#d97249");
  oval(0, -68, 20, 21, "#54362e");
  oval(3, -64, 17, 16, "#f1bb8b");
  oval(-3, -67, 2, 3, "#38291d");
  oval(10, -67, 2, 3, "#38291d");
  oval(5, -57, 4, 2, "#8e4634");
  oval(-5, -81, 15, 7, "#54362e");
  if (visit.caught) {
    ctx.fillStyle = "#802310";
    ctx.font = "bold 32px system-ui";
    ctx.fillText("!", 21, -73);
  }
  ctx.restore();
}

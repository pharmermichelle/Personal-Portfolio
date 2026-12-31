import { register } from "../catalog.js";
import { badge, horizon } from "./art.js";
export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (copy.every((v, i) => v === list[i])) copy.push(copy.shift());
  return copy;
}
export function button(parent, label, act) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = () => act(b);
  parent.append(b);
  return b;
}
export function adventure(id, lessons, play) {
  register(id, lessons, (ctx) => {
    const { board, i, finish } = ctx;
    board.className = "expedition";
    board.innerHTML =
      '<div class="skyline">' +
      badge(id) +
      "<b>Mission " +
      (i + 1) +
      " / 15<br>" +
      lessons[i][0] +
      "</b>" +
      horizon(id) +
      '</div><div class="station"></div>';
    const station = board.lastElementChild;
    play({
      ...ctx,
      station,
      finish(message) {
        station.replaceChildren();
        const p = document.createElement("p");
        p.textContent = message;
        station.append(p);
        finish();
      },
    });
  });
}

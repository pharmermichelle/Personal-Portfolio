import { adventure, button, shuffle } from "./common.js";
// Coordinates progress left to right, then top to bottom.
const exhibits = [
  ["Two relics", "12", "Recall the display in its original order."],
  ["Three corners", "137", "Recall three corners in order."],
  [
    "Return visit",
    "252",
    "A display can appear twice. Repeat the entire route.",
  ],
  ["Across the hall", "159", "Follow the diagonal through the middle."],
  ["Four discoveries", "1836", "Group the first two and last two locations."],
  [
    "Reverse curator",
    "249",
    "Start at the last location and work backwards.",
    "reverse",
  ],
  ["Backtrack", "7194", "Reverse the whole path.", "reverse"],
  [
    "Mirror wall",
    "124",
    "Reflect each position left to right. Keep the order.",
    "mirror",
  ],
  [
    "Reflection room",
    "3587",
    "Reflect each position top to bottom. Keep the order.",
    "vertical",
  ],
  [
    "Clockwise turn",
    "1258",
    "Rotate each position a quarter turn clockwise about the center.",
    "rotate",
  ],
  [
    "Repeat the motif",
    "138138",
    "Continue with the next three locations. The repeating unit has length three.",
    "repeat",
  ],
  [
    "Growing rows",
    "123456",
    "Continue with three positions, reading each row left to right.",
    "rows",
  ],
  [
    "Missing exhibits",
    "195",
    "The first two are opposite corners. Follow the center with the other diagonal’s corners, top one first. Enter just those two.",
    "diagonal",
  ],
  [
    "Two operations",
    "1746",
    "Reverse the sequence, then mirror each position left to right.",
    "both",
  ],
  [
    "Vault code",
    "18352",
    "Reverse the path, then rotate each position one quarter turn clockwise.",
    "vault",
  ],
];
const name = (n) =>
  ["A", "B", "C"][(n - 1) % 3] + (Math.floor((n - 1) / 3) + 1);
function solution(seq, mode) {
  let result = [...seq];
  if (["reverse", "both", "vault"].includes(mode)) result.reverse();
  if (mode === "repeat") return result.slice(0, 3);
  if (mode === "rows") return [7, 8, 9];
  if (mode === "diagonal") return [3, 7];
  return result.map((n) => {
    const x = (n - 1) % 3,
      y = Math.floor((n - 1) / 3);
    if (mode === "mirror" || mode === "both") return 3 - x + 3 * y;
    if (mode === "vertical") return x + 1 + 3 * (2 - y);
    if (mode === "rotate" || mode === "vault") return 3 - y + 3 * x;
    return n;
  });
}
adventure(
  "memory-museum",
  exhibits.map(([title, seq, guide, mode]) => [
    title,
    guide +
      " Study for as long as you like. Columns A–C run across. Rows 1–3 run down.",
    mode === "rotate" || mode === "vault"
      ? "Clockwise sends A1 to C1 and C1 to C3. The center stays put."
      : mode === "mirror" || mode === "both"
        ? "Swap A and C. B stays in the middle."
        : mode === "vertical"
          ? "Swap rows 1 and 3. Row 2 stays put."
          : "Trace the route in small groups. Use Study again whenever needed.",
  ]),
  ({ i, practice, station, feedback, finish }) => {
    const [, path, , mode] = exhibits[i];
    let seq = [...path].map(Number);
    if (practice && [0, 1, 4, 5, 6, 7, 8, 9, 13, 14].includes(i))
      seq = shuffle(seq);
    const target = solution(seq, mode),
      input = [];
    station.innerHTML =
      '<p class="panel" role="status"></p><div class="tilemap"></div><div></div>';
    const [display, grid, tray] = station.children;
    let studying = true;
    const cells = Array.from({ length: 9 }, (_, j) =>
      button(grid, name(j + 1), () => {
        if (studying || input.length === target.length) return;
        input.push(j + 1);
        draw();
      }),
    );
    function draw() {
      display.textContent = studying
        ? "Study: " + seq.map(name).join(" → ")
        : "Your route (" +
          input.length +
          "/" +
          target.length +
          "): " +
          input.map(name).join(" → ");
      cells.forEach((b, j) => {
        b.disabled = studying;
        const marks = seq.flatMap((n, k) => (n === j + 1 ? [k + 1] : []));
        b.textContent =
          name(j + 1) +
          (studying && marks.length ? " • " + marks.join(",") : "");
        b.classList.toggle(
          "current",
          studying ? marks.length > 0 : input.at(-1) === j + 1,
        );
      });
    }
    function study() {
      studying = true;
      input.length = 0;
      draw();
      tray.replaceChildren();
      button(tray, "Hide and start", () => {
        studying = false;
        draw();
        tray.replaceChildren();
        button(tray, "Undo", () => {
          input.pop();
          draw();
        });
        button(tray, "Study again", () => {
          study();
          tray.firstChild.focus();
        });
        button(tray, "Unlock exhibit", () => {
          const miss = target.findIndex((n, k) => n !== input[k]);
          if (miss >= 0)
            return feedback(
              "Check position " +
                (miss + 1) +
                ". " +
                exhibits[i][2] +
                " Study again or undo to adjust.",
            );
          finish("Exhibit restored. " + target.map(name).join(" → "));
        });
        cells[0].focus();
        feedback("Use the floor grid to build your route.");
      });
    }
    study();
  },
);

import { register } from "./catalog.js";
register(
  "math-mine",
  "Math Mine",
  "Route a drill through whole and fractional ore seams.",
  [
    [
      "Whole numbers",
      "Reach the gem in three moves or fewer. Drill adds depth. Lift subtracts it. Double multiplies by two.",
      "Try drilling twice, then doubling. For the next seam, work backwards from the target.",
    ],
    [
      "Fractions",
      "Each notch is one quarter. Two quarters make one half. Combine equal-sized pieces.",
      "Three quarters = one half plus one quarter. Four quarters make a whole.",
    ],
    [
      "Decimals",
      "Ten tenths make one whole. Adjust depth by tenths to avoid overshooting.",
      "0.6 + 0.3 = 0.9. You can also go beyond a target and lift back up.",
    ],
  ],
  ({ i, board, $, feedback, finish, icon, ding }) => {
    const [scale, step, goals] = [
      [1, 3, [12, 5, 4]],
      [4, 2, [3, 5, 6]],
      [10, 6, [9, 11, 15]],
    ][i];
    let depth = 0,
      seam = 0,
      moves = 0;
    const unit = (n) =>
      i === 1 && n % 4 ? (n % 2 ? n + "/4" : n / 2 + "/2") : String(n / scale);
    function paint() {
      board.innerHTML =
        '<div class="stage mine">' +
        icon("gem") +
        "<output>Seam " +
        (seam + 1) +
        " • Target " +
        unit(goals[seam]) +
        ' m</output><progress aria-label="Depth in notches" max="30" value="' +
        depth +
        '"></progress><p>Depth ' +
        unit(depth) +
        " m • " +
        (3 - moves) +
        ' moves left</p></div><div class="row"></div>';
      const actions = [
        ["Drill +" + unit(step), depth + step],
        ["Lift −" + unit(1), depth - 1],
        i
          ? ["Drill +" + unit(i === 1 ? 1 : 3), depth + (i === 1 ? 1 : 3)]
          : ["Double ×2", depth * 2],
        ["Retry seam", 0],
      ];
      actions.forEach(([name, value], index) => {
        const button = document.createElement("button");
        button.textContent = name;
        button.disabled = index !== 3 && (value < 0 || moves === 3);
        button.onclick = () => {
          const before = depth;
          depth = value;
          moves = index === 3 ? 0 : moves + 1;
          let msg =
            index === 3
              ? "Drill reset."
              : unit(before) + " → " + unit(depth) + " m. ";
          if (depth === goals[seam]) {
            ding();
            depth = moves = 0;
            if (++seam === 3) {
              board.textContent = "Three gems recovered!";
              return finish();
            }
            msg = "Gem recovered! Find the next seam.";
          } else if (moves) {
            const gap = goals[seam] - depth;
            msg +=
              unit(Math.abs(gap)) +
              (gap > 0 ? " m short." : " m too deep.") +
              (moves === 3 ? " Retry and change one move." : "");
          }
          feedback(msg);
          paint();
          const buttons = board.querySelectorAll("button");
          (buttons[index].disabled ? buttons[3] : buttons[index]).focus();
        };
        board.querySelector(".row").append(button);
      });
    }
    paint();
  },
);

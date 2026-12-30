import { register } from "./catalog.js";
register(
  "robot-logic",
  "Robot Logic",
  "Program a rover with visual command blocks.",
  [
    [
      "Sequence",
      "Reach the star. The arrow starts facing east. Turn right rotates in place.",
      "Move twice before turning south.",
    ],
    [
      "Repeat",
      "Reach the star in three blocks. Repeat moves forward twice.",
      "Use a repeat on each straight stretch.",
    ],
    [
      "Condition",
      "If blocked turns right only when the next tile is a wall or edge. Use it at both corners.",
      "Travel east twice, south twice, then west once.",
    ],
  ],
  ({ i, board, feedback, finish }) => {
    const goal = [5, 8, 7][i],
      program = [],
      limit = [4, 3, 5][i];
    const names = [
      "Forward",
      "Turn right",
      "Repeat 2 forwards",
      "If blocked: turn right",
    ];
    board.innerHTML =
      '<div class="stage"><output></output><p></p></div><div class="row"></div><p id="blocks"></p><div class="row"></div>';
    const [tray, actions] = board.querySelectorAll(".row"),
      blocks = board.querySelector("#blocks");
    function draw(pos = 0, dir = 0) {
      board.querySelector("output").textContent = Array.from(
        { length: 9 },
        (_, j) =>
          (j === pos ? "→↓←↑"[dir] : j === goal ? "★" : j === 4 ? "■" : "·") +
          (j % 3 === 2 ? "\n" : "  "),
      ).join("");
      board.querySelector("p").textContent =
        "Row " +
        (1 + Math.floor(pos / 3)) +
        ", column " +
        ((pos % 3) + 1) +
        ", facing " +
        ["east", "south", "west", "north"][dir] +
        ". Wall at center. Star at row " +
        (1 + Math.floor(goal / 3)) +
        ", column " +
        ((goal % 3) + 1) +
        ".";
      blocks.textContent =
        program.length +
        "/" +
        limit +
        " • " +
        program.map((n) => names[n]).join(" → ");
    }
    function button(parent, label, click) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = click;
      parent.append(b);
    }
    names.forEach((name, n) => {
      if (n > i + 1 || (i === 2 && n === 1)) return;
      button(tray, name, () => {
        if (program.length === limit)
          return feedback("Out of blocks. Undo one or clear.");
        program.push(n);
        feedback("");
        draw();
      });
    });
    button(actions, "Undo", () => {
      program.pop();
      draw();
    });
    button(actions, "Clear", () => {
      program.length = 0;
      draw();
    });
    button(actions, "Run", () => {
      let pos = 0,
        dir = 0;
      for (const [k, n] of program.entries()) {
        for (let step = 0; step < (n === 2 ? 2 : 1); step++) {
          const next = pos + [1, 3, -1, -3][dir];
          const wall =
            next < 0 ||
            next > 8 ||
            next === 4 ||
            Math.abs((next % 3) - (pos % 3)) === 2;
          if (n === 1 || n === 3) {
            if (n === 1 || wall) dir = (dir + 1) % 4;
          } else if (wall) {
            draw(pos, dir);
            return feedback(
              "Block " + (k + 1) + " hit a wall. Turn before moving.",
            );
          } else pos = next;
        }
      }
      draw(pos, dir);
      if (pos !== goal)
        return feedback(
          "Trace the arrow. Your program ended before landing on the star.",
        );
      tray.remove();
      actions.remove();
      finish();
    });
    draw();
  },
  "lab",
);

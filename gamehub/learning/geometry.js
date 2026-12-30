import { register } from "./catalog.js";
register(
  "geometry-quest",
  "Geometry Quest",
  "Build shapes, reflect tiles and stack unit cubes.",
  [
    [
      "Angles",
      "Turn a compass clockwise from north in 45° steps. Make a right angle, then a straight angle.",
      "A square corner is 90°. A straight angle is two square corners.",
    ],
    [
      "Symmetry",
      "Mirror the lit squares across the vertical line. Tap the matching squares on the right.",
      "The square closest to the line stays closest after reflection.",
    ],
    [
      "Dimensions",
      "Build a rectangle with area 6 square units and perimeter 10 units. Then raise it into a prism of volume 24 cubic units.",
      "Area = width × length. Perimeter = twice their sum. Multiply area by height to get volume.",
    ],
  ],
  ({ i, board, $, feedback, finish }) => {
    board.innerHTML =
      '<div id="shape" class="stage"></div><div class="row"></div><button id="verify">Check shape</button>';
    let phase = 0,
      angle = 0;
    const dims = [1, 1, 1],
      selected = new Set(),
      shape = $("shape"),
      tray = board.querySelector(".row");
    const patterns = [
      [0, 3],
      [1, 2, 3],
    ];
    function control(parent, label, handler) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = handler;
      parent.append(b);
      return b;
    }
    function draw() {
      if (!i)
        shape.innerHTML =
          "<output>" +
          ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][angle] +
          " " +
          angle * 45 +
          "°</output>" +
          (phase ? "Straight angle" : "Right angle");
      if (i === 1) {
        shape.innerHTML = "";
        for (let j = 0; j < 4; j += 2) {
          const row = document.createElement("div");
          row.textContent =
            [j, j + 1]
              .map((n) => (patterns[phase].includes(n) ? "■" : "□"))
              .join(" ") + " │ ";
          for (const n of [j + 1, j]) {
            const b = control(row, selected.has(n) ? "■" : "□", () => {
              selected.has(n) ? selected.delete(n) : selected.add(n);
              draw();
              shape.querySelectorAll("button")[n ^ 1].focus();
            });
            b.setAttribute("aria-pressed", selected.has(n));
            b.setAttribute(
              "aria-label",
              "Row " + (j / 2 + 1) + (n % 2 ? " near" : " far"),
            );
          }
          shape.append(row);
        }
        shape.prepend(
          "Lit: " +
            patterns[phase]
              .map(
                (n) => (n < 2 ? "top" : "bottom") + (n % 2 ? " near" : " far"),
              )
              .join(", "),
        );
      }
      if (i === 2) {
        const [w, l, h] = dims;
        shape.innerHTML =
          "<output>" +
          ("■".repeat(w) + "\n").repeat(l) +
          "</output>" +
          w +
          " × " +
          l +
          " • " +
          h +
          " layer(s)<p>Area " +
          w * l +
          " • perimeter " +
          2 * (w + l) +
          " • volume " +
          w * l * h +
          "</p>";
      }
    }
    if (!i)
      control(tray, "Turn 45°", () => {
        angle = (angle + 1) % 8;
        draw();
      });
    if (i === 2)
      ["Width", "Length", "Height"].forEach((name, j) =>
        control(tray, name + " +", () => {
          dims[j] = (dims[j] % 6) + 1;
          draw();
        }),
      );
    $("verify").onclick = () => {
      const [w, l, h] = dims;
      const ok = [
        angle === (phase ? 4 : 2),
        patterns[phase].length === selected.size &&
          patterns[phase].every((n) => selected.has(n)),
        w * l === 6 && 2 * (w + l) === 10 && h === (phase ? 4 : 1),
      ][i];
      if (!ok)
        return feedback(
          [
            "Compare the angle shown to " + (phase ? 180 : 90) + " degrees.",
            "Compare each row by distance from the line.",
            phase
              ? "Keep the base and divide 24 by its area to find height."
              : "Set height to 1. Check both the product and sum of the sides.",
          ][i],
        );
      if (phase) {
        tray.remove();
        $("verify").remove();
        shape.querySelectorAll("button").forEach((b) => (b.disabled = true));
        return finish();
      }
      phase++;
      selected.clear();
      angle = 0;
      draw();
      feedback(
        [
          "Now make a straight angle.",
          "Mirror the new pattern.",
          "Now build volume 24.",
        ][i],
      );
    };
    draw();
  },
);

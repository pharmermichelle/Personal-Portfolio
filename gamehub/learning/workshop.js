import { editor } from "./editor.js";
import { design } from "./design.js";
import { program } from "./program.js";
const cases = [
  [
    "HTML",
    '<a href="#log>Log</a>',
    '<a href="#log">Log</a>',
    "The destination swallows the link label.",
    "Close the quoted attribute before >.",
  ],
  [
    "HTML",
    "<ul><li>Map</ul></li>",
    "<ul><li>Map</li></ul>",
    "The list closes while its item is still open.",
    "Close the innermost tag first.",
  ],
  [
    "CSS",
    "ship { color: gold; }",
    ".ship { color: gold; }",
    "The ship class has no color.",
    "A class selector begins with a dot.",
  ],
  [
    "CSS",
    "p { padding: 12; }",
    "p { padding: 12px; }",
    "The browser ignores the twelve-pixel padding.",
    "A nonzero CSS length here requires a unit.",
  ],
  [
    "CSS",
    "p { color: red; }\np { color: blue; }",
    "p { color: red; }\np { color: red; }",
    "Keep both rules and make the final paragraph red.",
    "With equal specificity the later declaration wins.",
  ],
  [
    "JavaScript",
    "if (lives = 0) end();",
    "if (lives === 0) end();",
    "Checking for game over resets lives. Use strict equality.",
    "Assignment changes a variable. Compare without changing it.",
  ],
  [
    "Python",
    'items = ["key", "map"]\nprint(items[2])',
    'items = ["key", "map"]\nprint(items[1])',
    "Show the map without an index error.",
    "Start counting at zero.",
  ],
  [
    "JavaScript",
    "for (let i = 0; i <= 3; i++) fire();",
    "for (let i = 0; i < 3; i++) fire();",
    "Fire exactly three shots. Keep the limit at 3.",
    "Trace the last included index.",
  ],
  [
    "Python",
    'if score >= 5: print("silver")\nelif score >= 10: print("gold")',
    'if score >= 10: print("gold")\nelif score >= 5: print("silver")',
    "A score of 12 earns silver. Reorder whole lines.",
    "The first matching branch wins.",
  ],
  [
    "Python",
    "coins = 7\nprint(coins / 2)",
    "coins = 7\nprint(coins // 2)",
    "Print the number of complete pairs as an integer.",
    "Floor division drops the positive remainder.",
  ],
  [
    "JavaScript",
    "let hits = 0;\nfunction hit() { hits = 0; hits++; }",
    "let hits = 0;\nfunction hit() { hits++; }",
    "The counter never exceeds one. Remove the extra reset.",
    "Initialize once outside the event handler.",
  ],
  [
    "JavaScript",
    "let score = 1;\nfunction hit() { score -= 2; if (score > 6) win(); }",
    "let score = 0;\nfunction hit() { score += 2; if (score >= 6) win(); }",
    "Begin at zero, gain two per hit, win at six or above.",
    "Trace the values after zero, one, two and three hits.",
  ],
];
const routes = [
  "FFLFF",
  "FRFLFF",
  "4F",
  "3FR2F",
  "4F?FF",
  "FFRFFRFF",
  "4F?2F?FF",
  "AA",
  "3FLFFRF",
  "AALFF",
  "4F?2F?4F?FF",
  "4F?2F?4F?4F?AA",
];
function walk(code) {
  let x = 0,
    y = 2,
    d = 0;
  const trail = new Set(["0,2"]);
  for (const token of code
    .replaceAll("A", "FRFL")
    .replace(/([234])F/g, (_, n) => "F".repeat(+n))) {
    const nx = x + [1, 0, -1, 0][d],
      ny = y + [0, 1, 0, -1][d],
      wall = nx < 0 || nx > 4 || ny < 0 || ny > 4;
    if (token === "F") {
      if (wall)
        return {
          error: "A forward move crosses the edge at (" + x + ", " + y + ").",
        };
      x = nx;
      y = ny;
      trail.add(x + "," + y);
    } else if (token === "L") d = (d + 3) % 4;
    else if (token === "R" || (token === "?" && wall)) d = (d + 1) % 4;
    else if (token !== "?")
      return { error: "Use F, L, R, ?, A or 2F through 4F." };
  }
  return { x, y, trail };
}
function robot(k) {
  const route = routes[k],
    target = walk(route),
    budget = route.match(/[234]?F|./g).length;
  const points = [...target.trail];
  return {
    guide:
      "Start at (0, 2) facing east. Visit every dot, avoid blank cells and finish at ★ in " +
      budget +
      " blocks. " +
      (route.includes("?") ? "Use a wall sensor. " : "") +
      (route.includes("A") ? "Call the stair routine." : ""),
    hint: "F moves, L and R turn. 3F repeats forward three times. ? turns right only at a wall. A calls F R F L. Rows increase downward.",
    play({ board, feedback, finish }) {
      board.innerHTML =
        '<div class="stage"><output></output><p></p></div><div class="row"></div><p id="plan"></p><button>Run plan</button>';
      const draw = (state) => {
        board.querySelector("output").textContent = Array.from(
          { length: 25 },
          (_, j) => {
            const x = j % 5,
              y = Math.floor(j / 5),
              key = x + "," + y;
            return (
              (target.x === x && target.y === y
                ? "★"
                : state?.trail.has(key)
                  ? "✓"
                  : target.trail.has(key)
                    ? "●"
                    : "·") + (x === 4 ? "\n" : " ")
            );
          },
        ).join("");
        board.querySelector("p").textContent =
          "Tiles: " +
          points.join(" • ") +
          " • End " +
          target.x +
          ", " +
          target.y;
      };
      draw();
      const plan = [];
      board.lastElementChild.onclick = () => {
        const state = walk(plan.join(""));
        if (state.error) return feedback(state.error);
        draw(state);
        if (route.includes("?") && !plan.includes("?"))
          return feedback("Use ? when facing the edge.");
        if (route.includes("A") && !plan.includes("A"))
          return feedback("Use the A stair routine.");
        if ([...state.trail].some((p) => !target.trail.has(p)))
          return feedback("You left the marked tiles. Check each turn.");
        if (
          points.some((p) => !state.trail.has(p)) ||
          target.x !== state.x ||
          target.y !== state.y
        )
          return feedback(
            "Stopped at " +
              state.x +
              ", " +
              state.y +
              ". Cover all marked tiles and end at the star.",
          );
        board.querySelectorAll("button").forEach((b) => (b.disabled = true));
        finish();
      };
      for (const label of [
        "F",
        "L",
        "R",
        "2F",
        "3F",
        "4F",
        "?",
        "A",
        "Undo",
        "Clear",
      ]) {
        const b = document.createElement("button");
        b.textContent = label;
        b.onclick = () => {
          if (label === "Undo") plan.pop();
          else if (label === "Clear") plan.length = 0;
          else if (plan.length < budget) plan.push(label);
          else return feedback("No blocks left. Combine moves or undo.");
          board.querySelector("#plan").textContent = plan.join(" • ");
          draw();
          feedback("");
        };
        board.querySelector(".row").append(b);
      }
    },
  };
}
export function lesson(id, k, practice) {
  if (id === "homepage-hero" || id === "style-studio")
    return design(id === "homepage-hero", k, editor);
  if (id === "robot-logic") return robot(k);
  if (id !== "debug-detective") return program(id, k);
  const [lang, broken, fixed, guide, hint] = cases[k];
  return {
    guide: lang + " • " + guide + " Repair the indicated tokens only.",
    hint,
    play({ board, feedback, finish }) {
      board.innerHTML =
        '<label>Repair<textarea rows="6" spellcheck="false" maxlength="500"></textarea></label><button>Test fix</button>';
      const field = board.querySelector("textarea");
      field.value = broken;
      board.querySelector("button").onclick = () => {
        const clean = (s) => s.trim().replace(/\s+/g, " ");
        if (clean(field.value) !== clean(fixed))
          return feedback(
            hint +
              " Preserve the original spacing, names and punctuation elsewhere.",
          );
        field.readOnly = board.querySelector("button").disabled = true;
        finish();
      };
    },
  };
}

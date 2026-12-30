import { register } from "./catalog.js";
const cases = [
  [
    "<h1>Clues</h2>",
    "<h1>Clues</h1>",
    "The closing tag must match the opening heading.",
  ],
  [
    "h1 { color = red; }",
    "h1 { color: red; }",
    "CSS separates property and value with a colon.",
  ],
  [
    "let clues == 0;\nclues -= 1;\nif (clues > 1) solve();",
    "let clues = 0;\nclues += 1;\nif (clues >= 1) solve();",
    "",
  ],
];
register(
  "debug-detective",
  "Debug Detective",
  "Repair markup, styles and a broken clue counter.",
  [
    [
      "HTML",
      "The heading closes at the wrong level. Repair the closing tag only.",
      "Match the number on each side of Clues.",
    ],
    [
      "CSS",
      "The browser ignores the red heading. Replace the wrong separator.",
      "CSS uses property: value;",
    ],
    [
      "JavaScript logic",
      "Fix three operators. Initialize clues to zero, add one and solve at one or more.",
      "Use assignment (=), increment (+=) and an inclusive comparison (>=).",
    ],
  ],
  ({ i, board, $, feedback, finish }) => {
    const [broken, fixed, why] = cases[i];
    board.innerHTML =
      '<label>Evidence • edit the broken tokens<textarea rows="5" id="repair" maxlength="250" spellcheck="false"></textarea></label><button id="inspect">Test repair</button><output class="stage" id="report"></output>';
    const code = $("repair");
    code.value = broken;
    $("inspect").onclick = () => {
      const lines = code.value
        .trim()
        .split("\n")
        .map((s) => s.trim().replace(/\s+/g, " "));
      const bad = fixed.split("\n").findIndex((line, j) => line !== lines[j]);
      if (bad !== -1 || lines.length !== fixed.split("\n").length) {
        $("report").textContent =
          bad < 0 ? "Extra lines" : "Check line " + (bad + 1);
        return feedback(
          (why ||
            [
              "Use one = for the starting value.",
              "Subtracting loses the clue. Add one instead.",
              "At one clue, > 1 is false. Include equality.",
            ][bad] ||
            "Remove extra lines.") + " Keep the original words and spacing.",
        );
      }
      $("report").textContent = [
        "Matching heading restored",
        "Heading color restored",
        "0 → 1 → case solved",
      ][i];
      code.readOnly = $("inspect").disabled = true;
      finish();
    };
  },
  "lab",
);

import { keepsake } from "./keepsake.js";
import { register } from "./catalog.js";
// Interpret only bounded integer operations. No learner source is evaluated.
export function parseGame(source) {
  if (source.length > 500) throw Error("Keep your game under 500 characters.");
  const match =
    /^let score = (\d);\nconst goal = ([1-9]);\nfunction catchStar\(\) \{\n  score (\+=|-=) ([1-3]);\n(?:  if \(score (>=|>) goal\) win\(\);\n)?\}$/.exec(
      source.trim(),
    );
  if (!match)
    throw Error(
      "Follow the starter exactly. Use one digit for score and goal, += or -= with 1–3, and the optional if line shown in the hint.",
    );
  const [, score, goal, operator, step, compare] = match;
  return {
    score: +score,
    goal: +goal,
    step: operator === "+=" ? +step : -step,
    compare,
  };
}
const starter =
  "let score = 2;\nconst goal = 3;\nfunction catchStar() {\n  score -= 1;\n}";
register(
  "script-arcade",
  [
    [
      "Variables",
      "let holds a changing score. const holds a fixed goal. Start at zero with a goal of five.",
      "Use let score = 0; and const goal = 5;",
    ],
    [
      "Events",
      "Each catch calls catchStar. Make the score grow by two per catch.",
      "Replace subtraction with score += 2;",
    ],
    [
      "Win condition",
      "Start at zero, aim for five and add two per catch. Win when the score reaches or passes the goal. Run and catch stars to test.",
      "After the score line add a line with two spaces then if (score >= goal) win();",
    ],
  ],
  ({ i, board, $, feedback, finish }) => {
    board.innerHTML =
      '<label>JavaScript • edit the marked values or add the if line using the exact spacing in the hint<textarea rows="8" maxlength="500" spellcheck="false" id="gamecode"></textarea></label><button id="run">Run game</button> <button id="stop">Stop</button><div class="stage" id="sky"></div>';
    const code = $("gamecode"),
      sky = $("sky");
    code.value =
      i === 1 ? starter.replace("2", "0").replace("3", "5") : starter;
    function stop() {
      sky.replaceChildren();
      feedback("Stopped. Run to restart.");
    }
    code.oninput = $("stop").onclick = stop;
    $("run").onclick = () => {
      stop();
      let game;
      try {
        game = parseGame(code.value);
      } catch (e) {
        return feedback(e.message);
      }
      if (game.score !== 0 || game.goal !== 5)
        return feedback(
          "Check your initial score and fixed goal. Start at 0 and aim for 5.",
        );
      if (i && game.step !== 2)
        return feedback(
          "A catch must add 2. Your change is " + game.step + ".",
        );
      if (i === 2 && game.compare !== ">=")
        return feedback("Test equality too. >= includes the goal itself.");
      const star = document.createElement("button"),
        reading = document.createElement("output");
      sky.append(reading, star);
      star.textContent = "★ Catch";
      reading.textContent = "Score 0 / 5";
      feedback("Catch the star to test your function.");
      star.onclick = () => {
        game.score += game.step;
        reading.textContent = "Score " + game.score + " / 5";
        star.style.marginLeft = (game.score % 3) * 15 + "%";
        if (i < 2 || game.score >= game.goal) {
          star.remove();
          if (i === 0)
            reading.textContent =
              "Variables ready! Next, repair the scoring event.";
          if (i === 2) reading.textContent = "You win! Score " + game.score;
          $("run").disabled = code.readOnly = true;
          $("stop").disabled = true;
          if (i === 2)
            keepsake(
              board,
              "star-catcher.html",
              `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Star Catcher</title>
<style>body{background:#241e4b;color:white;font:22px monospace;text-align:center}button{font:inherit;background:#ffdf63;padding:15px}</style>
<h1>Star Catcher</h1><p id="points" role="status">Catch stars to reach 5 points</p>
<button id="star">★ Catch</button>
<script>
let score = 0;
const goal = 5;
function catchStar() {
  score += 2;
  if (score >= goal) win();
}
const star=document.getElementById('star')
function win(){star.textContent='You win! Replay'}
star.onclick=()=>{
 if(score>=goal){score=0;star.textContent='★ Catch'}
 else catchStar()
 document.getElementById('points').textContent=score+' / '+goal
 star.style.marginLeft=(score%3)*15+'%'
}
</script></html>`,
            );
          finish();
        }
      };
    };
  },
);

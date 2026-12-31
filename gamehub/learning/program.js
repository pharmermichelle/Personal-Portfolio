import { dungeon, chase } from "./games.js";
import { keepsake } from "./keepsake.js";
const gamePage = (
  source,
) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Star Chase</title>
<style>body{background:#201747;color:white;text-align:center;font:22px monospace}button{font:inherit;padding:14px}</style>
<h1>Star Chase</h1><p>Move to each star in order. Use the arrow keys or buttons.</p><p id="row" role="status"></p><button id="left">Left</button> <button id="right">Right</button> <button id="again">Replay</button>
<script>
${source}
const row=document.getElementById("row");
function win(){row.textContent="You win!"}
function draw(){if(score<3)row.textContent=[0,1,2,3,4].map(n=>n===x?"▲":n===targets[score]?"★":"·").join(" ")+"  "+score+"/3"}
function go(n){if(score<3){move(n);draw()}}
document.getElementById("left").onclick=()=>go(-1);
document.getElementById("right").onclick=()=>go(1);
document.getElementById("again").onclick=()=>{x=score=0;draw()};
document.onkeydown=e=>{if(e.key==="ArrowLeft")go(-1);if(e.key==="ArrowRight")go(1)};
draw()
</script></html>`;
export function program(id, k) {
  const python = id === "python-playground";
  const [source, gaps, guide, hint, prediction] = (python ? dungeon : chase)[k];
  const starter = [gaps]
    .flat()
    .reduce((s, gap) => s.replace(gap, "___"), source);
  return {
    guide:
      guide +
      " Replace each ___ and predict " +
      (python
        ? "the printed result (without quotes)."
        : "the final value of the last variable changed."),
    hint,
    play({ board, feedback, finish, signal }) {
      board.innerHTML =
        '<label>Complete the code<textarea rows="9" maxlength="1000" spellcheck="false"></textarea></label><label>Prediction <input maxlength="32" autocomplete="off"></label> <button id="testcode">Test</button> <button id="halt">Stop</button><div class="stage"></div>';
      const code = board.querySelector("textarea"),
        guess = board.querySelector("input"),
        stage = board.querySelector(".stage"),
        test = board.querySelector("#testcode");
      code.value = starter;
      let worker, timer;
      function stop() {
        clearTimeout(timer);
        worker?.terminate();
        worker = null;
        stage.replaceChildren();
      }
      signal.addEventListener("abort", stop);
      board.querySelector("#halt").onclick = () => {
        stop();
        feedback("Stopped. Test again when ready.");
      };
      code.oninput = guess.oninput = stop;
      function result(actual) {
        if (actual !== guess.value.trim())
          return feedback("Trace the variables once more. " + hint);
        code.readOnly =
          guess.readOnly =
          test.disabled =
          board.querySelector("#halt").disabled =
            true;
        if (python) {
          finish();
          keepsake(
            board,
            "dungeon.py",
            "# Python 3. Save and run with python3 dungeon.py. No packages needed.\n" +
              source +
              "\n",
          );
          stage.textContent =
            "Output: " +
            actual +
            " • Run python3 dungeon.py in a terminal with Python 3.";
          return;
        }
        if (k < 11 && ![3, 7].includes(k)) {
          finish();
          stage.textContent = "State after the move: " + actual;
          return;
        }
        if (k === 3 || k === 7) {
          let x = k === 3 ? 4 : 0,
            lives = 3;
          const line = document.createElement("output");
          stage.append(line);
          function paint() {
            line.textContent =
              [0, 1, 2, 3, 4]
                .map((n) =>
                  n === x
                    ? "▲"
                    : n === (k === 3 ? 0 : 4)
                      ? "★"
                      : k === 7 && n === 2
                        ? "×"
                        : "·",
                )
                .join(" ") + (k === 7 ? " • " + lives + " lives" : "");
          }
          paint();
          feedback(
            k === 3
              ? "Test the right boundary by moving right first. Then reach the left star."
              : "Reach the right star. A landing on × costs one life. Jump crosses two tiles.",
          );
          let tested = false;
          for (const [name, step] of [
            ["Left", -1],
            ["Right", 1],
            ...(k === 7 ? [["Jump", 2]] : []),
          ]) {
            const b = document.createElement("button");
            b.textContent = name;
            b.onclick = () => {
              if (step === 1 && x === 4) tested = true;
              x = Math.min(4, Math.max(0, x + step));
              if (k === 7 && x === 2 && --lives === 0) {
                x = 0;
                lives = 3;
                feedback("Shields restored. Try jumping over tile 2.");
              }
              paint();
              if (k === 3 && x === 0 && !tested)
                feedback(
                  "Return to 4 and press Right once more. Does the ship stay inside?",
                );
              if ((k === 3 && x === 0 && tested) || (k === 7 && x === 4)) {
                finish();
                stage.textContent = "Flight test passed!";
              }
            };
            stage.append(b);
          }
          return;
        }
        feedback("Program repaired. Steer to each star in order.");
        let x = 0,
          score = 0;
        const targets = [2, 4, 1],
          line = document.createElement("output");
        stage.append(line);
        function draw() {
          line.textContent =
            [0, 1, 2, 3, 4]
              .map((n) => (n === x ? "▲" : n === targets[score] ? "★" : "·"))
              .join(" ") +
            " " +
            score +
            "/3";
        }
        draw();
        for (const step of [-1, 1]) {
          const b = document.createElement("button");
          b.textContent = step === 1 ? "Right" : "Left";
          b.onclick = () => {
            x = Math.max(0, Math.min(4, x + step));
            if (x === targets[score]) score++;
            if (score === 3) {
              finish();
              keepsake(board, "star-chase.html", gamePage(source));
              stage.textContent = "You win! Open star-chase.html in a browser.";
            } else draw();
          };
          stage.append(b);
        }
      }
      test.onclick = () => {
        stop();
        if (code.value.trim() !== source)
          return feedback(
            hint +
              " Keep the surrounding code, indentation and spacing intact.",
          );
        if (!python) return result(prediction);
        const active = (worker = new Worker("./python-worker.js", {
          type: "module",
        }));
        stage.textContent = "Running…";
        function failed() {
          if (active !== worker) return;
          stop();
          feedback("The worker stopped. Test again.");
        }
        timer = setTimeout(failed, 12000);
        worker.onerror = failed;
        worker.onmessage = (e) => {
          if (worker !== active) return;
          if (!e.data) return failed();
          stop();
          result(e.data.join(" "));
        };
        worker.postMessage({ mission: k });
      };
    },
  };
}

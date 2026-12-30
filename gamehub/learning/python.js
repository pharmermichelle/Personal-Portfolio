import { keepsake } from "./keepsake.js";
import { register } from "./catalog.js";
const exercises = [
  ["coins = 3\nprint(coins + 4)", /^coins = (\d)\nprint\(coins ([+*]) (\d)\)$/],
  [
    'keys = 2\nif keys > 2:\n    print("Gate open")\nelse:\n    print("Locked")',
    /^keys = (\d)\nif keys (>=|>) (\d):\n    print\("Gate open"\)\nelse:\n    print\("Locked"\)$/,
  ],
  [
    "energy = 3\nfor turn in range(2):\n    energy += 1\n    print(energy)",
    /^energy = (\d)\nfor turn in range\((\d)\):\n    energy (\+=|-=) 1\n    print\(energy\)$/,
  ],
];
register(
  "python-playground",
  [
    [
      "Gold",
      "Collect 3 bags of 4 coins. Edit the operator to print the total.",
      "Use * for multiplication. Keep 3 and 4.",
    ],
    [
      "Castle gate",
      "The gate needs at least two keys. Repair the condition so two keys work.",
      "Use >= rather than > to include exactly two.",
    ],
    [
      "Countdown",
      "Create a three-turn energy game. Start at 3 and lose one each turn until zero.",
      "range(3) repeats three times. Use -= to subtract.",
    ],
  ],
  ({ i, board, $, feedback, finish, signal }) => {
    board.innerHTML =
      '<label>Python • edit single digits and operators only<textarea maxlength="300" rows="7" id="py" spellcheck="false"></textarea></label><button id="run">Run Python</button> <button id="stop">Stop</button><output class="stage" id="console"></output>';
    const code = $("py"),
      output = $("console");
    code.value = exercises[i][0];
    let worker, timer;
    function stop() {
      worker?.terminate();
      clearTimeout(timer);
      worker = null;
    }
    signal.addEventListener("abort", stop);
    code.oninput = $("stop").onclick = () => {
      stop();
      output.textContent = "Stopped";
    };
    $("run").onclick = () => {
      stop();
      const match = exercises[i][1].exec(code.value.trim());
      if (!match) {
        output.textContent = "";
        return feedback(
          "Use the starter syntax and indentation. Only single digits and the lesson operators are supported.",
        );
      }
      const a = +match[1],
        b = +match[i === 2 ? 2 : 3],
        op = match[i === 2 ? 3 : 2];
      worker = new Worker("./python-worker.js", { type: "module" });
      output.textContent = "Loading local Python…";
      const active = worker;
      function failed() {
        if (active !== worker) return;
        stop();
        output.textContent = "Python unavailable. Try running again.";
      }
      worker.onerror = failed;
      timer = setTimeout(failed, 12000);
      worker.onmessage = ({ data }) => {
        if (active !== worker) return;
        if (!data) return failed();
        stop();
        output.textContent = data.join(" → ") || "No turns";
        if (
          [
            a === 3 && b === 4 && data[0] === "12",
            a === 2 && b === 2 && data[0] === "Gate open",
            a === 3 && data.join() === "2,1,0",
          ][i]
        ) {
          code.readOnly = $("run").disabled = $("stop").disabled = true;
          if (i === 2)
            keepsake(
              board,
              "energy.py",
              "energy = 3\nfor turn in range(3):\n    energy -= 1\n    print(energy)\n",
            );
          finish();
        } else
          feedback(
            [
              "Use three groups of four. Addition combines two amounts.",
              "Keep both numbers at 2. A strict comparison leaves the gate locked.",
              "Check the starting energy, number of turns and direction of change.",
            ][i],
          );
      };
      worker.postMessage({ i, a, b, op });
    };
  },
);

import { register } from "./catalog.js";
register(
  "type-invaders",
  [
    [
      "Home row",
      "Rest your index fingers on F and J. Match the first signal, then defend two more.",
      "Left hand: asdf. Right hand: jkl;",
    ],
    [
      "Word waves",
      "Type each word from left to right. Return your fingers to home row between words.",
      "Look at the next letter, not the whole word.",
    ],
    [
      "Flight commands",
      "Use Shift for capitals and one space between words. Include punctuation.",
      "Hold Shift while tapping the first letter. Use your thumb for space.",
    ],
  ],
  ({ i, board, $, ding, feedback, finish, practice, icon, signal }) => {
    const waves = [
      ["fj", "asdf", "jkl;"],
      ["star", "orbit", "rocket"],
      ["Lift off!", "Go left.", "Fly home!"],
    ][i];
    let wave = 0,
      pos = 0,
      errors = 0,
      remaining = 30,
      timer;
    board.innerHTML =
      '<div class="stage"><div aria-hidden="true" id="alien">▟▀▙</div><output id="target"></output>' +
      icon("ship") +
      '<p id="status"></p><div id="time"></div></div><label>Fire lasers <input id="fire" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1"></label> <button id="pause">Pause</button>';
    const fire = $("fire"),
      pause = $("pause");
    pause.hidden = practice;
    function paint() {
      const hit = document.createElement("mark");
      hit.textContent = waves[wave].slice(0, pos);
      $("target").replaceChildren(hit, waves[wave].slice(pos));
      $("status").textContent =
        "Wave " +
        (wave + 1) +
        "/3 · " +
        pos +
        " letters hit · " +
        errors +
        " misses";
      $("time").textContent = practice
        ? "Unlimited time"
        : remaining + " seconds • starts on first key";
      $("alien").style.transform = "translateY(" + (30 - remaining) + "px)";
    }
    function stop() {
      clearInterval(timer);
      timer = null;
    }
    signal.addEventListener("abort", stop);
    function tick() {
      if (document.hidden || !document.hasFocus()) return;
      if (--remaining === 0) {
        stop();
        remaining = 30;
        pos = 0;
        feedback(
          "Shield recharged. Try this signal again or choose untimed practice.",
        );
      }
      paint();
    }
    pause.onclick = () => {
      if (timer) {
        stop();
        fire.disabled = true;
        pause.textContent = "Resume";
      } else {
        fire.disabled = false;
        pause.textContent = "Pause";
        fire.focus();
      }
    };
    fire.oninput = () => {
      const hit = fire.value;
      fire.value = "";
      if (!hit) return;
      if (!practice && !timer) timer = setInterval(tick, 1000);
      const needed = waves[wave][pos];
      if (hit !== needed) {
        errors++;
        feedback(
          "Try " +
            (needed === " " ? "Space" : needed) +
            " at position " +
            (pos + 1) +
            ". Check Shift and letter order.",
        );
      } else {
        pos++;
        feedback("Direct hit!");
        ding();
        if (pos === waves[wave].length) {
          stop();
          pos = 0;
          remaining = 30;
          if (++wave === waves.length) {
            board.textContent =
              "Sector safe! Three ships cleared with " +
              errors +
              " missed keys.";
            return finish();
          }
          feedback("Wave cleared! Defend the next signal.");
        }
      }
      paint();
    };
    paint();
  },
);

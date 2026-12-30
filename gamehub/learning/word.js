import { register } from "./catalog.js";
register(
  "word-wizard",
  "Word Wizard",
  "Cast spells by restoring a magical dictionary.",
  [
    [
      "Spelling",
      "Memorize each spell, then hide it and type it from memory.",
      "Split a word into smaller sounds. Watch the silent e in flame.",
    ],
    [
      "Scrambles",
      "Rearrange every rune into the word that matches the clue.",
      "Look for familiar pairs like oo in moon.",
    ],
    [
      "Vocabulary",
      "Read the definition and restore the missing word.",
      "Ask for a rune to reveal the next letter.",
    ],
  ],
  ({ i, board, $, feedback, finish, icon, ding }) => {
    const spells = [
      [
        ["flame", "A tongue of fire"],
        ["spark", "A tiny flash of fire"],
        ["magic", "The power of spells"],
      ],
      [
        ["moon", "Earth’s natural satellite", "onom"],
        ["wand", "A magician’s stick", "dnaw"],
        ["cloak", "A loose outer garment", "kaloc"],
      ],
      [
        ["fragile", "Easily broken"],
        ["vanish", "Disappear suddenly"],
        ["ancient", "Very old"],
      ],
    ][i];
    let index = 0;
    function draw() {
      const [word, clue, runes] = spells[index];
      board.innerHTML =
        '<div class="stage forest">' +
        icon("hat") +
        "<p>Spell " +
        (index + 1) +
        " • " +
        clue +
        '</p><output id="runes"></output></div><button id="hide">Hide spell</button><form hidden><label>Spell <input id="spell" maxlength="16" autocomplete="off" spellcheck="false"></label> <button>Cast</button> <button type="button" id="reveal">Reveal rune</button></form>';
      const input = $("spell"),
        form = board.querySelector("form");
      let shown = 0;
      function reveal() {
        $("runes").textContent =
          word.slice(0, shown) + "_".repeat(word.length - shown);
      }
      $("reveal").onclick = () => {
        shown = Math.min(shown + 1, word.length);
        reveal();
        input.focus();
      };
      $("hide").onclick = () => {
        $("hide").hidden = true;
        form.hidden = false;
        reveal();
        input.focus();
      };
      if (i) {
        $("hide").hidden = true;
        form.hidden = false;
        reveal();
        if (runes) $("runes").textContent = runes;
      } else $("runes").textContent = word;
      form.onsubmit = (e) => {
        e.preventDefault();
        const guess = input.value.trim().toLowerCase();
        if (guess !== word) {
          let k = 0;
          while (guess[k] === word[k]) k++;
          feedback(
            k === word.length
              ? "Remove the extra letters after " + word + "."
              : "Letter " +
                  (k + 1) +
                  " should be “" +
                  word[k] +
                  "”. " +
                  clue +
                  " takes " +
                  word.length +
                  " letters.",
          );
          input.focus();
          return;
        }
        ding();
        feedback(
          "Spell restored! " + word + " means " + clue.toLowerCase() + ".",
        );
        if (++index === 3) {
          board.textContent = "All three spells restored!";
          return finish();
        }
        draw();
        $(i ? "spell" : "hide").focus();
      };
    }
    draw();
  },
);

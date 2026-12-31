import { adventure, button, shuffle } from "./common.js";
// Ordered phrase tiles preserve alternative readings outside the requested structure.
export const messages = [
  [
    "Naming the crew",
    "The|pilot|waves|.",
    "noun",
    "pilot",
    "A noun names a person, place or thing.",
  ],
  [
    "Action report",
    "Two|rockets|launch|.",
    "verb",
    "launch",
    "A verb can express an action.",
  ],
  [
    "Describe the moon",
    "A|silver|moon|rises|.",
    "adjective",
    "silver",
    "An adjective describes a noun.",
  ],
  [
    "Signal speed",
    "We|land|softly|.",
    "adverb",
    "softly",
    "An adverb can describe how an action happens.",
  ],
  [
    "Ask mission control",
    "Can|we|dock|?",
    "question mark",
    "?",
    "A direct question ends with a question mark.",
  ],
  [
    "Agreement",
    "The|satellite|orbits|Earth|.",
    "singular present-tense verb",
    "orbits",
    "One satellite orbits. Several satellites orbit.",
    "orbit",
  ],
  [
    "Past mission",
    "Yesterday|the|crew|landed|.",
    "past-tense verb",
    "landed",
    "Yesterday places the landing in the past.",
    "lands",
  ],
  [
    "Ownership",
    "The|pilot’s|helmet|fits|.",
    "possessive noun",
    "pilot’s",
    "An apostrophe and s mark one pilot as the owner.",
    "pilots",
  ],
  [
    "Contraction",
    "We|can’t|see|Mars|.",
    "contraction",
    "can’t",
    "A contraction uses an apostrophe where letters are omitted.",
    "cant",
  ],
  [
    "Join two thoughts",
    "I|sent a signal|,|but|no one answered|.",
    "coordinating conjunction",
    "but",
    "Use a comma before but when joining two independent clauses.",
  ],
  [
    "Opening clause",
    "When|the alarm rang|,|we|woke|.",
    "subordinating conjunction",
    "When",
    "When introduces the dependent clause. A comma separates this opener.",
  ],
  [
    "Direct address",
    "Captain|,|check|the radar|.",
    "word naming the listener",
    "Captain",
    "Set a name or title used in direct address apart with a comma.",
  ],
  [
    "Related clauses",
    "The engines stopped|;|the lights stayed on|.",
    "semicolon",
    ";",
    "A semicolon can join closely related independent clauses.",
  ],
  [
    "List transmission",
    "Pack|food|,|water|,|and|tools|.",
    "conjunction",
    "and",
    "This exercise uses a serial comma before the last item.",
  ],
  [
    "Final log",
    "Although|fuel was low|,|the crew|returned|safely|.",
    "adverb",
    "safely",
    "Although starts a dependent clause. Safely tells how the crew returned.",
  ],
];
const orders = [
  "Name the pilot, then say what the pilot does.",
  "Report the launch of two rockets.",
  "Describe the moon before naming it.",
  "Put the manner after the action.",
  "Ask for permission to dock.",
  "Report a single satellite in the present tense.",
  "Start with Yesterday.",
  "Describe a helmet belonging to one pilot.",
  "Use the short form of cannot.",
  "Start with I and join the clauses with but.",
  "Begin with the time clause.",
  "Address the captain first.",
  "Join two complete clauses with a semicolon.",
  "List food, water and tools in that order. Use a serial comma.",
  "Lead with a concession. Put the adverb last.",
];
const sentence = (words) => words.join(" ").replace(/ ([,.;?])/g, "$1");
adventure(
  "grammar-galaxy",
  messages.map(([title, , , target, h], i) => [
    title,
    orders[i] + " Build the transmission, then identify a part of it.",
    h,
  ]),
  ({ station, i, feedback, finish }) => {
    const [, pattern, role, target, reason, extra] = messages[i],
      tokens = pattern.split("|");
    station.innerHTML =
      '<p class="panel" role="status">Waiting for a transmission</p><div></div><div></div>';
    const [screen, bank, actions] = station.children,
      used = [];
    function paint() {
      screen.textContent =
        sentence(used.map((b) => b.textContent)) ||
        "Waiting for a transmission";
    }
    for (const tile of shuffle(extra ? [...tokens, extra] : tokens))
      button(bank, tile, (b) => {
        used.push(b);
        b.disabled = true;
        paint();
        (bank.querySelector(":enabled") || actions.lastChild).focus();
      });
    button(actions, "Undo", () => {
      const last = used.pop();
      if (last) {
        last.disabled = false;
        last.focus();
        paint();
      }
    });
    button(actions, "Clear", () => {
      for (const b of used) b.disabled = false;
      used.length = 0;
      paint();
    });
    button(actions, "Transmit", () => {
      const wrong = tokens.findIndex((v, n) => v !== used[n]?.textContent);
      if (wrong >= 0 || used.length !== tokens.length)
        return feedback(
          (wrong < 0
            ? "Remove an extra tile."
            : "Check tile " + (wrong + 1) + " and the requested order.") +
            " " +
            reason,
        );
      bank.remove();
      actions.replaceChildren();
      const q = document.createElement("p");
      q.textContent = "Tap the " + role + " in your message.";
      actions.append(q);
      for (const word of new Set(tokens))
        button(actions, word, () =>
          word === target
            ? finish(sentence(tokens) + " • " + reason)
            : feedback("Look again at “" + word + "”. " + reason),
        );
      actions.querySelector("button").focus();
      feedback("Signal received. Explain your edit.");
    });
  },
);

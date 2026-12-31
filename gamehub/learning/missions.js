// Each station contains two applications and a final transfer task.
const typing = [
  "qwert|yuiop|pretty power",
  "zxcv|bnm|mix cab",
  "ask|lake|flask",
  "moon|green|balloon",
  "Earth|Mars|Blue Sky",
  "Red, blue|One, two|Yes, captain.",
  "42|Zone 19|Dock 305",
  "it's|we'll|Don't drift.",
  "Ready?|Who goes?|Is it safe?",
  "A+B|50%|fuel=9",
  "X:4|Y:8|Go (2, 3)",
  "SOS!|Dock 7, now.|We need 12 cells!",
];
const words = [
  "knight:armored warrior|knee:joint in your leg|write:put words on paper",
  "cake:baked birthday treat|kite:flying toy on a string|hope:wish for a good outcome",
  "boxes:more than one box|berries:more than one berry|mice:more than one mouse",
  "jumped:jump yesterday|carried:carry yesterday|went:go yesterday",
  "unfair:not fair|replay:play again|misread:read incorrectly",
  "careful:full of care|fearless:without fear|kindness:quality of being kind",
  "sea:sail on the ___ (see / sea)|their:___ house (there / their)|two:___ apples (to / two)",
  "rapid:fast (r)|tiny:small (t)|silent:quiet (s)",
  "empty:opposite of full|narrow:opposite of wide|scarce:opposite of abundant (s)",
  "planet:netpla • world|forest:sterof • many trees|puzzle:zpeluz • brain teaser",
  "shelter:We found ___ from rain (s)|drought:A long time without rain (d)|nocturnal:Active at night (n)",
  "libraries:more than one library|rewrite:write again|brave:opposite of cowardly (b)",
];
const science = [
  [
    "Cool pure water from 5°C to −5°C at normal pressure. What is the equilibrium state?",
    "solid",
    "liquid",
    "Freezing occurs around 0°C.",
  ],
  [
    "Raise water from 90°C to 110°C at normal pressure. Which state remains at equilibrium?",
    "gas",
    "liquid",
    "The boiling point is about 100°C.",
  ],
  [
    "Water vapor cools below its dew point above freezing. What forms?",
    "droplets",
    "more vapor",
    "Condensation transfers water into the liquid phase.",
  ],
  [
    "Shade a meadow. Which process loses its direct energy source?",
    "photosynthesis",
    "respiration",
    "Plants use light to make sugars.",
  ],
  [
    "Remove foxes from a simplified grass–rabbit–fox chain. With food plentiful, what happens first to rabbit survival?",
    "increases",
    "decreases",
    "Predation is one source of mortality.",
  ],
  [
    "Track blood from the right ventricle. Where does it go next?",
    "lungs",
    "body tissues",
    "Pulmonary arteries lead to the lungs.",
  ],
  [
    "Move the diaphragm down during normal inhalation. Chest volume…",
    "increases",
    "decreases",
    "Increasing volume lowers pressure and draws air in.",
  ],
  [
    "After the stomach, where are most nutrients absorbed?",
    "small intestine",
    "large intestine",
    "Villi give the small intestine a large absorbing surface.",
  ],
  [
    "A planet rotates twice as fast relative to the stars. Its rotation period…",
    "halves",
    "doubles",
    "Period is the reciprocal of rotation rate.",
  ],
  [
    "Tilt the northern hemisphere toward the Sun. Its days generally become…",
    "longer",
    "shorter",
    "Axial tilt changes daylight and solar elevation.",
  ],
  [
    "Double the distance between two point masses. Their gravitational force becomes…",
    "one quarter",
    "one half",
    "Force follows the inverse square of distance.",
  ],
  [
    "Compare circular orbits at 1 and 9 AU around a solar mass. Which period belongs to 9 AU?",
    "27 years",
    "9 years",
    "Period squared equals distance cubed in these units.",
  ],
];
const explanations = [
  "Water releases latent heat as ice crystals form.",
  "Vapor pressure reaches the surrounding pressure at a lower temperature.",
  "A phase change rearranges molecules without creating new ones.",
  "Plants use sugars for cellular respiration, even in the dark.",
  "Rabbits eat grass, and drought and other factors affect regrowth.",
  "Oxygenated blood returns to the left atrium.",
  "Elastic recoil moves air out during quiet breathing.",
  "The colon absorbs water from remaining material.",
  "Rotation is a spin. An orbit is a path around another body.",
  "At a solstice the two hemispheres tilt in opposite directions relative to the Sun.",
  "Force is proportional to the product of the two masses.",
  "The square root of four cubed is eight.",
];
const follow = [
  ["Freezing releases heat to the surroundings.", "yes"],
  ["Lower pressure generally lowers the boiling point.", "yes"],
  ["Condensation creates new water molecules.", "no"],
  ["Plants also perform cellular respiration.", "yes"],
  ["More rabbits always mean more grass.", "no"],
  ["Blood normally returns from lungs to the right atrium.", "no"],
  ["At rest the diaphragm relaxes during exhalation.", "yes"],
  ["The large intestine absorbs water.", "yes"],
  ["One spin around an axis is an orbit.", "no"],
  ["Both hemispheres experience summer together.", "no"],
  ["Doubling just one mass doubles the force.", "yes"],
  ["A 4 AU orbit takes 8 years in this model.", "yes"],
];
const dollars = (c) => "$" + (c / 100).toFixed(2);
function numeric(id, k, n) {
  const a = n + 2,
    b = n + 3;
  if (id === "math-mine")
    return [
      ["Fill the first ten, then add the rest.", a + 18 + " + 9", a + 27],
      ["Exchange a ten for ten ones.", 50 + a + " − 18", 32 + a],
      [
        "Multiply the load by the number of carts.",
        a + " carts of " + b,
        a * b,
      ],
      [
        "Divide the total equally.",
        a * b + " gems in " + a + " bags. Gems per bag?",
        b,
      ],
      [
        "Keep the common denominator. Enter the numerator.",
        a + "/10 + 3/10 = ?/10",
        a + 3,
      ],
      [
        "Subtract counts of equal parts. Enter the numerator.",
        "9/12 − " + a + "/12 = ?/12",
        9 - a,
      ],
      ["Scale both parts by the same factor.", "1/2 = ?/" + a * 2, a],
      ["Ten tenths make one whole.", a + "/10 + 0.9", (a + 9) / 10],
      ["Align both decimal points.", a + ".05 − 0.17", (a * 100 - 12) / 100],
      [
        "Multiply as whole hundredths, then divide by 100.",
        a + " × 0.35",
        (35 * a) / 100,
      ],
      ["Divide by four, then triple.", "Three quarters of " + a * 4, a * 3],
      [
        "Remove waste before sharing.",
        a + " loads of 12, discard " + a * 2 + ", split among 5. Each?",
        a * 2,
      ],
    ][k];
  if (id === "geometry-quest")
    return [
      [
        "Count the sides of each triangle separately.",
        a + " separate triangles. Total sides?",
        3 * a,
      ],
      [
        "A quadrilateral has four vertices.",
        a + " separate rectangles. Total corners?",
        4 * a,
      ],
      ["One full turn is 360°.", a + " eighth-turns. Degrees?", 45 * a],
      [
        "Complementary angles sum to 90°.",
        a * 10 + "° plus how many degrees makes a right angle?",
        90 - a * 10,
      ],
      [
        "A straight line measures 180°.",
        a * 20 + "° plus how many degrees makes a straight line?",
        180 - a * 20,
      ],
      [
        "Reflect across x = 0. The distance stays the same.",
        "Mirror (" + a + ", 2). New x?",
        -a,
      ],
      [
        "Fence all four sides.",
        a + " × " + b + " rectangle. Perimeter?",
        2 * (a + b),
      ],
      [
        "Each row has the same number of unit tiles.",
        a + " rows of " + b + ". Area?",
        a * b,
      ],
      [
        "Divide the area by the known width.",
        "Area " + a * b + ", width " + a + ". Length?",
        b,
      ],
      [
        "A triangle fills half its base-height rectangle.",
        "Base " + 2 * a + ", perpendicular height " + b + ". Area?",
        a * b,
      ],
      [
        "Count unit cubes in each layer, then all layers.",
        a + " × " + b + " × 3 prism. Volume?",
        3 * a * b,
      ],
      [
        "Subtract the path area before finding soil volume.",
        a +
          " × " +
          b +
          " garden, path covers " +
          a +
          " square units. Soil 2 units deep elsewhere. Volume?",
        2 * (a * b - a),
      ],
    ][k];
  return [
    ["Each quarter adds 25 cents.", a + " quarters and a dime", 25 * a + 10],
    [
      "Combine bill values before adding coins.",
      a + " five-dollar bills and 2 quarters",
      500 * a + 50,
    ],
    ["Multiply in cents.", a + " pencils at $0.65", 65 * a],
    ["Add both line totals.", a + " at $1.20 and two at $0.35", 120 * a + 70],
    [
      "Subtract the price from tender.",
      "$10 paid for " + dollars(135 * a),
      1000 - 135 * a,
    ],
    ["Divide the price by two.", dollars(150 * a) + " at half price", 75 * a],
    ["Subtract one tenth.", dollars(110 * a) + " with 10% off", 99 * a],
    ["Keep three quarters.", dollars(160 * a) + " with 25% off", 120 * a],
    [
      "Compare both totals and enter the lower one.",
      a + " at $2 or a pack at " + dollars(190 * a),
      190 * a,
    ],
    [
      "Add five cents for each dollar.",
      dollars(200 * a) + " plus 5% tax",
      210 * a,
    ],
    [
      "Every third item is free.",
      a * 3 + " items at $0.80, buy two get one free",
      160 * a,
    ],
    [
      "Discount first, tax second, then calculate change.",
      "$20 paid for " + dollars(400 * a) + ", 25% off then 10% tax. Change?",
      2000 - 330 * a,
    ],
  ][k];
}
export function lesson(id, k, practice) {
  const type = id === "type-invaders",
    word = id === "word-wizard",
    lab = id === "science-lab-99",
    cash = id === "cash-register-rush";
  const offset = practice ? Math.floor(Math.random() * 3) : 0;
  const rounds = Array.from({ length: lab ? 2 : 3 }, (_, j) => {
    const n = (j + offset) % 3;
    if (type) {
      const t = typing[k].split("|")[n];
      return [
        "Check spaces and Shift. Keep your eyes on the next character.",
        t,
        t,
      ];
    }
    if (word) {
      const [answer, clue] = words[k].split("|")[n].split(":");
      return [
        "Think about the sound, meaning and letter pattern.",
        clue + " • " + answer.length + " letters",
        answer,
      ];
    }
    if (lab) {
      const [q, a, b, h] = science[k];
      return j
        ? [explanations[k], follow[k][0], follow[k][1], ["yes", "no"]]
        : [h, q, a, [a, b]];
    }
    const [hint, prompt, value] = numeric(id, k, n);
    return [hint, prompt, cash ? dollars(value).slice(1) : String(value)];
  });
  return {
    guide: type
      ? "Transmit three signals exactly."
      : word
        ? "Restore three missing dictionary entries."
        : lab
          ? "Predict the outcome, then test a related claim."
          : cash
            ? "Ring up each result in dollars. Example: 75 cents is 0.75. No tax unless shown."
            : "Solve three related problems. Enter the number without units.",
    hint: rounds[0][0],
    play({ board, feedback, finish, icon, ding }) {
      let j = 0;
      function show() {
        const [why, prompt, answer, choices] = rounds[j];
        board.innerHTML =
          '<div class="stage">' +
          icon(type ? "ship" : word ? "hat" : "gem") +
          "<p>Station " +
          (j + 1) +
          " of " +
          rounds.length +
          "</p><output></output></div>";
        board.querySelector("output").textContent = prompt;
        function check(raw) {
          const value = type ? raw : raw.trim().toLowerCase();
          const ok =
            choices || word || type
              ? value === answer
              : /^-?(?:\d+|\d*\.\d{1,2})$/.test(value) &&
                Number(value) === Number(answer);
          if (!ok) {
            if (type || word) {
              let i = 0;
              while (answer[i] === value[i]) i++;
              return feedback(
                "Check position " +
                  (i + 1) +
                  ". " +
                  (answer[i]
                    ? "Try “" + answer[i] + "”."
                    : "Remove extra characters."),
              );
            }
            return feedback(why + " Try again.");
          }
          ding();
          if (++j === rounds.length) {
            board.textContent =
              "Mission complete. " +
              (lab ? why : "All three stations cleared.");
            return finish();
          }
          show();
          feedback("Correct! " + why);
        }
        if (choices) {
          for (const label of Math.random() < 0.5
            ? choices
            : [...choices].reverse()) {
            const button = document.createElement("button");
            button.textContent = label;
            button.onclick = () => check(label);
            board.append(button);
          }
        } else {
          const form = document.createElement("form");
          form.innerHTML =
            '<label>Answer <input autocomplete="off" spellcheck="false" autocapitalize="off" maxlength="60"></label> <button>Submit</button>';
          board.append(form);
          form.onsubmit = (e) => {
            e.preventDefault();
            check(form.querySelector("input").value);
          };
        }
        if (j) board.querySelector("input,button").focus();
      }
      show();
    },
  };
}

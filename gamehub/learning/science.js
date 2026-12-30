import { register } from "./catalog.js";
register(
  "science-lab-99",
  "Science Lab '99",
  "Run virtual experiments from cells to solar orbits.",
  [
    [
      "Matter",
      "Simulate pure water at normal atmospheric pressure. Find a liquid state and then a gas.",
      "At equilibrium above 0°C and below 100°C water is liquid. Above 100°C it is vapor.",
    ],
    [
      "Living systems",
      "Build a food chain from sunlight to predator. Then trace oxygen-rich blood from the lungs through the heart to the body.",
      "Grass captures light. Rabbits eat grass. After the lungs, blood enters the left atrium before the left ventricle.",
    ],
    [
      "Astronomy",
      "Set a circular orbit around a Sun-mass star. Find a period of 1 Earth year, then about 8 years.",
      "For a tiny planet, period in years is the square root of distance in AU cubed. One AU is roughly Earth’s distance from the Sun.",
    ],
  ],
  ({ i, board, $, feedback, finish, icon }) => {
    let phase = 0,
      value = 0;
    const paths = [
      ["Grass", "Rabbit", "Fox"],
      ["Left atrium", "Left ventricle", "Aorta"],
    ];
    let chain = [];
    function draw() {
      board.innerHTML =
        '<div class="stage">' +
        icon(i === 2 ? "ship" : i ? "hat" : "gem") +
        '<output id="reading"></output><span id="goal"></span></div><div class="row"></div><button id="record">Record finding</button>';
      const reading = $("reading");
      $("goal").textContent = [
        phase ? "Make vapor" : "Make liquid",
        phase ? "Lungs → body" : "Sun → predator",
        phase ? "8 years" : "1 year",
      ][i];
      function measure() {
        reading.textContent = [
          value +
            "°C • " +
            (value < 0 ? "solid" : value < 100 ? "liquid" : "gas"),
          chain.join(" → ") || "Choose the first link",
          value + " AU • " + Math.sqrt(value ** 3).toFixed(2) + " years",
        ][i];
      }
      const choices = [
        [-10, 20, 80, 110],
        phase
          ? ["Aorta", "Left ventricle", "Left atrium"]
          : ["Rabbit", "Fox", "Grass"],
        [0.5, 1, 2, 3, 4],
      ][i];
      value = choices[0];
      for (const choice of choices) {
        const b = document.createElement("button");
        b.textContent = choice + (i === 2 ? " AU" : i ? "" : "°C");
        b.onclick = () => {
          if (i === 1) {
            if (choice !== paths[phase][chain.length])
              return feedback(
                phase
                  ? "Follow blood flow: lungs → left atrium → left ventricle → aorta."
                  : "Start with the producer, then its consumer, then the predator.",
              );
            chain.push(choice);
            feedback("Correct link.");
          } else value = choice;
          measure();
        };
        board.querySelector(".row").append(b);
      }
      measure();
      $("record").onclick = () => {
        const ok = [
          phase ? value > 100 : value > 0 && value < 100,
          chain.length === 3,
          value === (phase ? 4 : 1),
        ][i];
        if (!ok)
          return feedback(
            [
              "Compare the reading with the freezing and boiling points.",
              "Complete all three links before recording.",
              "A larger orbit takes longer. Compare the years shown to the goal.",
            ][i],
          );
        if (phase) {
          board.textContent = [
            "Liquid and vapor observed at constant pressure.",
            "Energy flow and circulation traced.",
            "Four times the radius gives eight times the period.",
          ][i];
          return finish();
        }
        phase++;
        chain = [];
        draw();
        feedback("Observation logged. Try the second investigation.");
        board.querySelector("button").focus();
      };
    }
    draw();
  },
);

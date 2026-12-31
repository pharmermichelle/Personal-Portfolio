import { adventure, button, shuffle } from "./common.js";
// Capacities are abstract teaching units, not predictions of animal counts.
const branches = [
  ["duckweed", "duck", "Ducks feed on both snails and duckweed."],
  ["acorns", "mouse", "Some woodland mice eat acorns as well as other seeds."],
  [
    "native clover",
    "butterfly",
    "An adult butterfly can sip nectar from several flower species.",
  ],
  [
    "native mangrove leaf litter",
    "shrimp",
    "Shrimp can feed on algae and decomposing plant material.",
  ],
  ["native berry bush", "bird", "Some birds eat fruit as well as insects."],
];
const sites = [
  [
    "Meadow",
    "grass",
    "rabbit",
    "fox",
    "Paving removed two plant patches. Restore food for three rabbit groups.",
    1,
    3,
    1,
    0,
    3,
    1,
    2,
  ],
  [
    "Pond",
    "algae",
    "water flea",
    "small fish",
    "A storm damaged shelter. Support three grazers and one predator.",
    3,
    1,
    1,
    0,
    3,
    1,
    2,
  ],
  [
    "Oak wood",
    "oak leaves",
    "caterpillar",
    "blue tit",
    "A nest shortage limits birds. Support two predator groups.",
    4,
    4,
    0,
    0,
    4,
    2,
    2,
  ],
  [
    "Kelp forest",
    "kelp",
    "sea urchin",
    "sea otter",
    "Restore feeding grounds and shelter for four grazers.",
    2,
    2,
    2,
    0,
    4,
    2,
    4,
  ],
  [
    "Savanna",
    "grass",
    "zebra",
    "lion",
    "Support four grazer groups and two predators. Find both bottlenecks.",
    4,
    2,
    1,
    0,
    4,
    2,
    3,
  ],
  [
    "Salt marsh",
    "marsh grass",
    "grasshopper",
    "spider",
    "A dry season removes one food unit after planting.",
    2,
    4,
    2,
    1,
    4,
    2,
    3,
  ],
  [
    "Prairie",
    "grass",
    "vole",
    "hawk",
    "A drought removes two food units. Keep two predators.",
    4,
    4,
    1,
    2,
    4,
    2,
    3,
  ],
  [
    "Riverbank",
    "willow leaves",
    "beetle",
    "songbird",
    "Flooding removes one food unit. Rebuild three links.",
    3,
    2,
    0,
    1,
    4,
    2,
    6,
  ],
  [
    "Reef",
    "algae",
    "parrotfish",
    "reef shark",
    "Water stress costs one food unit. Support two predator groups.",
    3,
    3,
    1,
    1,
    4,
    2,
    4,
  ],
  [
    "Tundra",
    "sedge",
    "lemming",
    "snowy owl",
    "A short summer costs two food units. Protect three grazer groups.",
    3,
    2,
    1,
    2,
    3,
    1,
    3,
  ],
  [
    "Wetland diversity",
    "aquatic plants",
    "snail",
    "duck",
    "A plant disease removes two food units. Mix native plants to buffer one loss.",
    3,
    4,
    2,
    2,
    4,
    2,
    3,
  ],
  [
    "Woodland mosaic",
    "seeds",
    "mouse",
    "owl",
    "Diversify native cover and restore predator shelter after two units of stress.",
    4,
    4,
    0,
    2,
    4,
    2,
    4,
  ],
  [
    "Pollinator garden",
    "nectar",
    "butterfly",
    "spider",
    "Add a second native flower type and restore shelter. Stress costs two units.",
    2,
    2,
    1,
    2,
    3,
    1,
    4,
  ],
  [
    "Mangrove nursery",
    "algae",
    "shrimp",
    "snapper",
    "Provide diverse food and nursery space for four grazer groups. Stress costs two units.",
    4,
    1,
    2,
    2,
    4,
    2,
    5,
  ],
  [
    "Reserve design",
    "leaves",
    "insect",
    "bird",
    "Plan a diverse reserve for six herbivore groups and three predators. Stress costs two units.",
    5,
    4,
    1,
    2,
    6,
    3,
    7,
  ],
];
adventure(
  "ecosystem-explorer",
  sites.map(([title, p, h, c, story], i) => [
    title,
    story +
      " Build a food chain from producer to predator, then spend the restoration budget.",
    p +
      " feeds " +
      h +
      ", which feeds " +
      c +
      ". Each primary consumer group needs food and cover. Two grazer groups can support one predator group with a home." +
      (i >= 10 ? " Mix plant types to reduce stress by one." : ""),
  ]),
  ({ i, station, finish, feedback }) => {
    const [, p, h, c, , food, cover, nests, stress, need, top, budget] =
      sites[i];
    const chain = [p, h, c];
    station.innerHTML =
      '<p>Tap in the direction energy flows.</p><p class="panel">Sunlight</p><div></div>';
    const deck = station.lastElementChild;
    let link = 0;
    for (const name of shuffle([p, h, c]))
      button(deck, name, (b) => {
        if (name !== chain[link])
          return feedback(
            [
              "Begin with an organism that uses light.",
              "Next comes the animal eating the producer.",
              "Follow the food to the predator.",
            ][link],
          );
        b.disabled = true;
        station.children[1].textContent += " → " + name;
        if (++link === 3) {
          deck.remove();
          if (i < 10) return restore();
          const [source, recipient, why] = branches[i - 10];
          const web = document.createElement("div");
          web.textContent =
            "Add a branch: connect " +
            source +
            " to the " +
            (recipient === c
              ? "top consumer that also eats animals"
              : "primary consumer in this chain") +
            ". ";
          station.append(web);
          for (const animal of [h, c])
            button(web, animal, () => {
              if (animal !== recipient)
                return feedback("Trace the diet. " + why);
              station.children[1].textContent +=
                "\n" + source + " → " + recipient;
              web.remove();
              restore();
            });
          web.querySelector("button").focus();
          feedback("You built a chain. Add another food source to make a web.");
        } else deck.querySelector(":enabled").focus();
      });
    function restore() {
      const panel = document.createElement("div");
      station.append(panel);
      panel.innerHTML =
        '<p>Teaching model • each action costs one token. Each grazer needs one available food unit and one cover unit. Each predator needs a home and two grazer groups.</p><p class="panel" role="status"></p><div></div>';
      const [, meter, tray] = panel.children,
        actions = [];
      let grazers, predators, mixed;
      function draw() {
        const add = (n) => actions.filter((v) => v === n).length;
        mixed = add(3) > 0;
        const supply = Math.max(0, food + add(0) - stress + Number(mixed)),
          space = cover + add(1),
          homes = nests + add(2);
        grazers = Math.min(supply, space);
        predators = Math.min(homes, Math.floor(grazers / 2));
        meter.textContent =
          "Tokens left " +
          (budget - actions.length) +
          "\nFood after stress " +
          supply +
          " • Cover " +
          space +
          " • Homes " +
          homes +
          "\n" +
          h +
          " " +
          grazers +
          "/" +
          need +
          " • " +
          c +
          " " +
          predators +
          "/" +
          top +
          (i >= 10
            ? "\nDiverse planting: " + (mixed ? "yes" : "required")
            : "");
      }
      const names = ["Plant food", "Restore cover", "Protect homes"];
      if (i >= 10) names.push("Mix native plants");
      names.forEach((name, n) =>
        button(tray, name, () => {
          if (n === 3 && mixed)
            return feedback(
              "A second plant type already buffers one unit in this model.",
            );
          if (actions.length === budget)
            return feedback("Budget spent. Undo an action to adjust the plan.");
          actions.push(n);
          draw();
          feedback("");
        }),
      );
      button(tray, "Undo", () => {
        actions.pop();
        draw();
      });
      button(tray, "Run season", () => {
        if (i >= 10 && !mixed)
          return feedback("Include a second native plant type to spread risk.");
        if (grazers < need)
          return feedback(
            "Grazers are limited by the smaller of food and cover. Fund the lower value.",
          );
        if (predators < top)
          return feedback(
            "Check predator homes and the two-to-one food requirement.",
          );
        finish(
          "Reserve sustained. " +
            p +
            " → " +
            h +
            " → " +
            c +
            ". Real food webs have additional links and changing conditions.",
        );
      });
      draw();
      tray.firstChild.focus();
      feedback("Chain connected. Restore the limiting resources.");
    }
  },
);

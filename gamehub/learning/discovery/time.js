import { adventure, button, shuffle } from "./common.js";
// Dates use CE except where marked. Each choice is a fictional curatorial decision.
export const chapters = [
  [
    "Ancient records",
    "c. 3200 BCE|Early writing at Uruk",
    "c. 2560 BCE|Great Pyramid at Giza",
    "196 BCE|Rosetta Stone decree",
    "Label the oldest record.",
    "Mesopotamian writing",
    "Egyptian pyramid plans",
    "Uruk in southern Mesopotamia has some of the earliest known writing. Larger BCE numbers come earlier.",
  ],
  [
    "Mediterranean worlds",
    "776 BCE|Traditional date of first recorded ancient Olympics",
    "509 BCE|Traditional start of Roman Republic",
    "27 BCE|Augustus becomes first Roman emperor",
    "Build a display on the Republic. Which figure belongs in the later imperial gallery?",
    "Augustus",
    "A Republican consul",
    "Consuls were officials in the Republic. Augustus marks the start of imperial rule.",
  ],
  [
    "Across the eras",
    "221 BCE|Qin unification of China",
    "206 BCE|Beginning of Han dynasty",
    "105 CE|Cai Lun reports papermaking improvements",
    "Write the papermaking label.",
    "Earlier paper existed before this report",
    "This was the first paper ever made",
    "Archaeological paper predates Cai Lun. A dated report need not mark an invention.",
  ],
  [
    "Maya cities",
    "c. 250|Classic Maya period begins",
    "615|Pakal takes the throne at Palenque",
    "c. 900|Conventional end of Classic period",
    "Choose a closing caption.",
    "Maya communities continued",
    "Maya peoples disappeared",
    "A period label describes historical change. Maya peoples and languages are living today.",
  ],
  [
    "Trade routes",
    "7th century|Rise of Islam in Arabia",
    "762|Baghdad founded as Abbasid capital",
    "1324|Mansa Musa passes through Cairo on pilgrimage",
    "Equip a caravan crossing the Sahara in the 1300s.",
    "Plan water stops and camel transport",
    "Book a steam train",
    "Oasis routes and camels supported trans-Saharan trade centuries before railways.",
  ],
  [
    "Printing across Asia",
    "868|Dated Diamond Sutra printed in China",
    "c. 1040|Bi Sheng experiments with movable type",
    "1377|Jikji printed in Korea",
    "Describe the surviving Jikji.",
    "Printed with movable metal type",
    "Printed on a European press",
    "The surviving volume is the oldest known extant book printed with movable metal type.",
  ],
  [
    "Ocean passages",
    "1405|Zheng He begins first major voyage",
    "1492|Columbus reaches the Caribbean",
    "1498|Vasco da Gama reaches India by sea",
    "Select an accurate Caribbean map caption.",
    "Indigenous communities were already there",
    "The islands had no inhabitants",
    "Taíno and other Indigenous peoples lived in the Caribbean before European arrival.",
  ],
  [
    "Living with conquest",
    "1519|Cortés expedition enters Tenochtitlan",
    "1521|Fall of Tenochtitlan",
    "1577|Florentine Codex completed",
    "Curate accounts of the siege.",
    "Compare Nahua and Spanish narratives",
    "Treat the later codex as a live transcript",
    "The codex includes Indigenous testimony collected after the events. Date and perspective matter.",
  ],
  [
    "Sky observers",
    "1543|Copernicus publishes his heliocentric model",
    "1609|Galileo begins telescopic sky observations",
    "1610|Galileo reports moons of Jupiter",
    "What can your 1610 evidence support?",
    "Some objects orbit Jupiter",
    "All planets orbit Jupiter",
    "Observing those moons challenged the idea that all celestial objects circle Earth.",
  ],
  [
    "Revolutions",
    "1776|US Declaration of Independence",
    "1791|Haitian Revolution begins",
    "1804|Haiti declares independence",
    "Describe the new state in 1804.",
    "Independence followed a struggle against enslavement and colonial rule",
    "The revolution started in 1804",
    "The uprising began in the French colony of Saint-Domingue in 1791.",
  ],
  [
    "Steam and distance",
    "1825|Stockton and Darlington Railway opens",
    "1844|Morse telegraph demonstration between Washington and Baltimore",
    "1866|Durable transatlantic telegraph connection established",
    "Send news between London and New York in 1870.",
    "Use a cable telegram",
    "Use a satellite phone",
    "Submarine cables carried signals long before communication satellites.",
  ],
  [
    "Public health evidence",
    "1849|John Snow publishes his waterborne cholera argument",
    "1854|Broad Street outbreak investigated",
    "1855|Expanded edition includes the outbreak map",
    "Prepare an evidence label.",
    "Combine mapping with interviews and water records",
    "Claim the map alone identified a microbe",
    "Snow investigated links between water sources and illness. A map alone cannot identify a pathogen.",
  ],
  [
    "Votes for women",
    "1893|New Zealand women win parliamentary voting rights",
    "1918|Some UK women gain parliamentary voting rights",
    "1928|UK equal parliamentary franchise enacted",
    "Label a UK ballot box from 1919.",
    "Eligibility still differed by sex and age",
    "Identical eligibility applied to men and women",
    "The 1918 rules enfranchised women aged at least 30 meeting qualifications. Equal terms came in 1928.",
  ],
  [
    "Independence and change",
    "1947|British India partitioned into India and Pakistan",
    "1957|Ghana becomes independent",
    "1994|First South African election with universal adult suffrage",
    "Edit a world-history exhibit.",
    "Explain each struggle in its local context",
    "Use one independence date for all three",
    "Partition, independence from colonial rule and the end of apartheid were distinct transitions.",
  ],
  [
    "Space archive",
    "1957|Sputnik 1 enters orbit",
    "1961|Yuri Gagarin orbits Earth",
    "1969|Apollo 11 lands people on the Moon",
    "Which museum label distinguishes the milestones?",
    "Satellite, human orbit, crewed lunar landing",
    "Sputnik carried the first human",
    "Sputnik 1 was uncrewed. Gagarin flew aboard Vostok 1. Apollo 11 landed Armstrong and Aldrin.",
  ],
];
adventure(
  "trail-through-time",
  chapters.map(([title], i) => [
    title,
    "Rebuild the archive from earliest to latest. Then make an exhibit decision. Dates are CE unless marked BCE.",
    i < 3
      ? "In BCE, larger years come first. CE years increase."
      : "An event can be recorded much later. Use the dates, then check the evidence behind your caption.",
  ]),
  ({ i, station, feedback, finish }) => {
    const [, ...data] = chapters[i],
      [a, b, c, task, right, other, why] = data;
    const events = [a, b, c],
      ordered = [];
    station.innerHTML =
      '<p class="panel">Timeline • 0 of 3</p><div></div><ol></ol>';
    const [label, deck, line] = station.children;
    for (const event of shuffle(events)) {
      button(deck, event.replace("|", " • "), (b) => {
        if (events[ordered.length] !== event)
          return feedback(
            "That belongs later. Compare " +
              event.split("|")[0] +
              " with the earliest remaining date.",
          );
        ordered.push(event);
        b.disabled = true;
        const item = document.createElement("li");
        item.textContent = b.textContent;
        line.append(item);
        label.textContent = "Timeline • " + ordered.length + " of 3";
        if (ordered.length < 3) {
          deck.querySelector(":enabled").focus();
          return feedback("Filed in order. Find the next event.");
        }
        deck.replaceChildren();
        const question = document.createElement("p");
        question.textContent = task;
        station.append(question);
        const options = Math.random() < 0.5 ? [right, other] : [other, right];
        for (const choice of options)
          button(station, choice, () =>
            choice === right
              ? finish("Exhibit opened. " + why)
              : feedback("Revisit that decision. " + why),
          );
        station.querySelector("button").focus();
        feedback("Timeline restored. Use it to make your decision.");
      });
    }
  },
);

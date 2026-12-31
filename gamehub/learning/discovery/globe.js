import { adventure, button } from "./common.js";
// Rounded city or landmark coordinates, latitude then longitude.
const ports = {
  Cairo: [30, 31, "Egypt", "Africa", "Nile city near Giza"],
  Paris: [49, 2, "France", "Europe", "Eiffel Tower"],
  Tokyo: [36, 140, "Japan", "Asia", "Japanese capital on Honshu"],
  Lima: [-12, -77, "Peru", "South America", "Pacific coast capital of Peru"],
  Ottawa: [45, -76, "Canada", "North America", "Canadian capital in Ontario"],
  Canberra: [
    -35,
    149,
    "Australia",
    "Australia",
    "National capital between Sydney and Melbourne",
  ],
  McMurdo: [
    -78,
    167,
    "Antarctica",
    "Antarctica",
    "Research station on Ross Island",
  ],
  Nairobi: [
    -1,
    37,
    "Kenya",
    "Africa",
    "East African capital just south of the equator",
  ],
  Quito: [
    0,
    -78,
    "Ecuador",
    "South America",
    "Andean capital very close to the equator",
  ],
  London: [52, 0, "United Kingdom", "Europe", "Royal Observatory at Greenwich"],
  Delhi: [29, 77, "India", "Asia", "New Delhi, home of India Gate"],
  Brasília: [-16, -48, "Brazil", "South America", "Planned capital of Brazil"],
  Wellington: [
    -41,
    175,
    "New Zealand",
    "Oceania",
    "Southern tip of the North Island",
  ],
  Honolulu: [
    21,
    -158,
    "United States",
    "Oceania",
    "Hawaiian state capital on Oʻahu",
  ],
  Reykjavík: [64, -22, "Iceland", "Europe", "Capital near the Arctic Circle"],
};
const missions = [
  [
    "Africa",
    "Paris",
    "Cairo",
    "Which country is home to the capital near Giza?",
    "Egypt",
    "Morocco",
  ],
  [
    "Europe",
    "Cairo",
    "Paris",
    "Which capital has the Eiffel Tower?",
    "Paris",
    "Madrid",
  ],
  [
    "Asia",
    "Nairobi",
    "Tokyo",
    "On which continent is Japan?",
    "Asia",
    "Europe",
  ],
  [
    "South America",
    "Ottawa",
    "Lima",
    "Which country has Lima as its capital?",
    "Peru",
    "Chile",
  ],
  [
    "North America",
    "Lima",
    "Ottawa",
    "Which city is the national capital of Canada?",
    "Ottawa",
    "Toronto",
  ],
  [
    "Australia",
    "Tokyo",
    "Canberra",
    "Which capital is inland in Australia?",
    "Canberra",
    "Sydney",
  ],
  [
    "Polar science",
    "Canberra",
    "McMurdo",
    "What continent hosts McMurdo Station?",
    "Antarctica",
    "Australia",
  ],
  [
    "Latitude",
    "Cairo",
    "Nairobi",
    "Which Kenyan capital is just south of 0° latitude?",
    "Nairobi",
    "Cairo",
  ],
  [
    "Equatorial line",
    "Nairobi",
    "Quito",
    "Which city is closer to the equator?",
    "Quito",
    "Lima",
  ],
  [
    "Prime meridian",
    "Reykjavík",
    "London",
    "What longitude runs through the Greenwich reference area?",
    "0°",
    "90° E",
  ],
  [
    "Eastern longitude",
    "London",
    "Delhi",
    "India Gate is in which capital?",
    "New Delhi",
    "Mumbai",
  ],
  [
    "Western longitude",
    "Paris",
    "Brasília",
    "Which city is west of Greenwich?",
    "Brasília",
    "Canberra",
  ],
  [
    "Southern route",
    "Tokyo",
    "Wellington",
    "Which country has Wellington as its capital?",
    "New Zealand",
    "Australia",
  ],
  [
    "Pacific crossing",
    "Wellington",
    "Honolulu",
    "Which direction crosses 180° first from 175° E?",
    "East",
    "West",
  ],
  [
    "North Atlantic survey",
    "Honolulu",
    "Reykjavík",
    "Which capital lies farther north?",
    "Reykjavík",
    "Ottawa",
  ],
];
const coord = (v, pos, neg) =>
  Math.abs(v) + "°" + (v > 0 ? pos : v < 0 ? neg : "");
const describe = ([lat, lon]) =>
  coord(lat, " N", " S") + ", " + coord(lon, " E", " W");
const cell = ([lat, lon]) => [
  Math.floor((lon + 180) / 30),
  Math.min(5, Math.floor((90 - lat) / 30)),
];
function map(x, y) {
  const land =
    "M14 38L48 18L99 25L113 44L85 56L79 71L97 89L71 75L49 51Z M99 83L142 102L124 135L110 147L103 120L91 101Z M161 33L188 18L226 27L265 18L342 29L312 60L288 68L281 84L261 67L257 82L238 63L214 58L193 45L175 53Z M165 55L195 54L225 81L212 105L196 125L181 101L180 88L161 76Z M292 112L325 102L334 123L320 135L292 124Z M0 166L87 158L176 168L260 153L360 162V180H0Z";
  return (
    '<svg class="atlas" aria-hidden="true" viewBox="0 0 360 180"><path fill="#86c8a4" d="' +
    land +
    '"/>' +
    Array.from(
      { length: 72 },
      (_, j) =>
        '<rect x="' +
        (j % 12) * 30 +
        '" y="' +
        Math.floor(j / 12) * 30 +
        '" width="30" height="30" stroke="#122441" fill="' +
        (j === y * 12 + x ? "#ffde62" : "none") +
        '"/>',
    ).join("") +
    '<path fill="#291c50" d="M' +
    (30 * x + 8) +
    " " +
    (30 * y + 15) +
    'l7 -8 7 8h-4v7h-6v-7Z"/></svg>'
  );
}
adventure(
  "globe-trotter",
  missions.map(([title, , to, q]) => [
    title,
    "Plan a route. " + q,
    "Latitude measures north or south of the equator. Longitude measures east or west of Greenwich. Destination clue: " +
      ports[to][4] +
      ".",
  ]),
  ({ station, i, feedback, finish }) => {
    const [, start, to, q, right, other] = missions[i],
      target = ports[to];
    let [x, y] = cell(ports[start]);
    const [tx, ty] = cell(target);
    station.innerHTML = "<p>Passport desk • " + q + "</p>";
    for (const label of Math.random() < 0.5 ? [other, right] : [right, other])
      button(station, label, () => {
        if (label !== right)
          return feedback(
            "Check the atlas note. " +
              target[4] +
              ". " +
              (i === 13
                ? "Eastward longitude increases toward 180°."
                : describe(target)),
          );
        station.innerHTML =
          "<p>Start: " +
          start +
          ". Find the 30° square containing " +
          (to === "Delhi" ? "New Delhi" : to) +
          " at about " +
          describe(target) +
          '.</p><div></div><p role="status" class="panel"></p><div></div><p>Schematic map • north up. At a boundary use the square to the south or east. East and west wrap at 180°.</p>';
        const [, image, status, tray] = station.children;
        function draw() {
          image.innerHTML = map(x, y);
          status.textContent =
            "Latitude " +
            coord(90 - y * 30, " N", " S") +
            " to " +
            coord(60 - y * 30, " N", " S") +
            "\nLongitude " +
            coord(x * 30 - 180, " E", " W") +
            " to " +
            coord(x * 30 - 150, " E", " W");
        }
        for (const [label, dx, dy] of [
          ["North", 0, -1],
          ["West", -1, 0],
          ["East", 1, 0],
          ["South", 0, 1],
        ])
          button(tray, label, () => {
            if (y + dy < 0 || y + dy > 5)
              return feedback(
                "You reached the polar edge. Move along a longitude toward the equator.",
              );
            x = (x + dx + 12) % 12;
            y += dy;
            draw();
            feedback("");
          });
        button(tray, "Land", () => {
          if (x === tx && y === ty)
            return finish(
              "Passport stamped. " + target[4] + " • " + describe(target) + ".",
            );
          feedback(
            y !== ty
              ? "Compare latitudes. Go " + (y > ty ? "north." : "south.")
              : "Latitude correct. Go " +
                  ((tx - x + 12) % 12 <= 6 ? "east." : "west."),
          );
        });
        draw();
        tray.firstChild.focus();
        feedback("Route unlocked. Match both coordinate ranges.");
      });
  },
);

function entry(id, title, desc, room, load) {
  return {
    id,
    title,
    desc,
    room,
    load,
    href: "#" + id,
    genre: ["learning", room],
    platform: ["desktop", "mobile"],
    levelCount: 15,
  };
}
export const catalog = [
  entry(
    "type-invaders",
    "Type Invaders",
    "Defend the stars with accurate keystrokes.",
    "arcade",
    () => import("./typing.js"),
  ),
  entry(
    "math-mine",
    "Math Mine",
    "Route a drill through whole and fractional ore seams.",
    "arcade",
    () => import("./mine.js"),
  ),
  entry(
    "word-wizard",
    "Word Wizard",
    "Cast spells by restoring a magical dictionary.",
    "arcade",
    () => import("./word.js"),
  ),
  entry(
    "homepage-hero",
    "Homepage Hero",
    "Code and keep a personal HTML page.",
    "lab",
    () => import("./editor.js"),
  ),
  entry(
    "style-studio",
    "Style Studio",
    "Design a colorful interactive club page.",
    "lab",
    () => import("./editor.js"),
  ),
  entry(
    "robot-logic",
    "Robot Logic",
    "Program a rover with visual command blocks.",
    "lab",
    () => import("./robot.js"),
  ),
  entry(
    "geometry-quest",
    "Geometry Quest",
    "Build shapes, reflect tiles and stack unit cubes.",
    "arcade",
    () => import("./geometry.js"),
  ),
  entry(
    "cash-register-rush",
    "Cash Register Rush",
    "Scan baskets, apply coupons and count out change.",
    "arcade",
    () => import("./cash.js"),
  ),
  entry(
    "science-lab-99",
    "Science Lab '99",
    "Run virtual experiments from cells to solar orbits.",
    "arcade",
    () => import("./science.js"),
  ),
  entry(
    "script-arcade",
    "Script Arcade",
    "Program a playable star catcher with JavaScript.",
    "lab",
    () => import("./script.js"),
  ),
  entry(
    "python-playground",
    "Python Playground",
    "Run Python in a local treasure adventure.",
    "lab",
    () => import("./python.js"),
  ),
  entry(
    "debug-detective",
    "Debug Detective",
    "Repair markup, styles and a broken clue counter.",
    "lab",
    () => import("./detective.js"),
  ),
  entry(
    "trail-through-time",
    "Trail Through Time",
    "Build timelines and make decisions using period evidence.",
    "discovery",
    () => import("./discovery/time.js"),
  ),
  entry(
    "globe-trotter",
    "Globe Trotter",
    "Plot courses to capitals and landmarks on a world grid.",
    "discovery",
    () => import("./discovery/globe.js"),
  ),
  entry(
    "ecosystem-explorer",
    "Ecosystem Explorer",
    "Restore habitats and balance food webs.",
    "discovery",
    () => import("./discovery/eco.js"),
  ),
  entry(
    "circuit-city",
    "Circuit City",
    "Build, test and repair virtual circuits.",
    "discovery",
    () => import("./discovery/circuit.js"),
  ),
  entry(
    "grammar-galaxy",
    "Grammar Galaxy",
    "Assemble sentences and repair the station log.",
    "discovery",
    () => import("./discovery/grammar.js"),
  ),
  entry(
    "memory-museum",
    "Memory Museum",
    "Reconstruct exhibits using patterns and logic.",
    "discovery",
    () => import("./discovery/memory.js"),
  ),
];
export function register(id, lessons, play) {
  const item = catalog.find((g) => g.id === id);
  if (item.room === "discovery") {
    if (lessons.length !== item.levelCount)
      throw Error("Incomplete adventure: " + id);
    Object.assign(item, { lessons, play });
    return;
  }
  if (lessons.length !== 3) throw Error("Unexpected lesson count for " + id);
  const topics = paths[id].split("|");
  if (topics.length !== 12) throw Error("Expected twelve missions");
  Object.assign(item, {
    lessons: [...lessons, ...topics.map((t) => [t])],
    play,
  });
}
const paths = {
  "type-invaders":
    "Top row|Bottom row|Hand changes|Double letters|Capitals|Commas|Numbers|Apostrophes|Questions|Symbols|Coordinates|Distress call",
  "math-mine":
    "Carry tens|Borrow tens|Equal carts|Share ore|Common denominators|Fraction difference|Equivalent shares|Tenths|Hundredths|Multiply decimals|Fraction of ore|Mine ledger",
  "word-wizard":
    "Silent letters|Long vowels|Plurals|Past tense|Prefixes|Suffixes|Homophones|Synonyms|Antonyms|Mixed runes|Context clues|Field dictionary",
  "geometry-quest":
    "Triangle|Quadrilateral|Turn angle|Complement|Supplement|Reflection|Fencing|Tiling|Missing side|Triangle area|Cuboid|Build a garden",
  "cash-register-rush":
    "Count coins|Count notes|Multiply prices|Add a basket|Make change|Half price|Ten percent|Quarter off|Compare offers|Sales tax|Bundle deal|Close the till",
  "science-lab-99":
    "Freezing|Boiling|Condensation|Food chains|Predators|Blood flow|Breathing|Digestion|Day and night|Seasons|Gravity|Orbital survey",
  "homepage-hero":
    "Page banner|Introduction|Interests|Reading order|Photo captions|Journal|Dates|Navigation|Accessible landmarks|Contact-free guestbook|Credits|Publish a homepage",
  "style-studio":
    "Canvas|Ink|Font family|Spacing|Borders|Alignment|Grid|Flexible tracks|Responsive type|Hover|Motion|Portfolio theme",
  "robot-logic":
    "Turn left|Zigzag|Repeat steps|Two loops|Wall sensor|Patrol|Corner logic|Stairs|Obstacle course|Subroutine|Shortest route|Rescue run",
  "script-arcade":
    "Position|Steering|Step size|Bounds|Target|Collision|Scoring|Lives|Victory|Restart|Combo bonus|Star chase",
  "python-playground":
    "Name a hero|Supplies|Shop|Decision|Inventory|Collection|Randomness|Turns|Function|Health|Victory|Dungeon escape",
  "debug-detective":
    "Missing quote|List nesting|Selector|CSS units|Cascade|Assignment|Array indexing|Loop boundary|Branch order|Integer division|State reset|Score audit",
};

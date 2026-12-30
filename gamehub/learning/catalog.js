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
    levelCount: 3,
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
];
export function register(id, lessons, play) {
  const item = catalog.find((g) => g.id === id);
  if (lessons.length !== item.levelCount)
    throw Error("Unexpected lesson count for " + id);
  Object.assign(item, { lessons, play });
}

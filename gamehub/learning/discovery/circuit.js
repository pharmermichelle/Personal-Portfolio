import { adventure, button } from "./common.js";
// Ideal source and switches. Both resistors are identical. Currents are in mA.
export function solve({ v, r, a, b, metal, mode }) {
  const base = metal ? (1000 * v) / r : 0;
  if (mode === "Single") return [a ? base : 0, 0];
  if (mode === "Series") return a && b ? [base / 2, base / 2] : [0, 0];
  return [a ? base : 0, b ? base : 0];
}
const jobs = [
  ["Close the loop", "Single", 3, 1000, 3, 0, "Close A to power the beacon."],
  [
    "Conductor bridge",
    "Single",
    3,
    1000,
    3,
    0,
    "Replace the plastic gap with a conductor and close A.",
  ],
  [
    "Isolation",
    "Single",
    3,
    1000,
    0,
    0,
    "Keep the copper wire. Open A to isolate the load.",
  ],
  [
    "More voltage",
    "Single",
    6,
    1000,
    6,
    0,
    "Double the original 3 V supply, then close A.",
  ],
  [
    "Resistance",
    "Single",
    6,
    2000,
    3,
    0,
    "Keep 6 V and halve the current from 6 mA by increasing resistance.",
  ],
  [
    "Two loads",
    "Series",
    6,
    1000,
    3,
    3,
    "Connect both loads end to end. Current passes through both.",
  ],
  [
    "Series interlock",
    "Series",
    6,
    1000,
    0,
    0,
    "Leave A closed. Open B and stop current everywhere in series.",
  ],
  [
    "Parallel lanes",
    "Parallel",
    3,
    1000,
    3,
    3,
    "Build independent branches and power both.",
  ],
  [
    "Branch repair",
    "Parallel",
    6,
    1000,
    0,
    6,
    "Use a separate path for B. Isolate A.",
  ],
  [
    "Double supply current",
    "Parallel",
    6,
    1000,
    6,
    6,
    "Draw 12 mA total from 6 V with equal branches.",
  ],
  [
    "Series design",
    "Series",
    6,
    2000,
    1.5,
    1.5,
    "At 6 V build a 4 kΩ series path.",
  ],
  [
    "Emergency line",
    "Parallel",
    6,
    2000,
    3,
    0,
    "Keep a separate line for B but only power A at 3 mA from 6 V.",
  ],
  [
    "Current limiter",
    "Single",
    3,
    2000,
    1.5,
    0,
    "Limit one 3 V channel to 1.5 mA.",
  ],
  [
    "Equal branches",
    "Parallel",
    3,
    2000,
    1.5,
    1.5,
    "Draw 3 mA total with both 3 V branches operating.",
  ],
  [
    "Station grid",
    "Series",
    3,
    2000,
    0.75,
    0.75,
    "Use both loads, a 3 V supply and less than 1 mA total.",
  ],
];
adventure(
  "circuit-city",
  jobs.map(([title, , v, , a, b, goal]) => [
    title,
    goal +
      " Supply: " +
      v +
      " V. Target: A " +
      a +
      " mA, B " +
      b +
      " mA. Virtual ideal resistors only.",
    "Current in mA = volts ÷ resistance in kΩ. In series add resistances. Parallel branches each receive the source voltage. Plastic breaks the path.",
  ]),
  ({ i, station, finish, feedback }) => {
    const [, mode, v, r, a, b] = jobs[i];
    const s = {
      v: i === 4 || i === 6 ? 6 : 3,
      r: 1000,
      a: i === 2 || i === 6,
      b: i === 6,
      metal: i !== 1,
      mode: i === 6 ? "Series" : "Single",
    };
    station.innerHTML =
      '<div class="panel"><div></div><div role="status"></div></div><div></div><p>Each path returns to the battery. A and B show current through the two loads. Supply current adds across parallel branches.</p>';
    const [screen, tray] = station.children;
    function paint() {
      const [x, y] = solve(s);
      const path = (name, on) =>
        "─" + (on ? "●─●" : "●/●") + "─[" + name + "]─";
      const pa = path("A", s.a),
        pb = path("B", s.b);
      screen.firstChild.textContent =
        "Battery " +
        s.v +
        " V • " +
        (s.metal ? "Copper" : "Plastic gap") +
        "\n" +
        (s.mode === "Single"
          ? pa
          : s.mode === "Series"
            ? pa + pb
            : "┌" + pa + "┐\n└" + pb + "┘") +
        "\n";
      screen.lastChild.textContent =
        "A " +
        x +
        " mA • B " +
        y +
        " mA\nSupply " +
        (s.mode === "Parallel" ? x + y : x) +
        " mA";
      for (const btn of tray.children) if (btn.update) btn.update();
    }
    function toggle(key, label, list, display = String) {
      const btn = button(tray, "", () => {
        s[key] = list[(list.indexOf(s[key]) + 1) % list.length];
        paint();
        feedback("");
      });
      btn.update = () => (btn.textContent = label + " · " + display(s[key]));
    }
    toggle("a", "Switch A", [true, false], (x) => (x ? "Closed" : "Open"));
    if (i >= 5)
      toggle("b", "Switch B", [true, false], (x) => (x ? "Closed" : "Open"));
    toggle("metal", "Bridge", [true, false], (x) => (x ? "Copper" : "Plastic"));
    if (i >= 3) toggle("v", "Supply", [3, 6], (x) => x + " V");
    if (i >= 4) toggle("r", "Each load", [1000, 2000], (x) => x / 1000 + " kΩ");
    if (i >= 5) toggle("mode", "Layout", ["Single", "Series", "Parallel"]);
    button(tray, "Test grid", () => {
      const [x, y] = solve(s);
      if (!s.metal)
        return feedback("Plastic blocks this path. Use the copper bridge.");
      if (s.mode !== mode)
        return feedback(
          mode === "Parallel"
            ? "Use separate branches."
            : mode === "Series"
              ? "Use one path through both loads."
              : "Only one load is needed.",
        );
      if (s.v !== v)
        return feedback("Match the supply voltage specified in the brief.");
      if (s.r !== r)
        return feedback(
          "At a fixed voltage, doubling resistance halves the current. Check each load.",
        );
      if (i === 6 && (!s.a || s.b))
        return feedback("Leave switch A closed and interrupt B.");
      if (x !== a || y !== b)
        return feedback(
          "Trace the closed paths. Open switches stop current in their path.",
        );
      finish(
        "Grid verified. " +
          mode +
          " • " +
          v +
          " V • " +
          (mode === "Parallel" ? x + y : x) +
          " mA from the source.",
      );
    });
    paint();
  },
);

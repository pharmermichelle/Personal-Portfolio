import { loadMicroPython } from "./runtime/micropython.mjs";
// Generate programs from finite choices only. Never pass learner text to runPython.
self.onmessage = async ({ data: { i, a, b, op } }) => {
  if (
    ![0, 1, 2].includes(i) ||
    ![a, b].every((n) => Number.isInteger(n) && n >= 0 && n <= 9)
  )
    return;
  const programs = [
    "coins = " +
      a +
      "\nprint(coins " +
      (op === "*" ? "*" : "+") +
      " " +
      b +
      ")",
    "keys = " +
      a +
      "\nif keys " +
      (op === ">=" ? ">=" : ">") +
      " " +
      b +
      ':\n    print("Gate open")\nelse:\n    print("Locked")',
    "energy = " +
      a +
      "\nfor turn in range(" +
      b +
      "):\n    energy " +
      (op === "+=" ? "+=" : "-=") +
      " 1\n    print(energy)",
  ];
  const lines = [];
  try {
    const py = await loadMicroPython({
      url: new URL("./runtime/micropython.wasm", import.meta.url).href,
      heapsize: 262144,
      stdout: (s) => lines.push(s),
    });
    py.runPython(programs[i]);
    self.postMessage(lines);
  } catch (e) {
    console.error(e);
    self.postMessage(null);
  }
};

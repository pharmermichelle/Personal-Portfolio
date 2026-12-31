import { badge } from "./discovery/art.js";
import { catalog } from "./catalog.js";
const $ = (id) => document.getElementById(id),
  main = $("main");
const key = "retro.learning.v1";
let state = {},
  audio,
  session;
const warn = () =>
  ($("notice").textContent =
    "Storage unavailable. Progress lasts for this visit only.");
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (data && typeof data === "object" && !Array.isArray(data)) state = data;
} catch {
  warn();
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    warn();
  }
}
function settings() {
  for (const name of ["motion", "sound"]) {
    const on = state[name] === true;
    $(name).setAttribute("aria-pressed", on);
    $(name).textContent =
      (name === "sound" ? "Sound" : "Reduced motion") + (on ? " on" : " off");
    $(name).onclick = () => {
      state[name] = !on;
      save();
      settings();
      if (name === "sound") ding();
    };
  }
  document.body.classList.toggle("reduced", state.motion === true);
}
function ding() {
  if (state.sound !== true || !window.AudioContext) return;
  audio ??= new AudioContext();
  const tone = audio.createOscillator(),
    volume = audio.createGain();
  volume.gain.value = 0.035;
  tone.frequency.value = 660;
  tone.connect(volume).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.09);
}
const sprites = {
  pc: "M2 1h12v10H2zM1 12h14v3H1z",
  ship: "M7 0h2v3h2v5h2v2h2v5h-4v-2H5v2H1v-5h2V8h2V3h2z",
  gem: "M4 2h8v2h2v2h2v3h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V6h2V4h2z",
  hat: "M9 1h5v2h-3v4h1v3h2v2h2v2H0v-2h2v-2h2V7h2V4h3z",
};
function icon(type = "pc") {
  return (
    '<svg aria-hidden="true" viewBox="0 0 16 16"><path fill="#ffda83" d="' +
    sprites[type] +
    '"/><path fill="#312961" d="' +
    (type === "pc" ? "M3 2h10v8H3zM11 13h3v1h-3z" : "M6 6h4v4H6z") +
    '"/><path fill="#62fac8" d="M6 6h1v2H6zM9 6h1v2H9zM7 8h2v1H7z"/></svg>'
  );
}
function done(g, i) {
  return state[g.id + i] === true;
}
function count(g) {
  return Array.from({ length: g.levelCount }, (_, i) => done(g, i)).filter(
    Boolean,
  ).length;
}
function room(id, title) {
  return (
    "<article><h2>" +
    title +
    "</h2>" +
    (catalog
      .filter((g) => g.room === id)
      .map(
        (g) =>
          '<a class="entry" href="' +
          g.href +
          '">' +
          (g.room === "discovery"
            ? badge(g.id)
            : icon(
                {
                  "type-invaders": "ship",
                  "math-mine": "gem",
                  "word-wizard": "hat",
                  "script-arcade": "ship",
                  "geometry-quest": "gem",
                  "science-lab-99": "ship",
                  "debug-detective": "hat",
                }[g.id],
              )) +
          "<b>" +
          g.title +
          " ↗</b>" +
          g.desc +
          "</a>",
      )
      .join("") || "Opening soon") +
    "</article>"
  );
}
function home() {
  main.innerHTML =
    '<div class="hero row"><div><h1>Retro Learning Lab</h1><p>Learn. Play. Create.</p></div>' +
    icon() +
    '</div><div class="grid">' +
    room("lab", "Computer Lab") +
    room("arcade", "After School Arcade") +
    room("discovery", "Discovery Room") +
    '<article id="journey"><h2>My Learning Journey</h2>' +
    catalog
      .map(
        (g) =>
          '<a class="entry" href="' +
          g.href +
          '">' +
          g.title +
          " · " +
          count(g) +
          " / " +
          g.levelCount +
          " lessons</a>",
      )
      .join("") +
    "</article></div>";
  if (location.hash === "#journey") $("journey").scrollIntoView();
}
let generation = 0;
async function render() {
  const version = ++generation;
  session?.abort();
  const g = catalog.find((g) => g.href === location.hash);
  main.focus();
  window.scrollTo(0, 0);
  document.title = g ? g.title + " | Retro Learning Lab" : "Retro Learning Lab";
  if (!g) return home();
  if (!g.play) {
    main.textContent = "Loading " + g.title + "…";
    try {
      await g.load();
    } catch {
      if (version === generation)
        main.textContent = "Could not load this lesson. Refresh to try again.";
      return;
    }
    if (version !== generation) return;
  }
  const next = g.lessons.findIndex((_, i) => !done(g, i));
  main.innerHTML =
    "<h1>" +
    g.title +
    '</h1><article><div class="row"><label>Level <select id="level">' +
    g.lessons
      .map(
        ([title], i) =>
          '<option value="' +
          i +
          '">' +
          ["Beginner", "Intermediate", "Advanced"][Math.floor(i / 5)] +
          " " +
          (i + 1) +
          " · " +
          title +
          (done(g, i) ? " ✓" : "") +
          "</option>",
      )
      .join("") +
    '</select></label><label><input type="checkbox" id="practice"> Untimed practice (no saves)</label><button id="reset">Restart</button></div><div id="lesson"></div></article>';
  main.querySelector("article").dataset.game = g.id;
  $("level").value = Math.max(0, next);
  $("level").onchange = $("practice").onchange = $("reset").onclick = start;
  async function start() {
    session?.abort();
    session = new AbortController();
    const i = +$("level").value,
      practice = $("practice").checked;
    const current = session;
    let play = g.play;
    let [title, guide, hint] = g.lessons[i];
    if (i >= 3 && g.room !== "discovery") {
      $("lesson").textContent = "Opening workshop…";
      try {
        const workshop = await (g.room === "arcade"
          ? import("./missions.js")
          : import("./workshop.js"));
        if (current.signal.aborted) return;
        ({ guide, hint, play } = workshop.lesson(g.id, i - 3, practice));
      } catch (e) {
        console.error(e);
        if (!current.signal.aborted)
          $("lesson").textContent =
            "Could not open the workshop. Restart to retry.";
        return;
      }
    }
    const path = ["Beginner", "Intermediate", "Advanced"][Math.floor(i / 5)];

    $("lesson").innerHTML =
      "<p><strong>" +
      path +
      " · " +
      ((i % 5) + 1) +
      "/5</strong></p><p>" +
      guide +
      '</p><section id="board"></section><p role="status" id="feedback"></p><details><summary>Hint</summary>' +
      hint +
      "</details>";
    function feedback(msg) {
      $("feedback").textContent = msg;
    }
    function finish() {
      if (current.signal.aborted) return;
      current.abort();
      ding();
      if (!practice) {
        state[g.id + i] = true;
        save();
        $("level").selectedOptions[0].textContent =
          path + " " + (i + 1) + " · " + title + " ✓";
      }
      feedback(
        practice
          ? "Great practice! Turn practice off to earn completion."
          : "Lesson complete! " +
              count(g) +
              " of " +
              g.levelCount +
              " complete.",
      );
      const button = document.createElement("button");
      button.textContent = i + 1 < g.levelCount ? "Next lesson" : "Play again";
      button.onclick = () => {
        $("level").value = (i + 1) % g.levelCount;
        start();
        $("level").focus();
      };
      $("feedback").after(button);
      button.focus();
    }
    play({
      keepsake,
      i,
      practice,
      finish,
      feedback,
      signal: session.signal,
      board: $("board"),
      $,
      icon,
      ding,
    });
  }
  start();
  performance.mark("retro-game-playable");
}
settings();
document.querySelector(".skip").onclick = (event) => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
};
window.onhashchange = render;
render();

function keepsake(board, name, content) {
  const button = document.createElement("button");
  button.textContent = "Download " + name;
  button.onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([content], {
        type: name.endsWith(".html") ? "text/html" : "text/plain",
      }),
    );
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  board.append(button);
}

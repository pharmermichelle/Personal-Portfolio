const pointsEl = document.getElementById("points");
const doubleTakesEl = document.getElementById("doubleTakes");
const statusText = document.getElementById("statusText");
const buildSummary = document.getElementById("buildSummary");
const chanceSummary = document.getElementById("chanceSummary");
const passerLane = document.getElementById("passerLane");
const uninterestedPassersEl = document.getElementById("uninterestedPassers");

const cakeEl = document.getElementById("cake");
const caseEl = document.getElementById("case");
const tableEl = document.getElementById("table");

const winModal = document.getElementById("winModal");
const finalUninterestedEl = document.getElementById("finalUninterested");
const sharePreviewEl = document.getElementById("sharePreview");
const copyShareBtn = document.getElementById("copyShareBtn");
const shareBtn = document.getElementById("shareBtn");
const downloadScoreBtn = document.getElementById("downloadScoreBtn");
const restartBtn = document.getElementById("restartBtn");
const winBackdrop = document.getElementById("winBackdrop");

let points = 0;
let doubleTakes = 0;
let uninterestedPassers = 0;
let gameWon = false;
const gameUrl = new URL('/gamehub/lemon-pound-cake/', location.origin).href;

let upgrades = {
  cake: 0,
  case: 0,
  table: 0,
};

const purchased = {
  cake15: false,
  cake50: false,
  cake100: false,
  case15: false,
  case50: false,
  case100: false,
  table15: false,
  table50: false,
  table100: false,
};

const costs = {
  cake15: 5,
  cake50: 15,
  cake100: 30,
  case15: 5,
  case50: 15,
  case100: 30,
  table15: 5,
  table50: 15,
  table100: 30,
};

const SAVE_KEY = "retro-pound-cake-checkpoint-v1";
function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 1, points, doubleTakes, uninterestedPassers, gameWon,
      upgrades: { ...upgrades }, purchased: { ...purchased }
    }));
  } catch (_) { /* Device storage can be disabled. Gameplay continues. */ }
}
function restoreProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    const validCount = n => Number.isSafeInteger(n) && n >= 0 && n <= 10000000;
    if (data.version !== 1 || !validCount(data.points) ||
        !validCount(data.doubleTakes) || !validCount(data.uninterestedPassers) ||
        typeof data.gameWon !== "boolean" ||
        !data.upgrades || !data.purchased ||
        !["cake", "case", "table"].every(k => Number.isInteger(data.upgrades[k]) &&
          data.upgrades[k] >= 0 && data.upgrades[k] <= 3) ||
        !Object.keys(purchased).every(k => typeof data.purchased[k] === "boolean"))
      return;
    // Never trust inconsistent purchase flags or levels from stored data.
    if (!["cake", "case", "table"].every(k =>
      [1, 2, 3].every((level, i) =>
        data.purchased[k + [15, 50, 100][i]] === (data.upgrades[k] >= level)))) return;
    if (data.gameWon !== ["cake", "case", "table"].every(key => data.upgrades[key] === 3)) return;
    points = data.points;
    doubleTakes = data.doubleTakes;
    uninterestedPassers = data.uninterestedPassers;
    gameWon = data.gameWon;
    upgrades = { cake: data.upgrades.cake, case: data.upgrades.case, table: data.upgrades.table };
    Object.keys(purchased).forEach(k => { purchased[k] = data.purchased[k]; });
    return true;
  } catch (_) { /* Invalid checkpoint: start fresh. */ }
}

const doubleTakeMessages = [
  "Double-take! Somebody noticed that lemon pound cake.",
  "Double-take! Someone must have the munchies.",
  "Whoa… that cake just turned heads.",
  "Double-take! That slice is looking dangerous.",
  "Somebody smelled that lemon glaze from across the room.",
  "Double-take! Eyes locked on the cake.",
  "Someone just reconsidered their life choices… for cake.",
  "That cake just caused a moment.",
  "Double-take! That’s not just cake, that’s an experience.",
  "Somebody just fell in love with dessert.",
  "Double-take! That lemon pound cake is hitting different.",
  "That cake just interrupted someone’s day.",
  "Double-take! That’s main character cake energy.",
  "Someone just forgot where they were going.",
  "That cake just demanded attention.",
  "Double-take! Yeah… they’re coming back for that.",
  "That cake made someone want to cut a slice.",
  "That cake looks so nice... somebody just had to look twice.",
];

const buttons = {};
Object.keys(costs).forEach((id) => {
  buttons[id] = document.getElementById(id);
});

const startModal = document.getElementById("startModal");
const startGameBtn = document.getElementById("startGameBtn");

let gameStarted = false;

const bonuses = {
  cake: [0, 10, 22, 36],
  case: [0, 7, 15, 24],
  table: [0, 5, 11, 20],
};
const tiers = [];
for (const category of Object.keys(bonuses)) {
  [15, 50, 100].forEach((suffix, index) => {
    const id = category + suffix;
    const button = buttons[id];
    const group = button.closest(".upgrade-group");
    const name = group.querySelector("h3").textContent;
    const level = index + 1;
    const bonus = bonuses[category][level];
    button.innerHTML = `${costs[id]} pts<small>+${bonus}%</small>`;
    button.addEventListener("click", () => tryBuy(id, category, level));
    tiers.push({ id, category, name, level, bonus, button, counter: group.querySelector(".level") });
  });
}

function getDoubleTakeChance() {
  return Object.keys(bonuses).reduce((chance, key) => chance + bonuses[key][upgrades[key]], 20);
}

function updateUI() {
  pointsEl.textContent = points;
  doubleTakesEl.textContent = doubleTakes;
  uninterestedPassersEl.textContent = uninterestedPassers;
  cakeEl.className = `cake level-${upgrades.cake}`;
  caseEl.className = `cake-case level-${upgrades.case}`;
  tableEl.className = `table level-${upgrades.table}`;

  const cakeText = [
    "one simple slice",
    "a few slices",
    "a half cake with glaze",
    "a full fancy lemon pound cake",
  ][upgrades.cake];

  const caseText = [
    "bare display",
    "glass dome",
    "polished stand",
    "premium bakery case",
  ][upgrades.case];

  const tableText = [
    "plain table",
    "runner table",
    "decorated table",
    "fully styled centerpiece table",
  ][upgrades.table];

  buildSummary.textContent = `${tableText}, ${cakeText}, ${caseText}.`;

  chanceSummary.textContent = `Double-take chance · ${getDoubleTakeChance()}%`;
  document.getElementById("chanceMeter").value = getDoubleTakeChance();

  for (const { id, category, name, level, bonus, button, counter } of tiers) {
    const current = upgrades[category];
    counter.textContent = `Tier ${current} of 3`;
    button.disabled = gameWon || level !== current + 1 || points < costs[id];
    button.classList.toggle("completed", purchased[id]);
    const state = purchased[id] ? "purchased" : level > current + 1 ? "locked" : "next";
    button.setAttribute("aria-label", `${name} tier ${level}, ${costs[id]} pts, +${bonus}%, ${state}`);
  }
  saveProgress();
  bakery.render();
}

function getShareText() {
  return `I reached 100% double-take chance in Lemon Pound Cake Double Take with ${uninterestedPassers} uninterested passers. Play here: ${gameUrl}`;
}

function showWinModal() {
  finalUninterestedEl.textContent = uninterestedPassers;
  sharePreviewEl.textContent = getShareText();
  document.getElementById("reviewResult").hidden = false;
  winModal.showModal();
  document.getElementById("winTitle").focus();

  setTimeout(() => {
    const winAd = document.querySelector(".win-ad ins");

    if (winAd && window.adsbygoogle) {
      try {
        (adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) {
        console.log("Ad already loaded or blocked");
      }
    }
  }, 300);
}

function hideWinModal() {
  winModal.close();
}

let run = null;
const replay = globalThis.verifiedRun?.('lemon-pound-cake', ({seed}) => {
  if (!points && !doubleTakes && !uninterestedPassers && !gameWon && !Object.values(purchased).some(Boolean)) {
    run = {random:retroRunRandom(seed), tick:0, serial:0, actions:[seed]};
  }
});

function restartGame() {
  document.getElementById("reviewResult").hidden = true;
  bakery.reset();
  run = null;
  const ready = replay?.prepare();
  resetClock();
  gameStarted = true;
  document.getElementById("tip").textContent = defaultTip;
  points = 0;
  doubleTakes = 0;
  uninterestedPassers = 0;
  gameWon = false;

  upgrades = {
    cake: 0,
    case: 0,
    table: 0,
  };

  Object.keys(purchased).forEach((key) => {
    purchased[key] = false;
  });

  statusText.textContent = "A few people are walking by...";
  updateUI();
  hideWinModal();
  help.focus();
  if (ready) ready.finally(resumeClock);
  else resumeClock();
}

function tryBuy(id, category, newLevel) {
  if (!playing() || purchased[id]) return;
  if (points < costs[id]) return;

  const currentLevel = upgrades[category];

  if (newLevel !== currentLevel + 1) {
    statusText.textContent = "You need the earlier upgrade first.";
    return;
  }

  document.querySelector(".suggested")?.classList.remove("suggested");
  const previous = getDoubleTakeChance();
  run?.actions.push([run.tick, "buy", category]);
  points -= costs[id];
  purchased[id] = true;
  upgrades[category] = newLevel;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const piece = {cake:cakeEl,case:caseEl,table:tableEl}[category];
    piece.animate([{scale:"1"},{scale:"1.08"},{scale:"1"}], {duration:350,easing:"ease-out"});
  }

  const categoryLabel = {
    cake: "More cake added",
    case: "Display upgraded",
    table: "Table decorated",
  };

  statusText.textContent = `${categoryLabel[category]}. That setup looks better already.`;
  updateUI();
  checkWin();
  if (previous === 20) tip("first", "Try another category. Its bonus adds to the one you just bought.");
  if (previous < 50 && getDoubleTakeChance() >= 50) {
    tip("half", "Halfway there! Compare the next tier in each row to find the biggest gain for your points.");
  }
}

downloadScoreBtn.addEventListener("click", downloadScoreImage);

function createPasser() {
  if (gameWon) return;
  if (!gameStarted) return;

  const passer = document.createElement("div");
  passer.className = "passer";
  const spec = run ? cakePasser(run.random) : null;
  const serial = run ? ++run.serial : null;
  const isSheriff = spec ? spec.sheriff : Math.random() < 0.08;

  if (isSheriff) {
    passer.classList.add("sheriff");
  }

  passer.style.left = "0";
  passer.style.translate = "-60px";

  const head = document.createElement("div");
  head.className = "head";
  const face = document.createElement("span");
  face.className = "expression";
  head.append(face);

  const body = document.createElement("div");
  body.className = "body";

  const bodyGradients = [
    "linear-gradient(to bottom, #7fa6d6, #3f5f82)",
    "linear-gradient(to bottom, #d68f8f, #8a4a4a)",
    "linear-gradient(to bottom, #7fcf9a, #3e8f5e)",
    "linear-gradient(to bottom, #b89ae6, #6e4ea8)",
    "linear-gradient(to bottom, #e6b97a, #a87734)",
  ];

  body.style.background =
    bodyGradients[Math.floor(Math.random() * bodyGradients.length)];

  const skinTones = ["#7d5337", "#a56d46", "#c58a61", "#6a432b"];
  head.style.background =
    skinTones[Math.floor(Math.random() * skinTones.length)];

  passer.appendChild(head);
  passer.appendChild(body);
  passerLane.appendChild(passer);

  let x = -60;
  const speed = spec?.speed ?? 1.6 + Math.random() * 1.4;
  let reacted = false;

  const randomModifier = spec?.modifier ?? Math.floor(Math.random() * 15) - 6;
  const chance = Math.max(
    3,
    Math.min(getDoubleTakeChance() + randomModifier, 98),
  );

  function showFloatingPoints(value) {
    const popup = document.createElement("div");
    popup.className = "floating-points";
    popup.textContent = `+${value}`;

    const passerRect = passer.getBoundingClientRect();
    const laneRect = passerLane.getBoundingClientRect();

    const popupLeft = passerRect.left - laneRect.left + passerRect.width / 2;
    const popupTop = passerRect.top - laneRect.top - 6;

    popup.style.left = `${popupLeft}px`;
    popup.style.top = `${popupTop}px`;

    passerLane.appendChild(popup);

    popup.addEventListener("animationend", () => popup.remove(), { once: true });
  }

  function rewardDoubleTake(source = "normal") {
    if (reacted) return;

    reacted = true;
    passer.classList.add("double-take");

    const pointValue = isSheriff ? 2 : 1;
    showFloatingPoints(pointValue);
    points += pointValue;
    doubleTakes += 1;

    if (isSheriff && source === "tap") {
      statusText.textContent =
        "Sheriff spotted it! Tap bonus — double-take for 2 points.";
    } else if (isSheriff) {
      statusText.textContent =
        "Double-take! Even the sheriff noticed that cake. +2 points.";
    } else {
      const msg =
        doubleTakeMessages[
          Math.floor(Math.random() * doubleTakeMessages.length)
        ];
      statusText.textContent = msg;
    }

    updateUI();
    offerUpgrade();
  }

  function markUninterested() {
    if (reacted) return;

    reacted = true;
    uninterestedPassers += 1;
    statusText.textContent =
      "No double-take that time. Maybe the cake needs more work.";
    updateUI();
    checkWin();
  }

  if (isSheriff) {
    passer.style.cursor = "pointer";

    const tapTarget = document.createElement("button");
    tapTarget.type = "button";
    tapTarget.className = "sheriff-tap-target";
    tapTarget.setAttribute("aria-label", "Tap the sheriff");

    const tapSheriff = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (reacted || !playing() || !passer.isConnected) return;
      run?.actions.push([run.tick, "tap", serial]);
      rewardDoubleTake("tap");
    };

    tapTarget.addEventListener("click", tapSheriff);
    tapTarget.addEventListener("touchstart", tapSheriff, { passive: false });

    passer.appendChild(tapTarget);
  }

  walkers.add(function advance() {
    x += speed;
    passer.style.translate = `${x}px`;

    if (!reacted && x > 220) {
      const roll = spec?.roll ?? Math.random() * 100;

      if (roll < chance) {
        rewardDoubleTake("normal");
      } else {
        markUninterested();
      }
    }

    if (x > passerLane.offsetWidth + 60) {
      walkers.delete(advance);
      passer.remove();
    }
  });
  return spec?.delay;
}

// One active-time clock. Keep the partial movement tick and spawn countdown
// when a dialog interrupts a frame, even in the middle of several reactions.
const walkers = new Set();
let frame = null;
let lastTime;
let elapsed = 0;
let untilSpawn = 0;
let pending = [];

function playing() {
  return gameStarted && !gameWon && !startModal.open && !document.hidden;
}

function tick() {
  frame = null;
  const now = performance.now();
  elapsed += now - lastTime;
  lastTime = now;
  while (playing() && (pending.length || elapsed >= 16)) {
    if (!pending.length) {
      replay?.begin();
      if (run) run.tick++;
      bakery.tick();
      elapsed -= 16;
      untilSpawn -= 16;
      if (untilSpawn <= 0) {
        untilSpawn += createPasser() ?? 550 + Math.random() * 700;
      }
      pending = [...walkers];
    }
    while (pending.length && playing()) pending.shift()();
  }
  if (playing()) frame = requestAnimationFrame(tick);
}

function pauseClock() {
  if (frame === null) return;
  elapsed += performance.now() - lastTime;
  cancelAnimationFrame(frame);
  frame = null;
}

function resumeClock() {
  if (!playing() || frame !== null) return;
  lastTime = performance.now();
  frame = requestAnimationFrame(tick);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseClock();
  else resumeClock();
});

function resetClock() {
  pauseClock();
  pending = [];
  walkers.clear();
  passerLane.replaceChildren();
  elapsed = untilSpawn = 0;
}

function checkWin() {
  if (gameWon) return;

  if (getDoubleTakeChance() >= 100) {
    gameWon = true;
    bakery.finish(run ? replay.finish(run.actions) : null, uninterestedPassers);
    resetClock();
    statusText.textContent = `Perfect display! 100% reached with ${uninterestedPassers} uninterested passers.`;
    updateUI();
    showWinModal();
  }
}

copyShareBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(getShareText());
    copyShareBtn.textContent = "Copied!";
    setTimeout(() => {
      copyShareBtn.textContent = "Copy Result";
    }, 1400);
  } catch (err) {
    copyShareBtn.textContent = "Copy failed";
    setTimeout(() => {
      copyShareBtn.textContent = "Copy Result";
    }, 1400);
  }
});

shareBtn.addEventListener("click", async () => {
  const shareData = {
    title: "Lemon Pound Cake Double Take",
    text: getShareText(),
    url: gameUrl,
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
    } catch (err) {
      // user canceled or browser declined
    }
  } else {
    try {
      await navigator.clipboard.writeText(getShareText());
      shareBtn.textContent = "Copied share text";
      setTimeout(() => {
        shareBtn.textContent = "Share";
      }, 1400);
    } catch (err) {
      shareBtn.textContent = "Share unavailable";
      setTimeout(() => {
        shareBtn.textContent = "Share";
      }, 1400);
    }
  }
});

document.getElementById("reviewResult").addEventListener("click", showWinModal);
document.getElementById("pauseGame").addEventListener("click", () => {
  if (gameWon) return showWinModal();
  guide("pause","Bakery paused","Your display and points are safe here. Resume this tab to keep your verified run. Reloading restores the local display only.");
});
restartBtn.addEventListener("click", restartGame);
winBackdrop.addEventListener("click", hideWinModal);

function downloadScoreImage() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;

  const ctx = canvas.getContext("2d");

  // background
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#fff5d8");
  bg.addColorStop(1, "#ead7b0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // card
  ctx.fillStyle = "rgba(255, 249, 239, 0.98)";
  roundRect(ctx, 80, 70, 1040, 490, 28, true, false);

  // heading
  ctx.fillStyle = "#2b2118";
  ctx.font = "bold 54px Trebuchet MS, Arial, sans-serif";
  ctx.fillText("Lemon Pound Cake Double Take", 130, 155);

  ctx.fillStyle = "#5f4a38";
  ctx.font = "32px Trebuchet MS, Arial, sans-serif";
  ctx.fillText("Perfect Display Reached", 130, 205);

  // score box
  ctx.fillStyle = "#fff4dd";
  roundRect(ctx, 130, 255, 360, 170, 22, true, false);

  ctx.fillStyle = "#6a4a2a";
  ctx.font = "28px Trebuchet MS, Arial, sans-serif";
  ctx.fillText("Uninterested Passers", 165, 315);

  ctx.fillStyle = "#2b2118";
  ctx.font = "bold 76px Trebuchet MS, Arial, sans-serif";
  ctx.fillText(String(uninterestedPassers), 165, 395);

  // chance
  ctx.fillStyle = "#fff4dd";
  roundRect(ctx, 530, 255, 240, 170, 22, true, false);

  ctx.fillStyle = "#6a4a2a";
  ctx.font = "28px Trebuchet MS, Arial, sans-serif";
  ctx.fillText("Final Chance", 565, 315);

  ctx.fillStyle = "#2b2118";
  ctx.font = "bold 76px Trebuchet MS, Arial, sans-serif";
  ctx.fillText("100%", 565, 395);

  // footer text
  ctx.fillStyle = "#5a3c22";
  ctx.font = "28px Trebuchet MS, Arial, sans-serif";
  wrapText(
    ctx,
    "I reached 100% double-take chance in Lemon Pound Cake Double Take. Can you beat my uninterested passer count?",
    130,
    485,
    880,
    38,
  );

  const link = document.createElement("a");
  link.download = "lemon-pound-cake-score.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
  if (typeof radius === "number") {
    radius = { tl: radius, tr: radius, br: radius, bl: radius };
  }
  ctx.beginPath();
  ctx.moveTo(x + radius.tl, y);
  ctx.lineTo(x + width - radius.tr, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
  ctx.lineTo(x + width, y + height - radius.br);
  ctx.quadraticCurveTo(
    x + width,
    y + height,
    x + width - radius.br,
    y + height,
  );
  ctx.lineTo(x + radius.bl, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
  ctx.lineTo(x, y + radius.tl);
  ctx.quadraticCurveTo(x, y, x + radius.tl, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;

    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line, x, y);
      line = words[n] + " ";
      y += lineHeight;
    } else {
      line = testLine;
    }
  }

  ctx.fillText(line, x, y);
}

const help = document.getElementById("help");
const back = document.getElementById("back");
const next = document.getElementById("next");
const title = document.getElementById("guideTitle");
const suggestion = document.getElementById("suggestion");
const defaultTip = document.getElementById("tip").textContent;
const guideKey = "retro-pound-cake-guide-v1";
const seen = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(guideKey));
  if (Array.isArray(saved)) saved.forEach(key => seen.add(key));
} catch (_) { /* Keep session guidance available offline. */ }

function remember(key) {
  seen.add(key);
  try {
    localStorage.setItem(guideKey, JSON.stringify([...seen]));
  } catch (_) { /* Session only. */ }
}

function tip(key, message) {
  if (seen.has(key)) return;
  remember(key);
  document.getElementById("tip").textContent = message;
}

const lessons = [
  ["Welcome to the bakery", "Build an irresistible lemon pound cake display. Start with a single slice and watch the people walking by."],
  ["Catch a second look", "A double take earns 1 point. The sheriff is worth 2. Tap the sheriff before he reacts to guarantee both points."],
  ["Spend your points", "Choose a lit button under Cake, Display Case or Table. Buy tiers from left to right. The first tier costs 5 points."],
  ["Aim for 100%", "Each passer who keeps walking adds to your uninterested count. Upgrade all three rows to reach 100% double-take chance with as few misses as possible."],
];
let pageIndex = 0;
let mode;
let target;
let pausedAnimations = [];

function guide(kind, heading, message) {
  pauseClock();
  if (!startModal.open) {
    pausedAnimations = passerLane.getAnimations({ subtree: true });
    pausedAnimations.forEach(animation => animation.pause());
  }
  mode = kind;
  const lesson = mode === "lesson";
  const last = pageIndex === lessons.length - 1;
  document.getElementById("step").textContent = lesson ? `How to play · ${pageIndex + 1} of 4` : "Lemon Pound Cake";
  title.textContent = heading;
  document.getElementById("guideText").textContent = message;
  back.hidden = !lesson || !pageIndex;
  startGameBtn.hidden = mode === "offer" || (lesson && last);
  startGameBtn.textContent = lesson ? "Skip" : mode === "pause" ? "Resume" : "Play";
  next.textContent = lesson ? (last ? "Finish" : "Next") : mode === "offer" ? "Show upgrade" : "Help";
  suggestion.hidden = mode !== "offer";
  if (!startModal.open) startModal.showModal();
  title.focus();
}

function lesson(index) {
  pageIndex = index;
  guide("lesson", ...lessons[index]);
}

function offerUpgrade() {
  if (seen.has("offer") || !playing()) return;
  const tier = tiers.find(item => !item.button.disabled);
  if (!tier) return;
  remember("offer");
  target = tier.button;
  target.classList.add("suggested");
  suggestion.textContent = `${tier.name} · Tier ${tier.level} · ${costs[tier.id]} pts`;
  const gain = tier.bonus - bonuses[tier.category][tier.level - 1];
  guide("offer", "Your first upgrade is ready", `You have ${points} points. Buy the highlighted upgrade to raise your double-take chance from ${getDoubleTakeChance()}% to ${getDoubleTakeChance() + gain}%.`);
}

function dismiss() {
  if (!gameStarted && replay?.defer(dismiss)) return;
  if (mode === "lesson") remember("welcome");
  startModal.close();
  pausedAnimations.forEach(animation => animation.play());
  pausedAnimations = [];
  gameStarted = true;
  if (mode === "offer") {
    target.scrollIntoView({ block: "center" });
    target.focus();
  } else {
    (mode === "pause" ? document.getElementById("pauseGame") : help).focus({ preventScroll: true });
    offerUpgrade();
  }
  resumeClock();
}

help.addEventListener("click", () => lesson(0));
back.addEventListener("click", () => lesson(pageIndex - 1));
next.addEventListener("click", () => {
  if (mode === "return" || mode === "pause") lesson(0);
  else if (mode === "lesson" && pageIndex < lessons.length - 1) lesson(pageIndex + 1);
  else dismiss();
});
startGameBtn.addEventListener("click", dismiss);
startModal.addEventListener("cancel", event => {
  event.preventDefault();
  dismiss();
});

const restored = restoreProgress();
if (restored && (points || doubleTakes || uninterestedPassers || Object.values(purchased).some(Boolean))) {
  remember("welcome");
  if (Object.values(purchased).some(Boolean)) {
    remember("offer");
    remember("first");
    if (getDoubleTakeChance() >= 50) remember("half");
  }
}
bakery.init(Boolean(restored && (points || doubleTakes || uninterestedPassers || gameWon)));
updateUI();
if (gameWon) showWinModal();
else if (seen.has("welcome")) guide("return", "Ready to bake?", `${points} points · ${getDoubleTakeChance()}% double-take chance` +
  (restored && (points || doubleTakes || uninterestedPassers) ? " · Saved display. Finish locally, then start fresh for verified rewards." : ""));
else lesson(0);

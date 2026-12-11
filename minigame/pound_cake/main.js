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
const gameUrl = window.location.href;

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
let continuingDeviceCheckpoint = false;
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
    continuingDeviceCheckpoint = data.points > 0 || data.doubleTakes > 0 || data.uninterestedPassers > 0 || Object.values(data.purchased).some(Boolean);
    points = data.points;
    doubleTakes = data.doubleTakes;
    uninterestedPassers = data.uninterestedPassers;
    gameWon = data.gameWon;
    upgrades = { cake: data.upgrades.cake, case: data.upgrades.case, table: data.upgrades.table };
    Object.keys(purchased).forEach(k => { purchased[k] = data.purchased[k]; });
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
let spawnGeneration = 0;

function getDoubleTakeChance() {
  const base = 20;

  const cakeBonus = [0, 10, 22, 36][upgrades.cake];
  const caseBonus = [0, 7, 15, 24][upgrades.case];
  const tableBonus = [0, 5, 11, 20][upgrades.table];

  return Math.min(base + cakeBonus + caseBonus + tableBonus, 100);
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

  chanceSummary.textContent = `Current double-take chance: ${getDoubleTakeChance()}%`;

  Object.keys(buttons).forEach((id) => {
    const isPurchased = purchased[id];

    buttons[id].disabled = isPurchased || points < costs[id];

    if (isPurchased) {
      buttons[id].classList.add("completed");
    } else {
      buttons[id].classList.remove("completed");
    }
  });
  saveProgress();
}

function getShareText() {
  return `I reached 100% double-take chance in Lemon Pound Cake Double Take with ${uninterestedPassers} uninterested passers. Play here: ${gameUrl}`;
}

function showWinModal() {
  finalUninterestedEl.textContent = uninterestedPassers;
  sharePreviewEl.textContent = getShareText();
  winModal.classList.remove("hidden");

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
  winModal.classList.add("hidden");
}

let verifiedCakeRun = null;
let cakeStartPending = false;
let cakeStartGeneration = 0;
const cakeXpStatus = document.createElement("p");
cakeXpStatus.setAttribute("role", "status");
statusText.after(cakeXpStatus);

async function cakeRpc(run, step, action, target) {
  const params = { p_run: run.id, p_step: step, p_action: action, p_target: target };
  const assertCurrent = () => {
    if (run.generation !== cakeStartGeneration || (step !== 0 && verifiedCakeRun !== run))
      throw new Error("Cake round abandoned");
  };
  const assertOwner = async () => {
    assertCurrent();
    const session = await run.client.auth.getSession();
    assertCurrent();
    if (session.error || session.data?.session?.user?.id !== run.player || session.data?.session?.user?.is_anonymous)
      throw new Error("Arcade account changed");
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    assertCurrent();
    await assertOwner();
    const result = await run.client.rpc("retro_cake_proof", params).catch(() => null);
    assertCurrent();
    if (result && !result.error && result.data) {
      // The server may have accepted the old account's request just before
      // logout. Never apply its receipt to a newly signed-in player's UI.
      await assertOwner();
      return result.data;
    }
  }
  throw new Error("Cake XP connection unavailable");
}

function cakeMove(run, action, target, apply) {
  run.queue = run.queue.then(async () => {
    if (verifiedCakeRun !== run || gameWon) return;
    // Keep the same sequence step for rejected timing requests. Only an
    // accepted server receipt advances it. Never retry a stale run.
    let effectiveAction = action;
    for (let attempt = 0; attempt < 20; attempt++) {
      const receipt = await cakeRpc(run, run.step + 1, effectiveAction, target);
      if (verifiedCakeRun !== run || gameWon) return;
      if (receipt.status === "played" || receipt.status === "complete") {
        run.step += 1;
        apply(receipt, effectiveAction);
        return;
      }
      if (effectiveAction === "tap" && receipt.status === "too_late") {
        effectiveAction = "resolve";
        continue;
      }
      if ((effectiveAction === "resolve" && receipt.status === "too_soon") ||
          (effectiveAction === "spawn" && receipt.status === "spawn_too_soon")) {
        await new Promise(resolve => setTimeout(resolve, 150));
        if (verifiedCakeRun !== run || gameWon) return;
        continue;
      }
      // A pending/invalid passer cannot be recovered safely from an unknown
      // server state. Fail closed to device play rather than invent points.
      if (effectiveAction === "spawn" || effectiveAction === "tap" || effectiveAction === "resolve")
        throw new Error("Cake passer could not be reconciled: " + receipt.status);
      apply(receipt, effectiveAction);
      return;
    }
    throw new Error("Cake timing recovery exhausted");
  }).catch(() => {
    if (verifiedCakeRun !== run) return;
    verifiedCakeRun = null;
    cakeXpStatus.textContent = "Account XP could not be confirmed. Continue on this device.";
    spawnLoop();
  });
}

function scheduleVerifiedPasser(run) {
  if (verifiedCakeRun !== run || gameWon) return;
  cakeMove(run, "spawn", 0, receipt => {
    if (receipt.status !== "played" || !Number.isInteger(receipt.passer)) throw new Error("Invalid passer");
    const serverNow = Date.parse(receipt.server_now);
    const visibleFor = Date.parse(receipt.resolve_at) - serverNow;
    const nextSpawn = Date.parse(receipt.next_spawn) - serverNow;
    if (!Number.isFinite(visibleFor) || visibleFor <= 0 ||
        !Number.isFinite(nextSpawn) || nextSpawn < visibleFor || nextSpawn > 10000)
      throw new Error("Invalid passer timing");
    // The next spawn is scheduled only after this passer's accepted resolution.
    createPasser({ run, id: receipt.passer, sheriff: receipt.sheriff, visibleFor,
      nextSpawnAt: performance.now() + nextSpawn });
  });
}

async function startCakeRound() {
  const generation = cakeStartGeneration;
  if (cakeStartPending) return;
  if (continuingDeviceCheckpoint) {
    cakeXpStatus.textContent = "Continuing your saved device game without verified XP. Restart for a new eligible round.";
    spawnLoop();
    return;
  }
  cakeStartPending = true;
  const client = window.retroArcadeSupabaseClient;
  try {
    const session = client && await client.auth.getSession();
    const player = session?.data?.session?.user;
    if (player && !player.is_anonymous) {
      const run = { id: crypto.randomUUID(), player: player.id, client, generation, step: 0, queue: Promise.resolve() };
      if ((await cakeRpc(run, 0, "start", 0)).status !== "ready") throw new Error("Cake run unavailable");
      if (generation !== cakeStartGeneration) return;
      verifiedCakeRun = run;
      cakeXpStatus.textContent = "Finish the display to earn eligible daily XP.";
    }
  } catch {
    if (generation === cakeStartGeneration) cakeXpStatus.textContent = "Account XP is unavailable. You can play on this device.";
  } finally {
    cakeStartPending = false;
  }
  if (generation !== cakeStartGeneration) {
    if (gameStarted && !gameWon) void startCakeRound();
    return;
  }
  if (verifiedCakeRun) scheduleVerifiedPasser(verifiedCakeRun);
  else spawnLoop();
}

function restartGame() {
  spawnGeneration++;
  cakeStartGeneration++;
  verifiedCakeRun = null;
  continuingDeviceCheckpoint = false;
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
  if (gameStarted) void startCakeRound();
  else startModal.style.display = "";
}

function tryBuy(id, category, newLevel) {
  if (purchased[id]) return;
  if (points < costs[id]) return;

  const currentLevel = upgrades[category];

  if (newLevel !== currentLevel + 1) {
    statusText.textContent = "You need the earlier upgrade first.";
    return;
  }

  if (verifiedCakeRun) {
    const target = ["cake", "case", "table"].indexOf(category) * 3 + newLevel;
    cakeMove(verifiedCakeRun, "buy", target, receipt => {
      if (!["played", "complete"].includes(receipt.status)) return;
      points = receipt.points;
      markPurchased(id, category, newLevel);
      if (receipt.status === "complete") {
        const xp = Number(receipt.awarded_xp);
        cakeXpStatus.textContent = xp > 0 ? `${xp} XP banked` : "No new XP banked this run.";
        if (xp > 0) window.dispatchEvent(new Event("retro-arcade-xp-updated"));
      }
    });
    return;
  }
  points -= costs[id];
  markPurchased(id, category, newLevel);
}

function markPurchased(id, category, newLevel) {
  purchased[id] = true;
  upgrades[category] = newLevel;

  const categoryLabel = {
    cake: "More cake added",
    case: "Display upgraded",
    table: "Table decorated",
  };

  statusText.textContent = `${categoryLabel[category]}. That setup looks better already.`;
  updateUI();
  checkWin();
}

buttons.cake15.addEventListener("click", () => tryBuy("cake15", "cake", 1));
buttons.cake50.addEventListener("click", () => tryBuy("cake50", "cake", 2));
buttons.cake100.addEventListener("click", () => tryBuy("cake100", "cake", 3));

buttons.case15.addEventListener("click", () => tryBuy("case15", "case", 1));
buttons.case50.addEventListener("click", () => tryBuy("case50", "case", 2));
buttons.case100.addEventListener("click", () => tryBuy("case100", "case", 3));

buttons.table15.addEventListener("click", () => tryBuy("table15", "table", 1));
buttons.table50.addEventListener("click", () => tryBuy("table50", "table", 2));
buttons.table100.addEventListener("click", () =>
  tryBuy("table100", "table", 3),
);

downloadScoreBtn.addEventListener("click", downloadScoreImage);

function createPasser(proof = null) {
  const generation = spawnGeneration;
  if (gameWon) return;
  if (!gameStarted) return;

  const passer = document.createElement("div");
  passer.className = "passer";
  const isSheriff = proof ? proof.sheriff : Math.random() < 0.08;

  if (isSheriff) {
    passer.classList.add("sheriff");
  }

  passer.style.left = "-60px";

  const head = document.createElement("div");
  head.className = "head";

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
  const speed = proof ? 280 * 16 / proof.visibleFor : 1.6 + Math.random() * 1.4;
  let reacted = false;

  const randomModifier = Math.floor(Math.random() * 15) - 6;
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

    setTimeout(() => {
      popup.remove();
    }, 900);
  }

  function rewardDoubleTake(source = "normal") {
    if (reacted || generation !== spawnGeneration) return;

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
    checkWin();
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

  let resolutionPending = false;
  function verifyPasser(action) {
    if (!proof || reacted || resolutionPending || generation !== spawnGeneration ||
        verifiedCakeRun !== proof.run || gameWon) return;
    resolutionPending = true;
    cakeMove(proof.run, action, proof.id, (receipt, acceptedAction) => {
      if (receipt.status !== "played" || reacted) throw new Error("Invalid passer receipt");
      if (!Number.isSafeInteger(receipt.points) || receipt.points < points ||
          receipt.points - points > 2) throw new Error("Invalid passer points");
      if (receipt.points > points) rewardDoubleTake(acceptedAction === "tap" ? "tap" : "normal");
      else markUninterested();
      points = receipt.points;
      updateUI();
      setTimeout(() => scheduleVerifiedPasser(proof.run), Math.max(0, proof.nextSpawnAt - performance.now()));
    });
  }

  if (proof) setTimeout(() => {
    if (generation === spawnGeneration && verifiedCakeRun === proof.run && !reacted) verifyPasser("resolve");
  }, proof.visibleFor);
  if (isSheriff) {
    passer.style.cursor = "pointer";

    const tapTarget = document.createElement("button");
    tapTarget.type = "button";
    tapTarget.className = "sheriff-tap-target";
    tapTarget.setAttribute("aria-label", "Tap the sheriff");

    const tapSheriff = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (reacted || gameWon) return;
      if (proof) verifyPasser("tap");
      else rewardDoubleTake("tap");
    };

    tapTarget.addEventListener("click", tapSheriff);
    tapTarget.addEventListener("touchstart", tapSheriff, { passive: false });

    passer.appendChild(tapTarget);
  }

  const interval = setInterval(() => {
    if (gameWon || generation !== spawnGeneration || (proof && verifiedCakeRun !== proof.run)) {
      clearInterval(interval);
      passer.remove();
      return;
    }

    x += speed;
    passer.style.left = `${x}px`;

    if (!proof && !reacted && x > 220) {
      const roll = Math.random() * 100;

      if (roll < chance) {
        rewardDoubleTake("normal");
      } else {
        markUninterested();
      }
    }

    if (x > passerLane.offsetWidth + 60) {
      clearInterval(interval);
      passer.remove();
    }
  }, 16);
}

function spawnLoop(generation = spawnGeneration) {
  if (generation !== spawnGeneration || gameWon || !gameStarted) return;
  createPasser();
  const nextSpawn = 550 + Math.random() * 700;
  setTimeout(() => spawnLoop(generation), nextSpawn);
}

function checkWin() {
  if (gameWon) return;

  if (getDoubleTakeChance() >= 100) {
    gameWon = true;
    const historyId=window.RetroStageHistory?.newRun();
    if(historyId)window.RetroStageHistory?.record("lemon-pound-cake",1,uninterestedPassers,historyId);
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

restoreProgress();
updateUI();
if (gameWon) {
  startModal.style.display = "none";
  showWinModal();
}
// wait for start
startGameBtn.addEventListener("click", () => {
  startModal.style.display = "none";
  gameStarted = true;
  if (!gameWon) void startCakeRound();
});

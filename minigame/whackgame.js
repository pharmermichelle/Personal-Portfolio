const holes = document.querySelectorAll(".hole");
const scoreEl = document.getElementById("score");
const timeEl = document.getElementById("time");
const highScoreEl = document.getElementById("high-score-value");
const featureCreepEl = document.getElementById("feature-creep");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");

let score = 0;
let historyRunId=null;
let timeLeft = 20;
let lastHole;
let gameTimer;
let bugTimer;
let saveService;
let deviceSaver;
let bugCount = 6; // Start with 6 bugs
let gameStarted = false;
let featureCreepActive = false;
let bugs = [];

function validateSave(state) {
  if (!Number.isSafeInteger(state?.highScore) || state.highScore < 0) {
    throw new Error("Invalid high score");
  }
  return { highScore: state.highScore };
}

function legacySave() {
  try {
    return validateSave({ highScore: Number(localStorage.getItem("highScore")) });
  } catch {
    return { highScore: 0 };
  }
}

let highScore = legacySave().highScore;
highScoreEl.textContent = highScore;

function restoreScore(state) {
  if (gameStarted) resetGame();
  highScore = state.highScore;
  highScoreEl.textContent = highScore;
}

const scoreAdapter = {
  gameId: "whack-a-bug",
  displayName: "Whack-a-Bug",
  schemaVersion: 1,
  gameVersion: "v1",
  emptyState: () => ({ highScore: 0 }),
  validateSave,
  readLegacyLocal: legacySave,
  restoreState: restoreScore,
  meaningful: state => state.highScore > 0,
  summarizeSave: state => `High score: ${state.highScore}`,
};

async function initializeCloudSave() {
  if (saveService || !window.RetroSaveService || !window.retroArcadeSupabaseClient) return;
  startBtn.disabled = true;
  try {
    saveService = window.RetroSaveService.create(scoreAdapter, {
      statusId: "whack-save-status",
      optionsId: "whack-sync-options",
    });
    restoreScore(await saveService.initialize() || scoreAdapter.emptyState());
  } catch {
    saveService = null;
    document.getElementById("whack-save-status").textContent = "Device only • cloud save unavailable";
  } finally {
    startBtn.disabled = false;
  }
}

window.addEventListener("retro-arcade-auth-ready", initializeCloudSave);
document.addEventListener("DOMContentLoaded", async () => {
  if (saveService || !window.RetroSaveService) return;
  deviceSaver = window.RetroSaveService.create(scoreAdapter, { statusId: "whack-save-status" });
  const restored = await deviceSaver.initialize();
  if (!saveService && restored) restoreScore(restored);
});

function recordHighScore() {
  if (score <= highScore) return;
  highScore = score;
  highScoreEl.textContent = highScore;
  const saver = saveService || deviceSaver;
  if (saver) {
    saver.save({ highScore });
  } else {
    try { localStorage.setItem("highScore", String(highScore)); } catch {}
  }
}

function randomTime(min, max) {
  return Math.round(Math.random() * (max - min) + min);
}

function randomHole(holes) {
  const idx = Math.floor(Math.random() * holes.length);
  const hole = holes[idx];
  if (hole === lastHole) return randomHole(holes);
  lastHole = hole;
  return hole;
}

function showBug() {
  const time = randomTime(500, 1000);
  const hole = randomHole(holes);
  const bugType = Math.random() < 0.5 ? "bug" : "bug-red"; // Randomly choose green or red bug emoji

  // Insert the emoji inside the hole
  hole.innerHTML = `<div class="${bugType}">${
    bugType === "bug" ? "🐞" : "🪲"
  }</div>`;

  // Handle bug disappearing after some time
  bugTimer = setTimeout(() => {
    hole.innerHTML = ""; // Remove the bug
    if (timeLeft > 0 && !featureCreepActive) showBug(); // Continue showing bugs unless feature creep is active
  }, time);
}

const resultPanel = document.getElementById("whack-result");
const resultTitle = document.getElementById("whack-result-title");
const resultScore = document.getElementById("whack-result-score");
const replayBtn = document.getElementById("whack-replay");

function showRoundResult() {
  resultScore.textContent = `Final score: ${score}. Best score: ${highScore}.`;
  resultPanel.hidden = false;
  resultTitle.focus();
}

replayBtn.addEventListener("click", () => {
  resetGame();
  startBtn.focus();
  startBtn.click();
});

let verifiedRun = null;
let signedUpStart = false;
let roundGeneration = 0;
let verifiedStartTimer = null;
const whackStatus = document.createElement("p");
whackStatus.setAttribute("role", "status");
startBtn.parentElement.appendChild(whackStatus);

async function whackProof(run, action, target = null) {
  const params = { p_run: run.id, p_action: action, p_target: target };
  const assertCurrent = () => {
    if (run.generation !== roundGeneration) throw new Error("Whack-a-Bug round abandoned");
  };
  const assertOwner = async () => {
    assertCurrent();
    const session = await run.client.auth.getSession();
    assertCurrent();
    const user = session.data?.session?.user;
    if (session.error || user?.id !== run.player || user?.is_anonymous) {
      throw new Error("Arcade account changed");
    }
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    await assertOwner();
    const result = await run.client.rpc("retro_whack_proof", params).catch(() => null);
    assertCurrent();
    if (result && !result.error && result.data) {
      await assertOwner();
      return result.data;
    }
  }
  throw new Error("Whack-a-Bug XP connection unavailable");
}

function showVerifiedBug(run, index = 0) {
  if (verifiedRun !== run || index >= run.targets.length || !gameStarted) return;
  const target = run.targets[index];
  const showAt = run.startAt + target.offset_ms;
  bugTimer = setTimeout(() => {
    if (verifiedRun !== run || !gameStarted) return;
    const remaining = showAt + target.duration_ms - performance.now();
    if (remaining <= 0) {
      showVerifiedBug(run, index + 1);
      return;
    }
    const hole = holes[target.lane];
    const red = Math.random() < 0.5;
    const bug = document.createElement("div");
    bug.className = red ? "bug-red" : "bug";
    bug.textContent = red ? "🪲" : "🐞";
    bug.dataset.proofTarget = target.id;
    hole.classList.add("up");
    hole.replaceChildren(bug);
    bugTimer = setTimeout(() => {
      hole.classList.remove("up");
      bug.remove();
      showVerifiedBug(run, index + 1);
    }, remaining);
  }, Math.max(0, showAt - performance.now()));
}

async function finishVerifiedRound(run) {
  await Promise.allSettled(run.hits);
  try {
    const receipt = await whackProof(run, "finish");
    if (receipt.status !== "complete") throw new Error("Round is not ready to verify");
    const xp = Number(receipt.awarded_xp);
    if (run.generation === roundGeneration) {
      whackStatus.textContent = xp > 0 ? `${xp} XP banked` : "No new XP banked this round.";
    }
    if (xp > 0 && run.generation === roundGeneration) window.dispatchEvent(new Event("retro-arcade-xp-updated"));
  } catch {
    if (run.generation === roundGeneration) whackStatus.textContent = "Whack-a-Bug XP could not be confirmed.";
  }
}

async function startAccountRound() {
  signedUpStart = true;
  startBtn.disabled = true;
  const generation = ++roundGeneration;
  verifiedRun = null;
  try {
    const client = window.retroArcadeSupabaseClient;
    const session = client && await client.auth.getSession();
    const player = session?.data?.session?.user;
    if (player && !player.is_anonymous) {
      const run = { client, player: player.id, id: crypto.randomUUID(), hits: [], generation };
      const receipt = await whackProof(run, "start");
      if (receipt.status !== "ready") throw new Error("Verified round is unavailable");
      if (!Array.isArray(receipt.targets) || receipt.targets.some(target =>
        !Number.isInteger(target.lane) || target.lane < 0 || target.lane >= holes.length ||
        !Number.isFinite(target.offset_ms) || target.offset_ms < 0 ||
        !Number.isFinite(target.duration_ms) || target.duration_ms <= 0 || !target.id)) {
        throw new Error("Invalid verified target schedule");
      }
      run.targets = receipt.targets;
      const startsAt = Date.parse(receipt.starts_at);
      const serverNow = Date.parse(receipt.server_now);
      if (!Number.isFinite(startsAt) || !Number.isFinite(serverNow)) throw new Error("Invalid server clock");
      run.startAt = performance.now() + startsAt - serverNow;
      if (generation !== roundGeneration) return;
      verifiedRun = run;
      whackStatus.textContent = "Hit at least five scheduled bugs to earn daily XP.";
    }
  } catch {
    if (generation === roundGeneration) whackStatus.textContent = "Account XP is unavailable. You can play on this device.";
  } finally {
    if (generation === roundGeneration) {
      startBtn.disabled = false;
      signedUpStart = false;
    }
  }
  if (generation === roundGeneration) startGame();
}


function startGame() {
  historyRunId=window.RetroStandaloneHistory?.newRun();
  score = 0;
  timeLeft = 20;
  scoreEl.textContent = score;
  timeEl.textContent = timeLeft;
  featureCreepEl.style.display = "none"; // Hide feature creep message
  bugs = [];
  gameStarted = true;
  if (verifiedRun) showVerifiedBug(verifiedRun);
  else showBug(); // Start showing bugs

  const run = verifiedRun;
  const beginTimer = () => {
    if (run && verifiedRun !== run) return;
    gameTimer = setInterval(() => {
    timeLeft--;
    timeEl.textContent = timeLeft;
    if (timeLeft <= 0) {
      clearInterval(gameTimer);
      clearTimeout(bugTimer);
      holes.forEach(hole => { hole.classList.remove("up"); hole.replaceChildren(); });
      gameStarted = false;
      if(historyRunId){window.RetroDeviceScoreHistory?.record("whack-a-bug",score,historyRunId);historyRunId=null;}
      recordHighScore();
      showRoundResult();
      if (run) void finishVerifiedRound(run);
    }
    }, 1000);
  };
  if (run) verifiedStartTimer = setTimeout(beginTimer, Math.max(0, run.startAt - performance.now()));
  else beginTimer();
}

function resetGame() {
  historyRunId=null;
  roundGeneration++;
  signedUpStart = false;
  startBtn.disabled = false;
  verifiedRun = null;
  whackStatus.textContent = "";
  resultPanel.hidden = true;
  clearInterval(gameTimer);
  clearTimeout(verifiedStartTimer);
  clearTimeout(bugTimer);
  gameStarted = false;
  score = 0;
  timeLeft = 20;
  scoreEl.textContent = score;
  timeEl.textContent = timeLeft;
  featureCreepEl.style.display = "none"; // Hide feature creep
  holes.forEach((hole) => { hole.classList.remove("up"); hole.innerHTML = ""; }); // Clear any existing bugs
  bugs = [];
}

holes.forEach((hole, index) => {
  hole.setAttribute("role", "button");
  hole.setAttribute("aria-label", `Well ${index + 1}`);
  hole.tabIndex = 0;
  hole.addEventListener("keydown", event => {
    if ((event.key !== "Enter" && event.key !== " ") || event.repeat) return;
    event.preventDefault();
    hole.click();
  });
  hole.addEventListener("click", () => {
    const bug = hole.querySelector(".bug, .bug-red");
    if (!gameStarted || timeLeft <= 0 || !bug) return;

    // Update score based on bug type
    if (bug.classList.contains("bug")) {
      score += 1; // Green bugs are worth 1 point
    } else {
      score += 3; // Red bugs are worth 3 points
    }

    if (verifiedRun && bug.dataset.proofTarget) {
      verifiedRun.hits.push(whackProof(verifiedRun, "hit", bug.dataset.proofTarget).catch(() => null));
    }
    hole.classList.remove("up");
    // Remove the bug after it's clicked
    hole.innerHTML = "";
    scoreEl.textContent = score;
  });
});

// Feature creep: Add more holes for bugs to pop out of
featureCreepEl.addEventListener("click", () => {
  if (verifiedRun) return; // Verified target schedules use the original six wells only.
  featureCreepActive = true;
  const gameContainer = document.getElementById("game"); // Verified target schedules use the original six wells only.
  const newHole = document.createElement("div");
  newHole.classList.add("hole");
  gameContainer.appendChild(newHole); // Add new hole to game container
  // Decorative bonus well: the six playable wells retain their original handlers.
  featureCreepEl.style.display = "none"; // Hide the feature creep message after it's used
  setTimeout(() => {
    featureCreepActive = false; // Deactivate feature creep after a delay
  }, 5000); // Deactivate feature creep after 5 seconds
});

// Start button functionality
startBtn.addEventListener("click", () => {
  if (!gameStarted && !signedUpStart) void startAccountRound();
});

// Reset button functionality
resetBtn.addEventListener("click", resetGame);

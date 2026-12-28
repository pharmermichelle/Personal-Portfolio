const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const images = {
  bugOrange: new Image(),
  tower1: new Image(),
  tower2: new Image(),
  bugBossMaroon: new Image(),
  tower3: new Image(),
};

function loadSprite(image, source, artwork) {
  image.onerror = () => {
    image.onerror = () => {
      image.onerror = null;
      image.src = source;
    };
    image.src = source.replace(/\.png$/, ".webp");
  };
  image.src = artwork;
}

loadSprite(images.bugOrange, "assets/bug-orange.png", "assets/bug-orange-r34.webp");
loadSprite(images.bugBossMaroon, "assets/bug-boss-maroon.png", "assets/bug-boss-r34.webp");
loadSprite(images.tower1, "assets/tower-1-blue.png", "assets/tower-1-r34.webp");
loadSprite(images.tower2, "assets/tower-2-teal.png", "assets/tower-2-r34.webp");
loadSprite(images.tower3, "assets/tower-3-green.png", "assets/tower-3-r34.webp");

const waveProof = window.objectiveRun('bugged-out');
let recording = false;
function recordBuild(spot) {
  if (!waveProof) return;
  if (!recording && wave === 1 && inBuildPhase) {
    recording = true;
    waveProof.begin(['garden']);
  }
  waveProof.add('build',towerSpots.indexOf(spot));
}
let bugs = [];
let towers = [];
let projectiles = [];
let strawberries = 3;
let wave = 1;
let score = 0;
let upgradeTokens = 0;
let inBuildPhase = true;
let pendingSpawns = 0;
let gameOver = false;
let resetting = false;
const checkpointKey = "retro-bugged-out-checkpoint-v1";
const saveStatus = document.getElementById("bugged-save-status");
const waveText = document.getElementById("wave");
const healthText = document.getElementById("health");
const scoreText = document.getElementById("score");

// === PATH ===
const path = [
  { x: 50, y: 200 },
  { x: 200, y: 200 },
  { x: 200, y: 350 },
  { x: 600, y: 350 },
  { x: 600, y: 150 },
  { x: 750, y: 150 },
];

// === TOWER SPOTS ===
const towerSpots = [
  { x: 150, y: 100, filled: false, locked: false },
  { x: 300, y: 300, filled: false, locked: false },
  { x: 500, y: 250, filled: false, locked: false },
  { x: 650, y: 100, filled: false, locked: false },

  // New locked spots
  { x: 400, y: 100, filled: false, locked: true },
  { x: 700, y: 300, filled: false, locked: true },
  { x: 250, y: 200, filled: false, locked: true },
];

// === BUG CLASS ===
function drawBugHealth(x, y, width, fraction, color) {
  ctx.fillStyle = "#19363a";
  ctx.fillRect(x - width / 2, y, width, 8);
  ctx.fillStyle = color;
  ctx.fillRect(x - width / 2 + 2, y + 2, Math.max(0, Math.min(1, fraction)) * (width - 4), 4);
}

class Bug {
  constructor() {
    this.x = path[0].x;
    this.y = path[0].y;
    this.hp = 3;
    this.speed = 0.5;
    this.pathIndex = 0;
    this.hitTimer = 0;
  }

  update() {
    const target = path[this.pathIndex + 1];
    if (!target) return;

    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < this.speed) {
      this.pathIndex++;
    } else {
      this.x += (dx / dist) * this.speed;
      this.y += (dy / dist) * this.speed;
    }

    if (this.pathIndex >= path.length - 1) {
      this.reachedEnd = true;
    }
  }

  draw() {
    let width = 32;
    let height = 32;

    // Apply squish if recently hit
    if (this.hitTimer > 0) {
      width = 28;
      height = 24;
      this.hitTimer--;
    }

    // Draw bug sprite
    ctx.drawImage(images.bugOrange, this.x - 16, this.y - 16, 32, 32);

    drawBugHealth(this.x, this.y - 25, 32, this.hp / 3, "#9ce8aa");
  }
}

class BossBug extends Bug {
  constructor() {
    super();
    this.hp = 10;
    this.speed = 0.3;
  }

  draw() {
    let width = 40;
    let height = 40;

    if (this.hitTimer > 0) {
      width = 36;
      height = 30;
      this.hitTimer--;
    }

    ctx.drawImage(
      images.bugBossMaroon,
      this.x - width / 2,
      this.y - height / 2,
      width,
      height
    );

    drawBugHealth(this.x, this.y - 29, 40, this.hp / 10, "#ffae9d");
  }
}

// === TOWER CLASS ===
class Tower {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.level = 1;
    this.range = 100;
    this.fireRate = 1000;
    this.lastShot = 0;
  }

  upgrade() {
    if (this.level < 3) {
      this.level++;
      this.range += 20;
      this.fireRate -= 200;
    }
  }

  update(deltaTime) {
    this.lastShot += deltaTime;
    if (this.lastShot >= this.fireRate) {
      for (let bug of bugs) {
        const dx = bug.x - this.x;
        const dy = bug.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= this.range) {
          projectiles.push(new Projectile(this.x, this.y, bug));
          this.lastShot = 0;
          break;
        }
      }
    }
  }

  draw() {
    const img =
      this.level === 1
        ? images.tower1
        : this.level === 2
        ? images.tower2
        : images.tower3;

    // A cream plinth separates the pastel towers from the field.
    ctx.save();
    ctx.fillStyle = "#fff2d9";
    ctx.strokeStyle = "#4b676b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 17, 29, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(img, this.x - 34, this.y - 40, 68, 68);
    ctx.restore();
  }
}
// Save only stable build-phase state, never partially completed waves.
function saveCheckpoint() {
  if (resetting || gameOver || !inBuildPhase) return;
  try {
    localStorage.setItem(checkpointKey, JSON.stringify({
      version: 1, wave, strawberries, score, upgradeTokens,
      spots: towerSpots.map(spot => ({
        locked: spot.locked,
        level: towers.find(tower => tower.x === spot.x && tower.y === spot.y)?.level || 0
      }))
    }));
    saveStatus.textContent = "Garden checkpoint saved on this device.";
    return true;
  } catch {
    saveStatus.textContent = "Saving unavailable. Progress may be lost when you leave.";
    return false;
  }
}

function restoreCheckpoint() {
  try {
    const raw = localStorage.getItem(checkpointKey);
    if (raw === null) return false;
    const data = JSON.parse(raw);
    const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
    if (!data || data.version !== 1 ||
        !integer(data.wave, 1, 10000) ||
        !integer(data.strawberries, 1, 3) ||
        !integer(data.score, 0, Number.MAX_SAFE_INTEGER) || data.score % 10 !== 0 ||
        !integer(data.upgradeTokens, 0, data.score / 10) ||
        !Array.isArray(data.spots) || data.spots.length !== towerSpots.length ||
        !data.spots.every((spot, i) => spot && typeof spot.locked === "boolean" &&
          integer(spot.level, 0, 3) && !(spot.locked && spot.level) && !(i < 4 && spot.locked))) {
      throw new Error("Invalid checkpoint");
    }
    wave = data.wave;
    strawberries = data.strawberries;
    score = data.score;
    upgradeTokens = data.upgradeTokens;
    towers = [];
    data.spots.forEach((saved, i) => {
      const spot = towerSpots[i];
      spot.locked = saved.locked;
      spot.filled = saved.level > 0;
      if (spot.filled) {
        const tower = new Tower(spot.x, spot.y);
        while (tower.level < saved.level) tower.upgrade();
        towers.push(tower);
      }
    });
    waveText.textContent = "Wave: " + wave;
    healthText.textContent = "Health: 🍓" + strawberries + "/3";
    scoreText.textContent = "Score: " + score;
    saveStatus.textContent = "Garden restored. Ready for wave " + wave + ".";
    return true;
  } catch {
    saveStatus.textContent = "Saved garden unavailable or invalid. Starting fresh.";
    return false;
  }
}

function startNewGarden() {
  if (!window.confirm("Start a new garden? This clears saved Bugged Out progress on this device.")) return;
  try {
    localStorage.removeItem(checkpointKey);
  } catch {
    saveStatus.textContent = "Could not clear the checkpoint. No reset performed.";
    return;
  }
  resetting = true;
  location.reload();
}

// === PROJECTILE CLASS ===
class Projectile {
  constructor(x, y, target) {
    this.x = x;
    this.y = y;
    this.target = target;
    this.speed = 4;
    this.radius = 4;
  }
  update() {
    if (!this.target) return;

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < this.speed || this.target.hp <= 0) {
      this.target.hp--;
      this.target.hitTimer = 5; // frames to squish

      return true; // remove projectile
    } else {
      this.x += (dx / dist) * this.speed;
      this.y += (dy / dist) * this.speed;
      return false;
    }
  }

  draw() {
    ctx.beginPath();
    ctx.save();
    const angle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - 18 * Math.cos(angle), this.y - 18 * Math.sin(angle));
    ctx.strokeStyle = "#ffc3a5";
    ctx.lineCap = "round";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = "#fff2c2";
    ctx.strokeStyle = "#24585c";
    ctx.lineWidth = 2;
    ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
// === EVENT: PLACE TOWER ===
canvas.addEventListener("click", (e) => {
  if (gameOver || resetting) return;
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left - canvas.clientLeft) * canvas.width / canvas.clientWidth;
  const my = (e.clientY - rect.top - canvas.clientTop) * canvas.height / canvas.clientHeight;

  // Try upgrading a tower if clicked nearby and upgrades available
  for (let tower of towers) {
    const dx = mx - tower.x;
    const dy = my - tower.y;
    if (
      Math.sqrt(dx * dx + dy * dy) < 20 &&
      upgradeTokens > 0 &&
      tower.level < 3
    ) {
      recordBuild(towerSpots.find(s => s.x===tower.x && s.y===tower.y));
      tower.upgrade();
      upgradeTokens--;
      saveCheckpoint();
      return;
    }
  }

  // Otherwise, try placing a tower
  for (let spot of towerSpots) {
    const dx = mx - spot.x;
    const dy = my - spot.y;
    if (Math.sqrt(dx * dx + dy * dy) < 20) {
      if (spot.locked && upgradeTokens >= 3) {
        recordBuild(spot);
        spot.locked = false;
        upgradeTokens -= 3;
        saveCheckpoint();
        return;
      } else if (!spot.filled && !spot.locked) {
        recordBuild(spot);
        towers.push(new Tower(spot.x, spot.y));
        spot.filled = true;
        saveCheckpoint();
        return;
      }
    }
  }
});

// === SPAWN BUGS ===
function startNextWave() {
  waveProof?.add('start');
  inBuildPhase = false;

  const numBugs = 5 + wave * 2; // More bugs each wave
  const hpBoost = Math.floor(wave / 3); // Increase HP every 3 waves
  const speedBoost = Math.min(wave * 0.05, 0.5); // Cap speed increase

  pendingSpawns = numBugs;
  for (let i = 0; i < numBugs; i++) {
    setTimeout(() => {
      waveProof?.add('spawn');
      pendingSpawns--;
      const bug = new Bug();
      bug.hp += hpBoost;
      bug.speed += speedBoost;
      bugs.push(bug);
    }, i * 600); // faster spawn
  }

  if (wave % 5 === 0) {
    pendingSpawns++;
    setTimeout(() => {
      waveProof?.add('spawn');
      pendingSpawns--;
      bugs.push(new BossBug());
    }, numBugs * 600 + 1000);
  }

  waveText.textContent = "Wave: " + wave;
  wave++;
}

// === MAIN GAME LOOP ===
const startWaveBtn = document.getElementById("startWaveBtn");
startWaveBtn.addEventListener("click", () => {
  if (inBuildPhase && !gameOver && !resetting) {
    if (saveCheckpoint()) saveStatus.textContent += " Leaving now retries this wave from its start.";
    startWaveBtn.style.display = "none";
    startNextWave();
  }
});

const upgradeText = document.getElementById("upgrade-count");
const endNotice = document.getElementById("garden-result");
let gardenArt;
function drawGarden() {
  if (!gardenArt || gardenArt.width !== canvas.width || gardenArt.height !== canvas.height) {
    gardenArt = document.createElement("canvas");
    gardenArt.width = canvas.width;
    gardenArt.height = canvas.height;
    const art = gardenArt.getContext("2d");
    const turf = art.createLinearGradient(0, 0, 800, 500);
    turf.addColorStop(0, "#c5e5ac");
    turf.addColorStop(1, "#85b070");
    art.fillStyle = turf;
    art.fillRect(0, 0, 800, 500);
    for (let i = 0; i < 95; i++) {
      const x = (i * 127 + 11) % 800, y = (i * 61 + 13) % 500;
      art.fillStyle = i % 3 ? "#6b9f655c" : "#edf0bd";
      art.beginPath();
      art.ellipse(x, y, 4 + i % 4, 2.5, -.6, 0, Math.PI * 2);
      art.fill();
    }
    art.beginPath();
    art.moveTo(path[0].x, path[0].y);
    for (const point of path.slice(1)) art.lineTo(point.x, point.y);
    art.lineCap = "round";
    art.lineJoin = "round";
    for (const [width, color] of [[40,"#617d51"],[33,"#a27653"],[28,"#eac087"]]) {
      art.lineWidth = width;
      art.strokeStyle = color;
      art.stroke();
    }
    art.font = "750 20px system-ui, sans-serif";
    art.fillStyle = "#213e38";
    art.fillText("Bug trail", 33, 160);
    art.fillText("Berry patch", 661, 108);
  }
  ctx.drawImage(gardenArt, 0, 0);
}

let lastTime = 0;
function updateGame(timestamp) {
  const deltaTime = timestamp - lastTime;
  lastTime = timestamp;
  if (recording && wave <= 6) waveProof.frame(deltaTime);

  drawGarden();

  for (const spot of towerSpots) {
    if (spot.filled) continue;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 20, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.fillStyle = spot.locked ? "#6f5761" : "#e4edc8";
    ctx.strokeStyle = spot.locked ? "#fbe2b5" : "#28564c";
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = spot.locked ? "#fff5dc" : "#28564c";
    ctx.font = "800 21px system-ui, sans-serif";
    ctx.fillText(spot.locked ? "3" : "+", spot.x, spot.y + 7);
    ctx.textAlign = "left";
  }

  // Update and draw bugs
  for (let i = bugs.length - 1; i >= 0; i--) {
    bugs[i].update();
    bugs[i].draw();

    if (bugs[i].hp <= 0) {
      bugs.splice(i, 1);
      score += 10;
      scoreText.textContent = "Score: " + score;
      upgradeTokens++;
    } else if (bugs[i].reachedEnd) {
      bugs.splice(i, 1);
      strawberries--;
      healthText.textContent = "Health: 🍓" + strawberries + "/3";
      if (strawberries <= 0) {
        endNotice.hidden = false;
        gameOver = true;
        endNotice.textContent = "Garden overrun · Final score " + score + ". Retry your last checkpoint or start a new garden.";
        document.getElementById("bugged-retry").hidden = false;
        alert("Game Over!");
        return;
      }
    }
  }

  // Update and draw towers
  for (let tower of towers) {
    tower.update(deltaTime);
    tower.draw();
  }

  // Update and draw projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    if (p.update()) {
      projectiles.splice(i, 1);
    } else {
      p.draw();
    }
  }
  const copy = "Upgrades: " + upgradeTokens;
  if (upgradeText.textContent !== copy) upgradeText.textContent = copy;

  // Check if wave is done and no bugs remain
  if (!inBuildPhase && pendingSpawns === 0 && bugs.length === 0) {
    waveProof?.claim(wave-1);
    inBuildPhase = true;
    projectiles = [];
    waveText.textContent = "Wave: " + wave;
    startWaveBtn.style.display = "block";
    saveCheckpoint();
  }

  requestAnimationFrame(updateGame);
}

// Restore a stable build phase before starting animation.
restoreCheckpoint();
document.getElementById("bugged-reset").addEventListener("click", startNewGarden);
document.getElementById("bugged-retry").addEventListener("click", () => { resetting = true; location.reload(); });
startWaveBtn.style.display = "block";
requestAnimationFrame(updateGame);

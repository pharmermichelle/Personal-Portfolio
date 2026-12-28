const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const driveProof = window.objectiveRun('coastline-cruiser');
const trafficRandom = () => driveProof ? driveProof.random() : Math.random();
let passes = 0;
const lanes = [100, 350, 625];
const spawnLanes = [225, 350, 450];

const baseSpeed = 1.0;

// Load images
const images = {
  buggy1: new Image(),
  buggy2: new Image(),
  buggy3: new Image(),
  crab: new Image(),
  cat: new Image(),
  croc: new Image(),
  speaker: new Image(),
  guy: new Image(),
  trash: new Image(),
  tooth: new Image(),
  backgroundBeach: [],
  backgroundVendor: [],
};

const beachAssets = ["palm_tree.png"];
const vendorAssets = ["vendor_1.png"];

const highScoresKey = "coastlineHighScores";
function loadHighScores() {
  try {
    const saved = JSON.parse(localStorage.getItem(highScoresKey) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(entry => entry && typeof entry.initials === "string" &&
      /^[A-Za-z]{1,3}$/.test(entry.initials) &&
      Number.isSafeInteger(entry.score) && entry.score >= 0)
      .sort((a, b) => b.score - a.score).slice(0, 5);
  } catch (_) {
    return []; // Corrupt or blocked storage must not stop the game.
  }
}
let highScores = loadHighScores();
updateScoreDropdown();

let loadedImages = 0;
let totalImages = 8 + beachAssets.length + vendorAssets.length;

function tryStartGame() {
  loadedImages++;
  if (loadedImages === totalImages) {
    requestAnimationFrame(gameLoop);
  }
}

function loadImage(img, src, targetArray = null) {
  img.onload = tryStartGame;
  img.onerror = () => {
    img.onerror = null;
    img.src = src;
  };
  img.src = src.replace(/\.png$/, ".webp");
  if (targetArray) {
    targetArray.push(img);
  }
}

let resetBtn = {
  x: canvas.width / 2 - 75,
  y: canvas.height / 2 + 40,
  width: 150,
  height: 40,
  visible: false,
};

// Load buggy images
loadImage(images.buggy1, "./assets/buggy.png");
loadImage(images.buggy2, "./assets/buggy2.png");
loadImage(images.buggy3, "./assets/buggy3.png");

// Load other object images
loadImage(images.crab, "./assets/crab.png");
loadImage(images.cat, "./assets/cat.png");
loadImage(images.croc, "./assets/croc.png");
loadImage(images.speaker, "./assets/speaker.png");
loadImage(images.trash, "./assets/trash.png");
loadImage(images.guy, "./assets/guy.png");
loadImage(images.tooth, "./assets/shark_tooth_glow.png");

const obstacleTypesLevel1 = [
  { name: "crab", img: images.crab, width: 40, height: 40, speed: baseSpeed },
  {
    name: "cat",
    img: images.cat,
    width: 50,
    height: 45,
    speed: baseSpeed + 0.5,
  },
  { name: "croc", img: images.croc, width: 60, height: 40, speed: baseSpeed },
  {
    name: "speaker",
    img: images.speaker,
    width: 50,
    height: 50,
    speed: baseSpeed,
  },
];

const obstacleTypesLevel2 = [
  { name: "crab", img: images.crab, width: 40, height: 40, speed: baseSpeed },
  {
    name: "speaker",
    img: images.speaker,
    width: 50,
    height: 50,
    speed: baseSpeed,
  },
  {
    name: "cat",
    img: images.cat,
    width: 50,
    height: 45,
    speed: baseSpeed + 0.5,
  },
  {
    name: "croc",
    img: images.croc,
    width: 60,
    height: 40,
    speed: baseSpeed + 0.2,
  },
  {
    name: "trash",
    img: images.trash,
    width: 60,
    height: 60,
    speed: baseSpeed - 0.2,
  },
  {
    name: "guy",
    img: images.guy,
    width: 80,
    height: 90,
    speed: baseSpeed - 0.2,
  },
];

// Load background assets
beachAssets.forEach((src) => {
  const img = new Image();
  loadImage(img, `./assets/${src}`, images.backgroundBeach);
});
vendorAssets.forEach((src) => {
  const img = new Image();
  loadImage(img, `./assets/${src}`, images.backgroundVendor);
});

// --- GAME STATE ---
let beachDecor = [];
let vendorDecor = [];
let obstacles = [];
let powerups = [];
let spawnTimer = 0;
let toothTimer = 0;
let score = 0;
let gameOver = false;
let toothCount = 0;
let lastUpgradeLevel = 1;
let upgradeAnimationTimer = 0;
let floatingTexts = [];
const upgradeAnimationDuration = 30; // Frames (~0.5 seconds)

const obstacleTypes = [
  { name: "crab", img: images.crab, width: 40, height: 40, speed: baseSpeed },
  { name: "cat", img: images.cat, width: 50, height: 45, speed: baseSpeed + 1 },
  { name: "croc", img: images.croc, width: 60, height: 40, speed: baseSpeed },
  {
    name: "speaker",
    img: images.speaker,
    width: 50,
    height: 50,
    speed: baseSpeed,
  },
  {
    name: "trash",
    img: images.trash,
    width: 60,
    height: 60,
    speed: baseSpeed - 0.2,
  },
  {
    name: "guy",
    img: images.guy,
    width: 80,
    height: 90,
    speed: baseSpeed - 0.2,
  },
];

// --- UTILITIES ---
function randomFrom(arr) {
  return arr[Math.floor(trafficRandom() * arr.length)];
}
function checkCollision(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function spawnFloatingText(text, x, y, color = "#000", baseSize = 28) {
  floatingTexts.push({
    text,
    x,
    y,
    alpha: 1,
    life: 60,
    color,
    size: baseSize,
    scale: 1.5,
  });
}

// LEVEL DESIGN
let level = 1;

function updateLevel() {
  if (toothCount >= 9) level = 3;
  else if (toothCount >= 4) level = 2;
  else level = 1;
}

// --- SPAWN / UPDATE DECOR ---
// One tap moves one position immediately. Reserve 600 ms to react and
// between taps, plus a 50 ms window in which either lane must be safe.
const STEP_MS = 1000 / 60;
const SLOT = 3;
const REACTION = 36 / SLOT;
let lastTick;
let drivingFrames = 0;

function trafficDifficulty() {
  const progress = Math.min(1, drivingFrames / (90 * 60) + (level - 1) * 0.12);
  return { speed: 1 + progress * 0.5, spacing: Math.round(108 - progress * 38) };
}

function hazardBounds(hazard, x = hazard.x, y = hazard.y) {
  const scale = 1 + (y / canvas.height) * 0.5;
  if (!hazard.decorSize) return { x, y, width: hazard.width * scale, height: hazard.height * scale };
  const size = hazard.decorSize * scale + 30;
  return { x: x - 15, y: y - 15, width: size, height: size };
}

// Keep the route planner conservative. Only actual contact needs the sprite
// silhouettes, so projected waves never read pixels or scan masks.
const collisionMasks = new WeakMap();
function collisionMask(img) {
  if (!img?.naturalWidth || !img.naturalHeight) return null;
  if (collisionMasks.has(img)) return collisionMasks.get(img);
  const surface = document.createElement("canvas");
  const width = surface.width = img.naturalWidth;
  const height = surface.height = img.naturalHeight;
  const context = surface.getContext("2d");
  context.drawImage(img, 0, 0);
  const pixels = context.getImageData(0, 0, width, height).data;
  const solid = new Uint8Array(width * height);
  for (let i = 0; i < solid.length; i++) solid[i] = pixels[i * 4 + 3] >= 128;
  const mask = { width, height, solid };
  collisionMasks.set(img, mask);
  return mask;
}

function hitsBuggy(hazard) {
  // Scenery's extra 15px planner margin isn't drawn. The buggy's brief
  // upgrade pop is cosmetic and never increases its gameplay footprint.
  const box = hazardBounds(hazard);
  if (hazard.decorSize) {
    box.x = hazard.x;
    box.y = hazard.y;
    box.width = box.height = hazard.decorSize * (1 + hazard.y / canvas.height * 0.5);
  }
  if (!checkCollision(car, box)) return false;
  const buggy = collisionMask(buggyImage());
  const obstacle = collisionMask(hazard.img);
  if (!buggy || !obstacle) return false;

  // Sample only the intersection, in logical canvas pixels regardless of CSS scale.
  const carX = car.x;
  const left = Math.ceil(Math.max(carX, box.x) - 0.5) + 0.5;
  const top = Math.ceil(Math.max(car.y, box.y) - 0.5) + 0.5;
  const right = Math.min(carX + car.width, box.x + box.width, canvas.width);
  const bottom = Math.min(car.y + car.height, box.y + box.height, canvas.height);
  for (let y = top; y < bottom; y++) {
    const carRow = Math.floor((y - car.y) * buggy.height / car.height) * buggy.width;
    const obstacleRow = Math.floor((y - box.y) * obstacle.height / box.height) * obstacle.width;
    for (let x = left; x < right; x++) {
      if (buggy.solid[carRow + Math.floor((x - carX) * buggy.width / car.width)] &&
          obstacle.solid[obstacleRow + Math.floor((x - box.x) * obstacle.width / box.width)]) return true;
    }
  }
  return false;
}

function hasSafeRoute(hazards, startLane = car.lane) {
  const cars = lanes.map(x => ({ x, y: car.y, width: car.width, height: car.height }));
  const blocked = [];
  // Project only at spawn time. Accumulate drift exactly as in the live loop.
  for (const hazard of hazards) {
    let { x, y, speed, driftX } = hazard;
    const decor = Boolean(hazard.decorSize);
    const end = decor ? car.y + car.height + 15 : canvas.height;
    for (let tick = 0; ; tick++) {
      y += speed;
      x += driftX * speed;
      if (y > end) break;
      const bounds = hazardBounds(hazard, x, y);
      if (bounds.y + bounds.height > car.y) {
        const slot = Math.floor(tick / SLOT);
        for (let lane = 0; lane < cars.length; lane++) {
          if (checkCollision(cars[lane], bounds)) blocked[slot] |= 1 << lane;
        }
      }
      if (speed <= 0) break;
    }
  }

  // Earlier input readiness dominates later arrivals at the same position.
  let ready = lanes.map((_, lane) => lane === startLane ? REACTION : Infinity);
  for (let slot = 0; slot < blocked.length; slot++) {
    const mask = blocked[slot] || 0;
    const next = ready.map((time, lane) => mask & (1 << lane) ? Infinity : time);
    for (let lane = 0; lane < lanes.length; lane++) {
      if (next[lane] > slot) continue;
      for (const to of [lane - 1, lane + 1]) {
        if (to >= 0 && to < lanes.length && !(mask & (1 << to))) {
          next[to] = Math.min(next[to], slot + REACTION + 1);
        }
      }
    }
    if (next.every(time => time === Infinity)) return false;
    ready = next;
  }
  return true;
}

function canSpawnHazard(candidate) {
  return hasSafeRoute([...obstacles, ...beachDecor, ...vendorDecor, candidate]);
}

function spawnBackgroundDecor() {
  for (const [items, sprites, lane, driftX, decorSize] of [
    [beachDecor, images.backgroundBeach, 0, -0.9, 40],
    [vendorDecor, images.backgroundVendor, 2, 0.9, 60],
  ]) {
    if (trafficRandom() >= 0.02) continue;
    const candidate = {
      img: randomFrom(sprites), x: lanes[lane] + trafficRandom() * 30,
      y: -50, speed: 1, driftX, decorSize,
    };
    if (canSpawnHazard(candidate)) items.push(candidate);
  }
}

function updateBackgroundDecor() {
  for (const items of [beachDecor, vendorDecor]) {
    for (const decor of items) {
      decor.y += decor.speed;
      decor.x += decor.driftX * decor.speed;
      if (hitsBuggy(decor)) gameOver = true;
    }
  }
  beachDecor = beachDecor.filter(d => d.y < canvas.height + 100);
  vendorDecor = vendorDecor.filter(d => d.y < canvas.height + 100);
}

// --- SPAWN / UPDATE OBSTACLES ---
function spawnObstacle() {
  const firstLane = Math.floor(trafficRandom() * spawnLanes.length);
  const type = randomFrom(obstacleTypes);
  const difficulty = trafficDifficulty();
  for (let offset = 0; offset < spawnLanes.length; offset++) {
    const lane = (firstLane + offset) % spawnLanes.length;
    const candidate = {
      x: spawnLanes[lane] + car.width / 2 - type.width / 2,
      y: -type.height,
      width: type.width,
      height: type.height,
      img: type.img,
      speed: type.speed * difficulty.speed,
      driftX: (lane - 1) * 0.5,
    };
    if (canSpawnHazard(candidate)) {
      obstacles.push(candidate);
      return;
    }
  }
}

function updateObstacles() {
  obstacles.forEach((o) => {
    o.y += o.speed;
    o.x += o.driftX * o.speed;
  });
  obstacles = obstacles.filter((o) => {
    if (o.y > canvas.height) {
      score++;
      passes++;
      spawnFloatingText("+1", o.x, canvas.height - 40, "#00aa00");
      return false;
    }
    return true;
  });
}

function updateFloatingTexts() {
  floatingTexts.forEach((ft) => {
    ft.y -= 0.8;
    ft.alpha -= 0.02;
    ft.life--;
    if (ft.scale > 1) ft.scale -= 0.02;
  });
  floatingTexts = floatingTexts.filter((ft) => ft.life > 0 && ft.alpha > 0);
}

function drawFloatingTexts() {
  floatingTexts.forEach((ft) => {
    ctx.globalAlpha = ft.alpha;
    ctx.fillStyle = ft.color;
    ctx.font = `bold ${ft.size * ft.scale}px sans-serif`;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillText(ft.text, ft.x, ft.y);
  });
  ctx.globalAlpha = 1.0;
}

// --- SPAWN / UPDATE POWERUPS ---
function spawnTooth() {
  const lane = Math.floor(trafficRandom() * spawnLanes.length);

  let driftX = 0;
  if (lane === 0) driftX = -0.6;
  if (lane === 2) driftX = 0.6;

  const laneCenter = spawnLanes[lane] + car.width / 2 - 15;

  powerups.push({
    img: images.tooth,
    width: 30,
    height: 30,
    speed: 2,
    x: laneCenter,
    y: -40,
    driftX: driftX,
  });
}

function updatePowerups() {
  powerups.forEach((p) => {
    p.y += p.speed;
    p.x += p.driftX * p.speed;
  });
  powerups = powerups.filter((p) => {
    if (p.y > canvas.height) return false;
    if (checkCollision(car, p)) {
      toothCount++;
      spawnFloatingText("+10", p.x, p.y, "#0077cc");
      const newLevel = toothCount >= 9 ? 3 : toothCount >= 5 ? 2 : 1;

      if (newLevel > lastUpgradeLevel) {
        lastUpgradeLevel = newLevel;
        upgradeAnimationTimer = upgradeAnimationDuration;
      }

      score += 10;
      return false;
    }
    return true;
  });
}

// --- DRAW FUNCTIONS ---
function drawBackgroundDecor() {
  beachDecor.forEach((d) => {
    const scale = 1 + (d.y / canvas.height) * 0.5;
    ctx.drawImage(d.img, d.x, d.y, 40 * scale, 40 * scale);
  });
  vendorDecor.forEach((d) => {
    const scale = 1 + (d.y / canvas.height) * 0.5;
    ctx.drawImage(d.img, d.x, d.y, 60 * scale, 60 * scale);
  });
}

function drawObstacles() {
  obstacles.forEach((o) => {
    const bounds = hazardBounds(o);
    ctx.drawImage(o.img, o.x, o.y, bounds.width, bounds.height);
  });
}

function drawPowerups() {
  powerups.forEach((p) => {
    const scale = 1 + (p.y / canvas.height) * 0.5;
    ctx.drawImage(p.img, p.x, p.y, p.width * scale, p.height * scale);
  });
}

function buggyImage() {
  return toothCount >= 9 ? images.buggy3 : toothCount >= 4 ? images.buggy2 : images.buggy1;
}

function drawCar() {
  const img = buggyImage();

  let scale = 1;
  if (upgradeAnimationTimer > 0) {
    const progress = upgradeAnimationTimer / upgradeAnimationDuration;
    scale = 1 + 0.3 * Math.sin(progress * Math.PI); // pop effect
  }

  const drawWidth = car.width * scale;
  const drawHeight = car.height * scale;
  const drawX = car.x - (drawWidth - car.width) / 2;
  const drawY = car.y - (drawHeight - car.height) / 2;

  ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);

  if (upgradeAnimationTimer > 0) {
    upgradeAnimationTimer--;
  }
}

function paintedPanel(x, y, width, height, radius, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawPowerupBar() {
  paintedPanel(14, 58, 288, 54, 12, "#092c3a");
  ctx.fillStyle = "#e2f8fa";
  ctx.font = "700 21px system-ui, sans-serif";
  ctx.fillText("Teeth", 24, 90);
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 23;
    if (i < toothCount) {
      ctx.drawImage(images.tooth, x, 72, 20, 22);
    } else {
      paintedPanel(x + 2, 77, 15, 15, 5, "#527485");
    }
  }
}

function drawScore() {
  paintedPanel(14, 12, 162, 40, 11, "#092c3a");
  paintedPanel(620, 12, 166, 40, 11, "#092c3a");
  ctx.fillStyle = "#fffaf0";
  ctx.font = "750 26px system-ui, sans-serif";
  ctx.fillText("Score " + score, 24, 41);
  ctx.textAlign = "right";
  ctx.fillText("Level " + level, 775, 41);
  ctx.textAlign = "left";
}

function drawGameOver() {
  ctx.fillStyle = "rgba(6,25,36,.72)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  paintedPanel(188, 108, 424, 193, 20, "#0d3444");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffdb8e";
  ctx.font = "800 40px system-ui, sans-serif";
  ctx.fillText("Ride complete", canvas.width / 2, 163);
  ctx.fillStyle = "#fff8e9";
  ctx.font = "600 26px system-ui, sans-serif";
  ctx.fillText("Score " + score, canvas.width / 2, 207);
  paintedPanel(resetBtn.x, resetBtn.y, resetBtn.width, resetBtn.height, 9, "#ffdb8e");
  ctx.fillStyle = "#142f37";
  ctx.font = "800 23px system-ui, sans-serif";
  ctx.fillText("Play again", resetBtn.x + resetBtn.width / 2, resetBtn.y + 28);
  ctx.textAlign = "left";

  resetBtn.visible = true;
}

// --- CAR DEFINITION ---
const car = {
  lane: 1,
  y: 250,
  width: 160,
  height: 160,
  promptedInitials: false,
  get x() {
    return lanes[this.lane];
  },
  moveLeft() {
    if (this.lane > 0) this.lane--;
  },
  moveRight() {
    if (this.lane < lanes.length - 1) this.lane++;
  },
};

// --- ROAD ---
let boardwalkArt;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const plankPitch = canvas.height / 21;
const near = 10, far = 144;
let planks = initialPlanks();

function initialPlanks() {
  return Array.from({ length: 22 }, (_, i) => ({ y: (i - 1) * plankPitch, grain: i % 21 }));
}

// Use the bottom of each scaled fixture, including the extra travel from
// perspective growth. Animals and pedestrians move independently of the deck.
function fixtureMotion(o) {
  const foot = y => y + hazardBounds(o, o.x, y).height;
  const y = foot(o.y);
  return { y, speed: foot(o.y + o.speed) - y };
}

function advanceBoardwalk() {
  const anchors = obstacles
    .filter(o => o.img === images.trash || o.img === images.speaker)
    .map(fixtureMotion);
  const cruise = trafficDifficulty().speed * baseSpeed;
  let previous;
  for (const plank of planks) {
    // Blend nearby ground speeds so different spawn speeds never snap the
    // entire deck to a new rate. A seam at a fixture's feet travels with it.
    let sum = cruise, weight = 1;
    for (const anchor of anchors) {
      const distance = Math.max(0.01, Math.abs(anchor.y - plank.y) - 12);
      const influence = (120 / distance) ** 2;
      sum += anchor.speed * influence;
      weight += influence;
    }
    plank.y += sum / weight;
    // A faster fixture can overtake a slower one. Keep the wood continuous
    // even when their contact points coincide or trade places.
    if (previous) {
      plank.y = Math.max(previous.y + plankPitch * 0.65,
        Math.min(previous.y + plankPitch * 1.5, plank.y));
    }
    previous = plank;
  }
  while (planks.at(-1).y > canvas.height) planks.pop();
  const first = planks[0];
  if (first.y >= -6) {
    planks.unshift({ y: first.y - plankPitch, grain: (first.grain + 20) % 21 });
  }
}

function drawRoad() {
  if (!boardwalkArt || boardwalkArt.width !== canvas.width || boardwalkArt.height !== canvas.height) {
    boardwalkArt = document.createElement("canvas");
    boardwalkArt.width = canvas.width;
    boardwalkArt.height = canvas.height;
    paintBoardwalk(boardwalkArt.getContext("2d"), canvas.width, canvas.height);
  }
  ctx.drawImage(boardwalkArt, 0, 0);
  ctx.save();
  // Inset the moving texture inside the cached, stationary rails.
  deck(ctx, canvas.width, canvas.height, 5);
  ctx.clip();
  if (reducedMotion.matches) ctx.globalAlpha = 0.35;
  for (const { y, grain } of planks) {
    const depth = y / canvas.height;
    ctx.fillStyle = "#79583f6b";
    ctx.fillRect(0, y, canvas.width, 1 + depth);
    ctx.fillStyle = "#fff5d35e";
    ctx.fillRect(0, y + 2, canvas.width, 1);
    if (!reducedMotion.matches) {
      const edge = far + (near - far) * depth;
      const start = edge + ((grain * 137) % canvas.width) * (1 - 2 * edge / canvas.width);
      ctx.fillStyle = "#936a4d42";
      ctx.fillRect(start, y + 5, 38 + depth * 40, 1);
    }
  }
  ctx.restore();
}

function deck(art, width, height, inset) {
  art.beginPath();
  art.moveTo(far + inset, 0);
  art.lineTo(width - far - inset, 0);
  art.lineTo(width - near - inset, height);
  art.lineTo(near + inset, height);
  art.closePath();
}

function paintBoardwalk(art, width, height) {
  const water = art.createLinearGradient(0, 0, 0, height);
  water.addColorStop(0, "#196e91");
  water.addColorStop(.55, "#2399a8");
  water.addColorStop(1, "#48bbad");
  art.fillStyle = water;
  art.fillRect(0, 0, width, height);
  art.strokeStyle = "#c4f2df66";
  art.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = 27 + row * 46;
    for (let col = 0; col < 9; col++) {
      const x = col * 103 + (row % 2) * 23;
      art.beginPath();
      art.moveTo(x, y);
      art.quadraticCurveTo(x + 15, y - 8, x + 38, y - 2);
      art.stroke();
    }
  }

  deck(art, width, height, -14);
  art.fillStyle = "#a6e1c7";
  art.fill();
  deck(art, width, height, 0);
  art.fillStyle = "#e9be87";
  art.fill();
  art.save();
  art.clip();
  const grain = art.createLinearGradient(0, 0, 0, height);
  grain.addColorStop(0, "#d2a47a");
  grain.addColorStop(1, "#f4d09a");
  art.fillStyle = grain;
  art.fillRect(0, 0, width, height);
  art.restore();
  for (const [top, bottom] of [[far, near], [width - far, width - near]]) {
    art.beginPath();
    art.moveTo(top, 0);
    art.lineTo(bottom, height);
    art.strokeStyle = "#936649";
    art.lineWidth = 9;
    art.stroke();
    art.strokeStyle = "#ffe6b6";
    art.lineWidth = 3;
    art.stroke();
  }
}

// --- MAIN LOOP ---
function gameLoop(ts) {
  if (gameOver) {
    drawGameOver();
    return;
  }
  // Cap physics at 60 Hz, without catch-up bursts after a suspended tab.
  if (lastTick !== undefined && ts - lastTick < STEP_MS - 0.01) {
    requestAnimationFrame(gameLoop);
    return;
  }
  lastTick = lastTick === undefined ? ts : Math.max(ts - STEP_MS + 0.01, lastTick + STEP_MS);
  if (!drivingFrames) driveProof?.begin(['drive']);
  driveProof?.frame(1, car.lane);
  const before = passes;
  drivingFrames++;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoad();
  drawBackgroundDecor();
  drawCar();
  drawObstacles();
  drawPowerups();
  drawScore();
  drawPowerupBar();
  drawFloatingTexts();
  updateLevel();

  if (drivingFrames - spawnTimer >= trafficDifficulty().spacing) {
    spawnObstacle();
    spawnTimer = drivingFrames;
  }
  if (drivingFrames - toothTimer >= 240) {
    spawnTooth();
    toothTimer = drivingFrames;
  }

  spawnBackgroundDecor();
  updateBackgroundDecor();
  advanceBoardwalk();
  updateObstacles();
  updatePowerups();
  updateFloatingTexts();

  for (const o of obstacles) {
    if (hitsBuggy(o)) {
      gameOver = true;
      if (!car.promptedInitials) {
        const lowestTopScore =
          highScores.length < 5 ? 0 : highScores[highScores.length - 1].score;
        if (score > lowestTopScore) {
          const finalScore = score;
          setTimeout(() => submitScore(finalScore), 100);
        }
        car.promptedInitials = true;
      }
    }
  }
  if (gameOver) driveProof?.retry();
  if (driveProof && !gameOver && before !== passes) {
    for (const [i, target] of [10,25,50].entries()) {
      if (before < target && passes >= target) driveProof.claim(i+1);
    }
  }
  requestAnimationFrame(gameLoop);
}
function resetGame() {
  passes = 0;
  planks = initialPlanks();
  obstacles = [];
  powerups = [];
  beachDecor = [];
  vendorDecor = [];
  floatingTexts = [];
  lastTick = undefined;
  drivingFrames = 0;
  level = 1;
  spawnTimer = 0;
  toothTimer = spawnTimer;
  lastUpgradeLevel = 1;
  upgradeAnimationTimer = 0;
  car.lane = 1;
  score = 0;
  toothCount = 0;
  gameOver = false;
  resetBtn.visible = false;
  car.promptedInitials = false;
  requestAnimationFrame(gameLoop);
}

// --- Leaderboard ---
function submitScore(finalScore) {
  const initials = prompt(
    "You made the high score! Enter your initials (3 letters):"
  );
  if (!initials) return;

  const cleanInitials = initials.trim().toUpperCase().slice(0, 3);
  if (!/^[A-Z]{1,3}$/.test(cleanInitials) || !Number.isSafeInteger(finalScore) || finalScore < 0) return;
  highScores.push({ initials: cleanInitials, score: finalScore });
  highScores.sort((a, b) => b.score - a.score);
  highScores = highScores.slice(0, 5); // Keep only top 5

  try {
    localStorage.setItem(highScoresKey, JSON.stringify(highScores));
  } catch (_) { /* Keep the in-memory leaderboard when storage is unavailable. */ }
  updateScoreDropdown();
}
function updateScoreDropdown() {
  const list = document.getElementById("highScoresList");
  if (!list) return;
  list.innerHTML = "";

  highScores.forEach(({ initials, score }) => {
    const li = document.createElement("li");
    li.textContent = `${initials} - ${score}`;
    list.appendChild(li);
  });
}

// --- INPUT ---
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") car.moveLeft();
  if (e.key === "ArrowRight") car.moveRight();
});
document.getElementById("leftBtn").addEventListener("click", () => car.moveLeft());
document.getElementById("rightBtn").addEventListener("click", () => car.moveRight());
document.addEventListener("keydown", (e) => {
  if (resetBtn.visible && e.key === "Enter") {
    resetGame();
  }
});

canvas.addEventListener("click", (e) => {
  if (!resetBtn.visible) return;
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left - canvas.clientLeft) * canvas.width / canvas.clientWidth;
  const my = (e.clientY - rect.top - canvas.clientTop) * canvas.height / canvas.clientHeight;

  if (
    mx >= resetBtn.x &&
    mx <= resetBtn.x + resetBtn.width &&
    my >= resetBtn.y &&
    my <= resetBtn.y + resetBtn.height
  ) {
    resetGame();
  }
});
function updateScoreDropdown() {
  const list = document.getElementById("highScoresList");
  if (!list) return;

  list.innerHTML = "";
  highScores.forEach(({ initials, score }) => {
    const li = document.createElement("li");
    li.textContent = `${initials} - ${score}`;
    list.appendChild(li);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  let touchStartX = null;

  canvas.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  });

  canvas.addEventListener("touchend", (e) => {
    if (touchStartX === null) return;
    const deltaX = e.changedTouches[0].screenX - touchStartX;

    if (deltaX > 40) car.moveRight();
    else if (deltaX < -40) car.moveLeft();

    touchStartX = null;
  });
  updateScoreDropdown();
});

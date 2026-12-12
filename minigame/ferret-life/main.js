// main.js
import { TILE_SIZE, TILE } from "./maps.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const goal = { apple: 10, yarn: 5, coin: 5 };
const goalDiv = document.getElementById("levelGoal");
let roomStartStash = { apple: 0, yarn: 0, coin: 0 };
let chapterComplete = false;

function roomCollected(item) {
  return Math.max(0, globalStash[item] - roomStartStash[item]);
}
function roomGoalMet() {
  return Object.keys(goal).every(item => roomCollected(item) >= goal[item]);
}
function updateLevelSummary() {
  if (!goalDiv) return;
  const finalRoom = currentLevelIndex === LEVELS.length - 1;
  if (chapterComplete) {
    goalDiv.innerHTML = `
      <strong>🏆 Chapter 1 complete!</strong><br/>
      You explored the Living Room and Dining Room.<br/>
      <strong>Banked:</strong> 🍎 ${globalStash.apple} · 🧶 ${globalStash.yarn} · 🪙 ${globalStash.coin}<br/>
      <button type="button" id="ferretReplay">Replay Chapter</button>
      <button type="button" id="ferretExplore">Continue Exploring</button>
      <p>Kitchen is planned for a future chapter.</p>`;
    goalDiv.querySelector("#ferretReplay").addEventListener("click", replayChapter);
    goalDiv.querySelector("#ferretExplore").addEventListener("click", () => {
      closeUpgradePanel();
      showActionMessage("🐾 Keep exploring! Your completed chapter is saved.");
    });
    return;
  }
  goalDiv.innerHTML = `
    <strong>${LEVELS[currentLevelIndex].name}</strong><br/>
    Collect and deposit in this room: 🍎 ${goal.apple}, 🧶 ${goal.yarn}, 🪙 ${goal.coin}<br/>
    <strong>This room:</strong> 🍎 ${roomCollected("apple")}/${goal.apple} ·
    🧶 ${roomCollected("yarn")}/${goal.yarn} ·
    🪙 ${roomCollected("coin")}/${goal.coin}<br/>
    <button type="button" id="ferretAdvance" ${roomGoalMet() ? "" : "disabled"}>
      ${finalRoom ? "Finish Chapter 1" : "Move to Dining Room"}
    </button>`;
  goalDiv.querySelector("#ferretAdvance").addEventListener("click", () => {
    if (!roomGoalMet() || chapterComplete) return;
    if (finalRoom) {
      chapterComplete = true;
      saveFerretProgress();
      updateLevelSummary();
      openUpgradePanel();
      showActionMessage("🏆 Chapter 1 complete!");
    } else {
      roomStartStash = { ...globalStash };
      gotoLevel(currentLevelIndex + 1);
      saveFerretProgress();
      showActionMessage("➡️ Dining Room unlocked!");
    }
  });
}
function replayChapter() {
  chapterComplete = false;
  roomStartStash = { apple: 0, yarn: 0, coin: 0 };
  for (const item of Object.keys(globalStash)) globalStash[item] = 0;
  upgradeState.speed = 0;
  upgradeState.capacity = 1;
  player.speed = 1;
  player.capacity = 1;
  player.inventory = [];
  gotoLevel(0);
  saveFerretProgress();
  renderUpgradeOptions();
  updateInventoryDisplay();
  showActionMessage("🐾 New chapter started!");
}

let levelName;

// Import levels
import { LEVELS } from "./levels.js";
let currentLevelIndex = 0;
let currentRoom = LEVELS[currentLevelIndex].room;
let solidRects = [];
function rebuildSolids() {
  solidRects = [];

  // Walls
  for (let y = 0; y < currentRoom.height; y++) {
    for (let x = 0; x < currentRoom.width; x++) {
      if (currentRoom.tiles[y][x] === TILE.WALL) {
        solidRects.push({
          x: x * TILE_SIZE,
          y: y * TILE_SIZE,
          w: TILE_SIZE,
          h: TILE_SIZE,
        });
      }
    }
  }

  // Decorations block movement too
  (currentRoom.decorations || []).forEach((d) => {
    solidRects.push({
      x: d.x * TILE_SIZE,
      y: d.y * TILE_SIZE,
      w: TILE_SIZE,
      h: TILE_SIZE,
    });
  });
}
rebuildSolids();

let justPressedEnter = false;
let itemTimer = 0;
const ITEM_SPAWN_INTERVAL = 750;
const MAX_ITEMS = 10;

// Load all three ferret sprites
const ferretSprites = {
  bandit: new Image(),
  sticky: new Image(),
  thief: new Image(),
};

function loadRoomSprite(image, source) {
  image.onerror = () => {
    image.onerror = null;
    image.src = source;
  };
  image.src = source.replace(/\.png$/, ".webp");
}

loadRoomSprite(ferretSprites.bandit, "./assets/bandit.png");
loadRoomSprite(ferretSprites.sticky, "./assets/sticky.png");
loadRoomSprite(ferretSprites.thief, "./assets/thief.png");

let selectedFerret = "thief"; // or "bandit", or "sticky"

function logAction(msg) {
  showActionMessage(msg);
}

let wasInCage = false;

function updateInventoryDisplay() {
  const display = document.getElementById("inventoryDisplay");
  display.innerHTML =
    "<div class='backpack-title'>🎒 Backpack</div>" +
    (player.inventory.length
      ? player.inventory
          .map(
            (item) =>
              `<span class="backpack-icon">${itemTypes[item].label}</span>`
          )
          .join("")
      : "<div class='backpack-empty'>Empty</div>");
}

// Load decor
const decorSprites = {
  chair: new Image(),
  loveseat: new Image(),
  plant: new Image(),
  plant2: new Image(),
  sofa: new Image(),
  sofachair: new Image(),
  table: new Image(),
};

loadRoomSprite(decorSprites.chair, "./assets/decor-chair.png");
loadRoomSprite(decorSprites.loveseat, "./assets/decor-loveseat.png");
loadRoomSprite(decorSprites.plant, "./assets/decor-plant.png");
loadRoomSprite(decorSprites.plant2, "./assets/decor-plant2.png");
loadRoomSprite(decorSprites.sofa, "./assets/decor-sofa.png");
loadRoomSprite(decorSprites.sofachair, "./assets/decor-sofachair.png");
loadRoomSprite(decorSprites.table, "./assets/decor-table.png");

// --- Basic State ---

const itemTypes = {
  apple: { color: "#e74c3c", label: "🍎" },
  yarn: { color: "#9b59b6", label: "🧶" },
  coin: { color: "#f1c40f", label: "🪙" },
};

// Sample items placed in the room
let collectibles = [
  { x: TILE_SIZE * 4, y: TILE_SIZE * 2, type: "apple" },
  { x: TILE_SIZE * 6, y: TILE_SIZE * 4, type: "yarn" },
  { x: TILE_SIZE * 8, y: TILE_SIZE * 3, type: "coin" },
];

const player = {
  x: TILE_SIZE * 2,
  y: TILE_SIZE * 2,
  w: 48,
  h: 48,
  speed: 1,
  color: "#8B4513",
  inventory: [],
  capacity: 1,
  angle: 0,
};

const globalStash = {
  apple: 0,
  yarn: 0,
  coin: 0,
};

const upgradeState = {
  speed: 0,
  capacity: 1,
};

const FERRET_SAVE_KEY="retro-ferret-life-checkpoint-v1";
function saveFerretProgress(){
  try{localStorage.setItem(FERRET_SAVE_KEY,JSON.stringify({version:1,room:currentLevelIndex,stash:{...globalStash},speed:upgradeState.speed,capacity:upgradeState.capacity,roomStartStash:{...roomStartStash},chapterComplete}));}catch{}
}
function restoreFerretProgress(){
  try{
    const c=JSON.parse(localStorage.getItem(FERRET_SAVE_KEY)||"null");
    const bounded=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000;
    if(!c||c.version!==1||!Number.isInteger(c.room)||c.room<0||c.room>=LEVELS.length||!c.stash||!["apple","yarn","coin"].every(k=>bounded(c.stash[k]))||!Number.isInteger(c.speed)||c.speed<0||c.speed>3||!bounded(c.capacity)||c.capacity<1)return;
    for(const k of ["apple","yarn","coin"])globalStash[k]=c.stash[k];
    upgradeState.speed=c.speed;upgradeState.capacity=c.capacity;
    player.speed=1+c.speed*.5;player.capacity=c.capacity;
    const start = c.roomStartStash;
    const hasRoomBaseline = start && ["apple","yarn","coin"].every(k=>bounded(start[k]) && start[k]<=c.stash[k]);
    // Legacy Living Room saves have no previous room deposits. Later rooms have only cumulative totals.
    roomStartStash = hasRoomBaseline ? {...start} : c.room === 0 ? {apple:0,yarn:0,coin:0} : {...globalStash};
    chapterComplete = c.chapterComplete === true && c.room === LEVELS.length - 1;
    currentLevelIndex=c.room;currentRoom=LEVELS[c.room].room;
    collectibles=[];rebuildSolids();
  }catch{}
}
const keys = {};
const touchDirections = new Map();
const moving = (direction, key) => keys[direction] || keys[key] || [...touchDirections.values()].includes(direction);
// run once during init
function setupControls() {
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();

    // Open/close with E or U
    if (k === "e" || k === "u") {
      // optional gating by cage:
      // if (!isInCage(player)) return;
      depositInventory();
      toggleUpgradePanel();
    }

    // Space = close if open, or open-if-in-cage
    if (e.key === " ") {
      e.preventDefault();
      if (upgradePanelOpen) {
        closeUpgradePanel();
      } else if (isInCage(player)) {
        depositInventory();
        openUpgradePanel();
      }
    }

    // movement flags
    if (!keys[e.key]) keys[e.key] = true;
  });

  window.addEventListener("keyup", (e) => {
    delete keys[e.key];
    if (e.key === " ") justPressedEnter = false;
  });

  document.getElementById("upgradeHeader").addEventListener("click", () => {
    depositInventory();
    toggleUpgradePanel();
  });
  for (const button of document.querySelectorAll("[data-move]")) {
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      button.setPointerCapture(event.pointerId);
      touchDirections.set(event.pointerId, button.dataset.move);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(type, event => touchDirections.delete(event.pointerId));
    }
  }
  window.addEventListener("blur", () => {
    touchDirections.clear();
    for (const key of Object.keys(keys)) delete keys[key];
  });
}

// --- Utility ---
function rectsOverlap(a, b) {
  return !(
    a.x + a.w <= b.x ||
    a.x >= b.x + b.w ||
    a.y + a.h <= b.y ||
    a.y >= b.y + b.h
  );
}

function getTileAtPixel(px, py) {
  const tx = Math.floor(px / TILE_SIZE);
  const ty = Math.floor(py / TILE_SIZE);
  if (tx < 0 || ty < 0 || tx >= currentRoom.width || ty >= currentRoom.height)
    return TILE.WALL; // treat out-of-bounds as wall
  return currentRoom.tiles[ty][tx];
}

function willCollide(nx, ny, w, h) {
  // Out of bounds = solid
  if (
    nx < 0 ||
    ny < 0 ||
    nx + w > currentRoom.width * TILE_SIZE ||
    ny + h > currentRoom.height * TILE_SIZE
  )
    return true;

  const rect = { x: nx, y: ny, w, h };
  for (const s of solidRects) {
    if (rectsOverlap(rect, s)) return true;
  }
  return false;
}

// --- Action Pop ---
export function showActionMessage(text) {
  const message = document.createElement("div");
  message.className = "action-popup";
  message.textContent = text;

  const feed = document.getElementById("actionFeed");
  feed.appendChild(message);

  // remove after CSS animation ends (fallback timeout just in case)
  const cleanup = () => message.remove();
  message.addEventListener("animationend", cleanup, { once: true });
  setTimeout(cleanup, 5000);
}

function gotoLevel(idx) {
  currentLevelIndex = idx;
  currentRoom = LEVELS[currentLevelIndex].room;

  // Reset player position; keep your stash so progress carries over
  player.x = TILE_SIZE * 2;
  player.y = TILE_SIZE * 2;

  // Clear world items and rebuild solids for the new room
  collectibles = [];
  rebuildSolids();

  // Make sure UI reflects the new room
  drawHUD();
  updateLevelSummary();
}

// --- Upgrade Panel ---
let upgradePanelOpen = false;

function openUpgradePanel() {
  upgradePanelOpen = true;
  document.getElementById("upgradeHeader").setAttribute("aria-expanded", "true");
  const panel = document.getElementById("upgradePanel");
  panel.style.display = "grid";
  renderUpgradeOptions();
  drawHUD();
}

function closeUpgradePanel() {
  upgradePanelOpen = false;
  document.getElementById("upgradeHeader").setAttribute("aria-expanded", "false");
  document.getElementById("upgradePanel").style.display = "none";
}

window.addEventListener("DOMContentLoaded", () => {
  document.getElementById("upgradePanel").style.display = "none"; // start hidden
  drawHUD();
  gameLoop();
  updateInventoryDisplay();
  renderUpgradeOptions();
});

function toggleUpgradePanel() {
  if (upgradePanelOpen) closeUpgradePanel();
  else openUpgradePanel();
}

function renderUpgradeOptions() {
  const upgradesEl = document.getElementById("upgradesGroup");
  const powerupsEl = document.getElementById("powerupsGroup");
  if (!upgradesEl || !powerupsEl) return;

  // reset column headers
  upgradesEl.innerHTML = `<h3>💡 Upgrades</h3>`;
  powerupsEl.innerHTML = `<h3>🎧 Powerups</h3>`;

  // --- costs & checks
  const speedCost = [3, 6, 10][upgradeState.speed]; // undefined when maxed
  const canUpgradeSpeed =
    Number.isFinite(speedCost) && globalStash.apple >= speedCost;

  const capCost = 2;
  const canUpgradeCap = globalStash.coin >= capCost;

  const magnetCost = { yarn: 10, coin: 5 };
  const canMagnet =
    globalStash.yarn >= magnetCost.yarn && globalStash.coin >= magnetCost.coin;

  // helpers
  const makeDiv = (html) => {
    const d = document.createElement("div");
    d.className = "upgrade-option";
    d.innerHTML = html;
    return d;
  };
  const makeBtn = (label, disabled, onClick) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.disabled = !!disabled;
    if (!disabled) {
      b.classList.add("highlight");
      b.addEventListener("click", onClick);
    }
    return b;
  };

  // --- column 2: Upgrades
  const speedText = Number.isFinite(speedCost)
    ? `⚡ Speed Lv. ${upgradeState.speed} → ${
        upgradeState.speed + 1
      } (Need ${speedCost} 🍎)`
    : `⚡ Speed (Maxed)`;
  const speedDiv = makeDiv(speedText);
  speedDiv.append(
    makeBtn("Upgrade", !canUpgradeSpeed, () => {
      upgradeSpeed();
      renderUpgradeOptions();
      updateLevelSummary();
      drawHUD();
    })
  );

  const capDiv = makeDiv(
    `📦 Capacity: ${player.capacity} → ${
      player.capacity + 1
    } (Need ${capCost} 🪙)`
  );
  capDiv.append(
    makeBtn("Upgrade", !canUpgradeCap, () => {
      upgradeCapacity();
      renderUpgradeOptions();
      updateLevelSummary();
      drawHUD();
    })
  );

  upgradesEl.append(speedDiv, capDiv);

  // --- column 3: Powerups
  const magnetDiv = makeDiv(
    `🧲 Magnet Boost (Pulls items for 30s)<br/>Requires ${magnetCost.yarn} 🧶 and ${magnetCost.coin} 🪙`
  );
  magnetDiv.append(
    makeBtn("Craft & Activate", !canMagnet, () => {
      activateMagnetBoost();
      renderUpgradeOptions();
      updateLevelSummary();
      drawHUD();
    })
  );

  powerupsEl.append(magnetDiv);
}

function upgradeSpeed() {
  const cost = [3, 6, 10][upgradeState.speed];
  if (globalStash.apple >= cost) {
    globalStash.apple -= cost;
    upgradeState.speed++;
    player.speed += 0.5;
    saveFerretProgress();
    renderUpgradeOptions();
    drawHUD();
  }
}

let magnetBoostActive = false;
let magnetBoostTimer = 0;
let magnetCooldown = 0;

const MAGNET_BOOST_DURATION = 60 * 3; // ~3 seconds at 60fps

function activateMagnetBoost() {
  if (magnetBoostActive || magnetCooldown > 0) return;

  globalStash.yarn -= 10;
  globalStash.coin -= 5;
  saveFerretProgress();
  magnetBoostActive = true;
  magnetBoostTimer = MAGNET_BOOST_DURATION;
  magnetCooldown = 600; // 10 seconds cooldown
  setTimeout(() => {
    magnetCooldown = 0; // reset cooldown after 10 seconds
  }, 10000);
  console.log("🧲 Magnet Boost activated!");
}

function upgradeCapacity() {
  const cost = 2;
  if (globalStash.coin >= cost) {
    globalStash.coin -= cost;
    upgradeState.capacity++;
    player.capacity++;
    saveFerretProgress();
    renderUpgradeOptions();
    drawHUD();
  }
}

// ---- expose upgrade handlers for inline onclicks (module scope fix) ----
window.upgradeSpeed = upgradeSpeed;
window.upgradeCapacity = upgradeCapacity;
window.activateMagnetBoost = activateMagnetBoost;
window.closeUpgradePanel = closeUpgradePanel;

// --- Cage logic ---
function isInCage(p) {
  const cage = currentRoom.cageRect;
  const playerRect = { x: p.x, y: p.y, w: p.w, h: p.h };
  return rectsOverlap(playerRect, cage);
}

function depositInventory() {
  if (player.inventory.length > 0) {
    for (const item of player.inventory) {
      if (globalStash[item] !== undefined) {
        globalStash[item]++;
      }
    }
    console.log("Deposited:", player.inventory);
    logAction(`Deposited: ${player.inventory.join(", ")}`);
    player.inventory = [];
    saveFerretProgress();
    updateInventoryDisplay();
    updateLevelSummary();
    renderUpgradeOptions();
    drawHUD();
  } else {
    console.log("Backpack empty.");
  }
}

// --- Update / Draw ---
function spawnRandomItem() {
  const types = ["apple", "yarn", "coin"];
  const type = types[Math.floor(Math.random() * types.length)];

  let valid = false;
  let x, y;
  let attempts = 0;

  while (!valid && attempts < 50) {
    x = Math.floor(Math.random() * currentRoom.width) * TILE_SIZE;
    y = Math.floor(Math.random() * currentRoom.height) * TILE_SIZE;

    const tile = getTileAtPixel(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
    const cage = currentRoom.cageRect;

    const notInCage =
      x < cage.x - TILE_SIZE ||
      x > cage.x + cage.w ||
      y < cage.y - TILE_SIZE ||
      y > cage.y + cage.h;

    if (tile === TILE.FLOOR && notInCage) {
      valid = true;
    }

    attempts++;
  }

  if (valid) {
    collectibles.push({ x, y, type });
  }
}

function update() {
  let vx = 0,
    vy = 0;
  if (moving("ArrowUp", "w")) vy = -player.speed;
  if (moving("ArrowDown", "s")) vy = player.speed;
  if (moving("ArrowLeft", "a")) vx = -player.speed;
  if (moving("ArrowRight", "d")) vx = player.speed;

  const nx = player.x + vx;
  const ny = player.y + vy;

  if (vx !== 0 || vy !== 0) {
    player.angle = Math.atan2(vy, vx); // -PI..PI
  }

  if (!willCollide(nx, ny, player.w, player.h)) {
    player.x = nx;
    player.y = ny;
  } else {
    // simple axis separation
    if (!willCollide(player.x + vx, player.y, player.w, player.h))
      player.x += vx;
    if (!willCollide(player.x, player.y + vy, player.w, player.h))
      player.y += vy;
  }

  if (magnetBoostActive && magnetBoostTimer > 0) {
    magnetBoostTimer--;

    collectibles.forEach((item) => {
      const dx = player.x - item.x;
      const dy = player.y - item.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 150 && player.inventory.length < player.capacity) {
        // Normalize vector
        const pullSpeed = 2;
        const nx = dx / dist;
        const ny = dy / dist;

        item.x += nx * pullSpeed;
        item.y += ny * pullSpeed;
      }
    });
    if (magnetCooldown > 0) {
      magnetCooldown--;
    }

    if (magnetBoostTimer <= 0) {
      magnetBoostActive = false;
      console.log("🧲 Magnet Boost ended.");
    }
  }

  // Check for nearby items
  collectibles = collectibles.filter((item) => {
    const dist = Math.hypot(player.x - item.x, player.y - item.y);
    if (dist < 32 && player.inventory.length < player.capacity) {
      player.inventory.push(item.type);
      logAction(`Picked up: ${item.type}`);
      updateInventoryDisplay();

      return false; // remove from world
    }
    return true; // keep in world
  });
  itemTimer++;
  if (itemTimer >= ITEM_SPAWN_INTERVAL && collectibles.length < MAX_ITEMS) {
    itemTimer = 0;
    spawnRandomItem();
  }
  // --- Auto deposit when entering cage ---
  const nowInCage = isInCage(player);
  if (nowInCage && !wasInCage) {
    depositInventory();
  }
  // Update wasInCage state
  wasInCage = nowInCage;
}

let floorArt;
let paintedRoom;
function drawTiles() {
  if (paintedRoom !== currentRoom || !floorArt || floorArt.width !== canvas.width || floorArt.height !== canvas.height) {
    floorArt = document.createElement("canvas");
    floorArt.width = canvas.width;
    floorArt.height = canvas.height;
    const art = floorArt.getContext("2d");
    const dining = currentLevelIndex > 0;
    for (let y = 0; y < currentRoom.height; y++) {
      for (let x = 0; x < currentRoom.width; x++) {
        const tile = currentRoom.tiles[y][x];
        const px = x * TILE_SIZE, py = y * TILE_SIZE;
        if (tile === TILE.WALL) {
          art.fillStyle = dining ? "#5c564e" : "#73523d";
          art.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          art.fillStyle = dining ? "#8a8273" : "#ae8260";
          art.fillRect(px, py, TILE_SIZE, 7);
        } else if (tile === TILE.CAGE) {
          art.fillStyle = (x+y)%2 ? "#bce4dc" : "#add9d1";
          art.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        } else {
          art.fillStyle = dining ? ((x+y)%2 ? "#e6bc91" : "#ebc8a2") : (y%2 ? "#eed1a5" : "#f3dcb7");
          art.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          art.fillStyle = dining ? "#ab79534d" : "#b4895b53";
          art.fillRect(px, py + TILE_SIZE - 1, TILE_SIZE, 1);
          if (dining || (x+y)%3 === 0) art.fillRect(px, py, 1, TILE_SIZE);
        }
      }
    }
    const cage = currentRoom.cageRect;
    art.strokeStyle = "#286559";
    art.lineWidth = 4;
    art.strokeRect(cage.x, cage.y, cage.w, cage.h);
    art.strokeStyle = "#eef4ce";
    art.lineWidth = 1;
    art.strokeRect(cage.x+4, cage.y+4, cage.w-8, cage.h-8);
    paintedRoom = currentRoom;
  }
  ctx.drawImage(floorArt, 0, 0);
}

function drawDecorations() {
  if (!currentRoom.decorations) return;

  for (const deco of currentRoom.decorations) {
    const img = decorSprites[deco.sprite];
    const px = deco.x * TILE_SIZE;
    const py = deco.y * TILE_SIZE;

    if (img.complete && img.width) {
      ctx.drawImage(img, px, py, TILE_SIZE, TILE_SIZE);
    }
  }
}

function drawItems() {
  for (const item of collectibles) {
    const def = itemTypes[item.type];
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(item.x + 16, item.y + 16, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.font = "14px sans-serif";
    ctx.fillText(def.label, item.x + 6, item.y + 24);
  }
}

function drawItemPads() {
  ctx.save();
  for (const item of collectibles) {
    ctx.beginPath();
    ctx.ellipse(item.x + 16, item.y + 18, 12, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#fff7db";
    ctx.strokeStyle = "#694632";
    ctx.lineWidth = 1.3;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer() {
  const img = ferretSprites[selectedFerret];
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + player.h * .22, player.w * .43, player.h * .28, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#573b3650";
  ctx.fill();
  ctx.translate(cx, cy);

  // If your sprite’s “default” is facing **up**, use +Math.PI/2 or tweak until it looks right.
  ctx.rotate(player.angle + Math.PI / 2);

  if (img.complete && img.width) {
    ctx.drawImage(img, -player.w / 2, -player.h / 2, player.w, player.h);
  } else {
    ctx.fillStyle = player.color;
    ctx.fillRect(-player.w / 2, -player.h / 2, player.w, player.h);
  }

  ctx.restore();
}

function drawHUD() {
  const cage = currentRoom.cageRect;

  // --- draw the mini-HUD INSIDE the cage ---
  ctx.save(); // keep canvas state clean

  // anchor inside the cage, centered
  const lineHeight = 18;
  const startX = Math.floor(cage.x + cage.w / 2); // center of cage
  const startY = Math.floor(cage.y + 8); // a bit down from top

  ctx.fillStyle = "#163e34";
  ctx.font = "16px Segoe UI";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  const lines = [
    `🧺 ${player.inventory.length}/${player.capacity}`,
    `🍎 ${globalStash.apple}`,
    `🧶 ${globalStash.yarn}`,
    `🪙 ${globalStash.coin}`,
    `⚡ ${upgradeState.speed}`,
  ];

  lines.forEach((line, i) => {
    ctx.fillText(line, startX, startY + i * lineHeight);
  });

  // bottom hint INSIDE the cage
  if (isInCage(player)) {
    ctx.fillStyle = "#1a544b";
    ctx.font = "bold 12px Segoe UI";
    ctx.fillText("Stash · Space to upgrade", startX, cage.y + cage.h - 18);
  }

  ctx.restore(); // <-- restores textAlign/textBaseline/etc.

  // --- DOM HUD bits (unchanged) ---
  const levelName = document.getElementById("levelName");
  if (levelName) {
    levelName.textContent = LEVELS[currentLevelIndex].name;
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawTiles();
  drawDecorations();
  drawItemPads();
  drawItems();
  drawPlayer();
  drawHUD();
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

window.addEventListener("DOMContentLoaded", () => {
  restoreFerretProgress();
  setupControls(); // <-- make sure this runs once
  renderUpgradeOptions(); // build buttons before any clicks
  updateInventoryDisplay();
  updateLevelSummary();
  drawHUD();
  gameLoop();
});

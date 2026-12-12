// main.js
import { TILE_SIZE, TILE } from "./maps.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const goal = { apple: 10, yarn: 5, coin: 5 };
const goalDiv = document.getElementById("levelGoal");
const treasureTypes = Object.keys(goal);
const emptyDeposits = () => ({ apple: 0, yarn: 0, coin: 0 });
let roomDeposits = [];
let chapterComplete = false;

function roomCollected(item) {
  return roomDeposits[currentLevelIndex][item];
}
function roomGoalMet() {
  return treasureTypes.every(item => roomCollected(item) >= goal[item]);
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
      gotoLevel(currentLevelIndex + 1);
      saveFerretProgress();
      showActionMessage("➡️ Dining Room unlocked!");
    }
  });
}
function replayChapter() {
  chapterComplete = false;
  roomDeposits = LEVELS.map(emptyDeposits);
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



// Import levels
import { LEVELS } from "./levels.js";
roomDeposits = LEVELS.map(emptyDeposits);
let currentLevelIndex = 0;
let currentRoom = LEVELS[currentLevelIndex].room;
let solidRects = [];
let spawnSites;
function rebuildSolids() {
  spawnSites = undefined;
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
  display.textContent =
    `🎒 ${player.inventory.length} / ${player.capacity} carried ` +
    player.inventory.map(type => itemTypes[type].label).join(" ");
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
function saveFerretProgress() {
  try {
    localStorage.setItem(FERRET_SAVE_KEY, JSON.stringify({
      version: 2, room: currentLevelIndex, stash: globalStash,
      speed: upgradeState.speed, capacity: upgradeState.capacity,
      roomDeposits, chapterComplete,
    }));
  } catch {}
}

function restoreFerretProgress() {
  try {
    const save = JSON.parse(localStorage.getItem(FERRET_SAVE_KEY) || "null");
    const count = value => Number.isSafeInteger(value) && value >= 0;
    const validCounts = value => value && treasureTypes.every(item => count(value[item]));
    if (!save || ![1, 2].includes(save.version) ||
        !Number.isInteger(save.room) || !LEVELS[save.room] || !validCounts(save.stash) ||
        !count(save.speed) || save.speed > 3 || !count(save.capacity) || save.capacity < 1) return;

    const finished = save.chapterComplete === true && save.room === LEVELS.length - 1;
    let deposits;
    if (save.version === 2) {
      if (!Array.isArray(save.roomDeposits) || save.roomDeposits.length !== LEVELS.length ||
          !save.roomDeposits.every(validCounts)) return;
      deposits = save.roomDeposits;
    } else {
      deposits = LEVELS.map((_, room) => room < save.room || finished ? { ...goal } : emptyDeposits());
      // Old checkpoints could only preserve a net stash difference. A trade
      // made before migration can make some historical deposits unknowable.
      for (const item of treasureTypes) {
        const baseline = save.roomStartStash?.[item];
        const earned = count(baseline) ? Math.max(0, save.stash[item] - baseline)
          : save.room === 0 ? save.stash[item] : 0;
        deposits[save.room][item] = Math.max(deposits[save.room][item], earned);
      }
    }

    for (const item of treasureTypes) globalStash[item] = save.stash[item];
    roomDeposits = deposits;
    chapterComplete = finished;
    upgradeState.speed = save.speed;
    upgradeState.capacity = save.capacity;
    player.speed = 1 + save.speed * 0.5;
    player.capacity = save.capacity;
    currentLevelIndex = save.room;
    currentRoom = LEVELS[save.room].room;
    collectibles = [];
    rebuildSolids();
    if (save.version === 1) saveFerretProgress();
  } catch {}
}
const keys = {};
const touchDirections = new Map();
const moving = (direction, key) => keys[direction] || keys[key] || [...touchDirections.values()].includes(direction);
// run once during init
let route = [];
let gesture = null;

function stopBoardMovement() {
  route = [];
  gesture = null;
}

function boardPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(canvas.width - player.w,
      Math.round((event.clientX - rect.left) * canvas.width / rect.width - player.w / 2))),
    y: Math.max(0, Math.min(canvas.height - player.h,
      Math.round((event.clientY - rect.top) * canvas.height / rect.height - player.h / 2))),
  };
}

function clearSweep(a, b) {
  return !willCollide(Math.min(a.x, b.x), Math.min(a.y, b.y),
    player.w + Math.abs(b.x - a.x), player.h + Math.abs(b.y - a.y));
}

function tapRoute(target) {
  // A treasure icon is smaller than the ferret. Its center can put the
  // ferret inside nearby furniture even though the pickup site is clear.
  if (willCollide(target.x, target.y, player.w, player.h)) {
    const item = collectibles.find(item => Math.hypot(
      target.x + player.w / 2 - (item.x + 16),
      target.y + player.h / 2 - (item.y + 16)
    ) <= 16);
    if (!item || willCollide(item.x, item.y, player.w, player.h)) return [];
    target = { x: item.x, y: item.y };
  }
  if (clearSweep(player, target)) return [target];

  // Only search on a blocked tap. Tile origins plus the two exact endpoints
  // cover every passage in these tile-aligned rooms. Check the full body on each edge.
  const axis = (count, start, end) => [...new Set([
    start, end, ...Array.from({ length: count }, (_, i) => i * TILE_SIZE),
  ])].sort((a, b) => a - b);
  const xs = axis(currentRoom.width, player.x, target.x);
  const ys = axis(currentRoom.height, player.y, target.y);
  const queue = [{ x: player.x, y: player.y }];
  const seen = new Set([`${player.x}:${player.y}`]);
  for (const node of queue) {
    const i = xs.indexOf(node.x);
    const j = ys.indexOf(node.y);
    for (const [x, y] of [[xs[i-1], node.y], [xs[i+1], node.y], [node.x, ys[j-1]], [node.x, ys[j+1]]]) {
      if (x === undefined || y === undefined) continue;
      const key = `${x}:${y}`;
      if (seen.has(key) || !clearSweep(node, { x, y })) continue;
      seen.add(key);
      if (x === target.x && y === target.y) {
        const path = [target];
        for (let step = node; step.parent; step = step.parent) path.push(step);
        return path.reverse();
      }
      queue.push({ x, y, parent: node });
    }
  }
  return [];
}

function setupBoardControls() {
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    route = [];
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (gesture?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >= 6) gesture.dragging = true;
    if (gesture.dragging) route = [boardPoint(event)];
  });
  canvas.addEventListener("pointerup", event => {
    if (gesture?.id !== event.pointerId) return;
    route = gesture.dragging ? [] : tapRoute(boardPoint(event));
    gesture = null;
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, event => {
      if (gesture?.id === event.pointerId) stopBoardMovement();
    });
  }
}

function setupControls() {
  setupBoardControls();
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();

    if (e.key === " " && e.target.closest?.("button")) return;
    if (e.key === "Escape" && upgradePanelOpen) {
      closeUpgradePanel();
      document.getElementById("upgradeHeader").focus();
    }
    if (e.key.startsWith("Arrow") || ["w", "a", "s", "d"].includes(k)) {
      e.preventDefault();
      stopBoardMovement();
    }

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
      stopBoardMovement();
      button.setPointerCapture(event.pointerId);
      touchDirections.set(event.pointerId, button.dataset.move);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(type, event => touchDirections.delete(event.pointerId));
    }
  }
  window.addEventListener("blur", () => {
    stopBoardMovement();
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

let messageTimer;
export function showActionMessage(text) {
  const feed = document.getElementById("actionFeed");
  feed.textContent = text;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { feed.textContent = ""; }, 5000);
}

function gotoLevel(idx) {
  stopBoardMovement();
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
  stopBoardMovement();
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
  upgradesEl.innerHTML = `<h3>💡 Equipment</h3>`;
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
  if (magnetBoostActive || magnetCooldown > 0 || globalStash.yarn < 10 || globalStash.coin < 5) return;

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
    updateInventoryDisplay();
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
        roomDeposits[currentLevelIndex][item]++;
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
function reachableSpawnSites() {
  if (spawnSites) return spawnSites;

  // A cardinal edge is walkable only if the entire swept ferret fits.
  // Start from the same tile used when entering or restoring a room.
  const start = { x: TILE_SIZE * 2, y: TILE_SIZE * 2 };
  const reachable = [start];
  const visited = new Set([`${start.x}:${start.y}`]);
  for (const { x, y } of reachable) {
    for (const [dx, dy] of [[0, -TILE_SIZE], [0, TILE_SIZE], [-TILE_SIZE, 0], [TILE_SIZE, 0]]) {
      const next = { x: x + dx, y: y + dy };
      const key = `${next.x}:${next.y}`;
      if (visited.has(key)) continue;
      if (clearSweep({ x, y }, next)) {
        visited.add(key);
        reachable.push(next);
      }
    }
  }
  spawnSites = reachable.filter(site => !isInCage({ ...site, w: player.w, h: player.h }));
  return spawnSites;
}

function spawnRandomItem() {
  const available = reachableSpawnSites().filter(site =>
    !collectibles.some(item => Math.hypot(item.x - site.x, item.y - site.y) < 32));
  if (!available.length) return;
  const type = treasureTypes[Math.floor(Math.random() * treasureTypes.length)];
  const site = available[Math.floor(Math.random() * available.length)];
  collectibles.push({ ...site, type });
}

function update() {
  let vx = 0,
    vy = 0;
  if (moving("ArrowUp", "w")) vy = -player.speed;
  if (moving("ArrowDown", "s")) vy = player.speed;
  if (moving("ArrowLeft", "a")) vx = -player.speed;
  if (moving("ArrowRight", "d")) vx = player.speed;

  if (vx || vy) stopBoardMovement();
  if (route.length) {
    const dx = route[0].x - player.x;
    const dy = route[0].y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= player.speed) {
      vx = dx;
      vy = dy;
      route.shift();
    } else {
      vx = player.speed * dx / distance;
      vy = player.speed * dy / distance;
    }
  }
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

      if (dist > 0 && dist < 150 && player.inventory.length < player.capacity) {
        // Normalize vector
        const pullSpeed = 2;
        const nx = dx / dist;
        const ny = dy / dist;

        const nextX = item.x + nx * pullSpeed;
        const nextY = item.y + ny * pullSpeed;
        if (!willCollide(Math.min(item.x, nextX), Math.min(item.y, nextY),
            player.w + Math.abs(nextX - item.x), player.h + Math.abs(nextY - item.y))) {
          item.x = nextX;
          item.y = nextY;
        }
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
  document.getElementById("levelName").textContent =
    LEVELS[currentLevelIndex].name + (chapterComplete ? " · Chapter 1 complete" : " · Chapter 1");
  document.getElementById("roomProgress").textContent = "Deposited " +
    treasureTypes.map(type => itemTypes[type].label + " " + roomCollected(type) + "/" + goal[type]).join(" · ");
  document.getElementById("stashSummary").textContent = "Stash " +
    treasureTypes.map(type => itemTypes[type].label + " " + globalStash[type]).join(" · ");
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawTiles();
  drawDecorations();
  drawItemPads();
  drawItems();
  drawPlayer();
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

window.addEventListener("DOMContentLoaded", () => {
  restoreFerretProgress();
  const sites = reachableSpawnSites();
  collectibles = collectibles.filter(item => sites.some(site => site.x === item.x && site.y === item.y));
  setupControls(); // <-- make sure this runs once
  renderUpgradeOptions(); // build buttons before any clicks
  updateInventoryDisplay();
  updateLevelSummary();
  drawHUD();
  gameLoop();
});

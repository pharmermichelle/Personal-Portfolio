import { newVisit, nooks, warning, entry, exit, duration, drawNooks, drawVisitor } from "./visitor.js?v=2";
import { TILE_SIZE, TILE } from "./maps.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
import { LEVELS } from "./levels.js?v=house-123";
const goalDiv = document.getElementById("levelGoal");
const treasureTypes = Object.keys(LEVELS[0].goal);
const emptyDeposits = () => ({ apple: 0, yarn: 0, coin: 0 });
let roomDeposits = [];
let chapterComplete = false;
let secondComplete = false;
let furthestRoom = 0;
const looseByRoom = [];

function roomCollected(item) {
  return roomDeposits[currentLevelIndex][item];
}
function roomGoalMet() {
  return treasureTypes.every(item => roomCollected(item) >= LEVELS[currentLevelIndex].goal[item]);
}
function chapterNumber() {
  return currentLevelIndex < 2 ? 1 : 2;
}

function visitRoom(index) {
  if (alertActive() && player.inventory.length) {
    lockNotice.textContent = "Finish hiding before taking your backpack to another room. Close Equipment to resume.";
    return;
  }
  depositInventory();
  logHouse('room',index);
  looseByRoom[currentLevelIndex] = collectibles;
  furthestRoom = Math.max(index, furthestRoom);
  gotoLevel(index);
  saveFerretProgress();
  closeUpgradePanel();
  showActionMessage(LEVELS[index].name);
}

function updateLevelSummary() {
  const { goal } = LEVELS[currentLevelIndex];
  const travel = document.getElementById("roomTravel");
  travel.replaceChildren();
  for (let index = 0; index <= furthestRoom; index++) {
    if (index === currentLevelIndex) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Visit " + LEVELS[index].name.split(" – ")[1];
    button.addEventListener("click", () => visitRoom(index));
    travel.append(button);
  }

  const chapter = chapterNumber();
  const finalRoom = currentLevelIndex === 1 || currentLevelIndex === 3;
  const complete = chapter === 1 ? chapterComplete : secondComplete;
  if (complete && finalRoom) {
    const startKitchen = chapter === 1 && furthestRoom === 1;
    goalDiv.innerHTML = `
      <strong>🏆 Chapter ${chapter} complete!</strong><br/>
      You explored the ${chapter === 1 ? "Living Room and Dining Room" : "Kitchen and Bedroom"}.<br/>
      <strong>Banked:</strong> 🍎 ${globalStash.apple} · 🧶 ${globalStash.yarn} · 🪙 ${globalStash.coin}<br/>
      ${startKitchen ? '<button type="button" id="startKitchen">Move to Kitchen</button>' : ""}
      <button type="button" id="ferretExplore">Continue Exploring</button>
      ${chapter === 2 || startKitchen ? '<button type="button" id="ferretReplay">Replay Chapter</button>' : ""}`;
    goalDiv.querySelector("#startKitchen")?.addEventListener("click", () => visitRoom(2));
    goalDiv.querySelector("#ferretReplay")?.addEventListener("click", replayChapter);
    goalDiv.querySelector("#ferretExplore").addEventListener("click", () => {
      closeUpgradePanel();
      document.getElementById("upgradeHeader").focus();
      showActionMessage("🐾 Keep exploring! Your completed chapter is saved.");
    });
    return;
  }
  const next = finalRoom ? "Finish Chapter " + chapter :
    "Move to " + LEVELS[currentLevelIndex + 1].name.split(" – ")[1];
  goalDiv.innerHTML = `
    <strong>${LEVELS[currentLevelIndex].name}</strong><br/>
    Collect and deposit in this room: 🍎 ${goal.apple}, 🧶 ${goal.yarn}, 🪙 ${goal.coin}<br/>
    <strong>This room:</strong> 🍎 ${roomCollected("apple")}/${goal.apple} ·
    🧶 ${roomCollected("yarn")}/${goal.yarn} ·
    🪙 ${roomCollected("coin")}/${goal.coin}<br/>
    ${currentLevelIndex === furthestRoom ?
      `<button type="button" id="ferretAdvance" ${roomGoalMet() ? "" : "disabled"}>${next}</button>` : ""}`;
  goalDiv.querySelector("#ferretAdvance")?.addEventListener("click", () => {
    if (!roomGoalMet() || complete) return;
    if (!finalRoom) return visitRoom(currentLevelIndex + 1);
    logHouse('finish',chapter);
    if (house) progress.claim(chapter,structuredClone(house.events));
    if (chapter === 1) chapterComplete = true;
    else secondComplete = true;
    saveFerretProgress();
    updateLevelSummary();
    openUpgradePanel();
    showActionMessage("🏆 Chapter " + chapter + " complete!");
  });
}
function replayChapter() {
  house=null;
  progress.stop();
  if (chapterNumber() === 2) {
    secondComplete = false;
    furthestRoom = 2;
    roomDeposits[2] = emptyDeposits();
    roomDeposits[3] = emptyDeposits();
    looseByRoom.length = 2;
    player.inventory = [];
    gotoLevel(2);
    updateInventoryDisplay();
    saveFerretProgress();
    closeUpgradePanel();
    showActionMessage("🐾 Chapter 2 restarted. Equipment and stash kept.");
    return;
  }
  furthestRoom = 0;
  looseByRoom.length = 0;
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
const SPAWN_MS = 5500;
import {place} from './treasure.js';
let house;
function logHouse(kind, value=0) {
  if (!house) return;
  if (house.events.length>=8500) { house=null; return; }
  house.events.push([Math.floor(performance.now()-house.start),kind,value]);
}

// Merge straight or stationary steps. Include endpoints so the verifier can
// reproduce movement and collision geometry without trusting a pickup count.
function logStep(x,y) {
  if (!house) return;
  const dx=player.x-x, dy=player.y-y;
  const phase=visit.elapsed < -warning ? 0 : visit.elapsed < entry ? 1 : visit.elapsed < exit ? 2 : 3;
  const last=house.events.at(-1);
  const time=Math.floor(performance.now()-house.start);
  if(last?.[1]==='walk' && house.phase===phase && Math.abs(house.dx-dx)<1e-7 && Math.abs(house.dy-dy)<1e-7) {
    last[0]=time;
    last[2][0]++;
    last[2][1]=player.x;
    last[2][2]=player.y;
    last[2][3]=visit.elapsed;
  } else {
    Object.assign(house,{phase,dx,dy});
    logHouse('walk',[1,player.x,player.y,visit.elapsed]);
  }
}
const progress=window.arcadeProgress('ferret-life', ({seed})=>{
  if (currentLevelIndex || furthestRoom || player.inventory.length || player.x!==128 || player.y!==128 ||
      Object.values(roomDeposits[0]).some(Boolean) || player.speed!==1 || player.capacity!==1) return;
  // Stock and upgrades from a legacy checkpoint cannot establish a fresh run.
  if (collectibles.length!==3 || !collectibles.every((item,i) =>
      item.type===treasureTypes[i] && item.x===[256,384,512][i] && item.y===[128,256,192][i])) return;
  house={start:performance.now(),events:[],random:retroRunRandom(seed),visitor:retroRunRandom(seed^12345)};
  visit=newVisit(house.visitor);
  nextSpawn=performance.now()+SPAWN_MS;
},()=>true);
let nextSpawn = performance.now() + SPAWN_MS;
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) nextSpawn = performance.now() + SPAWN_MS;
});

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
  const items = treasureTypes.map(type => {
    const count = player.inventory.filter(item => item === type).length;
    return count ? itemTypes[type].label + count : "";
  }).join(" ");
  display.textContent = `🎒 ${player.inventory.length} / ${player.capacity} carried ${items}`;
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
      version: 3, furthestRoom, secondComplete, room: currentLevelIndex, stash: globalStash,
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
    if (!save || ![1, 2, 3].includes(save.version) ||
        !Number.isInteger(save.room) || !LEVELS[save.room] || !validCounts(save.stash) ||
        !count(save.speed) || save.speed > 3 || !count(save.capacity) || save.capacity < 1) return;

    const legacy = save.version < 3;
    if (legacy && save.room > 1) return;
    const unlocked = legacy ? save.room : save.furthestRoom;
    if (!Number.isInteger(unlocked) || !LEVELS[unlocked] || unlocked < save.room) return;
    const finished = save.chapterComplete === true && unlocked >= 1;
    if (unlocked >= 2 && !finished) return;
    let deposits;
    if (save.version >= 2) {
      if (!Array.isArray(save.roomDeposits) || save.roomDeposits.length !== (legacy ? 2 : LEVELS.length) ||
          !save.roomDeposits.every(validCounts)) return;
      deposits = LEVELS.map((_, i) => save.roomDeposits[i] ?? emptyDeposits());
    } else {
      deposits = LEVELS.map((_, room) => room < save.room || (finished && room === 1) ? { ...LEVELS[room].goal } : emptyDeposits());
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
    furthestRoom = unlocked;
    secondComplete = unlocked === 3 && save.secondComplete === true;
    upgradeState.speed = save.speed;
    upgradeState.capacity = save.capacity;
    player.speed = 1 + save.speed * 0.5;
    player.capacity = save.capacity;
    currentLevelIndex = save.room;
    currentRoom = LEVELS[save.room].room;
    collectibles = [];
    rebuildSolids();
    if (legacy) saveFerretProgress();
  } catch {}
}
const keys = {};
const touchDirections = new Map();
const moving = (direction, key) => keys[direction] || keys[key] || [...touchDirections.values()].includes(direction);
// run once during init
let gesture;
let route = [];

function stopPointerMovement() {
  gesture = null;
  route = [];
}

function boardPoint(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(canvas.width - player.w,
      Math.round((event.clientX - box.left) * canvas.width / box.width - player.w / 2))),
    y: Math.max(0, Math.min(canvas.height - player.h,
      Math.round((event.clientY - box.top) * canvas.height / box.height - player.h / 2))),
  };
}

function clearStep(from, to) {
  return !willCollide(Math.min(from.x, to.x), Math.min(from.y, to.y),
    player.w + Math.abs(to.x - from.x), player.h + Math.abs(to.y - from.y));
}

// Room edges and the 48px hitbox align on a 16px grid. Keep the
// exact endpoint, using grid waypoints only when the sweep is blocked.
function pathTo(target) {
  if (willCollide(target.x, target.y, player.w, player.h)) return [];
  if (clearStep(player, target)) return [target];
  const step = TILE_SIZE / 4;
  const queue = [];
  const seen = new Set();
  function visit(x, y, parent) {
    const key = x + ":" + y;
    if (seen.has(key) || !clearStep(parent || player, { x, y })) return;
    seen.add(key);
    queue.push({ x, y, parent });
  }
  const x = Math.round(player.x / step) * step;
  const y = Math.round(player.y / step) * step;
  visit(x, y, null);
  for (const point of queue) {
    if (clearStep(point, target)) {
      const path = [target];
      for (let node = point; node; node = node.parent) path.push(node);
      return path.reverse();
    }
    visit(point.x + step, point.y, point);
    visit(point.x - step, point.y, point);
    visit(point.x, point.y + step, point);
    visit(point.x, point.y - step, point);
  }
  return [];
}

function setupBoardControls() {
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    stopPointerMovement();
    touchDirections.clear();
    for (const key of Object.keys(keys)) delete keys[key];
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== gesture?.id) return;
    if (gesture.drag || Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >= 6) {
      gesture.drag = boardPoint(event);
    }
  });
  canvas.addEventListener("pointerup", event => {
    if (event.pointerId !== gesture?.id) return;
    if (!gesture.drag) route = pathTo(boardPoint(event));
    gesture = null;
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === gesture?.id) stopPointerMovement();
    });
  }
}

function setupControls() {
  setupBoardControls();
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();

    if (e.key === "Escape" && upgradePanelOpen) {
      closeUpgradePanel();
      document.getElementById("upgradeHeader").focus();
    }
    if (e.key === " " && e.target.closest?.("button")) return;
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|w|a|s|d)$/.test(e.key)) {
      e.preventDefault();
      stopPointerMovement();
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
      stopPointerMovement();
      button.setPointerCapture(event.pointerId);
      touchDirections.set(event.pointerId, button.dataset.move);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(type, event => touchDirections.delete(event.pointerId));
    }
  }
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
  suspendVisit();
  wasInCage = false;
  currentLevelIndex = idx;
  currentRoom = LEVELS[currentLevelIndex].room;

  // Reset player position; keep your stash so progress carries over
  player.x = TILE_SIZE * 2;
  player.y = TILE_SIZE * 2;

  collectibles = looseByRoom[idx] ?? [];
  rebuildSolids();
  if (!looseByRoom[idx]) stockRoom();

  // Make sure UI reflects the new room
  drawHUD();
  updateLevelSummary();
}

// --- Upgrade Panel ---
let upgradePanelOpen = false;

function openUpgradePanel() {
  suspendVisit();
  lockNotice.textContent = "Human alert paused. Deposits are locked until the human leaves. Close Equipment to resume.";
  lockNotice.hidden = !alertActive();
  upgradePanelOpen = true;
  document.getElementById("upgradeHeader").setAttribute("aria-expanded", "true");
  const panel = document.getElementById("upgradePanel");
  panel.style.display = "grid";
  document.getElementById("upgradeHeader").scrollIntoView({ block: "start" });
  renderUpgradeOptions();
  drawHUD();
}

function closeUpgradePanel() {
  suspendVisit();
  lockNotice.hidden = true;
  upgradePanelOpen = false;
  document.getElementById("upgradeHeader").setAttribute("aria-expanded", "false");
  document.getElementById("upgradePanel").style.display = "none";
  document.getElementById("gameWrapper").scrollIntoView({ block: "nearest" });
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
    logHouse('speed');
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
  logHouse('magnet');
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
    logHouse('capacity');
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
  if (alertActive()) return;
  if (player.inventory.length > 0) {
    logHouse('deposit');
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
      if (!willCollide(Math.min(x, next.x), Math.min(y, next.y),
          player.w + Math.abs(dx), player.h + Math.abs(dy))) {
        visited.add(key);
        reachable.push(next);
      }
    }
  }
  spawnSites = reachable.filter(site => !isInCage({ ...site, w: player.w, h: player.h }));
  return spawnSites;
}

function stockRoom() {
  for (const type of treasureTypes) spawnRandomItem(type);
}

function spawnRandomItem(requestedType) {
  place(collectibles,player,reachableSpawnSites(),house?.random ?? Math.random,requestedType);
}

function replenishTreasure(now) {
  if (document.hidden || now < nextSpawn) return;
  logHouse('spawn');
  nextSpawn = now + SPAWN_MS;
  spawnRandomItem();
}

function update() {
  let vx = 0,
    vy = 0;
  if (moving("ArrowUp", "w")) vy = -player.speed;
  if (moving("ArrowDown", "s")) vy = player.speed;
  if (moving("ArrowLeft", "a")) vx = -player.speed;
  if (moving("ArrowRight", "d")) vx = player.speed;

  const target = gesture?.drag || route[0];
  if (target) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= player.speed) {
      vx = dx;
      vy = dy;
      if (!gesture?.drag) route.shift();
    } else {
      vx = dx * player.speed / distance;
      vy = dy * player.speed / distance;
    }
  }

  const oldX=player.x, oldY=player.y;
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

  logStep(oldX,oldY);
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
  replenishTreasure(performance.now());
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
  const { goal } = LEVELS[currentLevelIndex];
  const complete = chapterNumber() === 1 ? chapterComplete : secondComplete;
  const chapter = "Chapter " + chapterNumber() + (complete ? " complete" : "");
  document.getElementById("levelName").textContent =
    chapter + " · " + LEVELS[currentLevelIndex].name;
  const totals = format => treasureTypes.map(type => itemTypes[type].label + format(type)).join("  ");
  document.getElementById("progress").textContent =
    "Deposited " + totals(type => roomCollected(type) + "/" + goal[type]);
  document.getElementById("stash").textContent =
    "Stash " + totals(type => globalStash[type]) + " · Speed " + upgradeState.speed;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawTiles();
  drawDecorations();
  if (alertActive()) drawNooks(ctx, currentRoom.name, TILE_SIZE);
  drawItemPads();
  drawItems();
  if (alertActive()) drawVisitor(ctx, visit);
  drawPlayer();
}

// Transient only. No timers or encounter data are written to checkpoints.
let visit = newVisit();
let lastFrame;
let grace = 0;
let escapeRoute;
let boardVisible = true;
let blurred = false;
const alertBar = document.getElementById("humanAlert");
const lockNotice = document.getElementById("depositLock");
const alertActive = () => visit.elapsed >= -warning;

function sheltered() {
  if (isInCage(player)) return true;
  const col = Math.floor((player.x + player.w / 2) / TILE_SIZE);
  const row = Math.floor((player.y + player.h / 2) / TILE_SIZE);
  return nooks[currentRoom.name].some(([x, y]) => x === col && y === row);
}

function clearMovement() {
  stopPointerMovement();
  touchDirections.clear();
  for (const key of Object.keys(keys)) delete keys[key];
}

function suspendVisit() {
  lastFrame = undefined;
  clearMovement();
  if (alertActive()) grace = 2000;
}

function hideNearby() {
  if (!alertActive() || sheltered() || visit.caught) return;
  clearMovement();
  const targets = nooks[currentRoom.name].map(([col, row]) => ({
    x: col * TILE_SIZE + 8, y: row * TILE_SIZE + 8,
  }));
  targets.push({ x: currentRoom.cageRect.x, y: player.y });
  let shortest = Infinity;
  for (const target of targets) {
    const path = pathTo(target);
    if (!path.length) continue;
    let distance = 0, from = player;
    for (const point of path) {
      distance += Math.hypot(point.x - from.x, point.y - from.y);
      from = point;
    }
    if (distance < shortest) {
      shortest = distance;
      route = path;
    }
  }
  // Keep the route identity: a manual input replaces it and ends the assist.
  if (visit.elapsed < 0) escapeRoute = route;
}

function updateAlert() {
  const active = alertActive();
  if (alertBar.hidden === active) alertBar.hidden = !active;
  if (!active) lockNotice.hidden = true;
  if (!active) return;
  const safe = sheltered();
  const t = visit.elapsed;
  const message = visit.caught ? "Busted! Your backpack was emptied!" :
    t < 0 ? "Footsteps! Human incoming!" : t < entry ? "Human entering!" :
    t < exit ? "Human watching!" : "Human leaving!";
  const hint = safe ? "Safely hidden" : t < exit && !visit.caught ? "Reach HIDE or the cage" : "All clear";
  const timer = grace ? "Resuming…" : t < 0 ? Math.ceil(-t / 1000) + "s" : "";
  if (alertBar.dataset.safe !== String(safe)) alertBar.dataset.safe = String(safe);
  for (const [id, text] of [["visitorMessage", message], ["visitTime", timer],
      ["hideState", hint + " · Deposits locked"]]) {
    const el = document.getElementById(id);
    if (el.textContent !== text) el.textContent = text;
  }
}

function advanceVisit(ms) {
  if (grace > 0) {
    grace = Math.max(0, grace - ms);
  } else {
    visit.elapsed += ms;
  }
  if (!alertActive()) return;
  // Movement advances by updates, while the warning uses real time. On slow
  // devices let an uninterrupted warning-time escape finish before observation.
  if (visit.elapsed >= entry && escapeRoute === route && route.length) {
    visit.elapsed = entry - 1;
  }
  if (visit.elapsed >= duration) {
    escapeRoute = undefined;
    logHouse('exit',visit.elapsed);
    visit = newVisit(house?.visitor);
    visit.elapsed += duration; // Measure intervals from arrival to arrival.
    if (isInCage(player) && player.inventory.length) depositInventory();
    updateAlert();
    return;
  }
  if (!grace && visit.elapsed >= entry && visit.elapsed < exit && !visit.caught && !sheltered()) {
    logHouse('caught',visit.elapsed);
    visit.caught = true;
    clearMovement();
    player.inventory = [];
    updateInventoryDisplay();
    player.x = currentRoom.cageRect.x + 8;
    player.y = currentRoom.cageRect.y + 8;
    wasInCage = true;
  }
  updateAlert();
}

document.getElementById("hideNow").addEventListener("click", hideNearby);
window.addEventListener("blur", () => { blurred = true; suspendVisit(); });
window.addEventListener("focus", () => { blurred = false; });
document.addEventListener("visibilitychange", suspendVisit);
new IntersectionObserver(([record]) => {
  boardVisible = record.isIntersecting;
  if (!boardVisible) suspendVisit();
}).observe(canvas);

const sharePanel = document.getElementById("retro-arcade-header")?.shadowRoot?.getElementById("retro-share-panel");

function gameLoop(now) {
  requestAnimationFrame(gameLoop);
  if (document.hidden || blurred || upgradePanelOpen || !boardVisible || sharePanel?.hidden === false ||
      document.querySelector('dialog[open], [role="dialog"]:not([hidden]):not([aria-hidden="true"])')) {
    if (lastFrame !== undefined) suspendVisit();
    return;
  }
  if (now !== undefined && now !== lastFrame) {
    const ms = lastFrame === undefined ? 0 : now - lastFrame;
    lastFrame = now;
    // A suspended frame must not fast-forward through the warning.
    if (ms > 250) suspendVisit();
    else advanceVisit(ms);
  }
  update();
  draw();
}

window.addEventListener("DOMContentLoaded", () => {
  restoreFerretProgress();
  const sites = reachableSpawnSites();
  collectibles = collectibles.filter(item => sites.some(site => site.x === item.x && site.y === item.y));
  if (!collectibles.length) stockRoom();
  setupControls(); // <-- make sure this runs once
  renderUpgradeOptions(); // build buttons before any clicks
  updateInventoryDisplay();
  updateLevelSummary();
  drawHUD();
  gameLoop();
});

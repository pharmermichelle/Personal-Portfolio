document.addEventListener("DOMContentLoaded", () => {
  const SAVE_KEY = "retro-wizard-mana-checkpoint-v1";
  const SURGE_MS = 15000;
  const TOME_MS = 15000;
  const COOLDOWN_MS = 10000;
  let coins = 0;
  let totalManaCollected = 0;
  let cps = 0;
  let upgradeCost = 50;
  let golemCount = 0;
  let lastManaMilestone = 0;
  let surgeUntil = 0;
  let tomeUntil = 0;
  let cooldownUntil = 0;
  let storageAvailable = true;
  let resetting = false;

  const coinCountEl = document.getElementById("coin-count");
  const totalManaEl = document.getElementById("total-mana-collected");
  const cpsEl = document.getElementById("cps");
  const clickBtn = document.getElementById("click-btn");
  const upgradeBtn = document.getElementById("upgrade-btn");
  const powerupBtn = document.getElementById("powerup-btn");
  const golemContainer = document.getElementById("golem-container");
  const toggleBtn = document.getElementById("instructions-toggle");
  const instructionsBox = document.getElementById("instructions-box");
  const saveStatus = document.getElementById("wizard-save-status");
  const resetBtn = document.getElementById("wizard-reset");
  const integer = value => Number.isSafeInteger(value) && value >= 0;

  function status(message) {
    if (saveStatus.textContent !== message) saveStatus.textContent = message;
  }

  function costFor(count) {
    let cost = 50;
    for (let i = 0; i < count; i++) cost = Math.floor(cost * 1.5);
    return cost;
  }

  function restore() {
    let raw;
    try { raw = localStorage.getItem(SAVE_KEY); }
    catch { storageAvailable = false; return; }
    if (raw === null) return;
    try {
      const data = JSON.parse(raw);
      if (!data || data.version !== 1 ||
          !integer(data.coins) || !integer(data.totalManaCollected) ||
          data.coins > data.totalManaCollected ||
          !integer(data.golemCount) || data.golemCount > 80 ||
          !Number.isSafeInteger(costFor(data.golemCount)) ||
          !integer(data.lastManaMilestone) || data.lastManaMilestone % 500 !== 0 ||
          data.lastManaMilestone > data.totalManaCollected ||
          !integer(data.surgeUntil) || !integer(data.tomeUntil) || !integer(data.cooldownUntil) ||
          data.tomeUntil > data.cooldownUntil) throw new Error("Invalid checkpoint");
      coins = data.coins;
      totalManaCollected = data.totalManaCollected;
      golemCount = data.golemCount;
      cps = golemCount;
      upgradeCost = costFor(golemCount);
      lastManaMilestone = data.lastManaMilestone;
      const now = Date.now();
      // Expired or implausibly future deadlines never grant a new boost.
      surgeUntil = data.surgeUntil > now && data.surgeUntil <= now + SURGE_MS ? data.surgeUntil : 0;
      tomeUntil = data.tomeUntil > now && data.tomeUntil <= now + TOME_MS ? data.tomeUntil : 0;
      cooldownUntil = data.cooldownUntil > now && data.cooldownUntil <= now + TOME_MS + COOLDOWN_MS ? data.cooldownUntil : 0;
      if (tomeUntil && cooldownUntil < tomeUntil) tomeUntil = 0;
      status("Progress restored on this device.");
    } catch {
      status("Saved progress was invalid. Started a new forge.");
    }
  }

  function save() {
    if (resetting) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 1, coins, totalManaCollected, golemCount, lastManaMilestone,
        surgeUntil, tomeUntil, cooldownUntil
      }));
      storageAvailable = true;
      status("Progress saved on this device.");
    } catch {
      storageAvailable = false;
      status("Saving unavailable. Progress may be lost when you leave.");
    }
  }

  function reset() {
    if (!window.confirm("Start a new forge? This clears saved Wizard progress on this device.")) return;
    try { localStorage.removeItem(SAVE_KEY); }
    catch {
      status("Could not clear saved progress. No reset performed.");
      return;
    }
    resetting = true;
    location.reload();
  }

  function appendGolem(number) {
    const img = document.createElement("img");
    img.src = "images/scribe-golem.png";
    img.alt = `Golem #${number}`;
    img.classList.add("golem-img");
    golemContainer.appendChild(img);
  }

  function updateDisplay() {
    coinCountEl.textContent = coins;
    totalManaEl.textContent = totalManaCollected;
    cpsEl.textContent = cps;
    upgradeBtn.textContent = `Summon Auto-Scribe Golem (Cost: ${upgradeCost} mana)`;
  }

  function updateBoostDisplay() {
    const now = Date.now();
    const active = now < tomeUntil;
    const cooling = !active && now < cooldownUntil;
    const label = active ? "Mystic Tome Active! (15s)" :
      cooling ? "Mystic Tome Cooling Down... (10s)" : "Use Mystic Tome (Cost: 100 mana)";
    if (powerupBtn.textContent !== label) powerupBtn.textContent = label;
    powerupBtn.disabled = active || cooling;
    powerupBtn.style.backgroundColor = active ? "#9c27b0" : cooling ? "#6b4c9a" : "";
  }

  function checkVictoryCondition() {
    if (golemCount < 10 || document.querySelector(".victory-msg")) return;
    const winMsg = document.createElement("div");
    winMsg.className = "victory-msg";
    winMsg.innerHTML = `<h2>🧙‍♀️ You Are the Realm's Supreme Wizard!</h2>
      <p>The skies shimmer as your power echoes across dimensions.</p>
      <button type="button">Play Again</button>`;
    winMsg.querySelector("button").addEventListener("click", reset);
    document.body.appendChild(winMsg);
  }

  function activateManaSurge(milestone) {
    surgeUntil = Date.now() + SURGE_MS;
    const surgeMsg = document.createElement("div");
    surgeMsg.className = "mana-surge-msg";
    surgeMsg.innerHTML = `🌟 <strong>Mana Surge Activated!</strong><br>
      Your relentless mana gathering has reached <strong>${milestone}</strong> total mana!<br>
      The arcane winds respond to your mastery...<br>
      <strong>Double mana per click</strong> for the next <strong>15 seconds</strong>!`;
    document.body.appendChild(surgeMsg);
    setTimeout(() => surgeMsg.remove(), SURGE_MS);
  }

  function addMana(amount) {
    if (!Number.isSafeInteger(coins + amount) || !Number.isSafeInteger(totalManaCollected + amount)) return false;
    coins += amount;
    totalManaCollected += amount;
    return true;
  }

  restore();
  const proof = window.arcadeProgress('wizards-mana', null, () => !totalManaCollected && !golemCount && !coins);
  for (let i = 1; i <= golemCount; i++) appendGolem(i);
  updateDisplay();
  updateBoostDisplay();
  checkVictoryCondition();
  if (!storageAvailable) status("Saving unavailable. Progress may be lost when you leave.");

  toggleBtn.addEventListener("click", () => instructionsBox.classList.toggle("hidden"));
  resetBtn.addEventListener("click", reset);

  clickBtn.addEventListener("click", () => {
    const now = Date.now();
    const manaPerClick = (now < surgeUntil ? 2 : 1) * (now < tomeUntil ? 2 : 1);
    if (!addMana(manaPerClick)) return;
    proof.record("click");
    const nextMilestone = Math.floor(totalManaCollected / 500) * 500;
    if (nextMilestone > lastManaMilestone) {
      lastManaMilestone = nextMilestone;
      activateManaSurge(nextMilestone);
    }
    if (totalManaCollected >= 450 && totalManaCollected < 500 && !document.querySelector(".mana-surge-msg")) {
      const hintMsg = document.createElement("div");
      hintMsg.className = "mana-surge-msg";
      hintMsg.textContent = "💡 You're approaching a surge... Collect 500 total mana to unleash a hidden power!";
      document.body.appendChild(hintMsg);
      setTimeout(() => hintMsg.remove(), 4000);
    }
    updateDisplay();
    save();
  });

  upgradeBtn.addEventListener("click", () => {
    // Keep persisted numbers and the rendered golem list within safe bounds.
    if (coins < upgradeCost || golemCount >= 80 || !Number.isSafeInteger(costFor(golemCount + 1))) return;
    coins -= upgradeCost;
    golemCount++;
    proof.record("buy");
    if (golemCount === 5 || golemCount === 10) proof.claim(golemCount / 5);
    cps = golemCount;
    upgradeCost = costFor(golemCount);
    appendGolem(golemCount);
    updateDisplay();
    save();
    checkVictoryCondition();
  });

  powerupBtn.addEventListener("click", () => {
    const now = Date.now();
    if (coins < 100 || now < tomeUntil || now < cooldownUntil) return;
    proof.record("tome");
    coins -= 100;
    tomeUntil = now + TOME_MS;
    cooldownUntil = tomeUntil + COOLDOWN_MS;
    updateBoostDisplay();
    updateDisplay();
    save();
  });

  // No catch-up or offline earnings: only the existing live interval awards mana.
  setInterval(() => {
    if (cps > 0 && addMana(cps)) {
      proof.record("tick");
      updateDisplay();
      save();
    }
    updateBoostDisplay();
  }, 1000);
});

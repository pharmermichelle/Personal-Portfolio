// Device records are descriptive only. Only the gateway can update account records.
const bakery = (() => {
  const key = "retro-pound-cake-records-v1";
  const el = id => document.getElementById(id);
  let device = {completed:0, best_misses:null, active_ms:0};
  let owner, records, revision = 0, savedAt = 0, localOnly, notice = "";
  function save() {
    try { localStorage.setItem(key, JSON.stringify(device)); } catch { /* Private browsing */ }
  }
  function render() {
    const stats = owner ? records : device;
    const count = stats?.completed ?? 0;
    const seconds = Math.floor((stats?.active_ms || 0) / 1000);
    const score = stats?.best_misses ?? "—";
    const label = owner ? "Verified finishes" : "Guest · this device";
    const line = stats ? `${label} · ${count} completed · Best misses: ${score} · ${Math.floor(seconds/60)}m ${seconds%60}s active` : "Account records unavailable";
    const progress = !owner ? "Sign in before playing. Two verified 100% displays unlock the Lemon Glaze Beret."
      : !records ? "Checking verified finishes…"
      : count >= 2 ? "2/2 verified · Lemon Glaze Beret unlocked!"
      : `${count}/2 verified · Finish two 100% displays for the Lemon Glaze Beret.`;
    el("pauseGame").textContent = gameWon ? "Results" : "Pause";
    el("progressText").textContent = progress + (localOnly && owner ? " Restored or offline run · local only." : "");
    el("statsLine").textContent = line;
    el("resultStats").textContent = line;
    el("resultNote").textContent = notice || progress;
    el("trophyLink").hidden = !owner || count < 2;
  }
  async function refresh() {
    const current = ++revision;
    if (!owner) return render();
    try {
      const {data,error} = await window.retroArcadeSupabaseClient.from("lemon_records")
        .select("completed,best_misses,active_ms").eq("user_id",owner).maybeSingle();
      if (!error && current === revision) records = data || {completed:0};
    } catch { /* Offline records are never substituted for server evidence. */ }
    render();
  }
  function connect() {
    window.retroArcadeSupabaseClient.auth.onAuthStateChange((event, session) => {
      const id = session?.user?.id || null;
      if (id === owner) return;
      owner = id;
      records = null;
      notice = "";
      revision++;
      render();
      queueMicrotask(refresh);
    });
  }
  return {
    init(restored) {
      localOnly = restored;
      try {
        const stored = JSON.parse(localStorage.getItem(key));
        const valid = n => Number.isSafeInteger(n) && n >= 0;
        if (stored && valid(stored.completed) && valid(stored.active_ms) &&
            (stored.best_misses === null || valid(stored.best_misses))) device = stored;
      } catch { /* Optional device statistics */ }
      if (window.retroArcadeSupabaseClient) connect();
      else window.addEventListener("retro-arcade-auth-ready",connect,{once:true});
      window.addEventListener("pagehide", save);
      document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
    },
    tick() {
      if (owner) return;
      device.active_ms += 16;
      if (device.active_ms - savedAt >= 10000) {
        savedAt = device.active_ms;
        save();
        render();
      }
    },
    reset() { localOnly = false; notice = ""; },
    render,
    async finish(claim, misses) {
      if (!owner) {
        device.completed++;
        device.best_misses = Math.min(device.best_misses ?? misses, misses);
        save();
      }
      notice = claim ? "Checking your display…" : "Local finish · Start fresh while signed in for verified rewards.";
      render();
      if (!claim) return;
      const account = owner;
      const result = await claim;
      if (account !== owner) return;
      if (gameWon) {
        notice = result?.status === "complete"
          ? (result.completed === 2 ? "The Double Take unlocked! Lemon Glaze Beret added to your wardrobe." :
            `Verified · ${Math.min(result.completed,2)}/2 displays for The Double Take.`) +
            (result.awarded_xp ? " +12 XP" : " Daily XP already earned.")
          : "Verification unconfirmed. Check your account records.";
      }
      await refresh();
    }
  };
})();

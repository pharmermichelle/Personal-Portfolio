import { createProgressionPanel } from "./progression-panel.js?v=1";

export function mountLedgerProgression(anchor, { gameId, rules, records }) {
  const panel = createProgressionPanel(anchor, rules);
  let client, owner, summary, runXP, verifiedBoard, revision = 0;
  const render = () => panel.update(owner ? verifiedBoard ?? { ...summary, run_xp: runXP } : null);

  function setOwner(next) {
    if (owner === next) return;
    owner = next;
    summary = null;
    verifiedBoard = null;
    runXP = null;
    ++revision;
    render();
  }

  async function refresh() {
    if (!client || !owner || verifiedBoard) return;
    const current = ++revision;
    const player = owner;
    const day = new Date().toISOString().slice(0, 10);
    const today = day + "T00:00:00Z";
    const tomorrow = new Date(Date.parse(today) + 86400000).toISOString();
    const rows = [];
    let cursor = null;
    try {
      while (revision === current) {
        let request = client.from("xp_ledger").select("id,amount,created_at,source_key,source_ref")
          .eq("user_id", player).eq("game_id", gameId).order("id").limit(250);
        if (!records) request = request.gte("created_at", today).lt("created_at", tomorrow);
        if (cursor !== null) request = request.gt("id", cursor);
        const { data, error } = await request;
        if (error) throw error;
        if (revision !== current) return;
        if (!data?.length) break;
        rows.push(...data);
        cursor = data.at(-1).id;
      }
      if (revision !== current) return;
      const todayRows = rows.filter(row => new Date(row.created_at).toISOString().slice(0, 10) === day);
      summary = {
        daily_xp: todayRows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
        ...records?.(rows, todayRows),
      };
      render();
    } catch {
      if (revision !== current) return;
      summary = null;
      render();
    }
  }

  function connect() {
    const next = window.retroArcadeSupabaseClient;
    if (!next || next === client) return;
    client = next;
    setOwner(null);
    let authVersion = 0;
    next.auth.onAuthStateChange((_event, session) => {
      if (client !== next) return;
      const version = ++authVersion;
      setOwner(session?.user?.id ?? null);
      setTimeout(() => { if (client === next && authVersion === version) void refresh(); }, 0);
    });
    const version = authVersion;
    void next.auth.getSession().then(({ data, error }) => {
      if (error || authVersion !== version || client !== next) return;
      setOwner(data?.session?.user?.id ?? null);
      return refresh();
    }).catch(() => {});
  }

  window.addEventListener("retro-arcade-auth-ready", connect);
  window.addEventListener("retro-arcade-xp-updated", refresh);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) void refresh(); });
  render();
  connect();
  return {
    setBoard(player, values) {
      if (!player || owner !== player) return;
      ++revision;
      verifiedBoard = values;
      render();
    },
    resetRun() { runXP = null; render(); },
    confirmRun(player, amount) {
      if (!owner || player !== owner || !Number.isFinite(amount) || amount < 0) return;
      runXP = amount;
      render();
    },
  };
}

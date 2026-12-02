import { createProgressionPanel } from "./progression-panel.js?v=1";

const COLORS = ["Red", "Blue", "Green", "Purple"];
const BACKGROUNDS = ["#a62843", "#2459a4", "#237046", "#6741a3"];
const COLOR_TONES = [262, 330, 392, 523];
const LAST_ROUND = 40;
const CUE_MS = 650;
const DEVICE_KEY = "retro-classics-preview-best-simon";

function control(label, activate, disabled = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.disabled = disabled;
  button.addEventListener("click", activate);
  return button;
}

function playColorTone(color) {
  window.RetroArcadeAudio?.tone({
    frequency: COLOR_TONES[color],
    duration: 0.18,
    level: 0.045,
    type: "triangle",
  });
}

export function createSimon({ arena, status, xp, round, score, best, randomInt }) {
  const panel = createProgressionPanel(xp,
    "Complete round 10 for 2 XP once per UTC day. Continue for 1 XP per new daily record round through round 40. Replays cannot award the same round again. Your account all-time best carries over.");
  let deviceBest = 0;
  try { deviceBest = Math.max(0, Number(localStorage.getItem(DEVICE_KEY)) || 0); } catch {}

  let run;
  let record = null;
  let owner;
  let connectedClient;
  let recordRevision = 0;
  let timer;

  function updatePanel() {
    panel.update(record && { ...record, run_xp: run.owner === "guest" ? 0 : run.xp });
  }

  function showScore() {
    round.textContent = run.cleared + "/" + LAST_ROUND;
    score.textContent = run.cleared;
    best.textContent = deviceBest;
  }

  function render() {
    arena.replaceChildren();
    const grid = document.createElement("div");
    grid.className = "simon";
    COLORS.forEach((name, index) => {
      const button = control(name, () => choose(index), run.phase !== "input");
      button.style.background = BACKGROUNDS[index];
      grid.append(button);
    });
    arena.append(grid);
    const actions = document.createElement("div");
    actions.className = "actions";
    if (run.phase === "ready" || run.phase === "prepare-failed") {
      actions.append(control(run.phase === "prepare-failed" ? "Retry sequence" :
        run.cleared === 10 ? "Continue" : "Watch sequence", prepare));
    }
    if (run.phase === "prepare-failed") actions.append(control("Play as guest", () => reset(true)));
    if (run.phase === "submit-failed") actions.append(control("Retry result", submit));
    arena.append(actions);
    return grid;
  }

  function nextOpportunity() {
    if (run.owner === "guest") return "Guest run. Device records only.";
    if (!record) return "Sign in before a new game to earn account XP.";
    if (record.daily_best >= LAST_ROUND) return "Today’s Simon XP is complete.";
    const next = record.base_earned ? Math.max(11, record.daily_best + 1) : 10;
    return "Clear round " + next + " for your next XP.";
  }

  async function session() {
    const client = window.retroArcadeSupabaseClient;
    if (!client) return { client, id: "guest" };
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return { client, id: data?.session?.user?.id ?? "guest" };
  }

  async function rpc(client, params) {
    const { data, error } = await client.rpc("retro_simon_progress", params);
    if (error || !data) throw new Error("Simon account progress is unavailable.");
    return data;
  }

  async function refreshRecord() {
    const revision = ++recordRevision;
    try {
      const current = await session();
      if (revision !== recordRevision) return;
      if (current.id === "guest") {
        record = null;
        updatePanel();
        xp.textContent = nextOpportunity();
        return;
      }
      const data = await rpc(current.client, { p_action: "record" });
      if (revision !== recordRevision) return;
      record = data;
      updatePanel();
      xp.textContent = nextOpportunity();
    } catch {
      if (revision === recordRevision) xp.textContent = "Account XP unavailable. Guest play is available.";
    }
  }

  function reset(guest = false) {
    clearTimeout(timer);
    run = { id: crypto.randomUUID(), cleared: 0, xp: 0, sequence: [], input: [],
      owner: guest ? "guest" : null, phase: "ready" };
    status.textContent = guest ? "Guest run ready." : "Ready to play.";
    showScore();
    render();
    updatePanel();
    xp.textContent = guest ? "Guest run. Device records only." : nextOpportunity();
    if (!guest) void refreshRecord();
  }

  function connect() {
    const client = window.retroArcadeSupabaseClient;
    if (!client || connectedClient === client) return;
    connectedClient = client;
    client.auth.onAuthStateChange((_event, data) => {
      const nextOwner = data?.user?.id ?? "guest";
      setTimeout(() => {
        if (owner === nextOwner) return;
        owner = nextOwner;
        record = null;
        if (run.owner && run.owner !== "guest" && run.owner !== nextOwner) reset();
        else {
          updatePanel();
          void refreshRecord();
        }
      }, 0);
    });
    void refreshRecord();
  }

  function showSequence(current) {
    current.phase = "showing";
    current.input = [];
    const grid = render();
    status.textContent = "Watch carefully.";
    let index = 0;
    function flash() {
      if (run !== current) return;
      if (index === current.sequence.length) {
        current.phase = "input";
        const buttons = render().querySelectorAll("button");
        if (document.activeElement === document.body) buttons[0].focus();
        status.textContent = "Repeat the sequence.";
        return;
      }
      const color = current.sequence[index++];
      const tile = grid.children[color];
      tile.classList.add("lit");
      tile.textContent = COLORS[color].toUpperCase() + " ★";
      status.textContent = COLORS[color];
      playColorTone(color);
      timer = setTimeout(() => {
        tile.classList.remove("lit");
        tile.textContent = COLORS[color];
        timer = setTimeout(flash, CUE_MS - 450);
      }, 450);
    }
    timer = setTimeout(flash, 300);
  }

  function handleExpired(current, result) {
    if (!["day_changed", "run_required", "attempt_limit"].includes(result.status)) return false;
    status.textContent = result.status === "attempt_limit" ? "The daily attempt limit was reached." :
      "This account run expired. Start a new game.";
    current.phase = result.status === "attempt_limit" ? "prepare-failed" : "finished";
    render();
    return true;
  }

  async function prepare() {
    const current = run;
    if (!["ready", "prepare-failed"].includes(current.phase)) return;
    current.phase = "loading";
    render();
    try {
      ++recordRevision;
      const access = current.owner === "guest" ? { id: "guest" } : await session();
      if (run !== current) return;
      if (current.owner && current.owner !== access.id) { reset(); return; }
      current.owner = access.id;
      if (access.id === "guest") {
        current.sequence.push(randomInt(4));
        xp.textContent = "Guest run. Device records only.";
      } else {
        const result = await rpc(access.client, {
          p_action: "prepare", p_run_id: current.id, p_round: current.cleared + 1,
        });
        if (run !== current || handleExpired(current, result)) return;
        if (result.status !== "ready" || result.sequence?.length !== current.cleared + 1) {
          throw new Error("Could not prepare this round.");
        }
        current.sequence = result.sequence;
        record = result;
        updatePanel();
        xp.textContent = nextOpportunity();
      }
      showSequence(current);
    } catch {
      if (run !== current) return;
      current.phase = "prepare-failed";
      status.textContent = "Could not load the sequence. Retry or start a guest run.";
      render();
    }
  }

  function choose(color) {
    if (run.phase !== "input") return;
    playColorTone(color);
    const expected = run.sequence[run.input.length];
    run.input.push(color);
    if (color !== expected || run.input.length === run.sequence.length) void submit();
  }

  async function submit() {
    const current = run;
    if (!["input", "submit-failed"].includes(current.phase)) return;
    current.phase = "submitting";
    render();
    try {
      let cleared;
      let award = 0;
      let dailyIncrease = false;
      let lifetimeIncrease = false;
      if (current.owner === "guest") {
        cleared = current.input.every((color, index) => color === current.sequence[index]);
      } else {
        ++recordRevision;
        const access = await session();
        if (run !== current) return;
        if (access.id !== current.owner) { reset(); return; }
        const result = await rpc(access.client, {
          p_action: "submit", p_run_id: current.id, p_round: current.cleared + 1, p_input: current.input,
        });
        if (run !== current || handleExpired(current, result)) return;
        if (!["cleared", "lost"].includes(result.status)) throw new Error("Result not confirmed.");
        cleared = result.status === "cleared";
        award = result.run_xp - current.xp;
        dailyIncrease = result.daily_best > (record?.daily_best ?? 0);
        lifetimeIncrease = result.lifetime_best > (record?.lifetime_best ?? 0);
        current.xp = result.run_xp;
        record = result;
        updatePanel();
      }
      if (!cleared) {
        current.phase = "finished";
        status.textContent = "Wrong color. Final score: " + current.cleared + ".";
        xp.textContent = (current.xp ? "You earned " + current.xp + " XP this run. " :
          "No additional XP earned. ") + nextOpportunity();
      } else {
        current.cleared++;
        current.phase = current.cleared === LAST_ROUND ? "finished" : "ready";
        if (current.owner === "guest" && current.cleared > deviceBest) {
          deviceBest = current.cleared;
          try { localStorage.setItem(DEVICE_KEY, String(deviceBest)); } catch {}
        }
        status.textContent = current.cleared === LAST_ROUND ? "All 40 rounds complete!" :
          current.cleared === 10 ? "Round 10 complete! Continue or start a new game." : "Sequence complete!";
        xp.textContent = (dailyIncrease ? "New daily record! " : "") +
          (award > 0 ? "+" + award + " XP confirmed. " : "") +
          (lifetimeIncrease ? "New all-time record! " : "") + nextOpportunity();
        if (award > 0) {
          const cue = dailyIncrease ? "daily-record" : "xp-earned";
          window.RetroArcadeAudio?.cue(cue, "simon:" + current.id + ":" + current.cleared);
          window.dispatchEvent(new Event("retro-arcade-xp-updated"));
        }
      }
      showScore();
      render();
      if (document.activeElement === document.body) arena.querySelector(".actions button")?.focus();
    } catch {
      if (run !== current) return;
      current.phase = "submit-failed";
      window.RetroArcadeAudio?.cue("error");
      status.textContent = "Result not confirmed. Retry to recover it.";
      render();
    }
  }

  reset();
  connect();
  window.addEventListener("retro-arcade-auth-ready", connect);
  return { reset };
}

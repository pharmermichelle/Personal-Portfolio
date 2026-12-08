import { createProgressionPanel } from "./progression-panel.js?v=1";

const CARD_LABELS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const SUITS = ["♠", "♥", "♦", "♣"];
const MOVES = ["Rock", "Paper", "Scissors"];
const ICONS = ["✊", "✋", "✌️"];
const TOTAL_TURNS = 10;

export function createClassicMatch({ gameId, arena, round, score, best, status, xp, randomInt, shuffle }) {
  const cards = gameId === "higher-or-lower";
  const bands = cards ? "4, 6, 8, and 10 correct guesses" : "6, 8, and 10 wins";
  const panel = createProgressionPanel(xp,
    "Finish ten turns for 2 XP once per UTC day. Your first finished run sets today’s baseline. Later runs earn 1 XP for each new milestone passed at " +
    bands + ". Ties and losses do not add to the score. Repeating the same milestone earns no XP.");
  const key = "retro-classics-preview-best-" + (cards ? "cards" : "rps");
  let deviceBest = 0;
  try { deviceBest = Math.max(0, Number(localStorage.getItem(key)) || 0); } catch {}

  let run, record, connectedClient, account, recordVersion = 0, retryTimer;

  function addButton(place, label, listener, disabled = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", listener);
    button.disabled = disabled;
    place.append(button);
    return button;
  }

  function render(focusIndex) {
    round.textContent = run.turn + "/" + TOTAL_TURNS;
    score.textContent = run.score;
    best.textContent = deviceBest;
    arena.replaceChildren();
    const face = document.createElement("div");
    face.className = cards ? "face cardface" : "face";
    if (cards && run.card != null) {
      const suit = SUITS[Math.floor(run.card / 13)];
      face.textContent = CARD_LABELS[run.card % 13] + suit;
      face.classList.toggle("red", "♥♦".includes(suit));
    } else {
      face.textContent = cards ? "Deck ready" : run.display || ICONS[0];
    }
    const controls = document.createElement("div");
    controls.className = "actions";
    arena.append(face, controls);
    if (run.phase === "ready" || run.phase === "start-failed") {
      addButton(controls, run.phase === "ready" ? "Start game" : "Retry start", () => start(false));
      if (run.phase === "start-failed") addButton(controls, "Play as guest", () => start(true));
    } else if (["playing", "sending", "move-failed", "complete", "banking", "reward-failed"].includes(run.phase)) {
      const labels = cards ? ["Higher", "Lower"] : MOVES.map((move, index) => ICONS[index] + " " + move);
      const active = run.phase === "playing" || run.phase === "move-failed";
      labels.forEach((name, index) => {
        const choice = cards ? (index === 0 ? 1 : -1) : index;
        addButton(controls, name, () => play(choice), !active || (run.pending != null && choice !== run.pending));
      });
      if (run.phase === "reward-failed") addButton(controls, "Check XP", finish);
    }
    if (focusIndex != null) {
      const target = controls.querySelectorAll("button")[focusIndex];
      (target && !target.disabled ? target : document.getElementById("reset"))?.focus();
    }
    panel.update(record && { ...record, run_xp: run.owner === account ? run.xp : 0 });
  }

  async function session() {
    const client = window.retroArcadeSupabaseClient;
    if (!client) return { id: "guest" };
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return { client, id: data?.session?.user?.id ?? "guest" };
  }

  async function rpc(client, action, params = {}) {
    const { data, error } = await client.rpc("retro_classic_match_progress", {
      p_game_id: gameId, p_action: action, ...params,
    });
    if (error || !data) throw new Error("Account progression is unavailable.");
    return data;
  }

  function nextOpportunity() {
    if (run.owner === "guest") return "Guest game. Device records only.";
    if (!record) return "Sign in before starting to earn account XP.";
    if (!record.base_earned) return "Finish ten turns for today’s 2 XP and a baseline score.";
    if (record.daily_best == null) return "Today’s 2 XP is already credited. Finish a run to set your baseline.";
    if (record.next_score == null) return "You reached the last XP milestone today. Play again to practice.";
    return "Reach " + record.next_score + (cards ? " correct guesses" : " wins") + " to earn more XP today.";
  }

  async function refreshRecord() {
    const version = ++recordVersion;
    try {
      const access = await session();
      if (version !== recordVersion) return;
      if (access.id === "guest") { record = null; panel.update(null); return; }
      const result = await rpc(access.client, "record");
      if (version !== recordVersion) return;
      record = result;
      panel.update({ ...record, run_xp: run.owner === access.id ? run.xp : 0 });
      if (run.phase === "ready") xp.textContent = nextOpportunity();
    } catch {
      if (version === recordVersion && run.phase === "ready") xp.textContent = "Account records unavailable. Guest play is available.";
    }
  }

  function reset() {
    clearTimeout(retryTimer);
    run = { id: crypto.randomUUID(), turn: 0, score: 0, xp: 0, phase: "ready", owner: null };
    status.textContent = "Ready to play.";
    xp.textContent = nextOpportunity();
    render();
    void refreshRecord();
  }

  function connect() {
    const client = window.retroArcadeSupabaseClient;
    if (!client || connectedClient === client) return;
    connectedClient = client;
    client.auth.onAuthStateChange((_event, session) => {
      const id = session?.user?.id ?? "guest";
      if (account === id) return;
      account = id;
      record = null;
      ++recordVersion;
      setTimeout(() => {
        if (id !== account) return;
        if (run.owner && run.owner !== "guest" && run.owner !== id) reset();
        else { render(); void refreshRecord(); }
      }, 0);
    });
    void refreshRecord();
  }

  function expired(current, result) {
    if (!["day_changed", "start_required", "attempt_limit"].includes(result.status)) return false;
    current.phase = result.status === "attempt_limit" ? "start-failed" : "complete";
    status.textContent = result.status === "attempt_limit" ? "Today’s account run limit has been reached." :
      "This run expired. Start a new game for current-day XP.";
    render();
    return true;
  }

  async function start(guest) {
    const current = run;
    if (!["ready", "start-failed"].includes(current.phase)) return;
    current.phase = "starting";
    render();
    try {
      const access = guest ? { id: "guest" } : await session();
      if (run !== current) return;
      current.owner = access.id;
      if (access.id === "guest") {
        if (cards) {
          current.deck = shuffle(Array.from({ length: 52 }, (_, i) => i));
          current.card = current.deck.pop();
        }
      } else {
        ++recordVersion;
        const result = await rpc(access.client, "start", { p_run_id: current.id });
        if (run !== current || (account && account !== access.id) || expired(current, result)) return;
        if (result.status !== "ready") throw new Error("Run not confirmed.");
        current.card = result.current_card;
        record = result;
      }
      current.phase = "playing";
      status.textContent = cards ? "Is the next card higher or lower?" : "Choose rock, paper, or scissors.";
      xp.textContent = nextOpportunity();
      render(0);
    } catch {
      if (run !== current) return;
      current.phase = "start-failed";
      status.textContent = "Could not start the account run. Retry or play as guest.";
      render();
    }
  }

  function guestMove(choice) {
    if (cards) {
      const next_card = run.deck.pop();
      const direction = Math.sign(next_card % 13 - run.card % 13);
      return { next_card, outcome: direction === 0 ? "tie" : direction === choice ? "win" : "loss" };
    }
    const opponent = randomInt(3);
    return { opponent, outcome: opponent === choice ? "tie" : (choice - opponent + 3) % 3 === 1 ? "win" : "loss" };
  }

  async function play(choice) {
    const current = run;
    if (!["playing", "move-failed"].includes(current.phase) || (current.pending != null && choice !== current.pending)) return;
    current.phase = "sending";
    current.pending = choice;
    const focusIndex = cards ? Number(choice === -1) : choice;
    render();
    try {
      let result;
      if (current.owner === "guest") result = guestMove(choice);
      else {
        const access = await session();
        if (run !== current) return;
        if (access.id !== current.owner) { reset(); return; }
        result = await rpc(access.client, "play", { p_run_id: current.id, p_turn: current.turn + 1, p_choice: choice });
        if (run !== current || (account && account !== access.id) || expired(current, result)) return;
        if (result.status !== "played") throw new Error("Move not confirmed.");
      }
      const previousCard = current.card;
      current.pending = null;
      current.turn++;
      current.score += Number(result.outcome === "win");
      current.card = result.next_card;
      if (!cards) current.display = ICONS[choice] + " vs " + ICONS[result.opponent];
      if (current.score > deviceBest) {
        deviceBest = current.score;
        try { localStorage.setItem(key, String(deviceBest)); } catch {}
      }
      const feedback = result.outcome === "tie" ? "Tie." :
        result.outcome === "win" ? (cards ? "Correct!" : "You win!") : (cards ? "Incorrect." : "Computer wins.");
      current.phase = current.turn === TOTAL_TURNS ? "complete" : "playing";
      const recap = cards ?
        CARD_LABELS[previousCard % 13] + " to " + CARD_LABELS[current.card % 13] :
        MOVES[choice] + " vs " + MOVES[result.opponent];
      status.textContent = recap + ". " + feedback + (current.phase === "complete" ? " Game complete! Final score: " + current.score : "");
      render(focusIndex);
      if (current.phase === "complete" && current.owner !== "guest") void finish();
    } catch {
      if (run !== current) return;
      current.phase = "move-failed";
      status.textContent = "Move not confirmed. Choose the same move again to retry.";
      render(focusIndex);
    }
  }

  async function finish() {
    const current = run;
    if (!["complete", "reward-failed"].includes(current.phase) || current.owner === "guest") return;
    clearTimeout(retryTimer);
    current.phase = "banking";
    try {
      const access = await session();
      if (run !== current) return;
      if (access.id !== current.owner) { reset(); return; }
      ++recordVersion;
      const result = await rpc(access.client, "complete", { p_run_id: current.id });
      if (run !== current || (account && account !== access.id) || expired(current, result)) return;
      if (result.status === "too_soon") {
        current.phase = "reward-failed";
        xp.textContent = "Final score confirmed. Waiting for the ten-second XP minimum.";
        render();
        retryTimer = setTimeout(finish, 1000);
        return;
      }
      if (result.status !== "complete") throw new Error("XP not confirmed.");
      current.phase = "complete";
      // Another device can advance today’s record before this result arrives.
      const improved = result.run_xp > 0 && record?.daily_best != null &&
        current.score === result.daily_best && current.score > record.daily_best;
      current.xp = result.run_xp;
      record = result;
      xp.textContent = (improved ? "New daily record! " : "") +
        (current.xp ? "+" + current.xp + " XP confirmed. " : "No new XP milestone. ") + nextOpportunity();
      render();
      window.dispatchEvent(new Event("retro-arcade-xp-updated"));
    } catch {
      if (run !== current) return;
      current.phase = "reward-failed";
      xp.textContent = "XP not confirmed. Check again to recover the confirmed result.";
      render();
    }
  }

  reset();
  connect();
  window.addEventListener("retro-arcade-auth-ready", connect);
  return { reset };
}

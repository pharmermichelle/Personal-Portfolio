const symbols = ["🍒", "🚀", "⭐", "🍋", "🎸", "🐱", "🦋", "💎"];

export function connectMemoryAccount({ arena, reset, say, xpMessage, scoreboard, renderGuest, panel }) {
  let client, owner, board, generation = 0, authVersion = 0;
  let active = false, request = null, busy = false, retryTimer;

  function control(label, action, disabled = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.disabled = disabled;
    button.addEventListener("click", action);
    return button;
  }

  function render() {
    if (!active) return;
    arena.replaceChildren();
    const view = board?.board_id ? board : null;
    const matched = view?.matched ?? [];
    const shown = view?.shown ?? [];
    const complete = matched.length === 16;
    reset.disabled = busy || Boolean(request) || (complete && view.run_xp === null);
    scoreboard(matched.length / 2, complete ? Math.max(1, 1000 - 25 * view.guesses) : 0);
    const count = document.createElement("p");
    count.textContent = view ? "Attempts: " + view.guesses : "Your account saves the board as you play.";
    arena.append(count);
    if (!view) {
      if (!request) arena.append(control("Start account game", () => act("new"), busy));
    } else {
      const grid = document.createElement("div");
      grid.className = "board memory";
      view.cards.forEach((value, index) => {
        const found = matched.includes(index);
        const card = control(value == null ? "?" : symbols[value], () => act("flip", index),
          busy || Boolean(request) || value != null || shown.length === 2 || complete);
        card.setAttribute("aria-label", `Card ${index + 1}: ${value == null ? "hidden" : symbols[value]}${found ? ", matched" : ""}`);
        if (found) card.classList.add("matched");
        grid.append(card);
      });
      arena.append(grid);
      if (shown.length === 2) arena.append(control("Hide cards", () => act("hide"), busy || Boolean(request)));
    }
    if (request && !busy) arena.append(control("Retry account sync", send));
  }

  function show(boardResponse) {
    board = boardResponse;
    panel.setBoard(owner, board);
    if (board.run_xp != null) {
      xpMessage(board.run_xp ? "★ +2 XP banked! Today's reward earned." :
        "Today's 2 XP already earned. Your account records are saved.");
    } else {
      xpMessage("Finish all eight pairs to earn 2 XP once per UTC day.");
    }
    if (board.status === "stale") say("Board updated from another session.");
    else if (board.shown?.length === 2) say("Not a match. Hide both cards to continue.");
    else if (board.matched?.length === 16) say("Game complete! All pairs found in " + board.guesses + " attempts.");
    else if (board.shown?.length === 1) say("Choose a second card.");
    else if (board.board_id) say("Choose a card.");
    else say("Ready to play.");
  }

  function act(action, index = null) {
    if (!active || busy || request) return;
    request = {
      p_action: action, p_board: board?.board_id ?? null, p_revision: board?.revision ?? null,
      p_index: index, p_request: action === "resume" ? null : crypto.randomUUID(),
    };
    void send();
  }

  async function send() {
    if (busy || !request) return;
    clearTimeout(retryTimer);
    const version = generation;
    const payload = request;
    busy = true;
    render();
    try {
      const { data, error } = await client.rpc("retro_memory_progress", payload);
      if (version !== generation) return;
      if (error?.code === "PGRST202" && payload.p_action === "resume") {
        active = false;
        request = null;
        busy = false;
        reset.disabled = false;
        renderGuest();
        return;
      }
      if (error || !data) throw error ?? new Error("Missing response");
      show(data);
      if (data.status === "too_soon") {
        xpMessage("Game complete! Waiting for the 10-second minimum to bank XP.");
        retryTimer = setTimeout(send, 1000);
      } else {
        request = null;
      }
      busy = false;
      render();
      if (!request && data.matched?.length === 16 && data.run_xp == null) act("finish");
      if (payload.p_action === "finish" && data.status === "ok" && data.run_xp > 0) {
        window.dispatchEvent(new Event("retro-arcade-xp-updated"));
      }
    } catch {
      if (version !== generation) return;
      busy = false;
      xpMessage("Account sync interrupted. Retry to confirm your saved board.");
      render();
    }
  }

  function changeOwner(next) {
    if (next === owner) return;
    ++generation;
    clearTimeout(retryTimer);
    owner = next;
    board = null;
    request = null;
    busy = false;
    active = Boolean(next);
    reset.disabled = false;
    if (active) act("resume");
    else renderGuest();
  }

  function connect() {
    const next = window.retroArcadeSupabaseClient;
    if (!next || next === client) return;
    if (owner) changeOwner(null);
    client = next;
    next.auth.onAuthStateChange((_event, session) => {
      const revision = ++authVersion;
      setTimeout(() => {
        if (next === client && revision === authVersion) changeOwner(session?.user?.id ?? null);
      }, 0);
    });
    const revision = authVersion;
    void next.auth.getSession().then(({ data, error }) => {
      if (!error && next === client && authVersion === revision) changeOwner(data?.session?.user?.id ?? null);
    }).catch(() => {});
  }

  window.addEventListener("retro-arcade-auth-ready", connect);
  connect();
  return { get active() { return active; }, reset() { act("new"); } };
}

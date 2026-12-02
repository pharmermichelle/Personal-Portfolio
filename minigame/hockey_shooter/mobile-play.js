// Native fullscreen/landscape when supported; otherwise an in-flow rotated play surface.
(() => {
  "use strict";
  const stage = document.getElementById("rink-stage");
  const enter = document.getElementById("rink-play-mode");
  const exit = document.getElementById("rink-exit-mode");
  let playing = false, hadFullscreen = false, previousScroll = 0, attempt = 0;
  const notify = () => document.dispatchEvent(new Event("rink-play-mode-change"));
  function alignStage() {
    if (playing && !document.fullscreenElement) {
      stage.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
    }
  }
  function restore() {
    if (!playing) return;
    playing = false;
    attempt++;
    hadFullscreen = false;
    try { screen.orientation?.unlock?.(); } catch (_) {}
    stage.classList.remove("is-playing");
    document.documentElement.classList.remove("rink-playing");
    document.body.classList.remove("rink-playing");
    enter.setAttribute("aria-expanded", "false");
    notify();
    window.scrollTo(0, previousScroll);
    enter.focus({ preventScroll: true });
  }
  async function leave() {
    if (document.fullscreenElement === stage) {
      try { await document.exitFullscreen(); } catch (_) { return; }
    }
    restore();
  }
  enter.setAttribute("aria-expanded", "false");
  enter.addEventListener("click", async () => {
    if (playing) return;
    playing = true;
    const current = ++attempt;
    previousScroll = window.scrollY;
    stage.classList.add("is-playing");
    document.documentElement.classList.add("rink-playing");
    document.body.classList.add("rink-playing");
    enter.setAttribute("aria-expanded", "true");
    notify();
    alignStage();
    exit.focus({ preventScroll: true });
    if (typeof stage.requestFullscreen === "function") {
      try {
        await stage.requestFullscreen();
        if (!playing || current !== attempt) {
          if (document.fullscreenElement === stage) await document.exitFullscreen();
          return;
        }
        hadFullscreen = true;
        try { await screen.orientation?.lock?.("landscape"); } catch (_) {}
      } catch (_) { alignStage(); }
    }
  });
  exit.addEventListener("click", leave);
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement === stage) {
      hadFullscreen = true;
      if (!playing) void document.exitFullscreen().catch(() => {});
    } else if (hadFullscreen) restore();
  });
  window.addEventListener("resize", () => requestAnimationFrame(alignStage));
  window.addEventListener("keydown", (event) => {
    if (playing && event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      void leave();
    }
  }, true);
})();

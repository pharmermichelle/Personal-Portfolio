// Native fullscreen/landscape when supported; otherwise a fixed rotated play surface.
(() => {
  "use strict";
  const stage = document.getElementById("rink-stage");
  const enter = document.getElementById("rink-play-mode");
  const exit = document.getElementById("rink-exit-mode");
  let playing = false, hadFullscreen = false, previousScroll = 0, attempt = 0;
  let leaving = false;
  const notify = () => document.dispatchEvent(new Event("rink-play-mode-change"));
  const viewport = window.visualViewport;
  function fitVisibleViewport() {
    if (!playing) return;
    if (document.fullscreenElement === stage) {
      for (const property of ["--rink-vw", "--rink-vh", "--rink-vx", "--rink-vy"]) stage.style.removeProperty(property);
    } else {
      stage.style.setProperty("--rink-vw", `${viewport?.width || window.innerWidth}px`);
      stage.style.setProperty("--rink-vh", `${viewport?.height || window.innerHeight}px`);
      stage.style.setProperty("--rink-vx", `${viewport?.offsetLeft || 0}px`);
      stage.style.setProperty("--rink-vy", `${viewport?.offsetTop || 0}px`);
    }
    notify();
  }
  window.addEventListener("resize", fitVisibleViewport);
  viewport?.addEventListener("resize", fitVisibleViewport);
  viewport?.addEventListener("scroll", fitVisibleViewport);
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
    if (!playing || leaving) return;
    leaving = true;
    try {
      if (document.fullscreenElement === stage) await document.exitFullscreen();
      restore();
    } catch (_) {
      // Keep the stage active if the browser rejects a native fullscreen exit.
    } finally {
      leaving = false;
    }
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
    fitVisibleViewport();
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
      } catch (_) { /* The CSS fallback is already active. */ }
    }
  });
  exit.addEventListener("pointerup", event => {
    if (event.isPrimary && event.pointerType === "touch" &&
        exit.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      // Let a synthesized click finish before the fallback moves focus.
      setTimeout(leave, 0);
    }
  });
  exit.addEventListener("click", leave);
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement === stage) {
      hadFullscreen = true;
      fitVisibleViewport();
      if (!playing) void document.exitFullscreen().catch(() => {});
    } else if (hadFullscreen) restore();
  });
  window.addEventListener("keydown", (event) => {
    if (playing && event.key === "Escape" && !state.skill.active) {
      event.preventDefault();
      event.stopImmediatePropagation();
      void leave();
    }
  }, true);
})();

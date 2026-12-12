(function () {
  "use strict";
  const section = document.querySelector("[data-profile-achievements]");
  if (!section) return;
  const endpoint = section.dataset.previewEndpoint;
  if (endpoint !== "/sampler-qa/api") return;

  const cards = section.querySelector("[data-achievement-cards]");
  const form = section.querySelector("form");
  const choices = form.querySelector("select");
  const submit = form.querySelector("button");
  const status = section.querySelector("[role=status]");

  function render({ achievements, games }) {
    const selected = choices.value;
    choices.replaceChildren(...games.map(game =>
      new Option(game.complete ? game.name + " (completed)" : game.name, game.id)));
    if (games.some(game => game.id === selected)) choices.value = selected;
    const template = section.querySelector("template");
    cards.replaceChildren(...achievements.map(item => {
      const card = template.content.cloneNode(true);
      const article = card.querySelector("article");
      article.dataset.earned = String(item.earned);
      card.querySelector("h3").textContent = item.title;
      card.querySelector("[data-crest]").textContent = item.crest;
      card.querySelector("[data-description]").textContent = item.description;
      card.querySelector("[data-state]").textContent = item.earned ? "Earned" : "Locked";
      const progress = card.querySelector("progress");
      progress.max = item.target;
      progress.value = item.progress;
      progress.setAttribute("aria-label", item.title + " progress");
      card.querySelector("[data-progress]").textContent =
        item.progress + " / " + item.target + " different games";
      return card;
    }));
  }

  async function refresh(game) {
    submit.disabled = true;
    try {
      const response = await fetch(endpoint, game ? {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game })
      } : undefined);
      if (!response.ok) throw new Error("Preview request failed");
      const data = await response.json();
      render(data);
      status.textContent = game ? data.message : "Achievement progress loaded.";
    } catch {
      status.textContent = "The preview could not load. Reload to try again.";
    } finally {
      submit.disabled = !choices.options.length;
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    void refresh(choices.value);
  });
  section.hidden = false;
  void refresh();
})();

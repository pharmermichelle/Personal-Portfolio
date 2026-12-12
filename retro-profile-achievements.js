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

  const wearButton = section.querySelector("[data-wearable-action]");
  const wearStatus = section.querySelector("[data-wearable-status]");
  let wearable = null;

  function render({ achievements, games, wearable: item }) {
    wearable = item;
    const name = window.RetroGearWearables?.get(item.id)?.title || "Demo cap";
    wearStatus.textContent = name + (item.equipped ? " · Equipped" :
      item.owned ? " · Owned" : " · Locked until Arcade Sampler in this preview");
    wearButton.textContent = item.equipped ? "Remove demo cap" : "Wear demo cap";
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

  async function refresh(action) {
    submit.disabled = true;
    wearButton.disabled = true;
    try {
      const response = await fetch(endpoint, action ? {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action)
      } : undefined);
      if (!response.ok) throw new Error("Preview request failed");
      const data = await response.json();
      render(data);
      status.textContent = action ? data.message : "Achievement progress loaded.";
    } catch {
      status.textContent = "The preview could not load. Reload to try again.";
    } finally {
      submit.disabled = !choices.options.length;
      wearButton.disabled = !wearable?.owned;
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    void refresh({ game: choices.value });
  });
  wearButton.addEventListener("click", () => void refresh({ wear: !wearable.equipped }));
  form.hidden = false;
  wearButton.parentElement.hidden = false;
  void refresh();
})();

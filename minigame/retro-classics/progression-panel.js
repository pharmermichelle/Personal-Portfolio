export function createProgressionPanel(anchor, rules, { runLabel = "XP this run" } = {}) {
  const panel = document.createElement("section");
  panel.className = "panel daily-progression";
  panel.setAttribute("aria-label", "Account progression");
  const stats = document.createElement("dl");
  const values = new Map();
  for (const [key, label] of [
    ["daily_best", "Today’s best"],
    ["lifetime_best", "All-time best"],
    ["run_xp", runLabel],
    ["daily_xp", "XP today (UTC)"],
  ]) {
    const item = document.createElement("div");
    const term = document.createElement("dt");
    const value = document.createElement("dd");
    term.textContent = label;
    value.dataset.progression = key;
    item.append(term, value);
    stats.append(item);
    values.set(key, value);
  }

  const details = document.createElement("details");
  const summary = document.createElement("summary");
  const description = document.createElement("p");
  summary.textContent = "How to Earn XP";
  description.textContent = rules;
  details.append(summary, description);
  panel.append(stats, details);
  anchor.after(panel);

  return {
    update(record) {
      for (const [key, el] of values) el.textContent = record?.[key] ?? "—";
    },
  };
}

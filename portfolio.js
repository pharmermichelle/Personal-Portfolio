const badges = document.querySelectorAll(".cert-badge");

badges.forEach((badge) => {
  badge.addEventListener("mouseenter", function () {
    // You can add a modal preview or anything you want on hover.
  });

  badge.addEventListener("mouseleave", function () {
    // Close modal or reset hover state.
  });
});
document.addEventListener("DOMContentLoaded", () => {
  const registry = document.getElementById("portfolio-project-list");
  if (!registry) return;
  const featuredSection = document.getElementById("portfolio-featured-projects");
  const featuredGrid = document.getElementById("portfolio-featured-grid");
  const categoryGrid = document.getElementById("portfolio-category-grid") || registry;
  const buttons = Array.from(document.querySelectorAll(".project-filter-nav button[data-filter]"));
  const cards = Array.from(registry.querySelectorAll(".project-card[data-project-id]"));
  const aliases = new Map([["all","all"],["professional","professional"],["productivity","productivity"],["hobby","hobby"],["apps","productivity"],["games","hobby"],["writing","all"],["webdev","all"],["fav","all"]]);
  const labels = { professional: "Professional", productivity: "Productivity", hobby: "Hobbies & Creative Technology", archive: "Archive" };
  const order = ["professional", "productivity", "hobby", "archive"];
  const categories = card => (card.dataset.categories || card.dataset.section || "").split(/\s+/).filter(Boolean);
  cards.sort((a,b) => order.indexOf(a.dataset.section) - order.indexOf(b.dataset.section));
  cards.forEach(card => {
    if (card.dataset.visibility !== "listed") return;
    const label = document.createElement("p");
    label.className = "portfolio-category-label";
    label.textContent = categories(card).map(category => labels[category]).filter(Boolean).join(" · ") || "Project";
    card.prepend(label);
  });
  function applyFilter(value) {
    const category = aliases.get(value) || "all";
    buttons.forEach(button => {
      const active = button.dataset.filter === category;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    cards.forEach(card => {
      const listed = card.dataset.visibility === "listed";
      const featured = featuredGrid && category === "all" && listed && card.dataset.featured === "true";
      (featured ? featuredGrid : categoryGrid).append(card);
      card.hidden = !listed ||
        (category !== "all" && !categories(card).includes(category));
    });
    if (featuredSection) featuredSection.hidden = !featuredGrid?.childElementCount;
  }
  buttons.forEach(button => button.addEventListener("click", () => applyFilter(button.dataset.filter)));
  const requested = new URLSearchParams(window.location.search).get("filter");
  const anchored = cards.find(card => card.id && "#" + card.id === window.location.hash && card.dataset.visibility === "listed");
  applyFilter(anchored ? anchored.dataset.section : requested || "all");
});

document.addEventListener("DOMContentLoaded", () => {
  const hero = document.querySelector(".split-hero");
  if (hero) {
    setTimeout(() => {
      hero.classList.add("visible");
    }, 100); // Small delay for smoother entrance
  }
});
document.addEventListener("DOMContentLoaded", () => {
  const toggleBtn = document.getElementById("theme-toggle");
  if (!toggleBtn) return;
  const key = "michellew-portfolio-theme";
  let preference;
  try { preference = localStorage.getItem(key) || localStorage.getItem("theme"); } catch (_) {}
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let theme = preference === "dark" || preference === "light" ? preference : (system.matches ? "dark" : "light");
  function apply() {
    document.body.classList.toggle("dark-mode", theme === "dark");
    document.body.classList.toggle("light-mode", theme === "light");
    toggleBtn.textContent = theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
    toggleBtn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
  apply();
  toggleBtn.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(key, theme); } catch (_) {}
    apply();
  });
});
document.addEventListener("DOMContentLoaded", () => {
  const projectCards = document.querySelectorAll(".project-card");

  projectCards.forEach((card) => {
    const primaryLink = card.querySelector("a.project-link");
    if (!primaryLink) return;

    // Make the whole card clickable
    card.addEventListener("click", () => {
      window.open(primaryLink.href, primaryLink.target || "_self");
    });

    // Show pointer cursor so it feels clickable
    card.style.cursor = "pointer";

    // Keep inner links behaving normally
    card.querySelectorAll("a").forEach((anchor) => {
      anchor.addEventListener("click", (e) => e.stopPropagation());
    });

    // Keyboard accessibility: Enter/Space triggers the primary link
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "link");
    card.addEventListener("keydown", (e) => {
      if (e.target === card && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        primaryLink.click();
      }
    });
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const mobileToggle = document.querySelector(".nav-mobile-toggle");
  const navLinks = document.querySelector(".nav-links");
  if (!mobileToggle || !navLinks) return;
  const mobile = window.matchMedia("(max-width: 960px)");
  function setOpen(open) {
    navLinks.classList.toggle("nav-open", open);
    mobileToggle.setAttribute("aria-expanded", String(open));
    mobileToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileToggle.textContent = open ? "✕" : "☰";
  }
  mobileToggle.addEventListener("click", () => setOpen(!navLinks.classList.contains("nav-open")));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && navLinks.classList.contains("nav-open")) {
      setOpen(false); mobileToggle.focus();
    }
  });
  navLinks.addEventListener("click", event => {
    if (event.target.closest("a") && mobile.matches) setOpen(false);
  });
  const closeOnResize = () => setOpen(false);
  if (mobile.addEventListener) mobile.addEventListener("change", closeOnResize);
  else if (mobile.addListener) mobile.addListener(closeOnResize);
});

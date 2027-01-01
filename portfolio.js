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
  if (!registry || !document.getElementById("project-skill")) return;
  const featuredSection = document.getElementById("portfolio-featured-projects");
  const featuredGrid = document.getElementById("portfolio-featured-grid");
  const categoryGrid = document.getElementById("portfolio-category-grid") || registry;
  const buttons = Array.from(document.querySelectorAll(".project-filter-nav button[data-filter]"));
  const cards = Array.from(registry.querySelectorAll(".project-card[data-project-id]"));
  const aliases = new Map([["all","all"],["professional","professional"],["independent","independent"],["productivity","productivity"],["hobby","hobby"],["apps","productivity"],["games","hobby"],["writing","all"],["webdev","all"],["fav","all"]]);
  const skill = document.getElementById("project-skill");
  const status = document.getElementById("project-count");
  const caseStudy = document.getElementById("hope-hotfixes");
  const categories = card => (card.dataset.categories || card.dataset.section).split(" ");
  let category = "all";

  function applyFilter(value) {
    category = aliases.get(value) || "all";
    const showGroups = category === "all" && !skill.value;
    buttons.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.filter === category));
    });
    let count = 0;
    cards.forEach(card => {
      card.hidden = card.dataset.visibility !== "listed" ||
        (category !== "all" && !categories(card).includes(category)) ||
        (skill.value !== "" && !card.dataset.skills.split(" ").includes(skill.value));
      if (!card.hidden) count++;
    });
    document.getElementById("employment-cases").hidden = document.getElementById("gala-live-ops").hidden;
    featuredSection.hidden = !featuredGrid.querySelector(".project-card:not([hidden])");
    document.getElementById("portfolio-featured-heading").textContent =
      showGroups ? "Featured Projects" : "Featured matches";
    caseStudy.hidden = !showGroups;
    categoryGrid.parentElement.hidden = !categoryGrid.querySelector(".project-card:not([hidden])");
    document.getElementById("more-heading").textContent = showGroups ? "Supporting projects" : "Supporting matches";
    status.textContent = count ? `Showing ${count} of ${cards.length} entries` :
      "No matching entries. Choose All projects to reset.";
  }

  buttons.forEach(button => button.addEventListener("click", () => {
    if (button.dataset.filter === "all") skill.value = "";
    applyFilter(button.dataset.filter);
  }));
  skill.addEventListener("change", () => applyFilter(category));
  document.querySelector(".project-filter-nav").hidden = false;

  function restoreDestination() {
    const hash = window.location.hash;
    const anchored = cards.find(card => "#" + card.id === hash);
    skill.value = "";
    applyFilter(hash === "#hope-hotfixes" ? "all" :
      anchored?.dataset.section || new URLSearchParams(window.location.search).get("filter"));
    if (anchored || hash === "#hope-hotfixes") document.querySelector(hash).scrollIntoView();
  }
  // A repeat click on the current fragment does not fire hashchange.
  document.querySelectorAll('a[href="#hope-hotfixes"]').forEach(link => {
    link.addEventListener("click", () => {
      if (caseStudy.hidden) {
        skill.value = "";
        applyFilter("all");
      }
    });
  });
  window.addEventListener("hashchange", restoreDestination);
  restoreDestination();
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

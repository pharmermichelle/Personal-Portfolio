/* GA4 page views for MichelleW.io. Do not send development traffic. */
(function () {
  "use strict";
  if (location.protocol !== "https:" || !["michellew.io", "www.michellew.io"].includes(location.hostname)) return;
  // ClearLedger financial workspace is intentionally untracked, even if this loader is accidentally included.
  if (/^\/projects\/clearledger\/app(?:\/|$)/.test(location.pathname)) return;
  if (window.__michellePortfolioAnalytics) return;
  window.__michellePortfolioAnalytics = true;
  // Do not load analytics on OAuth callback or credential-bearing URLs.
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const secrets = ["code", "access_token", "refresh_token", "token", "id_token", "error_description", "token_hash"];
  if ([...query.keys(), ...fragment.keys()].some(key => secrets.includes(key.toLowerCase()))) return;
  const page = new URL(location.pathname, location.origin);
  if (/\/minigame\/retro-classics\/(?:index\.html)?$/.test(page.pathname)) {
    const games = ["coin","cards","rps","ttt","cornhole","dice","memory","four","simon","2048","mines","scramble","hangman","reaction"];
    const requested = query.get("game");
    page.searchParams.set("game", games.includes(requested) ? requested : "coin");
  }
  const sources = ["facebook","instagram","x","twitter","linkedin","tiktok","reddit","youtube","newsletter","google","bing","threads","bluesky","email"];
  const media = ["organic_social","social","paid_social","email","referral","cpc","organic","qr"];
  const campaigns = ["cornhole_promotion", "portfolio_launch", "retro_arcade", "release_qa"];
  const campaignContent = ["press_start", "featured_projects", "profile_link", "bio", "release_qa"];
  for (const [key, allowed] of [["utm_source", sources], ["utm_medium", media],
    ["utm_campaign", campaigns], ["utm_content", campaignContent]]) {
    const value = query.get(key);
    if (allowed.includes(value)) page.searchParams.set(key, value);
  }
  let referrer = "";
  try {
    const source = new URL(document.referrer);
    if (["https:", "http:"].includes(source.protocol)) referrer = source.origin;
  } catch (_) {}
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  const pageContext = { page_location: page.href, page_referrer: referrer, page_title: document.title };
  window.gtag("js", new Date());
  window.gtag("set", pageContext);
  const measurementId = "G-9D74M6L9M7";
  window.gtag("config", measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  window.gtag("event", "page_view", { ...pageContext, send_to: measurementId });

  const gameIds = ["focus-garden","simon-says","2048","minesweeper","word-scramble","hangman","reaction-time","five-dice-challenge","memory-match","four-in-a-row","heads-or-tails","freecell","snowbound","solitaire","higher-or-lower","rock-paper-scissors","tic-tac-toe","backyard-cornhole","brick-blitz","neon-pong","grass-snake","claws-vs-paws","cut-the-cheese","fallen-grid","revive-nature","rink-putt","hockey-gear-rush","survive-2026","acorn-ascent","bugged-out","coastline-cruiser","lemon-pound-cake","wizards-mana","whack-a-bug","ferret-life","inbox-hero","community-garden","plinko"];
  const classicIds = {coin:"heads-or-tails",cards:"higher-or-lower",rps:"rock-paper-scissors",ttt:"tic-tac-toe",cornhole:"backyard-cornhole",dice:"five-dice-challenge",memory:"memory-match",four:"four-in-a-row",simon:"simon-says","2048":"2048",mines:"minesweeper",scramble:"word-scramble",hangman:"hangman",reaction:"reaction-time"};
  const skills = ["healthcare","operations","live-events","development","community","gaming","customer-support","leadership","compliance","data-ai","retail-hospitality","marketing-monetization"];
  const filters = ["mobile","desktop","word","memory","reflex","dice","classics","cards","board","sports","chance","puzzle","arcade","sim","pop-culture","text","clicker"];
  const projects = ["patient-care-journey", "community-operations-console", "safety-incident-management",
    "puck-in-play", "captains-book", "daycurrent", "rambling", "clearledger"];
  const placements = ["featured", "catalog", "other"];
  const destinations = { "/": "home", "/index.html": "home", "/resume.html": "resume",
    "/projects.html": "projects", "/hobbies.html": "hobbies", "/contact.html": "contact" };
  const sourcePage = destinations[page.pathname] || "other";
  const resumes = {
    "Michelle Waite Resume - 8_25.pdf": "general",
    "Michelle_Waite_Community_Resume_2.pdf": "community",
    "Michelle_Waite_Resume_Live-Ops.pdf": "live_ops",
    "Michelle_Waite_Healthcare_Operations.pdf": "healthcare_operations",
    "Michelle_Waite_Implementation_Training.pdf": "implementation",
    "Michelle_Waite_Customer_Success.pdf": "support",
    "Michelle_Waite_Consulting_Data.pdf": "consulting",
    "Michelle_Waite_Community_Product.pdf": "community_product"
  };
  const schemas = {
    game_select:{game_id:gameIds}, game_engage:{game_id:gameIds}, game_complete:{game_id:gameIds}, game_reset_click:{game_id:gameIds},
    game_filter:{filter_name:filters}, experience_filter:{filter_name:skills}, project_filter:{filter_name:["all","professional","productivity","hobby"]},
    project_open:{project_id:projects, placement:placements}, case_study_open:{project_id:projects, placement:placements},
    arcade_entry:{source_page:["home", "projects", "hobbies", "other"]}, navigation_click:{destination:Object.values(destinations)},
    resume_download:{resume_type:Object.values(resumes)},
    login:{method:["email"]}, sign_up:{method:["email"]}, account_cta:{action:["login","signup"]},
    contact_click:{method:["email","contact_page","form"]}, github_click:{}, linkedin_click:{}, leaderboard_click:{}, game_search_used:{}, contact_form_attempt:{}
  };
  window.portfolioAnalytics = function (name, data = {}) {
    if (!Object.hasOwn(schemas,name)) return;
    const params = {};
    for (const [key,allowed] of Object.entries(schemas[name])) {
      if (!allowed.includes(data[key])) return;
      params[key]=data[key];
    }
    try {
      window.gtag("event", name, { ...params, ...pageContext, send_to: measurementId });
    } catch (_) {
      // Measurement failures must never interrupt authentication or rewards.
    }
  };
  const emit=window.portfolioAnalytics;
  const hubPaths = ["/retro-game-hub.html","/gamehub/","/gamehub/index.html"];
  const onHub = hubPaths.includes(page.pathname);
  const cleanClassic = Object.values(classicIds).find(id => page.pathname==="/gamehub/"+id+"/" || page.pathname==="/gamehub/"+id+"/index.html");
  let searchUsed=false, engaged=false;
  document.addEventListener("click",event=>{
    const target=event.target;
    if (!target?.closest) return;
    const button=target.closest("button");
    if (onHub && button) {
      if (["auth-open-btn","intro-login-btn"].includes(button.id)) emit("account_cta",{action:"login"});
      if (["auth-create-btn","intro-signup-btn","return-create-account"].includes(button.id)) emit("account_cta",{action:"signup"});
      if (button.matches(".chip[data-val]")) emit("game_filter",{filter_name:button.dataset.val});
    }
    if (button?.dataset.resumeFilter) emit("experience_filter",{filter_name:button.dataset.resumeFilter});
    if (page.pathname==="/projects.html" && button?.dataset.filter) emit("project_filter",{filter_name:button.dataset.filter});
    const classic=cleanClassic || classicIds[page.searchParams.get("game")];
    if (classic && target.closest("#arena") && !engaged) {engaged=true;emit("game_engage",{game_id:classic});}
    if (classic && button?.id==="reset") {engaged=false;emit("game_reset_click",{game_id:classic});}
    const link=target.closest("a[href]");
    if (!link) return;
    if (onHub && link.matches(".game-tile-link")) {
      emit("game_select", { game_id: link.closest(".game-tile")?.id });
      return;
    }
    let url;
    try {url=new URL(link.href,location.origin);}catch(_){return;}
    if (!onHub && url.origin === location.origin && hubPaths.includes(url.pathname)) {
      emit("arcade_entry", { source_page: ["home", "projects", "hobbies"].includes(sourcePage) ? sourcePage : "other" });
      return;
    }
    const projectCard = link.closest(".project-card[data-project-id]");
    const match = url.origin === location.origin && url.pathname.match(/^\/projects\/([^/]+)\/(index\.html|case-study\.html)?$/);
    const projectId = projectCard?.dataset.projectId || match?.[1];
    if (projects.includes(projectId)) {
      const placement = link.closest("#portfolio-featured-grid, #work .rp-card") ? "featured" : projectCard ? "catalog" : "other";
      emit(match?.[2] === "case-study.html" ? "case_study_open" : "project_open", { project_id: projectId, placement });
      return;
    }
    if (link.dataset.analyticsNav) {
      emit("navigation_click", { destination: link.dataset.analyticsNav });
      return;
    }
    if (url.protocol==="mailto:") {emit("contact_click",{method:"email"});return;}
    if (url.hostname==="github.com") {emit("github_click");return;}
    if (["linkedin.com","www.linkedin.com"].includes(url.hostname) && url.pathname.startsWith("/in/")) {emit("linkedin_click");return;}
    if (url.origin!==location.origin) return;
    if (url.pathname==="/contact.html" && url.hash==="#contact-form") {emit("contact_click",{method:"form"});return;}
    if (url.pathname==="/contact.html" && page.pathname!=="/contact.html") {emit("contact_click",{method:"contact_page"});return;}
    if (url.pathname==="/retro-leaderboards.html") emit("leaderboard_click");
    let file;try{file=decodeURIComponent(url.pathname.split("/").pop());}catch(_){}
    if (Object.hasOwn(resumes,file)) emit("resume_download",{resume_type:resumes[file]});
    if (link.closest(".portfolio-nav") && Object.hasOwn(destinations, url.pathname)) {
      emit("navigation_click", { destination: destinations[url.pathname] });
    }
  },true);
  document.addEventListener("input",event=>{
    if (onHub && !searchUsed && event.target?.id==="game-search" && event.target.value.trim()) {searchUsed=true;emit("game_search_used");}
  });
  document.addEventListener("submit",event=>{
    if (page.pathname==="/contact.html" && event.target?.closest("#contact-form")) emit("contact_form_attempt");
  },true);

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=G-9D74M6L9M7";
  document.head.appendChild(script);
})();

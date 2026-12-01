/* GA4 page views for MichelleW.io. Do not send development traffic. */
(function () {
  "use strict";
  if (location.protocol !== "https:" || !["michellew.io", "www.michellew.io"].includes(location.hostname)) return;
  if (window.__michellePortfolioAnalytics) return;
  window.__michellePortfolioAnalytics = true;
  // Do not load analytics on OAuth callback or credential-bearing URLs.
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const secrets = ["code", "access_token", "refresh_token", "token", "id_token", "error_description", "token_hash"];
  if (secrets.some(key => query.has(key) || fragment.has(key))) return;
  const page = new URL(location.pathname, location.origin);
  if (/\/minigame\/retro-classics\/(?:index\.html)?$/.test(page.pathname)) {
    const games = ["coin","cards","rps","ttt","cornhole","dice","memory","four","simon","2048","mines","scramble","hangman","reaction"];
    const requested = query.get("game");
    page.searchParams.set("game", games.includes(requested) ? requested : "coin");
  }
  let referrer = "";
  try {
    const source = new URL(document.referrer);
    if (["https:", "http:"].includes(source.protocol)) referrer = source.origin + source.pathname;
  } catch (_) {}
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", "G-9D74M6L9M7", {
    page_location: page.href,
    page_referrer: referrer,
    page_title: document.title,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=G-9D74M6L9M7";
  document.head.appendChild(script);
})();

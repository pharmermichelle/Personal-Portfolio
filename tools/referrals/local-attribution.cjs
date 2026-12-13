"use strict";

// Draft UI utility. Server-issued opaque tokens carry no profile or reward data.
const PARAM = "ref";
const KEY = "retro-arcade-referral-v1";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const validToken = value => typeof value === "string" && /^[A-Za-z0-9_-]{24,128}$/.test(value);

function tokenFromUrl(url) {
  const tokens = new URL(url).searchParams.getAll(PARAM);
  return tokens.length === 1 && validToken(tokens[0]) ? tokens[0] : null;
}

function inviteUrl(origin, token) {
  if (!validToken(token)) throw new TypeError("Invalid referral token");
  const url = new URL("/retro-game-hub.html", origin);
  if (url.protocol !== "https:" || url.username || url.password) throw new TypeError("HTTPS origin required");
  url.searchParams.set(PARAM, token);
  return url.href;
}

function createAttribution(storage, now = Date.now) {
  function clear() {
    try { storage.removeItem(KEY); } catch { /* Storage may be blocked. */ }
  }

  function read() {
    let stored;
    try {
      stored = storage.getItem(KEY);
    } catch {
      return null;
    }
    if (stored === null) return null;
    let record;
    try { record = JSON.parse(stored); } catch { clear(); return null; }
    const time = now();
    if (validToken(record?.token) && Number.isSafeInteger(record.savedAt) && Number.isSafeInteger(time)
      && record.savedAt >= 0 && time >= record.savedAt && time - record.savedAt < MAX_AGE_MS) {
      return record.token;
    }
    clear();
    return null;
  }

  function accept(token) {
    if (!validToken(token)) return false;
    const savedAt = now();
    if (!Number.isSafeInteger(savedAt) || savedAt < 0) return false;
    const existing = read();
    if (existing) return existing === token; // Keep first consent and its original expiry.
    try {
      storage.setItem(KEY, JSON.stringify({ token, savedAt }));
      return true;
    } catch {
      return false;
    }
  }

  return Object.freeze({ read, accept, clear });
}

module.exports = { tokenFromUrl, inviteUrl, createAttribution, MAX_AGE_MS };

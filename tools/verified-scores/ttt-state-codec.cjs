"use strict";

function encode({ attempts, starts, usedNonces, latestTime }) {
  return JSON.stringify({ attempts: [...attempts], starts: [...starts], usedNonces: [...usedNonces], latestTime });
}

function decode(payload) {
  const { attempts, starts, usedNonces, latestTime } = JSON.parse(payload);
  if (![attempts, starts, usedNonces].every(Array.isArray) || !Number.isSafeInteger(latestTime)) {
    throw new Error("Invalid stored attempt state");
  }
  return { attempts: new Map(attempts), starts: new Map(starts), usedNonces: new Set(usedNonces), latestTime };
}

module.exports = { encode, decode };

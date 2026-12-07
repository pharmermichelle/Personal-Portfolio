const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const [baselinePath, candidatePath] = process.argv.slice(2);
assert(baselinePath && candidatePath, 'Pass baseline and candidate JSON reports.');
const baseline = JSON.parse(readFileSync(baselinePath));
const candidate = JSON.parse(readFileSync(candidatePath));
assert.deepEqual(candidate.profile, baseline.profile, 'Compare matching mobile profiles.');
assert.equal(candidate.browserVersion, baseline.browserVersion, 'Compare matching Chromium versions.');

const previous = new Map(baseline.games.map((game) => [game.path, game.cold]));
for (const { name, path, cold } of candidate.games) {
  const old = previous.get(path);
  if (!old) {
    if (cold.timedOut || cold.incomplete.length || cold.initialBytes > 1000000 || cold.playableMs === null) {
      process.exitCode = 1;
      console.error(name + ' needs a complete startup sample within the new-game budget and a playable mark.');
    }
    continue;
  }
  previous.delete(path);
  if (old.timedOut || old.incomplete.length) {
    console.log(name + ' needs a complete baseline before comparison.');
    continue;
  }
  if (cold.timedOut || cold.incomplete.length) {
    process.exitCode = 1;
    console.error(name + ' missed the observation window after previously completing within it.');
    continue;
  }
  if (cold.initialBytes > old.initialBytes * 1.1 && cold.initialBytes - old.initialBytes > 50000) {
    process.exitCode = 1;
    console.error(name + ' grew from ' + old.initialBytes + ' to ' + cold.initialBytes + ' bytes.');
  }
}

// Choose Your Adventure is intentionally retired from the arcade catalog in this PR.
// Its standalone portfolio route still exists; do not treat its catalog removal as
// a performance regression. Keep all other missing baseline routes as failures.
const retiredStandaloneRoute = '/minigame/game.html';
if (previous.delete(retiredStandaloneRoute)) {
  console.log('Excluded intentionally retired arcade catalog route: ' + retiredStandaloneRoute);
}
if (previous.size) {
  process.exitCode = 1;
  console.error('Missing baseline catalog routes: ' + [...previous.keys()].join(', '));
}

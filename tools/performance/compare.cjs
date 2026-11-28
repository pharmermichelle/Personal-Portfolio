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
  if (!old || old.timedOut || cold.timedOut || old.incomplete.length || cold.incomplete.length) {
    console.log(name + ' needs a complete matched baseline before comparison.');
    continue;
  }
  if (cold.initialBytes > old.initialBytes * 1.1 && cold.initialBytes - old.initialBytes > 50000) {
    process.exitCode = 1;
    console.error(name + ' grew from ' + old.initialBytes + ' to ' + cold.initialBytes + ' bytes.');
  }
}

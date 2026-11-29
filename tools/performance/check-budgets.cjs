const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const budgets = require('./budgets.json');

const [, , input] = process.argv;
assert(input, 'Pass a startup or gameplay report.');
const report = JSON.parse(readFileSync(input, 'utf8'));
const profile = report.profileName || report.profile;

function flag(game, message, blocking) {
  console.error(game + ': ' + message);
  if (blocking) process.exitCode = 1;
}

function check(game, measurements, limits, phase) {
  if (measurements.timedOut || measurements.incomplete?.length) {
    flag(game.name, phase + ' sample exceeded the observation window', false);
    return;
  }
  const bytes = limits[phase + 'Bytes'];
  if (measurements.initialBytes > bytes) {
    flag(game.name, phase + ' transfer ' + measurements.initialBytes + ' exceeds ' + bytes, true);
  }
  if (measurements.lcpMs != null && measurements.lcpMs > limits.lcpMs) {
    flag(game.name, phase + ' LCP exceeded ' + limits.lcpMs + ' ms', false);
  }
  if (measurements.loadedAt > limits.loadMs) {
    flag(game.name, phase + ' load event exceeded ' + limits.loadMs + ' ms', false);
  }
  if (measurements.jsHeapBytes > limits.heapBytes) {
    flag(game.name, phase + ' JS heap exceeded ' + limits.heapBytes + ' bytes', false);
  }
  if (measurements.layoutShift > limits.cls) {
    flag(game.name, phase + ' layout shift exceeded ' + limits.cls, false);
  }
  if (measurements.viewportWidthPx && measurements.viewportWidthPx !== report.profile?.width) {
    flag(game.name, phase + ' CSS viewport differs from the selected device width', false);
  }
  if (measurements.horizontalOverflowPx > 0) {
    flag(game.name, phase + ' has ' + measurements.horizontalOverflowPx + ' px of horizontal overflow', false);
  }
}

for (const game of report.games) {
  const name = game.name || game.game;
  const route = game.path || game.route;
  const budget = budgets[route];
  const limits = budget?.profiles[profile];
  if (!limits) {
    flag(name, 'add a versioned budget for ' + route + ' on ' + profile, true);
    continue;
  }
  if (game.cold) {
    check(game, game.cold, limits, 'cold');
    if (!game.cold.timedOut && !game.cold.incomplete?.length) check(game, game.warm, limits, 'warm');
  } else if (game.error) {
    flag(name, 'gameplay sample incomplete: ' + game.error, false);
  } else {
    if (budget.canvas && game.p95FrameMs > limits.p95FrameMs) flag(name, 'canvas frame pacing above ' + limits.p95FrameMs + ' ms p95', false);
    if (game.p95InputToCallbackMs > limits.p95InputMs) flag(name, 'input-to-frame callback exceeded ' + limits.p95InputMs + ' ms p95', false);
    if (game.firstActionCompletedMs > limits.firstActionMs) flag(name, 'first gameplay action exceeded ' + limits.firstActionMs + ' ms', false);
    if (game.after.heap - game.before.heap > limits.heapGrowthBytes) flag(name, 'observed JS heap growth exceeds its diagnostic threshold', false);
    if (game.layoutShift > limits.cls) flag(name, 'gameplay layout shift exceeded ' + limits.cls, false);
  }
}

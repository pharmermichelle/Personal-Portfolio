// Count only routes with completed, warning-free gameplay samples on both profiles.
const { readFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const profiles = new Map();
for (const filename of process.argv.slice(2)) {
  const report = JSON.parse(readFileSync(filename, 'utf8'));
  if (!['low', 'mid'].includes(report.profile) || profiles.has(report.profile) ||
      !report.games?.length || report.games.some(game => game.cold)) {
    throw new Error('Pass one low and one mid gameplay report.');
  }
  const check = spawnSync(process.execPath, [path.join(__dirname, 'check-budgets.cjs'), filename], { encoding: 'utf8' });
  if (check.error) throw check.error;
  if (check.status !== 0) throw new Error(check.stderr || 'Budget checker failed.');
  profiles.set(report.profile, {
    report,
    diagnostics: check.stderr.trim().split('\n').filter(Boolean),
    routes: new Map(report.games.map(game => [game.route, game])),
  });
}
const low = profiles.get('low'), mid = profiles.get('mid');
if (!low || !mid) throw new Error('Pass one low and one mid gameplay report.');
for (const field of ['browser', 'seconds', 'instrumented', 'settled']) {
  if (low.report[field] !== mid.report[field]) throw new Error('Mismatched sample setting: ' + field);
}

function result(profile, route) {
  const game = profile.routes.get(route);
  if (!game) return { status: 'missing' };
  const warnings = profile.diagnostics.filter(line => line.startsWith(game.game + ': '));
  const complete = Number.isFinite(game.p95FrameMs) && Number.isFinite(game.firstActionCompletedMs) &&
    Number.isFinite(game.before?.heap) && Number.isFinite(game.after?.heap) &&
    Number.isFinite(game.layoutShift) && !game.error;
  return {
    status: !complete ? 'incomplete' : warnings.length ? 'warning' : 'pass',
    p95FrameMs: game.p95FrameMs,
    warnings,
  };
}

const routes = new Set([...low.routes.keys(), ...mid.routes.keys()]);
const games = [...routes].map(route => ({
  route,
  name: (low.routes.get(route) || mid.routes.get(route)).game,
  low: result(low, route),
  mid: result(mid, route),
}));
console.log(JSON.stringify({
  bothProfiles: games.filter(game => game.low.status === 'pass' && game.mid.status === 'pass').length,
  routes: games.length,
  games,
}, null, 2));

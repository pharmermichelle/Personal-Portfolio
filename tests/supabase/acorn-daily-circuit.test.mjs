import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recordVerifiedAcornBranch } from '../../supabase/functions/_shared/acorn-daily-circuit.mjs';

test('distinct accepted branches cross only the three proposed circuit milestones', () => {
  let state;
  const crossed = [];
  for (const branch of [1, 2, 1, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const result = recordVerifiedAcornBranch(state, '2026-11-29', branch);
    state = result.state;
    crossed.push(...result.tiersCrossed);
  }
  assert.deepEqual(crossed, [3, 6, 9]);
  assert.equal(state.branches.length, 10);
  assert.throws(() => recordVerifiedAcornBranch(state, state.day, 11), /Invalid verified branch/);
});

test('UTC rollover restores the baseline and refuses stale writes', () => {
  const previous = { day: '2026-11-29', branches: [1, 2, 3] };
  const next = recordVerifiedAcornBranch(previous, '2026-11-30', 3);
  assert.deepEqual(next, { state: { day: '2026-11-30', branches: [3] }, tiersCrossed: [] });
  assert.throws(() => recordVerifiedAcornBranch(next.state, previous.day, 4), /Invalid circuit day/);
});

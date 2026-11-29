import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMemoryMatch, revealMemoryCard } from '../../supabase/functions/_shared/memory-match-proof.mjs';

const deck = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7];

test('reveals one private card and counts a completed pair attempt once', () => {
  const initial = createMemoryMatch(deck);
  const first = revealMemoryCard(initial, 0);
  assert.deepEqual(first.visible, { index: 0, symbol: 0, complete: false });
  assert.throws(() => revealMemoryCard(first.run, 0), /cannot be turned/);
  assert.throws(() => revealMemoryCard(first.run, 16), /Invalid card/);
  const miss = revealMemoryCard(first.run, 1);
  assert.deepEqual(miss.visible, { index: 1, symbol: 1, match: false, guesses: 1, complete: false });
  assert.equal(initial.first, null);
  assert.deepEqual(miss.run.matched, []);
});

test('clears eight pairs and prevents repeat turns after a match or finish', () => {
  let state = createMemoryMatch(deck);
  for (let pair = 0; pair < 8; pair++) {
    const first = revealMemoryCard(state, pair);
    const second = revealMemoryCard(first.run, pair + 8);
    assert.equal(second.visible.guesses, pair + 1);
    assert.equal(second.visible.complete, pair === 7);
    state = second.run;
    assert.throws(() => revealMemoryCard(state, pair), /cannot be turned/);
  }
  assert.throws(() => createMemoryMatch(Array(16).fill(0)), /eight pairs/);
});

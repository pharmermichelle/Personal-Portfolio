// Private-state reducer for a future authoritative eight-pair run.
export function createMemoryMatch(deck) {
  const counts = new Map();
  if (!Array.isArray(deck) || deck.length !== 16) throw new RangeError('Expected sixteen cards');
  for (const card of deck) {
    if (!Number.isInteger(card) || card < 0 || card >= 8) throw new RangeError('Invalid card');
    counts.set(card, (counts.get(card) ?? 0) + 1);
  }
  if (counts.size !== 8 || [...counts.values()].some(count => count !== 2)) {
    throw new RangeError('Expected eight pairs');
  }
  return { deck: [...deck], first: null, matched: [], guesses: 0 };
}

export function revealMemoryCard(run, index) {
  if (!Number.isInteger(index) || index < 0 || index >= 16) throw new RangeError('Invalid card index');
  if (run.matched.length === 16 || run.first === index || run.matched.includes(index)) {
    throw new RangeError('Card cannot be turned');
  }
  if (run.first === null) {
    return { run: { ...run, first: index }, visible: { index, symbol: run.deck[index], complete: false } };
  }
  const match = run.deck[run.first] === run.deck[index];
  const matched = match ? [...run.matched, run.first, index] : run.matched;
  const guesses = run.guesses + 1;
  return {
    run: { ...run, first: null, matched, guesses },
    visible: { index, symbol: run.deck[index], match, guesses, complete: matched.length === 16 },
  };
}

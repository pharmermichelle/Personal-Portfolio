const { test } = require('node:test');
const assert = require('node:assert/strict');
const { deal, draw, accepts, move, hint } = require('../minigame/solitaire/rules.js');

test('deal includes every card once and recycles in original order', () => {
  const game = deal();
  assert.deepEqual(game.piles.slice(6).map(p => p.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(game.hidden.slice(6), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(game.piles.flat().sort((a,b) => a-b), Array.from({length: 52}, (_,i) => i));
  const stock = [...game.piles[0]];
  for (let i = 0; i < 25; i++) draw(game);
  assert.deepEqual(game.piles[0], stock);
  assert.equal(game.piles[1].length, 0);
});

function layout() {
  const game = deal();
  game.piles = game.piles.map(() => []);
  game.hidden.fill(0);
  return game;
}

test('runs obey color, rank, visibility and king restrictions, revealing exactly one card', () => {
  const game = layout();
  game.piles[6] = [9, 8, 20, 6];
  game.hidden[6] = 1;
  game.piles[7] = [22];
  game.piles[8] = [35];
  assert.equal(accepts(game, 6, 0, 9), false);
  assert.equal(accepts(game, 6, 1, 9), false);
  assert.equal(accepts(game, 6, 1, 8), false);
  assert.equal(accepts(game, 6, 3, 7), false);
  assert.deepEqual(hint(game), { from: 6, index: 1, to: 7 });
  assert.ok(move(game, 6, 1, 7));
  assert.deepEqual(game.piles[7], [22, 8, 20, 6]);
  assert.equal(game.hidden[6], 0);
  game.piles[10] = [12, 24];
  assert.ok(move(game, 10, 0, 9));
});

test('foundations accept one exposed card in suit order and allow moving back', () => {
  const game = layout();
  game.piles[1] = [1, 0];
  game.piles[6] = [15];
  assert.equal(move(game, 1, 0, 2), false);
  assert.equal(move(game, 1, 1, 3), false);
  assert.ok(move(game, 1, 1, 2));
  assert.ok(move(game, 1, 0, 2));
  assert.ok(move(game, 2, 1, 6));
  assert.deepEqual(game.piles[6], [15, 1]);
});

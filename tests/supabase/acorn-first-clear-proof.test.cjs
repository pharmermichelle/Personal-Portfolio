const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { stripTypeScriptTypes } = require('node:module');
const { test } = require('node:test');
const vm = require('node:vm');

function between(text, start, end) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'Expected the isolated board/proof source');
  return text.slice(from, to);
}

const browser = readFileSync('minigame/acorn-ascent/main.js', 'utf8');
const edge = readFileSync('supabase/functions/retro-rewards/index.ts', 'utf8');
const build = between(browser, 'const PALETTE =', 'let currentLevel =');
const proof = between(edge, 'function randomGenerator(', 'Deno.serve(');
const boards = vm.runInNewContext(build + '; levels');
const check = vm.runInNewContext(stripTypeScriptTypes('type Point = [number, number];\n' + proof) + '; validateProof');
const placements = board => board.shapes.map(({ id, target, solutionBlocks }) =>
  ({ id, row: target.row, col: target.col, blocks: solutionBlocks }));

test('all ten browser-generated solutions satisfy the existing first-clear verifier', () => {
  assert.equal(boards.length, 10);
  for (const [index, board] of boards.entries()) {
    const solution = placements(board);
    assert.equal(check(index + 1, solution), true, 'Branch ' + (index + 1));
    assert.equal(check(index + 1, solution.slice().reverse()), true);
  }
});

test('first-clear verifier rejects incomplete, duplicate, out-of-board and wrong-level proofs', () => {
  const solution = placements(boards[0]);
  assert.equal(check(1, solution.slice(1)), false);
  assert.equal(check(1, [solution[0], solution[0], solution[2]]), false);
  assert.equal(check(1, [{ ...solution[0], row: 3 }, ...solution.slice(1)]), false);
  assert.equal(check(10, solution), false);
});

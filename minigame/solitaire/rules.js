'use strict';

// Piles 0 and 1 are stock and waste, 2–5 are suit foundations, 6–12 are columns.
const Klondike = (() => {
  const suit = card => Math.floor(card / 13);
  const rank = card => card % 13;
  const red = card => suit(card) % 2 === 1;

  function deal() {
    const stock = Array.from({ length: 52 }, (_, i) => i);
    for (let i = stock.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [stock[i], stock[j]] = [stock[j], stock[i]];
    }
    const piles = Array.from({ length: 13 }, () => []);
    piles[0] = stock;
    const hidden = piles.map(() => 0);
    for (let column = 6; column < 13; column++) {
      hidden[column] = column - 6;
      for (let i = 0; i <= hidden[column]; i++) piles[column].push(stock.pop());
    }
    return { piles, hidden, moves: 0 };
  }

  function draw({ piles: [stock, waste] }) {
    if (stock.length) waste.push(stock.pop());
    else while (waste.length) stock.push(waste.pop());
  }

  // Visible column runs remain ordered by construction after each legal move.
  function accepts({ piles, hidden }, from, index, to) {
    if (from === 0 || to < 2 || from === to || index < hidden[from]) return false;
    const source = piles[from];
    const card = source[index];
    const last = index === source.length - 1;
    if (card === undefined || (from < 6 && !last)) return false;
    const dest = piles[to];
    if (to < 6) return last && suit(card) === to - 2 && rank(card) === dest.length;
    if (!dest.length) return rank(card) === 12;
    const top = dest.at(-1);
    return red(card) !== red(top) && rank(card) + 1 === rank(top);
  }

  function move(state, from, index, to) {
    if (!accepts(state, from, index, to)) return false;
    const source = state.piles[from];
    state.piles[to].push(...source.splice(index));
    if (index && index === state.hidden[from]) state.hidden[from]--;
    return true;
  }

  function hint(state) {
    const { piles, hidden } = state;
    for (let to = 2; to < 13; to++) {
      for (let from = 1; from < 13; from++) {
        if (from >= 2 && from < 6) continue;
        for (let index = hidden[from]; index < piles[from].length; index++) {
          if (!index && !piles[to].length && from >= 6 && to >= 6) continue;
          if (accepts(state, from, index, to)) return { from, index, to };
        }
      }
    }
  }

  return { deal, draw, accepts, move, hint, suit, rank, red };
})();

if (typeof module !== 'undefined') module.exports = Klondike;
if (typeof window === "undefined") globalThis.Klondike = Klondike;

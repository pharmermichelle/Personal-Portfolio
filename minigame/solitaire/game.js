'use strict';

const element = id => document.getElementById(id);
const table = element('table');
const dialog = document.querySelector('dialog');
const symbols = ['♠', '♥', '♣', '♦'];
const suits = ['spades', 'hearts', 'clubs', 'diamonds'];
const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const { suit, rank, red, accepts } = Klondike;
const historyStack = [];
let game, selected;

function pileName(pile) {
  if (pile === 1) return 'discard';
  if (pile < 6) return suits[pile - 2] + ' foundation';
  return 'column ' + (pile - 5);
}

function nameOf(card) {
  return ranks[rank(card)] + ' of ' + suits[suit(card)];
}

function render(message, focusPile) {
  const { piles, hidden } = game;
  const count = piles.slice(2, 6).reduce((sum, pile) => sum + pile.length, 0);
  const won = count === 52;
  element('message').textContent = won ? 'You won in ' + game.moves + ' moves!' : message;
  element('stats').textContent = game.moves + (game.moves === 1 ? ' move · ' : ' moves · ') + count + '/52';
  element('undo').disabled = !historyStack.length;
  element('hint').disabled = won;
  element('won').hidden = !won;
  table.replaceChildren();

  piles.forEach((cards, pile) => {
    const stack = document.createElement('div');
    stack.className = 'pile';
    table.append(stack);

    function button(index, label, style, markup) {
      const control = document.createElement('button');
      control.className = 'card ' + style;
      control.disabled = won;
      control.setAttribute('aria-label', label);
      control.innerHTML = markup;
      control.onclick = () => choose(pile, index);
      if (selected?.from === pile && index >= selected.index) {
        control.classList.add('selected');
        control.setAttribute('aria-pressed', 'true');
      }
      if (selected && index === cards.length - 1 && accepts(game, selected.from, selected.index, pile)) {
        control.classList.add('target');
      }
      stack.append(control);
      return control;
    }

    if (pile === 0) {
      const stock = cards.length;
      const draw = button(-1, stock ? (drawCount === 3 ? 'Draw up to three cards, ' : 'Draw card, ') + stock + ' left' : 'Recycle discard',
        stock ? 'back' : 'empty', stock ? '<strong>' + stock + '</strong>' : '↻');
      draw.disabled = !stock && !piles[1].length;
      draw.dataset.retroPerfAction = '';
    } else if (!cards.length) {
      const mark = pile === 1 ? '–' : pile < 6 ? symbols[pile - 2] : 'K';
      button(-1, 'Empty ' + pileName(pile), 'empty', mark).disabled = pile === 1;
    } else {
      cards.forEach((card, index) => {
        const top = index === cards.length - 1;
        if (!top && pile < 6) return;
        if (index < hidden[pile]) {
          const back = document.createElement('div');
          back.className = 'card back hidden';
          stack.append(back);
          return;
        }
        const symbol = symbols[suit(card)];
        const label = nameOf(card) + ', ' + pileName(pile);
        button(index, label, (red(card) ? 'red ' : '') + (top ? '' : 'covered'),
          ranks[rank(card)] + symbol + (top ? '<span>' + symbol + '</span>' : ''));
      });
    }
  });
  if (won) element('again').focus();
  else if (focusPile !== undefined) {
    const stack = table.children[focusPile];
    const focus = stack.querySelector('.selected') || stack.lastElementChild;
    (focus.disabled ? element('undo') : focus).focus({ preventScroll: true });
  }
}

const saveKey = 'retro.solitaire.deal.v1';
const actions = [];
let drawCount = 1;
let resumed = false;

function record(action) {
  historyStack.push(structuredClone(game));
  if (historyStack.length > 100) historyStack.shift();
  actions.push(action);
  game.moves++;
  selected = null;
}

function save() {
  const note = element('save-status');
  try {
    if (!game.moves || game.piles.slice(2, 6).every(p => p.length === 13)) {
      localStorage.removeItem(saveKey);
    } else {
      localStorage.setItem(saveKey, JSON.stringify({ initial, drawCount, actions }));
    }
    note.hidden = !resumed;
    note.textContent = resumed ? 'Resumed locally · Start a new deal for verified rewards.' : '';
  } catch {
    note.hidden = false;
    note.textContent = 'Browser storage unavailable. Progress may not be saved.';
  }
}

// Rebuild from legal actions instead of trusting a serialized board or reward token.
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (!saved) return false;
    const { piles, hidden } = saved.initial;
    const cards = piles.flat();
    if (![1, 3].includes(saved.drawCount) || saved.initial.moves !== 0 ||
        !Array.isArray(saved.actions) || !saved.actions.length || saved.actions.length > 12000 ||
        piles.length !== 13 || hidden.length !== 13 || cards.length !== 52 ||
        new Set(cards).size !== 52 || cards.some(c => !Number.isInteger(c) || c < 0 || c > 51) ||
        piles.some((pile, i) => !Array.isArray(pile) || pile.length !== (i === 0 ? 24 : Math.max(0, i - 5)) ||
          hidden[i] !== Math.max(0, i - 6))) return false;
    initial = saved.initial;
    drawCount = saved.drawCount;
    game = structuredClone(initial);
    for (const action of saved.actions) {
      if (typeof action === 'number') {
        if (action !== batchSize() || (!game.piles[0].length && !game.piles[1].length)) return false;
        drawBatch();
      } else {
        if (!Array.isArray(action) || action.length !== 3 || !action.every(Number.isInteger) ||
            !accepts(game, ...action)) return false;
        record(action);
        Klondike.move(game, ...action);
      }
    }
    resumed = true;
    rewards.begin();
    showMode();
    save();
    render('Saved deal restored.');
    return true;
  } catch { return false; }
}

function batchSize() {
  return Math.min(drawCount, game.piles[0].length) || 1; // Recycling is one action.
}

function drawBatch() {
  const count = batchSize();
  record(count);
  for (let i = 0; i < count; i++) Klondike.draw(game);
}

function showMode() {
  element('mode').textContent = 'Draw ' + drawCount;
  element('switch').textContent = drawCount === 1 ? 'Deal draw-three' : 'Deal draw-one';
}

const rewards = verifiedRun('solitaire', ({opening}) => {
  if (resumed) return;
  initial = opening;
  start(true);
});
function choose(pile, index) {
  rewards.begin();
  const cards = game.piles[pile];
  if (pile === 0) {
    const recycle = !cards.length;
    drawBatch();
    save();
    render(recycle ? 'Deck recycled.' : 'Drew ' + nameOf(game.piles[1].at(-1)) + '.', 0);
    return;
  }
  if (selected) {
    const { from, index: start } = selected;
    if (from === pile && start === index) {
      selected = null;
      return render('Selection cleared.', pile);
    }
    if (accepts(game, from, start, pile)) {
      const card = game.piles[from][start];
      record([from, start, pile]);
      Klondike.move(game, from, start, pile);
      save();
      if (!resumed && game.piles.slice(2, 6).every(p => p.length === 13)) {
        // The verifier replays one stock operation per draw, including partial batches.
        const proof = actions.flatMap(a => typeof a === 'number' ? Array(a).fill('draw') : [a]);
        void rewards.finish(proof);
      }
      return render('Moved ' + nameOf(card) + ' to ' + pileName(pile) + '.', pile);
    }
    if (index < 0) return render('That card cannot go there. Try another move.', from);
  }
  if (index < 0) return render('Select a card first.', pile);
  selected = { from: pile, index };
  const available = game.piles.some((_, to) => accepts(game, pile, index, to));
  render(nameOf(cards[index]) + (available ? ' selected. Choose a highlighted pile.' : ' has no legal move.'), pile);
}

let initial;
function start(restart = false) {
  actions.length = 0;
  if (!restart) {
    resumed = false;
    initial = Klondike.deal();
    void rewards.prepare();
  }
  game = structuredClone(initial);
  historyStack.length = 0;
  selected = null;
  showMode();
  save();
  render(drawCount === 1 ? 'Draw one card or select a face-up card to move.' : 'Draw up to three cards or select a face-up card.');
}

element('undo').onclick = () => {
  actions.pop();
  game = historyStack.pop();
  save();
  selected = null;
  render('Last move undone.', 0);
};
element('hint').onclick = () => {
  rewards.begin();
  selected = Klondike.hint(game);
  if (selected) {
    const { from, index, to } = selected;
    render('Try ' + nameOf(game.piles[from][index]) + ' on ' + pileName(to) + '.', from);
  } else {
    render(game.piles[0].length ? 'Try drawing a card.' : 'Try recycling, moving a foundation card back or starting a new deal.');
  }
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && selected && !dialog.open) {
    const pile = selected.from;
    selected = null;
    render('Selection cleared.', pile);
  }
});
element('new').onclick = () => {
  if (game.moves) {
    dialog.returnValue = '';
    dialog.showModal();
  } else start();
};
element('mode').onclick = () => {
  dialog.returnValue = '';
  dialog.showModal();
};
dialog.onclose = () => {
  const choice = dialog.returnValue;
  if (choice === 'switch') drawCount = drawCount === 1 ? 3 : 1;
  if (['switch', 'deal', 'restart'].includes(choice)) start(choice === 'restart');
};
element('again').onclick = () => { start(); table.querySelector('button').focus(); };

if (!restore()) {
  drawCount = 1;
  start();
}
performance.mark('retro-game-playable');

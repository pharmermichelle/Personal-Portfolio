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
      const draw = button(-1, stock ? 'Draw card, ' + stock + ' left' : 'Recycle discard',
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

function record() {
  historyStack.push(structuredClone(game));
  if (historyStack.length > 100) historyStack.shift();
  game.moves++;
  selected = null;
}

const proof = [];
const rewards = verifiedRun('solitaire', ({opening}) => {
  initial = opening;
  start(true);
});
function choose(pile, index) {
  rewards.begin();
  const cards = game.piles[pile];
  if (pile === 0) {
    const recycle = !cards.length;
    record();
    proof.push('draw');
    Klondike.draw(game);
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
      record();
      proof.push([from,start,pile]);
      Klondike.move(game, from, start, pile);
      if (game.piles.slice(2,6).every(p => p.length===13)) void rewards.finish(proof);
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
  proof.length = 0;
  if (!restart) {
    initial = Klondike.deal();
    void rewards.prepare();
  }
  game = structuredClone(initial);
  historyStack.length = 0;
  selected = null;
  render('Draw one card or select a face-up card to move.');
}

element('undo').onclick = () => {
  proof.pop();
  game = historyStack.pop();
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
dialog.onclose = () => { if (dialog.returnValue === "deal" || dialog.returnValue === "restart") start(dialog.returnValue === "restart"); };
element('again').onclick = () => { start(); table.querySelector('button').focus(); };

start();
performance.mark('retro-game-playable');

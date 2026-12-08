const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../minigame/inbox-hero.html'), 'utf8');
const script = html.match(/<script>\s*(const messages = \[.*?function toggleInstructions\(\) \{[\s\S]*?\n      \})\s*<\/script>/s);
assert.ok(script, 'Inbox Hero inline gameplay script is available');

function boot(saved, blocked = false) {
  const values = new Map(saved == null ? [] : [['retro-inbox-hero-checkpoint-v1', saved]]);
  const elements = new Map();
  let timerId = 0;
  const intervals = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      textContent: '', innerHTML: '', scrollTop: 0, scrollHeight: 0,
      style: {}, classList: { add() {}, remove() {} },
      children: [], appendChild(child) { this.children.push(child); },
      addEventListener(type, fn) { this[type] = fn; }
    });
    return elements.get(id);
  };
  const context = {
    document: { getElementById: element, createElement: () => ({
      classList: { add() {} }, textContent: ''
    }) },
    localStorage: {
      getItem: key => { if (blocked) throw Error('blocked'); return values.get(key) ?? null; },
      setItem: (key, value) => { if (blocked) throw Error('blocked'); values.set(key, value); }
    },
    setInterval: fn => { const id = ++timerId; intervals.set(id, fn); return id; },
    clearInterval: id => intervals.delete(id),
    setTimeout: () => 0,
    Math
  };
  vm.createContext(context);
  vm.runInContext(script[1], context);
  return { context, element, intervals, values, act: action => vm.runInContext('handleAction(' + JSON.stringify(action) + ')', context) };
}

test('fresh run creates one active timer and saves a correct decision', () => {
  const h = boot();
  assert.equal(h.intervals.size, 1);
  const correct = vm.runInContext('currentMessage.type', h.context);
  h.act(correct);
  const saved = JSON.parse(h.values.get('retro-inbox-hero-checkpoint-v1'));
  assert.deepEqual(saved, { version: 1, score: 10, lives: 3 });
});

test('reload restores score and lives without restoring a transient message', () => {
  const h = boot(JSON.stringify({ version: 1, score: 35, lives: 2 }));
  assert.equal(h.element('score').textContent, 'Score: 35');
  assert.match(h.element('lives').textContent, /🤍/);
  assert.match(h.element('inbox-save-status').textContent, /restored/);
  assert.equal(h.intervals.size, 1);
});

test('completed run stays stopped until New Run is selected', () => {
  const h = boot(JSON.stringify({ version: 1, score: 15, lives: 0 }));
  assert.equal(h.intervals.size, 0);
  assert.match(h.element('game-over').textContent, /Start a new run/);
  h.element('inbox-new-run').click();
  assert.equal(h.intervals.size, 1);
  assert.deepEqual(JSON.parse(h.values.get('retro-inbox-hero-checkpoint-v1')), { version: 1, score: 0, lives: 3 });
});

test('corrupt checkpoint and unavailable storage do not crash gameplay', () => {
  const corrupt = boot('{broken');
  assert.match(corrupt.element('inbox-save-status').textContent, /invalid/);
  const blocked = boot(null, true);
  const correct = vm.runInContext('currentMessage.type', blocked.context);
  blocked.act(correct);
  assert.match(blocked.element('inbox-save-status').textContent, /unavailable/);
});

test('restarting a running game does not duplicate timers', () => {
  const h = boot();
  h.element('inbox-new-run').click();
  h.element('inbox-new-run').click();
  assert.equal(h.intervals.size, 1);
});

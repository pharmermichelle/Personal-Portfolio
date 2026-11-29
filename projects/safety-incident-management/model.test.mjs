import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seed, update, date, summary, latestRecords } from './model.mjs';

const today = date();
test('incident resolution requires investigation and completed improvement work', () => {
  let state = seed();
  const change = (type, values, actionId) => { state = update(state, { type, id: 2, values, actionId }, today); };
  assert.throws(() => change('resolve', { resolution: 'Verified' }), /root cause/);
  change('investigate', { findings: 'Look-alike label', cause: 'Shared staging bins', department: 'Pharmacy' });
  change('action', { title: 'Separate staging bins', owner: 'Pharmacy', due: today, type: 'Preventive' });
  assert.throws(() => change('resolve', { resolution: 'Verified' }), /complete/);
  change('complete', { evidence: 'Label separation checked' }, state.incidents[1].actions[0].id);
  change('resolve', { resolution: 'Verified after shift simulation' });
  assert.equal(state.incidents[1].status, 'Resolved');
  assert.equal(summary(state, today).resolved, 1);
});

test('near misses do not reset incident days and a future occurrence is rejected', () => {
  const state = seed();
  const values = { title: 'Demo catch', type: 'Near miss', occurred: today };
  const updated = update(state, { type: 'report', values }, today);
  assert.equal(summary(updated, today).daysSince, 5);
  assert.equal(summary(updated, today).nearMisses, 2);
  assert.throws(() => update(state, { type: 'report', values: { ...values, occurred: date(1) } }, today), /earlier/);
});

test('recurrence keeps history while SOP acknowledgment applies to one version', () => {
  let state = seed();
  state = update(state, { type: 'register', register: 'Equipment', values: {
    name: 'demo infusion pump a3', detail: 'Service passed', recorded: today, due: date(10)
  } }, today);
  assert.equal(state.logs.Equipment.length, 2);
  assert.equal(latestRecords(state.logs.Equipment).length, 1);
  state = update(state, { type: 'version', id: 2, values: { text: 'Add battery check' } }, today);
  assert.deepEqual(state.sops[0].versions[1].acknowledgments, []);
  state = update(state, { type: 'ack', id: 2, values: { owner: 'Pharmacy' } }, today);
  assert.deepEqual(state.sops[0].versions[0].acknowledgments, ['Facilities']);
  assert.deepEqual(state.sops[0].versions[1].acknowledgments, ['Pharmacy']);
});

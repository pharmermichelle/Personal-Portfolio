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
  assert.throws(() => change('resolve', { resolution: 'Verified' }), /Complete all assigned/);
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

test('investigation revisions retain the previous and updated values without mutating the input', () => {
  const start = seed();
  const original = start.incidents[0];
  const now = new Date('2026-11-30T16:30:00Z');
  const values = { findings: '  Battery failed during a simulated test.  ', cause: 'Checklist omitted runtime testing.', department: 'Quality & Safety' };
  const revised = update(start, { type: 'investigate', id: 1, values }, today, now);
  assert.deepEqual(revised.incidents[0].investigationRevisions, [{
    timestamp: '2026-11-30T16:30:00.000Z',
    previous: { findings: original.findings, cause: original.cause, department: original.department },
    updated: { ...values, findings: values.findings.trim() }
  }]);
  assert.equal(start.incidents[0].investigationRevisions, undefined);
  assert.equal(update(start, { type: 'investigate', id: 2, values }, today, now).incidents[1].investigationRevisions, undefined);
  assert.deepEqual(update(revised, { type: 'investigate', id: 1, values }, today, now), revised);
  const again = update(revised, { type: 'investigate', id: 1, values: { ...values, cause: 'A revised cause' } }, today, now);
  assert.equal(again.incidents[0].investigationRevisions.length, 2);
  assert.equal(again.incidents[0].investigationRevisions[0].previous.cause, values.cause);
});

test('model rejects invalid investigation, completion, and resolution documentation', () => {
  const state = seed();
  const change = (source, type, values) => update(source, { type, id: 1, actionId: 3, values }, today);
  for (const invalid of ['', '  \t', null, undefined, false, 42, {}, [], 'X'.repeat(701)]) {
    assert.throws(() => change(state, 'complete', { evidence: invalid }), /Completion evidence/);
    assert.throws(() => change(state, 'investigate', { findings: invalid, cause: 'A cause', department: 'Facilities' }), /Investigation findings/);
    assert.throws(() => change(state, 'investigate', { findings: 'A finding', cause: invalid, department: 'Facilities' }), /Root cause/);
  }
  const done = change(state, 'complete', { evidence: '  Simulated runtime confirmed.  ' });
  assert.equal(done.incidents[0].actions[0].evidence, 'Simulated runtime confirmed.');
  for (const invalid of ['', ' ', null, undefined, false, 42, {}, [], 'X'.repeat(701)]) {
    assert.throws(() => change(done, 'resolve', { resolution: invalid }), /Resolution summary/);
  }
  const withExtra = change(done, 'action', { title: 'Separate check', due: today, owner: 'Facilities', type: 'Preventive' });
  assert.throws(() => change(withExtra, 'resolve', { resolution: 'Documented' }), /Complete all assigned/);
  const reopenedEvidence = structuredClone(done);
  delete reopenedEvidence.incidents[0].actions[0].evidence;
  assert.throws(() => change(reopenedEvidence, 'resolve', { resolution: 'Documented' }), /evidence/);
  const repaired = change(reopenedEvidence, 'complete', { evidence: 'Recovered simulated evidence.' });
  assert.match(repaired.incidents[0].history[0], /^Completion evidence recorded/);
  assert.throws(() => change(repaired, 'complete', { evidence: 'Duplicate' }), /already closed/);
  assert.equal(change(repaired, 'resolve', { resolution: '  Verified  ' }).incidents[0].resolution, 'Verified');
});

test('dashboard date ranges exclude future reports and use local-date boundaries', () => {
  const now = new Date(2026, 10, 30, 12);
  const state = seed(now);
  state.incidents = [0, 29, 30, 59, 60, -1].map(age => ({
    type: 'Near miss', status: 'Resolved', occurred: date(-age, now), actions: []
  }));
  assert.deepEqual(summary(state, date(0, now)), {
    last30: 2, preceding30: 2, open: 0, nearMisses: 6, daysSince: null, overdue: 0, resolved: 6
  });
});

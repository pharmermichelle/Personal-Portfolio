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

test('investigation revisions preserve both snapshots and timestamps without inventing history', () => {
  const original = seed();
  const incident = original.incidents[0];
  assert.equal(incident.investigationRevisions, undefined);
  const updated = { findings: '  Turnover log reviewed ', cause: 'Checklist example unclear', department: 'Quality & Safety' };
  const timestamp = new Date('2026-11-30T16:45:04Z');
  const event = { type: 'investigate', id: incident.id, values: updated };
  const next = update(original, event, today, timestamp);
  const reloaded = JSON.parse(JSON.stringify(next));
  const first = reloaded.incidents[0].investigationRevisions[0];
  assert.deepEqual(first, {
    timestamp: timestamp.toISOString(),
    previous: { findings: incident.findings, cause: incident.cause, department: incident.department },
    updated: { ...updated, findings: updated.findings.trim() }
  });
  assert.deepEqual(reloaded.incidents[0].history.slice(1), incident.history);
  assert.equal(incident.investigationRevisions, undefined);
  assert.deepEqual(update(reloaded, event, today, timestamp), reloaded);
  const again = update(reloaded, { ...event, values: { ...updated, department: 'Pharmacy' } }, today, new Date('2026-11-30T17:00:00Z'));
  assert.deepEqual(again.incidents[0].investigationRevisions[0].previous, first.updated);
  assert.deepEqual(again.incidents[0].investigationRevisions[1], first);

  const firstInvestigation = update(original, { ...event, id: 2 }, today, timestamp);
  assert.equal(firstInvestigation.incidents[1].investigationRevisions, undefined);
});

test('model rejects blank or non-string findings, cause, evidence and resolution atomically', () => {
  const state = seed();
  const change = (type, values) => update(state, { type, id: 1, actionId: 3, values }, today);
  const original = structuredClone(state);
  for (const blank of ['', ' \t\n ', null, 12, undefined]) {
    const investigation = { findings: 'Finding', cause: 'Cause', department: 'Facilities' };
    assert.throws(() => change('investigate', { ...investigation, findings: blank }), /Investigation findings/);
    assert.throws(() => change('investigate', { ...investigation, cause: blank }), /Root cause/);
    assert.throws(() => change('complete', { evidence: blank }), /Completion evidence/);
    const complete = change('complete', { evidence: '  Runtime confirmed  ' });
    assert.equal(complete.incidents[0].actions[0].evidence, 'Runtime confirmed');
    assert.throws(() => update(complete, { type: 'resolve', id: 1, values: { resolution: blank } }, today), /Resolution summary/);
  }
  assert.deepEqual(state, original);
});

test('legacy completion without evidence blocks closure until evidence is explicitly supplied', () => {
  const state = seed();
  const action = state.incidents[0].actions[0];
  action.done = true;
  state.incidents[0].actions.push({ id: 8, title: 'Check staging log', done: true, evidence: 'Log reviewed' });
  const resolve = { type: 'resolve', id: 1, values: { resolution: ' Verified in simulation ' } };
  for (const invalid of [undefined, ' ', null, true]) {
    action.evidence = invalid;
    assert.throws(() => update(state, resolve, today), /completion evidence for every completed action/);
  }
  delete action.evidence;
  const saved = JSON.parse(JSON.stringify(state));
  assert.equal(Object.hasOwn(saved.incidents[0].actions[0], 'evidence'), false);
  const complete = { type: 'complete', id: 1, actionId: 3, values: { evidence: 'Runtime observed' } };
  const repaired = update(saved, complete, today);
  assert.match(repaired.incidents[0].history[0], /^Completion evidence recorded/);
  assert.throws(() => update(repaired, complete, today), /already closed/);
  assert.equal(update(repaired, resolve, today).incidents[0].resolution, 'Verified in simulation');
  for (const field of ['findings', 'cause']) {
    const incomplete = structuredClone(repaired);
    incomplete.incidents[0][field] = '  ';
    assert.throws(() => update(incomplete, resolve, today), /findings and root cause/);
  }
  assert.equal(saved.incidents[0].actions[0].evidence, undefined);
});

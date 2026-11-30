import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seed, update, metrics, flagship, hour } from './model.mjs';

const now = Date.parse('2026-11-30T15:00:00Z');
const nextUpdate = new Date(now + hour).toISOString();
const escalate = { title: 'Workshop check-in failure', owner: 'Jordan Ellis', severity: 'Major', impact: 'Members cannot confirm check-in.', nextUpdate, related: ['T-102', 'T-103'] };

test('creation, assignment, waiting and resolution enforce ticket inputs', () => {
  let state = seed(now);
  const original = state;
  state = update(state, { type: 'create', values: {
    subject: 'Demo question', report: 'Where do I check in?', memberId: 'M-1', eventId: 'E-1',
    priority: 'Routine', owner: 'Unassigned', channel: 'Event desk'
  } }, now);
  const id = state.tickets[0].id;
  const triage = (status, outcome) => ({ type: 'triage', id, values: { status, outcome, owner: 'Avery Chen', priority: 'High' } });
  assert.equal(id, 'T-105');
  assert.equal(original.tickets.length, 4);
  assert.throws(() => update(state, triage('Waiting', ''), now), /next action/);
  state = update(state, triage('Waiting', 'Confirm the event registration'), now);
  assert.equal(state.tickets[0].nextAction, 'Confirm the event registration');
  assert.throws(() => update(state, triage('Resolved', 'Done'), now), /member reply/);
  state = update(state, { type: 'communication', id, values: { kind: 'Member reply', message: 'Please open the event page.' } }, now);
  state = update(state, triage('Resolved', 'Confirmed event access'), now);
  assert.equal(state.tickets[0].status, 'Resolved');
  assert.equal(metrics(state, now).open, 4);
});

test('only member replies change first-response metrics', () => {
  let state = seed(now);
  const result = () => metrics(state, now);
  assert.equal(result().overdue, 1);
  state = update(state, { type: 'communication', id: flagship, values: { kind: 'Internal note', message: 'Checking the reports.' } }, now);
  assert.equal(result().overdue, 1);
  assert.equal(result().responseSample, 1);
  state = update(state, { type: 'communication', id: flagship, values: { kind: 'Member reply', message: 'We are investigating.' } }, now);
  assert.equal(result().overdue, 0);
  assert.equal(result().firstReplyHours, 2);
  assert.equal(result().withinTarget, 1);
  assert.equal(result().targetSample, 2);
});

test('incident linkage and resolution are guarded and reflected on the dashboard', () => {
  let state = seed(now);
  assert.throws(() => update(state, { type: 'escalate', id: flagship, values: { ...escalate, related: ['T-104'] } }, now), /same event/);
  state = update(state, { type: 'escalate', id: flagship, values: { ...escalate, related: [...escalate.related, flagship] } }, now);
  const id = state.incidents[0].id;
  assert.equal(state.tickets.filter(item => item.incidentId === id).length, 3);
  assert.throws(() => update(state, { type: 'escalate', id: flagship, values: escalate }, now), /unavailable/);
  assert.equal(metrics(state, now + hour).updatesDue, 1);
  assert.throws(() => update(state, { type: 'monitor', id, values: { message: 'Recovered' } }, now), /community update/);
  state = update(state, { type: 'advisory', id, values: { message: 'Investigating', nextUpdate } }, now);
  state = update(state, { type: 'monitor', id, values: { message: 'Confirmation restored for one fixture' } }, now);
  assert.throws(() => update(state, { type: 'resolve', id, values: { verification: '', message: 'Resolved' } }, now), /verification evidence/);
  state = update(state, { type: 'resolve', id, values: { verification: 'Two fictional confirmations checked', message: 'Check-in restored' } }, now + hour / 2);
  assert.equal(state.incidents[0].status, 'Resolved');
  assert.equal(state.incidents[0].activity[0].kind, 'Final community update');
  assert.equal(metrics(state, now + hour).activeIncidents, 0);
  assert.equal(metrics(state, now + hour).resolutionHours, 1.25);
  assert.equal(state.tickets[0].status, 'Open');
});

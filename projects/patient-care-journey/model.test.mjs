import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocker, checklist, day, metrics, owners, payers, seed, services, update, workItems } from './model.mjs';

const now = new Date(2026, 10, 29, 12);
const appointment = { slot: day(2, now) + 'T11:00', mode: 'Telehealth' };

test('new referral progresses through every stage with gates and an owned reminder', () => {
  const original = seed(now);
  let state = update(original, {
    type: 'intake',
    values: { name: 'Demo Casey', source: 'Demo Clinic', service: services[0], owner: owners[0], payer: payers[0], priority: 'Routine' }
  }, now);
  const patient = () => state.patients[0];
  const apply = (type, values, taskId) => {
    state = update(state, { type, values, taskId, patientId: patient().id }, now);
  };
  assert.equal(original.patients.length, 8);
  assert.equal(patient().id, 'PC-1009');
  assert.throws(() => apply('advance'), /Accept/);
  apply('referral', { referral: 'Accepted', owner: owners[1], priority: 'High' });
  apply('advance');
  apply('coverage', { verification: 'Verified', authorization: 'Denied' });
  assert.throws(() => apply('advance'), /approval/);
  apply('coverage', { verification: 'Verified', authorization: 'Approved', reference: 'DEMO-123' });
  apply('advance');
  assert.throws(() => apply('advance'), /appointment/);
  apply('appointment', appointment);
  apply('advance');
  assert.throws(() => apply('advance'), /checklist/);
  apply('onboarding', { checks: checklist });
  apply('communication', { channel: 'Phone', note: 'Demo confirmation' });
  apply('advance');
  const reminder = patient().tasks[0];
  assert.equal(reminder.owner, owners[1]);
  assert.equal(reminder.due, day(3, now));
  assert.throws(() => apply('advance'), /open work/);
  apply('complete', undefined, reminder.id);
  apply('advance');
  assert.equal(patient().stage, 5);
  assert.equal(patient().history[0].detail, 'Moved to Closed');
  assert.ok(patient().history.some(event => event.kind === 'Communication'));
  assert.throws(() => apply('communication'), /closed/);
});

test('booking rejects invalid, past, and conflicting slots and allows rescheduling', () => {
  let state = seed(now);
  const patient = state.patients.find(item => item.stage === 2);
  const book = slot => {
    state = update(state, { type: 'appointment', patientId: patient.id, values: { slot, mode: 'In person' } }, now);
  };
  assert.throws(() => book('invalid'), /future/);
  assert.throws(() => book(day(0, now) + 'T11:00'), /future/);
  book(appointment.slot);
  const other = state.patients.find(item => item.stage === 1);
  other.service = patient.service;
  other.verification = 'Verified';
  other.authorization = 'Approved';
  assert.throws(() => update(state, { type: 'appointment', patientId: other.id, values: appointment }, now), /specialty/);
  book(day(3, now) + 'T11:30');
  assert.match(state.patients.find(item => item.id === patient.id).history[0].detail, /Rescheduled/);
});

test('resolving an overdue escalation updates queue ordering and metrics', () => {
  const state = seed(now);
  const activity = workItems(state, day(0, now))[0];
  assert.equal(activity.type, 'Escalation');
  assert.equal(activity.overdue, true);
  assert.deepEqual(metrics(state, day(0, now)), { active: 7, coverage: 2, scheduled: 1, overdue: 1, escalations: 1, closed: 1 });
  const next = update(state, { type: 'complete', patientId: activity.patient.id, taskId: activity.id }, now);
  assert.equal(metrics(next, day(0, now)).overdue, 0);
  assert.equal(metrics(next, day(0, now)).escalations, 0);
  assert.match(next.patients[0].history[0].detail, /Resolved/);
  assert.match(blocker(next.patients[0], now), /approval/);
});

test('operation metrics recalculate with newly recorded decisions, queue age, and stage breaches', async () => {
  const { operationsMetrics } = await import('./operations.mjs');
  const { stages } = await import('./model.mjs');
  let state = seed(now);
  const stats = () => operationsMetrics(state, day(0, now), stages, owners);
  const patient = state.patients.find(item => item.name === 'Lucas Reed');
  const before = stats();
  assert.equal(before.referral.count, 3);
  assert.equal(before.appointment.count, 3);
  assert.notEqual(before.appointment.median, before.referral.median);
  assert.ok(before.pipeline.find(item => item.stage === 'Coverage').late >= 1);
  state = update(state, { type: 'coverage', patientId: patient.id, values: { verification: 'Verified', authorization: 'Approved' } }, now);
  assert.equal(stats().authorization.count, before.authorization.count + 1);
  state = update(state, { type: 'complete', patientId: patient.id, taskId: patient.tasks[0].id }, now);
  assert.equal(stats().queueLength, before.queueLength - 1);
});

test('appeals, handoffs, cancellations, payer changes and no-shows preserve history', () => {
  let state = seed(now);
  const patientId = state.patients[0].id;
  const patient = () => state.patients[0];
  const change = (type, values) => { state = update(state, { type, patientId, values }, now); };
  change('appeal', { status: 'Submitted', note: 'Fictional supporting documentation attached' });
  assert.throws(() => change('coverage', { verification: 'Verified', authorization: 'Approved' }), /pending appeal/);
  change('appeal', { status: 'Overturned', note: 'Simulated reversal' });
  assert.equal(patient().authorization, 'Approved');
  change('handoff', { department: 'Scheduling', owner: owners[2], note: 'Arrange initial appointment' });
  assert.equal(patient().owner, owners[2]);
  change('advance');
  change('appointment', appointment);
  assert.throws(() => change('visit-outcome', { outcome: 'No-show', note: 'Not yet' }), /after the booked start/);
  change('visit-outcome', { outcome: 'Cancelled', note: 'Fictional request' });
  assert.equal(patient().appointment, null);
  change('appointment', appointment);
  change('payer', { payer: payers[1], note: 'Simulated eligibility change' });
  assert.equal(patient().stage, 1);
  assert.equal(patient().appointment, null);
  assert.equal(patient().verification, 'Pending');
  const missed = state.patients.find(item => item.stage === 4);
  state = update(state, { type: 'visit-outcome', patientId: missed.id, values: { outcome: 'No-show', note: 'Fictional outreach needed' } }, now);
  assert.equal(state.patients.find(item => item.id === missed.id).stage, 2);
  assert.match(patient().history[0].detail, /released/);
});

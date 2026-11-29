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

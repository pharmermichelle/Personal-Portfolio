import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocker, checklist, day, metrics, appointmentWindow, restoreState, owners, payers, seed, services, update, workItems } from './model.mjs';

const now = new Date(2026, 10, 29, 12);
const appointment = { slot: day(2, now) + 'T11:00', mode: 'Telehealth' };

test('new referral progresses through every stage with gates and an owned reminder', () => {
  const original = seed(now);
  let state = update(original, {
    type: 'intake',
    values: { name: 'Demo Casey', source: 'Demo Clinic', service: services[0], owner: owners[0], payer: payers[0], priority: 'Routine' }
  }, now);
  const patient = () => state.patients[0];
  const apply = (type, values, taskId, at = now) => {
    state = update(state, { type, values, taskId, patientId: patient().id }, at);
  };
  assert.equal(original.patients.length, 9);
  assert.equal(patient().id, 'PC-1010');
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
  const outcome = { outcome: 'Attended', note: 'Simulated visit', appointmentId: patient().appointment.id };
  assert.throws(() => apply('visit-outcome', outcome), /after the booked start/);
  assert.throws(() => apply('advance'), /attendance/);
  const afterVisit = new Date(appointment.slot);
  apply('visit-outcome', outcome, undefined, afterVisit);
  apply('advance', undefined, undefined, afterVisit);
  assert.throws(() => apply('advance', undefined, undefined, afterVisit), /follow-up/);
  apply('follow-up-note', { note: 'Post-visit summary', appointmentId: patient().appointment.id }, undefined, afterVisit);
  const reminder = patient().tasks[0];
  assert.equal(reminder.owner, owners[1]);
  assert.equal(reminder.due, day(3, now));
  assert.throws(() => apply('advance'), /open work/);
  apply('complete', undefined, reminder.id, afterVisit);
  apply('advance', undefined, undefined, afterVisit);
  assert.equal(patient().stage, 5);
  assert.equal(patient().history[0].detail, 'Moved to Closed');
  assert.ok(patient().history.some(event => event.kind === 'Communication'));
  assert.throws(() => apply('communication'), /closed/);
});

test('booking rejects invalid, past, and conflicting slots and allows rescheduling', () => {
  let state = seed(now);
  const patient = state.patients.find(item => item.stage === 2);
  const book = slot => {
    state = update(state, { type: 'appointment', patientId: patient.id, values: { slot, mode: 'In person', expectedId: state.patients.find(row => row.id === patient.id).appointment?.id } }, now);
  };
  assert.throws(() => book('invalid'), /future/);
  assert.throws(() => book(day(0, now) + 'T11:00'), /future/);
  book(appointment.slot);
  const other = state.patients.find(item => item.stage === 1);
  other.stage = 2;
  other.service = patient.service;
  other.verification = 'Verified';
  other.authorization = 'Approved';
  assert.throws(() => update(state, { type: 'appointment', patientId: other.id, values: { ...appointment, slot: appointment.slot + ':00' } }, now), /specialty/);
  book(day(3, now) + 'T11:30');
  assert.match(state.patients.find(item => item.id === patient.id).history[0].detail, /Rescheduled/);
});

test('resolving an overdue escalation updates queue ordering and metrics', () => {
  const state = seed(now);
  const activity = workItems(state, day(0, now))[0];
  assert.equal(activity.type, 'Escalation');
  assert.equal(activity.overdue, true);
  assert.deepEqual(metrics(state, now), { active: 8, coverage: 2, scheduled: 1, awaitingOutcome: 1, overdue: 1, escalations: 1, closed: 1 });
  const next = update(state, { type: 'complete', patientId: activity.patient.id, taskId: activity.id }, now);
  assert.equal(metrics(next, now).overdue, 0);
  assert.equal(metrics(next, now).escalations, 0);
  assert.match(next.patients[0].history[0].detail, /Resolved/);
  assert.match(blocker(next.patients[0], now), /approval/);
});

test('timestamp windows, rescheduling and stale outcomes remain consistent at midnight', () => {
  const at = new Date(2026, 10, 29, 23, 59);
  let state = seed(at);
  const id = 'PC-1003';
  const change = (type, values, time = at) => { state = update(state, { type, patientId: id, values }, time); };
  const patient = () => state.patients.find(row => row.id === id);
  const slot = day(1, at) + 'T00:00';
  const midnight = new Date(slot);
  change('appointment', { slot, mode: 'In person' });
  const original = patient().appointment.id;
  change('appointment', { slot, mode: 'Telehealth', expectedId: original });
  assert.equal(patient().history.find(event => event.appointment?.outcome === 'Superseded').appointment.id, original);
  assert.equal(appointmentWindow(patient(), at), 'Upcoming');
  assert.equal(appointmentWindow(patient(), midnight), 'Awaiting outcome');
  assert.equal(metrics(state, midnight).scheduled, metrics(state, at).scheduled - 1);
  assert.ok(metrics(state, midnight).overdue > metrics(state, at).overdue);
  assert.throws(() => change('visit-outcome', { appointmentId: original, outcome: 'Attended', note: 'Stale' }, midnight), /changed/);
  change('visit-outcome', { appointmentId: patient().appointment.id, outcome: 'No-show', note: 'Visit elapsed without attendance.' }, midnight);
  assert.equal(patient().appointment, null);
  const outreach = patient().tasks.find(task => task.title.includes('missed visit'));
  assert.ok(outreach.requiresNote);
  assert.throws(() => update(state, { type: 'complete', patientId: id, taskId: outreach.id }, midnight), /outreach note/);
  assert.throws(() => change('administrative-close', { note: 'Unable to reach patient' }, midnight), /open work/);
});

test('legacy records retain history and never gain fabricated attendance', () => {
  const source = seed(now);
  const legacy = { next: source.next, patients: source.patients.map(({ closure, followUp, ...patient }) => ({
    ...patient, appointment: patient.appointment ? { slot: patient.appointment.slot, mode: patient.appointment.mode } : null
  })) };
  const migrated = restoreState(legacy);
  const closed = migrated.patients.find(patient => patient.stage === 5);
  const active = migrated.patients.find(patient => patient.stage === 4);
  assert.equal(closed.closure.kind, 'Legacy closure');
  assert.equal(closed.appointment.outcome, undefined);
  assert.match(blocker(active, now), /attended/);
  assert.deepEqual(closed.history, legacy.patients.find(patient => patient.id === closed.id).history);
  assert.equal(restoreState(migrated), migrated);
});

test('original authorization decisions are counted once and appeals do not add samples', async () => {
  const { operationsMetrics } = await import('./operations.mjs');
  const { stages } = await import('./model.mjs');
  let state = seed(now);
  const id = 'PC-1001';
  const change = (type, values) => { state = update(state, { type, patientId: id, values }, now); };
  const auth = authorization => change('coverage', { verification: 'Verified', authorization });
  const sample = () => operationsMetrics(state, day(0, now), stages, owners).authorization.count;
  const baseline = sample();
  auth('Submitted');
  auth('Withdrawn');
  auth('Approved');
  assert.equal(sample(), baseline);
  auth('Submitted');
  auth('Denied');
  auth('Denied');
  assert.equal(sample(), baseline + 1);
  change('appeal', { status: 'Submitted', note: 'Synthetic documents received' });
  change('appeal', { status: 'Upheld', note: 'Simulated coverage exclusion' });
  assert.throws(() => change('advance'), /approval/);
  assert.throws(() => change('appeal', { status: 'Submitted', note: 'Duplicate appeal' }), /recorded appeal/);
  auth('Submitted');
  auth('Denied');
  change('appeal', { status: 'Submitted', note: 'Synthetic appeal' });
  change('appeal', { status: 'Overturned', note: 'Simulated eligibility restored' });
  assert.equal(sample(), baseline + 2);
  change('advance');
  assert.equal(state.patients[0].stage, 2);
  assert.equal(state.patients[0].history.filter(entry => entry.event === 'appeal-outcome').length, 2);
});

test('payer changes release future bookings and preserve original decisions and assignments', () => {
  let state = seed(now);
  const id = 'PC-1009';
  const patient = () => state.patients.find(item => item.id === id);
  const change = (type, values) => { state = update(state, { type, patientId: id, values }, now); };
  const original = patient().appointment.id;
  change('payer', { payer: payers[0], note: 'Synthetic plan change' });
  assert.equal(patient().stage, 1);
  assert.equal(patient().verification, 'Pending');
  assert.equal(patient().authorization, 'Not reviewed');
  assert.equal(patient().appointment, null);
  assert.equal(patient().history.find(event => event.appointment?.id === original).appointment.outcome, 'Cancelled');
  assert.throws(() => change('advance'), /Verify/);
  change('handoff', { department: 'Benefits & Authorization', owner: owners[1], note: 'Verify the new plan', reassign: 'on' });
  assert.ok(patient().tasks.every(task => task.done || task.owner === owners[1]));
  assert.ok(patient().history.some(event => event.detail.includes('reassigned from')));
});

test('missing operational dates produce explicit empty samples and retain workloads', async () => {
  const { operationsMetrics } = await import('./operations.mjs');
  const { stages } = await import('./model.mjs');
  const state = seed(now);
  state.patients = [{
    ...state.patients[0], history: [], stageSince: undefined,
    tasks: state.patients[0].tasks.map(({ createdAt, ...task }) => task)
  }];
  const patient = state.patients[0];
  const task = patient.tasks[0];
  const edited = update(state, {
    type: 'task', patientId: patient.id, taskId: task.id,
    values: { ...task, title: 'Updated legacy work item' }
  }, now);
  assert.equal(edited.patients[0].tasks[0].title, 'Updated legacy work item');
  const result = operationsMetrics(edited, day(0, now), stages, owners);
  assert.deepEqual(result.appointment, { median: null, count: 0 });
  assert.deepEqual(result.authorization, { median: null, count: 0 });
  assert.equal(result.queueLength, 1);
  assert.equal(result.ageSample, 0);
  assert.equal(result.queueAge, null);
  assert.equal(result.pipeline[1].measured, 0);
  assert.equal(result.bottleneck, undefined);
});

test('an attended visit still needs documented follow-up for administrative closure', () => {
  const source = seed(now);
  const state = update(source, { type: 'complete', patientId: 'PC-1005', taskId: 'seed-4' }, now);
  assert.throws(() => update(state, { type: 'administrative-close', patientId: 'PC-1005', values: { note: 'Simulated transfer' } }, now), /Document follow-up/);
});

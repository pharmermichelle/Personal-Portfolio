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

test('moderation gates serious dispositions and preserves an independently reviewed appeal', () => {
  let state = seed(now);
  const id = 'R-301';
  const change = (type, values) => { state = update(state, { type, id, values }, now); };
  assert.throws(() => change('decide-report', { disposition: 'Hide', rationale: 'Example' }), /investigation/);
  change('investigate-report', { owner: 'Avery Chen', category: 'Harassment', severity: 'Serious', priority: 'High',
    guideline: 'G-02', evidence: 'Synthetic transcript', finding: 'Repeated personal remarks' });
  change('decide-report', { disposition: 'Hide', rationale: 'G-02 applies' });
  assert.equal(state.reports[0].status, 'Second review');
  assert.equal(state.reports[0].decision, null);
  assert.throws(() => change('review-report', { reviewer: 'Avery Chen', result: 'Approve', rationale: 'Agree' }), /other than/);
  change('review-report', { reviewer: 'Jordan Ellis', result: 'Approve', rationale: 'Evidence reviewed' });
  change('appeal-report', { rationale: 'Request a context review' });
  assert.throws(() => change('resolve-appeal', { reviewer: 'Jordan Ellis', result: 'Overturned', rationale: 'Context reviewed' }), /did not participate/);
  change('resolve-appeal', { reviewer: 'Morgan Reed', result: 'Overturned', rationale: 'Additional context changed the disposition' });
  assert.equal(state.reports[0].decision.disposition, 'Hide');
  assert.equal(state.reports[0].appeal.status, 'Overturned');
  assert.equal(state.reports[0].activity[0].kind, 'Appeal resolved');
});

test('only the receiving operator can accept a transfer and existing activity survives', async () => {
  const { operationalMetrics } = await import('./operations.mjs');
  let state = seed(now);
  const id = flagship;
  state = update(state, { type: 'handoff', id, values: { to: 'Jordan Ellis', reason: 'Investigate check-in', due: nextUpdate } }, now);
  assert.equal(state.tickets[0].owner, 'Unassigned');
  assert.equal(operationalMetrics(state, now).pending, 1);
  assert.equal(operationalMetrics(state, now + hour).overdue, 1);
  assert.throws(() => update(state, { type: 'triage', id, values: { owner: 'Morgan Reed', priority: 'High', status: 'Open' } }, now), /pending handoff/);
  const accept = actor => update(state, { type: 'accept-handoff', id: state.handoffs[0].id, values: { actor } }, now);
  assert.throws(() => accept('Avery Chen'), /receiving operator/);
  state = accept('Jordan Ellis');
  assert.equal(state.tickets[0].owner, 'Jordan Ellis');
  assert.throws(() => update(state, { type: 'triage', id, values: { owner: 'Morgan Reed', priority: 'High', status: 'Open' } }, now), /accepted handoff/);
  assert.equal(state.tickets[0].activity.at(-1).kind, 'Member report');
  assert.equal(operationalMetrics(state, now + hour).pending, 0);
});

test('Phase 1 saves migrate and knowledge and quality actions retain historical references', async () => {
  const { upgrade, operationalMetrics } = await import('./operations.mjs');
  const old = { ...seed(now), version: 1 };
  delete old.articles;
  let state = upgrade(old, now);
  assert.deepEqual(state.tickets, old.tickets);
  const change = (type, id, values) => { state = update(state, { type, id, values }, now); };
  change('communication', 'T-104', { kind: 'Member reply', message: 'Use the replay article.', articleId: 'K-401' });
  change('article-draft', 'K-401', { title: 'New guidance', body: 'Revised replay path' });
  change('publish-article', 'K-401');
  change('triage', 'T-104', { status: 'Resolved', outcome: 'Shared replay', owner: 'Morgan Reed', priority: 'Routine' });
  assert.equal(state.tickets.at(-1).activity.find(entry => entry.reference).reference.number, 1);
  assert.equal(state.articles[0].versions.length, 2);
  const review = { reviewer: 'Avery Chen', score0: 'Meets standard', score1: 'Needs improvement', score2: 'Meets standard',
    coaching: 'Make instructions clearer', improvement: 'Show the full path', owner: 'Morgan Reed', due: nextUpdate };
  change('quality-review', 'T-104', review);
  assert.throws(() => change('quality-review', 'T-104', review), /already has a review/);
  assert.equal(operationalMetrics(state, now).knowledgeUse, 1);
  assert.equal(operationalMetrics(state, now).improvements, 1);
  change('quality-followup', state.reviews[0].id, { evidence: 'Full path verified' });
  assert.equal(operationalMetrics(state, now).improvements, 0);
});

test('closing a ticket, incident, or moderation report cannot strand a pending handoff', () => {
  let state = seed(now);
  const change = (type, id, values) => { state = update(state, { type, id, values }, now); };
  const request = id => change('handoff', id, { to: 'Jordan Ellis', reason: 'Review outstanding work', due: nextUpdate });
  const close = (type, id, values) => {
    const before = state;
    assert.throws(() => change(type, id, values), /Accept or cancel the pending handoff/);
    assert.equal(state, before);
    change('cancel-handoff', state.handoffs[0].id);
    change(type, id, values);
  };
  request('T-104');
  close('triage', 'T-104', { status: 'Resolved', outcome: 'Sent replay instructions', owner: 'Morgan Reed', priority: 'Routine' });

  change('escalate', flagship, { ...escalate, owner: 'Avery Chen' });
  const incident = state.incidents[0].id;
  change('advisory', incident, { message: 'Service advisory', nextUpdate });
  change('monitor', incident, { message: 'Check-in recovery confirmed' });
  request(incident);
  close('resolve', incident, { message: 'Check-in restored', verification: 'Two synthetic confirmations checked' });

  const report = 'R-301';
  change('investigate-report', report, { owner: 'Avery Chen', category: 'Harassment', severity: 'Serious', priority: 'High',
    guideline: 'G-02', evidence: 'Synthetic transcript', finding: 'Repeated personal remarks' });
  change('decide-report', report, { disposition: 'Hide', rationale: 'Guideline applies' });
  request(report);
  close('review-report', report, { reviewer: 'Jordan Ellis', result: 'Approve', rationale: 'Evidence reviewed' });
  assert.ok(state.handoffs.every(task => task.status === 'Cancelled'));
});

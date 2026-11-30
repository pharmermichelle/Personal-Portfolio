import { applyOperations, pendingHandoff, requireHandoffCleared, upgrade } from './operations.mjs';

export const storageKey = 'michellew.community-operations.v1';
export const hour = 3_600_000;
export const owners = ['Unassigned', 'Avery Chen', 'Jordan Ellis', 'Morgan Reed'];
export const priorities = ['High', 'Routine'];
export const statuses = ['Open', 'In progress', 'Waiting', 'Resolved'];
export const channels = ['Support inbox', 'Community forum', 'Event desk'];
export const flagship = 'T-101';

const ticket = (id, data, at) => ({
  id, ...data, createdAt: at, status: 'Open', nextAction: '', resolvedAt: null, incidentId: null,
  activity: [{ kind: 'Member report', text: data.report, at }]
});

export function seed(now = Date.now()) {
  const members = [
    { id: 'M-1', name: 'Maya Chen' }, { id: 'M-2', name: 'Elliot Rivera' },
    { id: 'M-3', name: 'Samira Foster' }, { id: 'M-4', name: 'Theo Brooks' }
  ];
  const events = [{ id: 'E-1', name: 'Community Workshop' }, { id: 'E-2', name: 'Creator Office Hours' }];
  const fixtures = [
    [flagship, 'Check-in confirmation missing', 'M-1', 'E-1', 'Event desk', 'High', 'Unassigned', 3, 'I checked in for the workshop, but the confirmation never appeared.'],
    ['T-102', 'Workshop registration stuck', 'M-2', 'E-1', 'Support inbox', 'High', 'Avery Chen', 1.5, 'The event desk says I registered. My member view still asks me to check in.'],
    ['T-103', 'No check-in receipt after refresh', 'M-3', 'E-1', 'Community forum', 'Routine', 'Jordan Ellis', 1, 'Refreshing the workshop page did not bring back my check-in receipt.'],
    ['T-104', 'Office hours replay access', 'M-4', 'E-2', 'Support inbox', 'Routine', 'Morgan Reed', 6, 'Where will the replay be posted?']
  ];
  const tickets = fixtures.map(([id, subject, memberId, eventId, channel, priority, owner, age, report]) =>
    ticket(id, { subject, memberId, eventId, channel, priority, owner, report }, now - age * hour));
  const incident = {
    id: 'I-201', title: 'Office hours replay delay', eventId: 'E-2', owner: 'Morgan Reed', severity: 'Minor',
    status: 'Resolved', impact: 'The fictional replay appeared later than scheduled.',
    createdAt: now - 30 * hour, nextUpdate: null, resolvedAt: now - 28 * hour,
    verification: 'Replay opened in the synthetic member view.',
    activity: [{ kind: 'Final community update', text: 'The replay is available in the event library.', at: now - 28 * hour }]
  };
  tickets[3].activity.unshift({ kind: 'Member reply', text: 'We will share the replay location shortly.', at: now - 5 * hour });
  return upgrade({ version: 1, nextTicket: 105, nextIncident: 202, members, events, tickets, incidents: [incident] }, now);
}

export function firstReply(item) {
  return item.activity.findLast(event => event.kind === 'Member reply');
}

export function responseTarget(item) {
  return item.createdAt + (item.priority === 'High' ? 2 : 8) * hour;
}

export function overdue(item, now) {
  return !firstReply(item) && responseTarget(item) <= now;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length ? (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2 : null;
}

export function metrics(state, now = Date.now()) {
  const open = state.tickets.filter(item => item.status !== 'Resolved');
  const answered = state.tickets.filter(firstReply);
  const eligible = state.tickets.filter(item => firstReply(item) || overdue(item, now));
  const resolved = state.incidents.filter(item => item.resolvedAt);
  return {
    open: open.length, overdue: open.filter(item => overdue(item, now)).length,
    activeIncidents: state.incidents.filter(item => item.status !== 'Resolved').length,
    updatesDue: state.incidents.filter(item => item.status !== 'Resolved' && item.nextUpdate <= now).length,
    firstReplyHours: median(answered.map(item => (firstReply(item).at - item.createdAt) / hour)),
    responseSample: answered.length, targetSample: eligible.length,
    withinTarget: eligible.filter(item => firstReply(item)?.at <= responseTarget(item)).length,
    oldestHours: open.length ? Math.max(...open.map(item => (now - item.createdAt) / hour)) : null,
    resolutionHours: median(resolved.map(item => (item.resolvedAt - item.createdAt) / hour)),
    resolutionSample: resolved.length
  };
}

function required(value, name) {
  if (!value?.trim()) throw new Error('Enter ' + name + '.');
  return value.trim();
}

function choice(value, options, name) {
  if (!options.includes(value)) throw new Error('Select a valid ' + name + '.');
  return value;
}

function scheduled(value, now, label = 'the next update') {
  const time = Date.parse(value);
  if (!Number.isFinite(time) || time <= now) throw new Error('Choose a future time for ' + label + '.');
  return time;
}

export function update(state, action, now = Date.now()) {
  const next = structuredClone(upgrade(state, now));
  const { type, id, values: input = {} } = action;
  const item = next.tickets.find(entry => entry.id === id);
  const incident = next.incidents.find(entry => entry.id === id);
  const note = (record, kind, text, metadata = {}) => record.activity.unshift({ kind, text, at: now, ...metadata });
  const useOperations = () => applyOperations(next, { ...action, record: item ?? incident ?? next.reports.find(row => row.id === id) }, now,
    { required, choice, scheduled, owners, priorities, note });
  if (type === 'create') {
    const data = {
      subject: required(input.subject, 'a subject'), report: required(input.report, 'the member report'),
      memberId: choice(input.memberId, next.members.map(member => member.id), 'member'),
      eventId: choice(input.eventId, next.events.map(event => event.id), 'event'),
      priority: choice(input.priority, priorities, 'priority'), owner: choice(input.owner, owners, 'owner'),
      channel: choice(input.channel, channels, 'channel')
    };
    next.tickets.unshift(ticket('T-' + next.nextTicket++, data, now));
  } else if (type === 'triage' && item) {
    const status = choice(input.status, statuses, 'status');
    if (status === 'Resolved') {
      if (!firstReply(item)) throw new Error('Record a member reply before resolving.');
      requireHandoffCleared(next, id);
    }
    const owner = choice(input.owner, owners, 'owner');
    if (owner !== item.owner && pendingHandoff(next, id)) {
      throw new Error('Complete the pending handoff before changing the owner.');
    }
    if (owner !== item.owner && item.owner !== 'Unassigned') throw new Error('Request an accepted handoff to transfer assigned ownership.');
    item.owner = owner;
    item.priority = choice(input.priority, priorities, 'priority');
    if (status === 'Resolved' && item.owner === 'Unassigned') throw new Error('Assign an owner before resolving.');
    item.nextAction = status === 'Waiting' ? required(input.outcome, 'a next action') : '';
    const outcome = status === 'Resolved' && item.status !== 'Resolved' ? required(input.outcome, 'a resolution summary') : input.outcome?.trim();
    item.resolvedAt = status === 'Resolved' ? item.resolvedAt ?? now : null;
    item.status = status;
    note(item, 'Ticket updated', [item.owner, item.priority, status, outcome].filter(Boolean).join(' · '));
  } else if (type === 'communication' && item) {
    const kind = choice(input.kind, ['Member reply', 'Internal note'], 'audience');
    let reference;
    if (input.articleId) {
      const article = next.articles.find(row => row.id === input.articleId);
      const published = article?.versions.at(-1);
      if (!published) throw new Error('Choose a published article.');
      reference = { id: article.id, number: published.number, title: published.title };
    }
    note(item, kind, required(input.message, 'a message'), reference ? { reference } : {});
  } else if (type === 'escalate' && item) {
    if (item.incidentId || item.status === 'Resolved') throw new Error('This ticket is unavailable for escalation.');
    const linked = [...new Set([item.id, ...(input.related ?? [])])].map(ticketId => next.tickets.find(row => row.id === ticketId));
    if (linked.some(row => !row || row.incidentId || row.status === 'Resolved' || row.eventId !== item.eventId)) {
      throw new Error('Select only open, unlinked tickets for the same event.');
    }
    const record = {
      id: 'I-' + next.nextIncident++, title: required(input.title, 'an incident title'), eventId: item.eventId,
      owner: choice(input.owner, owners.slice(1), 'incident owner'), severity: choice(input.severity, ['Major', 'Minor'], 'severity'),
      impact: required(input.impact, 'the observed impact'), status: 'Investigating', createdAt: now,
      nextUpdate: scheduled(input.nextUpdate, now), resolvedAt: null, verification: '', activity: []
    };
    next.incidents.unshift(record);
    note(record, 'Incident opened', linked.map(row => row.id).join(', '));
    for (const row of linked) {
      row.incidentId = record.id;
      note(row, 'Escalated to incident', record.id + ' · ' + record.title);
    }
  } else if (type === 'link' && item) {
    const record = next.incidents.find(entry => entry.id === input.incidentId);
    if (!record || record.status === 'Resolved' || item.incidentId || item.status === 'Resolved' || record.eventId !== item.eventId) {
      throw new Error('Choose an active incident for the same event.');
    }
    item.incidentId = record.id;
    note(item, 'Linked to incident', record.id + ' · ' + record.title);
    note(record, 'Ticket linked', item.id + ' · ' + item.subject);
  } else if (incident && incident.status !== 'Resolved') {
    if (type === 'advisory') {
      incident.nextUpdate = scheduled(input.nextUpdate, now);
      note(incident, 'Community update', required(input.message, 'a community update'));
    } else if (type === 'monitor') {
      if (incident.status !== 'Investigating' || !incident.activity.some(event => event.kind === 'Community update')) {
        throw new Error('Record a community update before entering monitoring.');
      }
      incident.status = 'Monitoring';
      note(incident, 'Monitoring started', required(input.message, 'the observed recovery signal'));
    } else if (type === 'resolve') {
      if (incident.status !== 'Monitoring') throw new Error('Enter monitoring before resolving.');
      requireHandoffCleared(next, id);
      incident.verification = required(input.verification, 'verification evidence');
      note(incident, 'Verification recorded', incident.verification);
      note(incident, 'Final community update', required(input.message, 'a final community update'));
      incident.status = 'Resolved';
      incident.resolvedAt = now;
      incident.nextUpdate = null;
    } else useOperations();
  } else useOperations();
  return next;
}

import { upgrade, latestArticle, moderationExample, qualityExample, articleExample, operationalMetrics } from './operations.mjs';
import { operationViews, operationsView } from './operations-view.mjs';
import { storageKey, hour, owners, priorities, statuses, channels, flagship, seed, metrics, update, overdue, firstReply, responseTarget } from './model.mjs';

const content = document.querySelector('#content');
const nav = document.querySelector('#nav');
const dialog = document.querySelector('#dialog');
const feedback = document.querySelector('#feedback');
const theme = document.querySelector('#theme');
const themeModes = ['System', 'Light', 'Dark'];
const views = ['Workspace', 'Inbox', 'Community', 'Reports'];
const operator = owners[1];
const communityViews = ['Moderation', 'Incidents', 'Events', 'Announcements'];
const reportViews = ['Support performance', 'Community health', 'Team workload', 'Service quality', 'Operational trends'];
const inboxViews = ['Support inbox', 'Handoffs', 'Knowledge base'];
const sectionOf = name => communityViews.includes(name) ? 'Community' : reportViews.includes(name) ? 'Reports' : inboxViews.includes(name) ? 'Inbox' : 'Workspace';
const homeView = { Workspace: 'Overview', Inbox: 'Support inbox', Community: 'Moderation', Reports: 'Support performance' };
const labels = { 'Support inbox': 'Inbox', Handoffs: 'Ownership transfers', 'Knowledge base': 'Help articles', 'Service quality': 'Quality and coaching' };
const themeKey = storageKey + '.theme';
let view = 'Overview';
let selectedId = null;
let filters = { query: '', status: '', priority: '' };
let guided = false;
let scenario = '';
let state = readState(true);
let timer;

function readState(persist = false) {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Use the fixtures. */ }
  const valid = [1, 2].includes(saved?.version) && Array.isArray(saved.tickets) && Array.isArray(saved.incidents) &&
    (saved.version === 1 || ['reports', 'handoffs', 'articles', 'reviews'].every(key => Array.isArray(saved[key])));
  const next = valid ? upgrade(saved) : seed();
  if (persist && next !== saved) {
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* The demo remains usable in this tab. */ }
  }
  return next;
}

function applyTheme(value) {
  const selected = themeModes.includes(value) ? value : 'System';
  document.documentElement.dataset.theme = selected.toLowerCase();
  theme.textContent = 'Theme · ' + selected;
}
try { applyTheme(localStorage.getItem(themeKey)); } catch { applyTheme('System'); }

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const btn = (text, action, { id = '', style = '', target = '', disabled = false, current = false } = {}) =>
  `<button type="button" data-action="${action}" data-id="${esc(id)}" data-target="${esc(target)}" class="${style}" ${current ? 'aria-current="true"' : ''} ${disabled ? 'disabled' : ''}>${esc(text)}</button>`;
const tag = (text, tone = '') => `<span class="tag ${tone}">${esc(text)}</span>`;
const eventName = id => state.events.find(event => event.id === id)?.name ?? 'Unknown event';
const memberName = id => state.members.find(member => member.id === id)?.name ?? 'Unknown member';
const date = at => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(at);
const duration = value => value === null ? '—' : value < 1 ? Math.round(value * 60) + ' min' : value.toFixed(1) + ' h';
const panel = (heading, body, action = '') => `<section class="panel"><div class="panel-head"><h2>${heading}</h2>${action}</div>${body}</section>`;
const title = (heading, summary, action = '') => `<div class="heading"><div><h1 tabindex="-1">${esc(heading)}</h1><p>${esc(summary)}</p></div>${action}</div>`;
const empty = text => `<p class="empty">${esc(text)}</p>`;

function announce(message) {
  clearTimeout(timer);
  feedback.textContent = message;
  timer = setTimeout(() => { feedback.textContent = ''; }, 5000);
}

function save(next, message) {
  state = next;
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { message += ' Browser storage is unavailable. Changes last for this tab.'; }
  announce(message);
}

function ops() {
  return operationsView(state, { esc, btn, panel, title, tag, empty, select, field, area, timeline, instruction,
    date, memberName, owners, priorities, nextTime: localTime(Date.now() + hour) }, scenario);
}

function timeline(entries) {
  return `<ol class="timeline">${entries.map(entry => `<li><strong>${esc(entry.kind)}</strong><small>${date(entry.at)}</small><p>${esc(entry.text)}</p>${entry.reference ? '<small>Knowledge reference · ' + esc(entry.reference.title) +
    ' · Version ' + entry.reference.number + '</small>' : ''}</li>`).join('')}</ol>`;
}

function ticketList(items) {
  if (!items.length) return empty('No tickets match. Clear a filter or create a synthetic ticket.');
  return `<ul class="records">${items.map(item => `<li${item.id === selectedId ? ' class="selected-record"' : ''}><div>${btn(item.subject, 'ticket', { id: item.id, style: 'text-button', current: item.id === selectedId })}
    <small>${item.id} · ${esc(memberName(item.memberId))} · ${esc(item.channel)}</small></div>
    <div class="record-meta"><small>${esc(item.owner)}</small>${tag(item.status, 'teal')}${tag(item.priority, item.priority === 'High' ? 'amber' : '')}</div></li>`).join('')}</ul>`;
}

function incidentList(items) {
  if (!items.length) return empty('No incidents in this view. Escalate a ticket to open one.');
  return `<ul class="records">${items.map(item => `<li><div>${btn(item.title, 'incident', { id: item.id, style: 'text-button' })}
    <small>${item.id} · ${esc(eventName(item.eventId))} · ${esc(item.owner)}</small></div>
    <div class="record-meta">${tag(item.status, 'teal')}${tag(item.severity, item.severity === 'Major' ? 'amber' : '')}</div></li>`).join('')}</ul>`;
}

const needsReply = item => item.status !== 'Resolved' && !firstReply(item);
const resolvedToday = (item, now) => item.status === 'Resolved' && item.resolvedAt != null &&
  item.resolvedAt <= now && new Date(item.resolvedAt).toDateString() === new Date(now).toDateString();
const allWork = () => [...state.tickets, ...state.reports, ...state.incidents];

function attention(now) {
  const rows = [
    ...state.tickets.filter(item => item.status !== 'Resolved').map(item => ({
      item, reason: overdue(item, now) ? 'Overdue first response' : needsReply(item) ? 'Needs a first response' : item.status === 'Waiting' ? 'Waiting for response' : 'Open support request',
      next: needsReply(item) ? 'Reply to member' : item.nextAction || 'Review conversation',
      urgent: overdue(item, now), high: item.priority === 'High', actionable: needsReply(item)
    })),
    ...state.reports.filter(item => item.status !== 'Decided' || item.appeal?.status === 'Open').map(item => ({
      item, reason: item.appeal?.status === 'Open' ? 'Appeal received' : item.status === 'Reported' ? 'Needs review' : item.status,
      next: item.appeal?.status === 'Open' ? 'Review appeal' : ({ Reported: 'Review report', Investigating: 'Record decision', 'Second review': 'Review independently' })[item.status],
      high: item.priority === 'High' || item.severity === 'Serious'
    })),
    ...state.incidents.filter(item => item.status !== 'Resolved').map(item => ({
      item, reason: item.nextUpdate <= now ? 'Community update overdue' : item.status,
      next: item.nextUpdate <= now || !item.activity.some(entry => entry.kind === 'Community update') ? 'Share community update' : item.status === 'Monitoring' ? 'Verify recovery' : 'Investigate recovery',
      urgent: item.nextUpdate <= now, high: item.severity === 'Major'
    }))
  ];
  rows.sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || Number(b.high) - Number(a.high) || Number(!!b.actionable) - Number(!!a.actionable) || (a.item.createdAt ?? a.item.activity.at(-1)?.at ?? now) - (b.item.createdAt ?? b.item.activity.at(-1)?.at ?? now));
  return rows.length ? '<ul class="attention-list">' + rows.slice(0, 5).map(({ item, reason, next, high }) =>
    `<li><button type="button" class="attention-row" data-action="open-record" data-id="${esc(item.id)}">
      <span class="record-icon" aria-hidden="true">${{ T: '✉', R: '⚑', I: '◇' }[item.id[0]]}</span>
      <span class="attention-title"><strong>${esc(item.subject ?? item.title)}</strong><small>${esc(reason)} · ${esc(item.owner)}</small></span>
      ${tag(high ? 'High' : 'Routine', high ? 'amber' : '')}<span class="next-action">${esc(next)} <span aria-hidden="true">→</span></span>
    </button></li>`).join('') + '</ul>' : empty('You’re all caught up.');
}

function overview() {
  const now = Date.now();
  const stats = metrics(state, now);
  const cards = [
    ['Open tickets', stats.open, 'View all open tickets', 'open', '☷'],
    ['Need a response', state.tickets.filter(needsReply).length, 'View tickets without a reply', 'needs-reply', '✉'],
    ['Active incidents', stats.activeIncidents, 'View incident response', 'active', '◇'],
    ['Resolved today', allWork().filter(item => resolvedToday(item, now)).length, 'View today’s closures', 'today', '✓']
  ];
  const activity = allWork().flatMap(item => item.activity.map(entry => ({ item, entry })))
    .sort((a, b) => b.entry.at - a.entry.at).slice(0, 3);
  return title('Your daily overview', "Here's what needs your attention today.", btn('New ticket', 'create', { style: 'primary' })) +
    `<section class="intro panel"><div><h2>New to the workspace?</h2><p>Follow a sample support ticket from first reply to resolution.</p></div>${btn('Start walkthrough', 'guide')}</section>
    <div class="metrics">${cards.map(([label, value, detail, target, icon]) =>
      `<button type="button" data-action="metric" data-target="${target}" class="metric"><span class="metric-icon" aria-hidden="true">${icon}</span><span>${label}</span><strong>${value}</strong><small>${detail} <span aria-hidden="true">→</span></small></button>`).join('')}</div>
    ${panel('Needs your attention', `<div id="attention">${attention(now)}</div>`)}
    ${panel('Recent activity', `<ul class="records">${activity.map(({ item, entry }) =>
      `<li><div>${btn(item.subject ?? item.title, 'open-record', { id: item.id, style: 'text-button' })}<small>${esc(entry.kind)}</small></div><small>${date(entry.at)}</small></li>`).join('')}</ul>`)}
    <details class="panel disclosure"><summary>Demo library</summary>${ops().launchers()}</details>`;
}

function reportPage() {
  const stats = metrics(state);
  const measures = rows => '<dl class="measures">' + rows.map(([label, value, sample]) =>
    `<div><dt>${label}</dt><dd>${value}<small>${sample}</small></dd></div>`).join('') + '</dl>';
  if (view === 'Support performance') return title(view, 'See how quickly members get a first response.') +
    panel('Response performance', measures([
      ['Median first reply', duration(stats.firstReplyHours), stats.responseSample ? stats.responseSample + ' recorded replies' : 'No recorded replies'],
      ['First replies within target', stats.targetSample ? stats.withinTarget + ' of ' + stats.targetSample : '—', stats.targetSample ? 'Eligible tickets' : 'No eligible cases'],
      ['Overdue first replies', stats.overdue, 'Open tickets past target']
    ]) + '<p class="panel-note">First reply targets use the current priority. High priority tickets have a 2-hour target and routine tickets have an 8-hour target.</p>',
      btn('View overdue tickets', 'ops-metric', { target: 'Support inbox', id: 'overdue' })) +
    panel('Help article usage', measures([['Resolved tickets using knowledge', operationalMetrics(state).knowledgeUse, 'Tickets with a recorded article reference']]),
      btn('View tickets with references', 'ops-metric', { target: 'Support inbox', id: 'knowledge' }));
  if (view === 'Community health') {
    const opsStats = operationalMetrics(state);
    return title(view, 'See what the community team is handling.') +
      panel('Moderation and incidents', measures([
        ['Moderation backlog', opsStats.moderation, 'Open moderation work'], ['Awaiting second review', opsStats.secondReview, 'Independent decisions pending'],
        ['Active incidents', stats.activeIncidents, stats.updatesDue + ' updates due'],
        ['Median incident resolution', duration(stats.resolutionHours), stats.resolutionSample ? stats.resolutionSample + ' resolved incidents' : 'No resolved incidents']
      ]));
  }
  if (view === 'Team workload') {
    const open = allWork().filter(item => !['Resolved', 'Decided'].includes(item.status) || item.appeal?.status === 'Open');
    return title(view, 'Compare current work across owners.') + panel('Open records by owner', `<ul class="workload">${owners.map(owner => {
      const count = open.filter(item => item.owner === owner).length;
      return `<li><span>${esc(owner)}</span><meter min="0" max="${Math.max(1, open.length)}" value="${count}" aria-label="${esc(owner)} open records"></meter><strong>${count}</strong></li>`;
    }).join('')}</ul>`, btn('Ownership transfers', 'view', { target: 'Handoffs' })) +
      ops().dashboard(['pending', 'overdue'], 'Ownership transfers');
  }
  return title(view, 'Review aging work and the operational signals worth tracking.') +
    panel('Current bottlenecks', measures([
      ['Oldest open ticket', duration(stats.oldestHours), stats.open ? stats.open + ' open tickets' : 'No open tickets'],
      ['Overdue first replies', stats.overdue, 'Open tickets past target'],
      ['Incident updates due', stats.updatesDue, 'Active incidents past their update time']
    ]) + '<p class="panel-note">This demo shows current records. There are no historical snapshots for a time-series comparison.</p>');
}

function communityPage() {
  if (view === 'Events') return title('Events', 'Find support and incident activity for community events.') +
    panel('Community events', `<ul class="records">${state.events.map(event => `<li><strong>${esc(event.name)}</strong><div class="actions">
      ${btn('View tickets', 'event-queue', { id: event.id, target: 'Support inbox' })}
      ${btn('View incidents', 'event-queue', { id: event.id, target: 'Incidents' })}</div></li>`).join('')}</ul>`);
  const entries = state.incidents.flatMap(item => item.activity.filter(entry => ['Community update', 'Final community update'].includes(entry.kind))
    .map(entry => ({ item, entry }))).sort((a, b) => b.entry.at - a.entry.at);
  return title('Announcements', 'Read simulated community updates. Record new updates inside an incident.') +
    panel('Community updates', entries.length ? `<ul class="timeline">${entries.map(({ item, entry }) =>
      `<li>${btn(item.title, 'incident', { id: item.id, style: 'text-button' })}<small>${date(entry.at)}</small><p>${esc(entry.text)}</p></li>`).join('')}</ul>` : empty('No community updates recorded.'));
}

function select(label, name, options, value) {
  return `<label>${label}<select name="${name}">${options.map(option => {
    const [key, text] = Array.isArray(option) ? option : [option, option];
    return `<option value="${esc(key)}" ${key === value ? 'selected' : ''}>${esc(text)}</option>`;
  }).join('')}</select></label>`;
}

function field(label, name, value = '', type = 'text', required = true) {
  return `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${required ? 'required' : ''} maxlength="120"></label>`;
}
function area(label, name, value = '', required = true) {
  return `<label>${label}<textarea name="${name}" maxlength="800" ${required ? 'required' : ''}>${esc(value)}</textarea></label>`;
}

function inboxTickets() {
  const needle = filters.query.trim().toLowerCase();
  return state.tickets.filter(item => [item.id, item.subject, memberName(item.memberId), eventName(item.eventId), item.owner].some(value => value.toLowerCase().includes(needle)) &&
    (!filters.priority || item.priority === filters.priority) && ({
      open: item.status !== 'Resolved',
      mine: item.status !== 'Resolved' && item.owner === operator,
      unassigned: item.status !== 'Resolved' && item.owner === 'Unassigned',
      overdue: item.status !== 'Resolved' && overdue(item, Date.now()),
      'needs-reply': needsReply(item),
      answered: !!firstReply(item),
      knowledge: item.status === 'Resolved' && item.activity.some(entry => entry.reference)
    }[filters.status] ?? (!filters.status || item.status === filters.status)));
}

function listResults() {
  if (operationViews.includes(view)) return ops().results(view, filters);
  if (view === 'Incidents') {
    const needle = filters.query.trim().toLowerCase();
    return incidentList(state.incidents.filter(item => [item.id, item.title, eventName(item.eventId)].some(value => value.toLowerCase().includes(needle)) &&
      (!filters.status || (filters.status === 'active' ? item.status !== 'Resolved' : item.status === filters.status))));
  }
  return ticketList(inboxTickets());
}

function queue() {
  const inbox = view === 'Support inbox';
  const options = inbox ? [['open', 'All open'], ['mine', 'Assigned to me'], ['unassigned', 'Unassigned'], ['Waiting', 'Waiting for response'], 'Resolved',
    ['needs-reply', 'Need a response'], ['overdue', 'Overdue first reply'], ['answered', 'First reply recorded'], ['knowledge', 'Resolved with article reference'], 'Open', 'In progress', ['', 'All records']] :
    [['active', 'All active'], 'Investigating', 'Monitoring', 'Resolved'];
  return `<section class="panel queue"><form id="filters" class="filters">${field('Search', 'query', filters.query, 'search', false)}
    ${select('Status filter', 'status', inbox ? options : [['', 'All records'], ...options], filters.status)}
    ${inbox ? `<details class="filter-more"${filters.priority ? ' open' : ''}><summary>Priority filter</summary>${select('Priority', 'priority', [['', 'All priorities'], ...priorities], filters.priority)}</details>` : ''}</form>
    <div id="results">${listResults()}</div></section>`;
}

function directory() {
  if (view === 'Resolved today') {
    const items = allWork().filter(item => resolvedToday(item, Date.now()));
    return title('Resolved today', 'Tickets and incidents closed today.') + panel('Today’s closures', items.length ?
      `<ul class="records">${items.map(item => `<li>${btn(item.subject ?? item.title, 'open-record', { id: item.id, style: 'text-button' })}<small>${date(item.resolvedAt)}</small></li>`).join('')}</ul>` :
      empty('No tickets or incidents resolved today.'));
  }
  if (operationViews.includes(view)) return ops().directory(view, filters);
  if (reportViews.includes(view)) return reportPage();
  if (['Events', 'Announcements'].includes(view)) return communityPage();
  const inbox = view === 'Support inbox';
  return title(inbox ? 'Inbox' : view, inbox ? 'Manage member requests and replies. You’re working as ' + operator + '.' : 'Track escalations, community updates, and recovery.',
    inbox ? btn('New ticket', 'create', { style: 'primary' }) : '') + queue();
}

function instruction(heading, text, label, action, id) {
  return `<section class="guide panel" aria-label="Guided demo"><div><small>Guided demo</small><h2>${heading}</h2><p>${text}</p></div>
    <div class="actions">${action ? btn(label, action, { id, style: 'primary' }) : ''}${action === 'exit-guide' ? '' : btn('Exit walkthrough', 'exit-guide')}</div></section>`;
}

function ticketDetail(item) {
  const linked = state.incidents.find(row => row.id === item.incidentId);
  const active = state.incidents.some(row => row.eventId === item.eventId && row.status !== 'Resolved');
  const open = item.status !== 'Resolved';
  let guidance = '';
  if (guided && item.id === flagship) {
    if (!open) guidance = instruction('Walkthrough complete', 'See the resolved ticket and closed incident in today’s workspace totals.', 'Return to Workspace', 'exit-guide');
    else if (!firstReply(item)) guidance = instruction('Reply to the member', 'Read the member report below, then send a simulated first response.', 'Write a reply', 'communication', item.id);
    else if (linked?.status === 'Resolved') guidance = instruction('Close the member ticket', 'The incident is verified. Assign an owner if needed and record the outcome on the original ticket.', 'Resolve ticket', 'resolve-ticket', item.id);
    else if (linked) guidance = instruction('Coordinate the response', 'Open the linked incident to document impact, recovery, and updates.', 'Open linked incident', 'incident', linked.id);
    else guidance = instruction('Recognize the pattern', 'Other members reported the same issue. Create an incident and include the related event tickets.', 'Escalate to an incident', 'escalate', item.id);
  }
  guidance ||= ops().qualityGuide(item);
  const actions = btn('Reply', 'communication', { id: item.id, style: 'primary' }) +
    (item.owner === 'Unassigned' ? btn('Assign', 'assign', { id: item.id }) : '') +
    btn('Change priority', 'priority', { id: item.id }) +
    (linked ? btn('View incident', 'incident', { id: linked.id }) : open ? btn('Escalate', 'escalate', { id: item.id }) : '') +
    (open ? btn('Resolve', 'resolve-ticket', { id: item.id }) : '');
  const match = (item.subject + ' ' + item.report).toLowerCase();
  const suggestions = state.articles.filter(row => latestArticle(row)?.title.toLowerCase().split(/\W+/)
    .some(word => word.length > 4 && match.includes(word)));
  const context = panel('Ticket details', `<dl class="details"><div><dt>Status</dt><dd>${tag(item.status, 'teal')}</dd></div><div><dt>Priority</dt><dd>${tag(item.priority, item.priority === 'High' ? 'amber' : '')}</dd></div><div><dt>Owner</dt><dd>${esc(item.owner)}</dd></div><div><dt>Channel</dt><dd>${esc(item.channel)}</dd></div><div><dt>First reply target</dt><dd>${date(responseTarget(item))}${needsReply(item) ? `<span data-due="${responseTarget(item)}"${overdue(item, Date.now()) ? '' : ' hidden'}> · Overdue</span>` : ''}</dd></div>
    ${item.nextAction ? '<div><dt>Next action</dt><dd>' + esc(item.nextAction) + '</dd></div>' : ''}</dl>`) +
    (!guidance && suggestions.length ? panel('Suggested help articles', `<ul class="records">${suggestions.map(row => `<li>${btn(latestArticle(row).title, 'open-ops', { id: row.id, style: 'text-button' })}</li>`).join('')}</ul>`) : '') +
    `<details class="panel disclosure" ${scenario === 'quality' ? 'open' : ''}><summary>${guidance ? 'Ticket history' : 'More actions and history'}</summary>${guidance ? '' : `<div class="panel-actions">
      ${btn('Manage ticket', 'triage', { id: item.id })}${ops().handoffAction(item)}
      ${open && active && !linked ? btn('Link existing incident', 'link', { id: item.id }) : ''}</div>`}
      ${panel('Audit history', timeline(item.activity.filter(entry => !['Member reply', 'Member report', 'Internal note'].includes(entry.kind))))}
      ${ops().ticketQuality(item, Boolean(guidance))}</details>`;
  const messages = item.activity.filter(entry => ['Member reply', 'Member report', 'Internal note'].includes(entry.kind)).reverse();
  return `<div class="ticket-workspace"><aside class="desktop-queue" aria-label="Ticket list">${queue()}</aside>
    <div class="ticket-body">${btn('Back to inbox', 'back', { style: 'back' })}${title(item.subject, [item.id, memberName(item.memberId), eventName(item.eventId)].join(' · '))}
    ${guidance || `<div class="panel ticket-actions panel-actions">${actions}</div>`}
    <div class="ticket-content">${panel('Conversation', timeline(messages))}<div class="ticket-context">${context}</div></div></div></div>`;
}

function incidentDetail(item) {
  const linked = state.tickets.filter(row => row.incidentId === item.id);
  const advisory = item.activity.some(entry => entry.kind === 'Community update');
  let guidance = '';
  if (guided && linked.some(row => row.id === flagship)) {
    if (item.status === 'Resolved') guidance = instruction('Return to the member', 'The incident is closed. Return to the original report to record the member’s outcome.', 'Open original ticket', 'ticket', flagship);
    else if (!advisory) guidance = instruction('Inform the community', 'Tell members what happened and when to expect another update.', 'Share a community update', 'advisory', item.id);
    else if (item.status === 'Investigating') guidance = instruction('Check whether check-in is recovering', 'Record what changed so the team can watch for more check-in problems.', 'Record recovery progress', 'monitor', item.id);
    else guidance = instruction('Close the incident', 'Document a successful check-in and record the final community update.', 'Close incident', 'resolve', item.id);
  }
  return btn('Back to incidents', 'back', { style: 'back' }) +
    title(item.title, [item.id, eventName(item.eventId), item.owner].join(' · ')) + (guidance || `<p class="next-step"><strong>${esc(item.status)}</strong> · ${item.status === 'Resolved' ? 'Recovery verified' : !advisory || item.nextUpdate <= Date.now() ? 'Next: Share a community update' : item.status === 'Investigating' ? 'Next: Record recovery progress and monitor check-in' : 'Next: Verify recovery and close the incident'}</p>`) +
    `<div class="columns">${panel('Response details', `<dl class="details"><div><dt>Status</dt><dd>${tag(item.status, 'teal')}</dd></div><div><dt>Severity</dt><dd>${tag(item.severity, item.severity === 'Major' ? 'amber' : '')}</dd></div>
    <div><dt>Impact</dt><dd>${esc(item.impact)}</dd></div>
    ${item.nextUpdate ? '<div><dt>Next update</dt><dd>' + date(item.nextUpdate) + `<span data-due="${item.nextUpdate}"${item.nextUpdate <= Date.now() ? '' : ' hidden'}> · Overdue</span>` + '</dd></div>' : '<div><dt>Verification</dt><dd>' + esc(item.verification) + '</dd></div>'}</dl>
    ${guidance || item.status === 'Resolved' ? '' : `<div class="panel-actions">${ops().handoffAction(item)}${btn('Share a community update', 'advisory', { id: item.id })}
    ${item.status === 'Investigating' ? btn('Record recovery progress', 'monitor', { id: item.id, disabled: !advisory }) : btn('Resolve incident', 'resolve', { id: item.id, style: 'primary' })}</div>`}`)}
    ${panel('Incident timeline', timeline(item.activity))}</div>${panel('Linked support tickets', ticketList(linked))}`;
}

function render(focus = false) {
  const section = sectionOf(view);
  nav.innerHTML = views.map((name, index) => `<button type="button" data-action="view" data-target="${homeView[name]}" ${name === section ? 'aria-current="page"' : ''}><span aria-hidden="true">${['▦', '✉', '◇', '▥'][index]}</span>${name}</button>`).join('');
  const row = state.tickets.find(item => item.id === selectedId);
  const incident = state.incidents.find(item => item.id === selectedId);
  const secondary = { Community: communityViews, Reports: reportViews, Inbox: inboxViews }[section];
  const subnav = secondary ? `<nav class="secondary-nav" aria-label="${section} sections">${secondary.map(name =>
    `<button type="button" data-action="view" data-target="${name}" ${name === view ? 'aria-current="page"' : ''}>${name === 'Support inbox' ? 'Tickets' : labels[name] ?? name}</button>`).join('')}</nav>` : '';
  content.innerHTML = subnav + (row ? ticketDetail(row) : incident ? incidentDetail(incident) :
    (selectedId && ops().detailView(selectedId)) || (view === 'Overview' ? overview() : directory()));
  if (focus) content.querySelector('h1')?.focus();
}

function go(target, status = target === 'Support inbox' ? 'open' : '', query = '') {
  view = target;
  selectedId = null;
  filters = { query, status, priority: '' };
  render(true);
}

function localTime(at) {
  const time = new Date(at);
  return new Date(at - time.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function openForm(action, id) {
  const item = state.tickets.find(row => row.id === id);
  const incident = state.incidents.find(row => row.id === id);
  const nextTime = localTime(Date.now() + hour);
  const step = guided && (id === flagship || state.tickets.find(row => row.id === flagship)?.incidentId === id);
  const related = item ? state.tickets.filter(row => row.id !== id && row.eventId === item.eventId && !row.incidentId && row.status !== 'Resolved') : [];
  const choices = item ? state.incidents.filter(row => row.eventId === item.eventId && row.status !== 'Resolved') : [];
  const qualityMode = scenario === 'quality' && id === qualityExample;
  const ticketActions = {
    assign: ['Assign ticket', item ? select('Owner', 'owner', owners.slice(1), operator) : ''],
    priority: ['Change priority', item ? select('Priority', 'priority', priorities, item.priority) : ''],
    'resolve-ticket': ['Resolve ticket', item ? (item.owner === 'Unassigned' ? select('Owner', 'owner', owners.slice(1), operator) : '') +
      area('Resolution summary', 'outcome', step ? 'Verified that workshop check-in confirmations were restored and shared the recovery update.' : '') : '']
  };
  const articles = state.articles.filter(latestArticle).map(row => [row.id, latestArticle(row).title + ' · v' + latestArticle(row).number]);
  const forms = {
    ...Object.fromEntries(Object.entries(ticketActions).map(([key, [heading, body]]) => [key, [heading, body, 'Ticket updated.']])),
    create: ['Create ticket', field('Subject', 'subject') + select('Synthetic member', 'memberId', state.members.map(row => [row.id, row.name])) +
      select('Event', 'eventId', state.events.map(row => [row.id, row.name])) + select('Channel', 'channel', channels) +
      select('Priority', 'priority', priorities, 'Routine') + select('Owner', 'owner', owners) + area('Member report', 'report'), 'Ticket created.'],
    triage: ['Manage ticket', select('Owner', 'owner', item?.owner && item.owner !== 'Unassigned' ? [item.owner] : owners, item?.owner) + select('Priority', 'priority', priorities, item?.priority) +
      select('Status', 'status', statuses, qualityMode ? 'Resolved' : item?.status) + area('Next action or resolution summary', 'outcome', qualityMode ? 'Shared the replay location from published guidance.' : item?.nextAction, false), 'Ticket updated.'],
    communication: ['Reply', '<p>Replies and internal notes are saved in this browser.</p>' +
      (!step && !qualityMode ? select('Response template', 'template', [['', 'Write your own'], ['acknowledge', 'Acknowledge an issue'], ['followup', 'Ask for details']]) : '') +
      select('Audience', 'kind', ['Member reply', 'Internal note']) +
      select('Help article reference', 'articleId', [['', 'No article'], ...articles], qualityMode ? articleExample : '') +
      area('Message', 'message', qualityMode ? 'The replay is under Resources in the event summary. Please let us know if it is missing.' : step ? 'Thanks for reporting this. We are investigating the missing check-in confirmation and will share an update.' : ''), 'Simulated communication recorded.'],
    escalate: ['Escalate to incident', field('Incident title', 'title', step ? 'Workshop check-in failure' : '') +
      select('Incident owner', 'owner', owners.slice(1), 'Jordan Ellis') + select('Severity', 'severity', ['Major', 'Minor']) +
      area('Who is affected and how?', 'impact', step ? 'Workshop attendees report check-in confirmations are missing.' : '') +
      field('Next update time (local)', 'nextUpdate', nextTime, 'datetime-local') +
      (related.length ? `<fieldset><legend>Related tickets</legend>${related.map(row => `<label class="check"><input type="checkbox" name="related" value="${row.id}" ${step ? 'checked' : ''}>${esc(row.subject)}</label>`).join('')}</fieldset>` : ''), 'Incident opened and tickets linked.'],
    link: ['Link existing incident', select('Incident', 'incidentId', choices.map(row => [row.id, row.title])), 'Ticket linked.'],
    advisory: ['Share a community update', area('Community update', 'message', step ? 'We are investigating missing workshop check-in confirmations. We will share a further update after checking the event flow.' : '') +
      field('Next update time (local)', 'nextUpdate', nextTime, 'datetime-local'), 'Simulated community update recorded.'],
    monitor: ['Record recovery progress', area('What has improved?', 'message', step ? 'Confirmations are returning for synthetic test attendees. We are checking additional registrations.' : ''), 'Incident moved to monitoring.'],
    resolve: ['Resolve incident', area('How did you verify the fix?', 'verification', step ? 'Two fictional attendees completed check-in and received confirmations in the event view.' : '') +
      area('Final community update', 'message', step ? 'Workshop check-in confirmations are restored. Please reopen your event page to verify your status.' : ''), 'Incident resolved. Final update recorded.'],
    reset: ['Reset Demo', '<p>Restore the starting cases and clear changes for this app in this browser.</p>', 'Demo reset.']
  };
  const [heading, body, message] = forms[action] ?? ops().form(action, id);
  const opener = document.activeElement;
  dialog.innerHTML = `<form><h2 id="dialog-title">${heading}</h2>${body}<div role="alert" id="form-error"></div><div class="actions">
    ${btn('Cancel', 'cancel')}<button class="primary" type="submit">${action === 'reset' ? 'Reset Demo' : 'Save'}</button></div></form>`;
  dialog.addEventListener('close', () => { if (opener.isConnected) opener.focus(); }, { once: true });
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    let values = Object.fromEntries(data);
    if (Object.hasOwn(ticketActions, action)) values = {
      owner: item.owner, priority: item.priority, status: action === 'resolve-ticket' ? 'Resolved' : item.status,
      outcome: item.nextAction, ...values
    };
    if (action === 'escalate') values.related = data.getAll('related');
    try {
      if (action === 'reset') {
        save(seed(), message);
        guided = false;
        scenario = '';
        dialog.close();
        go('Overview');
        return;
      }
      save(update(state, { type: Object.hasOwn(ticketActions, action) ? 'triage' : action, id, values }), message);
      if (action === 'create') { view = 'Support inbox'; selectedId = state.tickets[0].id; }
      if (action === 'escalate') { view = 'Incidents'; selectedId = state.incidents[0].id; }
      if (action === 'report') { view = 'Moderation'; selectedId = state.reports[0].id; }
      if (action === 'article-draft' && !id) { view = 'Knowledge base'; selectedId = state.articles[0].id; }
      if (action === 'handoff') { view = 'Handoffs'; selectedId = state.handoffs[0].id; }
      dialog.close();
      render(true);
    } catch (error) {
      dialog.querySelector('#form-error').textContent = error.message;
    }
  });
  const template = dialog.querySelector('[name="template"]');
  template?.addEventListener('change', () => {
    const message = dialog.querySelector('[name="message"]');
    if (!message.value.trim() && template.value) message.value = {
      acknowledge: 'Thanks for letting us know. We’ll look into this and share an update.',
      followup: 'Could you share what you expected to see and what appeared instead?'
    }[template.value] ?? '';
  });
  dialog.showModal();
}

function startGuide(mode = 'incident') {
  guided = mode === 'incident';
  scenario = mode;
  view = mode === 'moderation' ? 'Moderation' : 'Support inbox';
  selectedId = mode === 'moderation' ? moderationExample : mode === 'quality' ? qualityExample : flagship;
  render(true);
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, id, target } = control.dataset;
  if (action === 'theme') {
    const mode = themeModes.findIndex(value => value.toLowerCase() === document.documentElement.dataset.theme);
    const value = themeModes[(mode + 1) % themeModes.length];
    applyTheme(value);
    try { localStorage.setItem(themeKey, value); } catch { /* Theme still applies in this tab. */ }
    return;
  }
  if (action === 'cancel') return dialog.close();
  if (action === 'view') return go(target);
  if (action === 'ops-metric') return go(target, id);
  if (action === 'metric') return target === 'today' ? go('Resolved today') : go(target === 'active' ? 'Incidents' : 'Support inbox', target);
  if (action === 'event-queue') return go(target, '', eventName(id));
  if (action === 'guide') return startGuide();
  if (action === 'guide-moderation') return startGuide('moderation');
  if (action === 'guide-quality') return startGuide('quality');
  if (action === 'open-ops' || action === 'open-record') {
    const nextView = { R: 'Moderation', H: 'Handoffs', K: 'Knowledge base', T: 'Support inbox', I: 'Incidents' }[id[0]];
    if (view !== nextView) filters = { query: '', status: nextView === 'Support inbox' ? 'open' : '', priority: '' };
    view = nextView;
    selectedId = id;
    return render(true);
  }
  if (action === 'exit-guide') {
    guided = false;
    scenario = '';
    return go('Overview');
  }
  if (action === 'ticket' || action === 'incident') {
    const nextView = action === 'ticket' ? 'Support inbox' : 'Incidents';
    if (nextView !== view) filters = { query: '', status: '', priority: '' };
    view = nextView;
    selectedId = id;
    return render(true);
  }
  if (action === 'back') {
    selectedId = null;
    return render(true);
  }
  return openForm(action, id);
});

document.addEventListener('input', event => {
  if (event.target.form?.id !== 'filters') return;
  filters = { priority: '', ...Object.fromEntries(new FormData(event.target.form)) };
  document.querySelector('#results').innerHTML = listResults();
});
document.addEventListener('submit', event => {
  if (event.target.id === 'filters') event.preventDefault();
});
window.addEventListener('storage', event => {
  if (event.key === themeKey) applyTheme(event.newValue);
  if (event.key !== storageKey && event.key !== null) return;
  state = readState();
  if (dialog.open) dialog.close();
  if (![...state.tickets, ...state.incidents, ...state.reports, ...state.handoffs, ...state.articles].some(row => row.id === selectedId)) selectedId = null;
  render();
  announce('Demo updated in another tab.');
});
function refreshTime() {
  const now = Date.now();
  for (const label of content.querySelectorAll('[data-due]')) label.hidden = now < Number(label.dataset.due);
  const overviewAttention = document.querySelector('#attention');
  if (overviewAttention && !overviewAttention.contains(document.activeElement)) {
    const markup = attention(now);
    if (overviewAttention.innerHTML !== markup) overviewAttention.innerHTML = markup;
  }
  const today = content.querySelector('[data-target="today"] strong');
  if (today) today.textContent = allWork().filter(item => resolvedToday(item, now)).length;
  const transfers = content.querySelector('[data-ops-metric="overdue"]');
  if (transfers) transfers.textContent = operationalMetrics(state, now).overdue;
  const results = document.querySelector('#results');
  if (results && ['overdue', 'Overdue'].includes(filters.status) && !results.contains(document.activeElement)) {
    const markup = listResults();
    if (results.innerHTML !== markup) results.innerHTML = markup;
  }
}
setInterval(() => { if (!document.hidden) refreshTime(); }, 15_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshTime(); });
const entry = new URLSearchParams(location.search).get('guide');
if (['1', 'moderation', 'quality'].includes(entry)) startGuide(entry === '1' ? 'incident' : entry);
else render();

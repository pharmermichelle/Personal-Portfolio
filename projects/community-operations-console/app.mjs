import { upgrade, latestArticle, moderationExample, qualityExample, articleExample, operationalMetrics } from './operations.mjs';
import { operationViews, operationsView } from './operations-view.mjs';
import { storageKey, hour, owners, priorities, statuses, channels, flagship, seed, metrics, update, overdue, firstReply, responseTarget } from './model.mjs';

const content = document.querySelector('#content');
const nav = document.querySelector('#nav');
const dialog = document.querySelector('#dialog');
const feedback = document.querySelector('#feedback');
const theme = document.querySelector('#theme');
const themeModes = ['System', 'Light', 'Dark'];
const views = ['Overview', 'Support inbox', 'Incidents', ...operationViews];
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
const btn = (text, action, { id = '', style = '', target = '', disabled = false } = {}) =>
  `<button type="button" data-action="${action}" data-id="${esc(id)}" data-target="${esc(target)}" class="${style}" ${disabled ? 'disabled' : ''}>${esc(text)}</button>`;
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
  return `<ul class="records">${items.map(item => `<li><div>${btn(item.subject, 'ticket', { id: item.id, style: 'text-button' })}
    <small>${item.id} · ${esc(memberName(item.memberId))} · ${esc(item.channel)}</small></div>
    <div class="record-meta"><small>${esc(item.owner)}</small>${tag(item.status, 'teal')}${tag(item.priority, item.priority === 'High' ? 'amber' : '')}</div></li>`).join('')}</ul>`;
}

function incidentList(items) {
  if (!items.length) return empty('No incidents in this view. Escalate a ticket to open one.');
  return `<ul class="records">${items.map(item => `<li><div>${btn(item.title, 'incident', { id: item.id, style: 'text-button' })}
    <small>${item.id} · ${esc(eventName(item.eventId))} · ${esc(item.owner)}</small></div>
    <div class="record-meta">${tag(item.status, 'teal')}${tag(item.severity, item.severity === 'Major' ? 'amber' : '')}</div></li>`).join('')}</ul>`;
}

function overview() {
  const now = Date.now();
  const stats = metrics(state, now);
  const cards = [
    ['Open tickets', stats.open, 'Oldest · ' + duration(stats.oldestHours), 'open'],
    ['Overdue first replies', stats.overdue, 'Open tickets past target', 'overdue'],
    ['Active incidents', stats.activeIncidents, stats.updatesDue + ' updates due', 'active'],
    ['Median first reply', duration(stats.firstReplyHours), stats.responseSample + ' recorded replies', 'answered']
  ];
  const urgent = state.tickets.filter(item => item.status !== 'Resolved')
    .slice().sort((a, b) => Number(overdue(b, now)) - Number(overdue(a, now)) || priorities.indexOf(a.priority) - priorities.indexOf(b.priority) || a.createdAt - b.createdAt);
  return title('Operations overview', 'Coordinate member support and community incident response.', btn('New ticket', 'create', { style: 'primary' })) +
    `<section class="guide panel"><div><h2>Walk through a check-in failure</h2><p>Follow a member report from first reply to verified incident resolution.</p></div>${btn('Start guided demo', 'guide', { style: 'primary' })}</section>
    ${ops().launchers()}<div class="metrics">${cards.map(([label, value, detail, target]) => `<button type="button" data-action="metric" data-target="${target}" class="metric"><span>${label}</span><strong data-dashboard-value="${target}">${value}</strong><small data-dashboard-detail="${target}">${detail}</small></button>`).join('')}</div>
    <div class="columns">
      ${panel('Support queue', ticketList(urgent.slice(0, 4)), btn('View inbox', 'view', { target: 'Support inbox' }))}
      ${panel('Incident activity', incidentList(state.incidents.slice(0, 4)), btn('View incidents', 'view', { target: 'Incidents' }))}
    </div>
    ${panel('Service measures', `<dl class="measures"><div><dt>First replies within target</dt><dd data-response-target>${stats.targetSample ? stats.withinTarget + ' of ' + stats.targetSample : 'No eligible cases'}</dd></div>
    <div><dt>Median incident resolution</dt><dd>${duration(stats.resolutionHours)}<small>${stats.resolutionSample} resolved incidents</small></dd></div></dl><p class="panel-note">All synthetic activity. First reply targets use the current priority, with 2 hours for high and 8 hours for routine.</p>`) }` + ops().dashboard();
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

function listResults() {
  if (operationViews.includes(view)) return ops().results(view, filters);
  const needle = filters.query.trim().toLowerCase();
  const now = Date.now();
  const matches = (...fields) => fields.some(value => value.toLowerCase().includes(needle));
  if (view === 'Incidents') return incidentList(state.incidents.filter(item => matches(item.id, item.title, eventName(item.eventId)) &&
    (!filters.status || (filters.status === 'active' ? item.status !== 'Resolved' : item.status === filters.status))));
  return ticketList(state.tickets.filter(item => matches(item.id, item.subject, memberName(item.memberId), eventName(item.eventId), item.owner) &&
    (!filters.priority || item.priority === filters.priority) && (
      !filters.status || (filters.status === 'open' ? item.status !== 'Resolved' :
        filters.status === 'overdue' ? item.status !== 'Resolved' && overdue(item, now) :
        filters.status === 'answered' ? firstReply(item) : filters.status === 'knowledge' ? item.status === 'Resolved' && item.activity.some(event => event.reference) : item.status === filters.status)
    )));
}

function directory() {
  if (operationViews.includes(view)) return ops().directory(view, filters);
  const inbox = view === 'Support inbox';
  const options = inbox ? [['open', 'All unresolved'], ['overdue', 'Overdue first reply'], ['answered', 'First reply recorded'], ['knowledge', 'Resolved with knowledge reference'], ...statuses] :
    [['active', 'All active'], 'Investigating', 'Monitoring', 'Resolved'];
  return title(view, inbox ? 'Find member requests, assign responsibility, and record replies.' : 'Track escalations, community updates, and recovery.', inbox ? btn('New ticket', 'create', { style: 'primary' }) : '') +
    `<section class="panel"><form id="filters" class="filters">${field('Search', 'query', filters.query, 'search', false)}
    ${select('Status filter', 'status', [['', 'All records'], ...options], filters.status)}
    ${inbox ? select('Priority filter', 'priority', [['', 'All priorities'], ...priorities], filters.priority) : ''}</form>
    <div id="results">${listResults()}</div></section>`;
}

function instruction(heading, text, label, action, id) {
  return `<section class="guide panel" aria-label="Guided demo"><div><small>Guided demo</small><h2>${heading}</h2><p>${text}</p></div>
    <div class="actions">${action ? btn(label, action, { id, style: 'primary' }) : ''}${btn('Exit guide', 'exit-guide')}</div></section>`;
}

function ticketDetail(item) {
  const linked = state.incidents.find(row => row.id === item.incidentId);
  const active = state.incidents.some(row => row.eventId === item.eventId && row.status !== 'Resolved');
  let guidance = '';
  if (guided && item.id === flagship) {
    guidance = !firstReply(item) ? instruction('Acknowledge the member', 'Record a simulated first reply. The response timer stops when the reply is recorded.', 'Open reply form', 'communication', item.id) :
      linked ? instruction('Coordinate the response', 'Open the linked incident to document impact, recovery, and updates.', 'Open linked incident', 'incident', linked.id) :
      item.status === 'Resolved' ? instruction('Restore the demo scenario', 'This sample ticket is already resolved. Reset Demo restores the original open report.', 'Reset Demo', 'reset') :
      instruction('Recognize the pattern', 'Other members reported the same issue. Create an incident and include the related event tickets.', 'Open escalation form', 'escalate', item.id);
  }
  return btn('Back to support inbox', 'back', { style: 'back' }) +
    title(item.subject, [item.id, memberName(item.memberId), eventName(item.eventId)].join(' · '), btn('Manage ticket', 'triage', { id: item.id })) +
    guidance + ops().qualityGuide(item) +
    `<div class="columns">${panel('Ticket details', `<dl class="details"><div><dt>Status</dt><dd>${tag(item.status, 'teal')}</dd></div><div><dt>Priority</dt><dd>${tag(item.priority, item.priority === 'High' ? 'amber' : '')}</dd></div><div><dt>Owner</dt><dd>${esc(item.owner)}</dd></div><div><dt>Channel</dt><dd>${esc(item.channel)}</dd></div><div><dt>First reply target</dt><dd>${date(responseTarget(item))}${!firstReply(item) && item.status !== 'Resolved' ? `<span data-due="${responseTarget(item)}"${overdue(item, Date.now()) ? '' : ' hidden'}> · Overdue</span>` : ''}</dd></div>
    ${item.nextAction ? '<div><dt>Next action</dt><dd>' + esc(item.nextAction) + '</dd></div>' : ''}</dl><div class="panel-actions">
    ${ops().handoffAction(item)}${linked ? btn('View ' + linked.id, 'incident', { id: linked.id }) : item.status !== 'Resolved' ? btn('Escalate to incident', 'escalate', { id: item.id }) + (active ? btn('Link existing incident', 'link', { id: item.id }) : '') : ''}</div>`)}
    ${panel('Communication and activity', timeline(item.activity), btn('Record communication', 'communication', { id: item.id }))}</div>` + ops().ticketQuality(item);
}

function incidentDetail(item) {
  const linked = state.tickets.filter(row => row.incidentId === item.id);
  const advisory = item.activity.some(entry => entry.kind === 'Community update');
  let guidance = '';
  if (guided && linked.some(row => row.id === flagship)) {
    if (item.status === 'Resolved') guidance = instruction('Guided demo complete', 'Review how a member report became a coordinated response. The overview reflects the completed incident.', 'Review dashboard', 'exit-guide');
    else if (!advisory) guidance = instruction('Inform the community', 'Record an advisory and set the next expected update time.', 'Open advisory form', 'advisory', item.id);
    else if (item.status === 'Investigating') guidance = instruction('Verify the recovery signal', 'Move to monitoring after recording what changed in the simulated check-in flow.', 'Open monitoring form', 'monitor', item.id);
    else guidance = instruction('Close the incident', 'Document a successful check-in and record the final community update.', 'Open resolution form', 'resolve', item.id);
  }
  return btn('Back to incidents', 'back', { style: 'back' }) +
    title(item.title, [item.id, eventName(item.eventId), item.owner].join(' · ')) + guidance +
    `<div class="columns">${panel('Response details', `<dl class="details"><div><dt>Status</dt><dd>${tag(item.status, 'teal')}</dd></div><div><dt>Severity</dt><dd>${tag(item.severity, item.severity === 'Major' ? 'amber' : '')}</dd></div>
    <div><dt>Impact</dt><dd>${esc(item.impact)}</dd></div>
    ${item.nextUpdate ? '<div><dt>Next update</dt><dd>' + date(item.nextUpdate) + `<span data-due="${item.nextUpdate}"${item.nextUpdate <= Date.now() ? '' : ' hidden'}> · Overdue</span>` + '</dd></div>' : '<div><dt>Verification</dt><dd>' + esc(item.verification) + '</dd></div>'}</dl>
    ${item.status === 'Resolved' ? '' : `<div class="panel-actions">${ops().handoffAction(item)}${btn('Record status update', 'advisory', { id: item.id })}
    ${item.status === 'Investigating' ? btn('Enter monitoring', 'monitor', { id: item.id, disabled: !advisory }) : btn('Resolve incident', 'resolve', { id: item.id, style: 'primary' })}</div>`}`)}
    ${panel('Incident timeline', timeline(item.activity))}</div>${panel('Linked support tickets', ticketList(linked))}`;
}

function render(focus = false) {
  nav.innerHTML = views.map((name, index) => `<button type="button" data-action="view" data-target="${name}" ${name === view ? 'aria-current="page"' : ''}><span aria-hidden="true">${['▦', '☷', '◇', '⚑', '⇄', '▤', '✓'][index]}</span>${name}</button>`).join('');
  const row = state.tickets.find(item => item.id === selectedId);
  const incident = state.incidents.find(item => item.id === selectedId);
  content.innerHTML = row ? ticketDetail(row) : incident ? incidentDetail(incident) : (selectedId && ops().detailView(selectedId)) || (view === 'Overview' ? overview() : directory());
  if (focus) content.querySelector('h1').focus();
}

function go(target, status = '') {
  view = target;
  selectedId = null;
  filters = { query: '', status, priority: '' };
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
  const articles = state.articles.filter(latestArticle).map(row => [row.id, latestArticle(row).title + ' · v' + latestArticle(row).number]);
  const forms = {
    create: ['Create ticket', field('Subject', 'subject') + select('Synthetic member', 'memberId', state.members.map(row => [row.id, row.name])) +
      select('Event', 'eventId', state.events.map(row => [row.id, row.name])) + select('Channel', 'channel', channels) +
      select('Priority', 'priority', priorities, 'Routine') + select('Owner', 'owner', owners) + area('Member report', 'report'), 'Ticket created.'],
    triage: ['Manage ticket', select('Owner', 'owner', item?.owner && item.owner !== 'Unassigned' ? [item.owner] : owners, item?.owner) + select('Priority', 'priority', priorities, item?.priority) +
      select('Status', 'status', statuses, qualityMode ? 'Resolved' : item?.status) + area('Next action or resolution summary', 'outcome', qualityMode ? 'Shared the replay location from published guidance.' : item?.nextAction, false), 'Ticket updated.'],
    communication: ['Record communication', '<p>Choose the audience. The entry is recorded in this simulation.</p>' +
      select('Audience', 'kind', ['Member reply', 'Internal note']) +
      select('Knowledge reference', 'articleId', [['', 'No article'], ...articles], qualityMode ? articleExample : '') +
      area('Message', 'message', qualityMode ? 'The replay is under Resources in the event summary. Please let us know if it is missing.' : step ? 'Thanks for reporting this. We are investigating the missing check-in confirmation and will share an update.' : ''), 'Simulated communication recorded.'],
    escalate: ['Escalate to incident', field('Incident title', 'title', step ? 'Workshop check-in failure' : '') +
      select('Incident owner', 'owner', owners.slice(1), 'Jordan Ellis') + select('Severity', 'severity', ['Major', 'Minor']) +
      area('Observed impact', 'impact', step ? 'Workshop attendees report check-in confirmations are missing.' : '') +
      field('Next update time (local)', 'nextUpdate', nextTime, 'datetime-local') +
      (related.length ? `<fieldset><legend>Related tickets</legend>${related.map(row => `<label class="check"><input type="checkbox" name="related" value="${row.id}" ${step ? 'checked' : ''}>${esc(row.subject)}</label>`).join('')}</fieldset>` : ''), 'Incident opened and tickets linked.'],
    link: ['Link existing incident', select('Incident', 'incidentId', choices.map(row => [row.id, row.title])), 'Ticket linked.'],
    advisory: ['Record community status update', area('Community update', 'message', step ? 'We are investigating missing workshop check-in confirmations. We will share a further update after checking the event flow.' : '') +
      field('Next update time (local)', 'nextUpdate', nextTime, 'datetime-local'), 'Simulated community update recorded.'],
    monitor: ['Enter monitoring', area('Observed recovery signal', 'message', step ? 'Confirmations are returning for synthetic test attendees. We are checking additional registrations.' : ''), 'Incident moved to monitoring.'],
    resolve: ['Resolve incident', area('Verification evidence', 'verification', step ? 'Two fictional attendees completed check-in and received confirmations in the event view.' : '') +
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
    const values = Object.fromEntries(data);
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
      save(update(state, { type: action, id, values }), message);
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
  if (action === 'metric') return go(target === 'active' ? 'Incidents' : 'Support inbox', target);
  if (action === 'guide') return startGuide();
  if (action === 'guide-moderation') return startGuide('moderation');
  if (action === 'guide-quality') return startGuide('quality');
  if (action === 'open-ops' || action === 'open-record') {
    const nextView = { R: 'Moderation', H: 'Handoffs', K: 'Knowledge base', T: 'Support inbox', I: 'Incidents' }[id[0]];
    if (view !== nextView) filters = { query: '', status: '', priority: '' };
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
  if (view === 'Overview') {
    const stats = metrics(state, now);
    const next = operationalMetrics(state, now);
    const values = { '[data-dashboard-value="overdue"]': stats.overdue, '[data-dashboard-detail="open"]': 'Oldest · ' + duration(stats.oldestHours),
      '[data-dashboard-detail="active"]': stats.updatesDue + ' updates due', '[data-ops-metric="overdue"]': next.overdue,
      '[data-response-target]': stats.targetSample ? stats.withinTarget + ' of ' + stats.targetSample : 'No eligible cases' };
    for (const [selector, value] of Object.entries(values)) {
      const element = content.querySelector(selector);
      if (element && element.textContent !== String(value)) element.textContent = value;
    }
  }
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

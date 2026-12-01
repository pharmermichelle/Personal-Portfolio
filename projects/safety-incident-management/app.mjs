import { key, categories, severities, departments, registers, date, seed, summary, latestRecords, scheduledChecks, closureBlocker, actionNeedsEvidence, hasText, update } from './model.mjs';

const nav = document.querySelector('#navigation');
const content = document.querySelector('#content');
const dialog = document.querySelector('#dialog');
const status = document.querySelector('#status');
const pages = ['Workspace', 'Incidents', 'Safety & Compliance', 'Reports'];
const theme = document.querySelector('#theme');
const themeKey = key + '.theme';
let page = 'Workspace';
let registerPage;
let displayDate = date();
let guideRecap = false;
let selected;
let guided = false;
let state;
try { state = JSON.parse(localStorage.getItem(key)); } catch { /* Seed below. */ }
if (!state?.incidents || !state?.logs || !state?.sops) state = seed();

function applyTheme(value) {
  document.documentElement.dataset.theme = value;
  theme.setAttribute('aria-pressed', String(value === 'dark'));
}

try {
  const saved = localStorage.getItem(themeKey);
  applyTheme(['light', 'dark'].includes(saved) ? saved : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch { applyTheme('light'); }

const escape = text => String(text ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const btn = (label, action, id = '', extra = '') => `<button type="button" data-action="${action}" data-id="${id}" ${extra}>${escape(label)}</button>`;
const field = (label, name, value = '', type = 'text') => `<label>${label}<input required maxlength="120" type="${type}" name="${name}" value="${escape(value)}"></label>`;
const area = (label, name, value = '') => `<label>${label}<textarea required maxlength="700" name="${name}">${escape(value)}</textarea></label>`;
const select = (label, name, options, selected) => `<label>${label}<select name="${name}">${options.map(option => `<option${option === selected ? ' selected' : ''}>${option}</option>`).join('')}</select></label>`;
const title = (name, actions = '') => `<div class="heading"><h1 tabindex="-1">${escape(name)}</h1><div class="actions">${actions}</div></div>`;
const list = (items, empty) => items.length ? '<ul class="entries">' + items.map(item => '<li>' + item + '</li>').join('') + '</ul>' : '<p>' + empty + '</p>';
const tag = value => `<span class="tag">${escape(value)}</span>`;

function save(next, message) {
  state = next;
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { message += ' Browser storage is unavailable. Changes last for this tab.'; }
  status.textContent = message;
}

function incidentList(items, empty = 'No reports match this status. Report a fictional incident or select another filter.') {
  return list(items.map(item => `<div>${btn(item.title, 'open', item.id, 'class="link"')}<p>${escape(item.type)} · ${escape(item.department)} · ${item.occurred}</p></div><div>${tag(item.severity)} ${tag(item.status)}</div>`), empty);
}

const reportButton = () => btn('Report an incident', 'report', '', 'class="primary"');

function actionRows() {
  return state.incidents.filter(item => item.status !== 'Resolved')
    .flatMap(item => item.actions.filter(actionNeedsEvidence).map(action => ({ item, action })))
    .sort((first, second) => first.action.due.localeCompare(second.action.due));
}

function workList(overdueOnly = false) {
  return list(actionRows().map(({ item, action }) =>
    `<div data-due="${escape(action.due)}"${overdueOnly ? ' data-overdue-only' : ''}><strong>${escape(action.title)}</strong>
    <p>${escape(action.owner)} · ${escape(action.due)} · <span data-due-label></span></p></div>
    ${btn('Open ' + item.title, 'open', item.id)}`), overdueOnly ? '' : 'No assigned actions need attention.');
}

function metrics() {
  return `<section class="metrics" aria-label="Safety metrics">${[
    ['Open reports', 'open'], ['Days since last incident', 'daysSince'], ['Overdue actions', 'overdue'],
    ['Near misses', 'nearMisses'], ['Resolved reports', 'resolved']
  ].map(([label, field]) => `<div class="panel"><span>${label}</span><strong data-metric="${field}"></strong></div>`).join('')}</section>`;
}

function workspace() {
  return title('Workspace') +
    `<section class="panel intro" aria-labelledby="intro-title"><div><h2 id="intro-title">New to the workspace?</h2><p>Follow a fictional near miss from report to resolution.</p></div>${btn('Start walkthrough', 'guide')}</section>` +
    `<div class="actions workspace-actions">${reportButton()}</div>` +
    (guideRecap ? '<p class="panel recap">Walkthrough complete. The sample near miss is resolved. Report totals are now <strong data-metric="open"></strong> open and <strong data-metric="resolved"></strong> resolved.</p>' : '') +
    `<div class="columns"><section class="panel"><h2>Actions needing attention</h2>${workList()}</section>
    <section class="panel"><h2>Open incidents and near misses</h2>${incidentList(state.incidents.filter(item => item.status !== 'Resolved'), 'No open reports.')}</section>
    <section class="panel"><h2>Scheduled safety activities</h2>${list(scheduledChecks(state).map(record =>
      `<div data-due="${escape(record.due)}"><strong>${escape(record.name)}</strong><p>${escape(record.due)} · <span data-due-label></span></p></div>
      ${btn('Open ' + record.register, 'register-view', '', `data-register="${record.register}"`)}`), 'No safety activities scheduled.')}</section></div>` + metrics();
}

function reports() {
  return title('Reports') + metrics() +
    `<section class="panel"><h2>Overdue actions</h2><p data-overdue-empty>No actions are overdue.</p>${workList(true)}</section>
      <section class="panel"><h2>Reporting trends</h2><p><strong data-metric="last30"></strong> reports in the last 30 calendar days · <strong data-metric="preceding30"></strong> in the preceding 30.</p><p>Counts include incidents and near misses by occurrence date.</p></section>
      <section class="panel"><h2>Report history</h2>${incidentList(state.incidents)}</section>`;
}

function compliance() {
  return title('Safety & Compliance') + '<section class="panel"><h2>Safety records</h2><p>Open a register to log a result or check the next due date.</p>' +
    list([...Object.keys(registers), 'SOPs'].map(name => btn(name, 'register-view', '', `data-register="${name}"`)), '') + '</section>';
}

function refreshDates(today = date()) {
  displayDate = today;
  const counts = summary(state, today);
  for (const node of content.querySelectorAll('[data-metric]')) {
    const value = String(counts[node.dataset.metric] ?? 'Unavailable');
    if (node.textContent !== value) node.textContent = value;
  }
  for (const node of content.querySelectorAll('[data-due]')) {
    const overdue = node.dataset.due < today;
    const label = node.querySelector('[data-due-label]');
    const value = overdue ? 'Overdue' : node.dataset.due === today ? 'Due today' : 'Scheduled';
    if (label.textContent !== value) label.textContent = value;
    const row = node.closest('li');
    if (row && node.hasAttribute('data-overdue-only')) {
      // A row can become overdue while open, but never remove a focused control.
      if (overdue || !row.contains(document.activeElement)) row.hidden = !overdue;
    }
  }
  const empty = content.querySelector('[data-overdue-empty]');
  if (empty) empty.hidden = actionRows().some(({ action }) => action.due < today);
}

function guidePanel(item) {
  if (!guided || item.id !== 2) return '';
  const next = item.actions.find(actionNeedsEvidence);
  let step;
  if (item.status === 'Resolved') {
    step = ['Guided demo complete', 'Return to Workspace to see the updated counts.', 'Return to Workspace', 'finish-guide'];
  } else if (!hasText(item.findings) || !hasText(item.cause)) {
    step = ['Investigate the near miss', 'Review the example findings and root cause. You can edit either before saving.', 'Record investigation', 'investigate'];
  } else if (!item.actions.length) {
    step = ['Assign preventive work', 'Assign Pharmacy a preventive action to separate storage for look-alike labels.', 'Assign preventive action', 'action'];
  } else if (next) {
    step = ['Record completion evidence', 'Review the example evidence or describe another fictional check.', 'Document action completion', 'complete'];
  } else {
    step = ['Close the investigation', 'Review the example summary of what changed and how it was checked.', 'Resolve incident', 'resolve'];
  }
  const [heading, description, label, action] = step;
  return `<section class="panel guide" aria-label="Guided demo"><div><small>Guided demo</small><h2>${heading}</h2><p>${description}</p></div>
    <div class="actions">${action ? btn(label, action, item.id, `class="primary" data-task="${next?.id ?? ''}"`) : ''}${item.status !== 'Resolved' ? btn('Exit walkthrough', 'exit-guide') : ''}</div></section>`;
}

function startGuide() {
  guided = true;
  page = 'Incidents';
  selected = 2;
  render();
}

function investigationHistory(item) {
  const revisions = item.investigationRevisions ?? [];
  if (!revisions.length) return '';
  const snapshot = record => `${escape(record.department)}<br>Findings: ${escape(record.findings || 'Not recorded')}<br>Root cause: ${escape(record.cause || 'Not recorded')}`;
  return `<details><summary>Investigation history (${revisions.length})</summary>
    ${list(revisions.map(revision => `<div><strong><time datetime="${escape(revision.timestamp)}">${escape(new Date(revision.timestamp).toLocaleString())}</time></strong>
      <p><strong>Previous</strong> · ${snapshot(revision.previous)}</p>
      <p><strong>Updated</strong> · ${snapshot(revision.updated)}</p></div>`), '')}</details>`;
}

function detail(item) {
  const open = item.status !== 'Resolved';
  const inGuide = guided && item.id === 2;
  const blocked = open ? closureBlocker(item) : '';
  const pending = item.actions.find(actionNeedsEvidence);
  const completionLabel = pending?.done ? 'Record missing evidence' : 'Document action completion';
  const hasInvestigation = hasText(item.findings) && hasText(item.cause);
  const nextIsAssignment = hasInvestigation && !item.actions.length;
  let next = '';
  if (open && !inGuide) {
    if (!hasInvestigation) next = btn('Record investigation', 'investigate', item.id, 'class="primary"');
    else if (nextIsAssignment) next = btn('Assign action', 'action', item.id, 'class="primary"');
    else if (pending) next = btn(completionLabel, 'complete', item.id, `class="primary" data-task="${pending.id}"`);
    else if (!blocked) next = btn('Resolve incident', 'resolve', item.id, 'class="primary"');
  }
  return title(item.title, inGuide ? '' : btn('Back to incidents', 'view', '', 'data-view="Incidents"') + next) +
    guidePanel(item) + (blocked && !inGuide ? `<p class="panel"><strong>Before resolution:</strong> ${escape(blocked)}</p>` : '') +
    `<div class="columns"><section class="panel"><h2>Report</h2><p>${tag(item.type)} ${tag(item.severity)} ${tag(item.status)}</p><p>${escape(item.category)} · ${escape(item.department)} · ${escape(item.occurred)}</p><p>${escape(item.detail)}</p></section>
    <section class="panel"><h2>Investigation and root cause</h2><p><strong>Findings</strong><br>${escape(item.findings || 'Investigation findings have yet to be recorded.')}</p><p><strong>Root cause</strong><br>${escape(item.cause || 'Root cause has yet to be recorded.')}</p>
    ${open && !inGuide && hasInvestigation ? btn('Revise investigation', 'investigate', item.id) : ''}${investigationHistory(item)}</section>
    <section class="panel"><div class="heading"><h2>Corrective and preventive actions</h2>${open && !inGuide && !nextIsAssignment ? btn('Assign action', 'action', item.id) : ''}</div>
    ${list(item.actions.map(action => `<div><strong>${escape(action.title)}</strong><p>${escape(action.type)} · ${escape(action.owner)} · due ${escape(action.due)}</p>${action.evidence ? '<p>Evidence · ' + escape(action.evidence) + '</p>' : ''}</div>${!actionNeedsEvidence(action) ? tag('Completed') : !open || inGuide || action === pending && hasInvestigation ? tag(action.done ? 'Completion evidence missing' : 'Needs evidence') : btn('Complete action', 'complete', item.id, `data-task="${action.id}"`)}`), 'No actions assigned.')}</section>
    <section class="panel"><h2>Resolution and activity</h2><p>${escape(item.resolution || 'Awaiting investigation and completed actions.')}</p>
    ${list(item.history.map(escape), 'No activity yet.')}</section></div>`;
}

function register(name) {
  const records = state.logs[name] ?? [];
  const latest = new Set(latestRecords(records).map(item => item.id));
  return title(name, btn('Back to Safety & Compliance', 'view', '', 'data-view="Safety & Compliance"') + btn('Log record', 'register', '', 'class="primary"')) + '<section class="panel"><h2>Records</h2>' +
    list(records.map(item => `<div><strong>${escape(item.name)}</strong><p>${escape(item.detail)}</p><p>Recorded ${item.recorded} · Next due ${item.due}</p></div>${latest.has(item.id) ? `<span class="tag" data-due="${escape(item.due)}"><span data-due-label></span></span>` : tag('Historical')}`),
      'No records yet. Log a fictional result and set the next due date to track recurrence.') + '</section>';
}

function documents() {
  return title('Standard operating procedures', btn('Back to Safety & Compliance', 'view', '', 'data-view="Safety & Compliance"') + btn('Create SOP', 'version', '', 'class="primary"')) +
    list(state.sops.map(doc => `<section class="panel doc"><div class="heading"><h2>${escape(doc.name)}</h2><div class="actions">${btn('Add version', 'version', doc.id)}${btn('Acknowledge current version', 'ack', doc.id)}</div></div>
    ${list(doc.versions.slice().reverse().map(version => `<div><strong>Version ${version.number} · ${version.recorded}</strong><p>${escape(version.text)}</p><p>Acknowledged by ${escape(version.acknowledgments.join(', ') || 'no departments yet')}</p></div>`), 'No versions recorded.')}</section>`), 'Create an SOP to track its version history and departmental acknowledgments.');
}

function render(focus = true) {
  nav.innerHTML = pages.map(name => btn(name, 'view', '', `data-view="${name}" ${name === page ? 'aria-current="page"' : ''}`)).join('');
  const item = state.incidents.find(incident => incident.id === selected);
  if (item) content.innerHTML = detail(item);
  else if (page === 'Workspace') content.innerHTML = workspace();
  else if (page === 'Reports') content.innerHTML = reports();
  else if (page === 'Incidents') {
    content.innerHTML = title(page, reportButton()) +
      `<section class="panel">${select('Filter by status', 'filter', ['All', 'Reported', 'Investigating', 'Resolved'])}<div id="results">${incidentList(state.incidents)}</div></section>`;
    content.querySelector('select').addEventListener('change', event => {
      document.querySelector('#results').innerHTML = incidentList(state.incidents.filter(incident => event.target.value === 'All' || incident.status === event.target.value));
    });
  } else content.innerHTML = registerPage === 'SOPs' ? documents() : registerPage ? register(registerPage) : compliance();
  refreshDates();
  if (focus) content.querySelector('h1').focus();
}

function openDialog(type, id, actionId) {
  const item = state.incidents.find(incident => incident.id === id);
  const documentRecord = state.sops.find(sop => sop.id === id);
  const labels = registers[registerPage];
  const sample = guided && item?.id === 2;
  const configs = {
    report: ['Report an incident', field('Report title', 'title') + select('Report type', 'type', ['Incident', 'Near miss']) +
      select('Classification', 'category', categories) + select('Severity', 'severity', severities) + select('Responsible department', 'department', departments) +
      field('Date occurred', 'occurred', date(), 'date') + area('What happened?', 'detail')],
    investigate: ['Record investigation', select('Responsible department', 'department', departments, item?.department) +
      area('Findings', 'findings', item?.findings || (sample ? 'Similar labels were placed in the same staging area.' : '')) +
      area('Root cause', 'cause', item?.cause || (sample ? 'Look-alike labels shared a staging bin.' : ''))],
    action: ['Assign improvement action', select('Action type', 'type', ['Corrective', 'Preventive'], sample ? 'Preventive' : undefined) +
      field('Action title', 'title', sample ? 'Separate storage for look-alike labels' : '') +
      select('Responsible department', 'owner', departments, item?.department) + field('Due date', 'due', date(7), 'date')],
    complete: ['Complete action', area('Completion evidence', 'evidence', sample ? 'Separate storage verified during a simulated shift review.' : '')],
    resolve: ['Resolve incident', '<p>Resolution requires documented findings, a root cause, and completion evidence for every improvement action.</p>' + area('Resolution summary', 'resolution', sample ? 'Separate storage was introduced and verified during a simulated shift review.' : '')],
    register: ['Log record', labels ? field(labels[0], 'name') + area(labels[1], 'detail') + field('Recorded date', 'recorded', date(), 'date') +
      field(labels[2], 'due', date(7), 'date') : ''],
    version: [documentRecord ? 'Add SOP version' : 'Create SOP', (documentRecord ? '' : field('SOP title', 'name')) + area('Procedure or version changes', 'text')],
    ack: ['Acknowledge current version', select('Department', 'owner', departments)],
    reset: ['Reset demo?', '<p>Restore the example reports and erase this demo’s changes in this browser.</p>']
  };
  const [name, fields] = configs[type];
  const opener = document.activeElement;
  dialog.innerHTML = `<form><h2 id="dialog-title">${name}</h2>${fields}<p role="alert"></p><div class="actions">${btn('Cancel', 'cancel')}<button class="primary" type="submit">${type === 'reset' ? 'Reset Demo' : 'Save'}</button></div></form>`;
  dialog.addEventListener('close', () => { if (opener.isConnected) opener.focus(); }, { once: true });
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, value.trim()]));
    const error = dialog.querySelector('[role=alert]');
    if (!['investigate', 'complete', 'resolve'].includes(type) && Object.values(values).some(value => !value)) { error.textContent = 'Enter a value in every field.'; return; }
    try {
      if (type === 'reset') {
        page = 'Workspace';
        guideRecap = false;
        guided = false;
        selected = undefined;
        save(seed(), 'Demo reset.');
      } else {
        save(update(state, { type, id, actionId, values, register: registerPage }), name + ' saved.');
        if (type === 'report') {
          page = 'Incidents';
          selected = state.incidents[0].id;
        }
      }
      dialog.close();
      render();
    } catch (issue) { error.textContent = issue.message; }
  });
  dialog.showModal();
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, id, task, view, register: targetRegister } = control.dataset;
  if (action === 'theme') {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(themeKey, next); } catch { /* Theme remains active in this tab. */ }
    return;
  }
  if (action === 'register-view') {
    page = 'Safety & Compliance';
    registerPage = targetRegister;
    selected = undefined;
    guided = false;
    return render();
  }
  if (action === 'cancel') return dialog.close();
  if (action === 'guide') return startGuide();
  if (action === 'exit-guide' || action === 'finish-guide') {
    guided = false;
    guideRecap = action === 'finish-guide';
    page = 'Workspace';
    selected = undefined;
    return render();
  }
  if (action === 'view' || action === 'open') {
    page = view || 'Incidents';
    registerPage = undefined;
    guided = false;
    selected = id ? Number(id) : undefined;
    return render();
  }
  openDialog(action, Number(id), Number(task));
});
if (new URLSearchParams(window.location.search).get('guide') === '1') startGuide();
else render(false);

function refreshOnDateChange() {
  const today = date();
  if (!document.hidden && today !== displayDate) refreshDates(today);
}

document.addEventListener('visibilitychange', refreshOnDateChange);
setInterval(refreshOnDateChange, 30_000);

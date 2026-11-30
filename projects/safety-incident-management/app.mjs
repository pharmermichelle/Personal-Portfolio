import { key, categories, severities, departments, registers, date, seed, summary, latestRecords, update, hasText, hasCompletionEvidence } from './model.mjs';

const nav = document.querySelector('#navigation');
const content = document.querySelector('#content');
const dialog = document.querySelector('#dialog');
const status = document.querySelector('#status');
const pages = ['Overview', 'Incidents', ...Object.keys(registers), 'SOPs'];
let page = 'Overview';
let selected;
let guided = false;
let state;
try { state = JSON.parse(localStorage.getItem(key)); } catch { /* Seed below. */ }
if (!state?.incidents || !state?.logs || !state?.sops) state = seed();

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

function incidentList(items) {
  return list(items.map(item => `<div>${btn(item.title, 'open', item.id, 'class="link"')}<p>${escape(item.type)} · ${escape(item.department)} · ${item.occurred}</p></div><div>${tag(item.severity)} ${tag(item.status)}</div>`), 'No reports match this status. Report a fictional incident or select another filter.');
}

function overview() {
  const counts = summary(state);
  return title('Safety performance', btn('Report incident', 'report', '', 'class="primary"')) +
    `<section class="panel guide"><div><h2>Try a guided demo</h2><p>Investigate a fictional medication near miss and document the evidence for closure.</p></div>${btn('Start guided demo', 'guide', '', 'class="primary"')}</section>
    <section class="metrics" aria-label="Safety metrics">${[
      ['Open reports', counts.open], ['Days since last incident', counts.daysSince ?? '—'],
      ['Overdue actions', counts.overdue], ['Near misses', counts.nearMisses], ['Resolved reports', counts.resolved]
    ].map(([label, value]) => `<div class="panel"><span>${label}</span><strong>${value}</strong></div>`).join('')}</section>
    <section class="panel"><h2>Overdue corrective and preventive actions</h2>${list(state.incidents.flatMap(item => item.actions.filter(action => !action.done && action.due < date()).map(action =>
      `<div><strong>${escape(action.title)}</strong><p>${escape(action.owner)} · due ${action.due}</p></div>${btn('Open incident', 'open', item.id)}`)), 'No actions are overdue.')}</section>
    <section class="panel"><h2>Recent reports</h2>${incidentList(state.incidents.slice(0, 5))}</section>`;
}

function guidePanel(item) {
  if (!guided || item.id !== 2) return '';
  const next = item.actions.find(action => !hasCompletionEvidence(action));
  let step;
  if (item.status === 'Resolved') {
    step = ['Guided demo complete', 'Review the resolution and the evidence in the activity log. Reset Demo restores the original report.'];
  } else if (!hasText(item.findings) || !hasText(item.cause)) {
    step = ['Investigate the near miss', 'Try a fictional finding such as “Similar labels were placed in the same staging area.” Record a contributing cause such as shared staging bins.', 'Open investigation form', 'investigate'];
  } else if (!item.actions.length) {
    step = ['Assign preventive work', 'Assign Pharmacy a preventive action to separate storage for look-alike labels.', 'Open action form', 'action'];
  } else if (next) {
    step = ['Record completion evidence', 'Use fictional evidence such as “Separate storage verified during a simulated shift review.”', 'Open completion form', 'complete'];
  } else {
    step = ['Close the investigation', 'Write a short summary of the change and how it was checked.', 'Open resolution form', 'resolve'];
  }
  const [heading, description, label, action] = step;
  return `<section class="panel guide" aria-label="Guided demo"><div><small>Guided demo</small><h2>${heading}</h2><p>${description}</p></div>
    <div class="actions">${action ? btn(label, action, item.id, `class="primary" data-task="${next?.id ?? ''}"`) : ''}${btn('Exit guide', 'exit-guide')}</div></section>`;
}

function startGuide() {
  guided = true;
  page = 'Incidents';
  selected = 2;
  render();
}

function investigationHistory(item) {
  const revisions = (item.investigationRevisions ?? []).map(({ timestamp, previous, updated }) =>
    `<div><strong>Revised <time datetime="${escape(timestamp)}">${escape(timestamp.replace('T', ' ').replace(/\.\d+Z$/, ' UTC'))}</time></strong>
      ${[['findings', 'Findings'], ['cause', 'Root cause'], ['department', 'Department']].map(([key, label]) =>
        `<p><strong>${label}</strong><br>Previous: ${escape(previous[key] || 'Unrecorded')}<br>Updated: ${escape(updated[key])}</p>`).join('')}</div>`);
  return `<h3>Investigation revision history</h3>${list(revisions, 'No investigation revisions recorded.')}`;
}

function actionEntry(action, incident) {
  const status = hasCompletionEvidence(action) ? tag('Completed') : action.done ? tag('Completion evidence missing') : '';
  const control = incident.status === 'Resolved' || hasCompletionEvidence(action) ? '' :
    btn(action.done ? 'Record missing evidence' : 'Complete action', 'complete', incident.id, `data-task="${action.id}"`);
  return `<div><strong>${escape(action.title)}</strong><p>${escape(action.type)} · ${escape(action.owner)} · due ${escape(action.due)}</p>
    ${hasText(action.evidence) ? '<p>Evidence · ' + escape(action.evidence) + '</p>' : ''}</div><div>${status}${control}</div>`;
}

function detail(item) {
  const open = item.status !== 'Resolved';
  return title(item.title, btn('Back to incidents', 'view', '', 'data-view="Incidents"') + (open ? btn('Resolve incident', 'resolve', item.id, 'class="primary"') : '')) +
    guidePanel(item) + `<div class="columns"><section class="panel"><h2>Report</h2><p>${tag(item.type)} ${tag(item.severity)} ${tag(item.status)}</p><p>${escape(item.category)} · ${escape(item.department)} · ${item.occurred}</p><p>${escape(item.detail)}</p></section>
    <section class="panel"><h2>Investigation and root cause</h2><p><strong>Findings</strong><br>${escape(item.findings || 'Investigation findings have yet to be recorded.')}</p><p><strong>Root cause</strong><br>${escape(item.cause || 'Root cause has yet to be recorded.')}</p>${open ? btn('Record investigation', 'investigate', item.id) : ''}${investigationHistory(item)}</section>
    <section class="panel"><div class="heading"><h2>Corrective and preventive actions</h2>${open ? btn('Assign action', 'action', item.id) : ''}</div>
    ${list(item.actions.map(action => actionEntry(action, item)), 'No actions assigned. Add corrective or preventive work with a responsible department and due date.')}</section>
    <section class="panel"><h2>Resolution and activity</h2><p>${escape(item.resolution || 'Awaiting investigation and completed actions.')}</p>
    ${list(item.history.map(escape), 'No activity yet.')}</section></div>`;
}

function register(name) {
  const records = state.logs[name] ?? [];
  const latest = new Set(latestRecords(records).map(item => item.id));
  return title(name, btn('Log record', 'register', '', 'class="primary"')) + '<section class="panel"><h2>Records</h2>' +
    list(records.map(item => `<div><strong>${escape(item.name)}</strong><p>${escape(item.detail)}</p><p>Recorded ${item.recorded} · Next due ${item.due}</p></div>${tag(!latest.has(item.id) ? 'Historical' : item.due < date() ? 'Overdue' : item.due === date() ? 'Due today' : 'Current')}`),
      'No records yet. Log a fictional result and set the next due date to track recurrence.') + '</section>';
}

function documents() {
  return title('Standard operating procedures', btn('Create SOP', 'version', '', 'class="primary"')) +
    list(state.sops.map(doc => `<section class="panel doc"><div class="heading"><h2>${escape(doc.name)}</h2><div class="actions">${btn('Add version', 'version', doc.id)}${btn('Acknowledge current version', 'ack', doc.id)}</div></div>
    ${list(doc.versions.slice().reverse().map(version => `<div><strong>Version ${version.number} · ${version.recorded}</strong><p>${escape(version.text)}</p><p>Acknowledged by ${escape(version.acknowledgments.join(', ') || 'no departments yet')}</p></div>`), 'No versions recorded.')}</section>`), 'Create an SOP to track its version history and departmental acknowledgments.');
}

function render(focus = true) {
  nav.innerHTML = pages.map(name => btn(name, 'view', '', `data-view="${name}" ${name === page ? 'aria-current="page"' : ''}`)).join('');
  const item = state.incidents.find(incident => incident.id === selected);
  if (item) content.innerHTML = detail(item);
  else if (page === 'Overview') content.innerHTML = overview();
  else if (page === 'Incidents') {
    content.innerHTML = title(page, btn('Report incident', 'report', '', 'class="primary"')) +
      `<section class="panel">${select('Filter by status', 'filter', ['All', 'Reported', 'Investigating', 'Resolved'])}<div id="results">${incidentList(state.incidents)}</div></section>`;
    content.querySelector('select').addEventListener('change', event => {
      document.querySelector('#results').innerHTML = incidentList(state.incidents.filter(incident => event.target.value === 'All' || incident.status === event.target.value));
    });
  } else content.innerHTML = page === 'SOPs' ? documents() : register(page);
  if (focus) content.querySelector('h1').focus();
}

function openDialog(type, id, actionId) {
  const item = state.incidents.find(incident => incident.id === id);
  const documentRecord = state.sops.find(sop => sop.id === id);
  const labels = registers[page];
  const configs = {
    report: ['Report a fictional incident', field('Report title', 'title') + select('Report type', 'type', ['Incident', 'Near miss']) +
      select('Classification', 'category', categories) + select('Severity', 'severity', severities) + select('Responsible department', 'department', departments) +
      field('Date occurred', 'occurred', date(), 'date') + area('What happened?', 'detail')],
    investigate: ['Record investigation', select('Responsible department', 'department', departments, item?.department) +
      area('Findings', 'findings', item?.findings) + area('Root cause', 'cause', item?.cause)],
    action: ['Assign improvement action', select('Action type', 'type', ['Corrective', 'Preventive']) + field('Action title', 'title') +
      select('Responsible department', 'owner', departments, item?.department) + field('Due date', 'due', date(7), 'date')],
    complete: ['Complete action', area('Completion evidence', 'evidence')],
    resolve: ['Resolve incident', '<p>Resolution requires documented findings, a root cause, and completion evidence for every improvement action.</p>' + area('Resolution summary', 'resolution')],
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
        page = 'Overview';
        guided = false;
        selected = undefined;
        save(seed(), 'Demo reset.');
      } else {
        save(update(state, { type, id, actionId, values, register: page }), name + ' saved.');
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
  const { action, id, task, view } = control.dataset;
  if (action === 'cancel') return dialog.close();
  if (action === 'guide') return startGuide();
  if (action === 'exit-guide') {
    guided = false;
    page = 'Overview';
    selected = undefined;
    return render();
  }
  if (action === 'view' || action === 'open') {
    page = view || 'Incidents';
    selected = id ? Number(id) : undefined;
    return render();
  }
  openDialog(action, Number(id), Number(task));
});
if (new URLSearchParams(window.location.search).get('guide') === '1') startGuide();
else render(false);

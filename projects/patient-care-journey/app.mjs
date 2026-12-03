import { departments, daysBetween, operationsMetrics, canAppeal } from './operations.mjs';
import { visitOutcomes } from './visit.mjs';
import { stages, owners, services, payers, priorities, checklist, storageKey, day, seed, restoreState, appointmentWindow, blocker, workItems, metrics, update } from './model.mjs';

const views = ['Overview', 'Patients', 'Work queue', 'Appointments', 'Performance'];
const icons = ['▦', '◎', '☷', '▣', '◫'];
const descriptions = [
  'Monitor referrals, coverage, and the work that keeps patients moving.',
  'Find a synthetic patient and manage their care journey.',
  'Assign and prioritize tasks, follow-ups, and escalations.',
  'Review booked visits and open a patient to reschedule.',
  'Find delays, monitor service-level targets, and balance staff workload.'
];
const content = document.querySelector('#content');
const navigation = document.querySelector('#navigation');
const dialog = document.querySelector('#dialog');
const feedback = document.querySelector('#feedback');
let view = 'Overview';
let patientId;
let query = '';
let filter = '';
let filterOwner = '';
let workState = 'Open';
let state = readState(true);
let toastTimer;
let returnFocus;
let guided = false;
let guidanceCase = 'PC-1001';
const themeKey = storageKey + '.theme';
const themeButton = document.querySelector('#theme');
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.textContent = 'Theme · ' + theme;
}
try { setTheme(localStorage.getItem(themeKey) || 'System'); } catch { setTheme('System'); }

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const badge = (value, tone = '') => `<span class="badge ${tone}">${safe(value)}</span>`;
const priorityBadge = value => badge(value, value === 'Routine' ? '' : 'amber');
const button = (label, action, attrs = '', style = '') => `<button type="button" class="${style}" data-action="${action}" ${attrs}>${label}</button>`;
const date = value => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value.length === 10 ? value + 'T12:00' : value));
const visitDate = value => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
const patientButton = patient => button(safe(patient.name), 'patient', `data-id="${patient.id}"`, 'text-button');
const empty = message => `<p class="empty">${message}</p>`;

function readState(persist = false) {
  let stored;
  try { stored = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Use fresh fictional cases. */ }
  const next = stored && Number.isInteger(stored.next) && Array.isArray(stored.patients) ? restoreState(stored) : seed();
  if (persist && next !== stored) {
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Changes remain in this tab. */ }
  }
  return next;
}

function announce(message) {
  clearTimeout(toastTimer);
  feedback.textContent = message;
  toastTimer = setTimeout(() => { feedback.textContent = ''; }, 5000);
}

function save(next, message) {
  state = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    announce(message);
  } catch {
    announce(message + ' Browser storage is unavailable. Changes last for this session.');
  }
}

function select(label, name, options, current, all) {
  return `<label>${label}<select name="${name}">${all ? '<option value="">' + all + '</option>' : ''}${options.map(option => `<option${option === current ? ' selected' : ''}>${safe(option)}</option>`).join('')}</select></label>`;
}

function input(label, name, value = '', type = 'text', attrs = 'required maxlength="100"') {
  return `<label>${label}<input name="${name}" type="${type}" value="${safe(value)}" ${attrs}></label>`;
}

function note(label, name, required = false) {
  return `<label>${label}<textarea name="${name}" maxlength="500" ${required ? 'required' : ''}></textarea></label>`;
}

function heading(title, description, controls = '') {
  return `<div class="page-heading"><div><h1 tabindex="-1">${safe(title)}</h1><p>${safe(description)}</p></div><div class="actions">${controls}</div></div>`;
}

function dashboard() {
  const numbers = metrics(state);
  const cards = [
    ['Active journeys', numbers.active, 'Open patient records', 'Patients', 'Active'],
    ['In coverage review', numbers.coverage, 'Insurance and authorization', 'Patients', 'Coverage'],
    ['Upcoming visits', numbers.scheduled, 'Booked after the current time', 'Appointments', 'Upcoming', 'scheduled'],
    ['Awaiting visit outcome', numbers.awaitingOutcome, 'Visit time has elapsed', 'Appointments', 'Awaiting outcome', 'awaitingOutcome'],
    ['Overdue work', numbers.overdue, numbers.escalations + ' open escalation(s)', 'Work queue', 'Overdue', 'overdue']
  ];
  const attention = workItems(state).filter(task => !task.done).slice(0, 5);
  const counts = stages.map((_, index) => state.patients.filter(patient => patient.stage === index).length);
  const max = Math.max(1, ...counts);
  return heading('Operations overview', descriptions[0], button('+ New referral', 'intake', '', 'subtle')) +
    `<section class="panel guide"><div><h2>Try a guided demo</h2><p>Clear Maya’s fictional authorization denial, or finish Theo’s scheduled visit and document follow-up.</p></div><div class="actions">${button('Start guided demo', 'guide', '', 'primary')}${button('Guide · Successful visit', 'guide-success', '', 'subtle')}</div></section>` +
    `<div class="metrics overview-metrics">${cards.map(([label, value, detail, target, selection, key], index) => `
      <button type="button" class="metric" data-action="view" data-view="${target}" data-filter="${selection}">
        <span class="metric-icon ${key === 'overdue' ? 'warning' : ''}" aria-hidden="true">${['◎', '◇', '▣', '◷', '!'][index]}</span>
        <span class="metric-label">${label}</span><strong data-live-metric="${key ?? ''}">${value}</strong><small>${detail}</small>
      </button>`).join('')}</div>
    <div class="dashboard-grid">
      <section class="panel"><div class="panel-head"><div><h2>Journey pipeline</h2><p>Current stage across all referrals</p></div>${badge(numbers.closed + ' closed', 'teal')}</div>
        <div class="pipeline">${stages.map((stage, index) => `
          <button type="button" class="bar-row" data-action="view" data-view="Patients" data-filter="${stage}">
            <span>${stage}</span><span class="track" aria-hidden="true"><span style="width:${counts[index] / max * 100}%"></span></span><strong>${counts[index]}</strong>
          </button>`).join('')}</div>
      </section>
      <section class="panel"><div class="panel-head"><div><h2>Needs attention</h2><p>Open work ordered by urgency and due date</p></div>${button('View queue', 'view', 'data-view="Work queue"', 'subtle')}</div>
        <div data-live-panel="attention">${attention.length ? '<ul class="attention">' + attention.map(task => `<li><div>${button(safe(task.title), 'edit-task', `data-id="${task.patient.id}" data-task="${task.id}"`, 'text-button')}<small>${safe(task.patient.name)} · ${date(task.due)}</small></div>${task.overdue ? badge('Overdue', 'amber') : priorityBadge(task.priority)}</li>`).join('') + '</ul>' : empty('All caught up.')}</div>
      </section>
    </div>
    <section class="panel"><div class="panel-head"><div><h2>Patient directory</h2><p>Open a record to review its next step.</p></div>${button('View patients', 'view', 'data-view="Patients"', 'subtle')}</div>${patientTable(state.patients.slice(0, 5))}</section>`;
}

function performance() {
  const stats = operationsMetrics(state, day(), stages, owners);
  const duration = value => value === null ? 'Unavailable' : value + ' d';
  const tiles = [
    ['Referral to first appointment', duration(stats.appointment.median), stats.appointment.count + ' scheduled visits · ' + duration(stats.referral.median) + ' to book (' + stats.referral.count + ' bookings)'],
    ['Authorization turnaround', duration(stats.authorization.median), stats.authorization.count + ' recorded payer decisions'],
    ['Median open queue age', duration(stats.queueAge), stats.ageSample + ' of ' + stats.queueLength + ' open work items have dates'],
    ['Current bottleneck', stats.bottleneck?.stage ?? 'No known breaches', stats.bottleneck ? stats.bottleneck.late + ' past target · ' + stats.bottleneck.count + ' waiting' : 'Based on journeys with known stage dates']
  ];
  return heading('Operational performance', descriptions[4]) +
    `<div class="metrics patient-cards" data-live-performance="tiles">${tiles.map(([name, value, caption]) => `<section class="panel summary"><h2>${name}</h2><strong>${value}</strong><small>${caption}</small></section>`).join('')}</div>
    <section class="panel" data-live-performance="targets"><div class="panel-head"><div><h2>Service-level targets</h2><p>Calendar days in stage. Bottlenecks rank by breaches, then by volume.</p></div></div>
    ${table(['Stage', 'Active', 'Measured', 'Target', 'Past target'], stats.pipeline.map(item => [
      button(item.stage, 'view', `data-view="Patients" data-filter="${item.stage}"`, 'text-button'), item.count, item.measured, item.target + ' d', item.late
    ]), 'No active journeys.')}</section>
    <section class="panel" data-live-performance="workload"><div class="panel-head"><div><h2>Staff workload</h2><p>Assigned patient journeys and open work by staff member.</p></div></div>
    ${table(['Staff member', 'Active journeys', 'Open work', 'Overdue', 'Escalations'], stats.workload.map(item => [
      button(item.owner, 'staff', `data-owner="${item.owner}"`, 'text-button'), item.patients, item.open, item.overdue, item.escalations
    ]), 'No workload recorded.')}</section>`;
}

function table(headers, rows, message) {
  if (!rows.length) return empty(message);
  return `<table role="table"><thead role="rowgroup"><tr role="row">${headers.map(item => `<th role="columnheader" scope="col">${item}</th>`).join('')}</tr></thead><tbody role="rowgroup">
    ${rows.map(row => '<tr role="row">' + row.map((cell, index) => `<td role="cell" data-label="${headers[index]}">${cell}</td>`).join('') + '</tr>').join('')}</tbody></table>`;
}

function patientTable(patients) {
  return table(['Patient', 'Specialty', 'Stage', 'Priority', 'Assigned to'], patients.map(patient => [
    patientButton(patient) + `<small>${patient.id}</small>`, safe(patient.service),
    badge(stages[patient.stage], patient.stage === 5 ? '' : 'teal'), priorityBadge(patient.priority), safe(patient.owner)
  ]), 'No patients match these filters. Try a name, patient ID, or a broader stage filter.');
}

function filterForm(body) {
  return `<form id="filters" class="filters">${body}</form>`;
}

function listResults() {
  const needle = query.trim().toLowerCase();
  const matches = (...values) => values.some(value => value.toLowerCase().includes(needle));
  if (view === 'Patients') {
    return patientTable(state.patients.filter(patient =>
      matches(patient.name, patient.id, patient.service, patient.source, patient.payer) &&
      (!filter || (filter === 'Active' ? patient.stage < stages.length - 1 : stages[patient.stage] === filter)) && (!filterOwner || patient.owner === filterOwner)));
  }
  if (view === 'Work queue') {
    const items = workItems(state).filter(task => matches(task.title, task.patient.name, task.patient.id) &&
      (!filterOwner || task.owner === filterOwner) &&
      (!filter || (filter === 'Overdue' ? task.overdue : task.type === filter)) &&
      (workState === 'All' || task.done === (workState === 'Completed')));
    return table(['Work item', 'Patient', 'Assigned to', 'Priority', 'Age', 'Due', 'Status', 'Actions'], items.map(task => {
      const attrs = `data-id="${task.patient.id}" data-task="${task.id}"`;
      return [
        safe(task.title) + `<small>${task.type}</small>`, patientButton(task.patient), safe(task.owner), priorityBadge(task.priority),
        task.createdAt ? daysBetween(task.createdAt, day()) + ' d' : 'Unavailable', date(task.due), task.done ? badge(task.type === 'Escalation' ? 'Resolved' : 'Completed', 'teal') : task.overdue ? badge('Overdue', 'amber') : badge('Open'),
        task.done ? '—' : `<div class="actions">${button('Edit', 'edit-task', attrs, 'subtle')} ${button(task.requiresNote ? 'Record outreach' : task.type === 'Escalation' ? 'Resolve' : 'Complete', task.requiresNote ? 'complete-outreach' : 'complete', attrs, 'subtle')}</div>`
      ];
    }), 'No work items match these filters. Change the status or assignee to see other work.');
  }
  const patients = state.patients.filter(patient => patient.appointment &&
    matches(patient.name, patient.id, patient.service) && (!filter || appointmentWindow(patient) === filter))
    .sort((a, b) => a.appointment.slot.localeCompare(b.appointment.slot));
  return table(['Patient', 'Specialty', 'Visit time', 'Format', 'Visit status', 'Journey stage'], patients.map(patient => [
    patientButton(patient), safe(patient.service), visitDate(patient.appointment.slot), safe(patient.appointment.mode), badge(patient.appointment.outcome ?? appointmentWindow(patient)), badge(stages[patient.stage], 'teal')
  ]), 'No booked visits match these filters. Choose All visits or book a visit from a patient record.');
}

function listView() {
  const search = input(view === 'Work queue' ? 'Search tasks or patients' : 'Search patients', 'query', query, 'search', 'placeholder="Search the workspace"');
  const person = select('Assigned to', 'owner', owners, filterOwner, 'All staff');
  const controls = {
    Patients: search + select('Journey stage', 'filter', ['Active', ...stages], filter, 'All stages') + person,
    'Work queue': search + select('Work type', 'filter', ['Task', 'Follow-up', 'Escalation', 'Overdue'], filter, 'All work types') + person +
      select('Status', 'workState', ['Open', 'Completed', 'All'], workState),
    Appointments: search + select('Visit window', 'filter', ['Upcoming', 'Awaiting outcome', 'Documented', 'Archived'], filter, 'All visits')
  };
  const actions = view === 'Patients' ? button('+ New referral', 'intake', '', 'primary') : '';
  return heading(view, descriptions[views.indexOf(view)], actions) +
    `<section class="panel">${filterForm(controls[view])}<div id="results">${listResults()}</div></section>`;
}

function guidePanel(patient, blocked) {
  if (!guided || patient.id !== guidanceCase) return '';
  const visit = appointmentWindow(patient);
  const steps = {
    0: ['Review the referral', 'Accept the referral to begin coverage review.', 'Review referral', 'referral'],
    1: patient.appeal?.status === 'Submitted' ?
      ['Record the appeal outcome', 'Use the fictional payer response to record an overturned or upheld denial.', 'Open appeal decision form', 'appeal'] :
      ['Clear the authorization denial', 'Record a fictional approval to restore eligibility. Try DEMO-42 as a reference.', 'Open coverage form', 'coverage'],
    2: visit === 'Awaiting outcome' ?
      ['Document the elapsed appointment', 'Record attendance, cancellation or no-show to reconcile the booking.', 'Open visit outcome form', 'visit-outcome'] :
      ['Coordinate an appointment', 'Book a future visit, then advance to Onboarding.', 'Open booking form', 'appointment'],
    3: patient.checks.length !== checklist.length ?
      ['Prepare the patient for their visit', 'Complete all three onboarding items. Review the recorded referral, coverage and booking in the timeline.', 'Open onboarding checklist', 'onboarding'] :
      patient.appointment?.outcome === 'Attended' ? ['Finish onboarding', 'Attendance is documented. Advance to Follow-up.'] :
      visit === 'Awaiting outcome' ? ['Document the attended visit', 'The appointment has started. Record Attended and a fictional encounter note.', 'Open visit outcome form', 'visit-outcome'] :
      ['Review the visit status', 'Attendance can be recorded once the scheduled time is reached. Try the Successful visit guide for an elapsed sample visit.', 'Try the successful visit guide', 'guide-success'],
    4: !patient.followUp ? ['Document post-visit follow-up', 'Record a fictional follow-up contact before closing.', 'Open follow-up form', 'follow-up-note'] :
      ['Close the loop', 'Complete remaining work in the patient queue before successful closure.', 'Go to patient work', 'guide-work'],
    5: ['Guided demo complete', 'Review the documented visit, follow-up, and closure in the timeline. Reset Demo restores the sample.']
  };
  const [title, detail, label, action] = steps[patient.stage];
  return `<section class="panel guide" aria-label="Guided demo"><div><small>Guided demo</small><h2>${title}</h2><p>${detail}</p>
    ${!blocked && patient.stage < 5 ? '<p><strong>Ready to advance using the button above.</strong></p>' : ''}</div><div class="actions">
    ${canAppeal(patient) ? button('Try an appeal', 'appeal', `data-id="${patient.id}"`, 'subtle') : ''}
    ${blocked && action ? button(label, action, `data-id="${patient.id}"`, 'primary') : ''}${button('Exit guide', 'exit-guide', '', 'subtle')}</div></section>`;
}

function patientView(patient) {
  const stage = patient.stage;
  const open = stage < stages.length - 1;
  const attrs = `data-id="${patient.id}"`;
  const next = blocker(patient);
  const window = appointmentWindow(patient);
  const visitActions = open ? [
    patient.appointment && !patient.appointment.outcome ? button('Record visit outcome', 'visit-outcome', attrs, 'subtle') : '',
    patient.stage === 4 && patient.appointment?.outcome === 'Attended' ? button('Document follow-up', 'follow-up-note', attrs, 'subtle') : '',
    button('Administrative closure', 'administrative-close', attrs, 'subtle')
  ].join('') : '';
  const actions = open ? button('Advance to ' + stages[stage + 1], 'advance', attrs + (next ? ' disabled' : ''), 'primary') : '';
  const cards = [
    ['Referral', patient.referral, patient.source, 'referral', 'Review referral', stage === 0],
    ['Coverage', patient.verification, 'Authorization · ' + patient.authorization, 'coverage', 'Record coverage', stage === 1 || stage === 2],
    ['Appointment', patient.appointment ? visitDate(patient.appointment.slot) : 'Unscheduled', patient.appointment?.mode ?? patient.service, 'appointment', patient.appointment ? 'Reschedule visit' : 'Book visit', (stage === 2 || stage === 3) && (!patient.appointment || window === 'Upcoming')],
    ['Onboarding', patient.checks.length + ' of ' + checklist.length + ' complete', 'Pre-visit checklist', 'onboarding', 'Review checklist', stage === 3]
  ];
  const timeline = patient.history.map(event => `<li><strong>${safe(event.kind)}</strong><small>${visitDate(event.at)}</small><p>${safe(event.detail)}</p></li>`).join('');
  const taskList = workItems(state).filter(task => task.patient.id === patient.id);
  const tasks = taskList.map(task => `<li><div><strong>${safe(task.title)}</strong><small>${task.type} · ${safe(task.owner)} · ${date(task.due)}
    ${task.done ? '' : `<span data-work-due="${task.due}"${task.overdue ? '' : ' hidden'}> · Overdue</span>`}</small></div><div class="actions">
    ${task.done ? badge(task.type === 'Escalation' ? 'Resolved' : 'Completed', 'teal') : priorityBadge(task.priority)}
    ${!task.done && open ? button('Edit', 'edit-task', attrs + ` data-task="${task.id}"`, 'subtle') + button(task.requiresNote ? 'Record outreach' : task.type === 'Escalation' ? 'Resolve' : 'Complete', task.requiresNote ? 'complete-outreach' : 'complete', attrs + ` data-task="${task.id}"`, 'subtle') : ''}
    </div></li>`).join('');
  return button('Back to ' + view.toLowerCase(), 'back', '', 'subtle back') +
    heading(patient.name, [patient.id, patient.service, patient.department ?? departments[0], patient.owner].join(' · '), actions) + guidePanel(patient, next) +
    `<section class="panel journey"><div class="panel-head"><div><h2>Patient journey</h2><p data-stage-blocker>${open ? safe(next || 'Ready for the next stage.') :
      safe(patient.closure ? patient.closure.kind + ' · ' + patient.closure.reason : 'Journey complete.')}</p></div>${priorityBadge(patient.priority)}</div>
    <ol class="steps">${stages.map((name, index) => `<li ${index === stage ? 'aria-current="step"' : ''} class="${index < stage ? 'passed' : ''}"><span aria-hidden="true">${index < stage ? '✓' : index + 1}</span>${name}</li>`).join('')}</ol></section>
    <div class="metrics patient-cards">${cards.map(([title, status, detail, action, label, enabled]) =>
      `<section class="panel summary"><h2>${title}</h2><strong>${safe(status)}</strong><small>${safe(detail)}</small>${enabled ? button(label, action, attrs, 'subtle') : ''}</section>`).join('')}</div>
    <section class="panel"><div class="panel-head"><div><h2>Visit outcome and closure</h2>
    <p data-visit-status>${safe(patient.appointment?.outcome ?? (window || 'No current booking'))}</p></div><div class="actions">${visitActions}</div></div></section>
    ${open ? `<section class="panel"><div class="panel-head"><div><h2>Exceptions and handoffs</h2><p>Current plan · ${safe(patient.payer)}${patient.appeal ? ' · Appeal ' + safe(patient.appeal.status.toLowerCase()) : ''}</p></div>
    <div class="actions">${button('Transfer ownership', 'handoff', attrs, 'subtle')}${button('Change payer', 'payer', attrs, 'subtle')}
    ${canAppeal(patient) || patient.appeal?.status === 'Submitted' ? button(patient.appeal?.status === 'Submitted' ? 'Record appeal decision' : 'Submit appeal', 'appeal', attrs, 'subtle') : ''}
    </div></div></section>` : ''}
    <div class="dashboard-grid record-grid"><section class="panel"><div class="panel-head"><div><h2 id="patient-work" tabindex="-1">Patient work</h2><p>Tasks, follow-ups, and escalations</p></div>${open ? button('+ Add work', 'task', attrs, 'subtle') : ''}</div>
      ${tasks ? '<ul class="attention">' + tasks + '</ul>' : empty('No work items yet.')}</section>
    <section class="panel"><div class="panel-head"><div><h2>Journey timeline</h2><p>Includes communication history</p></div>${open ? button('Log contact', 'communication', attrs, 'subtle') : ''}</div>
    <ol class="timeline">${timeline}</ol></section></div>`;
}

function render(focusHeading = false) {
  document.querySelector('#location').textContent = patientId ? 'Patient record' : view;
  navigation.innerHTML = views.map((name, index) => button(
    `<span aria-hidden="true">${icons[index]}</span>${name}`, 'view',
    `data-view="${name}" ${view === name && !patientId ? 'aria-current="page"' : ''}`
  )).join('');
  const patient = state.patients.find(item => item.id === patientId);
  content.innerHTML = patient ? patientView(patient) : view === 'Overview' ? dashboard() : view === 'Performance' ? performance() : listView();
  if (focusHeading) content.querySelector('h1').focus();
}

function showView(target, selection = '') {
  view = target;
  patientId = undefined;
  query = '';
  filter = selection;
  filterOwner = '';
  workState = 'Open';
  render(true);
}

function openForm(action, patient, task) {
  let title;
  let fields;
  let submit = 'Save changes';
  switch (action) {
    case 'intake':
      title = 'New referral';
      submit = 'Create referral';
      fields = '<p>Use fictional patient and referral details only.</p>' +
        input('Synthetic patient name', 'name') + select('Specialty', 'service', services) +
        input('Referring clinic', 'source') + select('Insurance plan', 'payer', payers) +
        select('Assigned to', 'owner', owners) + select('Priority', 'priority', priorities, 'Routine');
      break;
    case 'referral':
      title = 'Review referral';
      fields = select('Referral status', 'referral', ['Received', 'Needs information', 'Accepted'], patient.referral) +
        select('Assigned to', 'owner', owners, patient.owner) + select('Priority', 'priority', priorities, patient.priority) +
        note('Referral note (optional)', 'note');
      break;
    case 'coverage':
      title = 'Record coverage';
      fields = `<p>Simulated payer · ${safe(patient.payer)}</p>` +
        select('Insurance verification', 'verification', ['Pending', 'Verified', 'Inactive'], patient.verification) +
        select('Prior authorization', 'authorization', ['Not reviewed', 'Not required', 'Required', 'Submitted', 'Approved', 'Denied', 'Withdrawn'], patient.authorization) +
        input('Reference or decision note (optional)', 'reference', '', 'text', 'maxlength="100"');
      break;
    case 'appointment':
      title = patient.appointment ? 'Reschedule visit' : 'Book visit';
      fields = input('Visit date and time (local)', 'slot', patient.appointment?.slot, 'datetime-local', `required min="${day()}T00:00"`) +
        select('Visit format', 'mode', ['In person', 'Telehealth'], patient.appointment?.mode) +
        `<input type="hidden" name="expectedId" value="${safe(patient.appointment?.id)}">`;
      break;
    case 'visit-outcome':
      title = 'Record visit outcome';
      fields = '<p>Attendance and no-show require the scheduled time to have elapsed. Cancellation releases the slot.</p>' +
        select('Outcome', 'outcome', visitOutcomes, new Date(patient.appointment.slot) > new Date() ? 'Cancelled' : 'Attended') +
        note('Outcome note', 'note', true) + `<input type="hidden" name="appointmentId" value="${safe(patient.appointment.id)}">`;
      break;
    case 'follow-up-note':
      title = 'Document post-visit follow-up';
      fields = note('Follow-up note', 'note', true) + `<input type="hidden" name="appointmentId" value="${safe(patient.appointment.id)}">`;
      break;
    case 'complete-outreach':
      title = 'Document no-show outreach';
      fields = note('Outreach note', 'note', true);
      break;
    case 'administrative-close':
      title = 'Administrative closure';
      fields = '<p>Resolve open work and document the current visit outcome before closing. This records a separate closure type.</p>' +
        note('Closure reason', 'note', true);
      break;
    case 'onboarding':
      title = 'Onboarding checklist';
      fields = '<fieldset><legend>Pre-visit requirements</legend>' + checklist.map(item =>
        `<label class="check"><input type="checkbox" name="checks" value="${item}" ${patient.checks.includes(item) ? 'checked' : ''}> ${item}</label>`).join('') + '</fieldset>';
      break;
    case 'communication':
      title = 'Log patient contact';
      fields = '<p>Records a simulated interaction in the timeline.</p>' +
        select('Channel', 'channel', ['Phone', 'Portal', 'Letter', 'In person']) + note('Contact summary', 'note', true);
      break;
    case 'task':
    case 'edit-task':
      title = task ? 'Edit work item' : 'Add patient work';
      fields = input('Work item title', 'title', task?.title) +
        select('Work type', 'type', ['Task', 'Follow-up', 'Escalation'], task?.type) +
        select('Assigned to', 'owner', owners, task?.owner ?? patient.owner) +
        select('Priority', 'priority', priorities, task?.priority ?? 'Routine') +
        input('Due date', 'due', task?.due ?? day(), 'date', 'required');
      break;
    case 'payer':
      title = 'Change payer';
      fields = '<p>This resets clearance and releases a future booking. An elapsed visit needs an outcome first.</p>' +
        select('New plan', 'payer', payers.filter(payer => payer !== patient.payer)) + note('Reason for change', 'note', true);
      break;
    case 'appeal':
      title = 'Authorization appeal';
      fields = select('Appeal status', 'status', patient.appeal?.status === 'Submitted' ? ['Overturned', 'Upheld'] : ['Submitted']) +
        note('Appeal rationale or decision', 'note', true);
      break;
    case 'handoff':
      title = 'Transfer ownership';
      fields = select('Receiving department', 'department', departments, patient.department ?? departments[0]) +
        select('Receiving staff member', 'owner', owners, patient.owner) + note('Handoff summary', 'note', true) + '<label class="check"><input type="checkbox" name="reassign"> Reassign open work to the receiving staff member</label>';
      break;
    case 'reset':
      title = 'Reset demo?';
      fields = '<p>This clears your demo changes in this browser and restores the original synthetic scenarios.</p>';
      submit = 'Reset Demo';
      break;
  }
  dialog.innerHTML = `<form id="operation"><div class="panel-head"><h2 id="dialog-title">${title}</h2></div>
    <div class="form-body">${fields}</div><p id="form-error" class="form-error" role="alert"></p>
    <div class="dialog-actions">${button('Cancel', 'cancel', '', 'subtle')}<button class="primary" type="submit">${submit}</button></div></form>`;
  returnFocus = document.activeElement;
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = Object.fromEntries([...data].map(([key, value]) => [key, value.trim()]));
    for (const field of event.currentTarget.querySelectorAll('input[type="text"][required], textarea[required]')) {
      if (!values[field.name]) {
        dialog.querySelector('#form-error').textContent = 'Enter a value for ' + field.labels[0].textContent + '.';
        field.focus();
        return;
      }
    }
    if (action === 'onboarding') values.checks = data.getAll('checks');
    try {
      if (action === 'reset') {
        guided = false;
        save(seed(), 'Demo reset.');
        dialog.close();
        showView('Overview');
        return;
      }
      const confirmations = {
        payer: 'Simulated payer change recorded.', appeal: 'Simulated appeal updated.', handoff: 'Departmental handoff recorded.',
        intake: 'Referral created.', referral: 'Referral review saved.', coverage: 'Simulated coverage decision recorded.',
        appointment: 'Simulated appointment saved.', 'visit-outcome': 'Visit outcome documented.',
        'follow-up-note': 'Post-visit follow-up saved.', 'complete-outreach': 'Outreach documented and work completed.', 'administrative-close': 'Administrative closure documented.', onboarding: 'Onboarding checklist saved.',
        communication: 'Simulated contact added to the timeline.', task: 'Work item added.', 'edit-task': 'Work item updated.'
      };
      save(update(state, { type: action === 'edit-task' ? 'task' : action === 'complete-outreach' ? 'complete' : action, patientId: patient?.id, taskId: task?.id, values }), confirmations[action]);
      if (action === 'intake') {
        view = 'Patients';
        patientId = state.patients[0].id;
      }
      dialog.close();
      render(true);
    } catch (error) {
      dialog.querySelector('#form-error').textContent = error.message;
    }
  });
  dialog.showModal();
}

dialog.addEventListener('close', () => {
  if (returnFocus?.isConnected) returnFocus.focus();
});

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, id, task: taskId } = control.dataset;
  const patient = state.patients.find(item => item.id === id);
  if (action === 'theme') {
    const modes = ['System', 'Light', 'Dark'];
    const next = modes[(modes.indexOf(document.documentElement.dataset.theme) + 1) % modes.length];
    setTheme(next);
    try { localStorage.setItem(themeKey, next); } catch { /* Theme still applies in this tab. */ }
    return;
  }
  if (action === 'guide' || action === 'guide-success') {
    guided = true;
    guidanceCase = action === 'guide-success' ? 'PC-1004' : 'PC-1001';
    view = 'Overview';
    patientId = guidanceCase;
    return render(true);
  }
  if (action === 'guide-work') return document.querySelector('#patient-work').focus();
  if (action === 'exit-guide') {
    guided = false;
    return showView('Overview');
  }
  if (action === 'staff') {
    view = 'Work queue';
    patientId = undefined;
    query = '';
    filter = '';
    filterOwner = control.dataset.owner;
    workState = 'Open';
    return render(true);
  }
  if (action === 'view') return showView(control.dataset.view, control.dataset.filter);
  if (action === 'cancel') return dialog.close();
  if (action === 'patient' || action === 'back') {
    patientId = id;
    return render(true);
  }
  if (action === 'advance' || action === 'complete') {
    try {
      save(update(state, { type: action, patientId: id, taskId }), action === 'advance' ? 'Journey stage updated.' : 'Work item closed.');
      render(true);
    } catch (error) {
      announce(error.message);
    }
    return;
  }
  openForm(action, patient, patient?.tasks.find(item => item.id === taskId));
});

function refreshFilters(event) {
  if (event.target.form?.id !== 'filters') return;
  const fields = new FormData(event.target.form);
  query = fields.get('query');
  filter = fields.get('filter') ?? '';
  filterOwner = fields.get('owner') ?? '';
  workState = fields.get('workState') ?? 'Open';
  document.querySelector('#results').innerHTML = listResults();
}

document.addEventListener('input', refreshFilters);
document.addEventListener('submit', event => {
  if (event.target.id === 'filters') event.preventDefault();
});
window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return;
  state = readState();
  if (dialog.open) dialog.close();
  if (!state.patients.some(patient => patient.id === patientId)) patientId = undefined;
  render();
  announce('Demo updated in another tab.');
});
let lastLiveDay = day();
let performanceDay = day();
function refreshTime() {
  const now = new Date();
  const today = day(0, now);
  const numbers = metrics(state, now);
  for (const element of content.querySelectorAll('[data-live-metric]')) {
    const value = numbers[element.dataset.liveMetric];
    if (value !== undefined && element.textContent !== String(value)) element.textContent = value;
  }
  for (const element of content.querySelectorAll('[data-work-due]')) element.hidden = element.dataset.workDue >= today;
  const patient = state.patients.find(item => item.id === patientId);
  if (patient && patient.stage < 5) {
    const reason = blocker(patient, now);
    const advance = content.querySelector('[data-action="advance"]');
    if (advance) advance.disabled = !!reason;
    const blockerLabel = content.querySelector('[data-stage-blocker]');
    const text = reason || 'Ready for the next stage.';
    if (blockerLabel && blockerLabel.textContent !== text) blockerLabel.textContent = text;
    const visitLabel = content.querySelector('[data-visit-status]');
    const visit = patient.appointment?.outcome ?? (appointmentWindow(patient, now) || 'No current booking');
    if (visitLabel && visitLabel.textContent !== visit) visitLabel.textContent = visit;
  }
  const results = content.querySelector('#results');
  if (results && ['Appointments', 'Work queue'].includes(view) && !results.contains(document.activeElement)) {
    const next = document.createElement('div');
    next.innerHTML = listResults();
    if (results.innerHTML !== next.innerHTML) results.replaceChildren(...next.childNodes);
  }
  if (view === 'Performance' && !patientId && today !== performanceDay) {
    const existing = [...content.querySelectorAll('[data-live-performance]')];
    const fresh = document.createElement('div');
    fresh.innerHTML = performance();
    for (const section of existing) {
      if (!section.contains(document.activeElement)) {
        section.replaceChildren(...fresh.querySelector(`[data-live-performance="${section.dataset.livePerformance}"]`).childNodes);
      }
    }
    if (!existing.some(section => section.contains(document.activeElement))) performanceDay = today;
  }
  const attention = content.querySelector('[data-live-panel="attention"]');
  if (attention && today !== lastLiveDay && !attention.contains(document.activeElement)) {
    const next = document.createElement('div');
    next.innerHTML = dashboard();
    attention.replaceChildren(...next.querySelector('[data-live-panel="attention"]').childNodes);
  }
  if (!attention?.contains(document.activeElement)) lastLiveDay = today;
}
setInterval(() => { if (!document.hidden) refreshTime(); }, 15_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshTime(); });

const guideEntry = new URLSearchParams(window.location.search).get('guide');
if (['1', 'success'].includes(guideEntry)) {
  guided = true;
  guidanceCase = guideEntry === 'success' ? 'PC-1004' : 'PC-1001';
  patientId = guidanceCase;
}
render(guided);

export const key = 'michellew.safety.v1';
export const categories = ['Patient safety', 'Medication', 'Equipment', 'Environmental', 'Workplace'];
export const severities = ['Low', 'Moderate', 'High', 'Critical'];
export const departments = ['Quality & Safety', 'Clinical Operations', 'Facilities', 'Pharmacy'];
export const registers = {
  Equipment: ['Asset', 'Maintenance performed', 'Next service'],
  Inspections: ['Area', 'Inspection findings', 'Next inspection'],
  'Cleaning & eyewash': ['Station', 'Cleaning or flush result', 'Next check'],
  Environment: ['Location', 'Reading and units', 'Next reading'],
  Training: ['Course', 'Learner and outcome', 'Renewal due']
};

export function date(offset = 0, now = new Date()) {
  const local = new Date(now);
  local.setDate(local.getDate() + offset);
  return [local.getFullYear(), String(local.getMonth() + 1).padStart(2, '0'), String(local.getDate()).padStart(2, '0')].join('-');
}

const elapsed = (start, end) => Math.round((Date.parse(end) - Date.parse(start)) / 86400000);

export function seed(now = new Date()) {
  const equipment = { name: 'Demo infusion pump A3', detail: 'Preventive service and battery test passed.', recorded: date(-18, now), due: date(12, now), id: 1 };
  return {
    next: 6, incidents: [
      { id: 1, title: 'Infusion pump power alarm', type: 'Incident', category: 'Equipment', severity: 'Moderate', department: 'Facilities', occurred: date(-5, now), detail: 'A simulated pump alarm interrupted a training session. The unit was removed from service.', status: 'Investigating', findings: 'Battery check omitted during equipment turnover.', cause: 'Turnover checklist had no battery verification step.', resolution: '', actions: [
        { id: 3, type: 'Corrective', title: 'Replace battery and verify runtime', owner: 'Facilities', due: date(-1, now), done: false }
      ], history: ['Incident reported', 'Investigation opened'] },
      { id: 2, title: 'Similar labels caught at staging', type: 'Near miss', category: 'Medication', severity: 'Low', department: 'Pharmacy', occurred: date(-2, now), detail: 'A fictional barcode check caught a look-alike label before handoff.', status: 'Reported', findings: '', cause: '', resolution: '', actions: [], history: ['Near miss reported'] }
    ],
    logs: {
      Equipment: [equipment],
      Inspections: [{ id: 2, name: 'Demo supply room', detail: 'Exits clear and storage labels legible.', recorded: date(-8, now), due: date(22, now) }],
      'Cleaning & eyewash': [{ id: 3, name: 'Demo eyewash station B', detail: 'Weekly flush completed. Flow and caps checked.', recorded: date(-7, now), due: date(0, now) }],
      Environment: [{ id: 4, name: 'Demo storage fridge', detail: '4.1 °C at 08:00. Reading in simulated range.', recorded: date(0, now), due: date(1, now) }],
      Training: [{ id: 5, name: 'Equipment safety orientation', detail: 'Fictional clinical operations team completed the competency check.', recorded: date(-30, now), due: date(335, now) }]
    }, sops: [{ id: 2, name: 'Equipment turnover', versions: [
      { number: 1, recorded: date(-12, now), text: 'Check device condition and confirm inventory label.', acknowledgments: ['Facilities'] }
    ] }]
  };
}

export function latestRecords(records) {
  const latest = new Map();
  for (const record of records) {
    const name = record.name.trim().toLowerCase();
    if (!latest.has(name) || latest.get(name).recorded < record.recorded) latest.set(name, record);
  }
  return [...latest.values()];
}

export const hasText = value => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 700;
export const actionNeedsEvidence = action => !action.done || !hasText(action.evidence);

export function scheduledChecks(state, today = date()) {
  return Object.keys(registers).flatMap(register => latestRecords(state.logs[register] ?? [])
    .map(record => ({ ...record, register, overdue: record.due < today })))
    .sort((first, second) => first.due.localeCompare(second.due));
}

export function summary(state, today = date()) {
  const latest = state.incidents.filter(item => item.type === 'Incident').map(item => item.occurred).sort().at(-1);
  const occurrenceAges = state.incidents.map(item => elapsed(item.occurred, today));
  return {
    last30: occurrenceAges.filter(age => age >= 0 && age < 30).length,
    preceding30: occurrenceAges.filter(age => age >= 30 && age < 60).length,
    open: state.incidents.filter(item => item.status !== 'Resolved').length,
    nearMisses: state.incidents.filter(item => item.type === 'Near miss').length,
    daysSince: latest ? elapsed(latest, today) : null,
    overdue: state.incidents.filter(item => item.status !== 'Resolved').flatMap(item => item.actions).filter(action => actionNeedsEvidence(action) && action.due < today).length,
    resolved: state.incidents.filter(item => item.status === 'Resolved').length
  };
}

function documentation(value, label) {
  if (!hasText(value)) {
    throw new Error(label + ' must contain 1–700 characters of text.');
  }
  return value.trim();
}

export function closureBlocker(incident) {
  if (![incident.findings, incident.cause].every(hasText)) {
    return 'Record investigation findings and root cause.';
  }
  if (!incident.actions.length) return 'Assign at least one corrective or preventive action.';
  if (incident.actions.some(action => !action.done)) return 'Complete all assigned actions before resolving.';
  if (incident.actions.some(actionNeedsEvidence)) {
    return 'Document completion evidence for every action.';
  }
  return '';
}

export function update(state, event, today = date(), now = new Date()) {
  const next = structuredClone(state);
  const values = event.values ?? {};
  if (event.type === 'report') {
    if (values.occurred > today) throw new Error('Choose an occurrence date of today or earlier.');
    next.incidents.unshift({ ...values, id: next.next++, status: 'Reported', findings: '', cause: '', resolution: '', actions: [], history: [values.type + ' reported · ' + today] });
    return next;
  }
  if (event.type === 'register') {
    if (values.recorded > today || values.due < values.recorded) {
      throw new Error('Record a completed check and choose a next due date on or after it.');
    }
    (next.logs[event.register] ??= []).unshift({ ...values, id: next.next++ });
    return next;
  }
  if (event.type === 'version') {
    let sop = next.sops.find(item => item.id === event.id);
    if (!sop) {
      sop = { id: next.next++, name: values.name, versions: [] };
      next.sops.unshift(sop);
    }
    sop.versions.push({ number: sop.versions.length + 1, recorded: today, text: values.text, acknowledgments: [] });
    return next;
  }
  if (event.type === 'ack') {
    const version = next.sops.find(item => item.id === event.id).versions.at(-1);
    if (version.acknowledgments.includes(values.owner)) throw new Error('This department already acknowledged the current version.');
    version.acknowledgments.push(values.owner);
    return next;
  }
  const incident = next.incidents.find(item => item.id === event.id);
  if (!incident || incident.status === 'Resolved') throw new Error('This incident is read-only.');
  let log;
  switch (event.type) {
    case 'investigate': {
      const previous = { findings: incident.findings, cause: incident.cause, department: incident.department };
      const updated = {
        findings: documentation(values.findings, 'Investigation findings'),
        cause: documentation(values.cause, 'Root cause'),
        department: values.department
      };
      if (!departments.includes(updated.department)) throw new Error('Choose a responsible department.');
      const previouslyInvestigated = incident.status === 'Investigating' || hasText(previous.findings) || hasText(previous.cause);
      if (previouslyInvestigated && Object.keys(updated).every(field => updated[field] === previous[field])) return next;
      if (previouslyInvestigated) {
        (incident.investigationRevisions ??= []).unshift({ timestamp: now.toISOString(), previous, updated });
      }
      Object.assign(incident, updated, { status: 'Investigating' });
      log = previouslyInvestigated ? 'Investigation revised' : 'Investigation and root cause recorded';
      break;
    }
    case 'action':
      incident.actions.push({ ...values, id: next.next++, done: false });
      log = values.type + ' action assigned to ' + values.owner + ' · ' + values.title;
      break;
    case 'complete': {
      const action = incident.actions.find(item => item.id === event.actionId);
      if (!action || !actionNeedsEvidence(action)) {
        throw new Error('This action is already closed.');
      }
      const evidence = documentation(values.evidence, 'Completion evidence');
      log = (action.done ? 'Completion evidence recorded' : 'Action completed') + ' · ' + action.title;
      action.done = true;
      action.evidence = evidence;
      break;
    }
    case 'resolve': {
      const blocked = closureBlocker(incident);
      if (blocked) throw new Error(blocked);
      incident.resolution = documentation(values.resolution, 'Resolution summary');
      incident.status = 'Resolved';
      log = 'Incident resolved';
      break;
    }
    default: throw new Error('Unknown operation.');
  }
  incident.history.unshift(log + ' · ' + today);
  return next;
}

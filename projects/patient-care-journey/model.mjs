import { applyException, departments } from './operations.mjs';

export const stages = ['Intake', 'Coverage', 'Scheduling', 'Onboarding', 'Follow-up', 'Closed'];
export const owners = ['Avery Chen', 'Jordan Ellis', 'Morgan Patel', 'Riley Brooks'];
export const services = ['Cardiology', 'Neurology', 'Orthopedics', 'Pulmonology', 'Endocrinology'];
export const payers = ['Juniper Health Plan', 'Harborline Benefits', 'Cedar Bridge Health'];
export const priorities = ['Urgent', 'High', 'Routine'];
export const checklist = ['Demographics reviewed', 'Consent recorded', 'Visit instructions reviewed'];
export const storageKey = 'michellew.patient-care-journey.v1';

export function day(offset = 0, now = new Date()) {
  const local = new Date(now);
  local.setDate(local.getDate() + offset);
  return [local.getFullYear(), String(local.getMonth() + 1).padStart(2, '0'), String(local.getDate()).padStart(2, '0')].join('-');
}

function record(id, data, now) {
  return {
    id, name: data.name, service: data.service, source: data.source, payer: data.payer,
    owner: data.owner, priority: data.priority, received: data.received,
    stage: 0, stageSince: data.received, department: departments[0], referral: 'Received', verification: 'Pending', authorization: 'Not reviewed',
    appointment: null, checks: [], tasks: [], history: [
      { kind: 'Referral', detail: 'Referral received from ' + data.source, at: now.toISOString() }
    ]
  };
}

export function seed(now = new Date()) {
  const scenarios = [
    ['Maya Bennett', 1, 'High', 'Denied', 'Clarify authorization denial', 'Escalation', -1],
    ['Elliot Rivera', 0, 'Routine', 'Not reviewed', 'Request signed referral order', 'Task', 0],
    ['Nora Sullivan', 2, 'Routine', 'Not required', 'Confirm availability for initial visit', 'Task', 1],
    ['Theo Park', 3, 'High', 'Approved', 'Review onboarding packet', 'Task', 0],
    ['Samira Foster', 4, 'Routine', 'Approved', 'Check in after first visit', 'Follow-up', 1],
    ['Lucas Reed', 1, 'Routine', 'Submitted', 'Check payer portal for a decision', 'Follow-up', 2],
    ['Amina Hayes', 0, 'High', 'Not reviewed', 'Review referral packet', 'Task', 0],
    ['Gabriel Ortiz', 5, 'Routine', 'Not required', 'Confirm handoff to referring clinic', 'Follow-up', -2]
  ];
  return {
    next: 9,
    patients: scenarios.map(([name, stage, priority, authorization, title, type, due], index) => {
      const received = day(-7 - index, now);
      const patient = record('PC-' + (1001 + index), {
        name, service: services[index % services.length], source: ['Westhaven Family Practice', 'Pinecrest Primary Care', 'Millstone Community Clinic'][index % 3],
        payer: payers[index % payers.length], owner: owners[index % owners.length], priority, received
      }, new Date(received + 'T09:00'));
      const event = (kind, detail, metadata = {}, offset = -3) => patient.history.unshift({ kind, detail, at: new Date(day(offset, now) + 'T10:00').toISOString(), localDate: day(offset, now), ...metadata });
      patient.stage = stage;
      patient.stageSince = stage ? day(index === 0 ? -5 : -3, now) : received;
      patient.department = departments[Math.min(stage, 3)];
      patient.referral = stage ? 'Accepted' : index === 1 ? 'Needs information' : 'Received';
      patient.verification = stage ? 'Verified' : 'Pending';
      patient.authorization = authorization;
      if (stage) event('Referral', 'Referral accepted', {}, -7);
      if (stage) event('Coverage', 'Coverage verified · authorization ' + authorization.toLowerCase(),
        ['Denied', 'Approved'].includes(authorization) ? { event: 'authorization-decision', submitted: day(-6, now) } : {},
        index === 0 ? -5 : -3);
      if (authorization === 'Submitted') patient.authorizationSubmitted = day(-4, now);
      if (stage >= 3) {
        patient.appointment = { slot: day(stage >= 4 ? -2 : 2, now) + 'T10:30', mode: 'In person' };
        event('Appointment', 'Initial visit booked', { event: 'first-booking', slot: patient.appointment.slot });
      }
      if (stage >= 4) {
        patient.checks = [...checklist];
        event('Onboarding', 'Onboarding completed');
        event('Communication', 'Phone · Welcome call completed and visit details confirmed');
      }
      if (stage === 5) event('Journey', 'Moved to Closed');
      patient.tasks.push({ id: 'seed-' + index, title, type, createdAt: day(-3, now), due: day(due, now), owner: patient.owner, priority, done: stage === 5 });
      return patient;
    })
  };
}

export function blocker(patient, now = new Date()) {
  switch (patient.stage) {
    case 0: return patient.referral !== 'Accepted' ? 'Accept the referral to continue.' : '';
    case 1:
      if (patient.verification !== 'Verified') return 'Verify active insurance coverage.';
      return ['Approved', 'Not required'].includes(patient.authorization) ? '' : 'Record an approval or mark authorization as not required.';
    case 2:
      if (patient.verification !== 'Verified' || !['Approved', 'Not required'].includes(patient.authorization)) {
        return 'Restore coverage clearance before continuing.';
      }
      return patient.appointment && new Date(patient.appointment.slot) > now ? '' : 'Book an upcoming appointment.';
    case 3: return patient.checks.length === checklist.length ? '' : 'Complete the onboarding checklist.';
    case 4: return patient.tasks.some(task => !task.done) ? 'Complete or resolve all open work before closing.' : '';
    default: return 'This journey is closed.';
  }
}

export function workItems(state, today = day()) {
  return state.patients.flatMap(patient => patient.tasks.map(task => ({
    ...task, patient, overdue: !task.done && task.due < today
  }))).sort((a, b) => Number(a.done) - Number(b.done) ||
    Number(b.overdue) - Number(a.overdue) ||
    priorities.indexOf(a.priority) - priorities.indexOf(b.priority) || a.due.localeCompare(b.due));
}

export function metrics(state, today = day()) {
  const active = state.patients.filter(patient => patient.stage < stages.length - 1);
  const work = workItems(state, today);
  return {
    active: active.length,
    coverage: active.filter(patient => patient.stage === 1).length,
    scheduled: state.patients.filter(patient => patient.appointment?.slot >= today).length,
    overdue: work.filter(task => task.overdue).length,
    escalations: work.filter(task => task.type === 'Escalation' && !task.done).length,
    closed: state.patients.length - active.length
  };
}

export function update(state, action, now = new Date()) {
  const next = structuredClone(state);
  const values = action.values ?? {};
  if (action.type === 'intake') {
    const patient = record('PC-' + (1000 + next.next++), { ...values, received: day(0, now) }, now);
    next.patients.unshift(patient);
    return next;
  }
  const patient = next.patients.find(item => item.id === action.patientId);
  if (!patient) throw new Error('Patient record unavailable.');
  const log = (kind, detail, metadata = {}) => patient.history.unshift({ kind, detail, at: now.toISOString(), localDate: day(0, now), ...metadata });
  if (patient.stage === stages.length - 1) throw new Error('This journey is closed.');
  switch (action.type) {
    case 'advance': {
      const reason = blocker(patient, now);
      if (reason) throw new Error(reason);
      patient.stage++;
      patient.stageSince = day(0, now);
      log('Journey', 'Moved to ' + stages[patient.stage]);
      if (patient.stage === 4) {
        const due = day(1, new Date(patient.appointment.slot));
        const existing = patient.tasks.find(task => task.visitReminder && !task.done);
        if (existing) Object.assign(existing, { due, owner: patient.owner });
        else patient.tasks.push({
          id: 'work-' + (patient.tasks.length + 1), title: 'Follow up after the initial visit', type: 'Follow-up',
          owner: patient.owner, priority: 'Routine', due, createdAt: day(0, now), done: false, visitReminder: true
        });
        log('Follow-up', 'Reminder added · due ' + due);
      }
      break;
    }
    case 'referral':
      patient.referral = values.referral;
      patient.priority = values.priority;
      patient.owner = values.owner;
      log('Referral', [values.referral, values.priority, values.owner, values.note].filter(Boolean).join(' · '));
      break;
    case 'coverage': {
      if (patient.appeal?.status === 'Submitted' && values.authorization !== patient.authorization) {
        throw new Error('Record the pending appeal decision before changing authorization.');
      }
      if (values.authorization === 'Submitted' && patient.authorization !== 'Submitted') {
        patient.authorizationSubmitted = day(0, now);
      }
      const decision = ['Approved', 'Denied'].includes(values.authorization) &&
        patient.authorization !== values.authorization && patient.authorizationSubmitted;
      patient.verification = values.verification;
      patient.authorization = values.authorization;
      log('Coverage', [values.verification, values.authorization, values.reference].filter(Boolean).join(' · '),
        decision ? { event: 'authorization-decision', submitted: patient.authorizationSubmitted } : {});
      if (decision) patient.authorizationSubmitted = null;
      break;
    }
    case 'appointment': {
      if (patient.verification !== 'Verified' || !['Approved', 'Not required'].includes(patient.authorization)) {
        throw new Error('Clear insurance verification and authorization before booking.');
      }
      if (!Number.isFinite(Date.parse(values.slot)) || new Date(values.slot) <= now) throw new Error('Select a future appointment time.');
      if (next.patients.some(other => other.id !== patient.id && other.service === patient.service && other.appointment?.slot === values.slot)) {
        throw new Error('This specialty already has an appointment at that time.');
      }
      const change = patient.appointment ? 'Rescheduled' : 'Booked';
      const first = !patient.history.some(event => event.event === 'first-booking' ||
        (event.kind === 'Appointment' && /^(Initial visit booked|Booked ·)/.test(event.detail)));
      patient.appointment = values;
      log('Appointment', change + ' · ' + values.slot.replace('T', ' ') + ' · ' + values.mode, first ? { event: 'first-booking', slot: values.slot } : {});
      break;
    }
    case 'onboarding':
      patient.checks = checklist.filter(item => values.checks.includes(item));
      log('Onboarding', patient.checks.length + ' of ' + checklist.length + ' items completed');
      break;
    case 'communication':
      log('Communication', values.channel + ' · ' + values.note);
      break;
    case 'task': {
      const previous = patient.tasks.find(task => task.id === action.taskId);
      const task = { ...values, id: previous?.id ?? 'work-' + (patient.tasks.length + 1), done: previous?.done ?? false, createdAt: previous?.createdAt ?? day(0, now) };
      if (previous) Object.assign(previous, task);
      else patient.tasks.push(task);
      log(task.type, (previous ? 'Updated' : 'Added') + ' · ' + task.title + ' · ' + task.owner + ' · ' + task.priority + ' · due ' + task.due);
      break;
    }
    case 'complete': {
      const task = patient.tasks.find(item => item.id === action.taskId);
      if (!task || task.done) throw new Error('This work item is no longer open.');
      task.done = true;
      log(task.type, (task.type === 'Escalation' ? 'Resolved' : 'Completed') + ' · ' + task.title);
      break;
    }
    default: applyException(patient, action, now, log, day);
  }
  return next;
}

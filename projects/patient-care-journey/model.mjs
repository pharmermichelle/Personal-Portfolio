import { applyException, departments, reviseAuthorization } from './operations.mjs';
import { appointmentWindow, restoreState, applyVisitAction, archiveAppointment, requiredText } from './visit.mjs';
export { appointmentWindow, restoreState } from './visit.mjs';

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
    appointment: null, closure: null, followUp: null, checks: [], tasks: [], history: [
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
    ['Gabriel Ortiz', 5, 'Routine', 'Not required', 'Confirm handoff to referring clinic', 'Follow-up', -2],
    ['Rosa Alvarez', 3, 'Routine', 'Approved', 'Confirm visit instructions', 'Task', 2]
  ];
  return {
    version: 2,
    next: 10,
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
      const attempt = { id: 'initial-auth', submitted: day(authorization === 'Submitted' ? -4 : -6, now), payer: patient.payer };
      if (['Submitted', 'Denied', 'Approved'].includes(authorization)) {
        event('Coverage', 'Authorization submitted · ' + patient.payer, { event: 'authorization-submitted', attempt }, authorization === 'Submitted' ? -4 : -6);
      }
      if (stage) event('Coverage', 'Coverage verified · authorization ' + authorization.toLowerCase(),
        ['Denied', 'Approved'].includes(authorization) ? { event: 'authorization-decision', submitted: attempt.submitted, attempt, decision: authorization } : {},
        index === 0 ? -5 : -3);
      if (authorization === 'Submitted') patient.authorizationAttempt = attempt;
      if (stage >= 3) {
        patient.appointment = { id: 'initial', slot: day(stage >= 4 || index === 3 ? -2 : 2, now) + 'T10:30', mode: 'In person' };
        event('Appointment', 'Initial visit booked', { event: 'first-booking', slot: patient.appointment.slot });
      }
      if (stage >= 4) {
        patient.checks = [...checklist];
        event('Onboarding', 'Onboarding completed');
        event('Communication', 'Phone · Welcome call completed and visit details confirmed');
      }
      if (stage >= 4) {
        Object.assign(patient.appointment, { outcome: 'Attended', reason: 'Simulated initial visit completed', recordedAt: new Date(day(-1, now) + 'T10:00').toISOString() });
        event('Appointment', 'Attended · simulated initial visit completed', { event: 'appointment-outcome', appointment: { ...patient.appointment } }, -1);
      }
      if (stage === 5) {
        patient.followUp = { appointmentId: 'initial', note: 'Simulated follow-up and referring clinic handoff completed.' };
        patient.closure = { kind: 'Successful closure', reason: 'Attendance and follow-up documented.' };
        event('Follow-up', patient.followUp.note, { event: 'follow-up-documented' }, 0);
        event('Journey', 'Moved to Closed', {}, 0);
      }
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
      if (patient.appointment?.outcome === 'Attended' || appointmentWindow(patient, now) === 'Upcoming') return '';
      return patient.appointment ? 'Record the elapsed visit outcome.' : 'Book an upcoming appointment.';
    case 3:
      if (patient.checks.length !== checklist.length) return 'Complete the onboarding checklist.';
      return patient.appointment?.outcome === 'Attended' ? '' : 'Record attendance after the visit starts to continue.';
    case 4:
      if (patient.appointment?.outcome !== 'Attended') return 'Record an attended visit before successful closure.';
      if (patient.followUp?.appointmentId !== patient.appointment.id || !patient.followUp.note) return 'Document the post-visit follow-up.';
      return patient.tasks.some(task => !task.done) ? 'Complete or resolve all open work before closing.' : '';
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

export function metrics(state, now = new Date()) {
  const today = day(0, now);
  const active = state.patients.filter(patient => patient.stage < stages.length - 1);
  const work = workItems(state, today);
  return {
    active: active.length,
    coverage: active.filter(patient => patient.stage === 1).length,
    scheduled: active.filter(patient => appointmentWindow(patient, now) === 'Upcoming').length,
    awaitingOutcome: active.filter(patient => appointmentWindow(patient, now) === 'Awaiting outcome').length,
    overdue: work.filter(task => task.overdue).length,
    escalations: work.filter(task => task.type === 'Escalation' && !task.done).length,
    closed: state.patients.length - active.length
  };
}

export function update(state, action, now = new Date()) {
  const next = structuredClone(restoreState(state));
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
  const advanceStage = stage => {
    patient.stage = stage;
    patient.stageSince = day(0, now);
  };
  switch (action.type) {
    case 'advance': {
      const reason = blocker(patient, now);
      if (reason) throw new Error(reason);
      advanceStage(patient.stage + 1);
      if (patient.stage === 5) patient.closure = { kind: 'Successful closure', reason: 'Attendance and follow-up documented.' };
      log('Journey', 'Moved to ' + stages[patient.stage]);
      if (patient.stage === 4) {
        const due = day(1, new Date(patient.appointment.slot));
        patient.tasks.push({
          id: 'work-' + (patient.tasks.length + 1), title: 'Follow up after the initial visit', type: 'Follow-up',
          owner: patient.owner, priority: 'Routine', due, createdAt: day(0, now), done: false, visitReminder: true
        });
        log('Follow-up', 'Reminder added · due ' + due);
      }
      break;
    }
    case 'referral':
      if (patient.stage !== 0) throw new Error('Referral intake is already complete.');
      patient.referral = values.referral;
      patient.priority = values.priority;
      patient.owner = values.owner;
      log('Referral', [values.referral, values.priority, values.owner, values.note].filter(Boolean).join(' · '));
      break;
    case 'coverage':
      if (![1, 2].includes(patient.stage)) throw new Error('Coverage can be edited in Coverage or Scheduling.');
      if (patient.appointment && (values.verification !== 'Verified' || !['Approved', 'Not required'].includes(values.authorization))) {
        throw new Error('Resolve the current booking before removing clearance.');
      }
      reviseAuthorization(patient, values, now, log, day);
      break;
    case 'appointment': {
      if (![2, 3].includes(patient.stage)) throw new Error('Book or reschedule from Scheduling or Onboarding.');
      const current = patient.appointment;
      if ((current?.id ?? '') !== (values.expectedId ?? '')) throw new Error('The booking changed. Reopen the appointment form.');
      if (current?.outcome || (current && new Date(current.slot) <= now)) {
        throw new Error('Document the current visit outcome before changing the booking.');
      }
      if (patient.verification !== 'Verified' || !['Approved', 'Not required'].includes(patient.authorization)) {
        throw new Error('Clear insurance verification and authorization before booking.');
      }
      if (!Number.isFinite(Date.parse(values.slot)) || new Date(values.slot) <= now) throw new Error('Select a future appointment time.');
      if (next.patients.some(other => other.id !== patient.id && other.service === patient.service && appointmentWindow(other, now) === 'Upcoming' && Date.parse(other.appointment.slot) === Date.parse(values.slot))) {
        throw new Error('This specialty already has an appointment at that time.');
      }
      const change = patient.appointment ? 'Rescheduled' : 'Booked';
      const first = !patient.history.some(event => event.event === 'first-booking' ||
        (event.kind === 'Appointment' && /^(Initial visit booked|Booked ·)/.test(event.detail)));
      if (current) archiveAppointment(patient, 'Superseded', 'Rescheduled to ' + values.slot.replace('T', ' '), now, log);
      patient.appointment = { id: 'visit-' + (patient.history.length + 1), slot: values.slot, mode: values.mode };
      log('Appointment', change + ' · ' + values.slot.replace('T', ' ') + ' · ' + values.mode, first ? { event: 'first-booking', slot: values.slot } : {});
      break;
    }
    case 'onboarding':
      if (patient.stage !== 3) throw new Error('Enter Onboarding before recording the checklist.');
      patient.checks = checklist.filter(item => values.checks.includes(item));
      log('Onboarding', patient.checks.length + ' of ' + checklist.length + ' items completed');
      break;
    case 'communication':
      log('Communication', values.channel + ' · ' + values.note);
      break;
    case 'task': {
      const previous = patient.tasks.find(task => task.id === action.taskId);
      if (action.taskId && (!previous || previous.done)) throw new Error('This work item is no longer open.');
      const { title, type, owner, priority, due } = values;
      const task = { title, type, owner, priority, due, id: previous?.id ?? 'work-' + (patient.tasks.length + 1), done: previous?.done ?? false, createdAt: previous ? previous.createdAt : day(0, now) };
      if (previous) Object.assign(previous, task);
      else patient.tasks.push(task);
      log(task.type, (previous ? 'Updated' : 'Added') + ' · ' + task.title + ' · ' + task.owner + ' · ' + task.priority + ' · due ' + task.due);
      break;
    }
    case 'complete': {
      const task = patient.tasks.find(item => item.id === action.taskId);
      if (!task || task.done) throw new Error('This work item is no longer open.');
      const evidence = task.requiresNote ? requiredText(values.note, 'an outreach note') : '';
      task.done = true;
      if (evidence) task.completionNote = evidence;
      log(task.type, (task.type === 'Escalation' ? 'Resolved' : 'Completed') + ' · ' + task.title + (evidence ? ' · ' + evidence : ''));
      break;
    }
    case 'payer':
    case 'appeal':
    case 'handoff':
      applyException(patient, action, now, log, day, { payers, owners, advanceStage });
      break;
    default: applyVisitAction(patient, action, now, log, day, advanceStage);
  }
  return next;
}

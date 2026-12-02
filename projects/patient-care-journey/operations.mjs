import { archiveAppointment, requiredText } from './visit.mjs';

export const departments = ['Patient Access', 'Benefits & Authorization', 'Scheduling', 'Care Coordination'];
export const stageTargets = [2, 4, 3, 2, 3];
const millisecondsPerDay = 86400000;

export function daysBetween(first, last) {
  return Math.max(0, Math.round((Date.parse(last.slice(0, 10)) - Date.parse(first.slice(0, 10))) / millisecondsPerDay));
}

function median(values) {
  const ordered = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length ? (ordered[middle] + ordered[Math.floor((ordered.length - 1) / 2)]) / 2 : null;
}

export function operationsMetrics(state, today, stages, owners) {
  const referrals = [];
  const appointments = [];
  const decisions = [];
  const open = state.patients.filter(patient => patient.stage < stages.length - 1);
  for (const patient of state.patients) {
    const firstBooking = patient.history.findLast(event => event.event === 'first-booking' ||
      (event.kind === 'Appointment' && /^(Initial visit booked|Booked ·)/.test(event.detail)));
    if (firstBooking) {
      referrals.push(daysBetween(patient.received, firstBooking.localDate ?? firstBooking.at));
      const slot = firstBooking.slot ?? firstBooking.detail.match(/^Booked · (\d{4}-\d{2}-\d{2})/)?.[1];
      if (slot) appointments.push(daysBetween(patient.received, slot));
    }
    const counted = new Set();
    for (const event of [...patient.history].reverse()) {
      if (event.event !== 'authorization-decision' || !event.attempt?.submitted ||
          !['Approved', 'Denied'].includes(event.decision) || counted.has(event.attempt.id)) continue;
      counted.add(event.attempt.id);
      decisions.push(daysBetween(event.attempt.submitted, event.localDate ?? event.at));
    }
  }
  const queue = open.flatMap(patient => patient.tasks.filter(task => !task.done).map(task => ({
    ...task, age: task.createdAt ? daysBetween(task.createdAt, today) : null
  })));
  const pipeline = stages.slice(0, -1).map((stage, index) => {
    const patients = open.filter(patient => patient.stage === index);
    const ages = patients.map(patient => {
      const entry = patient.history.find(event => event.kind === 'Journey' && event.detail === 'Moved to ' + stage);
      const start = patient.stageSince ?? entry?.localDate ?? entry?.at ?? (index === 0 ? patient.received : null);
      return start ? daysBetween(start, today) : null;
    }).filter(age => age !== null);
    return { stage, count: patients.length, measured: ages.length, target: stageTargets[index],
      late: ages.filter(age => age > stageTargets[index]).length };
  });
  const aged = queue.filter(task => task.age !== null);
  const bottleneck = pipeline.filter(item => item.late > 0).sort((a, b) => b.late - a.late || b.count - a.count)[0];
  return {
    referral: { median: median(referrals), count: referrals.length },
    appointment: { median: median(appointments), count: appointments.length },
    authorization: { median: median(decisions), count: decisions.length },
    queueAge: median(aged.map(task => task.age)), ageSample: aged.length, queueLength: queue.length,
    bottleneck, pipeline,
    workload: owners.map(owner => {
      const tasks = queue.filter(task => task.owner === owner);
      return { owner, patients: open.filter(patient => patient.owner === owner).length, open: tasks.length,
        overdue: tasks.filter(task => task.due < today).length,
        escalations: tasks.filter(task => task.type === 'Escalation').length };
    })
  };
}


function activeAttempt(patient) {
  return patient.authorizationAttempt ?? (patient.authorization === 'Submitted' && patient.authorizationSubmitted ?
    { id: 'legacy-' + patient.authorizationSubmitted, payer: patient.payer, submitted: patient.authorizationSubmitted } : null);
}

function endAttempt(patient, outcome, log) {
  const attempt = activeAttempt(patient);
  if (attempt) log('Coverage', 'Authorization ' + outcome.toLowerCase() + ' · ' + attempt.payer,
    { event: 'authorization-ended', outcome, attempt });
  patient.authorizationAttempt = null;
  patient.authorizationSubmitted = null;
}

export function reviseAuthorization(patient, values, now, log, day) {
  const { authorization, verification, reference } = values;
  if (!['Not reviewed', 'Not required', 'Required', 'Submitted', 'Approved', 'Denied', 'Withdrawn'].includes(authorization) ||
      !['Pending', 'Verified', 'Inactive'].includes(verification)) throw new Error('Choose valid coverage decisions.');
  if (patient.appeal?.status === 'Submitted' && authorization !== patient.authorization) {
    throw new Error('Record the pending appeal outcome before changing authorization.');
  }
  const attempt = activeAttempt(patient);
  if (authorization === 'Submitted' && !attempt) {
    patient.authorizationAttempt = { id: 'auth-' + (patient.history.length + 1), payer: patient.payer, submitted: day(0, now) };
    patient.appeal = null;
    log('Coverage', 'Authorization submitted · ' + patient.payer, { event: 'authorization-submitted', attempt: patient.authorizationAttempt });
  } else if (attempt && ['Approved', 'Denied'].includes(authorization)) {
    log('Coverage', authorization + ' · ' + attempt.payer + (reference ? ' · ' + reference : ''),
      { event: 'authorization-decision', submitted: attempt.submitted, attempt, decision: authorization });
    patient.authorizationAttempt = null;
    patient.authorizationSubmitted = null;
    patient.appeal = null;
  } else if (authorization !== 'Submitted') {
    endAttempt(patient, 'Withdrawn', log);
    if (authorization !== patient.authorization) patient.appeal = null;
  }
  patient.verification = verification;
  patient.authorization = authorization;
  log('Coverage', [verification, authorization, reference].filter(Boolean).join(' · '));
}

export function canAppeal(patient) {
  return patient.stage === 1 && patient.authorization === 'Denied' &&
    (!patient.appeal || patient.appeal.status === 'Superseded');
}

export function applyException(patient, action, now, log, day, { payers, owners, advanceStage }) {
  const values = action.values ?? {};
  const reason = requiredText(values.note, 'a reason');
  switch (action.type) {
    case 'payer': {
      if (!payers.includes(values.payer) || patient.payer === values.payer) throw new Error('Choose a different valid plan.');
      if (patient.appointment && !patient.appointment.outcome && new Date(patient.appointment.slot) <= now) {
        throw new Error('Record the elapsed visit outcome before changing payer.');
      }
      log('Coverage', 'Payer changed from ' + patient.payer + ' to ' + values.payer + ' · ' + reason);
      endAttempt(patient, 'Superseded', log);
      patient.payer = values.payer;
      patient.verification = 'Pending';
      patient.authorization = 'Not reviewed';
      if (patient.appeal?.status === 'Submitted') {
        patient.appeal.status = 'Superseded';
        log('Appeal', 'Open appeal superseded by payer change', { event: 'appeal-outcome', outcome: 'Superseded' });
      }
      if (patient.appointment && !patient.appointment.outcome) {
        archiveAppointment(patient, 'Cancelled', 'Booking released after payer change · ' + reason, now, log);
      }
      if (patient.stage >= 1 && patient.appointment?.outcome !== 'Attended') {
        advanceStage(1);
        patient.checks = [];
      }
      break;
    }
    case 'appeal': {
      if (values.status === 'Submitted') {
        if (!canAppeal(patient)) throw new Error('A current denial without a recorded appeal is required.');
        patient.appeal = { status: 'Submitted', submitted: day(0, now), payer: patient.payer };
      } else {
        if (!['Overturned', 'Upheld'].includes(values.status) || patient.stage !== 1 ||
            patient.appeal?.status !== 'Submitted' || (patient.appeal.payer && patient.appeal.payer !== patient.payer)) {
          throw new Error('Record an outcome for the active payer appeal.');
        }
        patient.appeal.status = values.status;
        patient.authorization = values.status === 'Overturned' ? 'Approved' : 'Denied';
      }
      log('Appeal', values.status + ' · ' + reason, {
        event: values.status === 'Submitted' ? 'appeal-submitted' : 'appeal-outcome', outcome: values.status
      });
      break;
    }
    case 'handoff':
      if (!departments.includes(values.department) || !owners.includes(values.owner)) throw new Error('Choose a valid department and owner.');
      if (patient.department === values.department && patient.owner === values.owner) {
        throw new Error('Choose a different department or patient owner.');
      }
      log('Handoff', (patient.department ?? departments[0]) + ' → ' + values.department + ' · ' +
        patient.owner + ' → ' + values.owner + ' · ' + reason);
      patient.department = values.department;
      patient.owner = values.owner;
      if (values.reassign === 'on' || values.reassign === true) {
        for (const task of patient.tasks.filter(item => !item.done && item.owner !== values.owner)) {
          log('Work', task.title + ' reassigned from ' + task.owner + ' to ' + values.owner);
          task.owner = values.owner;
        }
      }
      break;
    default: throw new Error('Unknown action.');
  }
}

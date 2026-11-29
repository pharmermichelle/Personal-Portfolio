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
    for (const event of patient.history) {
      if (event.event === 'authorization-decision' && event.submitted) decisions.push(daysBetween(event.submitted, event.localDate ?? event.at));
    }
  }
  const queue = open.flatMap(patient => patient.tasks.filter(task => !task.done).map(task => ({
    ...task, age: daysBetween(task.createdAt ?? patient.received, today)
  })));
  const pipeline = stages.slice(0, -1).map((stage, index) => {
    const patients = open.filter(patient => patient.stage === index);
    const ages = patients.map(patient => daysBetween(patient.stageSince ?? patient.received, today));
    return { stage, count: patients.length, target: stageTargets[index], late: ages.filter(age => age > stageTargets[index]).length };
  });
  const bottleneck = pipeline.filter(item => item.count).sort((a, b) => b.late - a.late || b.count - a.count)[0];
  return {
    referral: { median: median(referrals), count: referrals.length },
    appointment: { median: median(appointments), count: appointments.length },
    authorization: { median: median(decisions), count: decisions.length },
    queueAge: median(queue.map(task => task.age)), queueLength: queue.length,
    bottleneck, pipeline,
    workload: owners.map(owner => {
      const tasks = queue.filter(task => task.owner === owner);
      return { owner, patients: open.filter(patient => patient.owner === owner).length, open: tasks.length,
        overdue: tasks.filter(task => task.due < today).length,
        escalations: tasks.filter(task => task.type === 'Escalation').length };
    })
  };
}

export function applyException(patient, action, now, log, day) {
  const values = action.values;
  const clearAppointment = () => {
    patient.appointment = null;
    const reminder = patient.tasks.find(task => task.visitReminder && !task.done);
    if (reminder) {
      reminder.done = true;
      log('Follow-up', 'Previous visit reminder closed because the booking was removed');
    }
  };
  switch (action.type) {
    case 'payer':
      if (patient.payer === values.payer) throw new Error('Choose a different plan to record a payer change.');
      log('Coverage', 'Payer changed from ' + patient.payer + ' to ' + values.payer + ' · ' + values.note);
      patient.payer = values.payer;
      patient.verification = 'Pending';
      patient.authorization = 'Not reviewed';
      patient.authorizationSubmitted = null;
      if (patient.appeal?.status === 'Submitted') {
        patient.appeal.status = 'Superseded';
        log('Appeal', 'Open appeal superseded by payer change');
      }
      if (patient.appointment && new Date(patient.appointment.slot) > now) {
        log('Appointment', 'Booking released after payer change · ' + patient.appointment.slot.replace('T', ' '));
        clearAppointment();
      }
      if (patient.stage >= 1) {
        patient.stage = 1;
        patient.stageSince = day(0, now);
        patient.checks = [];
      }
      break;
    case 'appeal':
      if (values.status === 'Submitted') {
        if (patient.authorization !== 'Denied' || patient.appeal?.status === 'Submitted') {
          throw new Error('A current denial without an open appeal is required.');
        }
        patient.appeal = { status: values.status, submitted: day(0, now) };
      } else {
        if (patient.appeal?.status !== 'Submitted') throw new Error('Submit an appeal before recording a decision.');
        patient.appeal.status = values.status;
        patient.authorization = values.status === 'Overturned' ? 'Approved' : 'Denied';
      }
      log('Appeal', values.status + ' · ' + values.note);
      break;
    case 'visit-outcome': {
      if (!patient.appointment) throw new Error('There is no booking to update.');
      if (values.outcome === 'No-show' && new Date(patient.appointment.slot) > now) {
        throw new Error('A no-show can be recorded only after the booked start time.');
      }
      log('Appointment', values.outcome + ' · ' + patient.appointment.slot.replace('T', ' ') + ' · ' + values.note);
      clearAppointment();
      patient.stage = 2;
      patient.stageSince = day(0, now);
      patient.checks = [];
      break;
    }
    case 'handoff':
      if (patient.department === values.department && patient.owner === values.owner) {
        throw new Error('Choose a different department or patient owner.');
      }
      log('Handoff', (patient.department ?? departments[0]) + ' → ' + values.department + ' · ' + values.owner + ' · ' + values.note);
      patient.department = values.department;
      patient.owner = values.owner;
      break;
    default: throw new Error('Unknown action.');
  }
}

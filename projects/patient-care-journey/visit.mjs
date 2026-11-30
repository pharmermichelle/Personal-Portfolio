export const visitOutcomes = ['Attended', 'Cancelled', 'No-show'];

export function appointmentWindow(patient, now = new Date()) {
  if (!patient.appointment) return '';
  if (patient.appointment.outcome) return 'Documented';
  if (patient.stage === 5) return 'Archived';
  return new Date(patient.appointment.slot) > now ? 'Upcoming' : 'Awaiting outcome';
}

export function restoreState(state) {
  if (state.version === 2) return state;
  return {
    ...state,
    version: 2,
    patients: state.patients.map(patient => ({
      ...patient,
      appointment: patient.appointment ? { id: 'legacy', ...patient.appointment } : null,
      closure: patient.closure ?? (patient.stage === 5 ? { kind: 'Legacy closure', reason: 'Attendance was not tracked in this saved version.' } : null)
    }))
  };
}

export function requiredText(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Enter ' + label + '.');
  return value.trim();
}

export function archiveAppointment(patient, outcome, reason, now, log) {
  const appointment = patient.appointment;
  const entry = { ...appointment, outcome, reason, recordedAt: now.toISOString() };
  log('Appointment', outcome + ' · ' + appointment.slot.replace('T', ' ') + ' · ' + reason, {
    event: 'appointment-outcome', appointment: entry
  });
  if (outcome === 'Attended') {
    patient.appointment = entry;
  } else {
    patient.appointment = null;
    patient.checks = [];
    patient.followUp = null;
    for (const reminder of patient.tasks.filter(task => task.visitReminder && !task.done)) {
      reminder.done = true;
      log('Follow-up', 'Previous visit reminder closed because the booking was removed');
    }
  }
}

export function applyVisitAction(patient, action, now, log, day, advanceStage) {
  const values = action.values ?? {};
  switch (action.type) {
    case 'visit-outcome': {
      const appointment = patient.appointment;
      if (!appointment || appointment.outcome || values.appointmentId !== appointment.id) {
        throw new Error('This booking changed or already has an outcome. Reopen the patient record.');
      }
      if (!visitOutcomes.includes(values.outcome)) throw new Error('Choose a valid visit outcome.');
      if (values.outcome !== 'Cancelled' && new Date(appointment.slot) > now) {
        throw new Error('Record attendance or a no-show only after the booked start time.');
      }
      const reason = requiredText(values.note, 'an outcome note');
      archiveAppointment(patient, values.outcome, reason, now, log);
      if (values.outcome !== 'Attended') {
        const stage = patient.verification === 'Verified' && ['Approved', 'Not required'].includes(patient.authorization) ? 2 : 1;
        advanceStage(stage);
      }
      if (values.outcome === 'No-show') {
        const title = 'Contact patient after missed visit';
        patient.tasks.push({
          id: 'work-' + (patient.tasks.length + 1), title, type: 'Follow-up', owner: patient.owner,
          priority: 'High', due: day(0, now), createdAt: day(0, now), done: false, requiresNote: true
        });
        log('Follow-up', 'No-show outreach assigned to ' + patient.owner);
      }
      break;
    }
    case 'follow-up-note':
      if (patient.stage !== 4 || patient.appointment?.outcome !== 'Attended') {
        throw new Error('Document attendance and enter Follow-up first.');
      }
      if (values.appointmentId !== patient.appointment.id) throw new Error('This visit changed. Reopen the patient record.');
      patient.followUp = { appointmentId: patient.appointment.id, note: requiredText(values.note, 'a follow-up note') };
      log('Follow-up', patient.followUp.note, { event: 'follow-up-documented' });
      break;
    case 'administrative-close': {
      const reason = requiredText(values.note, 'an administrative closure reason');
      if (patient.tasks.some(task => !task.done)) throw new Error('Resolve all open work before administrative closure.');
      if (patient.appointment && !patient.appointment.outcome) {
        throw new Error('Record the visit outcome before administrative closure.');
      }
      if (patient.appointment?.outcome === 'Attended' &&
          (patient.followUp?.appointmentId !== patient.appointment.id || !patient.followUp.note)) {
        throw new Error('Document follow-up for the attended visit before administrative closure.');
      }
      patient.closure = { kind: 'Administrative closure', reason };
      advanceStage(5);
      log('Journey', 'Administrative closure · ' + reason);
      break;
    }
    default: throw new Error('Unknown action.');
  }
}

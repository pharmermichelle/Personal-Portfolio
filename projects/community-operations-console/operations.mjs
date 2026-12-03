export const categories = ['Duplicate content', 'Harassment', 'Spam', 'Other'];
export const severities = ['Routine', 'Serious'];
export const dispositions = ['No action', 'Redirect', 'Hide'];
export const criteria = ['Resolution accuracy', 'Communication quality', 'Guideline adherence'];
export const ratings = ['Meets standard', 'Needs improvement'];
export const guidelines = [
  ['G-01', 'Keep help threads easy to find', 'Redirect duplicate threads to the active discussion and explain where to continue.'],
  ['G-02', 'Respect community members', 'Document targeted conduct and ask a second reviewer to assess serious cases before recording a final disposition.'],
  ['G-03', 'Keep promotions relevant', 'Review unsolicited promotions against the forum purpose and record the basis for any action.']
];
export const moderationExample = 'R-301';
export const qualityExample = 'T-104';
export const articleExample = 'K-401';

export function upgrade(state, now = Date.now()) {
  if (state.version === 2) return state;
  return {
    ...state, version: 2, nextReport: 302, nextArticle: 402, nextHandoff: 501, nextReview: 601,
    handoffs: [], reviews: [],
    reports: [{
      id: moderationExample, title: 'Workshop thread report', memberId: 'M-2', category: 'Harassment', severity: 'Serious',
      priority: 'High', owner: 'Avery Chen', guideline: 'G-02', status: 'Reported', proposal: null, decision: null, appeal: null,
      activity: [{ kind: 'Member report', text: 'A fictional workshop participant reported repeated personal remarks in a help thread.', at: now }]
    }],
    articles: [{
      id: articleExample,
      draft: null,
      versions: [{ number: 1, title: 'Find the event replay', body: 'Open the event summary and look for the replay link under Resources.', at: now }]
    }]
  };
}

export const pendingHandoff = (state, id) => state.handoffs.find(item => item.recordId === id && item.status === 'Pending');

export function requireHandoffCleared(state, id) {
  if (pendingHandoff(state, id)) throw new Error('Accept or cancel the pending handoff before closing this record.');
}

export const latestArticle = article => article.versions.at(-1);

export function operationalMetrics(state, now = Date.now()) {
  const pending = state.handoffs.filter(item => item.status === 'Pending');
  const improvements = state.reviews.filter(item => item.outcome === 'Needs improvement' && !item.followedUpAt);
  return {
    pending: pending.length, overdue: pending.filter(item => item.due <= now).length,
    moderation: state.reports.filter(item => item.status !== 'Decided' || item.appeal?.status === 'Open').length,
    secondReview: state.reports.filter(item => item.status === 'Second review').length,
    reviewed: state.reviews.length, passed: state.reviews.filter(item => item.outcome === 'Meets standard').length,
    improvements: improvements.length,
    knowledgeUse: state.tickets.filter(item => item.status === 'Resolved' && item.activity.some(event => event.reference)).length
  };
}

export function applyOperations(state, action, now, { required, choice, scheduled, owners, priorities, note }) {
  const { type, id, values = {}, record } = action;
  const report = state.reports.find(item => item.id === id);
  const article = state.articles.find(item => item.id === id);
  const team = owners.slice(1);
  switch (type) {
    case 'report': {
      const memberId = choice(values.memberId, state.members.map(item => item.id), 'member');
      const item = {
        id: 'R-' + state.nextReport++, title: required(values.title, 'a report title'), memberId,
        category: choice(values.category, categories, 'classification'),
        severity: choice(values.severity, severities, 'severity'),
        priority: choice(values.priority, priorities, 'priority'),
        owner: choice(values.owner, owners, 'owner'),
        guideline: choice(values.guideline, guidelines.map(([key]) => key), 'guideline'),
        status: 'Reported', proposal: null, decision: null, appeal: null, activity: []
      };
      note(item, 'Member report', required(values.evidence, 'the fictional report or evidence'));
      state.reports.unshift(item);
      break;
    }
    case 'investigate-report': {
      if (!report || !['Reported', 'Investigating'].includes(report.status)) throw new Error('This investigation is closed for editing.');
      const evidence = required(values.evidence, 'evidence');
      const finding = required(values.finding, 'investigation notes');
      const owner = choice(values.owner, team, 'moderator');
      if (owner !== report.owner && pendingHandoff(state, report.id)) {
        throw new Error('Complete the pending handoff before changing the owner.');
      }
      if (owner !== report.owner && report.owner !== 'Unassigned') throw new Error('Request an accepted handoff to transfer assigned ownership.');
      Object.assign(report, {
        category: choice(values.category, categories, 'classification'), severity: choice(values.severity, severities, 'severity'),
        priority: choice(values.priority, priorities, 'priority'), owner, guideline: choice(values.guideline, guidelines.map(([key]) => key), 'guideline'),
        status: 'Investigating'
      });
      note(report, 'Evidence recorded', evidence);
      note(report, 'Investigation notes', report.owner + ' · ' + report.guideline + ' · ' + finding);
      break;
    }
    case 'decide-report': {
      if (report?.status !== 'Investigating') throw new Error('Record the investigation before proposing a decision.');
      const decision = { disposition: choice(values.disposition, dispositions, 'disposition'), actor: report.owner,
        guideline: report.guideline, rationale: required(values.rationale, 'a policy rationale') };
      const serious = report.severity === 'Serious' || decision.disposition === 'Hide';
      if (!serious) requireHandoffCleared(state, id);
      if (serious) report.proposal = decision;
      else report.decision = decision;
      report.status = serious ? 'Second review' : 'Decided';
      note(report, serious ? 'Decision proposed' : 'Decision recorded',
        [decision.actor, decision.disposition, decision.guideline, decision.rationale].join(' · '));
      break;
    }
    case 'review-report': {
      if (report?.status !== 'Second review') throw new Error('This report is not waiting for second review.');
      const reviewer = choice(values.reviewer, team, 'reviewer');
      if (reviewer === report.proposal.actor) throw new Error('Choose a reviewer other than the proposing moderator.');
      const result = choice(values.result, ['Approve', 'Return for investigation'], 'review result');
      const rationale = required(values.rationale, 'review notes');
      if (result === 'Approve') {
        requireHandoffCleared(state, id);
        report.decision = { ...report.proposal, reviewer };
      }
      report.proposal = null;
      report.status = result === 'Approve' ? 'Decided' : 'Investigating';
      note(report, 'Second review', [reviewer, result, rationale].join(' · '));
      break;
    }
    case 'appeal-report':
      if (report?.status !== 'Decided' || report.appeal) throw new Error('A final decision without an appeal is required.');
      report.appeal = { status: 'Open', reason: required(values.rationale, 'the appeal reason') };
      note(report, 'Appeal filed', report.appeal.reason);
      break;
    case 'resolve-appeal': {
      if (report?.appeal?.status !== 'Open') throw new Error('There is no open appeal.');
      const reviewer = choice(values.reviewer, team, 'appeal reviewer');
      if ([report.decision.actor, report.decision.reviewer].includes(reviewer)) throw new Error('Choose a reviewer who did not participate in the original decision.');
      const result = choice(values.result, ['Upheld', 'Overturned'], 'appeal outcome');
      const rationale = required(values.rationale, 'appeal review notes');
      Object.assign(report.appeal, { status: result, reviewer, rationale });
      note(report, 'Appeal resolved', [reviewer, result, rationale].join(' · '));
      break;
    }
    case 'handoff': {
      if (!record || record.status === 'Resolved' || record.status === 'Decided') throw new Error('Choose an active record.');
      if (pendingHandoff(state, id)) throw new Error('This record already has a pending handoff.');
      const to = choice(values.to, team, 'receiving owner');
      if (to === record.owner) throw new Error('Choose a different receiving owner.');
      const task = { id: 'H-' + state.nextHandoff++, recordId: id, from: record.owner, to,
        reason: required(values.reason, 'a handoff reason'), due: scheduled(values.due, now, 'handoff acceptance'), status: 'Pending', at: now };
      state.handoffs.unshift(task);
      note(record, 'Handoff requested', [task.id, task.from + ' → ' + task.to, task.reason].join(' · '));
      break;
    }
    case 'accept-handoff':
    case 'cancel-handoff': {
      const task = state.handoffs.find(item => item.id === id);
      if (task?.status !== 'Pending') throw new Error('This handoff is no longer pending.');
      const target = [...state.tickets, ...state.incidents, ...state.reports].find(item => item.id === task.recordId);
      if (type === 'accept-handoff') {
        if (values.actor !== task.to) throw new Error('Only the receiving operator can accept this handoff.');
        if (target.owner !== task.from || ['Resolved', 'Decided'].includes(target.status)) throw new Error('The record changed. Cancel this handoff and review the record.');
        target.owner = task.to;
        task.status = 'Accepted';
      } else task.status = 'Cancelled';
      task.closedAt = now;
      note(target, 'Handoff ' + task.status.toLowerCase(), task.id + ' · ' + task.from + ' → ' + task.to);
      break;
    }
    case 'article-draft': {
      const draft = { title: required(values.title, 'an article title'), body: required(values.body, 'article content') };
      if (article) article.draft = draft;
      else state.articles.unshift({ id: 'K-' + state.nextArticle++, draft, versions: [] });
      break;
    }
    case 'publish-article':
      if (!article?.draft) throw new Error('Save a draft before publishing a demo version.');
      article.versions.push({ ...article.draft, number: article.versions.length + 1, at: now });
      article.draft = null;
      break;
    case 'quality-review': {
      if (record?.status !== 'Resolved' || !state.tickets.includes(record)) throw new Error('Resolve the ticket before reviewing it.');
      if (state.reviews.some(item => item.ticketId === id && item.resolvedAt === record.resolvedAt)) throw new Error('This resolution already has a review.');
      const scores = criteria.map((entry, index) => choice(values['score' + index], ratings, entry.toLowerCase()));
      const outcome = scores.includes(ratings[1]) ? ratings[1] : ratings[0];
      const review = {
        id: 'Q-' + state.nextReview++, ticketId: id, resolvedAt: record.resolvedAt,
        reviewer: choice(values.reviewer, team, 'reviewer'), scores, outcome, at: now, followedUpAt: null,
        coaching: required(values.coaching, 'coaching or positive feedback'),
        improvement: outcome === ratings[1] ? required(values.improvement, 'an improvement opportunity') : '',
        owner: outcome === ratings[1] ? choice(values.owner, team, 'follow-up owner') : null,
        due: outcome === ratings[1] ? scheduled(values.due, now, 'the quality follow-up') : null
      };
      state.reviews.unshift(review);
      note(record, 'Quality review recorded', review.id + ' · ' + review.reviewer + ' · ' + review.outcome);
      break;
    }
    case 'quality-followup': {
      const review = state.reviews.find(item => item.id === id);
      if (review?.outcome !== ratings[1] || review.followedUpAt !== null) throw new Error('There is no open improvement action.');
      review.evidence = required(values.evidence, 'follow-up evidence');
      review.followedUpAt = now;
      note(state.tickets.find(item => item.id === review.ticketId), 'Quality follow-up completed', review.id + ' · ' + review.evidence);
      break;
    }
    default: throw new Error('This record or action is unavailable.');
  }
}

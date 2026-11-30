import { categories, severities, dispositions, criteria, ratings, guidelines, moderationExample, qualityExample, articleExample, latestArticle, pendingHandoff, operationalMetrics } from './operations.mjs';

export const operationViews = ['Moderation', 'Handoffs', 'Knowledge base', 'Service quality'];

export function operationsView(state, ui, guide) {
  const { esc, btn, panel, title, tag, empty, select, field, area, timeline, instruction, date, memberName, owners, priorities, nextTime } = ui;
  const team = owners.slice(1);
  const guidelineOptions = guidelines.map(([key, name]) => [key, key + ' · ' + name]);
  const allRecords = [...state.tickets, ...state.incidents, ...state.reports];
  const record = id => allRecords.find(item => item.id === id);
  const recordTitle = id => record(id)?.subject ?? record(id)?.title ?? id;
  const detail = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  const details = (...rows) => '<dl class="details">' + rows.join('') + '</dl>';
  const list = (items, render, message) => items.length ? '<ul class="records">' + items.map(item => '<li>' + render(item) + '</li>').join('') + '</ul>' : empty(message);
  const note = text => '<p class="panel-note">' + text + '</p>';
  const links = (...items) => '<div class="panel-actions">' + items.join('') + '</div>';
  const modal = (heading, fields, confirmation) => [heading, fields, confirmation];
  const search = (query, label) => `<form id="filters" class="filters">${field(label, 'query', query, 'search', false)}`;
  const pending = id => pendingHandoff(state, id);
  const linkedButton = (id, label) => btn(label ?? recordTitle(id), 'open-record', { id, style: 'text-button' });
  const dated = (at, suffix = ' · Overdue') => date(at) + `<span data-due="${at}"${Date.now() >= at ? '' : ' hidden'}>${suffix}</span>`;
  const quality = (id, resolvedAt) => state.reviews.find(item => item.ticketId === id && item.resolvedAt === resolvedAt);

  function dashboard(keys, heading) {
    const stats = operationalMetrics(state);
    return panel(heading, `<div class="ops-metrics">
      ${[['Pending transfers', stats.pending, 'Handoffs', 'Pending', 'pending'],
        ['Overdue transfers', stats.overdue, 'Handoffs', 'Overdue', 'overdue'],
        ['Moderation backlog', stats.moderation, 'Moderation', 'Open', 'moderation'],
        ['Awaiting second review', stats.secondReview, 'Moderation', 'Second review', 'secondReview'],
        ['Quality reviews passed', stats.reviewed ? stats.passed + ' of ' + stats.reviewed : 'No reviews yet', 'Service quality', '', 'quality'],
        ['Open quality follow-ups', stats.improvements, 'Service quality', 'Follow-up open', 'improvements'],
        ['Resolved tickets using knowledge', stats.knowledgeUse, 'Support inbox', 'knowledge', 'knowledgeUse']
      ].filter(row => keys.includes(row[4])).map(([label, value, target, status, key]) => `<button type="button" class="metric" data-action="ops-metric" data-target="${target}" data-id="${status}"><span>${label}</span><strong data-ops-metric="${key}">${value}</strong></button>`).join('')}</div>` +
      note('Counts describe fictional records in this browser. A quality review passes when all three criteria meet the standard.'));
  }

  function launchers() {
    return panel('More guided scenarios', links(
      btn('Guide · Moderation', 'guide-moderation', { style: 'primary' }),
      btn('Guide · Service quality', 'guide-quality', { style: 'primary' })
    ));
  }

  function results(view, { query = '', status = '' }) {
    const matches = (...parts) => parts.filter(Boolean).some(part => part.toLowerCase().includes(query.trim().toLowerCase()));
    if (view === 'Moderation') return list(state.reports.filter(item => matches(item.id, item.title, item.category, item.owner, memberName(item.memberId)) &&
      (!status || (status === 'Open' ? item.status !== 'Decided' || item.appeal?.status === 'Open' : item.status === status))), item =>
      `<div>${btn(item.title, 'open-ops', { id: item.id, style: 'text-button' })}<small>${item.id} · ${esc(item.category)} · ${esc(item.owner)}</small></div>
      <div class="record-meta">${tag(item.status, 'teal')}${tag(item.severity, item.severity === 'Serious' ? 'amber' : '')}${tag(item.priority)}
      ${item.appeal ? tag('Appeal ' + item.appeal.status) : ''}</div>`, 'No moderation reports match these filters.');
    if (view === 'Handoffs') return list(state.handoffs.filter(item => matches(item.id, item.from, item.to, recordTitle(item.recordId)) &&
      (!status || (status === 'Overdue' ? item.status === 'Pending' && item.due <= Date.now() : item.status === status))), item =>
      `<div>${btn(recordTitle(item.recordId), 'open-ops', { id: item.id, style: 'text-button' })}<small>${esc(item.from)} → ${esc(item.to)} · Due ${item.status === 'Pending' ? dated(item.due) : date(item.due)}</small></div>${tag(item.status, 'teal')}`,
      'No matching transfers. Open a ticket, incident, or moderation report to request a transfer.');
    if (view === 'Knowledge base') return list(state.articles.filter(item => {
      const published = latestArticle(item);
      return matches(item.id, item.draft?.title, item.draft?.body, published?.title, published?.body) &&
        (!status || (status === 'Draft' ? item.draft : published));
    }), item => {
      const published = latestArticle(item);
      return `<div>${btn(published?.title ?? item.draft.title, 'open-ops', { id: item.id, style: 'text-button' })}
        <small>${item.id}${published ? ' · Version ' + published.number : ''}</small></div><div class="record-meta">${published ? tag('Published', 'teal') : ''}${item.draft ? tag('Draft', 'amber') : ''}</div>`;
    }, 'No knowledge articles match these filters.');
    const hasFollowup = id => state.reviews.some(review => review.ticketId === id && review.outcome === ratings[1] && review.followedUpAt === null);
    return list(state.tickets.filter(item => matches(item.id, item.subject, item.owner) && (status === 'Follow-up open' ?
      hasFollowup(item.id) : item.status === 'Resolved' && (!status || !quality(item.id, item.resolvedAt)))), item =>
      `<div>${linkedButton(item.id)}<small>${item.id} · ${item.resolvedAt ? 'Resolved ' + date(item.resolvedAt) : 'Ticket reopened'}</small></div>
      ${tag(status === 'Follow-up open' ? 'Follow-up open' : quality(item.id, item.resolvedAt)?.outcome ?? 'Awaiting review', 'teal')}`,
    'No tickets match. Resolve a support ticket to make it available for quality review.');
  }

  function directory(view, filters) {
    const map = {
      Moderation: ['Find reports, investigate evidence, and record policy decisions.', 'Search reports', ['Open', 'Reported', 'Investigating', 'Second review', 'Decided'], btn('New report', 'report', { style: 'primary' })],
      Handoffs: ['Track transfers until the receiving owner accepts.', 'Search transfers', ['Pending', 'Overdue', 'Accepted', 'Cancelled'], ''],
      'Knowledge base': ['Find guidance and manage published versions and drafts.', 'Search articles', ['Draft', 'Published'], btn('New article', 'article-draft', { style: 'primary' })],
      'Service quality': ['Review resolved tickets and follow through on coaching.', 'Search resolved tickets', ['Awaiting review', 'Follow-up open'], '']
    };
    const [summary, label, statuses, action] = map[view];
    const heading = { Handoffs: 'Ownership transfers', 'Knowledge base': 'Help articles', 'Service quality': 'Quality and coaching' }[view] ?? view;
    return title(heading, summary, action) +
      (view === 'Service quality' ? dashboard(['quality', 'improvements'], 'Review outcomes') : '') + `<section class="panel">${search(filters.query, label)}
      ${select('Status filter', 'status', [['', 'All records'], ...statuses], filters.status)}</form><div id="results">${results(view, filters)}</div></section>`;
  }

  function handoffAction(item) {
    const task = pending(item.id);
    return task ? btn('View pending transfer', 'open-ops', { id: task.id }) :
      ['Resolved', 'Decided'].includes(item.status) ? '' : btn('Transfer ownership', 'handoff', { id: item.id });
  }

  function reportDetail(item) {
    const [key, name, text] = guidelines.find(([id]) => id === item.guideline);
    const decision = item.decision;
    const status = item.appeal ? 'Appeal ' + item.appeal.status : item.status;
    const action = item.status === 'Reported' ? ['Investigate report', 'investigate-report'] :
      item.status === 'Investigating' ? ['Propose decision', 'decide-report'] :
      item.status === 'Second review' ? ['Complete second review', 'review-report'] :
      !item.appeal ? ['File appeal', 'appeal-report'] :
      item.appeal.status === 'Open' ? ['Resolve appeal', 'resolve-appeal'] : null;
    const guidedReport = guide === 'moderation' && item.id === moderationExample;
    const next = !action ? ['Moderation walkthrough complete', 'The original decision and appeal outcome are both preserved.'] :
      ({
        'investigate-report': ['Review the report', 'Record fictional evidence and explain how the guideline applies.', 'Investigate report'],
        'decide-report': ['Propose a decision', 'Serious reports require an independent second reviewer.', 'Propose a decision'],
        'review-report': ['Check the decision independently', 'Use a different simulated moderator to review the proposal.', 'Review the decision'],
        'appeal-report': ['Record a member appeal', 'Capture the fictional reason for asking the team to reconsider.', 'Record an appeal'],
        'resolve-appeal': ['Resolve the appeal', 'Record an outcome using a fresh reviewer.', 'Resolve appeal']
      })[action[1]];
    return btn('Back to moderation', 'back', { style: 'back' }) +
      title(item.title, [item.id, memberName(item.memberId), item.owner].join(' · ')) +
      (guidedReport ? instruction(next[0], next[1], next[2] ?? 'Return to Workspace', action?.[1] ?? 'exit-guide', item.id) :
        `<p class="next-step"><strong>${esc(status)}</strong> · ${action && action[1] !== 'appeal-report' ? 'Next: ' + esc(action[0]) : 'Decision recorded'}</p>`) +
      `<div class="columns">${panel('Report and guideline', details(
        detail('Status', tag(status, 'teal')), detail('Category', esc(item.category)), detail('Severity and priority', esc(item.severity + ' · ' + item.priority)),
        detail('Guideline', '<strong>' + esc(key + ' · ' + name) + '</strong><p>' + esc(text) + '</p>'),
        ...(item.proposal ? [detail('Proposed decision', esc(item.proposal.disposition + ' · ' + item.proposal.actor))] : []),
        ...(decision ? [detail('Original decision', esc(decision.disposition + ' · ' + decision.actor)), detail('Current decision', esc(item.appeal?.status === 'Overturned' ? 'No action after appeal' : decision.disposition))] : [])
      ) + (guidedReport ? '' : links(action ? btn(action[0], action[1], { id: item.id, style: 'primary' }) : '', handoffAction(item))))}
      ${panel('Evidence, decisions, and appeals', timeline(item.activity))}</div>`;
  }

  function handoffDetail(item) {
    const source = record(item.recordId);
    const canAccept = source?.owner === item.from && !['Resolved', 'Decided'].includes(source.status);
    return btn('Back to ownership transfers', 'back', { style: 'back' }) +
      title('Transfer ' + item.id, recordTitle(item.recordId)) +
      panel('Ownership transfer', details(detail('Status', tag(item.status, 'teal')),
        detail('From', esc(item.from)), detail('Receiving owner', esc(item.to)),
        detail('Due', item.status === 'Pending' ? dated(item.due) : date(item.due)),
        detail('Reason', esc(item.reason)), detail('Current record owner', esc(source?.owner))) +
        (item.status === 'Pending' && !canAccept ? note('The source record changed. Cancel this transfer to remove it from pending work.') : '') +
        links(linkedButton(item.recordId, 'Open original record'),
          item.status === 'Pending' ? (canAccept ? btn('Accept transfer', 'accept-handoff', { id: item.id, style: 'primary' }) : '') + btn('Cancel transfer', 'cancel-handoff', { id: item.id }) : ''));
  }

  function articleDetail(item) {
    const published = latestArticle(item);
    const guidedArticle = guide === 'quality' && item.id === articleExample;
    return btn('Back to help articles', 'back', { style: 'back' }) +
      title(published?.title ?? item.draft.title, item.id + ' · ' + (published ? 'Published v' + published.number : 'Draft')) +
      (guidedArticle ? instruction(
        item.draft ? 'Publish the revised guidance' : published.number > 1 ? 'Quality walkthrough complete' : 'Improve the help article',
        item.draft ? 'Record this revision as the current published demo version. Earlier ticket references stay on the version originally used.' :
          published.number > 1 ? 'The review, follow-up, and prior article version remain available to inspect.' : 'Draft a clearer instruction from the coaching opportunity.',
        item.draft ? 'Publish revision' : published.number > 1 ? 'Return to Workspace' : 'Draft revision',
        item.draft ? 'publish-article' : published.number > 1 ? 'exit-guide' : 'article-draft', item.id) : '') +
      panel('Draft', item.draft ? details(detail('Title', esc(item.draft.title)), detail('Content', esc(item.draft.body))) : empty('No unpublished draft. Edit this article to start a revision.'),
        guidedArticle ? '' : btn(item.draft ? 'Edit draft' : 'Draft revision', 'article-draft', { id: item.id })) +
      (!guidedArticle && item.draft ? links(btn('Publish demo version', 'publish-article', { id: item.id, style: 'primary' })) : '') +
      panel('Published version history', list([...item.versions].reverse(), version =>
        `<div><strong>Version ${version.number} · ${esc(version.title)}</strong><small>${date(version.at)}</small><p>${esc(version.body)}</p></div>`,
        'Publish the draft to create the first version.'));
  }

  function detailView(id) {
    const report = state.reports.find(item => item.id === id);
    const handoff = state.handoffs.find(item => item.id === id);
    const article = state.articles.find(item => item.id === id);
    return report ? reportDetail(report) : handoff ? handoffDetail(handoff) : article ? articleDetail(article) : '';
  }

  function ticketQuality(item, guidedTicket) {
    const reviews = state.reviews.filter(row => row.ticketId === item.id);
    const current = quality(item.id, item.resolvedAt);
    const body = list(reviews, review => `<div><strong>${review.id} · ${esc(review.outcome)}</strong><small>${esc(review.reviewer)} · ${date(review.at)}</small>
      <dl>${criteria.map((name, index) => detail(name, esc(review.scores[index]))).join('')}</dl>
      <p>Coaching · ${esc(review.coaching)}</p>
      ${review.improvement ? '<p>Opportunity · ' + esc(review.improvement) + '</p><p>Owner · ' + esc(review.owner) + ' · Due ' +
        (review.followedUpAt === null ? dated(review.due) : date(review.due)) + '</p>' : ''}
      ${review.followedUpAt !== null ? '<p>Follow-up evidence · ' + esc(review.evidence) + '</p>' : ''}</div>
      ${!guidedTicket && review.improvement && review.followedUpAt === null ? btn('Complete quality follow-up', 'quality-followup', { id: review.id }) : ''}`,
      'Resolve this ticket to enable a review, or review the current resolution if it is ready.');
    return panel('Service quality', body, !guidedTicket && item.status === 'Resolved' && !current ? btn('Record quality review', 'quality-review', { id: item.id }) : '');
  }

  function qualityGuide(item) {
    if (guide !== 'quality' || item.id !== qualityExample) return '';
    const review = quality(item.id, item.resolvedAt);
    if (item.status !== 'Resolved' && !item.activity.some(entry => entry.reference)) return instruction(
      'Respond with published guidance', 'Reference the published replay article in a simulated member reply.', 'Write a reply', 'communication', item.id);
    if (item.status !== 'Resolved') return instruction('Resolve the support ticket', 'Record the outcome and close this synthetic request.', 'Resolve ticket', 'triage', item.id);
    if (!review) return instruction('Review service quality', 'Score the resolution, communication, and guideline adherence, then record coaching.', 'Record quality review', 'quality-review', item.id);
    if (review.improvement && review.followedUpAt === null) return instruction('Document the improvement', 'Record what was checked after coaching.', 'Record follow-up', 'quality-followup', review.id);
    return instruction('Improve the help article', 'Revise the replay article so the next member gets more precise guidance.', 'Open replay article', 'open-ops', articleExample);
  }

  function form(action, id) {
    const item = record(id);
    const report = state.reports.find(row => row.id === id);
    const article = state.articles.find(row => row.id === id);
    const version = article?.draft ?? (article && latestArticle(article));
    const task = state.handoffs.find(row => row.id === id);
    const mod = guide === 'moderation' && id === moderationExample;
    const qualityMode = guide === 'quality';
    const appeal = action === 'resolve-appeal';
    const editReport = action === 'investigate-report';
    switch (action) {
      case 'report':
      case 'investigate-report':
        return modal(editReport ? 'Investigate report' : 'New member report', (editReport ? '' :
          field('Report title', 'title') + select('Synthetic member', 'memberId', state.members.map(row => [row.id, row.name]))) +
          select('Category', 'category', categories, report?.category) + select('Severity', 'severity', severities, report?.severity) +
          select('Priority', 'priority', priorities, report?.priority ?? 'Routine') + select('Owner', 'owner', editReport ? report.owner === 'Unassigned' ? team : [report.owner] : owners, report?.owner) +
          select('Community guideline', 'guideline', guidelineOptions, report?.guideline) +
          area('Fictional evidence', 'evidence', mod ? 'The synthetic thread transcript shows repeated personal remarks directed at a participant.' : '') +
          (editReport ? area('Investigation notes', 'finding', mod ? 'The reported remarks were targeted and repeated. Guideline G-02 applies.' : '') : ''),
          editReport ? 'Investigation recorded.' : 'Member report recorded.');
      case 'decide-report':
        return modal('Propose decision', select('Decision', 'disposition', dispositions, mod ? 'Hide' : undefined) +
          area('Reason for the decision', 'rationale', mod ? 'Hide the fictional thread segment pending independent review under G-02.' : ''), 'Moderation decision recorded.');
      case 'review-report':
      case 'resolve-appeal':
        return modal(appeal ? 'Resolve appeal' : 'Complete second review',
          select('Reviewing operator', 'reviewer', team.filter(name => appeal ? ![report.decision.actor, report.decision.reviewer].includes(name) : name !== report.proposal.actor)) +
          select('Outcome', 'result', appeal ? ['Upheld', 'Overturned'] : ['Approve', 'Return for investigation']) +
          area('Review notes', 'rationale', mod ? 'Reviewed the fictional evidence and the applicable guideline independently.' : ''), 'Review recorded.');
      case 'appeal-report':
        return modal('File appeal', area('Appeal reason', 'rationale', mod ? 'The fictional member asks the team to review whether the surrounding conversation changes the interpretation.' : ''), 'Appeal recorded.');
      case 'handoff':
        return modal('Transfer ownership', '<p>The current owner remains responsible until acceptance.</p>' +
          select('Receiving owner', 'to', team.filter(name => name !== item.owner)) +
          field('Acceptance due (local)', 'due', nextTime, 'datetime-local') + area('Reason and next action', 'reason'), 'Transfer requested.');
      case 'accept-handoff':
        return modal('Accept transfer', '<p>Confirm acceptance as the receiving operator.</p>' + select('Acting operator', 'actor', team, task.to), 'Ownership transferred.');
      case 'cancel-handoff':
        return modal('Cancel transfer', '<p>Cancel this transfer request. Current ownership stays in place.</p>', 'Transfer cancelled.');
      case 'article-draft':
        return modal(article ? 'Edit article draft' : 'New knowledge article', field('Article title', 'title', version?.title) +
          area('Article content', 'body', qualityMode && id === articleExample && !article.draft ? 'Open the event summary, choose Resources, and select Replay. If it is missing, share the event title in a support request.' : version?.body), 'Article draft saved.');
      case 'publish-article':
        return modal('Publish demo version', '<p>Keep the prior version available and make the draft the latest published version in this browser.</p>', 'Demo article version published.');
      case 'quality-review':
        return modal('Record quality review', select('Reviewing operator', 'reviewer', team) +
          criteria.map((name, index) => select(name, 'score' + index, ratings, qualityMode && index === 1 ? ratings[1] : ratings[0])).join('') +
          area('Coaching or positive feedback', 'coaching', qualityMode ? 'The response was accurate. A direct navigation path would make it easier to follow.' : '') +
          '<p>Enter an improvement opportunity, owner, and due time for any criterion needing improvement.</p>' +
          area('Improvement opportunity', 'improvement', qualityMode ? 'Add the exact replay navigation path to the article.' : '', false) +
          select('Follow-up owner', 'owner', team) + field('Follow-up due (local)', 'due', nextTime, 'datetime-local', false), 'Quality review recorded.');
      case 'quality-followup':
        return modal('Complete quality follow-up', area('Follow-up evidence', 'evidence', qualityMode ? 'The exact replay navigation path was checked against the fictional event view.' : ''), 'Quality follow-up completed.');
      default: return undefined;
    }
  }

  return { dashboard, launchers, directory, results, detailView, handoffAction, ticketQuality, qualityGuide, form };
}

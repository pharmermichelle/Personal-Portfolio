# Redesign review

Baseline commit `745aae39789a16c701aa73b73eeabcd5b2ca5cc6`. The existing console presents seven equal-weight destinations, three guides near the top, and two layers of service measures. Opening a ticket replaces its queue and puts normal actions alongside advanced workflow controls.

| Previous destination | New location |
| --- | --- |
| Operations overview | Workspace with live queues, cross-team priorities and one introductory walkthrough |
| Support inbox | Inbox with queue filters, conversation and ticket context |
| Incidents | Community → Incidents, with linked tickets and updates on the incident |
| Moderation | Community → Moderation, with evidence, independent review and appeals on the report |
| Handoffs | Record-level Transfer ownership and Inbox → Ownership transfers |
| Knowledge base | Inbox → Help articles and contextual ticket suggestions |
| Service quality | Reports → Quality and coaching |
| Overview measures | Reports → Support performance, Community health, Team workload and Operational trends |
| Additional guided scenarios | Workspace → Demo library; existing guide URLs remain supported |

## Layout previews

```text
DESKTOP WORKSPACE                     MOBILE WORKSPACE
Brand         Theme   Case study      Brand       Theme
Navigation  | Daily overview          Workspace Inbox Community Reports
            | 4 live metric cards     Daily overview
            | Needs your attention    2 × 2 live metric cards
            |   Ranked records        Needs your attention
            | Walkthrough             Walkthrough
            | Recent activity         Recent activity

DESKTOP INBOX                         MOBILE INBOX
Navigation | Inbox                    Inbox
           | Queue | Conversation     Search and filters
           |       | Ticket context   Queue → dedicated ticket
```

Reuse the existing renderer, native dialogs, record timelines, model transitions, metrics, storage key and upgrade path. The event directory draws from existing event fixtures. Announcements show existing simulated incident updates.

## Manual acceptance checklist

- [ ] Open a fresh workspace without instructions. Within 30 seconds, explain that it handles member support and community operations, then identify the top record and what you would do next.
- [ ] At 320, 390, 768 and 1440 CSS pixels, inspect Workspace, a selected ticket, incident, moderation record and reports in light and dark themes. Check wrapping, focus visibility, contrast, touch targets and horizontal overflow.
- [ ] Tab through primary and secondary navigation, metric cards, attention records and the ticket action row. Open a dialog, cancel with Escape, and verify that focus returns to the control that opened it.
- [ ] Check each metric against its queue. Send a member reply, escalate, open an incident, record a community update, verify recovery, and close both records. Confirm the daily counts update.
- [ ] Review a moderation report and an appeal, accept an ownership transfer, cite a published article and verify its older version after revision, and complete a quality review and follow-up.
- [ ] Verify the main walkthrough, the optional Demo library, earlier guide URLs, local save and reload, and Reset Demo. Confirm that the case study explains the design and operational controls using synthetic examples.

Assigned to me uses the simulated operator Avery Chen. Resolved today counts ticket and incident closures using the browser’s local calendar. Events and announcements surface existing records. Operational trends shows current bottlenecks because the demo has no historical snapshots.

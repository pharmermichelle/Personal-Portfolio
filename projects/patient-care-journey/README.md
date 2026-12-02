# Patient Care Journey Sandbox

An interactive portfolio demo for specialty care access operations. Every record is fictional. Use fictional values when adding records or logging activity.

## Preview locally

From the repository root, run `python3 -m http.server 3000` and open <http://localhost:3000/projects/patient-care-journey/>. The Professional filter on the Projects page also exposes the sandbox. No build or dependencies are required to use it.

## Walk through a case

1. Open Maya Bennett from the dashboard. The sample referral is blocked by a simulated authorization denial and has an overdue escalation.
2. Record the payer's approval in Coverage and advance to Scheduling.
3. Book a future visit and advance to Onboarding. Complete the checklist and log a simulated patient contact. Record attendance once the visit starts and advance to Follow-up. The Successful visit guide uses Theo’s elapsed sample appointment.
4. Open the work queue. Assign the follow-up to a staff member, change its priority or due date, and complete it. Resolve Maya's escalation once addressed.
5. Return to the patient record, document the post-visit follow-up, and close the journey. Review the timeline and updated overview. Use **Reset Demo** to restore the original cases.

Start with **New referral** to try intake and a missing-information scenario. Accepting a referral enables coverage review.

## Phase 1 assumptions

- One referral, one specialty, and one initial appointment per journey. Visits use browser-local time and reserve an exact start time per specialty. Rescheduling replaces the current booking and retains the event history.
- The sandbox models administrative status only. Insurance verification, authorization decisions, contact logs, and staff identities are simulated. The app makes no outbound requests.
- Staff complete onboarding and document attendance before advancing to follow-up. Advancing adds a follow-up due the day after the attended visit. Reminders appear in the queue, with no background notifications.
- Journeys progress in sequence. Successful closure requires attendance, a separate follow-up note, and completed work. Administrative closure requires a reason, any booking outcome, and completed work. The timeline preserves rescheduled, cancelled, and missed appointments. No-show outreach requires a completion note. Closed records are read-only.
- Initial sample dates and demo edits persist in browser-local storage. Older saves retain history and show unverified legacy closures. Time-sensitive views refresh every 15 seconds while visible and on tab return. Reset affects only this demo. The data model assumes a single operator, and edits are not synchronized between devices.

## Tests

From the repository root, run `node --test projects/patient-care-journey/model.test.mjs`. The independent browser suite uses the root Playwright dependency. After installing dependencies and Playwright Chromium, run `npx playwright test --config projects/patient-care-journey/playwright.config.cjs`. Set `CARE_DEMO_CHROMIUM` to use a system Chromium binary.

## Recruiter walkthrough and accessibility

Choose **Start guided demo** on the overview to work through Maya’s authorization denial, scheduling, onboarding, and follow-up with in-context prompts. The guide uses the same records and controls as the rest of the workspace. Reset restores the sample case for another run.

The theme control cycles through System, Light, and Dark. Set `CARE_CROSS_BROWSER=1` to include Firefox and WebKit in the Playwright suite after installing their browser binaries and system libraries. The mobile projects simulate viewports and touch in Chromium.

## Phase 2 operations

Use **Performance** to review median calendar days from referral receipt to the first scheduled appointment and to its booking, median days from authorization submission to initial decision, open queue age, workload, and service-level breaches. Records without a captured start and end are excluded from turnaround samples. The first scheduled date measures access lead time and includes subsequent cancellations or no-shows. Reset loads a dataset with timestamped examples. Counts and medians are recalculated from the current records and event history.

Stage targets are 2, 4, 3, 2, and 3 calendar days for Intake through Follow-up. An item is past target after it exceeds the allowed days, and work is overdue after its due date. Bottlenecks rank by count past target, then by active volume.

Patient records support denial appeal submissions and decisions, changed payers, cancellation and no-show outcomes, and explicit transfers between departments. Task assignments stay with their assigned staff when patient ownership changes. A no-show requires an elapsed visit start. A payer change invalidates existing coverage and releases future bookings.
See [Healthcare portfolio release](RELEASE.md) for the approval sequence, smoke tests, rollback, and USB Android preview.

The overview counts active journeys by current status. Upcoming visits count active records with an undocumented booking after the current local timestamp. Awaiting outcome counts elapsed active bookings without an outcome. Both cards open the corresponding queue. Overdue work counts open tasks whose local due date has passed. Open escalations count unresolved escalation tasks. Journey pipeline counts include closed records.

### Performance definitions

| Measure | Definition and eligible records |
| --- | --- |
| Referral to first scheduled visit | Median local calendar days from referral receipt to the original booked visit start date. Includes visits later cancelled, missed or rescheduled. Only records with a known original slot contribute. |
| Referral to first booking | Median local calendar days from referral receipt to the initial booking event. Includes records with a dated first booking even when a legacy slot is missing. |
| Authorization turnaround | Median local calendar days from a documented submission to its original Approved or Denied decision. Count each attempt once per patient. Withdrawn or superseded attempts, appeal dispositions, and legacy events without a linked attempt are excluded. |
| Median open queue age | Median local calendar days from task creation to today for open tasks with a known creation date on active journeys. The displayed queue size includes undated tasks, and the median sample excludes them. |
| Stage breach and bottleneck | Count active journeys with a known stage entry that exceed their local calendar-day target. Show eligible stage counts. Rank stages with breaches by breach count, then active volume. |
| Staff workload | Count current active patient ownership and assigned open work separately. The overdue subset uses open work due before today. The escalation subset uses open escalation tasks. |

Medians are unavailable when their eligible sample is empty. Calendar-day measures are local date differences. Appointment queue status compares complete local timestamps. An outcome from an elapsed visit is required before changing payer; a future booking is released with a dated cancellation record. A completed appointment remains historical when coverage changes. Handoffs can move open work explicitly and log each reassignment.

# Safety & Incident Management

A standalone fictional healthcare operations demonstration. From the repository root, start `python3 -m http.server 3000` and visit <http://localhost:3000/projects/safety-incident-management/>. No build step is required.

Start with the simulated infusion pump alarm. Review the existing investigation, complete the overdue corrective action with fictional evidence, and close the incident. Alternatively, file a near miss and assign a preventive action. Resolution requires nonblank findings, a root cause, a resolution summary, and at least one action. Every assigned action must be completed with evidence. Revising an investigation preserves its previous and updated findings, root cause and department in the timestamped revision history. Older saved records retain their existing history. If an open incident contains a completed action without evidence, record the missing evidence before attempting closure.

Equipment, inspections, cleaning and eyewash, environmental readings, and training use recurring registers. Each record stores a result, a completed date, and the next due date. For a recurring item, older entries remain in history and only the current entry has a due status. SOPs retain text and acknowledgment history per version.

Days since last incident are measured by local calendar date and exclude near misses. With no incidents the metric displays Unavailable. This demo is single-operator and local to one browser. Training and SOP acknowledgments use fictional department identities. Registers use manual due dates and do not send notifications.

Run the model checks with `node projects/safety-incident-management/model.test.mjs`.

Run Chromium, Firefox, and WebKit checks at 320, 390, 768, and 1440 CSS pixels with `npx playwright test --config projects/safety-incident-management/playwright.config.cjs` after installing the existing repository test dependencies and the three Playwright browsers. Set `CARE_DEMO_CHROMIUM` to use a system Chromium binary.

## Review checklist

- From Workspace, report a fictional near miss. Confirm the record directs you to investigation, assignment, evidence, and resolution in order. Revise an investigation, reload, and compare the timestamped previous and updated findings, cause, and department.
- Select Start walkthrough near the top of Workspace from a clean browser. Review the editable fictional examples at each step and return to Workspace. Confirm the near miss moves from open to resolved. Compare Reports counts to the open work and record history.
- Review overdue and scheduled entries, log a recurring check, and publish and acknowledge a simulated SOP version. Confirm earlier entries and acknowledgments remain visible.
- On Android, try portrait and landscape, light and dark themes, larger system text, TalkBack, keyboard focus, dialog dismissal, reload, and Reset Demo. Time-sensitive labels refresh on calendar rollover and tab return without rebuilding the view.

Reports trends count incidents and near misses by occurrence date in two consecutive 30-day periods. The current period includes today and the previous 29 local dates. The previous period covers days 30 through 59 ago. These are counts from fictional records.

## Release and rollback

Keep PR #50 a draft until approval. After approval verify CI against current main, record the current Pages deployment and merge SHA, and verify the Projects card, both Safety links, walkthrough completion, and unaffected portfolio entries once Pages deploys. If a release needs rollback, open a narrow revert PR from current main and obtain approval before merging it. Use `git revert -m 1 <merge-sha>` for a merge commit, preserve other project cards, and verify the Pages rebuild. The revert leaves browser-local data in place.

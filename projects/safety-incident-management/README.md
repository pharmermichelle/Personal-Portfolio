# Safety & Incident Management

A standalone fictional healthcare operations demonstration. From the repository root, start `python3 -m http.server 3000` and visit <http://localhost:3000/projects/safety-incident-management/>. No build step is required.

Start with the simulated infusion pump alarm. Review the existing investigation, complete the overdue corrective action with fictional evidence, and close the incident. Alternatively, file a near miss and assign a preventive action. Resolution requires nonblank findings, a root cause, a resolution summary, and at least one action. Every assigned action must be completed with evidence. Revising an investigation preserves its previous and updated findings, root cause and department in the timestamped revision history. Older saved records retain their existing history. If an open incident contains a completed action without evidence, record the missing evidence before attempting closure.

Equipment, inspections, cleaning and eyewash, environmental readings, and training use recurring registers. Each record stores a result, a completed date, and the next due date. For a recurring item, older entries remain in history and only the current entry has a due status. SOPs retain text and acknowledgment history per version.

Days since last incident are measured by local calendar date and exclude near misses. With no incidents the metric is blank. This demo is single-operator and local to one browser. Training and SOP acknowledgments use fictional department identities. Registers use manual due dates and do not send notifications.

Run the model checks with `node projects/safety-incident-management/model.test.mjs`.

Run desktop and narrow Chromium checks with `npx playwright test --config projects/safety-incident-management/playwright.config.cjs` after installing the existing repository test dependencies and Playwright Chromium. Set `CARE_DEMO_CHROMIUM` to use a system Chromium binary.

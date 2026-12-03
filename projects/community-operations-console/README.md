# Community Operations Console

A standalone portfolio demo for member support and community operations. All records and communications are fictional.

From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1` and open <http://localhost:3000/projects/community-operations-console/>.

- **Workspace** shows daily metrics and prioritized records. **Start walkthrough** follows a sample ticket through reply, escalation, incident verification, and ticket resolution. The **Demo library** contains the moderation and quality scenarios. Existing `?guide=1`, `?guide=moderation`, and `?guide=quality` links still work.
- **Inbox** contains ticket queues, ownership transfers, and help articles. The Assigned to me filter uses Avery Chen, the simulated desk operator.
- **Community** groups moderation, incidents, events, and announcements. Events link to their existing ticket and incident records. Announcements are the updates recorded on incidents.
- **Reports** contains service measures, team workload, and quality and coaching. Operational trends shows current bottlenecks from the saved records. Historical comparison requires snapshots the demo does not collect.

The app uses native JavaScript modules and the existing browser-local storage key. Phase 1 saves upgrade in place, and Phase 2 records load as saved. **Reset Demo** recreates the starting cases and dates. Resolved today counts tickets and incidents closed on the browser’s local calendar date. Need a response counts unresolved tickets without a member-facing reply. Response targets use the current priority, with two hours for high priority and eight for routine.

Incident verification and ticket resolution are separate actions. Serious moderation decisions and hide actions require independent review. The demo supports one appeal per finalized moderation report. The current owner remains responsible until the receiving operator accepts a transfer. Published article revisions preserve earlier versions and the references recorded on replies. Quality reviews attach to an individual ticket resolution.

## Tests

- Model suite: `node --test projects/community-operations-console/model.test.mjs`
- Browser suite: `npx playwright test --config projects/community-operations-console/playwright.config.cjs`
- Full browser matrix: install Chromium, Firefox, and WebKit with their host dependencies and set `COMMUNITY_EXTRA_BROWSERS=1` on the browser-suite command. The matrix covers 320, 390, 768 and 1440 CSS pixels. Use `COMMUNITY_DEMO_CHROMIUM` to select an installed Chromium binary.

The [redesign review](./redesign-review.md) lists the navigation mapping and manual acceptance checks. The portfolio case study is at [case-study.html](./case-study.html).

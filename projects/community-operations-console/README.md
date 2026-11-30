# Community Operations Console

A standalone portfolio demo for member support and incident coordination. All records and communications are fictional.

From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1` and open <http://localhost:3000/projects/community-operations-console/>. Choose **Start guided demo** or use **Launch Demo** on the Professional Projects page to enter the sample case directly.

The guide follows a member report about missing workshop check-in confirmations. Record the first reply, escalate and link related tickets, record a community advisory, document recovery, and resolve the incident with verification and a final update. Incident resolution leaves each linked support ticket available for its individual member follow-up.

The app uses native JavaScript modules and local storage. **Reset Demo** recreates the sample records and dates. Dashboard measures use elapsed time and all saved fictional activity. Response targets use the current priority, with two hours for high priority and eight for routine. All dates display in the browser's local time. Due counts refresh while the relevant screen is visible.

Run the model tests with `node projects/community-operations-console/model.test.mjs`. With the existing repository Playwright dependency and Chromium installed, run `npx playwright test --config projects/community-operations-console/playwright.config.cjs`. Set `COMMUNITY_DEMO_CHROMIUM` to use a system Chromium binary.

## Phase 2

The overview starts the original incident guide plus separate moderation and service-quality guides. Direct links use `?guide=moderation` and `?guide=quality`. The case study lives at `case-study.html`.

Moderation history distinguishes a proposed disposition, independent review, and the effective outcome of an appeal. A hide action or serious report requires second review. The demo supports one appeal per finalized report. Handoffs transfer ownership only on acceptance by the selected receiver. Pending and overdue entries are available from the overview. Article publications preserve version snapshots and ticket references. Quality reviews attach to a resolution; coaching follow-ups include evidence.

Phase 1 saves are upgraded in the same browser-local store. Visible due indicators refresh every 15 seconds and when the tab becomes visible. Operator switching and all outward actions are simulated.

To run the optional browser engines locally, install Playwright Firefox and WebKit with their host dependencies, then set `COMMUNITY_EXTRA_BROWSERS=1` and select `--project firefox` or `--project webkit`. The scoped pull request workflow runs both engines on Linux.

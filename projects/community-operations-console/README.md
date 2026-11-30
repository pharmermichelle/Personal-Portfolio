# Community Operations Console

A standalone portfolio demo for member support and incident coordination. All records and communications are fictional.

From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1` and open <http://localhost:3000/projects/community-operations-console/>. Choose **Start guided demo** or use **Launch Demo** on the Professional Projects page to enter the sample case directly.

The guide follows a member report about missing workshop check-in confirmations. Record the first reply, escalate and link related tickets, record a community advisory, document recovery, and resolve the incident with verification and a final update. Incident resolution leaves each linked support ticket available for its individual member follow-up.

The app uses native JavaScript modules and local storage. **Reset Demo** recreates the sample records and dates. Dashboard measures use elapsed time and all saved fictional activity. Response targets use the current priority, with two hours for high priority and eight for routine. All dates display in the browser's local time. Due counts refresh when the relevant screen is rendered.

Run the model tests with `node projects/community-operations-console/model.test.mjs`. With the existing repository Playwright dependency and Chromium installed, run `npx playwright test --config projects/community-operations-console/playwright.config.cjs`. Set `COMMUNITY_DEMO_CHROMIUM` to use a system Chromium binary.

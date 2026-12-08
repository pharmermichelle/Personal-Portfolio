# Three flagship applications: usability audit — 2026-12-08

## Scope and evidence

Source inspection of the current `main` HTML/CSS for Patient Care Journey, Community Operations Console, and Safety & Incident Management, plus their case-study pages. This is a **static/source audit**, not an interactive browser, screen-reader, or physical-device test. Do not interpret the findings as a pass on live functionality or deployed assets. The reviewer walkthroughs from PRs #106–#108 are present in main.

## Source-level findings

| Application | Confirmed source evidence | Risk / test needed |
| --- | --- | --- |
| Patient Care Journey | Responsive breakpoints at 68rem, 51rem, and 42rem; visible focus styling; 2.75rem minimum form field height; skip link, labeled workspace nav, synthetic-data notice and feedback status. | Verify sidebar/nav and dense work queues at 320/390px, 200% zoom, keyboard dialog handling, and complete referral-to-closure flow. |
| Community Operations Console | Responsive breakpoints including 25rem and 47.99rem; focus-visible styling; skip link, workspace nav, synthetic-data footer and dialog. | Verify mobile ticket-detail switching, horizontal overflow in queues, status announcements, touch targets for sidebar controls, and escalation/moderation flows. |
| Safety & Incident Management | 480px responsive rules; focus-visible outline; skip link, named workspace nav, demo notice and status element. | Verify compact header and long form/dialog layouts at 320px, zoom, incident-to-CAPA closure, and keyboard-only navigation. |
| All three case studies | Viewport metadata, semantic main/article, named navigation, visible case-study links and new five-minute ordered walkthroughs; focus-visible styles. | Validate link destinations and guided states in real browsers; verify long ordered-list text wraps without horizontal scrolling, at 320px and 200% zoom. |

### Cross-project observation

No `prefers-reduced-motion` media rule was found in the inspected application or case-study stylesheets. This alone **does not establish an accessibility defect**: first check whether the UI contains nonessential transitions or animations and whether a reduced-motion override is needed.

## Browser QA matrix (not yet run)

For each application and case study, run Chromium, Firefox and WebKit at 320, 390, 768 and 1440 CSS pixels, in light and dark modes. Record:
- Page load, console errors, missing assets and no horizontal page overflow.
- Keyboard-only navigation, skip link, focus visibility and dialog focus/escape behavior.
- 200% zoom, legible text, accessible names and live-status announcements.
- Touch hit areas and no obstructed fixed/sticky controls.
- Guided walkthrough link and end-to-end fictional workflow, including reset and reload.
- No real personal information sent; synthetic-only disclosures remain visible.

Do not mark a row passed without a browser/device, commit SHA, observed outcome and evidence. Add real assistive-technology testing and physical Android/iOS checks separately.

## Suggested implementation order

1. Run automated browser screenshots and keyboard/overflow smoke tests; capture failures.
2. Fix any high-severity mobile or keyboard blockers in separate focused PRs.
3. Verify walkthrough claims against actual guided-demo actions and correct any mismatches.
4. Run manual accessibility and physical-device checks, then publish a dated acceptance summary.

No production or workflow code was changed by this audit document.

## Follow-up verification — 2026-12-08

The original matrix above records the state when this audit was drafted. Subsequent work completed:

- PR #110 merged responsive case-study browser checks at 320, 390, 768 and 1440 CSS pixels, including a 200% text-size overflow assertion; Chromium, Firefox and WebKit CI passed. These are automated checks, not physical-device or assistive-technology testing.
- PR #111 merged axe-core WCAG 2 A/AA and 2.1 A/AA automated checks for Community Operations Console and its case study; Chromium accessibility and workflow checks plus Firefox and WebKit regressions passed. The other two flagship suites already included axe scans.
- PRs #112 and #113 merged a public-site smoke workflow. PR #113's validation run 48090354634 passed both the walkthrough-readiness check and the eight-page public HTML smoke check. The workflow now supports push, pull-request, manual, and scheduled execution.

**Still unverified:** hands-on Android/iOS touch usability, manual screen-reader traversal and announcements, complete keyboard focus order and modal focus management across all states, and post-merge production smoke status for every future release. Automated axe scans cannot substitute for those tests.

Evidence: https://github.com/pharmermichelle/Personal-Portfolio/pull/110 ; https://github.com/pharmermichelle/Personal-Portfolio/pull/111 ; https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48090354634 .

# Hosted performance and account verification

Run this checklist after the owner approves a specific release and its
verification scope. Record the deployed commit, UTC window, browser,
physical device model, operating system, connection type and redacted evidence.
Keep lab and field observations distinguishable.

## Before release

- Run the two Chromium CI profiles, review startup transfer and gameplay reports,
  and record any exceptions in the game issue. Run the local authenticated
  regression cases and the current database fixture on an isolated environment.
- Use the loopback preview for synthetic sign-in, profile reads, account
  switching, cloud-save conflict resolution and test ads.
- On each physical QA device, configure network-level blocking for ad and
  analytics hosts before opening any hosted app page. Verify the blocking on a
  local fixture. Keep real ad requests and telemetry outside automated tests.
- Confirm the hosted origin and expected release digest through read-only
  deployment records before opening the site.

## Physical device review

- With ad and analytics requests blocked, compare guest navigation plus two
  representative game sessions on a low-end Android device and a mid-range
  device. Capture cold and warm starts, slow-network LCP, touch response,
  foreground jank, memory trends and background/resume. Record whether a
  reading uses on-device browser tracing or field data.
- Use a hosted staging or QA environment with designated synthetic accounts and
  test email for login, refresh, logout, account separation, OAuth callback,
  XP and save transitions. Keep write tests on isolated data. A production
  account verification needs separate explicit permission and approved
  accounts because the app can write presence or progress automatically.
- Confirm that the hosting headers match the approved policy. Versioned public
  files can use long cache lifetimes. Keep HTML revalidatable and keep
  account responses outside shared caches.

## Analytics and advertising

- Use ordinary consented traffic already present in approved analytics
  dashboards to observe the release window. Use a test property or local
  event logger to confirm synthetic event names and consent behavior.
- Confirm ad placement, space reservation, reward behavior and failure UI using
  inert test inventory on an isolated copy. Review production delivery through
  existing read-only AdSense reporting and policy status. Do not visit pages
  with live ads enabled to generate test impressions, and do not click live
  ads. Record delayed reporting or insufficient traffic as inconclusive.
- Stop and raise unexpected auth redirects, cross-account state, reproducible
  input failures or large regressions to the release owner. Use a revert PR
  for the affected package after approval. Preserve production data and
  migration history.

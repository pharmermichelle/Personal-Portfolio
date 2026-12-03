# Mobile performance testing

Run the catalog benchmark from a checkout with `npm ci` and Playwright Chromium installed.

```sh
RETRO_PERF_PROFILE=low node tools/performance/arcade.cjs arcade-low.json
RETRO_PERF_PROFILE=mid node tools/performance/arcade.cjs arcade-mid.json
node tools/performance/compare.cjs baseline.json candidate.json
```

Use `RETRO_PERF_ROOT` to serve another checkout, `RETRO_PERF_FILTER` to select titles by comma-separated substrings, and `RETRO_TEST_CHROMIUM` to use an installed Chromium. Keep browser version, hardware and profile constant for comparisons. Repeat navigation at least three times when interpreting timing changes. The default server is bound to loopback.

| Profile | Viewport | Device scale | CPU slowdown | Network |
| --- | --- | --- | --- | --- |
| Low | 360 × 800 | 2 | 6× | 1.28 Mbps down, 0.6 Mbps up, 180 ms latency |
| Mid | 390 × 844 | 2 | 4× | 4 Mbps down, 1 Mbps up, 100 ms latency |

The script discovers titles from the rendered catalog. Each route gets a fresh browser context for its cold visit, followed by a second navigation in that context. Cache behavior reflects the local server headers. Transfer counts completed first-party responses including HTTP overhead, with unfinished requests listed separately. Script duration and JS heap are Chromium renderer measurements. The frame sample measures idle requestAnimationFrame cadence. Capture a separate trace with real input for gameplay FPS and native or GPU memory. A missing playable mark means readiness was uninstrumented.

All outbound services are blocked during measurements. Catalog discovery uses a local Supabase mock. Use the established browser fixtures to verify authentication flows against a mock or an isolated service. Compare blocked and local-fixture runs to size external dependencies and evaluate startup coupling. Real production timings require authorized field data. Keep analytics asynchronous, leave authentication and progression contracts intact, and preserve approved advertising slots and placement. Keep public static assets versioned and exclude account-specific responses from shared caches. Never generate live ad traffic in automation.

The comparison script flags removed routes and completed baselines that time out on the candidate. New routes need a complete startup, a playable mark, and a transfer of at most 1 MB. A cold budget regression is more than 10% and more than 50 KB above the baseline. Review timing, layout and error details in the raw results before release.

## Per-game budgets and gameplay samples

Each catalog route has its own low and mid values in
[`tools/performance/budgets.json`](../../tools/performance/budgets.json).
The initial transfer thresholds allow headroom against the pre-release
catalog snapshots, including old artwork that is still present on some base
branches. Tighten an entry when the corresponding optimization lands.
A new route requires a budget and an accessible first-action selector.
Startup CI gates cold and warm bytes when the observations have completed.
LCP, layout stability and heap use are diagnostic. Review them alongside
device accessibility and relevant runtime traces before accepting a PR.

```sh
RETRO_PERF_PROFILE=low node tools/performance/runtime.cjs arcade-runtime.json
node tools/performance/check-budgets.cjs arcade-runtime.json
RETRO_PERF_PROFILE=low RETRO_PERF_SECONDS=60 RETRO_PERF_INSTRUMENT=1 \
  RETRO_PERF_FILTER='Ferret Life,Coastline Cruiser' \
  RETRO_PERF_SWITCH_CYCLES=3 node tools/performance/runtime.cjs extended.json
```

The default sample starts at the first control attempt and observes eight
seconds with additional actions where the game has a safe repeat target.
The two declared desktop-only titles use keyboard or mouse input at the
tested viewport. Timing includes browser scheduling and synthetic input.
The long-task observer uses Chromium's 50 ms threshold. The frame intervals
are requestAnimationFrame callbacks and do not measure GPU presentation or
physical touch latency. Input latency is the time from a trusted event to
the next callback. The CI logs warn about incomplete probes and publish
the raw JSON. Re-run any incomplete or noisy title before using the
observation in a release decision.

Heap, DOM nodes, document count and listeners come from Chromium CDP. Returning
to the hub and forcing GC provides a comparison point for navigation cleanup.
It excludes native media and GPU memory. The optional instrumentation counts
pending function timers and selected 2D canvas calls. It adds overhead, so
compare only runs with identical instrumentation. The optional switch test
plays three representative titles in the same tab and returns to the hub
after each visit. Use a physical device and renderer trace to verify
sustained playback and graphics behavior on a release candidate.

See the [hosted verification checklist](hosted-performance.md) for the approval-gated physical-device and field checks.

For a targeted steady-state comparison, set `RETRO_PERF_SETTLED=1` to wait for the page load milestone before starting the gameplay observation. Compare only samples with identical settings.

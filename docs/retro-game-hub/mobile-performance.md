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

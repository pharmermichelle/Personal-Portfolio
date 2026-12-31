# Retro Learning Lab v1.14.0 • independent review request

**Pending independent review.** PR #236 at 97691a595b337795238ce9741dcf75a56b401d35 only. Discovery Room is excluded. Review privately with a synthetic profile. Never load real credentials or contact production.

## Reproduce

1. Check the supplied source snapshot against the commit in pharmermichelle/Personal-Portfolio. From a clean checkout of that SHA run `npm ci` and `npx playwright install chromium`. In the supplied snapshot the same commands install the locked test dependencies.
2. From the checkout root serve `python3 -m http.server 4177 --bind 127.0.0.1`. Open http://127.0.0.1:4177/gamehub/learning/ in a fresh browser profile.
3. In another terminal run `CI=1 node tests/learning-security.cjs`, then repeat with learning.cjs and learning-expansion.cjs. CI=1 selects Playwright Chromium. Review test fixtures before execution. The expansion test runs the downloaded fixed Python program with python3.
4. Compare observations to the supplied automated evidence. Record changes in browser, OS, runtime, or code. Use a separate review record for any other SHA.

## Trust boundaries and required checks

- [ ] Read index.html, lab.js and catalog.js. Confirm only local resources load. Check that no ad, analytics, auth or reward client initializes. Observe storage before play, after practice and after a reload. Only settings and completion flags should persist under retro.learning.v1.
- [ ] Trace editor.js and design.js from input through allowlists, parsing, preview and export. Confirm opaque sandbox, restrictive document policy, no scripts, form submission, navigation out of the frame, remote assets or access to parent DOM, cookies, tokens or storage. Inspect both introductory and final editors.
- [ ] Inspect script.js, games.js, program.js, detective.js and workshop.js. Check that typed text is never evaluated. Downloaded JavaScript runs outside the sandbox and must contain only reviewed code. Inspect files before opening offline.
- [ ] Inspect python.js and python-worker.js. The same-origin worker has ambient privileges. Verify only bounded numeric parameters or fixed lesson indices select programs. Check runtime provenance and hashes in the guide. Review JS bridge reachability, imports and network activity independently.
- [ ] Confirm Stop, restart and route change cancel active work. Check stale replies, repeated preview replacement, the 12-second watchdog and recovery. The test stall uses a fixture. The 256 KiB cap is the Python heap only. Review WebAssembly and browser memory separately.
- [ ] Record every exception, severity, evidence, reproducibility and recommended disposition. Escalate any unexpected network, privilege, execution or persistence before release.

Reviewer / affiliation ______  Date ______  Environment ______  SHA ______

Findings and evidence ______  Retest ______  Decision and scope ______

No signature or approval has been supplied. Release authorization remains separate.

# Retro Learning Lab • GH-196

Use /gamehub/learning/ with stable hash links. The Lab uses the Hub catalog fields in a separate collection so rotation, rewards, accounts, analytics and ad scripts never load. Update retro-game-hub.html then run node tools/gamehub/build.cjs for Hub navigation. Keep the Lab itself static.

## Delivery order and acceptance

- GH-197 **Foundation** — Integrate four rooms, accessible navigation and catalog, guided lessons, practice, hints, feedback, local restoration and completion records for future certificates.
- GH-198 **After School Arcade** — Test spaceship typing progression, mining with exact fractions and decimals, then spelling, vocabulary and scrambles.
- GH-199 **Computer Lab** — Build Homepage Hero and Style Studio with restricted live editors and downloadable projects. Test Robot Logic sequences, loops and conditions.
- GH-200 **Applied arcade** — Verify Geometry Quest measurements and symmetry, Cash Register Rush integer cents and discounts, and Science Lab ’99 simulations across four domains.
- GH-201 **Advanced lab** — Build Script Arcade, Python Playground and Debug Detective. Evaluate local WASM. Require bounded isolated execution with stop/reset, no network, app or storage access.
- GH-202 **Trail Through Time** — Order historical events using dated primary sources. Verify chronology and context.
- GH-203 **Globe Trotter** — Navigate maps using coordinates and scale. Check labels and keyboard navigation.
- GH-204 **Ecosystem Explorer** — Model food web changes. Explain assumptions and verify energy transfer.
- GH-205 **Circuit City** — Build virtual low-voltage circuits. Test open and closed paths.
- GH-206 **Grammar Galaxy** — Repair sentences in context. Accept valid variants and explain agreement.
- GH-207 **Memory Museum** — Curate exhibits using spaced recall. Test untimed, nonvisual recall.

1. Save only settings and boolean completion flags per lesson on this device. Practice never advances a checkpoint. A completed set can later feed a printable certificate without collecting names.
2. Guide home row to words and sentences, whole numbers to rational quantities and spelling to independent vocabulary recall.
3. Build a keepsake page with headings, lists and emphasis. Style it with type, color, grid and motion. Program a rover to reach a beacon using repeat and conditional commands.
4. Include shape classification, angles, reflection, area, perimeter and volume. Teach discount before change. Simulate ecosystems, anatomy, matter and orbits without physical experiment instructions.
5. Build a playable JS game from variables to events. Use Python arithmetic, choices and loops for an adventure. Repair HTML, CSS, JS and logic defects. Evaluate self-hosted Pyodide versus a smaller WASM interpreter. Disable bridges, package loading and ambient authority. Require enforceable memory and instruction caps, interrupt and teardown before accepting arbitrary programs. Never evaluate learner text in the host. Test network, credentials, navigation, storage and exhaustion attempts before release.
6. Schedule discovery only after the above twelve pass.

For every game test guided and independent play, wrong answers, practice, keyboard, phone and tablet widths, reduced motion, reload, blocked storage and both mobile performance profiles. Require owner review before release.

## Separate proposal • inactive

Consider a First Flight achievement for a completed typing mission, a pixel lab coat for finishing three different subjects and a one-time 10 XP per verified lesson with no repeat or speed incentives. Local records are untrusted. Require separate privacy, eligibility and server review first.

## Implementation and review boundaries

This candidate has three lessons per game. Choose a level to replay a skill or skip ahead. A reload opens the first unfinished lesson. Completed sets reopen at level one. Settings and boolean lesson flags use the retro.learning.v1 local storage key. Text, unfinished rounds and code are never saved. On shared equipment, clearing site data also clears these flags. No certificate issuance is enabled.

The catalog imports the selected module on demand. For another lesson set, add an entry with a unique fragment and a static import callback, then register its matching ID, lesson array and play function. Keep practice and completion logic in lab.js. Cancel active timers and workers when the provided signal aborts.

### Execution boundaries

- HTML accepts six attribute-free elements and at most six nested levels. CSS rebuilds rules from a property and value allowlist. Both are capped at 3,000 characters. Previews use an empty sandbox, no referrer and a second restrictive content policy. Stop clears the preview and pending update. Export uses the same document.
- Script Arcade interprets a fixed JavaScript scoring function as bounded integer operations. Debug Detective compares repairs with model answers. These lessons teach a narrow syntax and may reject other valid solutions. They do not run general JavaScript.
- Python Playground parses three exercise forms and sends only two single digits, a lesson index and an operator to a disposable worker. The worker regenerates Python from constants and validated integers. It runs up to nine iterations with a 256 KiB Python heap and a 12-second wall clock limit. Browser runtime overhead is additional. Stop, reset and navigation terminate the worker. The worker itself has browser capabilities. Never pass arbitrary learner source or import names to it.
- The local MicroPython pair comes from @micropython/micropython-webassembly-pyscript 1.29.0-6, with the MIT notice under runtime/. Only Run Python loads it. This avoids the larger package ecosystem of Pyodide. Recheck bridge and resource isolation before expanding the grammar. The JavaScript and Python downloads are trusted equivalents of the final solutions.
- SHA-256 for micropython.mjs is 26cc7a99064a16518ab9a695e848efb248bfce504aee56ae73b2af35f3dcbf8b. SHA-256 for micropython.wasm is d5913c9327072e71d3e7a2e9384ea326f7d784bcc2f50a01b602c52bd2bdcafd.

### Local acceptance

Serve the repository with python3 -m http.server 4177 --bind 127.0.0.1 in one terminal. With npm ci installed, run node tests/learning.cjs in another. Set RETRO_TEST_CHROMIUM to the Chromium executable if needed. Run node tools/gamehub/build.cjs --check to verify the generated Hub link.

For each of low and mid, use the existing performance procedures with RETRO_PERF_LEARNING=1. The startup runner checks cold and warm navigation. The runtime runner edits a code field, presses a key or taps a control. Python startup after pressing Run is covered separately by the gameplay suite. Keep raw reports outside the served tree.

Before publishing, review the editor memory samples, test with real touch keyboards and assistive technology, and obtain independent security and content review. Keep public rollout and all account integrations on hold.

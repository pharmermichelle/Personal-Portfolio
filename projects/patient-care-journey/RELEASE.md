# Healthcare portfolio release

GitHub Pages is configured to build the root of `main` into `https://michellew.io/`. A merge to `main` starts publication. Obtain explicit approval for both the merges and their automatic Pages publication before changing PR state for release.

## Preflight

- Confirm the owner approved the exact PR heads and the sequence. Check the dedicated care and safety workflow results at those heads and resolve any required checks or review blocks. The existing arcade workflow is path-filtered.
- Compare each PR with its current base. Expect only the healthcare workflow files, the two healthcare project directories, and the two additive project-card edits. No arcade, shared runtime, dependency manifest, migration, ad, or Pages settings files are part of this release.
- Record the current `main` SHA and the current successful Pages build. Check the Professional filter and existing project cards before release. Use fictional values for every smoke test.

## Release order

1. Open draft PR **#45** for review, then merge it with a **merge commit** after approval and passing checks. Its head must remain in `main` ancestry for the stacked PR. Wait for Pages to serve the correct snapshot, then test the Patient Care case study, guide, Dashboard, Reset Demo, and the Professional filter.
2. Retarget **#51** from `codex/patient-care-journey-phase-1` to `main`. Keep the Phase 1 branch until this is done. Verify the new comparison contains only Phase 2 changes, rerun or verify current checks against the new base, and confirm GitHub reports no conflicts. Merge after approval. Wait for Pages and verify Performance, one exception workflow, and the unchanged Phase 1 entry points. If #45 was squash-merged, rebuild the stack on the new `main` using only Phase 2 commits before retargeting.
3. **#50** is independent and targets `main`. Merge it after the care stack for a single review sequence. Recheck the portfolio card file against the latest `main` before merge. After Pages builds, verify both cards, their links, the Safety guided near miss, and Reset Demo.

Use the exact hosted paths below only after authorization and a successful Pages build.

- `/projects.html`
- `/projects/patient-care-journey/?guide=1`
- `/projects/patient-care-journey/case-study.html`
- `/projects/safety-incident-management/?guide=1`
- `/projects/safety-incident-management/case-study.html`

## Rollback

Record each merge SHA as it happens. If a release breaks, prepare a narrowly scoped revert PR on current `main` and obtain approval before merging the revert. For a two-parent merge commit use `git revert -m 1 <merge-sha>`. For a squash commit use `git revert <squash-sha>`. Revert #51 before #45 when withdrawing the care stack. Revert #50 independently. Inspect `projects.html` for conflicts and keep the other project's card and all existing cards.

Wait for the Pages build from the revert and retest the remaining links. A code rollback leaves browser-local edits on that device. Reset Demo restores a sample dataset and requires the user's choice. Preserve Git history and avoid resetting `main`, changing DNS, disabling Pages, or editing the arcade to recover this release.

## Physical Android review before release

Use the provided offline HTML review files or the static review bundle. Android browsers vary in whether a file manager can open an HTML attachment with JavaScript. A USB loopback preview uses a normal Chrome URL and keeps the server off the network.

1. Download and extract the review bundle on a trusted computer with Android platform-tools installed. Enable USB debugging temporarily on the Android device, connect by USB, and approve the computer on the device. Confirm that `adb devices` shows the intended device.
2. From the extracted folder that contains `index.html`, run `python3 -m http.server 8765 --bind 127.0.0.1`.
3. On the computer run `adb reverse tcp:8765 tcp:8765`. Open `http://127.0.0.1:8765/` in Chrome on Android. The index offers both demos and their case studies, including a separate Phase 2 build.
4. After review run `adb reverse --remove tcp:8765`, stop the server, and disable USB debugging if you enabled it for this review.

The archive contains only static review files. Serve the extracted bundle folder so the browser cannot browse your repository or development credentials. The owner-only Cloud HTTP preview port currently has no browser URL.

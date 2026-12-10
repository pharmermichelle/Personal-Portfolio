# Independent gameplay QA evidence — December 10, 2026

Branch: `qa/gameplay-audit-20261210`, created from main `fcb3cdde6785182481947c51b3705126d4b5dd26`. Separate from integration PRs #126/#146/#147/#148. This document is an **initial source-level audit**, not a claim of gameplay execution or physical-device QA.

## Baseline and source evidence
- Open-PR search at session start returned 38 open PR entries; do not assume all are independent candidates. Integration branch owners must resolve their own PRs.
- The December 9 master tracker records 33 active games: 14 Retro Classics modes plus 19 standalone games; Choose Your Adventure is Projects-only. Historical `game-matrix.md` includes older 34-game information; use the dated tracker as the current catalog reference.
- `minigame/retro-classics/index.html` exists on main (97,545 UTF-8 characters). `tests/browser/arcade.spec.js` exists (7,544 characters). Presence does not establish complete 14-mode terminal gameplay coverage.
- `minigame/survive-2026/index.html` exists on main (8,914 characters). Source inspection confirms: viewport meta, canvas, touch/mouse drag instructions, visible start/help/replay buttons, a help overlay and color guide, wardrobe, score/hearts/time HUD, a responsive ad area after gameplay. These are **implemented UI elements**, not verified functioning behavior.
- `minigame/pound_cake/index.html` exists on main (8,565 characters); do not change it while #147 and #120 integration is active.
- Survive 2026's start/help/game-over overlay content is in the DOM. Audit still needs actual keyboard focus management, mobile safe-area/scroll, pointer capture, restart reset, timing, audio and gameplay behavior; these cannot be certified from HTML alone.
- Historical matrix noted a Survive 2026 catalog thumbnail metadata path with no tracked image, but current icon tile renderer does not read it. Confirm on current main before raising a bug.

## Prioritized independent QA queue
1. **Survive 2026** — low existing XP/save evidence, no conflicting XP PR: desktop and 320/390px mobile start, drag controls, health, game-over/restart, help reopen, focus, scroll, performance, sound. Review `main.js` and `style.css` before changes.
2. **Community Garden** — verify goal completion/replay, input modes, persistence, tutorial and performance. Avoid overlapping device-history hooks in #146.
3. **Revive Nature** — verify ecosystem state persistence and first-play tour; mobile touch and progress.
4. **Coastline Cruiser** — device score/replay, mobile steering and safe-area layout.
5. **Wizard's Mana Forge** — victory, score, tutorial, pointer/keyboard, restart and art/audio.
6. **Retro Classics** — audit each of 14 modes, focusing missing full terminal/replay coverage; avoid changing XP contracts.
7. Continue all remaining standalone games, with game-specific reproducible evidence. Keep Whack/Inbox/Cake gameplay-only and avoid their active proof/XP branches.

## QA evidence rubric per title
Record URL, source SHA, viewport/device, test environment, actual launch, full win/loss/replay, touch/keyboard, accessibility focus, sound/mute, tutorial reopen, score units, local state/reload, cloud restore (authenticated), XP receipt and UTC rule (authenticated), art/performance, console errors, bug reproduction, test ID, commit, Jira ticket. Status values: `verified`, `implemented-unverified`, `not-implemented`, `unknown`. Distinguish emulator from physical device.

## Coordination and release guardrails
This QA branch should change game-specific UI, tests and QA evidence only. Do not edit shared integration files or the master tracker simultaneously with Session 1. Submit findings for reconciliation through Jira and a draft PR. No production SQL, XP rule changes, merges, publication, paid resources or weakening test thresholds without authorization.

## Current outcome
Source-level inventory started; **0 new real gameplay runs**, **0 new physical-device passes**, **0 bugs proven fixed**. Next task is to execute focused Survive 2026 tests and produce reproducible evidence before editing gameplay.

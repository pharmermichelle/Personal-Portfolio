# Retro Game Hub — Executive Handoff (2026-12-16)

## Source of truth
Repository: pharmermichelle/Personal-Portfolio. Production: https://michellew.io. Jira project: GH. This document is a planning/status handoff, not approval to merge or deploy.

## Live baseline (per prior Codex release report)
- 37 games live.
- Avatar Wardrobe v2.0 shipped in PR #196.
- Achievements & Player Progression v1.3 shipped in PR #197: 159 cataloged, 64 supported, 95 unsupported.
- Trophy Room includes completion, recent unlocks, next milestone, filters and cosmetic references.
- Verification infrastructure PR #193 is draft/undeployed; do not enable production SQL, Edge Functions or credentials without explicit approval.

## Verified pending pull requests (GitHub status checked 2026-12-16)
| PR | Head SHA | Base | Scope | Jira |
| --- | --- | --- | --- | --- |
| #198 | f6fb168330c25e97b8e0a76d03000e745993a758 | main | Aurora Courier 9 free base assets | GH-167 |
| #199 | 611c6126a4fd117cc3f6ed940c955c3a001745b4 | wardrobe/aurora-courier | Deep Sea Adventurer 9 base; 6 upgrades unregistered | GH-168 |
| #201 | 5b31b0b6d4088584c89aba9ecba20d888bd1f737 | wardrobe/deepsea-adventurer | Clockwork Inventor 9 base; 6 upgrades unregistered | GH-169 |
| #202 | f259ad8399875f360651d4c926e6fb4baed0ec72 | wardrobe/clockwork-inventor | Player HQ v3.0 six hash-based views | GH-171 |
| #200 | b46c55744fb92b1cf2c83acdb18c3024873fcf97 | main | Game Discovery & Rewards indicators on 21/37 games | GH-170 |

All five were open, draft, mergeable, unmerged at verification. These are reported implementation states, not live releases.

## Release order and gates
1. Owner reviews Android wardrobe, signed-in gear and account behavior.
2. With explicit approval, release #198, then retarget/recheck #199, then #201, then #202. Verify current exact heads and required CI at each step.
3. #200 is independent; review and approve separately.
4. No automatic merges or deployments. Physical Android and real signed-in acceptance remain outstanding. Authenticated automated tests used isolated fixtures.

## Player HQ v3.0
- #profile: avatar, username, title, XP, lifetime overview, featured crests.
- #studio: avatars, wardrobe, equipment, saved outfits.
- #trophy-room: achievements, titles, progression.
- #game-stats: activity, playtime, saves, verified bests; leaderboard placements unavailable without reliable matching.
- #card-press: cards, exports, sharing.
- #privacy: account preferences, privacy and tutorial.
- Shared hamburger navigation across Hub, leaderboards and profile; legacy links preserved.
- Codex reports 42 targeted browser tests and five hosted checks green; screenshot reference unavailable to Codex.
- Android owner checklist: dashboard density; six-view navigation; mixed outfit save/reload; owned cosmetic; crest/title; card export; privacy persistence; browser history.

## Art studio
- Aurora Courier: 9 variants.
- Deep Sea Adventurer: 9 base + 6 upgrades.
- Clockwork Inventor: 9 base + 6 upgrades.
- Total: 39 completed variants, zero OpenArt credits or money spent per art studio reports.
- Rarity upgrade files are NOT registered or assigned unlock rules.
- Next proposed collection: Enchanted Forest Guardian. Do not spend credits or money.

## Operating rules
- Codex only for implementation, debugging and narrowly necessary tests. ChatGPT handles Jira, documentation and handoff.
- No parallel agents, broad audits, repeated tests without changed code, Vercel previews or paid services.
- Preserve XP, ownership, privacy, Supabase, renderer, game logic unless specifically authorized.
- Don't conflate Jira GH-162 (Solitaire) with project status; use GH-166 through GH-171.
- For next session: prioritize owner Android acceptance and release queue over adding features.

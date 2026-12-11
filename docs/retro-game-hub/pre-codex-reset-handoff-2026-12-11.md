# Pre-Codex reset handoff — December 11, 2026

Status: documentation-only preparation; **no release authorization**. Snapshot checked against GitHub open-PR API and Jira GH-154 on December 11. Recheck heads and CI before acting.

## Verified open-PR inventory
39 open PRs, mostly drafts. Important candidate heads:
- #119 Inbox Hero: `67c79bc4cb6d31528781111abb56a2e4c3112ac1` — draft; prior exact-head 3/3 CI successful.
- #120 Lemon Pound Cake: `eddbd48ec54e4c1166374ae079fa718d2be58e13` — draft; prior exact-head 4/4 CI successful.
- #126 Arcade favorites/recent/spotlight: `6d5c83d1ce12a5f0375ded7cdff310196d1d0264` — owner physical-device and assistive-tech acceptance pending.
- #146 device history: `732df397fcb8feda39e17e85cbb01aff9c62885f` — do not reuse older handoff SHA.
- #147 consolidated XP proof: `7892a034e4ccb491e15b627ec7eecc0311196a90` — prior 7/7 CI; backend release gates remain.
- #149 documentation/handoff: `4492a6147ece329f567e2fa7e5b35b45de8918c1` at start of this update; this document changes its head.
- #153 layout stability: `e1bb3aeeb2dd39cf052505a4641f6aea7beb16f2`.
- #154 Survive 2026 art: `9e07ae4f3ef9da21d8a42c037e8d4f48fa6c2edc`.
- #155 gameplay QA: `bbce5a7dd099a5db05b23616a5947e50badda5cc` — Cornhole and Brick Blitz evidence; low-profile Cornhole CLS still above 0.1 budget; new-head browser/performance checks were pending at last reported check.

## Release gates — GH-154
GH-154 remains In Progress. Latest reviewed Jira comment (Dec 11 07:06 EST) says #117/#120 remain open while historical SQL and fixture coverage is mapped into #147. Green CI **does not** mean production ready. Explicitly outstanding:
1. Named recoverable **production** backup and independently verified restore path (disposable PostgreSQL restore rehearsals are insufficient).
2. Confirm production schema, grants/RPC permissions, unique XP-ledger key, RLS and disabled pending-verifier reward configuration; document migration baseline and rollback.
3. Real-time browser playthrough including full Lemon Pound Cake timed passer and Inbox completion; authenticated and guest ledger receipts, duplicate/idempotent awards, account isolation and restore.
4. Separately obtain owner approval for the **exact production SQL package** before any production mutation.
5. Obtain explicit owner approval of each **exact current head** before merge or publication; re-run checks if head moves.

No paid Supabase preview branch, production SQL, merges or deployments are authorized by this handoff.

## Codex first-pass execution order
1. Refresh open PR heads, base ancestry, conflicts, workflow run IDs and current main; compare against this snapshot.
2. Finish pending #155 exact-head browser/performance checks and investigate Cornhole layout shift; verify full unseeded Brick Blitz campaign without overstating seeded evidence.
3. Finish physical mobile acceptance for #126 and #153: favorites/recent persistence, VoiceOver/TalkBack focus/labels, spotlight rotation, larger text, touch input, and cold CLS.
4. Audit #146/#147 integration ancestry and the individual device-history PRs #129–#145; close only after verified inclusion and explicit decision, not because titles overlap.
5. Reconcile per-game gameplay matrix with verified test evidence; distinguish desktop, emulated touch, physical touch, seeded tests and live signed-in XP.
6. Prepare a **read-only** production backup/restore and schema evidence checklist for owner, plus exact SQL package and rollback proposal. Do not execute SQL.
7. Update Jira and handoff after each evidence-backed milestone. Keep blockers in progress; do not mark completed from green CI alone.

## Source of truth and stale-reference warning
The December 10 executive handoff and game tracker include historical snapshots (#146 and #147 heads have moved). Treat them as evidence history, not current release approval. Refer to release-readiness-2026-12-11.md, score-save-verification-2026-12-11.md, evening-infrastructure-sprint-2026-12-11.md and platform-completion-matrix-2026-12-11.md, then independently verify live heads.

## Owner actions
Provide physical-device accessibility acceptance; choose and verify a recoverable production backup/restore strategy; authorize any exact production SQL package separately; approve specific release SHAs only after gates clear.

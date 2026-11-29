# Arcade progression consistency review

Baseline `7242e9ba`. An isolated Chromium run opened all 34 catalog games, verified successful page loads and shared navigation, and recorded visible instruction and XP language plus the shared progression fields. This was a guest visibility scan. The [XP matrix](xp-replayability.md) and game source provide the per-game award rules and data provenance. Do not treat a text match or its absence as proof that a game awards XP.

| Area | Verified state | Standard for the next integration |
| --- | --- | --- |
| Instructions | Retro Classics share a game-specific rules element. Standalone games use different entry overlays, tutorial controls and in-game help. | Make basic controls and the end condition available before starting plus a way to reopen the instructions. Preserve game-specific mechanics. |
| XP explanations | Generic Classics use the same 2-XP daily completion copy. Simon, Coin and Cornhole have rule-specific explanations. Standalone copy varies with the game and session. Grass Snake explains its lifetime milestones even though a simple guest text scan missed the language. | State what qualifies, the UTC reset when applicable, and the consequence of repeating or missing a milestone. |
| Daily, lifetime and run records | The current shared four-field progression panel mounted on exactly three catalog entries. Simon, Heads or Tails and Backyard Cornhole expose daily best, all-time best, run XP and daily XP. Other pages use several different score or device-best labels. Higher or Lower and Rock Paper Scissors are implemented in held PR #38. | Use explicit account and device labels. Render unavailable account data safely for guests and stale sessions. |
| Confirmed reward display | The account ledger remains authoritative. Game-side reward messages vary between run and lifetime totals. Device bests remain useful for guests and carry no account reward. | Use confirmed server credits, distinguish pending from confirmed, and keep a stable run total after an identical request retry. |

## Next five candidates

These candidates follow Grass Snake and the active Rink Putt proof. Milestones are draft policy until verified against actual gameplay.

| Priority | Game | Existing basis and next gate |
| --- | --- | --- |
| 1 | Memory Match | Eight completed pairs and a reliable local attempt count. Start from a private server-issued board and reveal reducer. Require ownership, transaction-safe turns and retry receipts before adding lower-attempt tiers. |
| 2 | Acorn Ascent | Existing server-validated branch placements. Trial distinct verified branches each UTC day at 3, 6 and 9. Keep first-clear XP and badge paths separate. Persist progress atomically against confirmed proof receipts before paying a tier. |
| 3 | Word Scramble | Existing three-guess rules and five-word completion. Issue the words privately and validate ordered guess or skip actions. Finish with verified solved-word counts and check designed difficulty variation. |
| 4 | Five Dice Challenge | Defined categories and a score calculated from five used categories. Issue rolls on the server, persist holds and rolls, and consume each category once before ranking score bands. |
| 5 | 2048 | Deterministic board movement plus random spawns. Use a server seed and legal move replay, bound the transcript, and verify score and tile milestones. Preserve keyboard and touch controls. |

The Memory Match and Acorn prototypes are independent and inactive. Rink Putt has a first-hole replay fixture and still needs full input parity. Never use local records as proof for XP.

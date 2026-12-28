# Arcade 1.11.1 · Android follow-up

- Survive 2026 supports relative touch dragging. Start below the character, lift and reposition without jumping. Mouse aiming, speed limits and rewards stay unchanged. Larger gear labels sit above the arena.
- Coastline Cruiser replaces the drifting vendor cart with the existing crab sprite. The encounter remains visible and uses the existing movement and collision logic.
- Revive Nature uses softer system lettering with larger small print. Bugged Out adds larger towers, contrasting bases and peach projectile trails.
- Includes the 1.11.0 frontend release with My Closet, Acorn Ascent guidance, keyboard focus in Tic-Tac-Toe, Brick Blitz pause recovery and Survive item illustrations.

No database changes. Existing XP verification and Focus Garden remain separate releases. Roll back by reverting this frontend patch and regenerating clean entries.

On Android, check one short drag and re-grip, gear text and ad clearance in Survive. Check tower and shot visibility in Bugged Out, text in Revive Nature and the right edge of Coastline. No arcade-wide replay required.

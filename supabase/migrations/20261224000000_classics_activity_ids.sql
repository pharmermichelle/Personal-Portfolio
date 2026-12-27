-- Align the activity constraint with record_game_presence (20261125061025).
-- Preserve historical identifiers, including the retired fiction route.
ALTER TABLE public.game_activity
  DROP CONSTRAINT IF EXISTS game_activity_game_id_check,
  ADD CONSTRAINT game_activity_game_id_check CHECK (game_id IN (
    'claws-vs-paws','cut-the-cheese','fallen-grid','revive-nature','rink-putt',
    'hockey-gear-rush','survive-2026','acorn-ascent','bugged-out',
    'coastline-cruiser','lemon-pound-cake','wizards-mana','whack-a-bug',
    'choose-adventure','ferret-life','inbox-hero','community-garden',
    'grass-snake','neon-pong','brick-blitz',
    'heads-or-tails','higher-or-lower','rock-paper-scissors','tic-tac-toe',
    'backyard-cornhole','five-dice-challenge','memory-match','four-in-a-row',
    'simon-says','2048','minesweeper','word-scramble','hangman','reaction-time'
  ));

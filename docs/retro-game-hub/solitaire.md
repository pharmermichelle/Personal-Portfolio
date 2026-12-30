# Klondike Solitaire

Draw one is the default. Use the Draw button to choose a fresh deal in the other mode. Only the top discard is playable. A draw of up to three counts as one move and one Undo step. An empty stock takes a separate tap to recycle.

The last unfinished board is shared by the two Solitaire URLs in the same browser profile. Storage key `retro.solitaire.deal.v1` holds the opening, draw count and moves. A reload reconstructs the board and up to 100 undo steps using the game rules. Clearing site data removes the save. A win or replacing the deal clears the old board. If storage fails, play can continue in memory.

A restored board stays local, including after restarting that deal. Start a new deal while signed in to play for verified rewards. No attempt token, account ID or XP balance is saved with the board. A live win expands each stock batch into individual replay-v1 draws. The existing verifier, award policy and ledger remain authoritative.

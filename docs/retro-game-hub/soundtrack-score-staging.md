# Original soundtrack score staging

This change imports the four original 16-step score definitions from PR #39 onto current main without enabling background music. Existing audio controls, game sound effects, autoplay protections and game files are unchanged.

The module exports four score IDs: `pixel-rodeo`, `neon-overdrive`, `heavy-pixel`, and `arcade-origins`. Each provides beat duration, oscillator waveform, melody and bass MIDI pitches. These are *source definitions*, not playable audio files.

Before enabling playback, add an opt-in engine that respects trusted user gesture, mute, volume, visibility, ad pauses and context cleanup. Add browser tests for these states and confirm existing Simon Says and Rink Putt audio remain unchanged. This source-only staging is safe to merge independently of Supabase.

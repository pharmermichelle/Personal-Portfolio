# Arcade Clubhouse

On [the floor](../../../arcade-floor.html), select a cabinet directly or through Games. Walk with arrows or WASD, tap a destination, or choose a stool. Escape, Cancel, manual movement or a new destination cancels the previous walk. Arrival opens a preview. Only Play Now launches the game. Use Back or Escape to stay in the room. Press E near a cabinet to preview again. Zoom with + and − and reset with 0.

Solo opens the existing social privacy controls. Friends and Emotes require eligible accounts and active sharing. [Beta access and shutdown](../floor-social.md) are unchanged.

## Maintenance and checks

The game list in `arcade-floor.js` supplies both cabinet counts, routes and previews. Thumbnails in `assets/clubhouse` come from existing game screens and art. The floor still uses 1330 × 1200 logical units. Project only when placing objects and invert the projection for taps. Keep movement, collisions, saved positions and Realtime in logical units.

Run `node tests/arcade-clubhouse.cjs` from the root with Playwright and Chromium. Set `RETRO_TEST_CHROMIUM` to override the browser path. The test intercepts external traffic and game navigation and drives the room clock deterministically. For social checks use the existing embedded database fixtures.

[320 × 740](320.webp) · [390 × 844](390.webp) · [1440 × 900](1440.webp)

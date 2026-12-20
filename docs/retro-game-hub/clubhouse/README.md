# Arcade Clubhouse

On [the floor](../../../arcade-floor.html), select a cabinet directly or through Games. Walk with arrows or WASD, tap a destination, or choose a stool. Escape, Cancel, manual movement or a new destination cancels the previous walk. Arrival opens a preview. Only Play Now launches the game. Use Back or Escape to stay in the room. Press E near a cabinet to preview again. Zoom with + and − and reset with 0.

On portrait phones up to 600 CSS pixels wide, swipe vertically to browse the hallway. Walking brings your avatar back into view. Zoom adjusts vertical spacing while the cabinets stay within the screen. Rotate to landscape for the wide room.

Solo opens the existing social privacy controls. Friends and Emotes require eligible accounts and active sharing. [Beta access and shutdown](../floor-social.md) are unchanged.

## Maintenance and checks

The game list in `arcade-floor.js` supplies both cabinet counts, routes and previews. Thumbnails in `assets/clubhouse` come from existing game screens and art. The floor still uses 1330 × 1200 logical units. Project only when placing objects and invert the projection for taps. Keep movement, collisions, saved positions and Realtime in logical units.

In portrait, the horizontal projection mirrors the two banks around the centre aisle. The rear row is staggered using a continuous depth adjustment that ends at logical y = 320. Floor taps include the native scroll offset before applying the inverse projection.

Run `node tests/arcade-clubhouse.cjs` from the root with Playwright and Chromium. Set `RETRO_TEST_CHROMIUM` to override the browser path. The test intercepts external traffic and game navigation and drives the room clock deterministically. For social checks use the existing embedded database fixtures.

| Phone | Entrance and lounge | Upper cabinets |
| --- | --- | --- |
| 320 × 740 | [Entrance](320.webp) | [Upper hallway](320-upper.webp) |
| 390 × 844 | [Entrance](390.webp) | [Upper hallway](390-upper.webp) |
| 430 × 932 | [Entrance](430.webp) | [Upper hallway](430-upper.webp) |

[Desktop, 1440 × 900](1440.webp)

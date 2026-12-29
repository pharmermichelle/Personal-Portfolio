# Arcade Clubhouse

On [the floor](../../../arcade-floor.html), select a cabinet directly or through Games. Walk with arrows or WASD, tap a destination, or choose a stool. Escape, Cancel, manual movement or a new destination cancels the previous walk. Arrival opens a preview. Only Play Now launches the game. Use Back or Escape to stay in the room. Press E near a cabinet to preview again. Zoom with + and − and reset with 0.

On portrait phones up to 600 CSS pixels wide, swipe vertically to browse the hallway. Walking brings your avatar back into view. Zoom adjusts vertical spacing while the cabinets stay within the screen. Rotate to landscape for the wide room.

Solo opens the existing social privacy controls. Friends and Emotes require eligible accounts and active sharing. [Beta access and shutdown](../floor-social.md) are unchanged.

## Games directory (v1.5.0 candidate)

The existing Games button opens all 37 games. Select a cabinet to walk to it, or choose a directory-only game for an immediate preview. Only Play Now navigates. Use the star to favorite a game, and combine a collection with a title search, genre and device. Recently played means the last 12 games opened, without any claim about progress or completion. Both views use the same browser-local preferences, including on shared devices. Settings can clear the recent list.

The clubhouse menu links to Player HQ, Trophy Room, leaderboards, settings and the traditional library. The shared game header shows a Clubhouse return link when the browser supplies the floor as the same-origin referrer. The brand always links to the traditional library. If the referrer is suppressed, use browser Back. Sign-in and saved game routes are unchanged.

Both pages load `retro-game-catalog.js`. Keep IDs and URLs stable, including the query strings for shared classic games. Cabinet positions and art stay in `arcade-floor.js`, matched by URL. The daily spotlight follows the existing UTC rotation. This change requires no server resources or schema updates.

### Advertising review

The traditional library already loads AdSense and reserves a labeled, compact 320 × 50 unit in a separate footer. Leave that unit, publisher settings and game placements intact. The local clubhouse mock has no ad client, requests, click handlers or focusable content. On localhost or 127.0.0.1 only, wide screens reserve a 160px rail beside the results with a divider and gutter. At 850px and below the placeholder follows the directory content in normal flow, up to 320 × 50. Very short windows omit it. Both placements have reserved dimensions before display and sit outside the floor and game controls. No floating or sticky ads. These are layout studies only. Review any live placement and policy separately before enabling ads.

### Review and reversal

Test with the offline Playwright fixtures in `tests/browser/clubhouse-directory.spec.js`. Check the directory on [320px](directory/lib320.webp), [390px](directory/lib390.webp), [430px](directory/lib430.webp) and [desktop](directory/lib1440.webp). Compare the [floor](directory/room390.webp), [clubhouse menu](directory/menu.webp) and [mobile placeholder](directory/ad.webp).

The default hub, install start URL and game URLs remain unchanged. To withdraw the draft, close it. If published after approval, revert the candidate in one change, restoring the inline catalog together with the original header and floor assets. Keep the shared preference key and all account data. No database rollback is required.

## Maintenance and checks

The physical cabinet count comes from the floor layout. The dock badge shows the full directory count. Thumbnails in `assets/clubhouse` come from existing game screens and art. The floor still uses 1330 × 1200 logical units. Project only when placing objects and invert the projection for taps. Keep movement, collisions, saved positions and Realtime in logical units.

In portrait, the horizontal projection mirrors the two banks around the centre aisle. The rear row is staggered using a continuous depth adjustment that ends at logical y = 320. Floor taps include the native scroll offset before applying the inverse projection.

Run `node tests/arcade-clubhouse.cjs` from the root with Playwright and Chromium. Set `RETRO_TEST_CHROMIUM` to override the browser path. The test intercepts external traffic and game navigation and drives the room clock deterministically. For social checks use the existing embedded database fixtures.

### v1.4.1 room reference

| Phone | Entrance and lounge | Upper cabinets |
| --- | --- | --- |
| 320 × 740 | [Entrance](320.webp) | [Upper hallway](320-upper.webp) |
| 390 × 844 | [Entrance](390.webp) | [Upper hallway](390-upper.webp) |
| 430 × 932 | [Entrance](430.webp) | [Upper hallway](430-upper.webp) |

[Desktop, 1440 × 900](1440.webp)

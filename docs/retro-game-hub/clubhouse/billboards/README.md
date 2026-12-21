# Clubhouse billboard review

Local Chromium captures with external requests blocked. Run `node tests/arcade-clubhouse.cjs` for movement, preview and touch regressions. In portrait, scroll to each end to inspect the signs.

| CSS viewport | Cabinet wall | Lounge entrance |
|---|---|---|
|320 × 740|[Top](320cabinets.webp)|[Bottom](320lounge.webp)|
|390 × 844|[Top](390cabinets.webp)|[Bottom](390lounge.webp)|
|430 × 932|[Top](430cabinets.webp)|[Bottom](430lounge.webp)|
|1440 × 900|[Left](1440both.webp)|[Right](1440both.webp)|

The 260 × 76 px mock signs ignore pointer input and have no actions. Portrait adds scroll space at both ends without changing aisle spacing. Wide views require 310 px of clearance on each side and 420 px of room height. Zoom or camera movement can hide both signs.

## Recommendation

A flat HTML slot with a separate outer frame is technically feasible. Keep these locations mock-only. The camera can remove side clearance, the hallway scrolls beneath controls, and proximity to gameplay risks accidental clicks. The neon treatment could also draw undue attention.

For a future trial, reserve a stable area outside the game input region and scrolling HUD. Consider 234 × 60 desktop or 320 × 50 mobile with at least 16 px of space on either side, plus separate label and generous control clearance. Skip the mobile request at 320 px. Verify available formats and actual container space before requesting anything. Never resize, hide or clip a served unit to follow the camera.

Use a subdued static surround with “Advertisements” above the intact unit. Keep decoration, overlays, animations, transforms and pointer suppression off the creative and its ancestors. Avoid game-like prompts and verify separation from navigation, previews and touch targets. Review [Google placement policies](https://support.google.com/adsense/answer/1346295) and game eligibility before any integration. These screenshots establish layout only and provide no policy approval.

# Portfolio analytics coverage

GA4 property measurement ID: `G-9D74M6L9M7`.

This patch adds `<script defer src="/portfolio-analytics.js"></script>` to 25 previously untagged HTML entry points. The 26 existing direct GA4 configurations are preserved, not duplicated. The shared Retro Classics route preserves only recognized game IDs so the 14 games can be distinguished in page reports. No custom events or changes to account data, ads, or gameplay.

The repository inventory contains 60 HTML files, of which 51 have the existing GA4 configuration or the new shared loader. The remaining nine are deliberate exclusions:

- `apps/public/index.html`: Separate React application; not a root static-site runtime entry.
- `gaming/client-sites/boomwave/index.html`: Client-site example; separate owner/consent decision.
- `gaming/client-sites/wastelens/index.html`: Client-site example; separate owner/consent decision.
- `minigame/Revive-nature/.trashed-1789507012-index.html`: Trashed legacy file.
- `minigame/_template/index.html`: Developer template, not a published game; copy the analytics include when creating a public game.
- `minigame/revive-nature/Index.html`: Empty legacy duplicate (case differs).
- `privacy-policies-apps/rambling-privacy.html`: Privacy-policy page, deliberately untracked.
- `projects/captains-book/index.html`: Private offline viewer with explicit no-analytics contract and restrictive CSP.
- `sharktoothify/index.html`: Separate proprietary application; do not change without permission.

For future public static pages, include the shared loader once in the HTML head. Do not add a second tag to an already tagged page. The loader is production-host-only, omits query strings and fragments except the allowlisted game parameter, strips referrer query strings and fragments, and skips credential-bearing callback URLs. This does not change the 26 existing direct tags; audit those separately for URL privacy and duplicate events. Verify property consent and enhanced-measurement configuration separately.

## Verification

- Run `node --test tests/portfolio-analytics.test.cjs` on a checked-out candidate.
- Run relevant portfolio and arcade browser regressions with external network requests blocked.
- After approved deployment, check each live public entry point and each Retro Classics game using Tag Assistant/GA4 DebugView. Confirm the correct measurement ID and exactly one page_view for a normal navigation. Verify auth callbacks do not send analytics and exempt apps stay unchanged.
- Check Realtime/Pages and screens in GA4, allowing for consent, blockers and reporting delay.

No actual GA4 event receipt is established by the static source audit.

# Portfolio analytics coverage

GA4 property measurement ID: `G-9D74M6L9M7`.

This patch adds `<script defer src="/portfolio-analytics.js"></script>` to 25 previously untagged HTML entry points. Six existing direct configurations (home, experience, projects, contact, hobbies, hub) are replaced with the shared loader; 20 remain unchanged. The shared Retro Classics route preserves only recognized game IDs so the 14 games can be distinguished in page reports. Adds allowlisted engagement events without changes to account data, ads, or gameplay.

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

For future public static pages, include the shared loader once in the HTML head. Do not add a second tag to an already tagged page. The loader is production-host-only, omits query strings and fragments except the allowlisted game parameter and safe UTM campaign codes, strips referrer query strings and fragments, and skips credential-bearing callback URLs. This does not change the 20 remaining direct tags; audit those separately for URL privacy and duplicate events. Verify property consent and enhanced-measurement configuration separately.

## Verification

- Run `node --test tests/portfolio-analytics.test.cjs` on a checked-out candidate.
- Run relevant portfolio and arcade browser regressions with external network requests blocked.
- After approved deployment, check each live public entry point and each Retro Classics game using Tag Assistant/GA4 DebugView. Confirm the correct measurement ID and exactly one page_view for a normal navigation. Verify auth callbacks do not send analytics and exempt apps stay unchanged.
- Check Realtime/Pages and screens in GA4, allowing for consent, blockers and reporting delay.

No actual GA4 event receipt is established by the static source audit.

## Initial event registry

- game_select (game_id): catalog tile click, not proof of play.
- game_engage and game_reset_click (game_id): first Retro Classics arena click and reset click, not exact starts/retries.
- game_complete (game_id): shared round-max and single-game completion paths only; dedicated Cornhole/Simon and other paths require separate instrumentation.
- game_filter, experience_filter, project_filter (filter_name); game_search_used (first nonempty search; no text).
- project_open, case_study_open (project_id): flagship link selection.
- resume_download (resume_type): known PDF link click; not confirmed transfer.
- contact_click (method), contact_form_attempt: intent, not confirmed lead.
- github_click, linkedin_click, leaderboard_click: link intent.
- account_cta (action): hub sign-up/login prompt.
- login, sign_up (method=email): restored email session and immediate-session signup only; email-confirmation and OAuth require follow-up.
Register event-scoped dimensions game_id, filter_name, project_id, resume_type and action. Review GA4 consent, data redaction, automatic form/search tracking and attribution. Use public slugs for UTM campaigns, never personal data. Do not sum custom link events with automatic click/file_download as separate interactions.

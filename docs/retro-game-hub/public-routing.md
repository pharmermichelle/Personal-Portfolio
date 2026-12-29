# Public Game Hub addresses

[Complete URL map](public-urls.csv) · [Future game checklist](new-game.md)

## Windows acceptance

Use the December 27 Windows-43-owner-session.zip. The updater changes the existing kit in place and keeps a .before-routing backup of each changed file. It requires Node 24 and Git. Extract to C:\RetroReview so the existing kit folder contains OWNER.md. Close any running rehearsal first. In PowerShell 7 run

~~~powershell
Set-Location C:\RetroReview
git clone --single-branch --branch feature/gamehub-routes https://github.com/pharmermichelle/Personal-Portfolio.git routing
node .\routing\tools\gamehub\update-kit.cjs .\kit
~~~

Review the script before running it. Open kit\OWNER.md and follow kit\START-HERE.md. If a review checkout already exists, fetch both feature branches, skip the original clone and worktree creation steps, and verify the printed hashes. Keep the isolated database and gateway pinned to #220. The opt-in routing check switches only the packaged static frontend. Stop and investigate on a missing file, mismatched count, real account, live endpoint, ad, or changed key. No production credentials belong on this PC. SCHEMA.md and the original read-only comparator remain separate. Changing application code does not authorize running a migration or publishing a website.

## Scope and verification

The site uses GitHub Pages with .nojekyll. The public addresses resolve through directory index files without a redirect, frame, new infrastructure or service worker dependency. Legacy entry files remain the source. The 14 classic games share one generated JS file and one stylesheet. Each page has a fixed mode, so a query parameter cannot swap the game. All other assets stay at their source URLs. The clean library uses publicHref and the old library retains its original links for compatibility. Sharing always chooses the public address. The original Supabase callback URL and installed PWA identity stay unchanged.

Run node tools/gamehub/build.cjs --check after each rebase. Run npx playwright test gamehub-routes.spec.js using the repository fixtures. These checks cover all directory entries, original routes and cold navigation with query and fragment retention. Use the actual phone session for browser chrome, TalkBack, real authentication and PWA installation.

## Publication and rollback

1. Approve #224 separately on the current main. Verify the approved social artwork, existing games, exact version and reviewed artifact. Keep #220 and #223 out of the routing release. Do not publish by merging a draft.
2. After approved publication check both /gamehub/ and /gamehub/survive-2026/ with direct GET and refresh, using a clean browser and an installed app. Confirm images, open graph and X cards in the response, not just the DOM. Check a legacy bookmark with a query string. Verify analytics on non-sensitive URLs and no tracking of OAuth secrets.
3. Only after those checks and separate permission, re-read Buffer and replace just the exact old URL in each still-scheduled post. Never change media, accessibility text, due times, captions outside the URL or published items.
4. Reconcile #220 after routing. Regenerate entries from the updated HTML, retain #222 metadata and recheck all 38 original integrations. Obtain new approval for the actual integrated head before any release. Keep the production schema comparison and account service gates intact.
5. Reconcile #223 last. Register the garden once, regenerate the map and rerun acceptance for 39 games. Its clean route and social launch are independent of the existing 38. Account rewards require a separate decision.
6. Stop promotion on failure. Restore known-good navigation and sharing before retiring aliases. Keep compatibility entries for circulated addresses, retaining classic selector, search and hash. Restore the prior compatible Pages artifact and worker if required, without touching progress, account data or subscription settings.

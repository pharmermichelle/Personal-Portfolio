# Portfolio analytics coverage

The 60 tracked HTML entry points contain 51 pages using the shared GA4 loader and nine documented exceptions. The loader uses web stream measurement ID `G-9D74M6L9M7`. The candidate instruments the 25 previously untagged entries and migrates all 26 existing tag placements to the shared loader. The [per-route inventory](portfolio-analytics-inventory.csv) includes the 14 Retro Classics query routes and the home alias.

## Collection rules

- The loader initializes once on the production HTTPS host. It disables the configuration's automatic page view and explicitly emits one `page_view` with the sanitized page context.
- It drops query strings and fragments other than a recognized Retro Classics mode and approved UTM values. It skips credential-bearing callbacks and keeps only the referrer origin. Campaign and content values must be explicitly listed in the loader. Use public slugs such as `utm_source=facebook&utm_medium=organic_social&utm_campaign=cornhole_promotion&utm_content=press_start`.
- Custom events contain approved identifiers and enumerated fields. The loader excludes email, credentials, player IDs, private text, raw search terms, form values, arbitrary destination URLs and arbitrary event fields.
- Legacy inline hero navigation now uses the same allowlisted `navigation_click` event. Existing page links, advertisements and game reward rules are preserved.
- Captain's Book stays untracked on its own page. Its link on Projects can report only the Projects placement and project identifier. The Rambling privacy policy stays untracked.

## Event contract

| Event | Trigger and fields |
| --- | --- |
| `arcade_entry` | One click on a link to the hub, with `source_page`. The three cabinet buttons emit this event once per activation. |
| `project_open`, `case_study_open` | Supported project link selections with `project_id` and `placement` (`featured`, `catalog`, or `other`). |
| `game_select` | Hub tile selection with `game_id`. The destination page view confirms the game route loaded. |
| `game_engage`, `game_reset_click` | First Retro Classics arena activation and reset selection, with `game_id`. |
| `game_complete` | Retro Classics shared round-max or single-game completion path, with `game_id`. Dedicated Cornhole and Simon paths and standalone games have no completion event in this release. |
| `game_filter`, `experience_filter`, `project_filter` | Selection with allowlisted `filter_name`. |
| `game_search_used` | First nonempty Hub search, without its contents. |
| `account_cta`, `login`, `sign_up` | Hub intent with `action`, restored email sign-in or immediate-session signup with `method=email`. Confirmation-pending and OAuth flows emit no success event. |
| `navigation_click`, `github_click`, `linkedin_click`, `leaderboard_click` | Supported navigation and outbound intent. Navigation uses a fixed `destination` label. |
| `resume_download`, `contact_click`, `contact_form_attempt` | Fixed résumé type, contact method or form intent. These events measure an action, without confirming a download or submission. |

## Owner checklist after the approved release

1. In GA4, check **Admin → Data streams** and select the `michellew.io` web stream. Confirm the measurement ID above. Review consent and data redaction. In Enhanced measurement, review browser-history page views and automatic search, form, download and outbound events. The custom events already cover these interactions, so automatic events can duplicate reporting or carry raw URLs or search terms. Resolve those settings with separate approval before marking collection verified.
2. Connect the live site with Google Tag Assistant and open **Admin → DebugView**. In a fresh session, visit Home, Projects and Hobbies. Activate each cabinet button once. Expect one `page_view` per navigation and one `arcade_entry` per activation, with the appropriate `source_page`.
3. Open a featured demo and case study, select a game, and complete a Heads or Tails round. Expect `project_open`, `case_study_open`, `game_select` and `game_complete` with fixed IDs. Use a designated test account for sign-in or signup. Inspect parameters and confirm that no email, account ID, raw search, credential or private text appears. Check that the privacy-policy page, Captain's Book and credential-bearing callbacks produce no site GA4 event.
4. In **Reports → Realtime**, confirm the same event names arrive. Verify the allowlisted UTM example in Tag Assistant/DebugView and confirm attribution in the applicable reports after processing. Add event-scoped dimensions as needed for `game_id`, `project_id`, `placement`, `source_page`, `filter_name`, `resume_type`, `action` and `destination`.

The repository tests mock the Google SDK and block external requests. They verify the commands and fields sent by the site. Actual receipt, stream settings and attribution reporting require GA4 access.

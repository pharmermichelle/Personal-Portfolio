# Clubhouse game invitations

An invitation suggests a game for separate play. It never pairs players, starts a match, writes a save or grants XP. Accepting selects the server-confirmed catalog entry. Cabinet games use the existing pathfinder and arrival preview. Other games open their preview immediately. **Play Now** remains the only launch action. Decline, Cancel and expiry discard the suggestion. Closing a preview does not restore a consumed invitation.

## Player controls

1. Both invited adults opt into sharing on the floor and must already be friends. Tap the friend's avatar or name and select **Invite to Game**.
2. Choose a title and send it. The Friends badge includes incoming game invitations as well as friend requests. Incoming suggestions appear first in Friends. They include the sender, title and existing artwork or catalog icon. Block, remove and report remain available.
3. Respond within two minutes. Either player leaving ends the invitation. After a disconnect, wait for the old lease to end and share again. Send a new invitation if needed.
4. Available means a friend is sharing on this floor. A separate unchecked option at Play Now lets friends see **Currently playing** for this visible game visit only. No title is sent for this status. Use **Stop sharing status** in the game header or hide the page to stop. Returning to a hidden game does not restart sharing. Without consent, friends see no playing indicator.

[320px picker](picker-320.webp) · [390px cabinet invitation](incoming-390.webp) · [430px directory invitation](incoming-430.webp)

## Data and access

The staged migration is `supabase/migrations/20261204000000_arcade_floor_invitations.sql`. It depends on the existing disabled social migrations, the private schema and pg_cron. No new channel, public table, profile field or access grant to player data is needed. The existing [controlled beta procedure](../../floor-social.md) still applies.

- The authenticated invitation RPC reuses the Friends list and its live tab, consent, allowlist, block and kill switch checks at the existing seven-second sync. Clients send an opaque friendship token and an allowlisted catalog ID. The server binds a random one-use ticket to both visit handles. Recipient actions and sender cancellation require the exact ticket. A future session feature would require separate authorization and a game-specific protocol.
- One pending invitation per pair in either direction. Each sender must wait ten seconds and may send five times per rolling ten minutes, independent of cancellation or reconnect. Existing friend, reaction and moderation limits are unchanged.
- The server excludes expired tickets immediately. A minute job removes expired records and inactive rate windows. Visit and relationship deletion cascade to pending offers. No invitation history is stored. Keep the SQL ID list aligned with the shared catalog when adding games.
- Playing status uses a separate owner-bound random capability prepared during a live visit. It is carried only in tab session storage and consumed by the matching destination. Preparation expires after 30 seconds. A visible game renews every 20 seconds. If stop delivery fails, the server hides status after 45 seconds and the next friend refresh reflects it. Floor reentry, beta revocation and the emergency switch invalidate the lease. No gameplay time tracker, game title or account history is consulted. A failed status handoff must not block gameplay.

## Review and recovery

Run `node tests/arcade-floor-invitations.cjs` with the same PGlite and Playwright setup as the floor fixtures. Set `INVITE_SHOTS` to an existing output directory for screenshots. PostgreSQL executes locally. Auth identity, RPC transport, game header handoff page and private broadcast transport are simulated. The fixture captures the cron command and exercises it directly.

Do not install or activate as part of review. Require owner approval, prior two-account acceptance of presence, friends, safety and emotes, confirmation that the private schema is excluded from the Data API, and a verified recovery point. Review the migration against hosted history, grants, job ownership and available cron capacity. After a separately approved disabled installation verify zero sessions, no new beta accounts, no anonymous execute grants and exactly one cleanup job. Confirm the status control fits each game's header on Android, including after caching or updating the shared script. Test with two approved adults only after separate authorization.

For rollback, keep the room disabled and restore the v1.5.0 client. The following owner-only removal plan discards temporary offers, statuses and invitation limits. Preserve the original room, friendships, blocks, reports and game data. Reconcile the migration ledger using the owner's existing migration process.

```sql
begin;
set local lock_timeout='5s';
select cron.unschedule('arcade-invite-expiration');
drop trigger floor_reentry on floor_private.players;
drop trigger floor_stop_playing on floor_private.settings;
drop function floor_private.reset_playing();
drop function public.arcade_game_invites(uuid,text,uuid,text);
drop function public.arcade_game_status(uuid,text);
drop table floor_private.invitations, floor_private.invite_limits, floor_private.playing;
notify pgrst,'reload schema';
commit;
```

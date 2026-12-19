# Social Arcade v1.1 controlled beta

Owner review only. Nothing here authorizes a merge, production SQL or activation. This candidate is for two explicitly approved adult testers. Keep wider access closed pending age safeguards, reporting, moderation and owner acceptance.

## Emergency stop

After installation, run this in the Retro Game Hub Supabase SQL Editor as the project owner. It disables admission and publishing and deletes all floor leases in the same transaction. The allowlist and blocks remain.

```sql
begin;
update floor_private.settings set enabled=false where singleton;
commit;
select enabled, (select count(*) from floor_private.players) as leases
from floor_private.settings;
```

Expect one row, false and zero. Cached channel permissions cannot produce new server updates. In-flight messages may still arrive. Foreground clients normally clear on their next request (idle sync every seven seconds). Refresh suspended tabs. Leave disabled if anything is unexpected.

## 1. Review before deployment

1. Verify the approved PR #203 head SHA and the current Pages commit. Check the next unused hub minor version against main (candidate v1.3.0). Confirm a backup or recovery plan, remaining free quota and the two consenting testers' Auth user UUIDs. Keep UUIDs outside Git and PR comments. Use two distinct accounts with usernames. Agree on a private way to report issues and have the owner ready to stop the session.
2. In Supabase confirm the Retro Game Hub project ref matches the header client (`dxemotgroklcjsbunspg`). Confirm the prior repository migrations through `20261129041102_cornhole_record_summary.sql` are accounted for. Do not replay them. The new file replaces the unapplied phase 1 draft. Stop if an earlier prototype was installed.
3. After SQL approval, run these read-only checks in SQL Editor. Expect a null floor schema, both Realtime signatures, RLS true and no existing floor functions. Review existing policies for conflicts. Confirm private Broadcast is supported, `floor_private` and `realtime` are outside Data API exposed schemas, and the project retention settings are acceptable. Leave unrelated Realtime and publication settings unchanged.

```sql
select to_regnamespace('floor_private') as existing_floor,
       to_regprocedure('realtime.send(jsonb,text,text,boolean)') as sender,
       to_regprocedure('realtime.topic()') as topic,
       relrowsecurity from pg_class where oid='realtime.messages'::regclass;
select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace
and proname in ('arcade_floor','arcade_floor_eligible');
select policyname, roles, cmd, qual, with_check from pg_policies
where schemaname='realtime' and tablename='messages';
```

## 2. Install disabled, then publish only after approval

1. From the approved commit, run **only** [20261130000000_arcade_floor_social.sql](../../supabase/migrations/20261130000000_arcade_floor_social.sql) once as a complete script in SQL Editor. It wraps DDL in a transaction and requests a PostgREST schema reload. Record the filename and SHA with the deployment. SQL Editor does not mark CLI migrations applied. Reconcile that version before any future CLI push. Never run a bulk push for this beta.
2. Verify the following returns one row with false, zero, zero, false, true. Stop on mismatch.

```sql
select enabled, (select count(*) from floor_private.beta) as invited,
       (select count(*) from floor_private.players) as leases,
       has_function_privilege('anon','public.arcade_floor(uuid,text,uuid,integer,integer,text,boolean,uuid)','execute') as guest,
       has_function_privilege('authenticated','public.arcade_floor(uuid,text,uuid,integer,integer,text,boolean,uuid)','execute') as signed_in
from floor_private.settings;
```

3. Only after separate publication approval and required checks, merge the reviewed head of #203 into main. GitHub Pages publishes from main at `/`. Verify the Pages deployment for the resulting commit, the version at https://michellew.io/retro-game-hub.html and the `social11` script URLs at https://michellew.io/arcade-floor.html. Confirm solo movement and cabinet navigation with the switch off.

## 3. Invite and enable for the supervised session

Replace both placeholders locally in SQL Editor with the verified Auth UUIDs. The insert fails on duplicate or missing accounts. Run once with the switch off and an empty list.

```sql
begin;
insert into floor_private.beta(account) values
  ('<OWNER_UUID>'::uuid), ('<SECOND_UUID>'::uuid);
commit;
select account from floor_private.beta order by account;
```

Confirm exactly the intended two IDs. After owner activation approval run the following. Expect one true row. No public mode exists.

```sql
update floor_private.settings set enabled=true
where singleton and not enabled and (select count(*) from floor_private.beta)=2
returning enabled;
```

To revoke one account, run `delete from floor_private.beta where account='<REVOKED_UUID>'::uuid;`. Its lease is removed by foreign key. A previously received card can remain until peer reconciliation. Use the emergency stop for immediate room closure.

## 4. Android acceptance

1. Use separate Chrome profiles or devices for the owner and the second account on Android. Reload the floor after enabling. Confirm both start private. A guest and an uninvited signed-in player must have solo controls only.
2. Opt in on one device, then both. Expect counts one and two. Verify usernames, outfits, simultaneous movement, tap navigation around furniture, keyboard movement and the list at 320 and 390 CSS pixels. Confirm no email or inventory appears.
3. Open a second tab for one account. It must stay solo if it tries to join while the first is active. Opt out, sign out and enter a cabinet separately. Check peer removal. Interrupt Android networking and resume. Allow 20 seconds for abandoned leases plus a reconciliation interval. Rejoin if necessary.
4. Test the emergency stop with both present. Verify zero leases and solo play on reload. Re-enable only with approval. Test blocking last because blocks persist across visits. Verify neither player sees the other even after reconnecting.
5. Stop the room after testing. Compare Supabase Realtime usage with the pre-session baseline and verify existing account data, saves, XP, achievements and inventory remain intact. Stop early on any unexpected access, quota spike or account regression.

## Rollback

Run the emergency stop first. Leave the disabled migration installed for the safest rollback. To withdraw invitations after stopping, run `delete from floor_private.beta;`. For a frontend rollback revert the #203 merge through a reviewed revert PR on main, follow current release numbering and verify the Pages run. Avoid resetting main.

Only if permanent removal is approved, preserve any required block records first. With the frontend reverted and the switch off, run this exact transaction. It removes only the named beta objects, including block data. Unexpected dependencies abort removal.

```sql
begin;
drop policy floor_receive on realtime.messages;
drop policy floor_isolate on realtime.messages;
drop policy floor_no_guest on realtime.messages;
drop policy floor_no_send on realtime.messages;
drop function public.arcade_floor(uuid,text,uuid,integer,integer,text,boolean,uuid);
drop function public.arcade_floor_eligible();
drop view floor_private.visible;
drop trigger floor_disabled on floor_private.settings;
drop function floor_private.clear_room();
drop table floor_private.players, floor_private.blocks;
drop table floor_private.beta, floor_private.settings;
drop schema floor_private;
notify pgrst, 'reload schema';
commit;
```

## Limits and evidence

One session per account, eight players maximum. Clients send changed poses roughly twice per second with up to four visible players and once per second above four. SQL enforces 450 ms and 900 ms minimum intervals respectively using room membership. Each accepted pose sends at most seven private broadcasts. These are design limits, not measured billing. Expired rows are invisible after 20 seconds and removed on the next join or shutdown. Blocks persist until account deletion or owner removal. Broadcast retention follows the hosted Realtime configuration.

Run `node tests/arcade-floor-social.cjs` from the repository root with Playwright and @electric-sql/pglite 0.6.3 available on NODE_PATH. Set RETRO_TEST_CHROMIUM if needed. The test applies repository migrations in embedded PostgreSQL with synthetic platform functions and simulated Auth, PostgREST and broadcast delivery. Chromium intercepts all network requests. Hosted behavior and real Android acceptance remain separate checks.

## Dependent Phase 2 candidate · Friends

The separate [friends migration](../../supabase/migrations/20261201000000_arcade_floor_friends.sql) depends on Phase 1. It leaves the switch and invitations unchanged. Do not install it as part of #203. No public discovery is provided.

Sharing allows requests from other visible players. An active beta session is required to use the sheet. The server stores account pairs and up to five recent send times per sender. A sender can make five successful requests in a rolling ten-minute window. Cancellation does not restore that allowance. A connection keeps usernames visible to the two participants across sessions. The in-arcade indicator requires current sharing. Closing the sheet does not opt out. Uncheck sharing to leave. Blocking ends both pending and accepted connections. Removing a friend does not block them.

Run `node tests/arcade-floor-friends.cjs` with the Phase 1 fixture dependencies. Only the friends checks run. The test uses a disposable database and intercepted Chromium traffic.

Before any full Phase 1 teardown, disable the room and revert the Phase 2 frontend. Preserve relationship records as required. Only with approval for permanent removal of the friends data, remove these dependencies first.

```sql
begin;
drop function public.arcade_friends(uuid,text,uuid);
drop trigger floor_block_disconnect on floor_private.blocks;
drop function floor_private.disconnect_pair();
drop table floor_private.connections, floor_private.request_limits;
notify pgrst, 'reload schema';
commit;
```

## Dependent Phase 3 candidate · Safety and moderation

The [safety migration](../../supabase/migrations/20261202000000_arcade_floor_safety.sql) requires both preceding migrations and separate approval. It leaves the allowlist and switch unchanged. Continue to invite only consenting adults verified by the owner outside the app. Do not collect age data.

While sharing, open a player, friend or request and choose **Report player**. Reports use fixed reasons. Each account can submit three reports per rolling hour and one per player and reason during that hour. Reporting does not block. To report after blocking, open **Friends → Blocked players**. Unblocking removes only your side of the block. A new friend request is required to reconnect.

### Owner review in Supabase SQL Editor

Use the database owner role in the correct project. Keep results private. Never put privileged credentials in the frontend. No browser role can read the queue or resolve cases. Review open cases oldest first during supervised sessions.

```sql
select ticket, submitted, reason, reported_player, still_invited
from floor_private.report_queue order by submitted;
```

The name is the current username and may change or disappear. The ticket binds the decision to the original subject. Treat a report as an allegation. Review the context before taking action. The queue omits the reporter and account identifiers. No player receives a report notification or case details.

For each reviewed ticket, replace the placeholder and choose exactly one decision. Use `dismiss` for no action, `resolve` when handled, or `revoke` to close the case and remove the subject's beta invitation and floor lease atomically. This leaves the account and solo play intact.

```sql
select floor_private.resolve_report('<TICKET_UUID>'::uuid, 'resolve');
```

Check the queue again. A resolved ticket cannot be processed twice. For an immediate room shutdown, use **Emergency stop** above. The switch also prevents new reports, list access and unblocking. The owner can still review cases. Resolution retains private records until owner deletion. Account deletion clears the corresponding account reference. Confirm a retention policy before installation.

Before either parent migration is removed, stop the room, revert the Phase 3 frontend and preserve required reports privately. Only with approval to permanently delete case data, run the following first.

```sql
begin;
drop function public.arcade_safety(uuid,text,uuid,text);
drop function floor_private.resolve_report(uuid,text);
drop view floor_private.report_queue;
drop table floor_private.reports;
alter table floor_private.blocks drop column block_token;
notify pgrst, 'reload schema';
commit;
```

Use `node tests/arcade-floor-safety.cjs` with the existing fixture dependencies for isolated Phase 3 checks.

## Dependent Phase 4 candidate · Emotes

The [emote migration](../../supabase/migrations/20261203000000_arcade_floor_emotes.sql) is staged separately after Phase 3. It leaves the adult beta allowlist, room switch and existing Realtime policies unchanged.

While sharing, choose **Emotes** and select Wave, Thumbs Up, Cheer, Good Game or Dance. Use Tab and Enter or Space to choose, and Escape to close. Reactions last 2.4 seconds. Reduced motion removes the entrance animation.

The server accepts only the caller’s active tab and a preset. It derives the temporary handle and broadcasts privately to visible, unblocked peers. The application stores no reaction content or history. A private unlogged table holds at most ten rate-limit deadlines per invited sender. Expired deadlines are ignored and pruned on subsequent sends. Unlogged state can reset after database crash recovery. Realtime transport retention follows the project configuration and needs hosted confirmation.

The limits are one send per three seconds and ten per rolling minute across tabs. At eight players, each send produces at most seven private broadcasts. This is a design bound, not a usage measurement.

Run `node tests/arcade-floor-emotes.cjs` using the existing fixture dependencies. Before removing parent schemas, stop the room and revert this frontend. With approval, remove Phase 4 first.

```sql
begin;
drop function public.arcade_emote(uuid,text);
drop table floor_private.emote_limits;
notify pgrst, 'reload schema';
commit;
```

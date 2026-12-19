# Social Arcade · Hub v1.3.0 controlled beta

Install disabled and publish only the consolidated release. Do not merge the four parent drafts. Invitation and activation require a separate owner decision. Restrict the supervised session to two consenting adults.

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

1. Verify the consolidated release SHA, current Pages commit, hub version, green hosted checks, rollback plan and included quota. Defer identifying both testers until activation. Do not store their UUIDs in Git or PR comments.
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

1. From the approved SHA apply exactly four scripts in order, each once through the migration service. Use the filename stem without its timestamp as the migration name. Record the service-assigned versions and SHA. Do not bulk push or repair earlier history. Stop on any failure and leave the switch off.

   - `20261130000000_arcade_floor_social.sql`
   - `20261201000000_arcade_floor_friends.sql`
   - `20261202000000_arcade_floor_safety.sql` (enables the included pg_cron extension if needed)
   - `20261203000000_arcade_floor_emotes.sql`

   Verify RLS, private inbox guest denial, no public RPC grants to anon, no exposure of realtime or floor_private via PostgREST, and one active retention job. Compare account, XP, save, inventory, achievement and equipment schema and permissions with the preflight. No test accounts or gameplay writes.
2. Verify the following returns one row with false, zero, zero, false, true. Stop on mismatch.

```sql
select enabled, (select count(*) from floor_private.beta) as invited,
       (select count(*) from floor_private.players) as leases,
       has_function_privilege('anon','public.arcade_floor(uuid,text,uuid,integer,integer,text,boolean,uuid)','execute') as guest,
       has_function_privilege('authenticated','public.arcade_floor(uuid,text,uuid,integer,integer,text,boolean,uuid)','execute') as signed_in
from floor_private.settings;
```

3. After installation checks and publication approval, squash only the consolidated release into main. GitHub Pages publishes from the root. Verify the resulting Pages SHA, https://michellew.io/retro-game-hub.html (v1.3.0), and https://michellew.io/arcade-floor.html (emotes22). Confirm solo controls with the switch off.

## 3. Invite and enable for the supervised session

After separate activation approval, verify two distinct consenting adults with usernames in Supabase Authentication → Users. Agree on a private incident channel. In the Retro Game Hub SQL Editor replace the placeholders with their Auth UUIDs. Use only when the switch is off and the list empty. Never post UUIDs or credentials in chat.

```sql
begin;
select pg_advisory_xact_lock(6113000);
insert into floor_private.beta(account)
select id from public.profiles where id in ('<OWNER_UUID>'::uuid,'<SECOND_UUID>'::uuid)
  and username is not null and not exists(select from floor_private.beta)
  and exists(select from floor_private.settings where not enabled);
do $$begin
  if (select count(*) from floor_private.beta)<>2 then raise exception 'Verify invitations'; end if;
end $$;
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

In Supabase Dashboard → Organization → Usage, filter to Retro Game Hub and the current billing cycle. Record Realtime messages and peak connections before, during and after the session. Check Realtime logs for authorization errors and confirm overages remain off. For two continuously moving users, expect about four movement broadcasts per second plus other events. This is not a billing measurement. Stop on unexpected traffic, access or cost. Run Emergency stop after the session, then `delete from floor_private.beta;` to clear the two invitations.

## 4. Android acceptance

1. Use separate Chrome profiles or devices for the owner and the second account on Android. Reload the floor after enabling. Confirm both start private. A guest and an uninvited signed-in player must have solo controls only.
2. Opt in on one device, then both. Expect counts one and two. Verify usernames, outfits, simultaneous movement, tap navigation around furniture, keyboard movement and the list at 320 and 390 CSS pixels. Confirm no email or inventory appears.
3. Open a second tab for one account. It must stay solo if it tries to join while the first is active. Opt out, sign out and enter a cabinet separately. Check peer removal. Interrupt Android networking and resume. Allow 20 seconds for abandoned leases plus a reconciliation interval. Rejoin if necessary.
4. Test the emergency stop with both present. Verify zero leases and solo play on reload. Re-enable only with approval. Test blocking last because blocks persist across visits. Verify neither player sees the other even after reconnecting.
5. Stop the room after testing. Compare Supabase Realtime usage with the pre-session baseline and verify existing account data, saves, XP, achievements and inventory remain intact. Stop early on any unexpected access, quota spike or account regression.

## Rollback

Run the emergency stop first. Leave the disabled migration installed for the safest rollback. To withdraw invitations after stopping, run `delete from floor_private.beta;`. For a frontend rollback revert the consolidated squash commit through a reviewed revert PR on main, follow current release numbering and verify the Pages run. Avoid resetting main.

Only if permanent removal is approved, run the teardown snippets below in reverse phase order (4, 3, 2, then this Phase 1 script). Preserve required block records before teardown. With the frontend reverted and the switch off, run this exact transaction. It removes only the named beta objects, including block data. Unexpected dependencies abort removal.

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

## Phase 2 · Friends

The separate [friends migration](../../supabase/migrations/20261201000000_arcade_floor_friends.sql) depends on Phase 1. It leaves the switch and invitations unchanged. It is the second release migration. No public discovery is provided.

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

## Phase 3 · Safety and moderation

The [safety migration](../../supabase/migrations/20261202000000_arcade_floor_safety.sql) requires both preceding migrations. It leaves the allowlist and switch unchanged. Continue to invite only consenting adults verified by the owner outside the app. Do not collect age data.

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

Check the queue again. Resolved tickets cannot be processed twice. Emergency stop preserves owner review. Account deletion clears the corresponding account reference. At 03:17 UTC daily the retention job deletes cases resolved at least 90 days ago, excluding documented active investigations. Set a private case reference before expiry with `update floor_private.reports set investigation_ref='CASE_123' where ticket='<TICKET_UUID>'::uuid;` using letters, digits, underscores or hyphens. Review holds regularly. Set the field to NULL when the investigation ends. Overdue records are removed on the next run. Check Supabase Cron job history for `arcade-floor-report-retention` failures.

Before either parent migration is removed, stop the room, revert the Phase 3 frontend and preserve required reports privately. Only with approval to permanently delete case data, run the following first.

```sql
begin;
select cron.unschedule('arcade-floor-report-retention');
drop function floor_private.purge_resolved_reports();
drop function public.arcade_safety(uuid,text,uuid,text);
drop function floor_private.resolve_report(uuid,text);
drop view floor_private.report_queue;
drop table floor_private.reports;
alter table floor_private.blocks drop column block_token;
notify pgrst, 'reload schema';
commit;
```

Use `node tests/arcade-floor-safety.cjs` with the existing fixture dependencies for isolated Phase 3 checks.

## Phase 4 · Emotes

The [emote migration](../../supabase/migrations/20261203000000_arcade_floor_emotes.sql) is staged separately after Phase 3. It leaves the adult beta allowlist, room switch and existing Realtime policies unchanged.

While sharing, choose **Emotes** and select Wave, Thumbs Up, Cheer, Good Game or Dance. Use Tab and Enter or Space to choose, and Escape to close. Reactions last 2.4 seconds. Reduced motion removes the entrance animation.

The server accepts only the caller’s active tab and a preset. It derives the temporary handle and broadcasts privately to visible, unblocked peers. The application stores no reaction content or history. A private unlogged table holds at most ten rate-limit deadlines per invited sender. Expired deadlines are ignored and pruned on subsequent sends. Unlogged state can reset after database crash recovery. Supabase documents three-day database Broadcast retention. This client does not request replay.

The limits are one send per three seconds and ten per rolling minute across tabs. At eight players, each send produces at most seven private broadcasts. This is a design bound, not a usage measurement.

Run `node tests/arcade-floor-emotes.cjs` using the existing fixture dependencies. Before removing parent schemas, stop the room and revert this frontend. With approval, remove Phase 4 first.

```sql
begin;
drop function public.arcade_emote(uuid,text);
drop table floor_private.emote_limits;
notify pgrst, 'reload schema';
commit;
```

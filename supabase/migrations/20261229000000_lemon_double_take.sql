-- No score RPC for clients. The gateway derives both values from a seeded replay.
insert into public.badge_catalog(badge_id,game_id,title,description,icon_key,xp_reward)
values ('lemon-double-take','lemon-pound-cake','The Double Take',
        'Finish two verified 100% displays.','lemon',0);
insert into public.cosmetic_catalog(cosmetic_id,title,description,kind,rarity,game_id,asset_key,unlock_rule,is_active)
values ('lemon-beret','Lemon Glaze Beret','A lemon-yellow beret with a glazed brim and mint leaves.',
        'hat','rare','lemon-pound-cake','lemon-beret','Earn The Double Take',true);

create table public.lemon_records (
  user_id uuid primary key references auth.users on delete cascade,
  completed integer not null check (completed > 0),
  active_ms bigint not null default 0 check (active_ms >= 0),
  best_misses integer check (best_misses >= 0)
);
alter table public.lemon_records enable row level security;
revoke all on public.lemon_records from public,anon,authenticated;
grant select on public.lemon_records to authenticated;
create policy own_lemon_records on public.lemon_records for select to authenticated
using (user_id = (select auth.uid()));

-- Retain earlier redeemed replay attempts, including same-day zero-XP finishes.
-- Legacy attempts have no reliable score or active duration.
insert into public.lemon_records(user_id,completed)
select user_id,count(*) from public.reward_attempts
where game_id='lemon-pound-cake' and game_version='replay-v1' and redeemed_at is not null
group by user_id;
insert into public.earned_badges(user_id,badge_id)
select user_id,'lemon-double-take' from public.lemon_records where completed>=2
on conflict do nothing;
insert into public.player_inventory(user_id,cosmetic_id,source_key)
select user_id,'lemon-beret','badge:lemon-double-take' from public.lemon_records where completed>=2
on conflict do nothing;

create function public.claim_lemon_display(p_user uuid,p_attempt uuid,p_active_ms integer,p_misses integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  receipt jsonb;
  total integer;
begin
  if p_misses is null or p_misses < 0 then raise exception 'Invalid misses'; end if;
  -- Reuse the account/game lock, attempt checks, daily ceiling and redemption
  -- in the same transaction. Even a zero-XP second finish must be a fresh claim.
  receipt := public.claim_arcade_replay(p_user,'lemon-pound-cake',p_attempt,p_active_ms);
  if receipt->>'status' is distinct from 'complete' then return receipt; end if;

  insert into public.lemon_records as r(user_id,completed,active_ms,best_misses)
  values(p_user,1,p_active_ms,p_misses)
  on conflict(user_id) do update set completed=r.completed+1,
    active_ms=r.active_ms+p_active_ms,best_misses=least(r.best_misses,p_misses)
  returning completed into total;
  if total=2 then
    insert into public.earned_badges(user_id,badge_id) values(p_user,'lemon-double-take')
      on conflict do nothing;
    insert into public.player_inventory(user_id,cosmetic_id,source_key)
      values(p_user,'lemon-beret','badge:lemon-double-take') on conflict do nothing;
  end if;
  return receipt || jsonb_build_object('completed',total);
end $$;
revoke all on function public.claim_lemon_display(uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.claim_lemon_display(uuid,uuid,integer,integer) to service_role;

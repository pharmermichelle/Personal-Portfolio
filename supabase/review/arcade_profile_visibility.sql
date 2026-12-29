-- Approval required. Keep outside automatic migration discovery.
-- Legacy is_public flags are never a publication grant. Only fresh consent creates a key.
begin;
create schema arcade_visibility;
revoke all on schema arcade_visibility from public, anon, authenticated;
create table arcade_visibility.publications (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  share_key uuid not null unique default gen_random_uuid(),
  consented_at timestamptz not null default now()
);
alter table arcade_visibility.publications enable row level security;
revoke all on arcade_visibility.publications from public, anon, authenticated;

-- Clearing the preference via an existing client also revokes the old URL.
create function arcade_visibility.revoke_link() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from arcade_visibility.publications where owner_id = old.id;
  return new;
end;
$$;
revoke all on function arcade_visibility.revoke_link() from public, anon, authenticated;
create trigger revoke_arcade_link after update of is_public on public.profiles
  for each row when (new.is_public is not true)
  execute function arcade_visibility.revoke_link();

-- No client-supplied account identifier. The profile update serializes consent changes.
create function arcade_visibility.set_visibility(p_publish boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  link uuid;
begin
  if actor is null or p_publish is null then
    raise exception 'Authenticated visibility choice required' using errcode='42501';
  end if;
  update public.profiles set is_public=p_publish
    where id=actor and (not p_publish or username is not null);
  if not found then raise exception 'A saved profile is required'; end if;
  if p_publish then
    insert into arcade_visibility.publications(owner_id) values(actor)
      on conflict(owner_id) do nothing;
    select share_key into link from arcade_visibility.publications where owner_id=actor;
  end if;
  return link;
end;
$$;

-- Public data contract: current arcade alias and a known stock character only.
-- No raw profile rows, account keys, inventory, dates, stats or auth metadata.
create function arcade_visibility.read_card(p_key uuid)
returns table(display_name text, character_key text)
language sql stable strict security definer set search_path = '' as $$
  select p.username, case when p.avatar_key in
    ('chrome-byte','zorp-scout','neon-fin','mega-moss','tape-ghost',
     'disco-orbit','circuit-newt','astro-moth','jelly-jolt') then p.avatar_key end
  from arcade_visibility.publications as c
  join public.profiles as p on p.id=c.owner_id
  where c.share_key=p_key and p.is_public is true
    and p.username ~ '^[A-Za-z0-9_]{3,24}$';
$$;

-- Only invoker wrappers go in the API schema. Keep arcade_visibility unexposed.
create function public.arcade_profile_visibility(p_publish boolean) returns uuid
language sql security invoker set search_path = '' as $$
  select arcade_visibility.set_visibility(p_publish);
$$;
create function public.arcade_public_profile(p_key uuid)
returns table(display_name text, character_key text)
language sql stable strict security invoker set search_path = '' as $$
  select display_name, character_key from arcade_visibility.read_card(p_key);
$$;
revoke all on function arcade_visibility.set_visibility(boolean),
  arcade_visibility.read_card(uuid), public.arcade_profile_visibility(boolean),
  public.arcade_public_profile(uuid) from public, anon, authenticated;
grant usage on schema arcade_visibility to anon, authenticated;
grant execute on function arcade_visibility.set_visibility(boolean),
  public.arcade_profile_visibility(boolean) to authenticated;
grant execute on function arcade_visibility.read_card(uuid),
  public.arcade_public_profile(uuid) to anon, authenticated;
commit;

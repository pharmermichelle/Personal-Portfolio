-- Disposable PostgreSQL only, after the account foundation and review SQL.
begin;
insert into auth.users(id) values
 ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
insert into public.profiles(id,username,avatar_key,is_public) values
 ('11111111-1111-4111-8111-111111111111','Ranger','chrome-byte',true),
 ('22222222-2222-4222-8222-222222222222','Mage','private@example.test',false)
on conflict(id) do update set username=excluded.username,avatar_key=excluded.avatar_key,is_public=excluded.is_public;

set local role anon;
do $$
begin
  begin
    perform public.arcade_profile_visibility(true);
    raise exception 'Anonymous consent accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from arcade_visibility.publications;
    raise exception 'Anonymous listing allowed';
  exception when insufficient_privilege then null;
  end;
  assert not exists(select from public.arcade_public_profile('11111111-1111-4111-8111-111111111111'));
end;
$$;
reset role;
do $$begin assert not exists(select from arcade_visibility.publications); end;$$;

set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
do $$
declare k uuid;
begin
  assert (select count(*) from public.profiles)=1;
  k:=public.arcade_profile_visibility(true);
  assert k<>auth.uid() and k=public.arcade_profile_visibility(true);
  perform set_config('test.link',k::text,true);
end;
$$;
set local request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';
do $$
declare k uuid;
begin
  update public.profiles set is_public=false where username='Ranger';
  assert not found;
  k:=public.arcade_profile_visibility(true);
  assert (select character_key is null from public.arcade_public_profile(k));
  perform public.arcade_profile_visibility(false);
  assert not exists(select from public.arcade_public_profile(k));
end;
$$;
set local role anon;
do $$begin
  assert (select to_jsonb(p) from public.arcade_public_profile(current_setting('test.link')::uuid) p)
    = '{"display_name":"Ranger","character_key":"chrome-byte"}'::jsonb;
end;$$;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
do $$
declare k uuid:=current_setting('test.link')::uuid;
begin
  update public.profiles set is_public=false where id=auth.uid();
  assert not exists(select from public.arcade_public_profile(k));
  update public.profiles set is_public=true where id=auth.uid();
  assert not exists(select from public.arcade_public_profile(k));
  assert public.arcade_profile_visibility(true)<>k;
end;
$$;
rollback;

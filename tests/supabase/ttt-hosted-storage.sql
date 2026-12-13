\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role;
\ir ../../tools/verified-scores/ttt-supabase-review.sql

set role authenticated;
do $$
begin
  if has_function_privilege(current_user,'public.ttt_attempt_read()','EXECUTE')
     or has_function_privilege(current_user,'public.ttt_attempt_commit(text,text)','EXECUTE')
     or has_schema_privilege(current_user,'verified_attempt_private','USAGE') then
    raise exception 'Authenticated browser role has private attempt access';
  end if;
end $$;
reset role;
set role anon;
do $$
begin
  if has_function_privilege(current_user,'public.ttt_attempt_read()','EXECUTE')
     or has_function_privilege(current_user,'public.ttt_attempt_commit(text,text)','EXECUTE') then
    raise exception 'Guest can execute private attempt RPC';
  end if;
end $$;
reset role;
set role service_role;
do $$
begin
  if has_schema_privilege(current_user,'verified_attempt_private','USAGE') then
    raise exception 'Server role must use the transaction RPCs';
  end if;
  if public.ttt_attempt_read()->>'revision' is distinct from '0' then
    raise exception 'Unexpected initial revision';
  end if;
  if not public.ttt_attempt_commit('0', '{"probe":1}') then
    raise exception 'First compare-and-set failed';
  end if;
  if public.ttt_attempt_commit('0', '{"probe":2}') then
    raise exception 'Stale compare-and-set overwrote committed data';
  end if;
  if public.ttt_attempt_read() is distinct from '{"revision":"1","payload":"{\"probe\":1}"}'::jsonb then
    raise exception 'Committed receipt state not retained';
  end if;
end $$;
reset role;

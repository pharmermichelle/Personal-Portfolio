-- Draft migration. Do not apply to production without backup verification and explicit approval.
create schema if not exists retro_proof_private;
revoke all on schema retro_proof_private from public, anon, authenticated;
create table if not exists retro_proof_private.inbox_runs (
 run_id uuid primary key, user_id uuid not null, play_day date not null,
 started_at timestamptz not null default clock_timestamp(),
 turn int not null default 0 check(turn between 0 and 10),
 correct int not null default 0, lives int not null default 3,
 items int[] not null, actions text[] not null default '{}',
 finished boolean not null default false, awarded_xp int not null default 0
);
revoke all on retro_proof_private.inbox_runs from public,anon,authenticated;
create or replace function public.retro_inbox_proof(p_run uuid,p_turn integer,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 u uuid:=auth.uid(); d date:=(clock_timestamp() at time zone 'UTC')::date;
 r retro_proof_private.inbox_runs%rowtype; idx int; expected text; ok boolean;
 award int:=0; v_ref text;
 rule_amount int:=0;
 labels text[]:=array[
 'approve','approve','approve','approve','approve','approve','approve','approve','approve','approve','approve','approve',
 'delete','delete','delete','delete','delete','delete','delete','delete','delete','delete','delete',
 'moderate','moderate','moderate','moderate','moderate','moderate','moderate','moderate','moderate','moderate','moderate','moderate','moderate'];
begin
 if u is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise exception 'Signed-in account required' using errcode='28000'; end if;
 if p_run is null or p_turn is null or p_turn not between 0 and 10 then raise exception 'Invalid turn' using errcode='22023'; end if;
 if p_turn=0 then
  if p_action is not null then raise exception 'Invalid start action' using errcode='22023'; end if;
  insert into retro_proof_private.inbox_runs(run_id,user_id,play_day,items)
  values(p_run,u,d,array(select floor(random()*36)::int from generate_series(1,10))) on conflict do nothing;
 end if;
 select * into r from retro_proof_private.inbox_runs where run_id=p_run for update;
 if not found or r.user_id<>u then raise exception 'Run unavailable' using errcode='28000'; end if;
 if r.play_day<>d and not (r.finished and p_turn=r.turn and r.actions[p_turn] is not distinct from p_action) then return jsonb_build_object('status','day_changed'); end if;
 if p_turn=0 then return jsonb_build_object('status','ready','item',r.items[1]); end if;
 if p_action is null or p_action not in ('approve','delete','moderate') then raise exception 'Invalid action' using errcode='22023'; end if;
 if p_turn<=r.turn then
  if r.actions[p_turn] is distinct from p_action then return jsonb_build_object('status','action_mismatch'); end if;
  if p_turn<>r.turn then return jsonb_build_object('status','already_processed'); end if;
  return jsonb_build_object('status',case when r.finished then case when r.lives=0 then 'failed' else 'complete' end else 'played' end,'correct',r.correct,'lives',r.lives,'item',case when r.finished then null else r.items[r.turn+1] end,'awarded_xp',r.awarded_xp);
 end if;
 if r.finished or p_turn<>r.turn+1 then return jsonb_build_object('status','sequence_error'); end if;
 idx:=r.items[p_turn]; expected:=labels[idx+1]; ok:=p_action=expected;
 r.correct:=r.correct+case when ok then 1 else 0 end;
 r.lives:=r.lives-case when ok then 0 else 1 end;
 r.turn:=p_turn; r.actions:=array_append(r.actions,p_action);
 r.finished:=r.turn=10 or r.lives=0;
 if r.finished and r.correct>=8 and r.lives>0 and clock_timestamp()-r.started_at>=interval '10 seconds' then
  select least(base_xp,cap_xp,10) into rule_amount from public.game_xp_rules
  where game_id='inbox-hero' and enabled is true and verification_tier is not null
  and verification_tier<>'pending_verifier' and base_xp>0 and cap_xp>0;
  if coalesce(rule_amount,0)>0 then
  v_ref:='inbox-hero:'||d::text;
  insert into public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
  values(u,'inbox-hero','inbox_proof_daily_v1',v_ref,rule_amount,1)
  on conflict(user_id,source_key,source_ref) do nothing returning amount into award;
  end if;
 end if;
 update retro_proof_private.inbox_runs set turn=r.turn,correct=r.correct,lives=r.lives,actions=r.actions,finished=r.finished,awarded_xp=coalesce(award,0) where run_id=p_run;
 return jsonb_build_object('status',case when r.finished then case when r.lives=0 then 'failed' else 'complete' end else 'played' end,'correct',r.correct,'lives',r.lives,'item',case when r.finished then null else r.items[r.turn+1] end,'awarded_xp',coalesce(award,0));
end $fn$;
revoke all on function public.retro_inbox_proof(uuid,integer,text) from public,anon;
grant execute on function public.retro_inbox_proof(uuid,integer,text) to authenticated;

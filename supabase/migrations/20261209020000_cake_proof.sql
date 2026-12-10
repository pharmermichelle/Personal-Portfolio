-- Draft migration. Do not apply to production without backup verification and explicit approval.
create schema if not exists retro_proof_private;
revoke all on schema retro_proof_private from public,anon,authenticated;
create table if not exists retro_proof_private.cake_runs (
 run_id uuid primary key,user_id uuid not null,play_day date not null,
 started_at timestamptz not null default clock_timestamp(),
 step int not null default 0 check(step between 0 and 2000),
 points int not null default 0 check(points>=0),
 upgrades int[] not null default array[0,0,0],
 passer_id int not null default 0,sheriff boolean not null default false,
 passer_resolved boolean not null default true,
 resolve_at timestamptz,next_spawn timestamptz,
 finished boolean not null default false,awarded_xp int not null default 0,
 last_action text,last_target int,last_receipt jsonb
);
revoke all on retro_proof_private.cake_runs from public,anon,authenticated;
create or replace function public.retro_cake_proof(p_run uuid,p_step integer,p_action text,p_target integer)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 u uuid:=auth.uid(); d date:=(clock_timestamp() at time zone 'UTC')::date;
 r retro_proof_private.cake_runs%rowtype;
 now_at timestamptz:=clock_timestamp(); category int; level int; cost int;
 chance int; award int:=0; receipt jsonb; v_ref text;
 rule_amount int:=0;
begin
 if u is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise exception 'Signed-in account required' using errcode='28000'; end if;
 if p_run is null or p_step is null or p_step<0 or p_step>2000 or p_action is null or p_action not in ('start','spawn','tap','resolve','buy') then raise exception 'Invalid request' using errcode='22023'; end if;
 if p_step=0 and p_action='start' then
  if p_target is distinct from 0 then raise exception 'Invalid start target' using errcode='22023'; end if;
  insert into retro_proof_private.cake_runs(run_id,user_id,play_day) values(p_run,u,d) on conflict do nothing;
 end if;
 select * into r from retro_proof_private.cake_runs where run_id=p_run for update;
 if not found or r.user_id<>u then raise exception 'Run unavailable' using errcode='28000'; end if;
 if r.play_day<>d and not (r.finished and p_step=r.step and r.last_action is not distinct from p_action and r.last_target is not distinct from p_target) then return jsonb_build_object('status','day_changed'); end if;
 if p_step=0 and p_action='start' then return jsonb_build_object('status','ready'); end if;
 -- Exact retries must replay the original receipt, including a terminal XP award.
 if p_step=r.step and r.last_action=p_action and r.last_target is not distinct from p_target then return r.last_receipt; end if;
 if r.finished then return jsonb_build_object('status','sequence_error'); end if;
 if p_step<>r.step+1 then return jsonb_build_object('status','sequence_error'); end if;
 if p_action='spawn' then
  if p_target is distinct from 0 then return jsonb_build_object('status','invalid_spawn_target'); end if;
  if not r.passer_resolved then return jsonb_build_object('status','passer_pending'); end if;
  if r.next_spawn is not null and now_at<r.next_spawn then return jsonb_build_object('status','spawn_too_soon'); end if;
  r.passer_id:=r.passer_id+1;r.sheriff:=random()<0.08;r.passer_resolved:=false;
  r.resolve_at:=now_at+interval '4 seconds';r.next_spawn:=now_at+interval '4.2 seconds';
  receipt:=jsonb_build_object('status','played','passer',r.passer_id,'sheriff',r.sheriff,'server_now',now_at,'resolve_at',r.resolve_at,'next_spawn',r.next_spawn,'points',r.points);
 elsif p_action in ('tap','resolve') then
  if r.passer_resolved or p_target is distinct from r.passer_id then return jsonb_build_object('status','invalid_passer'); end if;
  if p_action='resolve' and now_at<r.resolve_at then return jsonb_build_object('status','too_soon'); end if;
  if p_action='tap' and now_at>r.resolve_at then return jsonb_build_object('status','too_late'); end if;
  if p_action='tap' and not r.sheriff then return jsonb_build_object('status','invalid_tap'); end if;
  r.passer_resolved:=true;
  chance:=20+(array[0,10,22,36])[r.upgrades[1]+1]+(array[0,7,15,24])[r.upgrades[2]+1]+(array[0,5,11,20])[r.upgrades[3]+1];
  if p_action='tap' then r.points:=r.points+2;
  elsif random()*100<least(98,chance) then r.points:=r.points+case when r.sheriff then 2 else 1 end; end if;
  receipt:=jsonb_build_object('status','played','points',r.points);
 elsif p_action='buy' then
  if p_target is null or p_target not between 1 and 9 then return jsonb_build_object('status','invalid_upgrade'); end if;
  category:=((p_target-1)/3)+1;level:=((p_target-1)%3)+1;
  if r.upgrades[category]<>level-1 then return jsonb_build_object('status','upgrade_order'); end if;
  cost:=case level when 1 then 5 when 2 then 15 else 30 end;
  if r.points<cost then return jsonb_build_object('status','insufficient_points'); end if;
  r.points:=r.points-cost;r.upgrades[category]:=level;
  chance:=20+(array[0,10,22,36])[r.upgrades[1]+1]+(array[0,7,15,24])[r.upgrades[2]+1]+(array[0,5,11,20])[r.upgrades[3]+1];
  r.finished:=chance>=100;
  if r.finished and now_at-r.started_at>=interval '30 seconds' then
   select least(base_xp,cap_xp,12) into rule_amount from public.game_xp_rules
   where game_id='lemon-pound-cake' and enabled is true and verification_tier is not null
   and verification_tier<>'pending_verifier' and base_xp>0 and cap_xp>0;
   if coalesce(rule_amount,0)>0 then
   v_ref:='lemon-pound-cake:'||d::text;
   insert into public.xp_ledger(user_id,game_id,source_key,source_ref,amount,rule_version)
   values(u,'lemon-pound-cake','cake_proof_daily_v1',v_ref,rule_amount,1)
   on conflict(user_id,source_key,source_ref) do nothing returning amount into award;
   end if;
  end if;
  receipt:=jsonb_build_object('status',case when r.finished then 'complete' else 'played' end,'points',r.points,'awarded_xp',coalesce(award,0));
 else return jsonb_build_object('status','invalid_action'); end if;
 r.step:=p_step;r.last_action:=p_action;r.last_target:=p_target;r.last_receipt:=receipt;
 update retro_proof_private.cake_runs set step=r.step,points=r.points,upgrades=r.upgrades,passer_id=r.passer_id,
 sheriff=r.sheriff,passer_resolved=r.passer_resolved,resolve_at=r.resolve_at,next_spawn=r.next_spawn,
 finished=r.finished,awarded_xp=coalesce(award,0),last_action=r.last_action,last_target=r.last_target,last_receipt=r.last_receipt where run_id=p_run;
 return receipt;
end $fn$;
revoke all on function public.retro_cake_proof(uuid,integer,text,integer) from public,anon;
grant execute on function public.retro_cake_proof(uuid,integer,text,integer) to authenticated;

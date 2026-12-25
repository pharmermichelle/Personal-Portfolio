-- The existing service-only objective_event enforces the UTC day and per-tier keys.
update public.game_xp_rules r
set enabled=true, verification_tier='objective_v1',base_xp=2,cap_xp=p.ceiling,notes=p.description
from (values
  ('bugged-out',10,'First five verified waves, once per wave per UTC day'),
  ('coastline-cruiser',6,'Verified passes at 10, 25 and 50 hazards, once per tier per UTC day')
) p(game,ceiling,description)
where r.game_id=p.game and not r.enabled and r.verification_tier='pending_verifier'
  and r.base_xp=0 and r.step_xp=0 and r.cap_xp=0;

do $$
begin
  if (select count(*) from public.game_xp_rules where enabled and verification_tier='objective_v1'
    and base_xp=2 and step_xp=0 and ((game_id='bugged-out' and cap_xp=10)
      or (game_id='coastline-cruiser' and cap_xp=6)))<>2 then
    raise exception 'Unexpected daily objective configuration';
  end if;
end $$;

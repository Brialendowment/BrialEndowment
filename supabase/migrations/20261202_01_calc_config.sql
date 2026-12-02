-- Geopolymer & Concrete Calculator: public settings (row id SAAS-CONFIG, managed in the
-- Founder Portal > SaaS: which tools are free, Pro or hidden, the plans, the texts).
-- The calculator page reads only this small document, not the whole public snapshot.
-- Everything in it is public by design; keys and secrets are never stored in that row.
create or replace function public.be_calc_config()
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce((select d.data->'saas' from public.donations d where d.id = 'SAAS-CONFIG'), '{}'::jsonb);
$function$;

revoke all on function public.be_calc_config() from public;
grant execute on function public.be_calc_config() to anon, authenticated, service_role;
